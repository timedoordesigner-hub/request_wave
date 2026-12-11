import { dateForMonth } from "@/lib/bulk-requests";
import type { Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import { matchUsageBranches } from "@/lib/branch-match";
import { picKey, picSlug, splitPicNames, maxPicName } from "@/lib/pic-import";
import type { Pic } from "@/types/pic";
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
  /** Raw PIC cell; present only when the file has a PIC column. */
  pic?: string;
};

// One entry per (row, team): a row shared by two teams is imported once for each.
export type MarkdownImportRow = MarkdownSourceRow & {
  date: string;
  teamId: string | null;
  teamName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  branchIds: string[];
  branchNames: string[];
  /** True when the file has a PIC column with a value for this row: its PICs replace the saved ones. */
  picSet: boolean;
  picNames: string[];
  picIds: string[];
  /** PICs in this row that do not exist yet; created together with the import. */
  newPics: Pic[];
  // "update": (team, Notion ID) already exists; import overwrites its title, work area and output.
  status: "new" | "update" | "invalid";
  reason?: string;
  /** True when the only problem is a missing team: the user can pick one in the preview. */
  needsTeam?: boolean;
  note?: string; // informational; the row is still imported
  existingIds?: string[];
};

export type MarkdownImportSummary = {
  sourceRows: number;
  newRows: number;
  newOutputs: number;
  updateRows: number;
  updateOutputs: number;
  invalidRows: number;
  byTeam: Record<string, { rows: number; outputs: number }>;
};

export type MarkdownClassifyOptions = {
  month: string; // YYYY-MM, authoritative for every row
  teams: Team[];
  categories: Category[];
  branches?: Branch[];
  pics?: Pic[];
  existing: Map<string, string[]>; // existingKey(teamId, notionId) -> request ids
  onlyTeamId?: string; // team page: other teams' entries become invalid
};

export const existingKey = (teamId: string, notionId: string) => `${teamId}:${notionId}`;

export function normalizeMarkdownValue(value: string): string {
  return tokenKey(value);
}

type Field = keyof MarkdownSourceRow;
const columnPatterns: [Field, RegExp][] = [
  ["pic", /^pic$|^pic|pic$|requester|peminta/],
  ["notionId", /^(notion\s*)?id$|^no\.?$|^kode$/],
  ["usage", /location|lokasi|\bteam\b|\btim\b|penggunaan|usage/],
  ["workArea", /work\s*area|project|category|kategori|\barea\b/],
  ["outputCount", /output|jumlah|qty|total/],
  ["title", /task|title|judul|name|nama|deskripsi/],
];
const defaultOrder: Field[] = ["notionId", "title", "usage", "workArea", "outputCount"];
const idPattern = /DESIGN[-_\s]?\d+/i;

// Strips what breaks matching but is invisible: BOM, zero-width chars, NBSP, full-width forms,
// and markdown links "[DESIGN-1](url)" / bold / code ticks.
const cleanCell = (cell: string) =>
  cell
    .normalize("NFKC")
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/ /g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Splits on "|" but keeps an escaped "\|" inside the cell.
function splitPipeRow(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  const body = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < body.length; i++) {
    if (body[i] === "\\" && body[i + 1] === "|") { cell += "|"; i++; }
    else if (body[i] === "|") { cells.push(cell); cell = ""; }
    else cell += body[i];
  }
  cells.push(cell);
  return cells.map(cleanCell);
}

function splitCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === "\t" || ch === ";") { cells.push(cell); cell = ""; }
    else cell += ch;
  }
  cells.push(cell);
  return cells.map(cleanCell);
}

const isSeparator = (cells: string[]) => cells.some(Boolean) && cells.every((c) => /^:?-{2,}:?$|^$/.test(c.replace(/\s/g, "")));

function mapHeader(cells: string[]): Field[] | null {
  const mapped = cells.map((c) => columnPatterns.find(([, re]) => re.test(c.toLowerCase()))?.[0]);
  if (!mapped.includes("notionId") || !mapped.includes("title")) return null;
  // An unrecognised header word keeps the default field for that position when it is still free.
  return mapped.map((m, i) => m ?? (defaultOrder[i] && !mapped.includes(defaultOrder[i]) ? defaultOrder[i] : undefined)) as Field[];
}

