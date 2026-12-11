/** Run with: npx tsx lib/yearly-recap.check.ts */
import assert from "node:assert/strict";
import { getYearlyRecap, recapYears } from "./yearly-recap";
import type { Request } from "@/types/request";

const base = { requestCode: "R", notionId: "N", title: "t", categoryId: "c", requesterId: "u", deadline: "2025-07-01", priority: "medium", status: "done", estimatedHours: 0 } as const;
const make = (id: string, date: string, teamId: string, outputCount: number, branchIds: string[], status: Request["status"] = "done", picIds: string[] = []): Request =>
  ({ ...base, id, requestDate: date, teamId, outputCount, branchIds, picIds, status });

const teams = [{ id: "a", name: "Alpha", shortName: "A" }, { id: "b", name: "Beta", shortName: "B" }];
const branches = [{ id: "x", name: "Gatsu", region: "Bali" }, { id: "y", name: "Renon", region: "Bali" }];
const requests = [
  make("1", "2025-06-10", "a", 3, ["x", "y"], "done", ["p", "q"]),
  make("2", "2025-06-20", "b", 2, [], "done", ["p", "p"]),
  make("3", "2025-07-05", "a", 5, ["x"], "done", ["q"]),
  make("4", "2025-07-06", "a", 9, ["x"], "new", ["p"]), // not done: ignored everywhere
  make("5", "2026-01-02", "b", 4, ["y"]),
];

assert.deepEqual(recapYears(requests, 2030), ["2026", "2025"], "years come from the data");
assert.deepEqual(recapYears([], 2030), ["2030"], "falls back to the current year");

const pics = [{ id: "p", name: "Mr. P" }, { id: "q", name: "Ms. Q" }];
const r = getYearlyRecap(requests, teams, branches, "2025", pics);
assert.equal(r.total, 10, "total sums done outputs only");
assert.deepEqual(r.months.map((m) => [m.label, m.count]), [["Jun", 5], ["Jul", 5]], "months run from the first to the last month with data");
assert.equal(r.months.reduce((s, m) => s + m.count, 0), r.total, "months add up to the total");
assert.equal(r.teams.reduce((s, t) => s + t.count, 0), r.total, "team outputs add up to the total");
assert.deepEqual(r.teams.map((t) => [t.name, t.count]), [["Alpha", 8], ["Beta", 2]]);
assert.deepEqual(r.branches.map((b) => [b.name, b.count]), [["Bali · Gatsu", 8], ["Bali · Renon", 3]], "shared request counts fully for each branch");
assert.deepEqual(r.pics.map((p) => [p.name, p.count]), [["Mr. P", 2], ["Ms. Q", 2]], "PICs count tasks (not outputs), once per task, done only");
assert.match(r.range, /10 Jun – 5 Jul 2025/);

const empty = getYearlyRecap([], teams, branches, "2025");
assert.equal(empty.total, 0);
assert.deepEqual(empty.branches, []);
assert.match(empty.range, /Belum ada data/);

// A gap month inside the range is kept as 0 so the bars stay in calendar order.
const gap = getYearlyRecap([make("g1", "2025-03-01", "a", 2, []), make("g2", "2025-05-01", "a", 3, [])], teams, branches, "2025");
assert.deepEqual(gap.months.map((m) => [m.label, m.count]), [["Mar", 2], ["Apr", 0], ["May", 3]]);

console.log("yearly-recap: OK");
