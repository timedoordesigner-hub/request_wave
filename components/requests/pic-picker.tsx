"use client";

import { useId, useMemo, useRef, useState } from "react";
import { UserRound, X } from "lucide-react";
import { searchPics } from "@/lib/pic-search";
import { cn } from "@/lib/utils";
import type { Pic } from "@/types/pic";

/**
 * Type-ahead multi-select for PICs. Typing "w" lists names starting with w ("Mr. Woyo", "Ms. Wita").
 * Arrow keys + Enter pick, Backspace on an empty field removes the last chip, Escape closes.
 * Controlled: the parent owns `value` (PIC ids) and submits them.
 */
export default function PicPicker({ pics, value, onChange, label = "PIC", compact = false }: { pics: Pic[]; value: string[]; onChange: (ids: string[]) => void; label?: string; compact?: boolean }) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const picked = useMemo(() => new Set(value), [value]);
  const byId = useMemo(() => new Map(pics.map((pic) => [pic.id, pic])), [pics]);
  const matches = useMemo(() => searchPics(pics, query, picked), [pics, query, picked]);
  const active = Math.min(cursor, Math.max(matches.length - 1, 0));

  function add(pic: Pic) {
    onChange([...value, pic.id]);
    setQuery("");
    setCursor(0);
    input.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setCursor(Math.min(active + 1, matches.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setCursor(Math.max(active - 1, 0)); }
    else if (event.key === "Enter") { if (open && matches[active]) { event.preventDefault(); add(matches[active]); } else if (open) event.preventDefault(); }
    else if (event.key === "Escape") setOpen(false);
    else if (event.key === "Backspace" && !query && value.length) onChange(value.slice(0, -1));
  }

  return (
    <div className="relative">
      {label && <p className="text-sm font-medium">{label} <span className="font-normal text-muted-foreground">(optional)</span></p>}
      <div
        onClick={() => input.current?.focus()}
        className={cn("flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-input bg-background px-2.5 py-1 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20", label && "mt-1.5", compact && "min-h-9")}
      >
        <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        {value.map((id) => (
          <span key={id} className="inline-flex items-center gap-1 rounded-full border border-[#16a34a]/40 bg-[#16a34a]/10 py-0.5 pl-2.5 pr-1 text-xs font-medium text-[#15803d] dark:text-[#b8fab8]">
            {byId.get(id)?.name ?? id}
            <button type="button" aria-label={`Hapus ${byId.get(id)?.name ?? id}`} onClick={() => onChange(value.filter((item) => item !== id))} className="flex size-5 cursor-pointer items-center justify-center rounded-full hover:bg-[#16a34a]/20"><X className="size-3" aria-hidden="true" /></button>
          </span>
        ))}
        <input
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={`Cari ${label || "PIC"}`}
          autoComplete="off"
          value={query}
          placeholder={value.length ? "" : "Ketik nama PIC…"}
          onChange={(event) => { setQuery(event.target.value); setCursor(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-[13px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      {open && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl">
          {matches.map((pic, index) => (
            <li
              key={pic.id}
              role="option"
              aria-selected={index === active}
              // mousedown (not click) so the input keeps focus and the list does not close first
              onMouseDown={(event) => { event.preventDefault(); add(pic); }}
              onMouseEnter={() => setCursor(index)}
              className={cn("cursor-pointer rounded-lg px-3 py-1.5 text-[13px]", index === active && "bg-muted")}
            >
              {pic.name}
            </li>
          ))}
          {!matches.length && <li className="px-3 py-3 text-center text-xs text-muted-foreground">{pics.length ? "Tidak ada PIC yang cocok. Tambah di Manage → PICs." : "Belum ada PIC. Tambah di Manage → PICs."}</li>}
        </ul>
      )}
    </div>
  );
}
