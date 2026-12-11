"use client";

import { useState } from "react";
import DashboardCard from "./dashboard-card";
import Pagination from "@/components/ui/pagination";
import type { Category } from "@/types/category";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";

export default function RecentRequests({
  requests,
  categories,
  teams,
}: {
  requests: Request[];
  categories: Category[];
  teams: Team[];
}) {
  const categoryById = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const teamById = new Map(teams.map((team) => [team.id, team.name]));
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(requests.length / pageSize));
  const [currentPage, setCurrentPage] = useState(1);
  const visibleRequests = requests.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  return (
    <DashboardCard
      title="Recent Requests"
      subtitle="Latest completed requests in the selected view"
      help="Latest completed requests matching the selected filters."
    >
      {requests.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[13px]">
            <caption className="sr-only">Latest completed requests</caption>
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-xs text-muted-foreground">
                <th scope="col" className="px-4 py-2.5 font-medium">
                  ID
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Request
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Team
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Work Area
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRequests.map((request) => (
                <tr
                  key={request.id}
                  className="border-b border-border/70 last:border-0 transition-colors hover:bg-[#16a34a]/[0.05]"
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs tabular-nums text-muted-foreground">
                    {request.notionId}
                  </td>
                  <td className="max-w-56 truncate px-3 py-2.5 font-medium">
                    {request.title}
                  </td>
                  <td className="max-w-32 truncate px-3 py-2.5 text-muted-foreground">
                    {teamById.get(request.teamId) ?? "—"}
                  </td>
                  <td className="max-w-40 truncate px-3 py-2.5 text-muted-foreground">
                    {categoryById.get(request.categoryId) ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-5 py-10 text-center">
          <p className="text-sm font-medium">No requests found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try another filter.
          </p>
        </div>
      )}
      <Pagination label="Recent requests pagination" totalPages={totalPages} currentPage={currentPage} onChange={setCurrentPage} className="mt-4" />
    </DashboardCard>
  );
}
