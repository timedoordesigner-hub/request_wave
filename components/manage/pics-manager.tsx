"use client";

import { useState } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { createPic, deletePic, renamePic } from "@/app/pic-actions";
import type { Pic } from "@/types/pic";

export default function PicsManager({ pics }: { pics: Pic[] }) {
  const [editing, setEditing] = useState<Pic | null>(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const visible = pics.filter((pic) => pic.name.toLowerCase().includes(query.trim().toLowerCase()));

  async function run(task: () => Promise<void>) {
    setError("");
    setPending(true);
    try { await task(); } catch (actionError) { setError(actionError instanceof Error ? actionError.message : "Something went wrong"); } finally { setPending(false); }
  }

  return (
    <div className="space-y-4">
      <section className="surface-panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1"><h2 className="text-[15px] font-semibold">PICs</h2><p className="text-xs text-muted-foreground">{visible.length} of {pics.length} PIC</p></div>
          <button type="button" onClick={() => { setAdding(true); setEditing(null); setError(""); }} className="h-9 cursor-pointer rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-[#15803d]">Add PIC</button>
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Cari PIC</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari PIC" className="h-10 w-full rounded-full border border-input bg-background pl-9 pr-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
          </label>
        </div>
        {adding && (
          <form className="flex gap-2 border-b border-border px-5 py-3" onSubmit={(event) => { event.preventDefault(); const formData = new FormData(event.currentTarget); void run(async () => { await createPic(formData); setAdding(false); }); }}>
            <input name="name" required maxLength={60} autoFocus placeholder="Nama PIC, mis. Mr. Woyo" aria-label="Nama PIC baru" className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
            <button type="submit" disabled={pending} className="h-9 cursor-pointer rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground disabled:opacity-60">{pending ? "Saving…" : "Create"}</button>
            <button type="button" onClick={() => { setAdding(false); setError(""); }} className="h-9 cursor-pointer rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted">Cancel</button>
          </form>
        )}
        <ul className="divide-y divide-border max-h-[36rem] overflow-y-auto">
          {visible.map((pic) => (
            <li key={pic.id} className="flex flex-wrap items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
              {editing?.id === pic.id ? (
                <form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); const formData = new FormData(event.currentTarget); void run(async () => { await renamePic(formData); setEditing(null); }); }}>
                  <input type="hidden" name="id" value={pic.id} />
                  <input name="name" required maxLength={60} defaultValue={pic.name} autoFocus className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
                  <button type="submit" disabled={pending} className="h-9 cursor-pointer rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground disabled:opacity-60">Save</button>
                  <button type="button" onClick={() => setEditing(null)} className="h-9 cursor-pointer rounded-full border border-border px-4 text-[13px] font-medium hover:bg-muted">Cancel</button>
                </form>
              ) : (
                <>
                  <p className="min-w-0 flex-1 truncate text-[13px] font-medium">{pic.name}</p>
                  <div className="flex gap-1">
                    <button type="button" aria-label={`Edit ${pic.name}`} onClick={() => { setEditing(pic); setError(""); }} className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#f59e0b]/15 text-[#b45309] transition-colors hover:bg-[#f59e0b]/25 dark:text-[#fcd34d]"><Pencil className="size-4" /></button>
                    <button type="button" aria-label={`Delete ${pic.name}`} disabled={pending} onClick={() => { if (window.confirm(`Delete ${pic.name}?`)) { const formData = new FormData(); formData.set("id", pic.id); void run(() => deletePic(formData)); } }} className="flex size-8 cursor-pointer items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="size-4" /></button>
                  </div>
                </>
              )}
            </li>
          ))}
          {!visible.length && <li className="px-5 py-8 text-center text-[13px] text-muted-foreground">{pics.length ? "No matching PICs." : "No PICs yet."}</li>}
        </ul>
      </section>
      {error && <p className="text-[13px] text-destructive" role="alert">{error}</p>}
    </div>
  );
}
