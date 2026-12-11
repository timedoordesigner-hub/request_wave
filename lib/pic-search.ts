import { picKey } from "@/lib/pic-import";
import type { Pic } from "@/types/pic";

const titles = /^(mr|ms|mrs|kak)\.?\s+/i;

/**
 * PIC suggestions while typing. "w" lists names whose given name starts with w ("Mr. Woyo", "Ms. Wita")
 * first, then other word-starts, then any other match. The title (Mr./Ms./Kak.) is ignored for ranking.
 * Case, dots and spaces do not matter. Already picked PICs are left out.
 */
export function searchPics(pics: Pic[], query: string, picked: ReadonlySet<string> = new Set(), limit = 30): Pic[] {
  const needle = picKey(query);
  const available = pics.filter((pic) => !picked.has(pic.id));
  if (!needle) return available.slice(0, limit);
  const ranked: { pic: Pic; rank: number }[] = [];
  for (const pic of available) {
    const full = picKey(pic.name);
    const given = picKey(pic.name.replace(titles, ""));
    const words = pic.name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(picKey);
    const rank = given.startsWith(needle) ? 0 : full.startsWith(needle) ? 1 : words.some((w) => w.startsWith(needle)) ? 2 : full.includes(needle) ? 3 : -1;
    if (rank >= 0) ranked.push({ pic, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank || a.pic.name.localeCompare(b.pic.name)).slice(0, limit).map((item) => item.pic);
}
