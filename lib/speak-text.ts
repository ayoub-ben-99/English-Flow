import { isEngineLive, synthesizeSpeech, warmVoice } from "./piper-tts";
import { getVoiceSettings, subscribeVoiceSettings } from "./voice-settings";

export type SpeakOutcome = "done" | "aborted" | "blocked";
export type SpeakPhase = "loading" | "speaking";

/* ------------------------------------------------------------------ */
/* Generated-audio cache.                                              */
/* L1: memory (LRU, byte-bounded) for instant replays in this page.    */
/* L2: Cache Storage (survives reloads), LRU index kept in localStorage.*/
/* Keys are (voiceId, text); a voice never serves another voice's audio.*/
/* ------------------------------------------------------------------ */

const MEM_MAX_BYTES = 24 * 1024 * 1024;
const MEM_MAX_ENTRY_BYTES = 8 * 1024 * 1024;
const DISK_CACHE_NAME = "english-tts-audio-v1";
const DISK_INDEX_KEY = "english-tts-audio-index-v1";
const DISK_MAX_BYTES = 60 * 1024 * 1024;

const memCache = new Map<string, Blob>(); // Map keeps insertion order → LRU
let memCacheBytes = 0;

function cacheKey(voiceId: string, text: string): string {
  return `${voiceId}\u0000${text}`;
}

function memGet(key: string): Blob | undefined {
  const blob = memCache.get(key);
  if (blob) {
    memCache.delete(key);
    memCache.set(key, blob); // refresh recency
  }
  return blob;
}

function memPut(key: string, blob: Blob): void {
  if (blob.size > MEM_MAX_ENTRY_BYTES) return;
  const previous = memCache.get(key);
  if (previous) {
    memCacheBytes -= previous.size;
    memCache.delete(key);
  }
  memCache.set(key, blob);
  memCacheBytes += blob.size;
  while (memCacheBytes > MEM_MAX_BYTES && memCache.size > 0) {
    const oldestKey = memCache.keys().next().value as string;
    const oldest = memCache.get(oldestKey);
    memCache.delete(oldestKey);
    if (oldest) memCacheBytes -= oldest.size;
  }
}

type DiskIndex = Record<string, { size: number; at: number }>;

function readDiskIndex(): DiskIndex {
  try {
    const raw = window.localStorage.getItem(DISK_INDEX_KEY);
    return raw ? (JSON.parse(raw) as DiskIndex) : {};
  } catch {
    return {};
  }
}

function writeDiskIndex(index: DiskIndex): void {
  try {
    window.localStorage.setItem(DISK_INDEX_KEY, JSON.stringify(index));
  } catch {
    // Storage full/unavailable: the disk cache simply stops indexing.
  }
}

function diskUrl(key: string): string {
  return `/__tts-audio/${encodeURIComponent(key)}`;
}

function hasCacheStorage(): boolean {
  return typeof window !== "undefined" && typeof caches !== "undefined";
}

async function diskGet(key: string): Promise<Blob | undefined> {
  if (!hasCacheStorage()) return undefined;
  try {
    const cache = await caches.open(DISK_CACHE_NAME);
    const response = await cache.match(diskUrl(key));
    if (!response) return undefined;
    const blob = await response.blob();
    const index = readDiskIndex();
    if (index[key]) {
      index[key].at = Date.now();
      writeDiskIndex(index);
    }
    return blob;
  } catch {
    return undefined;
  }
}

async function diskPut(key: string, blob: Blob): Promise<void> {
  if (!hasCacheStorage() || blob.size > DISK_MAX_BYTES) return;
  try {
    const cache = await caches.open(DISK_CACHE_NAME);
    await cache.put(
      diskUrl(key),
      new Response(blob, { headers: { "Content-Type": "audio/wav" } }),
    );
    const index = readDiskIndex();
    index[key] = { size: blob.size, at: Date.now() };
    // Evict least-recently-used entries until under the budget.
    let total = Object.values(index).reduce((sum, meta) => sum + meta.size, 0);
    const oldestFirst = Object.entries(index).sort((a, b) => a[1].at - b[1].at);
    for (const [oldKey, meta] of oldestFirst) {
      if (total <= DISK_MAX_BYTES) break;
      if (oldKey === key) continue;
      await cache.delete(diskUrl(oldKey));
      total -= meta.size;
      delete index[oldKey];
    }
    writeDiskIndex(index);
  } catch {
    // Disk cache is an optimization only.
  }
}

/** Generate a blob: disk cache first, otherwise synthesize (and store). */
async function produceSpeechBlob(text: string, voiceId: string, signal: AbortSignal): Promise<Blob> {
  const key = cacheKey(voiceId, text);
  const stored = await diskGet(key);
  if (stored) {
    memPut(key, stored);
    return stored;
  }
  const blob = await synthesizeSpeech(text, voiceId, signal);
  memPut(key, blob);
  void diskPut(key, blob);
  return blob;
}

