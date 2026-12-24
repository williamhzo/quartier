import { Skeleton } from "@/components/ui/skeleton";

export default function MapLoading() {
  return (
    <div className="grid gap-6 px-4 py-6 lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-10 lg:px-6 xl:grid-cols-[25rem_minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col gap-4">
        <Skeleton className="h-18 w-60" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="min-h-0 flex-1 max-lg:hidden" />
      </div>
      <Skeleton className="max-lg:aspect-2/1" />
    </div>
  );
}
