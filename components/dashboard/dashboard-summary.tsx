import { CheckCircle2, MapPin, Tags, UsersRound } from "lucide-react";
import InfoTooltip from "@/components/ui/info-tooltip";
import { chipTone } from "./chart-palette";
import { getTotalRequests } from "@/lib/dashboard-utils";
import { cn } from "@/lib/utils";
import type { Request } from "@/types/request";

export default function DashboardSummary({
  requests,
  teamCount,
  categoryCount,
  branchCount,
}: {
  requests: Request[];
  teamCount: number;
  categoryCount: number;
  branchCount: number;
}) {
  const values = [
    ["Total outputs", getTotalRequests(requests), CheckCircle2, chipTone.green, "Total completed design outputs in this view. One request can produce more than one output."],
    ["Teams", teamCount, UsersRound, chipTone.amber, "Number of teams with completed requests in this view."],
    ["Work Areas", categoryCount, Tags, chipTone.blue, "Number of work areas (for example, Social Media or Campaign) shown in this view."],
    [
      "Branches",
      branchCount,
      MapPin,
      chipTone.gray,
      "Number of different branches named by the requests in this view. A request can name several branches, and some requests name none.",
    ],
  ] as const;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
      {values.map(([label, value, Icon, tone, help]) => (
        <section
          key={label}
          className="surface-panel min-w-0 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <div className="flex items-center gap-2.5">
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone)}>
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
            <InfoTooltip text={help} label={label} className="-ml-1.5" />
          </div>
          <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
        </section>
      ))}
    </div>
  );
}
