// One palette for Dashboard and Recap Yearly so both pages read as the same system.
// Mark greens are light; text greens are one step darker to keep small text readable.
export const chartText = "text-[#15803d] dark:text-[#b8fab8]";

/** Bar / segment fills as background classes (HTML marks). */
export const barBg = {
  peak: "bg-[#16a34a] dark:bg-[#22c55e]",
  soft: "bg-[#bbf7d0] dark:bg-[#16a34a]/35",
  hover: "bg-[#4ade80]",
} as const;

/** Same fills as SVG `fill` classes. */
export const barFill = {
  peak: "fill-[#16a34a] dark:fill-[#22c55e]",
  soft: "fill-[#bbf7d0] dark:fill-[#16a34a]/35",
  hover: "fill-[#4ade80]",
} as const;

/** Pill used for the live readout next to a chart title. */
export const readoutPill = "shrink-0 rounded-lg border border-[#16a34a]/25 bg-[#16a34a]/10 px-2.5 py-1 text-[11px] font-semibold tabular-nums";

/** Icon chip tones for KPI cards. */
export const chipTone = {
  green: "bg-[#16a34a]/12 text-[#15803d] dark:text-[#86efac]",
  amber: "bg-[#f59e0b]/15 text-[#b45309] dark:text-[#fcd34d]",
  blue: "bg-[#2563eb]/15 text-[#1d4ed8] dark:text-[#93c5fd]",
  gray: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
} as const;
