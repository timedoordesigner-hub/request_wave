export const maxPicName = 60;

export const picSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "Mr. Woyo", "mr woyo" and "MR.WOYO" are the same person. */
export const picKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** One PIC cell -> unique names. Separators: ";" or ","; "-" and blanks mean none. */
export function splitPicNames(cell: string): string[] {
  const names = cell.split(/[;,]/).map((name) => name.replace(/\s+/g, " ").trim()).filter((name) => name && name !== "-");
  return names.filter((name, i) => names.findIndex((other) => picKey(other) === picKey(name)) === i);
}
