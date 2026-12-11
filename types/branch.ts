export type Branch = {
  id: string;
  name: string;
  /** Province / city grouping, e.g. "Bali". Empty when the branch has none. */
  region: string;
};

/** "Bali · Gatsu"; just the name when there is no region or it repeats the name. */
export function branchLabel(branch: Pick<Branch, "name" | "region">): string {
  return branch.region && branch.region.toLowerCase() !== branch.name.toLowerCase()
    ? `${branch.region} · ${branch.name}`
    : branch.name;
}
