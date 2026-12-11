"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Building2, CalendarCheck, ChevronDown, Download, FileSpreadsheet, UserRound, Users, X } from "lucide-react";
import InfoTooltip from "@/components/ui/info-tooltip";
import { cn } from "@/lib/utils";
import { barBg, chartText, chipTone, readoutPill } from "./chart-palette";

import type { RecapMonth, RecapRank } from "@/lib/yearly-recap";

export type YearRecap = {
  months: RecapMonth[];
  total: number;
  teams: RecapRank[];
  branches: RecapRank[];
  pics: RecapRank[];
  range: string;
};


const card = "min-w-0 rounded-[16px] border border-[#e5e7eb] bg-white p-5 shadow-sm dark:border-[#262626] dark:bg-[#141414] sm:p-6";
const greenText = chartText;

function CardTitle({ title, subtitle, help }: { title: string; subtitle: string; help?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {help && <InfoTooltip text={help} label={title} />}
      </div>
      <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function KpiCard({ icon, tone, label, children }: { icon: ReactNode; tone: string; label: string; children: ReactNode }) {
  return (
    <div className={cn(card, "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0")}>
      <div className="flex items-center gap-2.5">
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone)}>{icon}</span>
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      </div>
      {children}
    </div>
  );
}

function initials(name: string) {
  const letters = name.replace(/^(mr|ms|mrs|kak)\.?\s+/i, "").trim().split(/\s+/).map((part) => part[0]).join("");
  return (letters || name).slice(0, 2).toUpperCase();
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export default function RecapYearly({ years, recaps }: { years: string[]; recaps: Record<string, YearRecap> }) {
  const [year, setYear] = useState(years[0]);
  const [active, setActive] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const data = recaps[year];
  const counts = data.months.map((month) => month.count);
  const total = data.total;
  const max = Math.max(0, ...counts);
  const peak = max > 0 ? counts.indexOf(max) : -1;
  const pct = (count: number) => (total ? Math.round((count / total) * 100) : 0);
  const maxBranch = Math.max(1, ...data.branches.map((item) => item.count));
  const maxTeam = Math.max(1, ...data.teams.map((item) => item.count));
  const topBranch = data.branches[0];
  const topTeam = data.teams[0];
  const topPic = data.pics[0];
  const maxPic = Math.max(1, ...data.pics.map((item) => item.count));

  // Hover or focus a bar to see its month details.
  const hover = (index: number) => ({
    onPointerEnter: () => setActive(index),
    onPointerLeave: () => setActive(null),
    onFocus: () => setActive(index),
    onBlur: () => setActive(null),
  });
  const shown = active ?? peak;
  const pill = peak < 0
    ? "Belum ada data"
    : active === null
      ? `Peak: ${data.months[peak].label} (${max})`
      : `${data.months[active].label}: ${data.months[active].count} task (${pct(data.months[active].count)}%)`;

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["Category", "Name", "Output", "Percentage"],
      ...data.months.map((month) => ["Month", `${month.label} ${year}`, month.count, `${pct(month.count)}%`]),
      ...data.branches.map((item) => ["Branch", item.name, item.count, ""]),
      ...data.teams.map((item) => ["Team", item.name, item.count, ""]),
      ...data.pics.map((item) => ["PIC (task)", item.name, item.count, ""]),
    ];
    // BOM so Excel reads UTF-8; CRLF per RFC 4180.
    const blob = new Blob(["﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Recap_${year}_Design_Workspace.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToast(`Laporan Recap ${year} diekspor — CSV ringkasan ${total} task berhasil diunduh.`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="page-container flex max-w-7xl flex-col gap-6">
      {/* Hero */}
      <header className={cn(card, "flex flex-col gap-5 md:flex-row md:items-center md:justify-between")}>
        <div className="min-w-0">
          <p className={cn("flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em]", greenText)}>
            <span className="size-1.5 rounded-full bg-[#16a34a]" aria-hidden="true" />
            Yearly recap
          </p>
          <h1 className="mt-2 text-xl font-semibold leading-tight tracking-tight sm:text-2xl">Recap {year}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{data.range}</span>
            <span aria-hidden="true">•</span>
            <span className="font-medium text-foreground/80">Designer Team</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative">
            <span className="sr-only">Pilih tahun recap</span>
            <select
              value={year}
              onChange={(event) => { setYear(event.target.value); setActive(null); }}
              className="h-9 cursor-pointer appearance-none rounded-full border border-input bg-background pl-4 pr-9 text-[13px] font-semibold tabular-nums text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
            >
              {years.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#15803d] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#126915] active:scale-[0.98]"
          >
            <Download className="size-4" aria-hidden="true" />
            Export
          </button>
        </div>
      </header>

      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5" aria-label="Ringkasan">
        <KpiCard icon={<CalendarCheck className="size-4" />} tone={chipTone.green} label={`Total Tasks ${year}`}>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">{total}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{peak >= 0 ? <>Bulan tersibuk: <span className={cn("font-semibold", greenText)}>{data.months[peak].label}</span></> : "Belum ada data"}</p>
        </KpiCard>
        <KpiCard icon={<Building2 className="size-4" />} tone={chipTone.amber} label="Top Branch">
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topBranch?.name}>{topBranch?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topBranch ? `${topBranch.count} task` : "Belum ada branch"}</p>
        </KpiCard>
        <KpiCard icon={<Users className="size-4" />} tone={chipTone.blue} label="Top Team">
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topTeam?.name}>{topTeam?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topTeam ? `${topTeam.count} task` : "Belum ada data"}</p>
        </KpiCard>
        <KpiCard icon={<UserRound className="size-4" />} tone={chipTone.green} label="Top PIC">
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topPic?.name}>{topPic?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topPic ? `${topPic.count} task` : "Belum ada PIC"}</p>
        </KpiCard>
      </section>

      {/* By month */}
      <section>
        <div className={cn(card, "flex flex-col")}>
          <div className="mb-6 flex items-start justify-between gap-3">
            <CardTitle
              title="By Month"
              subtitle="Total task tiap bulan. Bar hijau tua = bulan tersibuk."
              help="Jumlah task selesai setiap bulan. Arahkan kursor atau fokus ke bar untuk melihat detail."
            />
            <span aria-live="polite" className={cn(readoutPill, greenText)}>{pill}</span>
          </div>
          <div className="mt-auto grid h-56 items-stretch gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(data.months.length, 1)}, minmax(0, 1fr))` }} role="list" aria-label="Output per bulan">
            {data.months.map((month, i) => {
              const count = month.count;
              const isPeak = i === peak;
              const isActive = i === shown && active !== null;
              return (
                <button
                  key={month.key}
                  type="button"
                  role="listitem"
                  aria-label={`${month.label}: ${count} output, ${pct(count)}%`}
                  {...hover(i)}
                  className="flex min-w-0 cursor-pointer flex-col items-center justify-end rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span className={cn("mb-1.5 text-[11px] font-semibold tabular-nums", isPeak || isActive ? greenText : "text-muted-foreground")}>{count}</span>
                  <span className="flex w-full max-w-7 flex-1 items-end">
                    <span
                      style={{ height: `${max ? (count / max) * 100 : 0}%` }}
                      className={cn(
                        "w-full rounded-t-[4px] transition-colors",
                        isPeak ? barBg.peak : isActive ? barBg.hover : barBg.soft,
                      )}
                    />
                  </span>
                  <span className={cn("mt-2.5 text-[11px]", isPeak || isActive ? cn("font-bold", greenText) : "font-medium text-muted-foreground")}>{month.label}</span>
                </button>
              );
            })}
          </div>
        </div>

      </section>

      {/* Top requesting */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className={card}>
          <CardTitle
            title="Top Requesting Branch"
            subtitle="Branch dengan output terbanyak di tahun ini."
            help="Output dihitung penuh untuk setiap branch yang tercantum pada request. Sebagian request belum memiliki branch."
          />
          <ul className="mt-5 space-y-4">
            {data.branches.map((item) => (
              <li key={item.id}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground/80">{item.name}</span>
                  <span className="font-semibold tabular-nums">{item.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.name}: ${item.count} output`}>
                  <div className="h-full rounded-full bg-[#16a34a] dark:bg-[#22c55e]" style={{ width: `${(item.count / maxBranch) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {!data.branches.length && <p className="mt-5 text-sm text-muted-foreground">Belum ada branch pada request tahun ini.</p>}
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Request dengan beberapa branch dihitung pada setiap branch. Sebagian request belum memiliki branch.</p>
        </div>

        <div className={card}>
          <CardTitle
            title="Top Requesting Team"
            subtitle="Team dengan output terbanyak di tahun ini."
            help="Total output dari request yang selesai untuk masing-masing team."
          />
          <ul className="mt-5 space-y-4">
            {data.teams.map((item) => (
              <li key={item.id}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground/80">{item.name}</span>
                  <span className="font-semibold tabular-nums">{item.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.name}: ${item.count} output`}>
                  <div className="h-full rounded-full bg-[#f59e0b]" style={{ width: `${(item.count / maxTeam) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {!data.teams.length && <p className="mt-5 text-sm text-muted-foreground">Belum ada data team tahun ini.</p>}
        </div>

        <div className={cn(card, "md:col-span-2")}>
          <CardTitle
            title="Top Requesting PIC"
            subtitle="PIC yang paling sering request di tahun ini."
            help="Dihitung per task: satu task dengan beberapa PIC dihitung 1 untuk setiap PIC. PIC dicocokkan lewat ID task (Manage > PICs)."
          />
          <ul className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-2">
            {data.pics.map((item, index) => (
              <li key={item.id} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/15 text-xs font-semibold text-[#15803d] dark:text-[#86efac]" aria-hidden="true">{initials(item.name)}</span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-foreground/80"><span className="mr-1.5 tabular-nums text-muted-foreground">{index + 1}.</span>{item.name}</span>
                    <span className="font-semibold tabular-nums">{item.count} task</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.name}: ${item.count} task`}>
                    <div className="h-full rounded-full bg-[#16a34a] dark:bg-[#22c55e]" style={{ width: `${(item.count / maxPic) * 100}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {!data.pics.length && <p className="mt-5 text-sm text-muted-foreground">Belum ada data PIC tahun ini.</p>}
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Dihitung per task. Task tanpa PIC tidak ikut dihitung.</p>
        </div>

      </section>

      {/* Export toast */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-border bg-popover px-4 py-3.5 text-popover-foreground shadow-xl transition-all duration-200",
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#16a34a]/15 text-[#15803d] dark:text-[#86efac]">
          <FileSpreadsheet className="size-4" aria-hidden="true" />
        </span>
        <p className="text-xs">{toast}</p>
        <button type="button" onClick={() => setToast(null)} aria-label="Tutup notifikasi" className="cursor-pointer rounded-md p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
