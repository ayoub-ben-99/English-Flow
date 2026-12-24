"use client";

import { AlertTriangle, Gauge, RotateCcw, Settings2, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "@material/web/slider/slider.js";
import "@material/web/radio/radio.js";
import "@material/web/button/outlined-button.js";
import "@material/web/iconbutton/icon-button.js";
import { PIPER_VOICES, prefetchVoice, type VoiceGender } from "@/lib/piper-tts";
import {
  getVoiceSettings,
  getVoiceSettingsServerSnapshot,
  isDefaultVoiceSettings,
  resetVoiceSettings,
  setVoiceSettings,
  subscribeVoiceSettings,
} from "@/lib/voice-settings";
import { useVoiceLoadState } from "../hooks/useVoiceLoadState";

const GENDER_LABELS: Record<VoiceGender, string> = {
  female: "نسائية",
  male: "رجالية",
};

function formatSpeed(speed: number): string {
  return `${parseFloat(speed.toFixed(2))}x`;
}

function sliderValue(target: EventTarget | null): number {
  return Number((target as Element & { value?: number })?.value ?? NaN);
}

/** Shown while the selected voice has not been downloaded/loaded yet. */
function FirstUseWarning({ voiceId }: { voiceId: string }) {
  const load = useVoiceLoadState(voiceId);
  if (load.phase === "ready") return null;

  const percent =
    load.phase === "downloading" && load.total > 0
      ? Math.round((load.loaded * 100) / load.total)
      : null;

  return (
    <div
      role="note"
      className="flex gap-2 rounded-lg p-3 text-xs leading-5"
      style={{
        background: "var(--notion-yellow-bold)",
        color: "var(--level-amber-ink)",
      }}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">أول تشغيل لهذا الصوت يحتاج تحميلاً</span>
        {" "}— نموذج بحجم حوالي 60 MB يُحمّل مرة واحدة فقط، وقد يستغرق بضع دقائق
        {percent !== null ? ` (${percent}%)` : ""}. في الأثناء ينطق المتصفح بصوته.
      </p>
    </div>
  );
}

/** Voice output settings: voice, volume, speed (MD3 controls). */
export function VoiceSettings() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const settings = useSyncExternalStore(
    subscribeVoiceSettings,
    getVoiceSettings,
    getVoiceSettingsServerSnapshot,
  );

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (container.current && !container.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <md-icon-button
        aria-label="إعدادات الصوت"
        aria-expanded={open}
        title="إعدادات الصوت"
        onClick={() => setOpen((v) => !v)}
        suppressHydrationWarning
      >
        <Settings2 className="h-5 w-5" aria-hidden="true" />
      </md-icon-button>

      {open ? (
        <div
          role="dialog"
          aria-label="إعدادات الصوت"
          className="voice-pop card absolute end-0 top-full z-50 mt-2 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-5 p-4"
        >
          <FirstUseWarning voiceId={settings.voice} />

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-semibold">الصوت</legend>
            {(Object.keys(GENDER_LABELS) as VoiceGender[]).map((gender) => (
              <div key={gender} className="flex flex-col gap-1">
                <p className="muted px-2 text-xs font-medium">{GENDER_LABELS[gender]}</p>
                {PIPER_VOICES.filter((v) => v.gender === gender).map((v) => {
                  const selected = settings.voice === v.id;
                  return (
                    <label
                      key={v.id}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm transition-colors hover:bg-[var(--md-sys-color-surface-container-high)]"
                      style={
                        selected
                          ? { background: "var(--md-sys-color-primary-container)", fontWeight: 600 }
                          : undefined
                      }
                    >
                      <md-radio
                        name="piper-voice"
                        value={v.id}
                        checked={selected}
                        aria-label={v.arabic}
                        onChange={() => {
                          setVoiceSettings({ voice: v.id });
                          // Download the model in the background (no engine switch).
                          prefetchVoice(v.id);
                        }}
                      />
                      <span>{v.arabic}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </fieldset>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span id="voice-volume-label" className="flex items-center gap-1.5 text-sm font-semibold">
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                مستوى الصوت
              </span>
              <span className="muted text-sm tabular-nums" aria-hidden="true">
                {settings.volume}%
              </span>
            </div>
            <md-slider
              aria-labelledby="voice-volume-label"
              min={0}
              max={100}
              step={1}
              value={settings.volume}
              valueLabel={`${settings.volume}%`}
              onInput={(e) => {
                const next = sliderValue(e.target);
                if (Number.isFinite(next)) setVoiceSettings({ volume: next });
              }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span id="voice-speed-label" className="flex items-center gap-1.5 text-sm font-semibold">
                <Gauge className="h-4 w-4" aria-hidden="true" />
                السرعة
              </span>
              <span className="muted text-sm tabular-nums" dir="ltr" aria-hidden="true">
                {formatSpeed(settings.speed)}
              </span>
            </div>
            <md-slider
              aria-labelledby="voice-speed-label"
              min={0.75}
              max={2}
              step={0.05}
              value={settings.speed}
              valueLabel={formatSpeed(settings.speed)}
              onInput={(e) => {
                const next = sliderValue(e.target);
                if (Number.isFinite(next)) setVoiceSettings({ speed: next });
              }}
            />
          </div>

          <md-outlined-button
            disabled={isDefaultVoiceSettings(settings)}
            onClick={() => resetVoiceSettings()}
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              إعادة الافتراضي
            </span>
          </md-outlined-button>
        </div>
      ) : null}
    </div>
  );
}
