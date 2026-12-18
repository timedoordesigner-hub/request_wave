"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Eye, EyeOff, Pencil, Search, Trash2 } from "lucide-react";
import { permanentlyDeleteRequests, setRequestsHiddenFromMaster } from "@/app/actions";
import type { Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import type { Pic } from "@/types/pic";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";

const PAGE_SIZE = 50;
type Visibility = "all" | "visible" | "hidden";

export default function TasksManager({
  requests,
  teams,
  categories,
  branches,
  pics,
}: {
  requests: Request[];
  teams: Team[];
  categories: Category[];
  branches: Branch[];
  pics: Pic[];
}) {
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const teamName = useMemo(() => new Map(teams.map((item) => [item.id, item.name])), [teams]);
  const categoryName = useMemo(() => new Map(categories.map((item) => [item.id, item.name])), [categories]);
  const branchLabel = useMemo(() => new Map(branches.map((item) => [item.id, item.region ? `${item.region} - ${item.name}` : item.name])), [branches]);
  const picName = useMemo(() => new Map(pics.map((item) => [item.id, item.name])), [pics]);
  // Usage Location = "Region - Branch, ..., Team"; PIC is the Requester.
  const usageLocation = (request: Request) =>
    [...request.branchIds.map((id) => branchLabel.get(id)), teamName.get(request.teamId) ?? request.teamId].filter(Boolean).join(", ");
  const requester = (request: Request) => request.picIds.map((id) => picName.get(id)).filter(Boolean).join(", ");
  const hiddenCount = requests.filter((request) => request.hidden).length;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return requests
      .filter((request) => (visibility === "all" ? true : visibility === "hidden" ? request.hidden : !request.hidden))
      .filter((request) => !team || request.teamId === team)
      .filter((request) => !needle || `${request.title} ${request.notionId} ${request.requestCode}`.toLowerCase().includes(needle))
      .sort((a, b) => b.requestDate.localeCompare(a.requestDate) || a.notionId.localeCompare(b.notionId));
  }, [requests, query, team, visibility]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const allOnPageSelected = paged.length > 0 && paged.every((request) => selected.has(request.id));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((current) => {
      const next = new Set(current);
      for (const request of paged) { if (allOnPageSelected) next.delete(request.id); else next.add(request.id); }
      return next;
    });
  }

  async function run(ids: string[], task: (formData: FormData) => Promise<void>, extra?: Record<string, string>) {
    if (!ids.length) return;
    setError("");
    setPending(true);
    try {
      const formData = new FormData();
      for (const id of ids) formData.append("id", id);
      for (const [key, value] of Object.entries(extra ?? {})) formData.set(key, value);
      await task(formData);
      setSelected(new Set());
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  const setHidden = (ids: string[], hidden: boolean) =>
    run(ids, setRequestsHiddenFromMaster, { hidden: String(hidden) });

  function permanentDelete(ids: string[], label: string) {
    if (!window.confirm(`Permanently delete ${label}? This cannot be undone.`)) return;
    void run(ids, permanentlyDeleteRequests);
  }

  const selectedIds = [...selected];
  const returnTo = "/manage/tasks";

  return (
    <div className="space-y-4">
      <section className="surface-panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">Master Data &middot; Output Overview</h2>
            <p className="text-xs text-muted-foreground">
              {filtered.length} of {requests.length} tasks · {hiddenCount} hidden. Deleting a task in the app only hides it here.
            </p>
          </div>
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Search tasks</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder="Search title or ID"
              className="h-10 w-full rounded-full border border-input bg-background pl-9 pr-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>
          <select
            aria-label="Filter by team"
            value={team}
            onChange={(event) => { setTeam(event.target.value); setPage(1); }}
            className="h-10 cursor-pointer rounded-full border border-input bg-background px-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All teams</option>
            {teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select
            aria-label="Filter by visibility"
            value={visibility}
            onChange={(event) => { setVisibility(event.target.value as Visibility); setPage(1); }}
            className="h-10 cursor-pointer rounded-full border border-input bg-background px-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          >
            <option value="all">All</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/50 px-5 py-3 text-[13px]">
            <span className="font-medium">{selectedIds.length} selected</span>
            <button type="button" disabled={pending} onClick={() => void setHidden(selectedIds, true)} className="h-8 cursor-pointer rounded-full border border-border px-3 font-medium hover:bg-muted disabled:opacity-50">Hide</button>
            <button type="button" disabled={pending} onClick={() => void setHidden(selectedIds, false)} className="h-8 cursor-pointer rounded-full border border-border px-3 font-medium hover:bg-muted disabled:opacity-50">Unhide</button>
            <button type="button" disabled={pending} onClick={() => permanentDelete(selectedIds, `${selectedIds.length} tasks`)} className="h-8 cursor-pointer rounded-full px-3 font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50">Delete permanently</button>
            <button type="button" onClick={() => setSelected(new Set())} className="ml-auto h-8 cursor-pointer rounded-full px-3 text-muted-foreground hover:bg-muted">Clear</button>
          </div>
        )}

        <div className="max-h-[40rem] overflow-auto border-t border-border">
          <table className="w-full min-w-[72rem] border-separate border-spacing-0 text-left text-[13px] [&_td]:border-b [&_td]:border-r [&_td]:border-border [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle [&_th]:border-b [&_th]:border-r [&_th]:border-border [&_th]:px-3 [&_th]:py-2.5 [&_td:last-child]:border-r-0 [&_th:last-child]:border-r-0">
            <thead className="sticky top-0 z-10 bg-muted text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="w-10 text-center"><input type="checkbox" aria-label="Select page" checked={allOnPageSelected} onChange={togglePage} /></th>
                <th className="font-medium">ID</th>
                <th className="font-medium">Task Title</th>
                <th className="w-20 text-center font-medium">Output</th>
                <th className="font-medium">Usage Location</th>
                <th className="font-medium">Project / Work Area</th>
                <th className="font-medium">Requester</th>
                <th className="font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((request) => (
                <tr key={request.id} className={request.hidden ? "bg-muted/40 text-muted-foreground" : "hover:bg-muted/50"}>
                  <td className="text-center"><input type="checkbox" aria-label={`Select ${request.title}`} checked={selected.has(request.id)} onChange={() => toggle(request.id)} /></td>
                  <td className="whitespace-nowrap font-mono text-xs">{request.notionId}</td>
                  <td className="max-w-[28rem]">
                    <span className={request.hidden ? "line-through" : ""}>{request.title}</span>
                    {request.hidden && <span className="ml-2 rounded-full bg-[#f59e0b]/15 px-2 py-0.5 text-xs font-medium text-[#b45309] dark:text-[#fcd34d]">Hidden</span>}
                  </td>
                  <td className="text-center">{request.outputCount}</td>
                  <td className="max-w-[24rem]">{usageLocation(request)}</td>
                  <td className="max-w-[18rem]">{categoryName.get(request.categoryId) ?? request.categoryId}</td>
                  <td>{requester(request)}</td>
                  <td className="text-center">
                    <div className="flex gap-1">
                      <Link href={`/requests/${request.id}/edit?returnTo=${encodeURIComponent(returnTo)}`} aria-label={`Edit ${request.title}`} className="flex size-8 items-center justify-center rounded-full bg-[#f59e0b]/15 text-[#b45309] transition-colors hover:bg-[#f59e0b]/25 dark:text-[#fcd34d]"><Pencil className="size-4" /></Link>
                      <button type="button" disabled={pending} aria-label={`${request.hidden ? "Unhide" : "Hide"} ${request.title}`} title={request.hidden ? "Unhide" : "Hide"} onClick={() => void setHidden([request.id], !request.hidden)} className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-border transition-colors hover:bg-muted disabled:opacity-50">{request.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
                      <button type="button" disabled={pending} aria-label={`Delete permanently ${request.title}`} title="Delete permanently" onClick={() => permanentDelete([request.id], `“${request.title}”`)} className="flex size-8 cursor-pointer items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="size-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!paged.length && <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">No tasks match.</td></tr>}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span>Page {currentPage} of {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="h-8 cursor-pointer rounded-full border border-border px-3 font-medium hover:bg-muted disabled:opacity-50">Previous</button>
              <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="h-8 cursor-pointer rounded-full border border-border px-3 font-medium hover:bg-muted disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </section>
      {error && <p className="text-[13px] text-destructive" role="alert">{error}</p>}
    </div>
  );
}
