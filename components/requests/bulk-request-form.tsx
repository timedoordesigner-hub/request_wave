"use client";

import { useActionState, useState } from "react";
import { createRequests } from "@/app/actions";
import { today } from "@/lib/date-utils";
import BranchPicker from "@/components/requests/branch-picker";
import PicPicker from "@/components/requests/pic-picker";
import type { Pic } from "@/types/pic";
import type { Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import type { Team } from "@/types/team";

const selectClass =
  "mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20";
const inputClass =
  "h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20";

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type Row = { title: string; notionId: string; outputCount: string; picIds: string[] };

const emptyRow: Row = { title: "", notionId: "", outputCount: "1", picIds: [] };

export default function BulkRequestForm({
  teams,
  categories,
  branches = [],
  pics = [],
  fixedTeam,
  returnTo = "/requests",
}: {
  teams: Team[];
  categories: Category[];
  branches?: Branch[];
  pics?: Pic[];
  fixedTeam?: Team;
  returnTo?: string;
}) {
  const [state, action, pending] = useActionState(createRequests, null);
  const [rows, setRows] = useState<Row[]>([emptyRow, emptyRow, emptyRow]);
  const [now] = useState(() => today());
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(
    String(now.getMonth() + 1).padStart(2, "0"),
  );
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(String);

  function updateRow<K extends keyof Row>(index: number, key: K, value: Row[K]) {
    setRows((current) =>
      current.map((row, position) =>
        position === index ? { ...row, [key]: value } : row,
      ),
    );
  }

  const filledCount = rows.filter((row) => row.title || row.notionId).length;

  return (
    <form
      action={action}
      className="space-y-7 surface-panel p-5 sm:p-6"
    >
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="grid gap-4 sm:grid-cols-1">
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium">
            Year
            <select
              name="year"
              required
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
              className={selectClass}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Month
            <select
              name="month"
              required
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className={selectClass}
            >
              {monthNames.map((name, index) => (
                <option key={name} value={String(index + 1).padStart(2, "0")}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {fixedTeam ? (
          <div className="block text-sm font-medium">
            Team
            <input type="hidden" name="teamId" value={fixedTeam.id} />
            <div className="mt-1.5 flex h-10 w-full items-center rounded-xl border border-input bg-muted/60 px-3 text-[13px] text-muted-foreground">
              {fixedTeam.name}
            </div>
          </div>
        ) : (
          <label className="block text-sm font-medium">
            Team
            <select name="teamId" required className={selectClass}>
              <option value="">Choose a team</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-sm font-medium">
          Work Area
          <select name="categoryId" required className={selectClass}>
            <option value="">Choose a work area</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {branches.length > 0 && <BranchPicker branches={branches} />}
      </div>

      <div className="space-y-2 border-t border-border/80 pt-5">
        <div className="hidden gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[2rem_minmax(0,1fr)_14rem_7rem_5rem]">
          <span>#</span>
          <span>Title</span>
          <span>Notion ID</span>
          <span>Outputs</span>
          <span className="sr-only">Actions</span>
        </div>
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid gap-2 sm:grid-cols-[2rem_minmax(0,1fr)_14rem_7rem_5rem] sm:items-center"
          >
            <input type="hidden" name="picIds" value={JSON.stringify(row.picIds)} />
            <span className="text-sm text-muted-foreground">{index + 1}</span>
            <input
              name="title"
              value={row.title}
              onChange={(event) => updateRow(index, "title", event.target.value)}
              aria-label={`Title for row ${index + 1}`}
              placeholder="Title"
              className={inputClass}
            />
            <input
              name="notionId"
              value={row.notionId}
              onChange={(event) =>
                updateRow(index, "notionId", event.target.value)
              }
              aria-label={`Notion ID for row ${index + 1}`}
              placeholder="Notion ID"
              className={inputClass}
            />
            <input
              name="outputCount"
              type="number"
              min={1}
              step={1}
              required={Boolean(row.title || row.notionId)}
              value={row.outputCount}
              onChange={(event) =>
                updateRow(index, "outputCount", event.target.value)
              }
              aria-label={`Outputs for row ${index + 1}`}
              className={inputClass}
            />
            <button
              type="button"
              disabled={rows.length === 1}
              onClick={() =>
                setRows((current) =>
                  current.filter((_, position) => position !== index),
                )
              }
              className="h-9 cursor-pointer rounded-md px-2 text-sm text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Remove
            </button>
            {pics.length > 0 && (
              <div className="sm:col-span-3 sm:col-start-2">
                <PicPicker label="" compact pics={pics} value={row.picIds} onChange={(ids) => updateRow(index, "picIds", ids)} />
              </div>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setRows((current) => [...current, emptyRow])}
          className="h-9 cursor-pointer rounded-full border border-border px-4 text-[13px] font-medium transition-colors hover:border-primary hover:bg-primary/10 hover:text-[#15803d] dark:hover:text-[#b8fab8]"
        >
          + Add row
        </button>
      </div>

      {state?.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-10 cursor-pointer rounded-full bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-colors hover:bg-[#15803d] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending
          ? "Adding…"
          : filledCount === 1
            ? "Add 1 request"
            : `Add ${filledCount} requests`}
      </button>
    </form>
  );
}
