import { Card } from "../ui/Card";

export function WeatherSkeleton({ location }: { location: string }) {
  return (
    <Card title="Weather" subtitle={location.split(",")[0]}>
      <div aria-busy className="space-y-3">
        <div className="skeleton h-12 w-24 rounded-xl" />
        <div className="skeleton h-4 w-32" />
        <div className="skeleton h-4 w-48" />
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-paper-3" />
          ))}
        </div>
      </div>
    </Card>
  );
}
