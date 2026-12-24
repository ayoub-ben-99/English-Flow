"use client";

import { useSyncExternalStore } from "react";
import {
  IDLE_VOICE_LOAD_STATE,
  getVoiceLoadState,
  subscribeVoiceLoad,
  type VoiceLoadState,
} from "@/lib/piper-tts";

/** Load/download progress of one specific voice (not a global flag). */
export function useVoiceLoadState(voiceId: string): VoiceLoadState {
  return useSyncExternalStore(
    subscribeVoiceLoad,
    () => getVoiceLoadState(voiceId),
    () => IDLE_VOICE_LOAD_STATE,
  );
}
