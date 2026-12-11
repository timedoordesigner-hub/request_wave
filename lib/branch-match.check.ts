import assert from "node:assert/strict";
import { matchUsageBranches } from "./branch-match";

const branches = [
  { id: "gto", name: "Gorontalo", region: "Sulawesi Utara" },
  { id: "renon", name: "Renon", region: "Bali" },
  { id: "egypt", name: "Egypt", region: "Overseas" },
];
assert.deepEqual(matchUsageBranches("[Sulawesi Utara] Gorontalo, [Team] Expansion", branches).branches.map((b) => b.id), ["gto"]);
assert.deepEqual(matchUsageBranches("[Bali] Renon, [Overseas] Egypt, [Team] HQ", branches).branches.map((b) => b.id), ["renon", "egypt"]);
assert.deepEqual(matchUsageBranches("[Overseas : Egypt]", branches).branches.map((b) => b.id), ["egypt"]);
assert.deepEqual(matchUsageBranches("[Bali] Unknown, [Team] HQ", branches).unknown, ["[Bali] Unknown"]);
assert.equal(matchUsageBranches("[Team] Expansion", branches).branches.length, 0);
console.log("branch-match: OK");
