import { Skeleton } from "@/components/ui/skeleton.tsx";

// Shown for the split second a page is being fetched. Shaped like a typical page to avoid jumps.
export default function PageFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8" role="status" aria-label="Loading page">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="h-5 w-2/3" />
      <div className="grid gap-4 pt-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
      </div>
    </div>
  );
}
