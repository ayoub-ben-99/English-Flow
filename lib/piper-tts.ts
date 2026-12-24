import type { TTSLogic } from "speech-to-speech/tts";

export type VoiceGender = "female" | "male";

export type PiperVoice = {
  id: string;
  /** Arabic display label. */
  arabic: string;
  gender: VoiceGender;
};

/**
 * Real downloadable Piper voices (single-speaker models from the
 * diffusionstudio/piper-voices set). No fake options: every entry here
 * resolves to an actual ONNX model.
 */
export const PIPER_VOICES: PiperVoice[] = [
  { id: "en_US-hfc_female-medium", arabic: "صوت نسائي (HFC)", gender: "female" },
  { id: "en_US-amy-medium", arabic: "صوت نسائي (Amy)", gender: "female" },
  { id: "en_US-hfc_male-medium", arabic: "صوت رجالي (HFC)", gender: "male" },
  { id: "en_US-ryan-medium", arabic: "صوت رجالي (Ryan)", gender: "male" },
];

export const DEFAULT_VOICE_ID = PIPER_VOICES[0].id;

export function isKnownVoiceId(id: unknown): id is string {
  return typeof id === "string" && PIPER_VOICES.some((v) => v.id === id);
}

/* ------------------------------------------------------------------ */
/* Per-voice load state (observable by the UI through a tiny store).   */
/* ------------------------------------------------------------------ */

export type VoicePhase = "idle" | "downloading" | "initializing" | "ready" | "error";

export type VoiceLoadState = {
  phase: VoicePhase;
  /** Bytes received so far (downloading only). */
  loaded: number;
  /** Total bytes expected, 0 when unknown. */
  total: number;
  error?: string;
};

export const IDLE_VOICE_LOAD_STATE: VoiceLoadState = Object.freeze({
  phase: "idle",
  loaded: 0,
  total: 0,
});

const loadStates = new Map<string, VoiceLoadState>();
const loadListeners = new Set<() => void>();

function setLoadState(id: string, next: VoiceLoadState): void {
  loadStates.set(id, next);
  loadListeners.forEach((listener) => listener());
}

/** Returns a stable object per state, safe for useSyncExternalStore. */
export function getVoiceLoadState(voiceId: string): VoiceLoadState {
  return loadStates.get(voiceId) ?? IDLE_VOICE_LOAD_STATE;
}

export function subscribeVoiceLoad(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

/* ------------------------------------------------------------------ */
/* Model download: single-flight per voice, progress reported.         */
/* The library stores models in OPFS (piper/*.onnx) and its WASM       */
/* runtime in the Cache API, so each model is downloaded only once.    */
/* ------------------------------------------------------------------ */

const modelDownloads = new Map<string, Promise<void>>();

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function ensureModel(id: string): Promise<void> {
  const inflight = modelDownloads.get(id);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const lib = await import("@realtimex/piper-tts-web");
      const stored = await lib.stored();
      if (stored.includes(id)) return;
      setLoadState(id, { phase: "downloading", loaded: 0, total: 0 });
      await lib.download(id, (progress) => {
        setLoadState(id, {
          phase: "downloading",
          loaded: progress.loaded,
          total: progress.total ?? 0,
        });
      });
    } catch (err) {
      setLoadState(id, { phase: "error", loaded: 0, total: 0, error: errorMessage(err) });
      throw err;
    }
  })().finally(() => {
    modelDownloads.delete(id);
  });

  modelDownloads.set(id, task);
  return task;
}

/* ------------------------------------------------------------------ */
/* Engine: ONE live voice, every operation serialized through a queue. */
/* This removes the dispose/switch race: no synthesis can run while    */
/* a voice is being loaded or disposed, and vice versa.                */
/* ------------------------------------------------------------------ */

let queue: Promise<void> = Promise.resolve();
let liveEngine: { id: string; tts: TTSLogic } | null = null;

function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/**
 * The underlying TtsSession keeps a STATIC singleton: constructing a second
 * voice returns the old session (old model). Reset it before a new voice.
 */
