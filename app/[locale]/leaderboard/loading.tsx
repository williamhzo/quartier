import { Skeleton } from "@/components/ui/skeleton";

export default function LeaderboardLoading() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-12 lg:px-6">
      <Skeleton className="h-18 w-full max-w-md" />
      <Skeleton className="mt-2 h-5 w-64" />
      <Skeleton className="mt-4 h-20 w-full sm:h-9 sm:w-88" />
      <Skeleton className="mt-12 h-14 w-full max-w-lg" />
      <Skeleton className="mt-5 h-154 w-full" />
    </div>
  );
}
