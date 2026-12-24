"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ReaderPanel } from "@/components/english/audio/ReaderPanel";
import { VoiceLoadBanner } from "@/components/english/audio/VoiceLoadBanner";
import { prefetchDefaultVoice } from "@/lib/piper-tts";
import {
  getVoiceSettings,
  getVoiceSettingsServerSnapshot,
  subscribeVoiceSettings,
} from "@/lib/voice-settings";

export default function ListenPage() {
  const settings = useSyncExternalStore(
    subscribeVoiceSettings,
    getVoiceSettings,
    getVoiceSettingsServerSnapshot,
  );

  // Light prefetch of the DEFAULT voice only, after the first real user
  // interaction (never on page load). Skipped on Save-Data / slow links.
  useEffect(() => {
    const controller = new AbortController();
    const onFirstInteraction = () => {
      controller.abort();
      prefetchDefaultVoice();
    };
    const options = { once: true, passive: true, signal: controller.signal } as const;
    window.addEventListener("pointerdown", onFirstInteraction, options);
    window.addEventListener("keydown", onFirstInteraction, options);
    return () => controller.abort();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">الاستماع الحر</h1>
      <p className="muted mt-2">
        اكتب أي نص إنجليزي واستمع إليه بالصوت والسرعة اللذين تختارهما.
      </p>
      <div className="mt-16">
        <VoiceLoadBanner voiceId={settings.voice} />
        <ReaderPanel />
      </div>
    </div>
  );
}
