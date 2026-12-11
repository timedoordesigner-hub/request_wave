import type { Branch } from "@/types/branch";

const key = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Match only unambiguous, exact location names; never infer a team from a branch. */
export function matchUsageBranches(usage: string, branches: Branch[]) {
  const found = new Map<string, Branch>();
  const unknown: string[] = [];
  for (const raw of usage.split(",")) {
    const part = raw.trim();
    if (!part || /^\[team\]/i.test(part)) continue;
    const match = part.match(/^\[([^\]]+)\]\s*:?[\s-]*(.*)$/);
    const region = match?.[1]?.trim() ?? "";
    const name = match?.[2]?.trim() || "";
    // Some overseas exports encode the location inside the brackets.
    const overseas = region.match(/^overseas\s*:\s*(.+)$/i);
    const location = overseas?.[1] ?? name;
    const group = overseas ? "Overseas" : region;
    const candidates = branches.filter((branch) => {
      const branchName = key(branch.name);
      if (match) return branchName === key(location) && key(branch.region) === key(group);
      return branchName === key(part) || key(`${branch.region} ${branch.name}`) === key(part);
    });
    if (candidates.length === 1) found.set(candidates[0].id, candidates[0]);
    else if (match && !/^(event|timedoor academy)$/i.test(region)) unknown.push(part);
  }
  return { branches: [...found.values()], unknown };
}
