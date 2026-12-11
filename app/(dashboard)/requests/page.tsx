import RequestsClient from "@/components/requests/requests-client";
import { getBranches, getCategories, getRequests, getTeams } from "@/lib/data";
import { getCurrentUser } from "@/lib/permissions";
import type { DashboardFilters } from "@/types/dashboard";

export const dynamic = "force-dynamic";

type RawSearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

export default async function RequestsPage({
  searchParams,
}: PageProps<"/requests">) {
  const params: RawSearchParams = await searchParams;
  const [requests, loadedCategories, teams, branches, user] = await Promise.all([
    getRequests(),
    getCategories(),
    getTeams(),
    getBranches(),
    getCurrentUser(),
  ]);
  const filters: DashboardFilters = {
    year: first(params.year),
    team: first(params.team),
    category: first(params.category),
    branch: first(params.branch),
    status: "",
  };
  return (
    <RequestsClient
      initialPage={Math.max(1, Number.parseInt(first(params.page), 10) || 1)}
      initialFilters={filters}
      initialQuery={first(params.q)}
      requests={requests}
      categories={loadedCategories}
      teams={teams}
      branches={branches}
      canCreate={user?.role === "PM"}
    />
  );
}

export const metadata = { title: "Requests | Output Overview" };
