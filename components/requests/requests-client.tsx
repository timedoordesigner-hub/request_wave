"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import CategorySidebar from "./category-sidebar";
import InfoTooltip from "@/components/ui/info-tooltip";
import PageHeader from "@/components/ui/page-header";
import RequestCard from "./request-card";
import BranchFilter from "./branch-filter";
import type { Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import type { DashboardFilters } from "@/types/dashboard";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";
import { filterRequests, getTotalOutputs } from "@/lib/dashboard-utils";
import Pagination from "@/components/ui/pagination";

export default function RequestsClient({
  initialFilters,
  initialQuery,
  initialPage,
  requests,
  categories,
  teams,
  branches,
  canCreate,
}: {
  initialFilters: DashboardFilters;
  initialQuery: string;
  initialPage: number;
  requests: Request[];
  categories: Category[];
  teams: Team[];
  branches: Branch[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const selected = initialFilters.category;
  const page = Math.max(1, initialPage);
  const pageSize = 6;
  const completedRequests = requests.filter(
    (request) => request.status === "done",
  );
  const filtered = filterRequests(completedRequests, {
    ...initialFilters,
    status: "",
  }).filter((request) => {
    const haystack = [
      request.title,
      request.requestCode,
      request.notionId,
      request.teamId,
      request.designerId ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return !initialQuery || haystack.includes(initialQuery.toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  function buildPath(params: Record<string, string>) {
    const next = new URLSearchParams();
    Object.entries({ ...initialFilters, q: initialQuery, page: "", ...params }).forEach(
      ([key, value]) => {
        if (value) next.set(key, value);
      },
    );
    return `/requests${next.toString() ? `?${next}` : ""}`;
  }
  function update(params: Record<string, string>) {
    router.replace(buildPath(params));
  }
  // Preserves the current filters/search/page so deleting a request returns here instead of resetting to page 1.
  const returnTo = buildPath({ page: currentPage > 1 ? String(currentPage) : "" });
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
      <PageHeader eyebrow="Requests" title="Requests" description="Browse completed design work by work area and team." help="Browse and search completed design work by team and work area.">
        {canCreate && (
          <Link href="/requests/new" className="inline-flex h-9 items-center rounded-full bg-[#15803d] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#126915] focus-visible:ring-2 focus-visible:ring-ring">
            New request
          </Link>
        )}
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        <input
          defaultValue={initialQuery}
          onKeyDown={(event) => {
            if (event.key === "Enter") update({ q: event.currentTarget.value });
          }}
          placeholder="Search requests"
          aria-label="Search requests"
          className="h-10 w-full rounded-full border border-input bg-card px-4 text-[13px] outline-none transition-colors hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-72"
        />
        <select
          aria-label="Filter by team"
          value={initialFilters.team}
          onChange={(event) => update({ team: event.target.value })}
          className="h-10 cursor-pointer rounded-full border border-input bg-card px-3 text-[13px] outline-none transition-colors hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All teams</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>{team.name}</option>
          ))}
        </select>
        <BranchFilter branches={branches} value={initialFilters.branch} onChange={(branch) => update({ branch })} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <CategorySidebar
          categories={categories}
          requests={completedRequests}
          selected={selected}
          onSelect={(category) => update({ category })}
        />
        <section aria-live="polite" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <h2 className="text-[15px] font-semibold">
                {getTotalOutputs(filtered)} outputs
              </h2>
              <InfoTooltip
                label="outputs"
                text="Number of outputs from the requests currently shown after filtering and searching."
              />
            </div>
            {totalPages > 1 && (
              <p className="text-xs text-muted-foreground">
                Page {currentPage} of {totalPages}
              </p>
            )}
          </div>
          {filtered.length ? (
            paged.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                categories={categories}
                teams={teams}
                branches={branches}
                canManage={canCreate}
                returnTo={returnTo}
              />
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No requests match these filters. Try broadening your search.
            </p>
          )}
          <Pagination label="Pagination" totalPages={totalPages} currentPage={currentPage} onChange={(next) => update({ page: String(next) })} className="pt-3" />
        </section>
      </div>
    </div>
  );
}
