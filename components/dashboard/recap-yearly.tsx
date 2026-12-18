"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Building2, CalendarCheck, ChevronDown, Download, FileSpreadsheet, Sparkles, UserRound, Users, X } from "lucide-react";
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

/** A summary card that jumps to the section holding its details. */
function KpiCard({ icon, tone, label, target, onJump, children }: { icon: ReactNode; tone: string; label: string; target: string; onJump: (id: string) => void; children: ReactNode }) {
  return (
    <a
      href={`#${target}`}
      onClick={(event) => { event.preventDefault(); onJump(target); }}
      aria-label={`${label}: lihat detail`}
      className={cn(card, "block cursor-pointer outline-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0")}
    >
      <div className="flex items-center gap-2.5">
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone)}>{icon}</span>
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      </div>
      {children}
    </a>
  );
}

/** Ranked bars: the place number sits in a round badge left of the name. */
function RankList({ items, barClass, unit = "", startAt = 1, max: scale }: { items: RecapRank[]; barClass: string; unit?: string; startAt?: number; max?: number }) {
  const max = scale ?? Math.max(1, ...items.map((item) => item.count));
  return (
    <ul className="mt-5 space-y-4">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/15 text-xs font-semibold tabular-nums text-[#15803d] dark:text-[#86efac]" aria-label={`Peringkat ${startAt + index}`}>{startAt + index}</span>
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-foreground/80">{item.name}</span>
              <span className="shrink-0 font-semibold tabular-nums">{item.count}{unit}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.name}: ${item.count}${unit || " output"}`}>
              <div className={cn("h-full rounded-full", barClass)} style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export default function RecapYearly({ years, recaps }: { years: string[]; recaps: Record<string, YearRecap> }) {
  const [year, setYear] = useState(years[0]);
  const [active, setActive] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  // Scroll to a section, move focus there for keyboard/screen-reader users, and outline it briefly.
  function jumpTo(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
    setFlash(id);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 1600);
  }
  const section = (id: string, extra?: string) => cn(card, "scroll-mt-24 outline-none transition-shadow duration-300", flash === id && "ring-2 ring-[#16a34a]/60", extra);

  const data = recaps[year];
  const counts = data.months.map((month) => month.count);
  const total = data.total;
  const max = Math.max(0, ...counts);
  const peak = max > 0 ? counts.indexOf(max) : -1;
  const pct = (count: number) => (total ? Math.round((count / total) * 100) : 0);
  const topBranch = data.branches[0];
  const topTeam = data.teams[0];
  const topPic = data.pics[0];
  const maxPic = Math.max(1, ...data.pics.map((item) => item.count));
  // Mean task count per month shown on the chart (same months as the bars).
  const average = data.months.length ? Math.round(total / data.months.length) : 0;
  const averagePct = max ? Math.min(100, (average / max) * 100) : 0;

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
          <Link
            href={`/reveal?year=${year}`}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-input bg-background px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.98]"
          >
            <Sparkles className="size-4 text-[#16a34a]" aria-hidden="true" />
            Reveal
          </Link>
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
        <KpiCard icon={<CalendarCheck className="size-4" />} tone={chipTone.green} label={`Total Tasks ${year}`} target="recap-month" onJump={jumpTo}>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">{total}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{peak >= 0 ? <>Bulan tersibuk: <span className={cn("font-semibold", greenText)}>{data.months[peak].label}</span></> : "Belum ada data"}</p>
        </KpiCard>
        <KpiCard icon={<Building2 className="size-4" />} tone={chipTone.amber} label="Top Branch" target="recap-branch" onJump={jumpTo}>
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topBranch?.name}>{topBranch?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topBranch ? `${topBranch.count} task` : "Belum ada branch"}</p>
        </KpiCard>
        <KpiCard icon={<Users className="size-4" />} tone={chipTone.blue} label="Top Team" target="recap-team" onJump={jumpTo}>
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topTeam?.name}>{topTeam?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topTeam ? `${topTeam.count} task` : "Belum ada data"}</p>
        </KpiCard>
        <KpiCard icon={<UserRound className="size-4" />} tone={chipTone.green} label="Top PIC" target="recap-pic" onJump={jumpTo}>
          <p className="mt-3 truncate text-lg font-semibold tracking-tight" title={topPic?.name}>{topPic?.name ?? "—"}</p>
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{topPic ? `${topPic.count} task` : "Belum ada PIC"}</p>
        </KpiCard>
      </section>

      {/* By month */}
      <section>
        <div id="recap-month" tabIndex={-1} className={section("recap-month", "flex flex-col")}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <CardTitle
              title="By Month"
              subtitle="Total task tiap bulan. Bar hijau tua = bulan tersibuk."
              help="Jumlah task selesai setiap bulan. Garis putus-putus = rata-rata per bulan (total dibagi jumlah bulan yang tampil). Arahkan kursor atau fokus ke bar untuk melihat detail."
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(readoutPill, "text-muted-foreground")}>
                <span className="mr-1.5 inline-block h-0 w-4 border-t-2 border-dashed border-foreground/50 align-middle" aria-hidden="true" />
                Avg: {average}/bulan
              </span>
              <span aria-live="polite" className={cn(readoutPill, greenText)}>{pill}</span>
            </div>
          </div>
          {/* Plot: 20px headroom for the value above the tallest bar, 28px month-label row; the average line spans exactly the bar area. */}
          <div className="relative h-72 sm:h-80">
            <div className="pointer-events-none absolute inset-x-0 bottom-7 top-5" aria-hidden="true">
              <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground/45" style={{ bottom: `${averagePct}%` }} />
            </div>
            <div className="relative grid h-full gap-1.5 pt-5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(data.months.length, 1)}, minmax(0, 1fr))` }} role="list" aria-label="Output per bulan">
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
                    className="flex min-w-0 cursor-pointer flex-col rounded-md outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="flex min-h-0 w-full flex-1 items-end justify-center">
                      <span
                        style={{ height: `${max ? (count / max) * 100 : 0}%` }}
                        className={cn(
                          "relative w-full max-w-14 rounded-t-md transition-colors",
                          isPeak ? barBg.peak : isActive ? barBg.hover : barBg.soft,
                        )}
                      >
                        <span className={cn("absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded bg-white px-0.5 text-xs font-semibold tabular-nums dark:bg-[#141414]", isPeak || isActive ? greenText : "text-muted-foreground")}>{count}</span>
                      </span>
                    </span>
                    <span className={cn("flex h-7 items-center justify-center text-xs", isPeak || isActive ? cn("font-bold", greenText) : "font-medium text-muted-foreground")}>{month.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Top requesting */}
      <section className="grid gap-5 md:grid-cols-2">
        <div id="recap-branch" tabIndex={-1} className={section("recap-branch")}>
          <CardTitle
            title="Top Requesting Branch"
            subtitle="Branch dengan output terbanyak di tahun ini."
            help="Output dihitung penuh untuk setiap branch yang tercantum pada request. Sebagian request belum memiliki branch."
          />
          <RankList items={data.branches} barClass="bg-[#16a34a] dark:bg-[#22c55e]" />
          {!data.branches.length && <p className="mt-5 text-sm text-muted-foreground">Belum ada branch pada request tahun ini.</p>}
          <p className="mt-4 text-xs leading-5 text-muted-foreground">Request dengan beberapa branch dihitung pada setiap branch. Sebagian request belum memiliki branch.</p>
        </div>

        <div id="recap-team" tabIndex={-1} className={section("recap-team")}>
          <CardTitle
            title="Top Requesting Team"
            subtitle="Team dengan output terbanyak di tahun ini."
            help="Total output dari request yang selesai untuk masing-masing team."
          />
          <RankList items={data.teams} barClass="bg-[#f59e0b]" />
          {!data.teams.length && <p className="mt-5 text-sm text-muted-foreground">Belum ada data team tahun ini.</p>}
        </div>

        <div id="recap-pic" tabIndex={-1} className={section("recap-pic", "md:col-span-2")}>
          <CardTitle
            title="Top Requesting PIC"
            subtitle="PIC yang paling sering request di tahun ini."
            help="Dihitung per task: satu task dengan beberapa PIC dihitung 1 untuk setiap PIC. PIC dicocokkan lewat ID task (Manage > PICs)."
          />
          {/* Two columns read 1-5 then 6-10; both use the same bar scale so lengths compare across columns. */}
          <div className="grid gap-x-8 md:grid-cols-2">
            <RankList items={data.pics.slice(0, 5)} barClass="bg-[#16a34a] dark:bg-[#22c55e]" unit=" task" max={maxPic} />
            {data.pics.length > 5 && <RankList items={data.pics.slice(5)} barClass="bg-[#16a34a] dark:bg-[#22c55e]" unit=" task" startAt={6} max={maxPic} />}
          </div>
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
