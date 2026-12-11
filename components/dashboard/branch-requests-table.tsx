import OutputBreakdownPopover from "./output-breakdown-popover";
import { monthKey, parseISODate } from "@/lib/date-utils";
import { compareNotionId } from "@/lib/notion-id";
import { branchLabel, type Branch } from "@/types/branch";
import type { MonthPoint } from "@/lib/dashboard-utils";
import type { Category } from "@/types/category";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";

/** Monthly outputs attributed to each branch (a shared request is shown under each branch). */
export default function BranchRequestsTable({
  branches,
  categories,
  teams,
  requests,
  getSeries,
  canManage,
  returnTo,
}: {
  branches: Branch[];
  categories: Category[];
  teams: Team[];
  requests: Request[];
  getSeries: (id: string) => MonthPoint[];
  canManage: boolean;
  returnTo: string;
}) {
  const teamName = new Map(teams.map((team) => [team.id, team.name]));
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const rows = branches.map((branch) => ({ branch, series: getSeries(branch.id) }));
  const columns = rows[0]?.series ?? [];

  if (!rows.length) {
    return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Belum ada branch untuk ditampilkan.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[900px] border-collapse text-[13px]">
        <caption className="sr-only">Outputs by branch and period</caption>
        <thead>
          <tr className="border-b border-border bg-muted/60 text-left text-xs text-muted-foreground">
            <th scope="col" className="sticky left-0 z-20 w-44 border-r border-border bg-muted px-4 py-3 font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.15)]">Branch</th>
            {columns.map((month) => <th key={month.key} scope="col" className="px-3 py-3 text-center font-medium">{month.shortLabel}</th>)}
            <th scope="col" className="sticky right-0 z-20 border-l border-border bg-muted px-4 py-3 text-right font-medium shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.15)]">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ branch, series }) => {
            const label = branchLabel(branch);
            const total = series.reduce((sum, point) => sum + (point.count ?? 0), 0);
            return (
              <tr key={branch.id} className="border-b border-border/70 last:border-0 transition-colors hover:bg-[#16a34a]/[0.05]">
                <th scope="row" title={label} className="sticky left-0 z-10 max-w-44 truncate border-r border-border bg-card px-4 py-3 text-left font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">{label}</th>
                {series.map((point) => {
                  const matches = point.count === null ? [] : requests.filter((request) =>
                    request.branchIds.includes(branch.id) && monthKey(parseISODate(request.requestDate)) === point.key,
                  );
                  const items = [...matches].sort((a, b) => compareNotionId(a.notionId, b.notionId)).map((request) => ({
                    id: request.id,
                    title: request.title,
                    team: teamName.get(request.teamId) ?? "Unknown team",
                    workArea: categoryName.get(request.categoryId) ?? "Unknown work area",
                    outputCount: request.outputCount,
                  }));
                  return (
                    <td key={point.key} className="px-3 py-3 text-center tabular-nums">
                      {point.count === null ? "—" : (
                        <OutputBreakdownPopover
                          value={point.count}
                          monthLabel={point.label}
                          rowLabel={label}
                          sourceLabel="Teams"
                          groupCount={new Set(matches.map((request) => request.teamId)).size}
                          items={items}
                          canManage={canManage}
                          returnTo={returnTo}
                        />
                      )}
                    </td>
                  );
                })}
                <td className="sticky right-0 z-10 border-l border-border bg-card px-4 py-3 text-right font-semibold tabular-nums shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.08)]">{total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
