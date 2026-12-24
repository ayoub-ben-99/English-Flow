"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { speakText, unlockAudioOutput } from "@/lib/speak-text";

export type SpeakStatus = "idle" | "loading" | "ready" | "speaking" | "error";

/**
 * Shared speak state machine used by SpeakButton (word cards) and
 * ReaderPanel (free text).
 *
 * - `speak(text)` always starts a NEW request (aborting any previous one,
 *   including one in another component). Repeats hit the audio cache.
 * - `stop()` cancels the current request, including while it is loading.
 * - `ready` means the browser blocked autoplay: the next tap plays it.
 */
export function useSpokenAudio() {
  const [status, setStatus] = useState<SpeakStatus>("idle");
  const controllerRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setStatus("idle");
  }, []);

  const speak = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    // Must run synchronously inside the tap, before any await (Safari/iOS).
    unlockAudioOutput();
    setStatus("loading");

    speakText(trimmed, controller.signal, (phase) => {
      if (!controller.signal.aborted) setStatus(phase);
    }).then(
      (outcome) => {
        // Superseded by a newer request from this hook: nothing to do.
        if (controllerRef.current !== controller) return;
        controllerRef.current = null;
        setStatus(outcome === "blocked" ? "ready" : "idle");
      },
      () => {
        if (controllerRef.current !== controller) return;
        controllerRef.current = null;
        setStatus("error");
      },
    );
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  return { status, speak, stop };
}
