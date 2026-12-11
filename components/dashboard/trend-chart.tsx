"use client";

import { useState } from "react";
import DashboardCard from "./dashboard-card";
import { barBg, chartText, readoutPill } from "./chart-palette";
import { cn } from "@/lib/utils";
import type { MonthPoint } from "@/lib/dashboard-utils";

// Kept for Sparkline, which uses the same peak color in SVG.
export const CHART_BAR = "#16a34a";

export default function TrendChart({ months }: { months: MonthPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = months.reduce((sum, point) => sum + (point.count ?? 0), 0);
  const available = months.filter((point) => point.count !== null);
  const avg = months.length ? Math.round(total / months.length) : 0;
  const max = Math.max(...available.map((point) => point.count ?? 0), 0);
  const peak = max > 0 ? months.findIndex((point) => point.count === max) : -1;
  const shown = active !== null && months[active] ? months[active] : peak >= 0 ? months[peak] : null;
  const pill = shown
    ? active === null
      ? `Peak: ${shown.shortLabel} (${shown.count})`
      : `${shown.shortLabel}: ${shown.count === null ? "—" : shown.count} outputs`
    : "No outputs yet";

  return (
    <DashboardCard
      title="Outputs Trend"
      subtitle={`All teams · ${total} outputs total · avg ${avg}/month`}
      help="Chart of completed outputs each month. The tallest bar is the busiest month. Hover or focus a month to inspect it."
      action={<span aria-live="polite" className={cn(readoutPill, chartText)}>{pill}</span>}
    >
      <div className="grid h-56 items-stretch gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(months.length, 1)}, minmax(0, 1fr))` }} aria-label="Completed outputs by month">
        {months.map((point, i) => {
          const isPeak = i === peak;
          const isActive = i === active;
          const count = point.count;
          return (
            <button
              key={point.key}
              type="button"
              aria-label={`${point.label}: ${count === null ? "no data" : `${count} outputs`}`}
              title={`${point.label}: ${count === null ? "no data" : `${count} outputs`}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="flex min-w-0 cursor-default flex-col items-center justify-end rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className={cn("mb-1.5 text-[11px] font-semibold tabular-nums", isPeak || isActive ? chartText : "text-muted-foreground")}>{count === null ? "—" : count}</span>
              <span className="flex w-full max-w-7 flex-1 items-end">
                <span
                  style={{ height: `${max && count !== null ? (count / max) * 100 : 0}%` }}
                  className={cn("w-full rounded-t-[4px] transition-colors duration-200 motion-reduce:transition-none", isPeak ? barBg.peak : isActive ? barBg.hover : barBg.soft)}
                />
              </span>
              <span className={cn("mt-2.5 text-[11px]", isPeak || isActive ? cn("font-semibold", chartText) : "font-medium text-muted-foreground")}>{point.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </DashboardCard>
  );
}