// "2", "2 outputs", "2.0" -> 2. Anything else ("1.5", "abc", "-1") -> NaN so it is reported, not guessed.
function parseOutput(raw: string): number | null {
  const value = raw.replace(/\b(outputs?|pcs|buah|items?)\b/gi, "").replace(/\s/g, "");
  if (!value) return null;
  return /^\d+([.,]0+)?$/.test(value) ? Number(value.replace(/[.,]0+$/, "")) : Number.NaN;
}

function toRow(cells: string[], columns: Field[]): MarkdownSourceRow {
  const row: Record<string, string> = { notionId: "", title: "", usage: "", workArea: "", outputCount: "", pic: "" };
  cells.forEach((cell, i) => { const key = columns[i]; if (key && !row[key]) row[key] = cell; });
  // The ID may sit in an unexpected column: take the first cell that looks like one.
  const idCell = idPattern.test(row.notionId) ? row.notionId : cells.find((c) => idPattern.test(c)) ?? row.notionId;
  const id = idCell.match(idPattern)?.[0];
  return {
    ...(columns.includes("pic") ? { pic: row.pic } : {}),
    notionId: id ? id.toUpperCase().replace(/^DESIGN[_\s]?/, "DESIGN-").replace(/^DESIGN--/, "DESIGN-") : idCell,
    title: row.title,
    usage: row.usage,
    workArea: row.workArea,
    outputCount: parseOutput(row.outputCount),
  };
}

// Pipe tables. Default column order: ID | Task | Location | Work Area | Output. The header row
// (any order/language, e.g. "Usage Location | ID | Output Task | Project / Work Area | Task Title")
// overrides it; extra columns such as Deadline are ignored. Inside a table with a recognised header,
// a row without an ID is still returned so it is reported as invalid instead of silently vanishing.
function parsePipeTables(text: string): MarkdownSourceRow[] {
  const rows: MarkdownSourceRow[] = [];
  let columns = defaultOrder;
  let inTable = false;
  let previous: string[] | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes("|")) { previous = null; inTable = false; continue; }
    const cells = splitPipeRow(line);
    if (isSeparator(cells)) {
      const header: Field[] | null = previous && mapHeader(previous);
      inTable = !!header;
      columns = header ?? defaultOrder;
      previous = null;
      continue;
    }
    if (cells.some((c) => idPattern.test(c)) || (inTable && cells.some(Boolean))) { rows.push(toRow(cells, columns)); continue; }
    previous = cells; // possibly a header; confirmed by the separator line after it
  }
  return rows;
}

// Fallback for CSV / TSV / Notion "table as text" exports: a header line, then one row per line.
function parseDelimited(text: string): MarkdownSourceRow[] {
  let source = text.trim();
  // Some exports wrap everything in one quoted string with literal "\n" escapes.
  if (source.startsWith('"') && !source.includes("\n")) {
    try { const decoded = JSON.parse(source); if (typeof decoded === "string") source = decoded; } catch { /* keep raw */ }
  }
  const rows: MarkdownSourceRow[] = [];
  let columns: Field[] | null = null;
  for (const line of source.split(/\r?\n/)) {
    if (!idPattern.test(line)) {
      // "[18]{ID:string,Output Task:string,...}" style header, or a plain CSV header
      const names = line.match(/\{([^}]*)\}/)?.[1]?.split(",").map((n) => cleanCell(n.replace(/:\s*\w+$/, "")));
      const header = mapHeader(names ?? splitCsvRow(line));
      if (header) columns = header;
      continue;
    }
    if (columns) rows.push(toRow(splitCsvRow(line), columns));
  }
  return rows;
}

