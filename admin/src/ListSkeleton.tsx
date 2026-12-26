import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

const widths = ["w-3/4", "w-2/3", "w-1/2", "w-4/5"];
export function SkeletonRows({
  columns,
  rows = 5,
  thumbnail = false,
}: {
  columns: number;
  rows?: number;
  thumbnail?: boolean;
}) {
  return Array.from({ length: rows }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: columns }, (_, col) => (
        <td key={col}>
          {col === 0 ? (
            <div className="flex items-center gap-3">
              {thumbnail && <Skeleton className="size-10 shrink-0" />}
              <div className="grid min-w-24 flex-1 gap-2">
                <Skeleton className={"h-3 " + widths[row % 4]} />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
            </div>
          ) : col === columns - 1 ? (
            <div className="flex gap-2">
              <Skeleton className="h-7 w-14" />
              <Skeleton className="h-7 w-12" />
            </div>
          ) : (
            <Skeleton className={"h-3 min-w-10 " + widths[(row + col) % 4]} />
          )}
        </td>
      ))}
    </tr>
  ));
}
export function ActivitySkeleton() {
  return (
    <div role="status" className="divide-y">
      <span className="sr-only">正在加载用户动态</span>
      {widths.map((width) => (
        <div key={width} className="grid gap-2 py-4">
          <Skeleton className={"h-4 " + width} />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}
export function PageSkeleton({
  columns = 6,
  overview = false,
  detail = false,
}: {
  columns?: number;
  overview?: boolean;
  detail?: boolean;
}) {
  return (
    <div role="status" className="grid min-w-0 gap-5">
      <span className="sr-only">正在加载管理数据</span>
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-9 w-28" />
      </div>
      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {widths.map((width) => (
            <Card key={width}>
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-4 h-7 w-24" />
            </Card>
          ))}
        </div>
      )}
      {detail ? (
        <Card>
          <Skeleton className="mb-5 h-10 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </Card>
      ) : (
        <Card className="overflow-hidden !p-0">
          <div className="flex items-center justify-between px-5 py-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-9 w-1/3" />
          </div>
          <table aria-hidden="true">
            <tbody>
              <SkeletonRows columns={columns} thumbnail={columns === 6} />
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
