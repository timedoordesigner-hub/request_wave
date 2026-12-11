import { branchLabel, type Branch } from "@/types/branch";
import type { Pic } from "@/types/pic";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";
import { filterRequests, getTotalOutputs } from "@/lib/dashboard-utils";
import { parseISODate } from "@/lib/date-utils";

export type RecapRank = { id: string; name: string; count: number };
export type RecapMonth = { key: string; label: string; count: number };

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const idMonths =["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const idDate = (value: string) => {
  const date = parseISODate(value);
  return `${date.getDate()} ${idMonths[date.getMonth()]}`;
};

/** Years that have completed requests, newest first (current year when there is none). */
export function recapYears(requests: Request[], fallback: number): string[] {
  const years = new Set(requests.filter((request) => request.status === "done").map((request) => request.requestDate.slice(0, 4)));
  return years.size ? [...years].sort((a, b) => Number(b) - Number(a)) : [String(fallback)];
}

/**
 * One yearly recap computed from the SAME set the Dashboard uses (done requests of the year,
 * outputs summed). Months, teams and branches are all derived from that one set, so they agree.
 * A request naming several branches adds its full output count to each branch.
 * PICs are counted per task: each request adds 1 to every PIC on it (never twice for one request).
 */
export function getYearlyRecap(requests: Request[], teams: Team[], branches: Branch[], year: string, pics: Pic[] = []) {
  const inYear = filterRequests(requests.filter((request) => request.status === "done"), { year, team: "", category: "", branch: "", status: "" });
  // Months run from the first to the last month that has data, so nothing in the year is dropped
  // and months with no output in between show as 0.
  const used = inYear.map((request) => Number(request.requestDate.slice(5, 7))).filter((month) => month >= 1 && month <= 12);
  const first = used.length ? Math.min(...used) : 1;
  const last = used.length ? Math.max(...used) : 0;
  const months: RecapMonth[] = Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => {
    const month = first + index;
    const key = `${year}-${String(month).padStart(2, "0")}`;
    return {
      key,
      label: monthNames[month - 1],
      count: getTotalOutputs(inYear.filter((request) => request.requestDate.startsWith(key))),
    };
  });
  const inRange = inYear;

  const teamCounts = new Map<string, number>();
  const branchCounts = new Map<string, number>();
  const picCounts = new Map<string, number>();
  for (const request of inRange) {
    teamCounts.set(request.teamId, (teamCounts.get(request.teamId) ?? 0) + request.outputCount);
    for (const id of new Set(request.branchIds)) branchCounts.set(id, (branchCounts.get(id) ?? 0) + request.outputCount);
    for (const id of new Set(request.picIds)) picCounts.set(id, (picCounts.get(id) ?? 0) + 1);
  }
  const rank = (counts: Map<string, number>, names: Map<string, string>, limit = 5): RecapRank[] =>
    [...counts]
      .map(([id, count]) => ({ id, name: names.get(id) ?? id, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, limit);

  const dates = inRange.map((request) => request.requestDate).sort();
  return {
    months,
    total: months.reduce((sum, month) => sum + month.count, 0),
    teams: rank(teamCounts, new Map(teams.map((team) => [team.id, team.name]))),
    branches: rank(branchCounts, new Map(branches.map((branch) => [branch.id, branchLabel(branch)]))),
    pics: rank(picCounts, new Map(pics.map((pic) => [pic.id, pic.name])), 10),
    range: dates.length ? `${idDate(dates[0])} – ${idDate(dates[dates.length - 1])} ${year}` : `Belum ada data ${year}`,
  };
}
