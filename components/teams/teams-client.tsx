"use client";

import { useState } from "react";
import CategoryHeatmap from "@/components/teams/category-heatmap";
import type { Category } from "@/types/category";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";
import { getMonthRange, getMonthlyCategoryRequests } from "@/lib/dashboard-utils";
import { today } from "@/lib/date-utils";
import PageHeader from "@/components/ui/page-header";

export default function TeamsClient({ requests, categories, teams }: { requests: Request[]; categories: Category[]; teams: Team[] }) {
  const currentYear = today().getFullYear();
  const [teamId, setTeamId] = useState("");
  const [year, setYear] = useState(currentYear);
  const years = Array.from(new Set([currentYear, ...requests.map((request) => Number(request.requestDate.slice(0, 4)))] )).sort((a, b) => b - a);
  const months = getMonthRange(year);
  const completedRequests = requests.filter((request) => request.status === "done" && (!teamId || request.teamId === teamId));
  const getSeries = (categoryId: string) => getMonthlyCategoryRequests(completedRequests, categoryId, months);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
      <PageHeader eyebrow="Teams" title="Teams" description="Compare completed design activity by work area." help="Compare completed outputs by work area and month.">
        <label className="sr-only" htmlFor="teams-year">Year</label>
        <select id="teams-year" value={year} onChange={(event) => setYear(Number(event.target.value))} className="h-9 cursor-pointer rounded-full border border-input bg-background px-3.5 text-[13px] font-medium outline-none transition-colors hover:border-primary/50 focus:border-ring focus:ring-2 focus:ring-ring/20">
          {years.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <label className="sr-only" htmlFor="teams-team">Team</label>
        <select id="teams-team" value={teamId} onChange={(event) => setTeamId(event.target.value)} className="h-9 cursor-pointer rounded-full border border-input bg-background px-3.5 text-[13px] font-medium outline-none transition-colors hover:border-primary/50 focus:border-ring focus:ring-2 focus:ring-ring/20">
          <option value="">All teams</option>
          {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
        </select>
      </PageHeader>
      <CategoryHeatmap categories={categories} getSeries={getSeries} />
    </div>
  );
}
