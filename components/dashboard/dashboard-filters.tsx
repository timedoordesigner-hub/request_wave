"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DashboardFilters } from "@/types/dashboard";
import type { Team } from "@/types/team";
import type { Branch } from "@/types/branch";
import BranchFilter from "@/components/requests/branch-filter";

function Select({
  label,
  value,
  onChange,
  options,
  groups,
  emptyLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options?: Array<{ value: string; label: string }>;
  groups?: Array<{ label: string; options: Array<{ value: string; label: string }> }>;
  emptyLabel: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-9 rounded-full border px-3 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20",
          value ? "border-primary bg-primary/10 text-primary" : "border-input bg-background",
        )}
      >
        <option value="">{emptyLabel}</option>
        {groups
          ? groups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </optgroup>
            ))
          : options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

export default function DashboardFilters({
  filters,
  onChange,
  onReset,
  teams,
  branches,
  years,
  defaultYear,
}: {
  filters: DashboardFilters;
  onChange: (key: keyof DashboardFilters, value: string) => void;
  onReset: () => void;
  teams: Team[];
  branches: Branch[];
  /** Years that have data, newest first. */
  years: string[];
  defaultYear: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select label="Year" value={filters.year} onChange={(value) => onChange("year", value)} emptyLabel="All years" options={years.map((year) => ({ value: year, label: year }))} />
      <Select label="Team" value={filters.team} onChange={(value) => onChange("team", value)} emptyLabel="All teams" options={teams.map((team) => ({ value: team.id, label: team.name }))} />
      {branches.length > 0 && <BranchFilter branches={branches} value={filters.branch} onChange={(value) => onChange("branch", value)} />}
      <Button
        variant="ghost"
        size="sm"
        className={cn(filters.year === defaultYear && !filters.team && !filters.branch && "text-muted-foreground/50")}
        onClick={onReset}
      >
        <RotateCcw className="size-3.5" /> Reset
      </Button>
    </div>
  );
}