export function parseTaskMarkdown(text: string): MarkdownSourceRow[] {
  const clean = text.replace(/^﻿/, "");
  const piped = parsePipeTables(clean);
  return piped.length ? piped : parseDelimited(clean);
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
  if (exact) return exact;
  if (!marked) {
    // Bare "YCWC" -> "Big Event YCWC": a whole word of exactly one team name.
    const byWord = key.length >= 4 ? teams.filter((t) => t.name.toLowerCase().split(/[^a-z0-9]+/).includes(key)) : [];
    return byWord.length === 1 ? byWord[0] : null;
  }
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
  const { month, teams, categories, existing, onlyTeamId, branches = [], pics = [] } = options;
  const date = dateForMonth(month); // throws on an invalid month
  const seen = new Set<string>();
  // PIC names resolve to saved PICs (case/punctuation-insensitive); unknown names become new PICs, one id per person.
  const picByKey = new Map(pics.map((pic) => [picKey(pic.name), pic] as const));
  const usedPicIds = new Set(pics.map((pic) => pic.id));
  const savedPicIds = new Set(pics.map((pic) => pic.id));
  const resolvePic = (name: string): Pic => {
    const known = picByKey.get(picKey(name));
    if (known) return known;
    const base = `pic-${picSlug(name) || "pic"}`;
    let id = base;
    for (let n = 2; usedPicIds.has(id); n++) id = `${base}-${n}`;
    usedPicIds.add(id);
    const pic = { id, name };
    picByKey.set(picKey(name), pic);
    return pic;
  };

  return sourceRows.flatMap((source): MarkdownImportRow[] => {
    const { found, unknown } = teamsFor(source.usage, teams);
    const category = categoryFor(source.workArea, categories);
    const location = matchUsageBranches(source.usage, branches);
    const picCell = source.pic === undefined ? null : source.pic.trim();
    const picNames = picCell ? splitPicNames(picCell) : [];
    const resolved = picNames.map(resolvePic);
    const picTooLong = picNames.find((name) => name.length > maxPicName);
    const base = {
      ...source,
      picSet: picNames.length > 0,
      picNames: resolved.map((pic) => pic.name),
      picIds: resolved.map((pic) => pic.id),
      // Every not-yet-saved PIC this row uses, so the row still saves if an earlier row that named it is skipped.
      newPics: resolved.filter((pic) => !savedPicIds.has(pic.id)),
      date,
      teamId: null,
      teamName: found.map((t) => displayTeamName(t.name)).join(", ") || null,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? null,
      branchIds: location.branches.map((branch) => branch.id),
      branchNames: location.branches.map((branch) => branch.name),
    };
    const invalid = (reason: string): MarkdownImportRow[] => [{ ...base, status: "invalid", reason }];

    if (!/^DESIGN-[A-Za-z0-9_-]+$/.test(source.notionId)) return invalid("Notion ID is missing or invalid");
    if (!source.title) return invalid("Title is missing");
    if (source.outputCount === null || !Number.isInteger(source.outputCount) || source.outputCount < 1) return invalid("Output Task must be a positive whole number");
    if (picTooLong) return invalid(`Nama PIC terlalu panjang: "${picTooLong.slice(0, 30)}…"`);
    if (!category) return invalid(source.workArea ? `Work Area "${source.workArea}" not in Manage > Work Areas` : "Work Area is blank");
    if (branches.length && location.unknown.length) return invalid(`Branch ${location.unknown.map((name) => `"${name}"`).join(", ")} belum ada di Manage > Branches`);
    // Do not infer a team from a location: a branch can be handled by different teams.
    if (!found.length && !unknown.length) return [{ ...base, status: "invalid", reason: "Pilih team: Usage Location tidak mencantumkan team", needsTeam: true }];

    const entries: MarkdownImportRow[] = unknown.map((name) => ({ ...base, status: "invalid", reason: `Team "${name}" not in Manage > Teams` }));
    for (const team of found) {
      const entry = { ...base, teamId: team.id, teamName: displayTeamName(team.name) };
      const key = existingKey(team.id, source.notionId);
      if (onlyTeamId && team.id !== onlyTeamId) entries.push({ ...entry, status: "invalid", reason: "Belongs to another team" });
      else if (seen.has(key)) entries.push({ ...entry, status: "invalid", reason: "Duplicate Notion ID in this file" });
      else if (existing.has(key)) { seen.add(key); entries.push({ ...entry, status: "update", existingIds: existing.get(key) }); }
      else { seen.add(key); entries.push({ ...entry, status: "new" }); }
    }
    return entries;
  });
}

export function summarizeMarkdownRows(rows: MarkdownImportRow[]): MarkdownImportSummary {
  const fresh = rows.filter((row) => row.status === "new");
  const updated = rows.filter((row) => row.status === "update");
  const byTeam: MarkdownImportSummary["byTeam"] = {};
  for (const row of [...fresh, ...updated]) {
    const name = row.teamName ?? "";
    byTeam[name] ??= { rows: 0, outputs: 0 };
    byTeam[name].rows += 1;
    byTeam[name].outputs += row.outputCount ?? 0;
  }
  return {
    sourceRows: rows.length,
    newRows: fresh.length,
    newOutputs: fresh.reduce((total, row) => total + (row.outputCount ?? 0), 0),
    updateRows: updated.length,
    updateOutputs: updated.reduce((total, row) => total + (row.outputCount ?? 0), 0),
    invalidRows: rows.filter((row) => row.status === "invalid").length,
    byTeam,
  };
}