/**
 * Requests for the same (voice, text) share ONE generation (reference
 * counted). The generation itself is cancelled only when every caller that
 * waits for it has gone away, so one aborted tap never kills another's audio.
 */
type PendingSpeech = {
  promise: Promise<Blob>;
  waiters: number;
  controller: AbortController;
};
const pendingSpeech = new Map<string, PendingSpeech>();

function getSpeechBlob(text: string, voiceId: string, signal: AbortSignal): Promise<Blob> {
  const key = cacheKey(voiceId, text);
  const cached = memGet(key);
  if (cached) return Promise.resolve(cached);

  let entry = pendingSpeech.get(key);
  if (!entry) {
    const controller = new AbortController();
    const created: PendingSpeech = {
      controller,
      waiters: 0,
      promise: produceSpeechBlob(text, voiceId, controller.signal).finally(() => {
        if (pendingSpeech.get(key) === created) pendingSpeech.delete(key);
      }),
    };
    pendingSpeech.set(key, created);
    entry = created;
  }

  const shared = entry;
  shared.waiters++;
  return untilAborted(shared.promise, signal).then(
    (blob) => {
      shared.waiters--;
      return blob;
    },
    (err: unknown) => {
      shared.waiters--;
      if (shared.waiters === 0) {
        if (pendingSpeech.get(key) === shared) pendingSpeech.delete(key);
        shared.controller.abort(); // nobody needs it any more: skip queued work
      }
      throw err;
    },
  );
}

/* ------------------------------------------------------------------ */
/* Text chunking: sentences merged up to maxLen, long runs split on    */
/* word boundaries, so the first chunk can play while the rest render. */
/* ------------------------------------------------------------------ */

export function splitIntoChunks(text: string, maxLen = 160): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?;:]+[.!?;:]+["')\]]*|[^.!?;:]+$/g) ?? [clean];

  const chunks: string[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer.trim()) chunks.push(buffer.trim());
    buffer = "";
  };

  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;

    if (sentence.length > maxLen) {
      flush();
      let current = "";
      for (const word of sentence.split(" ")) {
        // A single token longer than the limit (URL, long run of letters)
        // is sliced so no chunk ever exceeds maxLen.
        const pieces: string[] = [];
        for (let offset = 0; offset < word.length; offset += maxLen) {
          pieces.push(word.slice(offset, offset + maxLen));
        }
        for (const piece of pieces) {
          if (current && `${current} ${piece}`.length > maxLen) {
            chunks.push(current);
            current = piece;
          } else {
            current = current ? `${current} ${piece}` : piece;
          }
        }
      }
      if (current) chunks.push(current);
      continue;
    }

    if (buffer && `${buffer} ${sentence}`.length > maxLen) flush();
    buffer = buffer ? `${buffer} ${sentence}` : sentence;
  }
  flush();
  return chunks;
}

/* ------------------------------------------------------------------ */
/* Shared output element.                                              */
/* One <audio> element for the whole app: it is "unlocked" inside the  */
/* first user gesture (Safari/iOS), then reused for every later chunk. */
/* ------------------------------------------------------------------ */

let output: HTMLAudioElement | null = null;
let settingsWired = false;
let silentUrl: string | null = null;
let activeController: AbortController | null = null;

function applyOutputSettings(el: HTMLAudioElement): void {
  const settings = getVoiceSettings();
  el.volume = settings.volume / 100;
  el.playbackRate = settings.speed;
  el.preservesPitch = true;
}

function getOutput(): HTMLAudioElement {
  if (!output) {
    output = new Audio();
    output.preload = "auto";
  }
  if (!settingsWired) {
    settingsWired = true;
    // Live update: volume/speed changes apply to the element currently playing.
    subscribeVoiceSettings(() => {
      if (output) applyOutputSettings(output);
    });
  }
  applyOutputSettings(output);
  return output;
}

/** 0.1 s of 16-bit mono silence, used only to unlock playback. */
function makeSilentWav(sampleRate = 22050, samples = 2205): Blob {
  const dataSize = samples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);
  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Call synchronously inside a click/tap handler (before any await).
 * Safari/iOS only allow later programmatic play() on an element that was
 * started during a user gesture.
 */
export function unlockAudioOutput(): void {
  if (typeof window === "undefined") return;
  const el = getOutput();
  if (!silentUrl) silentUrl = URL.createObjectURL(makeSilentWav());
  el.src = silentUrl;
  const attempt = el.play();
  if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
}

function abortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

/** Rejects as soon as `signal` aborts, even if `promise` is still pending. */
function untilAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (err: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
    );
  });
}

