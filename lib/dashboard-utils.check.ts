/** Run with: npx tsx lib/dashboard-utils.check.ts */
import assert from "node:assert/strict";
import {
  filterRequests,
  getHeatLevel,
  getMonthlyCategoryRequests,
  getMonthlyTeamRequests,
  getOutputBreakdown,
  getRequestCountByCategory,
  getRequestsThisMonth,
  getTotalMonthlyRequests,
  getTotalOutputs,
  getTotalRequests,
  getMonthRange,
  getMonthlyBranchRequests,
} from "./dashboard-utils";
import { monthKey, today } from "./date-utils";
import type { Request } from "@/types/request";

assert.equal(getHeatLevel(null, 10), 0, "future month is neutral");
assert.equal(getHeatLevel(0, 10), 0, "zero is neutral");
assert.equal(getHeatLevel(5, 10), 2, "half maximum is level 2");
assert.equal(getHeatLevel(10, 10), 4, "maximum is darkest");
assert.equal(getHeatLevel(1, 100), 1, "small positive count remains visible");
assert.equal(getHeatLevel(1, 0), 0, "empty scale is neutral");
assert.equal(getHeatLevel(20, 10), 4, "level is capped");

const current = today();
const currentMonth = monthKey(current);
const request: Request = {
  id: "request-1",
  requestCode: "REQ-1",
  notionId: "notion-1",
  title: "Five outputs",
  teamId: "team-1",
  categoryId: "category-1",
  branchIds: [],
  picIds: [],
  requesterId: "user-1",
  requestDate: `${currentMonth}-10`,
  deadline: `${currentMonth}-20`,
  priority: "medium",
  status: "done",
  estimatedHours: 0,
  outputCount: 5,
};
const requests = [request];
const months = getMonthRange(current.getFullYear());
const currentPoint = (points: { key: string; count: number | null }[]) =>
  points.find((point) => point.key === currentMonth);

assert.equal(getTotalOutputs(requests), 5, "total outputs sum quantities");
assert.equal(getTotalRequests(requests), 5, "total requests uses output total");
assert.equal(getRequestsThisMonth(requests), 5, "this month sums quantities");
assert.equal(getRequestCountByCategory(requests, "category-1"), 5, "category count sums quantities");
assert.equal(currentPoint(getTotalMonthlyRequests(requests, months))?.count, 5, "monthly total sums quantities");
assert.equal(currentPoint(getMonthlyTeamRequests(requests, "team-1", months))?.count, 5, "team month sums quantities");
assert.equal(currentPoint(getMonthlyCategoryRequests(requests, "category-1", months))?.count, 5, "category month sums quantities");

const historicalRequest = { ...request, requestDate: "2025-07-10", deadline: "2025-07-20" };
assert.equal(getTotalRequests([historicalRequest]), 5, "selected month sums historical output quantities");

const breakdownRequests = [
  historicalRequest,
  { ...historicalRequest, id: "request-2", categoryId: "category-2", outputCount: 2 },
  { ...historicalRequest, id: "request-3", categoryId: "category-1", outputCount: 3 },
];
assert.deepEqual(
  getOutputBreakdown(breakdownRequests, "2025-07", "categoryId"),
  [
    { id: "category-1", outputCount: 8 },
    { id: "category-2", outputCount: 2 },
  ],
  "breakdown groups and sums output quantities",
);

assert.equal(getMonthRange(2025).length, 7, "2025 range covers June-December only");
assert.equal(getMonthRange(2025)[0]?.key, "2025-06", "2025 range starts in June");
assert.equal(getMonthRange(2026).length, 12, "2026 range covers the full year");
assert.equal(getMonthRange(2026)[0]?.key, "2026-01", "future years start in January");

// Branch totals: one request with two branches counts its outputs for each branch.
const branchMonths = getMonthRange(2025);
const branchRequests = [
  { ...historicalRequest, id: "b-1", branchIds: ["bali", "jakarta"], outputCount: 4 },
  { ...historicalRequest, id: "b-2", branchIds: ["bali"], outputCount: 1 },
  { ...historicalRequest, id: "b-3", branchIds: [], outputCount: 9 },
];
const julyOf = (id: string) => getMonthlyBranchRequests(branchRequests, id, branchMonths).find((month) => month.key === "2025-07")?.count;
assert.equal(julyOf("bali"), 5, "branch sums its own requests");
assert.equal(julyOf("jakarta"), 4, "shared request counts for each branch");
assert.equal(julyOf("nowhere"), 0, "unused branch is 0");
assert.equal(filterRequests(branchRequests, { year: "", team: "", category: "", branch: "jakarta", status: "" }).length, 1, "branch filter");
assert.equal(filterRequests(branchRequests, { year: "", team: "", category: "", branch: "", status: "" }).length, 3, "no branch filter keeps all, including requests without branches");

console.log("dashboard-utils: OK");
