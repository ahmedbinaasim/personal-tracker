import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div className="pt-2">
      <div className="skeleton mb-6 h-12 w-48" />
      <Skeleton />
    </div>
  );
}
