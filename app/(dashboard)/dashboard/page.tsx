import DashboardClient from "@/components/dashboard/dashboard-client";
import { getBranches, getCategories, getRequests, getTeams } from "@/lib/data";
import { getCurrentUser } from "@/lib/permissions";
import { today } from "@/lib/date-utils";
import type { DashboardFilters } from "@/types/dashboard";

export const dynamic = "force-dynamic";

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const params: RawSearchParams = await searchParams;
  const [requests, categories, teams, branches, user] = await Promise.all([
    getRequests(),
    getCategories(),
    getTeams(),
    getBranches(),
    getCurrentUser(),
  ]);
  const team = first(params.team);
  const category = first(params.category);
  const year = first(params.year);
  const branch = first(params.branch);
  const filters: DashboardFilters = {
    // No year in the URL = the current year. "all" = every year (filter value "").
    year: year === "all" ? "" : /^20dd$/.test(year) ? year : String(today().getFullYear()),
    team: teams.some((item) => item.id === team) ? team : "",
    category: categories.some((item) => item.id === category) ? category : "",
    branch: branches.some((item) => item.id === branch) ? branch : "",
    status: "",
  };

  return (
    <DashboardClient
      initialFilters={filters}
      requests={requests}
      categories={categories}
      teams={teams}
      branches={branches}
      canManage={user?.role === "PM"}
    />
  );
}

export const metadata = { title: "Dashboard | Output Overview" };
