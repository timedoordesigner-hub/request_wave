import { parseISODate, today } from "@/lib/date-utils";

export const maxBulkRows = 50;

export type BulkRow = { title: string; notionId: string; outputCount: number; picIds: string[] };

/** One row's PIC ids as sent by the form: a JSON array of strings. Anything else means "no PICs". */
export function parsePicIds(raw: string | undefined): string[] {
  try {
    const value: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 80))].slice(0, 20);
  } catch { return []; }
}

function parseOutputCount(value: string, rowNumber: number): number {
  const outputCount = Number(value.trim());
  if (!Number.isInteger(outputCount) || outputCount < 1) {
    throw new Error(`Outputs must be a positive whole number on row ${rowNumber}`);
  }
  return outputCount;
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Date the bulk rows are recorded on: today for the current month, otherwise the
 * last day of the selected month (past or planned), so the rows land in the month
 * the user picked.
 */
export function dateForMonth(month: string, now = today()): string {
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Invalid month");
  const first = parseISODate(`${month}-01`);
  if (
    first.getFullYear() === now.getFullYear() &&
    first.getMonth() === now.getMonth()
  ) {
    return isoDate(now);
  }
  return isoDate(new Date(first.getFullYear(), first.getMonth() + 1, 0));
}

export function monthDateRange(month: string): { start: string; end: string } {
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Invalid month");
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  return {
    start: `${month}-01`,
    end: `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`,
  };
}

/**
 * Pairs the repeated title/notionId inputs into rows, dropping rows the user left
 * entirely blank. Row numbers in errors match the numbers shown in the form.
 */
export function parseBulkRows(
  titles: string[],
  notionIds: string[],
  outputCounts: string[],
  picIds: string[] = [],
): BulkRow[] {
  const rows = titles
    .map((title, index) => ({
      title: title.trim(),
      notionId: (notionIds[index] ?? "").trim(),
      outputCount: (outputCounts[index] ?? "").trim(),
      picIds: parsePicIds(picIds[index]),
      number: index + 1,
    }))
    .filter((row) => row.title || row.notionId);

  if (!rows.length) throw new Error("Add at least one request");
  if (rows.length > maxBulkRows) {
    throw new Error(`Add at most ${maxBulkRows} requests at a time`);
  }
  for (const row of rows) {
    if (!row.title) throw new Error(`Title is required on row ${row.number}`);
    if (!row.notionId) {
      throw new Error(`Notion ID is required on row ${row.number}`);
    }
  }
  return rows.map(({ title, notionId, outputCount, picIds: rowPics, number }) => ({
    title,
    notionId,
    outputCount: parseOutputCount(outputCount, number),
    picIds: rowPics,
  }));
}
