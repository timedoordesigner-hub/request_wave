import { dateForMonth } from "@/lib/bulk-requests";
import type { Category } from "@/types/category";
import { displayTeamName } from "@/lib/team-name";
import type { Team } from "@/types/team";

export const maxMarkdownRows = 200;

// Work Area spellings in Notion exports -> actual DB names (compared via compact()).
const categoryAliases = new Map([
  ["campaign", ["campaign / event"]],
  ["event", ["campaign / event"]],
  ["property event", ["merchandise / property event"]],
  ["merchandise", ["merchandise / property event"]],
  ["marketing things", ["marketing things / ads"]],
  ["ads", ["marketing things / ads", "meta ads / custom ads"]],
  ["meta ads", ["meta ads / custom ads"]],
  ["custom ads", ["meta ads / custom ads"]],
  ["lms", ["lms / system"]],
  ["system", ["lms / system"]],
  ["offline ads", ["offline marketing"]],
  ["teacher support", ["admin/teacher support"]],
  ["training", ["training / team develop / bonding"]],
  ["training / team development", ["training / team develop / bonding"]],
  ["content media", ["content media social"]],
  ["content social media", ["content media social"]],
  ["curriculum", ["curriculum materials"]],
  ["branch interior", ["branch interior & exterior"]],
  ["branch", ["branch interior & exterior"]],
].map(([key, names]) => [compact(key as string), (names as string[]).map(compact)] as const));

// Lowercase letters/digits only: "Marketing Team (Online)" == "marketing team online".
function compact(value: string): string {
  return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
}

// Word order and "and" ignored: "Property Event / Merchandise" == "Merchandise / Property Event".
function tokenKey(value: string): string {
  return value.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && w !== "and").sort().join(" ");
}

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

// Typos like "Curricullum": allow 1-2 edits, only on names long enough to be unambiguous.
function closest<T>(key: string, items: T[], nameOf: (item: T) => string): T | null {
  if (key.length < 6) return null;
  const limit = key.length >= 10 ? 2 : 1;
  const hits = items.filter((item) => distance(key, compact(nameOf(item))) <= limit);
  return hits.length === 1 ? hits[0] : null;
}

export type MarkdownSourceRow = {
  notionId: string;
  title: string;
  usage: string;
  workArea: string;
  outputCount: number | null;
};

// One entry per (row, team): a row shared by two teams is imported once for each.
export type MarkdownImportRow = MarkdownSourceRow & {
  date: string;
  teamId: string | null;
  teamName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  status: "new" | "duplicate" | "invalid";
  reason?: string;
};

export type MarkdownImportSummary = {
  sourceRows: number;
  newRows: number;
  newOutputs: number;
  duplicateRows: number;
  invalidRows: number;
  byTeam: Record<string, { rows: number; outputs: number }>;
};

export type MarkdownClassifyOptions = {
  month: string; // YYYY-MM, authoritative for every row
  teams: Team[];
  categories: Category[];
  existing: Set<string>; // existingKey(teamId, notionId)
  onlyTeamId?: string; // team page: other teams' entries become invalid
};

export const existingKey = (teamId: string, notionId: string) => `${teamId}:${notionId}`;

export function normalizeMarkdownValue(value: string): string {
  return tokenKey(value);
}

const columnPatterns: [keyof MarkdownSourceRow, RegExp][] = [
  ["notionId", /^(notion )?id$|^no.?$/],
  ["usage", /location|lokasi|team|tim|penggunaan/],
  ["workArea", /work ?area|project|category|kategori|area/],
  ["outputCount", /output|jumlah/],
  ["title", /task|title|judul|name|nama/],
];

// Cells may hold links "[DESIGN-1](url)" or markdown noise; keep the readable text.
const cleanCell = (cell: string) => cell.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
const splitRow = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map(cleanCell);

// Default column order: ID | Task | Location | Work Area | Output. A header row (any order,
// e.g. "Usage Location | ID | Output Task | Project / Work Area | Task Title") overrides it.
// A trailing deadline cell is ignored.
export function parseTaskMarkdown(text: string): MarkdownSourceRow[] {
  const order: (keyof MarkdownSourceRow)[] = ["notionId", "title", "usage", "workArea", "outputCount"];
  let columns = order;
  const rows: MarkdownSourceRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) continue;
    const cells = splitRow(line);
    if (/^-*:?-+:?$/.test(cells[0]?.replace(/\s/g, "") ?? "")) continue; // |---|---|
    if (!cells.some((c) => /^DESIGN-/i.test(c))) {
      const mapped = cells.map((c) => columnPatterns.find(([, re]) => re.test(c.toLowerCase()))?.[0]);
      if (mapped.includes("notionId") && mapped.includes("title")) {
        // Unrecognised header cells fall back to the default column at that position,
        // unless that field is already claimed by another header.
        columns = mapped.map((m, i) => m ?? (order[i] && !mapped.includes(order[i]) ? order[i] : undefined)) as (keyof MarkdownSourceRow)[];
      }
      continue;
    }
    const row = { notionId: "", title: "", usage: "", workArea: "", output: "" } as Record<string, string>;
    cells.forEach((cell, i) => {
      const key = columns[i];
      if (!key) return;
      const field = key === "outputCount" ? "output" : key;
      if (!row[field]) row[field] = cell;
    });
    rows.push({
      notionId: row.notionId.toUpperCase().replace(/^DESIGN_/, "DESIGN-"),
      title: row.title,
      usage: row.usage,
      workArea: row.workArea,
      outputCount: row.output.trim() ? Number(row.output.trim()) : null,
    });
  }
  return rows;
}

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();

