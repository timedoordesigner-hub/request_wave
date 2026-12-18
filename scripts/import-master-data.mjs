// Master data import: replaces ALL requests of one year with the rows of a master-data Markdown file.
//   node scripts/import-master-data.mjs "master data 2026/00-all-months.md" 2026 --dry-run
//   node scripts/import-master-data.mjs "master data 2026/00-all-months.md" 2026 --apply [--allow-unmatched]
// Other years are never touched. Output 0 rows are skipped. Needs .env.local (service role key).
import fs from "node:fs";

const [file, yearArg] = process.argv.slice(2);
const apply = process.argv.includes("--apply");
const allowUnmatched = process.argv.includes("--allow-unmatched");
const year = Number(yearArg);
if (!file || !year) throw new Error("Usage: import-master-data.mjs <file.md> <year> --dry-run|--apply");

const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^['"]|['"]$/g, "")]; }));
const base = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!/^https:\/\//.test(base ?? "") || !key) throw new Error("Supabase env is not configured");
const auth = { apikey: key, Authorization: `Bearer ${key}` };
async function api(method, path, body, extra = {}) {
  const res = await fetch(`${base}/rest/v1/${path}`, { method, headers: { ...auth, "Content-Type": "application/json", Prefer: "return=minimal", ...extra }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text}`);
  return text ? JSON.parse(text) : [];
}
async function getAll(path) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = await api("GET", path, undefined, { Range: `${from}-${from + 999}` });
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}
const chunks = (list, size = 100) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
const norm = (s) => s.toLowerCase().replace(/\[team\]/g, "").replace(/[^a-z0-9]/g, "");

function cells(line) {
  const s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = [];
  let c = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") { c += "|"; i++; }
    else if (s[i] === "|") { out.push(c.trim()); c = ""; }
    else c += s[i];
  }
  out.push(c.trim());
  return out;
}
const source = [];
for (const [index, line] of fs.readFileSync(file, "utf8").split(/\r?\n/).entries()) {
  if (!/^\| [^|]+ \| DESIGN-/.test(line)) continue;
  const c = cells(line);
  if (c.length !== 7) throw new Error(`Line ${index + 1}: expected 7 columns, got ${c.length}`);
  source.push({ month: c[0], id: c[1], title: c[2], output: Number(c[3]), usage: c[4], work: c[5], requester: c[6] });
}
const declared = fs.readFileSync(file, "utf8").match(/Total tasks:\s*(\d+)\s*\|\s*Total output:\s*(\d+)/);
if (declared && (Number(declared[1]) !== source.length || Number(declared[2]) !== source.reduce((n, r) => n + r.output, 0))) {
  throw new Error(`File header says ${declared[1]} tasks / ${declared[2]} output, parsed ${source.length} / ${source.reduce((n, r) => n + r.output, 0)}`);
}
if (new Set(source.map((r) => r.id)).size !== source.length) throw new Error("Duplicate IDs in source");

const monthNumber = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12 };
function dateFor(label) {
  const month = monthNumber[label.toLowerCase().replace(/\s*\(.*\)/, "")];
  if (!month) throw new Error(`Unknown month '${label}'`);
  const partial = label.match(/\(\d+-(\d+)\)/); // "Desember (1-11)" = data up to the 11th
  const day = partial ? Number(partial[1]) : new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const [teams, categories, branches, pics, pm] = await Promise.all([
  getAll("teams?select=id,name"), getAll("categories?select=id,name"), getAll("branches?select=id,name,region"), getAll("pics?select=id,name"),
  getAll("profiles?select=id&role=eq.PM&order=created_at.asc&limit=1"),
]);
if (!pm[0]) throw new Error("No PM profile found");
const teamAlias = { timedooracademy: "timedoor", ycwc: "bigeventycwc", curricullum: "curriculum", playschool: "renonplayschool" };
const categoryAlias = { merchandise: "merchandisepropertyevent", propertyeventmerchandise: "merchandisepropertyevent", adminteachersupport: "adminteachersupport" };
const teamByKey = new Map(teams.map((t) => [norm(t.name), t.id]));
const categoryByKey = new Map(categories.map((c) => [norm(c.name), c.id]));
const branchByKey = new Map(branches.map((b) => [norm(`${b.region}${b.name}`), b.id]));
const picByKey = new Map(pics.map((p) => [norm(p.name), p.id]));
// Source typos / placeholders. "[Event] Empty" is a placeholder, not a branch.
const branchAlias = { sumatralampung: "sumateralampung", jakaratautarapik: "jakartautarapik" };
const placeholderPart = (part) => /^\[event\]\s*empty$/i.test(part);
// Same fallback the earlier task-26 import used when Usage Location has no "[Team] ..." tag.
function fallbackTeam(usage) {
  if (/timedoor academy|^timedoor\b|\[bali\]/i.test(usage)) return teamByKey.get("timedoor");
  if (/playschool/i.test(usage)) return teamByKey.get("renonplayschool");
  if (/overseas/i.test(usage)) return teamByKey.get("overseas");
  return teamByKey.get("expansion");
}
const resolveTeam = (name) => teamByKey.get(norm(name)) ?? teamByKey.get(teamAlias[norm(name)]);

const unmatched = { team: new Map(), category: new Map(), branch: new Map(), pic: new Map() };
const note = (kind, value, id) => unmatched[kind].set(value, [...(unmatched[kind].get(value) ?? []), id]);
// Decisions carried over from the task-26 import (user-approved there).
const overrides = new Map([
  ["DESIGN-3877", { usage: "Timedoor Academy", work: "Merchandise" }],
  ["DESIGN-5004", { work: "Campaign / Event" }], // blank Work Area in source; user chose Campaign / Event
  ["DESIGN-5016", { work: "Campaign / Event" }],
]);
// User decisions for rows whose Usage Location is only "[Event] Empty".
const teamOverride = new Map(["DESIGN-3596","DESIGN-3808","DESIGN-4500","DESIGN-4501","DESIGN-4502","DESIGN-4503","DESIGN-4513","DESIGN-4532"].map((id) => [id, "bigeventycwc"]).concat([["DESIGN-5612", "overseas"]]));
const dropIds = new Set(["DESIGN-3558"]); // user: delete
const held = []; // no team in source and not YCWC: not imported until the user decides
const rows = [];
const fallbackUsed = [];
const skippedZero = [];
for (const original of source) {
  const r = { ...original, ...(overrides.get(original.id) ?? {}) };
  if (r.output === 0) { skippedZero.push(r.id); continue; }
  if (dropIds.has(r.id)) continue;
  let teamId = null;
  const branchIds = [];
  const teamNames = [];
  for (const part of r.usage.split(/,\s*/).filter(Boolean)) {
    const t = resolveTeam(part);
    if (t) { teamNames.push(part); teamId ??= t; continue; }
    if (placeholderPart(part)) continue;
    const k1 = norm(part.replace(/\s+-\s+/, "")), k2 = norm(part.replace(/^\[([^\]]+)\]\s*/, "$1"));
    const b = branchByKey.get(k1) ?? branchByKey.get(k2) ?? branchByKey.get(branchAlias[k2]);
    if (b) { if (!branchIds.includes(b)) branchIds.push(b); continue; }
    note("branch", part, r.id);
  }
  const onlyPlaceholders = r.usage.split(/,\s*/).filter(Boolean).every((p) => placeholderPart(p) || p.toLowerCase() === "ycwc");
  // "[Event] Empty" alone has no team: YCWC if the title says so, otherwise hold the row.
  if (!teamId && teamOverride.has(r.id)) teamId = teamByKey.get(teamOverride.get(r.id));
  if (!teamId && onlyPlaceholders) {
    if (/ycwc/i.test(r.title)) teamId = teamByKey.get("bigeventycwc");
    else { held.push({ id: r.id, month: r.month, title: r.title, output: r.output, usage: r.usage, work: r.work, requester: r.requester }); continue; }
  }
  if (!teamId && r.usage.trim() && !onlyPlaceholders) { teamId = fallbackTeam(r.usage); fallbackUsed.push(`${r.id}:${teamId}`); }
  if (!teamId) note("team", r.usage || "(blank)", r.id);
  const workParts = r.work.split(/,\s*/).filter(Boolean);
  const wk = norm(workParts[0] ?? "");
  const categoryId = categoryByKey.get(wk) ?? categoryByKey.get(categoryAlias[wk]);
  if (!categoryId) note("category", r.work, r.id);
  const picIds = [];
  for (const name of r.requester.split(/,\s*/).filter(Boolean)) {
    // "Ms. Nia (Marketing Team)" is the PIC "Ms. Nia"; exact names (e.g. "Ms. Dita (P.A.)") win first.
    const p = picByKey.get(norm(name)) ?? picByKey.get(norm(name.replace(/\s*\([^)]*\)\s*$/, "")));
    if (p) { if (!picIds.includes(p)) picIds.push(p); } else note("pic", name, r.id);
  }
  const date = dateFor(r.month);
  rows.push({
    request: {
      id: r.id, request_code: r.id, notion_id: r.id, title: r.title, team_id: teamId, category_id: categoryId, requester_id: pm[0].id, designer_id: null,
      request_date: date, deadline: date, completed_date: date, priority: "medium", status: "done", estimated_hours: 0, actual_hours: null, output_count: r.output,
      description: `Source: ${file}. Month: ${r.month}. Usage Location: ${r.usage}. Work Area: ${r.work}. Requester: ${r.requester || "-"}.`,
    },
    branchIds, picIds, month: r.month,
  });
}

const existing = await getAll(`requests?select=id,request_date,output_count&request_date=gte.${year}-01-01&request_date=lt.${year + 1}-01-01`);
const outside = await getAll("requests?select=id,notion_id,request_code");
const existingIds = new Set(existing.map((r) => r.id));
const clashes = outside.filter((r) => !existingIds.has(r.id)).filter((r) => rows.some(({ request }) => request.id === r.id || request.notion_id === r.notion_id || request.request_code === r.request_code)).map((r) => r.id);
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
const byMonth = {};
for (const r of rows) byMonth[r.month] = [(byMonth[r.month]?.[0] ?? 0) + 1, (byMonth[r.month]?.[1] ?? 0) + r.request.output_count];
const unmatchedCount = Object.fromEntries(Object.entries(unmatched).map(([k, v]) => [k, v.size]));
const report = {
  sourceRows: source.length, toImport: rows.length, outputToImport: sum(rows, (r) => r.request.output_count), skippedZeroOutput: skippedZero,
  replacing: { year, rows: existing.length, output: sum(existing, (r) => r.output_count) },
  idClashesWithOtherYears: clashes, byMonth_rows_output: byMonth,
  links: { branches: sum(rows, (r) => r.branchIds.length), pics: sum(rows, (r) => r.picIds.length) },
  heldCount: held.length, heldOutput: sum(held, (h) => h.output), held,
  teamFallbackRows: fallbackUsed.length, teamFallbackByTeam: Object.fromEntries([...new Set(fallbackUsed.map((x) => x.split(":")[1]))].map((t) => [t, fallbackUsed.filter((x) => x.endsWith(":" + t)).length])),
  unmatchedCount, unmatched: Object.fromEntries(Object.entries(unmatched).map(([k, v]) => [k, [...v].map(([value, ids]) => `${value}  <- ${ids.length}x e.g. ${ids[0]}`)])),
};
console.log(JSON.stringify(report, null, 1));
if (!apply) process.exit(0);

if (clashes.length) throw new Error("IDs clash with other years; nothing changed.");
const blocking = unmatched.team.size + unmatched.category.size + (allowUnmatched ? 0 : unmatched.branch.size + unmatched.pic.size);
if (blocking) throw new Error("Unmatched values; nothing changed. Fix them, or pass --allow-unmatched for branch/PIC only.");

// Replace: links first, then requests of that year, then insert + link + verify.
for (const ids of chunks([...existingIds])) {
  const list = `in.(${ids.map((id) => `"${id}"`).join(",")})`;
  await api("DELETE", `request_branches?request_id=${list}`);
  await api("DELETE", `request_pics?request_id=${list}`);
}
await api("DELETE", `requests?request_date=gte.${year}-01-01&request_date=lt.${year + 1}-01-01`);
for (const part of chunks(rows)) await api("POST", "requests", part.map((r) => r.request));
for (const part of chunks(rows.flatMap((r) => r.branchIds.map((branch_id) => ({ request_id: r.request.id, branch_id }))), 500)) await api("POST", "request_branches", part);
for (const part of chunks(rows.flatMap((r) => r.picIds.map((pic_id) => ({ request_id: r.request.id, pic_id }))), 500)) await api("POST", "request_pics", part);

const after = await getAll(`requests?select=id,output_count&request_date=gte.${year}-01-01&request_date=lt.${year + 1}-01-01`);
const ok = after.length === rows.length && sum(after, (r) => r.output_count) === report.outputToImport;
console.log(JSON.stringify({ verified: ok, rows: after.length, output: sum(after, (r) => r.output_count) }));
if (!ok) process.exit(1);
