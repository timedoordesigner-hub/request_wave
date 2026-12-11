"use client";

import { useMemo, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { branchLabel, type Branch } from "@/types/branch";
import { cn } from "@/lib/utils";

/** Groups branches by region; branches without a region go last under "Lainnya". */
export function groupBranches(branches: Branch[]) {
  const groups = new Map<string, Branch[]>();
  for (const branch of branches) {
    const region = branch.region.trim() || "Lainnya";
    groups.set(region, [...(groups.get(region) ?? []), branch]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === "Lainnya" ? 1 : b === "Lainnya" ? -1 : a.localeCompare(b)))
    .map(([region, items]) => ({ region, items: items.sort((a, b) => a.name.localeCompare(b.name)) }));
}

/** Searchable, region-grouped branch filter (replaces a very long native select). */
export default function BranchFilter({
  branches,
  value,
  onChange,
}: {
  branches: Branch[];
  value: string;
  onChange: (branchId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = branches.find((branch) => branch.id === value);
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const visible = needle ? branches.filter((branch) => branchLabel(branch).toLowerCase().includes(needle)) : branches;
    return groupBranches(visible);
  }, [branches, query]);

  function choose(id: string) {
    onChange(id);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover.Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }}>
      <Popover.Trigger
        aria-label="Filter by branch"
        className={cn(
          "inline-flex h-10 max-w-64 cursor-pointer items-center gap-2 rounded-full border bg-card px-3.5 text-[13px] outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring/40",
          selected ? "border-[#16a34a] bg-[#16a34a]/10 font-medium text-[#15803d] dark:text-[#b8fab8]" : "border-input",
        )}
      >
        <MapPin className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{selected ? branchLabel(selected) : "All branches"}</span>
        <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className="flex max-h-[min(26rem,var(--available-height,26rem))] w-80 max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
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
              <button
                type="button"
                onClick={() => choose("")}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors hover:bg-muted",
                  !value && "bg-[#16a34a]/10 text-[#15803d] dark:text-[#b8fab8]",
                )}
              >
                All branches
                {!value && <Check className="size-4" aria-hidden="true" />}
              </button>
              {groups.map(({ region, items }) => (
                <div key={region} className="mt-1" role="group" aria-label={region}>
                  <p className="sticky top-0 z-10 flex items-center justify-between bg-popover/95 px-3 pb-1 pt-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground backdrop-blur">
                    {region}
                    <span className="font-semibold tabular-nums">{items.length}</span>
                  </p>
                  {items.map((branch) => {
                    const active = branch.id === value;
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => choose(branch.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-muted",
                          active && "bg-[#16a34a]/10 font-semibold text-[#15803d] dark:text-[#b8fab8]",
                        )}
                      >
                        <span className="truncate">{branch.name}</span>
                        {active && <Check className="size-4 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              ))}
              {!groups.length && <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Tidak ada branch yang cocok.</p>}
            </div>
            {value && (
              <div className="border-t border-border p-2">
                <button
                  type="button"
                  onClick={() => choose("")}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" /> Hapus filter branch
                </button>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