function resetUnderlyingSingleton(tts: unknown): void {
  try {
    const session = (tts as { ttsSession?: { constructor?: unknown } } | null)?.ttsSession;
    const ctor = session?.constructor as ({ _instance?: unknown } & object) | undefined;
    if (ctor && typeof ctor === "function" && "_instance" in ctor) {
      (ctor as { _instance: unknown })._instance = null;
    }
  } catch {
    // Best-effort.
  }
}

async function safeDispose(tts: TTSLogic): Promise<void> {
  try {
    await tts.dispose();
  } catch {
    // Best-effort.
  }
}

async function disposeLiveEngine(): Promise<void> {
  const old = liveEngine;
  liveEngine = null;
  if (!old) return;
  resetUnderlyingSingleton(old.tts);
  await safeDispose(old.tts);
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Errors that suggest a truncated/corrupt model file (re-download needed). */
const CORRUPT_MODEL_RE = /protobuf|no graph|corrupt|checksum|integrity/i;

async function loadEngine(id: string): Promise<TTSLogic> {
  await disposeLiveEngine();
  const { TTSLogic } = await import("speech-to-speech/tts");

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await ensureModel(id);
      setLoadState(id, { phase: "initializing", loaded: 0, total: 0 });

      const tts = new TTSLogic({
        voiceId: id,
        warmUp: true,
        enableWasmCache: true,
        // Playback goes through our own shared <audio> element.
        useSharedAudioPlayer: false,
      });
      try {
        await tts.initialize();
      } catch (err) {
        resetUnderlyingSingleton(tts);
        await safeDispose(tts);
        throw err;
      }

      liveEngine = { id, tts };
      setLoadState(id, { phase: "ready", loaded: 0, total: 0 });
      return tts;
    } catch (err) {
      lastError = err;
      if (attempt === 1) {
        if (CORRUPT_MODEL_RE.test(errorMessage(err))) {
          const lib = await import("@realtimex/piper-tts-web");
          await lib.remove(id).catch(() => {});
        }
        await delay(1000);
      }
    }
  }
  setLoadState(id, {
    phase: "error",
    loaded: 0,
    total: 0,
    error: errorMessage(lastError),
  });
  throw lastError;
}

async function ensureVoice(id: string): Promise<TTSLogic> {
  const live = liveEngine;
  if (live && live.id === id) return live.tts;
  return loadEngine(id);
}

function resolveVoiceId(voiceId: string): string {
  return isKnownVoiceId(voiceId) ? voiceId : DEFAULT_VOICE_ID;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}

/**
 * Synthesize English text to a WAV blob with the given Piper voice.
 *
 * - The model download happens OUTSIDE the engine queue, so downloading a
 *   new voice never blocks synthesis with the voice that is already live.
 * - The engine queue only covers the engine switch and the synthesis itself.
 * - If `signal` is already aborted when the task reaches the front of the
 *   queue, the work is skipped (no voice switch, no synthesis).
 */
export async function synthesizeSpeech(
  text: string,
  voiceId: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const id = resolveVoiceId(voiceId);
  throwIfAborted(signal);
  // Download errors are handled (and retried) inside loadEngine.
  await ensureModel(id).catch(() => {});
  return runExclusive(async () => {
    throwIfAborted(signal);
    const tts = await ensureVoice(id);
    throwIfAborted(signal);
    return tts.synthesizeToBlob(text);
  });
}

/**
 * Download a voice model only (no engine switch, does not block synthesis).
 * Single-flight per voice; failures are reported through the load state.
 */
export function prefetchVoice(voiceId: string): void {
  if (!isKnownVoiceId(voiceId)) return;
  void ensureModel(voiceId).catch(() => {
    // Reported via getVoiceLoadState; a later tap retries on demand.
  });
}

/**
 * Background prefetch of the DEFAULT voice only, and only on connections
 * that are not metered/slow (honours Save-Data and effectiveType).
 */
export function canPrefetchOnThisConnection(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  if (!conn) return true;
  if (conn.saveData) return false;
  return !["slow-2g", "2g", "3g"].includes(conn.effectiveType ?? "4g");
}

export function prefetchDefaultVoice(): void {
  if (!canPrefetchOnThisConnection()) return;
  prefetchVoice(DEFAULT_VOICE_ID);
}
