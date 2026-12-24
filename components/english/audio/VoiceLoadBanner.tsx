"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { prefetchVoice } from "@/lib/piper-tts";
import { useVoiceLoadState } from "../hooks/useVoiceLoadState";

/**
 * Progress for the selected voice only: model download (bytes/percent) and
 * engine initialization. Hidden when the voice is idle or ready.
 */
export function VoiceLoadBanner({ voiceId }: { voiceId: string }) {
  const load = useVoiceLoadState(voiceId);

  if (load.phase === "idle" || load.phase === "ready") return null;

  if (load.phase === "error") {
    return (
      <div
        role="alert"
        className="my-4 flex flex-wrap items-center gap-3 rounded-lg px-3 py-2 text-sm"
        style={{ border: "1px solid var(--danger)", color: "var(--danger)" }}
      >
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">تعذر تحميل هذا الصوت. تحقق من الاتصال ثم أعد المحاولة.</span>
        <button
          type="button"
          onClick={() => prefetchVoice(voiceId)}
          className="min-h-11 rounded-md px-3 font-medium underline"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const downloading = load.phase === "downloading";
  const percent =
    downloading && load.total > 0 ? Math.min(100, Math.round((load.loaded * 100) / load.total)) : null;
  const label = !downloading
    ? "جارٍ تهيئة محرك الصوت…"
    : percent !== null
      ? `جارٍ تنزيل نموذج الصوت لأول مرة… ${percent}%`
      : "جارٍ تنزيل نموذج الصوت لأول مرة…";

  return (
    <div
      role="status"
      aria-live="polite"
      className="my-4 flex flex-col gap-2 rounded-lg px-3 py-2 text-sm"
      style={{ background: "var(--md-sys-color-surface-container)" }}
    >
      <p className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        <span dir="auto">{label}</span>
      </p>
      <p className="muted text-xs">
        الآن يُستخدم صوت المتصفح للنطق، وسينتقل تلقائياً إلى هذا الصوت عند اكتمال تحميله.
      </p>
      {downloading ? (
        <div
          role="progressbar"
          aria-label="تقدم تنزيل نموذج الصوت"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent ?? undefined}
          className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ background: "var(--md-sys-color-surface-container-high)" }}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${percent === null ? "animate-pulse" : ""}`}
            style={{
              width: `${percent ?? 35}%`,
              background: "var(--md-sys-color-primary)",
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
