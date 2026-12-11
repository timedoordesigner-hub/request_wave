import DashboardCard from "./dashboard-card";
import type { MonthPoint } from "@/lib/dashboard-utils";

export default function MonthlyTotal({ months }: { months: MonthPoint[] }) {
  return (
    <DashboardCard
      title="Monthly total"
      subtitle="Completed outputs by month"
      help="Completed outputs per month, based on the year and team filters above."
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {months.map((month) => (
          <div key={month.key} className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 transition-colors duration-200 hover:border-[#16a34a]/40 hover:bg-[#16a34a]/10 motion-reduce:transition-none">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{month.shortLabel}</p>
            <p className="mt-1 text-base font-semibold tabular-nums">{month.count === null ? "—" : month.count}</p>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}
