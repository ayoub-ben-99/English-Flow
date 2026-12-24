import { SkeletonBlock } from "@/components/english/ui/Skeleton";

/** Route-level loading UI: page header, sidebar and content placeholders. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8" role="status" aria-busy="true">
      <span className="sr-only">جارٍ التحميل</span>
      <div className="space-y-8" aria-hidden="true">
        <SkeletonBlock className="h-8 w-48 rounded-lg" />
        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="hidden md:block">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          </aside>
          <div className="space-y-6">
            <SkeletonBlock className="h-48 w-full rounded-xl" />
            <SkeletonBlock className="h-48 w-full rounded-xl" />
            <SkeletonBlock className="h-48 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