/** Plays one blob on the shared element; resolves when it ends or is aborted. */
function playUrl(
  el: HTMLAudioElement,
  url: string,
  signal: AbortSignal,
  onStart: () => void,
): Promise<"ended" | "aborted" | "blocked"> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      resolve("aborted");
      return;
    }
    const cleanup = () => {
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
    };
    const onEnded = () => {
      cleanup();
      resolve("ended");
    };
    const onError = () => {
      cleanup();
      reject(new Error("audio-element-error"));
    };
    const onAbort = () => {
      cleanup();
      el.pause();
      resolve("aborted");
    };

    el.addEventListener("ended", onEnded);
    el.addEventListener("error", onError);
    signal.addEventListener("abort", onAbort, { once: true });

    el.src = url;
    applyOutputSettings(el);
    onStart();
    const started = el.play();
    if (started && typeof started.then === "function") {
      started.then(
        () => {},
        (err: unknown) => {
          cleanup();
          if (signal.aborted) resolve("aborted");
          else if (err instanceof DOMException && err.name === "NotAllowedError") resolve("blocked");
          else reject(err);
        },
      );
    }
  });
}

/* ------------------------------------------------------------------ */
/* Browser voice: instant speech while the Piper model is downloading  */
/* or initializing. Switches to Piper automatically once it is live.   */
/* ------------------------------------------------------------------ */

function hasBrowserSpeech(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

function cancelBrowserSpeech(): void {
  if (hasBrowserSpeech()) window.speechSynthesis.cancel();
}

function pickBrowserEnglishVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "en-US") ?? voices.find((v) => v.lang.startsWith("en"));
}

function speakWithBrowserVoice(
  chunks: string[],
  signal: AbortSignal,
  onPhase: (phase: SpeakPhase) => void,
): Promise<SpeakOutcome> {
  const synth = window.speechSynthesis;
  return new Promise<SpeakOutcome>((resolve, reject) => {
    let index = 0;
    let current: SpeechSynthesisUtterance | null = null;
    let settled = false;

    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", onAbort);
      fn();
    };
    const onAbort = () => {
      current = null;
      synth.cancel();
      settle(() => resolve("aborted"));
    };

    const speakNext = () => {
      if (index >= chunks.length) {
        settle(() => resolve("done"));
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index++]);
      const settings = getVoiceSettings();
      utterance.lang = "en-US";
      utterance.rate = settings.speed; // 0.75–2 is inside the browser's 0.1–10
      utterance.volume = settings.volume / 100;
      const voice = pickBrowserEnglishVoice();
      if (voice) utterance.voice = voice;
      utterance.onstart = () => onPhase("speaking");
      utterance.onend = () => {
        if (current === utterance) speakNext();
      };
      utterance.onerror = (event) => {
        if (event.error === "canceled" || event.error === "interrupted") {
          settle(() => resolve("aborted"));
        } else {
          settle(() => reject(new Error(`browser-speech-${event.error}`)));
        }
      };
      current = utterance;
      synth.speak(utterance);
    };

    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    synth.resume();
    speakNext();
  });
}

/**
 * Speak `text` with the selected voice, chunk by chunk.
 * Starting a new speak aborts the one currently playing (in any component).
 * `onPhase("speaking")` fires as soon as the first chunk is actually playing.
 */
export async function speakText(
  text: string,
  signal: AbortSignal,
  onPhase: (phase: SpeakPhase) => void,
): Promise<SpeakOutcome> {
  const chunks = splitIntoChunks(text);
  if (chunks.length === 0) return "done";

  // Take over the shared output from whoever is playing now.
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const alive = controller.signal;
  const onOuterAbort = () => controller.abort();
  if (signal.aborted) controller.abort();
  else signal.addEventListener("abort", onOuterAbort, { once: true });

  // Only one voice source at a time: stop any browser speech still running.
  cancelBrowserSpeech();

  try {
    const voice = getVoiceSettings().voice;
    if (!isEngineLive(voice) && hasBrowserSpeech()) {
      // Piper not ready for this voice yet: speak now, load Piper in background.
      warmVoice(voice);
      return await speakWithBrowserVoice(chunks, alive, onPhase);
    }
    const el = getOutput();
    let current: Promise<Blob> = getSpeechBlob(chunks[0], voice, alive);

    for (let i = 0; i < chunks.length; i++) {
      // Render the next chunk while the current one is being played.
      let next: Promise<Blob> | null = null;
      if (i + 1 < chunks.length) {
        next = getSpeechBlob(chunks[i + 1], voice, alive);
        next.catch(() => {}); // surfaced when awaited below
      }

      const blob = await untilAborted(current, alive);
      if (alive.aborted) return "aborted";

      const url = URL.createObjectURL(blob);
      try {
        const result = await playUrl(el, url, alive, () => onPhase("speaking"));
        if (result !== "ended") return result;
      } finally {
        URL.revokeObjectURL(url);
      }

      if (!next) break;
      current = next;
    }
    return "done";
  } catch (err) {
    if (alive.aborted) return "aborted";
    throw err;
  } finally {
    signal.removeEventListener("abort", onOuterAbort);
    if (activeController === controller) activeController = null;
  }
}
