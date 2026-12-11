"use client";

import { useState } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { createBranch, deleteBranch, updateBranch } from "@/app/manage-actions";
import { branchLabel, type Branch } from "@/types/branch";

const inputClass = "mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20";

export default function BranchesManager({ branches }: { branches: Branch[] }) {
  const [editing, setEditing] = useState<Branch | null>(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const visible = branches.filter((branch) => branchLabel(branch).toLowerCase().includes(query.trim().toLowerCase()));

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setError("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    try {
      if (editing) await updateBranch(formData);
      else await createBranch(formData);
      closeForm();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  async function remove(branch: Branch) {
    if (!window.confirm(`Delete ${branchLabel(branch)}? This cannot be undone.`)) return;
    setError("");
    setPending(true);
    const formData = new FormData();
    formData.set("id", branch.id);
    try {
      await deleteBranch(formData);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="surface-panel overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold">Branches</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">Locations used by requests. A branch may be used by any team.</p>
          </div>
          <button type="button" onClick={() => { setCreating(true); setEditing(null); setError(""); }} className="h-9 cursor-pointer rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-[#15803d]">
            Add branch
          </button>
        </header>
        <div className="border-b border-border px-5 py-3">
          <label className="relative block max-w-sm">
            <span className="sr-only">Search branches</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search branch or region" className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
          </label>
          <p className="mt-2 text-xs tabular-nums text-muted-foreground">{visible.length} of {branches.length} branches</p>
        </div>
        <ul className="max-h-[36rem] divide-y divide-border overflow-y-auto">
          {visible.map((branch) => (
            <li key={branch.id} className="flex flex-wrap items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{branch.name}</p>
                {branch.region && <p className="mt-0.5 truncate text-xs text-muted-foreground">{branch.region}</p>}
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label={`Edit ${branchLabel(branch)}`} onClick={() => { setEditing(branch); setCreating(false); setError(""); }} className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#f59e0b]/15 text-[#b45309] transition-colors hover:bg-[#f59e0b]/25 dark:text-[#fcd34d]"><Pencil className="size-4" /></button>
                <button type="button" aria-label={`Delete ${branchLabel(branch)}`} disabled={pending} onClick={() => remove(branch)} className="flex size-8 cursor-pointer items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
          {!visible.length && <li className="px-5 py-8 text-center text-[13px] text-muted-foreground">{branches.length ? "No matching branches." : "No branches yet."}</li>}
        </ul>
      </section>
      {(creating || editing) && (
        <form onSubmit={submit} className="surface-panel space-y-5 p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold">{editing ? `Edit ${branchLabel(editing)}` : "New branch"}</h2>
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[13px] font-medium">Branch name<input name="name" required maxLength={80} defaultValue={editing?.name} className={inputClass} autoFocus /></label>
            <label className="block text-[13px] font-medium">Region <span className="font-normal text-muted-foreground">(optional)</span><input name="region" maxLength={60} defaultValue={editing?.region} placeholder="e.g. Bali" className={inputClass} /></label>
          </div>
          {error && <p className="text-[13px] text-destructive" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className="h-10 cursor-pointer rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-[#15803d] disabled:opacity-60">{pending ? "Saving…" : editing ? "Save changes" : "Create branch"}</button>
            <button type="button" onClick={closeForm} className="h-10 cursor-pointer rounded-full border border-border px-5 text-[13px] font-medium transition-colors hover:bg-muted">Cancel</button>
          </div>
        </form>
      )}
      {!creating && !editing && error && <p className="text-[13px] text-destructive" role="alert">{error}</p>}
    </div>
  );
}
