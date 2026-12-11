"use client";

import { useMemo, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { branchLabel, type Branch } from "@/types/branch";
import { groupBranches } from "./branch-filter";
import { cn } from "@/lib/utils";

/**
 * Multi-select for branches: one compact field that opens a searchable list grouped by region.
 * Picked branches show as removable chips below the field. Branch choices are independent of the team.
 * Submits one `branchId` per pick.
 */
export default function BranchPicker({ branches, selected = [] }: { branches: Branch[]; selected?: string[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(() => new Set(selected));
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return groupBranches(needle ? branches.filter((branch) => branchLabel(branch).toLowerCase().includes(needle)) : branches);
  }, [branches, query]);
  const chosen = branches.filter((branch) => picked.has(branch.id));

  function set(ids: string[], on: boolean) {
    setPicked((current) => {
      const next = new Set(current);
      for (const id of ids) { if (on) next.add(id); else next.delete(id); }
      return next;
    });
  }

  return (
    <div>
      <p className="text-sm font-medium">Branches <span className="font-normal text-muted-foreground">(optional)</span></p>
      <Popover.Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }}>
        <Popover.Trigger
          aria-label="Pilih branch"
          className={cn(
            "mt-1.5 flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl border bg-background px-3 text-left text-[13px] outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring/40",
            picked.size ? "border-[#16a34a]" : "border-input",
          )}
        >
          <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn("flex-1 truncate", !picked.size && "text-muted-foreground")}>{picked.size ? `${picked.size} branch dipilih` : "Pilih branch"}</span>
          <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="z-50">
            <Popover.Popup className="flex max-h-[min(24rem,var(--available-height,24rem))] w-[min(26rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
              <div className="border-b border-border p-2.5">
                <label className="relative block">
                  <span className="sr-only">Cari branch</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    autoFocus
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari branch atau wilayah"
                    className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-[13px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                  />
                </label>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                {groups.map(({ region, items }) => {
                  const ids = items.map((branch) => branch.id);
                  const all = ids.every((id) => picked.has(id));
                  return (
                    <div key={region} className="mt-1 first:mt-0" role="group" aria-label={region}>
                      <div className="sticky top-0 z-10 flex items-center justify-between bg-popover/95 px-3 pb-1 pt-2.5 backdrop-blur">
                        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{region}</span>
                        <button type="button" onClick={() => set(ids, !all)} className="cursor-pointer text-[11px] font-semibold text-[#15803d] hover:underline dark:text-[#b8fab8]">
                          {all ? "Lepas semua" : "Pilih semua"}
                        </button>
                      </div>
                      {items.map((branch) => {
                        const on = picked.has(branch.id);
                        return (
                          <button
                            key={branch.id}
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            onClick={() => set([branch.id], !on)}
                            className={cn("flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-muted", on && "font-medium")}
                          >
                            <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-[#16a34a] bg-[#16a34a] text-white" : "border-input")}>
                              {on && <Check className="size-3" aria-hidden="true" />}
                            </span>
                            <span className="truncate">{branch.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
                {!groups.length && <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Tidak ada branch yang cocok.</p>}
              </div>
              <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs">
                <span className="tabular-nums text-muted-foreground">{picked.size} dipilih</span>
                <div className="flex gap-3">
                  {picked.size > 0 && <button type="button" onClick={() => setPicked(new Set())} className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">Hapus semua</button>}
                  <button type="button" onClick={() => setOpen(false)} className="cursor-pointer font-semibold text-[#15803d] hover:underline dark:text-[#b8fab8]">Selesai</button>
                </div>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {chosen.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Branch terpilih">
          {chosen.map((branch) => (
            <li key={branch.id} className="inline-flex items-center gap-1 rounded-full border border-[#16a34a]/40 bg-[#16a34a]/10 py-0.5 pl-3 pr-1 text-xs font-medium text-[#15803d] dark:text-[#b8fab8]">
              {branchLabel(branch)}
              <button type="button" aria-label={`Hapus ${branchLabel(branch)}`} onClick={() => set([branch.id], false)} className="flex size-5 cursor-pointer items-center justify-center rounded-full hover:bg-[#16a34a]/20"><X className="size-3" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      {[...picked].map((id) => <input key={id} type="hidden" name="branchId" value={id} />)}
    </div>
  );
}
