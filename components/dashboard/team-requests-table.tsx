import Link from "next/link";
import OutputBreakdownPopover from "./output-breakdown-popover";
import { monthKey, parseISODate } from "@/lib/date-utils";
import { compareNotionId } from "@/lib/notion-id";
import type { MonthPoint } from "@/lib/dashboard-utils";
import type { Category } from "@/types/category";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";

export default function TeamRequestsTable({
  teams,
  categories,
  requests,
  getSeries,
  canManage,
  returnTo,
}: {
  teams: Team[];
  categories: Category[];
  requests: Request[];
  getSeries: (id: string) => MonthPoint[];
  canManage: boolean;
  returnTo: string;
}) {
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  const rows = teams.map((team) => ({ team, series: getSeries(team.id) }));
  const columns = rows[0]?.series ?? [];
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[900px] border-collapse text-[13px]">
        <caption className="sr-only">Outputs by team and period</caption>
        <thead>
          <tr className="border-b border-border bg-muted/60 text-left text-xs text-muted-foreground">
            <th
              scope="col"
              className="sticky left-0 z-20 w-40 border-r border-border bg-muted/90 px-4 py-3 font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.15)]"
            >
              Team
            </th>
            {columns.map((month) => (
              <th
                key={month.key}
                scope="col"
                className="px-3 py-3 text-center font-medium"
              >
                {month.shortLabel}
              </th>
            ))}
            <th
              scope="col"
              className="sticky right-0 z-20 border-l border-border bg-muted/90 px-4 py-3 text-right font-medium shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.15)]"
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ team, series }) => {
            const total = series.reduce(
              (sum, point) => sum + (point.count ?? 0),
              0,
            );
            return (
              <tr
                key={team.id}
                className="border-b border-border/70 last:border-0 transition-colors hover:bg-[#16a34a]/[0.05] "
              >
                <th
                  scope="row"
                  className="sticky left-0 z-10 max-w-40 truncate border-r border-border bg-card px-4 py-3 text-left font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]"
                  title={team.name}
                >
                  <Link href={`/teams/${team.id}`} className="hover:underline">
                    {team.name}
                  </Link>
                </th>
                {series.map((point) => {
                  const monthRequests = point.count === null
                    ? []
                    : requests.filter(
                        (request) =>
                          request.teamId === team.id &&
                          monthKey(parseISODate(request.requestDate)) === point.key,
                      );
                  const items = [...monthRequests]
                    .sort((a, b) => compareNotionId(a.notionId, b.notionId))
                    .map((request) => ({
                      id: request.id,
                      title: request.title,
                      team: team.name,
                      workArea: categoryNameById.get(request.categoryId) ?? "Unknown work area",
                      outputCount: request.outputCount,
                    }));
                  const groupCount = new Set(monthRequests.map((request) => request.categoryId)).size;
                  return (
                    <td key={point.key} className="px-3 py-3 text-center tabular-nums">
                      {point.count === null ? "—" : (
                        <OutputBreakdownPopover
                          value={point.count}
                          monthLabel={point.label}
                          rowLabel={team.name}
                          sourceLabel="Work areas"
                          groupCount={groupCount}
                          items={items}
                          canManage={canManage}
                          returnTo={returnTo}
                        />
                      )}
                    </td>
                  );
                })}
                <td className="sticky right-0 z-10 border-l border-border bg-card px-4 py-3 text-right font-semibold tabular-nums shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                  {total}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