// Work Area -> existing category (alias, word order, typo tolerant), else null.
// "A + B" / "A, B" is one task: the first part that resolves decides.
function categoryFor(workArea: string, categories: Category[]): Category | null {
  const parts = workArea.split(/\s*(?:,|\+)\s*/).map(tidy).filter(Boolean);
  for (const part of parts) {
    const key = compact(part);
    const aliases = categoryAliases.get(key);
    const hits = categories.filter((c) => {
      const ck = compact(c.name);
      return ck === key || tokenKey(c.name) === tokenKey(part) || aliases?.includes(ck);
    });
    const found = hits[0] ?? closest(key, categories, (c) => c.name);
    if (found) return found;
  }
  return null;
}

// "[Team] - Regional Manager" and "Regional Manager" are the same team.
const teamKey = (name: string) => compact(name.replace(/^\s*\[team\]\s*-?\s*/i, ""));

function matchTeam(key: string, teams: Team[], marked: boolean): Team | null {
  const exact = teams.find((t) => teamKey(t.name) === key || compact(t.name) === key || (t.shortName && compact(t.shortName) === key && teams.filter((o) => o.shortName === t.shortName).length === 1));
  if (exact || !marked) return exact ?? null;
  // "Expansion" vs "Expansion Team": a single containment hit is safe enough.
  const inside = teams.filter((t) => {
    const tk = teamKey(t.name);
    return Math.min(tk.length, key.length) >= 4 && (tk.includes(key) || key.includes(tk));
  });
  return inside.length === 1 ? inside[0] : closest(key, teams, (t) => t.name.replace(/^\s*\[team\]\s*-?\s*/i, ""));
}

// "[Team] X" markers, plus bare parts that are exactly a team name (e.g. "Timedoor Academy").
// Marked names missing from the DB are returned in `unknown`.
function teamsFor(usage: string, teams: Team[]) {
  const found = new Map<string, Team>();
  const unknown: string[] = [];
  for (const raw of usage.split(/\s*,\s*/).filter(Boolean)) {
    // Location labels like "[Bali] Jimbaran" are ignored.
    const whole = teams.find((t) => compact(t.name) === compact(raw));
    if (whole) { found.set(whole.id, whole); continue; }
    const marked = raw.match(/\[Team\]\s*([^,\]]+)/i)?.[1];
    const bare = /\[[^\]]+\]/.test(raw) ? "" : raw;
    const label = tidy(marked ?? bare);
    const key = compact(label);
    if (!key) continue;
    const team = matchTeam(key, teams, !!marked);
    if (team) found.set(team.id, team);
    else if (marked) unknown.push(label);
  }
  return { found: [...found.values()], unknown };
}

export function classifyMarkdownRows(sourceRows: MarkdownSourceRow[], options: MarkdownClassifyOptions): MarkdownImportRow[] {
  const { month, teams, categories, existing, onlyTeamId } = options;
  const date = dateForMonth(month); // throws on an invalid month
  const seen = new Set<string>();

  return sourceRows.flatMap((source): MarkdownImportRow[] => {
    const { found, unknown } = teamsFor(source.usage, teams);
    const category = categoryFor(source.workArea, categories);
    const base = {
      ...source,
      date,
      teamId: null,
      teamName: found.map((t) => displayTeamName(t.name)).join(", ") || null,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? null,
    };
    const invalid = (reason: string): MarkdownImportRow[] => [{ ...base, status: "invalid", reason }];

    if (!/^DESIGN-[A-Za-z0-9_-]+$/.test(source.notionId)) return invalid("Notion ID is missing or invalid");
    if (!source.title) return invalid("Title is missing");
    if (source.outputCount === null || !Number.isInteger(source.outputCount) || source.outputCount < 1) return invalid("Output Task must be a positive whole number");
    if (!category) return invalid(source.workArea ? `Work Area "${source.workArea}" not in Manage > Work Areas` : "Work Area is blank");
    if (!found.length && !unknown.length) return invalid("No [Team] found in Usage Location");

    const entries: MarkdownImportRow[] = unknown.map((name) => ({ ...base, status: "invalid", reason: `Team "${name}" not in Manage > Teams` }));
    for (const team of found) {
      const entry = { ...base, teamId: team.id, teamName: displayTeamName(team.name) };
      const key = existingKey(team.id, source.notionId);
      if (onlyTeamId && team.id !== onlyTeamId) entries.push({ ...entry, status: "invalid", reason: "Belongs to another team" });
      else if (seen.has(key)) entries.push({ ...entry, status: "invalid", reason: "Duplicate Notion ID in this file" });
      else if (existing.has(key)) { seen.add(key); entries.push({ ...entry, status: "duplicate", reason: "Already exists for this team" }); }
      else { seen.add(key); entries.push({ ...entry, status: "new" }); }
    }
    return entries;
  });
}

export function summarizeMarkdownRows(rows: MarkdownImportRow[]): MarkdownImportSummary {
  const fresh = rows.filter((row) => row.status === "new");
  const byTeam: MarkdownImportSummary["byTeam"] = {};
  for (const row of fresh) {
    const name = row.teamName ?? "";
    byTeam[name] ??= { rows: 0, outputs: 0 };
    byTeam[name].rows += 1;
    byTeam[name].outputs += row.outputCount ?? 0;
  }
  return {
    sourceRows: rows.length,
    newRows: fresh.length,
    newOutputs: fresh.reduce((total, row) => total + (row.outputCount ?? 0), 0),
    duplicateRows: rows.filter((row) => row.status === "duplicate").length,
    invalidRows: rows.filter((row) => row.status === "invalid").length,
    byTeam,
  };
}
