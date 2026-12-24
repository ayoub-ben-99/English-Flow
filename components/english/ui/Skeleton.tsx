import type { CSSProperties } from "react";

/**
 * Loading placeholders that mirror the real layout (cards, filter chips,
 * quiz panel) so the page does not jump when content arrives.
 * Used as Suspense fallbacks and while client data loads.
 */

type BlockProps = { className?: string; style?: CSSProperties };

export function SkeletonBlock({ className = "", style }: BlockProps) {
  return <div aria-hidden="true" className={`skeleton-shimmer ${className}`} style={style} />;
}

/** Announces loading to assistive tech while the visual placeholder is aria-hidden. */
function Busy({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Stack of word/grammar/sentence cards. */
export function SkeletonCards({ count = 4, label = "جارٍ التحميل" }: { count?: number; label?: string }) {
  return (
    <Busy label={label} className="mt-6 grid gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex flex-col gap-3 p-5" style={{ minHeight: 96 }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex w-full flex-col gap-2">
              <SkeletonBlock className="h-5 w-2/5 rounded-md" />
              <SkeletonBlock className="h-4 w-3/5 rounded-md" />
            </div>
            <SkeletonBlock className="h-11 w-11 shrink-0 rounded-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-5 w-14 rounded-md" />
            <SkeletonBlock className="h-5 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </Busy>
  );
}

/** Search box, category chips, level chips and progress bar above a list. */
export function SkeletonFilterBar({ part }: { part: "search" | "chips" | "progress" }) {
  if (part === "search") return <SkeletonBlock className="h-11 w-full rounded-full" />;
  if (part === "chips") {
    return (
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        {[64, 88, 72, 96, 80].map((w, i) => (
          <SkeletonBlock key={i} className="h-11 rounded-full" style={{ width: w }} />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      <div className="flex justify-between">
        <SkeletonBlock className="h-4 w-28 rounded-md" />
        <SkeletonBlock className="h-4 w-16 rounded-md" />
      </div>
      <SkeletonBlock className="h-2 w-full rounded-full" />
    </div>
  );
}

/** Quiz panel while the word list loads. */
export function SkeletonQuiz() {
  return (
    <Busy label="جارٍ تحميل الاختبار" className="mt-6">
      <div className="card flex flex-col items-center gap-5 p-8" style={{ minHeight: 220 }}>
        <SkeletonBlock className="h-4 w-24 rounded-md" />
        <SkeletonBlock className="h-8 w-56 max-w-full rounded-md" />
        <SkeletonBlock className="h-11 w-48 rounded-full" />
      </div>
    </Busy>
  );
}
