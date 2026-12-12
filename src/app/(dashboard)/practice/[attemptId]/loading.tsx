import { Skeleton } from "@/components/ui/skeleton";

export default function PracticeAttemptLoading() {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Skeleton className="h-10 w-full rounded-xl" />
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
