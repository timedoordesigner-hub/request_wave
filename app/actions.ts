"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/permissions";
import { dateForMonth, monthDateRange, parseBulkRows, type BulkRow } from "@/lib/bulk-requests";
import {
  classifyMarkdownRows,
  existingKey,
  maxMarkdownRows,
  parseTaskMarkdown,
  summarizeMarkdownRows,
} from "@/lib/markdown-import";
import { isMissingTable } from "@/lib/db-errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Branch } from "@/types/branch";
import type { Category } from "@/types/category";
import type { Pic } from "@/types/pic";
import type { Team } from "@/types/team";

function existingMap(rows: { id: string; team_id: string; notion_id: string }[]) {
  const map = new Map<string, string[]>();
  for (const r of rows) {
    const key = existingKey(r.team_id, r.notion_id);
    map.set(key, [...(map.get(key) ?? []), r.id]);
  }
  return map;
}

const markdownDescription = (row: { usage: string; workArea: string }) =>
  `Source: Markdown import. Usage Location: ${row.usage}. Work Area: ${row.workArea}.`;

// Re-parses and re-classifies server-side; the client preview is never trusted.
async function getMarkdownContext(formData: FormData, onlyTeamId?: string, ignoreExisting = false) {
  const markdown = text(formData, "markdown");
  let teamOverrides: Record<string, string> = {};
  try {
    const parsed = JSON.parse(String(formData.get("teamOverrides") ?? "{}"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) teamOverrides = parsed as Record<string, string>;
  } catch { /* ignore malformed overrides */ }
  const month = `${text(formData, "year")}-${text(formData, "month")}`;
  const sourceRows = parseTaskMarkdown(markdown);
  if (!sourceRows.length) throw new Error("No DESIGN rows found in the Markdown file");
  if (sourceRows.length > maxMarkdownRows) throw new Error(`Import at most ${maxMarkdownRows} rows at a time`);

  const supabase = await createSupabaseServerClient();
  const ids = [...new Set(sourceRows.map((row) => row.notionId))];
  const [{ data: categories, error: categoryError }, { data: teams, error: teamError }, branchResult, existingResult, picResult] = await Promise.all([
    supabase.from("categories").select("id,name").order("name"),
    supabase.from("teams").select("id,name,short_name"),
    supabase.from("branches").select("id,name,region"),
    supabase.from("requests").select("id,team_id,notion_id").in("notion_id", ids),
    supabase.from("pics").select("id,name"),
  ]);
  const failure = categoryError ?? teamError ?? (isMissingTable(branchResult.error) ? null : branchResult.error) ?? existingResult.error ?? (isMissingTable(picResult.error) ? null : picResult.error);
  if (failure) throw new Error(failure.message);

  // Teams the user picked for rows whose Usage Location names no team. Only known team ids count.
  const teamNameById = new Map((teams ?? []).map((t) => [t.id, t.name] as const));
  for (const row of sourceRows) {
    const picked = teamOverrides[row.notionId];
    if (typeof picked === "string" && teamNameById.has(picked) && !/[team]/i.test(row.usage)) {
      const name = teamNameById.get(picked)!;
      row.usage = `${row.usage ? `${row.usage}, ` : ""}${/^\s*\[team\]/i.test(name) ? name : `[Team] ${name}`}`;
    }
  }

  const rows = classifyMarkdownRows(sourceRows, {
    month,
    teams: (teams ?? []).map((t) => ({ id: t.id, name: t.name, shortName: t.short_name })) as Team[],
    categories: (categories ?? []) as Category[],
    branches: (isMissingTable(branchResult.error) ? [] : branchResult.data ?? []) as Branch[],
    pics: (isMissingTable(picResult.error) ? [] : picResult.data ?? []) as Pic[],
    existing: ignoreExisting ? new Map() : existingMap(existingResult.data ?? []),
    onlyTeamId,
  });
  return { supabase, rows, summary: summarizeMarkdownRows(rows), year: month.slice(0, 4) };
}

export async function previewMarkdownImport(formData: FormData) {
  await requireRole("PM");
  try {
    const { rows, summary } = await getMarkdownContext(formData, optional(formData, "onlyTeamId") ?? undefined);
    return { rows, summary };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid Markdown import" };
  }
}

type ImportRows = Awaited<ReturnType<typeof getMarkdownContext>>["rows"];
type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const MIGRATION_HINT = "Jalankan supabase/migrations/0006_branch_atomic_saves.sql lalu 0007_atomic_branch_updates.sql di Supabase SQL Editor.";

function rpcMessage(error: { code?: string; message: string }): string {
  return error.code === "PGRST202" || error.code === "42883" ? `Fungsi database belum ada. ${MIGRATION_HINT}` : error.message;
}

// What a Markdown row adds to a request besides its own columns: branches, and PICs when the file has a PIC column.
// "pic_ids" is left out when the file gave no PIC for the row, so the request's saved PICs stay untouched.
function linkFields(row: ImportRows[number]) {
  return {
    branch_ids: row.branchIds,
    ...(row.picSet ? { pic_ids: row.picIds, new_pics: row.newPics } : {}),
  };
}

// request id (generated for the payload) -> link fields of its Markdown row.
function markdownLinkMap(payload: { id: string; notion_id: string; team_id: string | null }[], rows: ImportRows) {
  const byKey = new Map(rows.filter((row) => row.teamId).map((row) => [existingKey(row.teamId!, row.notionId), linkFields(row)] as const));
  return new Map(payload.map((request) => [request.id, byKey.get(existingKey(request.team_id ?? "", request.notion_id)) ?? { branch_ids: [] }] as const));
}

/** Older databases ignore PIC fields silently; refuse instead of dropping PICs. */
async function ensurePicSupport(supabase: SupabaseClient, rows: ImportRows): Promise<string | null> {
  if (!rows.some((row) => row.status !== "invalid" && row.picSet)) return null;
  const { error } = await supabase.rpc("pic_support");
  return error ? "Database belum mendukung PIC. Jalankan supabase/migrations/0008_pics.sql lalu 0009_pics_in_saves.sql di Supabase SQL Editor." : null;
}

/** Insert requests and their branch links in one database transaction. Returns an error message or null. */
async function insertRequestsAtomic(supabase: SupabaseClient, requests: { id: string }[], linksByRequest: Map<string, { branch_ids: string[]; pic_ids: string[] }>) {
  if (!requests.length) return null;
  const body = requests.map((request) => ({ ...request, ...(linksByRequest.get(request.id) ?? { branch_ids: [], pic_ids: [] }) }));
  const { error } = await supabase.rpc("create_requests_with_branches", { p_requests: body });
  return error ? rpcMessage(error) : null;
}

function markdownRequestPayload(pmId: string, year: string, rows: ImportRows) {
  return rows.filter((row) => row.status === "new").map((row) => ({
    id: crypto.randomUUID(),
    request_code: `REQ-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    notion_id: row.notionId,
    title: row.title,
    team_id: row.teamId,
    category_id: row.categoryId,
    requester_id: pmId,
    designer_id: null,
    request_date: row.date,
    deadline: row.date,
    completed_date: row.date,
    priority: "medium" as const,
    status: "done" as const,
    estimated_hours: 0,
    actual_hours: null,
    output_count: row.outputCount,
    description: markdownDescription(row),
    figma_url: null,
    drive_url: null,
  }));
}

export async function importMarkdownRequests(_state: { error?: string } | null, formData: FormData) {
  const pm = await requireRole("PM");
  const returnTo = safeReturnPath(formData, "/requests");
  // On a team page only that team's entries may be imported.
  const lockedTeam = teamIdFromReturnPath(returnTo) ?? undefined;
  let context: Awaited<ReturnType<typeof getMarkdownContext>>;
  try {
    context = await getMarkdownContext(formData, lockedTeam);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid Markdown import" };
  }
  const { supabase, rows, summary, year } = context;
  if (!summary.newRows && !summary.updateRows) return { error: `Nothing to import (${summary.invalidRows} invalid)` };
  // Existing requests + their branches update together in one transaction.
  const updates = rows.filter((row) => row.status === "update").flatMap((row) => (row.existingIds ?? []).map((id) => ({
    id, title: row.title, notion_id: row.notionId, team_id: row.teamId,
    category_id: row.categoryId, output_count: row.outputCount,
    description: markdownDescription(row), ...linkFields(row),
  })));
  const payload = markdownRequestPayload(pm.id, year, rows);
  const linkMap = markdownLinkMap(payload, rows);
  const picProblem = await ensurePicSupport(supabase, rows);
  if (picProblem) return { error: picProblem };
  const { error: importError } = await supabase.rpc("import_requests_with_branches", {
    p_updates: updates,
    p_new: payload.map((request) => ({ ...request, ...(linkMap.get(request.id) ?? { branch_ids: [] }) })),
  });
  if (importError) return { error: `Tidak ada yang tersimpan: ${rpcMessage(importError)}` };
  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/teams");
  redirect(returnTo);
}

function text(formData: FormData, name: string, required = true): string {
  const value = String(formData.get(name) ?? "").trim();
  if (required && !value) throw new Error(`${name} is required`);
  return value;
}

function optional(formData: FormData, name: string): string | null {
  const value = String(formData.get(name) ?? "").trim();
  return value || null;
}

function safeReturnPath(formData: FormData, fallback: string): string {
  const value = optional(formData, "returnTo");
  if (!value) return fallback;
  if (value === "/requests" || value.startsWith("/requests?")) return value;
  if (value === "/dashboard" || value.startsWith("/dashboard?")) return value;
  if (value === "/manage/tasks") return value;
  if (/^\/teams\/[A-Za-z0-9_-]+$/.test(value)) return value;
  return fallback;
}

function positiveInteger(formData: FormData, name: string): number {
  const value = Number(String(formData.get(name) ?? "").trim());
  if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  return value;
}

function teamIdFromReturnPath(path: string): string | null {
  return path.match(/^\/teams\/([A-Za-z0-9_-]+)$/)?.[1] ?? null;
}

type ReferencePayload = {
  team_id: string;
  category_id: string;
  requester_id: string;
  designer_id: string | null;
};

function editableRequestPayload(formData: FormData) {
  return {
    title: text(formData, "title"),
    notion_id: text(formData, "notionId", false),
    team_id: text(formData, "teamId"),
    category_id: text(formData, "categoryId"),
    output_count: positiveInteger(formData, "outputCount"),
  };
}

/** Branch ids ticked in a form, de-duplicated and checked against the branches table. */
async function verifiedBranchIds(supabase: SupabaseClient, formData: FormData): Promise<string[]> {
  const ids = [...new Set(formData.getAll("branchId").map((value) => String(value).trim()).filter(Boolean))];
  if (!ids.length) return [];
  if (ids.length > 50) throw new Error("Too many branches selected");
  const { data, error } = await supabase.from("branches").select("id").in("id", ids);
  if (error) throw new Error(error.message);
  if ((data ?? []).length !== ids.length) throw new Error("Invalid branch");
  return ids;
}

/** PIC ids ticked in a form, de-duplicated and checked against the pics table. */
async function verifiedPicIds(supabase: SupabaseClient, ids: string[]): Promise<string[]> {
  const unique = [...new Set(ids)];
  if (!unique.length) return [];
  const { data, error } = await supabase.from("pics").select("id").in("id", unique);
  if (error) throw new Error(error.message);
  if ((data ?? []).length !== unique.length) throw new Error("Invalid PIC");
  return unique;
}

function bulkRows(formData: FormData): BulkRow[] {
  return parseBulkRows(
    formData.getAll("title").map(String),
    formData.getAll("notionId").map(String),
    formData.getAll("outputCount").map(String),
    formData.getAll("picIds").map(String),
  );
}

async function verifyReferences(payload: ReferencePayload) {
  const supabase = await createSupabaseServerClient();
  const [{ data: team }, { data: category }, { data: requester }, { data: designer }] = await Promise.all([
    supabase.from("teams").select("id").eq("id", payload.team_id).maybeSingle(),
    supabase.from("categories").select("id").eq("id", payload.category_id).maybeSingle(),
    supabase.from("profiles").select("id").eq("id", payload.requester_id).maybeSingle(),
    payload.designer_id ? supabase.from("profiles").select("id").eq("id", payload.designer_id).maybeSingle() : Promise.resolve({ data: true }),
  ]);
  if (!team || !category || !requester || !designer) throw new Error("Invalid team, category, requester, or designer");
  return supabase;
}

async function verifyEditableReferences(teamId: string, categoryId: string) {
  const supabase = await createSupabaseServerClient();
  const [{ data: team }, { data: category }] = await Promise.all([
    supabase.from("teams").select("id").eq("id", teamId).maybeSingle(),
    supabase.from("categories").select("id").eq("id", categoryId).maybeSingle(),
  ]);
  if (!team || !category) throw new Error("Invalid team or category");
  return supabase;
}

export async function createRequests(
  _state: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const pm = await requireRole("PM");
  const returnTo = safeReturnPath(formData, "/requests");

  let shared: ReferencePayload;
  let date: string;
  let rows: BulkRow[];
  try {
    shared = {
      team_id: text(formData, "teamId"),
      category_id: text(formData, "categoryId"),
      // The form no longer asks who requested it; the PM entering the data is recorded instead.
      requester_id: pm.id,
      designer_id: null,
    };
    // Requests created from a team page must belong to that team.
    const lockedTeam = teamIdFromReturnPath(returnTo);
    if (lockedTeam && lockedTeam !== shared.team_id) throw new Error("Team does not match the opened team page");
    date = dateForMonth(`${text(formData, "year")}-${text(formData, "month")}`);
    rows = bulkRows(formData);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid input" };
  }

  const supabase = await verifyReferences(shared);
  let branchIds: string[];
  try {
    branchIds = await verifiedBranchIds(supabase, formData);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid branch" };
  }
  let rowPics: string[][];
  try {
    const allowed = await verifiedPicIds(supabase, rows.flatMap((row) => row.picIds));
    rowPics = rows.map((row) => row.picIds.filter((id) => allowed.includes(id)));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid PIC" };
  }
  const year = date.slice(0, 4);
  const created = rows.map((row) => ({
    id: crypto.randomUUID(), request_code: `REQ-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    notion_id: row.notionId, title: row.title, ...shared,
    request_date: date, deadline: date, completed_date: date,
    priority: "medium" as const, status: "done" as const, estimated_hours: 0,
    actual_hours: null, output_count: row.outputCount, description: null, figma_url: null, drive_url: null,
  }));
  const createError = await insertRequestsAtomic(supabase, created, new Map(created.map((request, index) => [request.id, { branch_ids: branchIds, pic_ids: rowPics[index] }] as const)));
  if (createError) return { error: `Tidak ada request yang tersimpan: ${createError}` };

  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/teams");
  redirect(returnTo);
}

export async function updateRequest(formData: FormData) {
  await requireRole("PM");
  const id = text(formData, "id");
  const returnTo = safeReturnPath(formData, "/requests");
  const payload = editableRequestPayload(formData);
  const supabase = await verifyEditableReferences(payload.team_id, payload.category_id);
  const branchIds = await verifiedBranchIds(supabase, formData);
  // The edit form always shows the PIC field, so its picks (even none) replace the saved PICs.
  const picIds = await verifiedPicIds(supabase, formData.getAll("picId").map((value) => String(value).trim()).filter(Boolean));
  const { error } = await supabase.rpc("update_requests_with_branches", {
    p_updates: [{ id, ...payload, branch_ids: branchIds, pic_ids: picIds }],
  });
  if (error) throw new Error(rpcMessage(error));
  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/teams");
  redirect(returnTo);
}

function revalidateRequestViews() {
  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/teams");
  revalidatePath("/recap-yearly");
  revalidatePath("/manage/tasks");
}

// "Delete" in the app views only hides the request; the row stays in Master data (/manage/tasks).
async function setRequestsHidden(ids: string[], hidden: boolean, lockedTeam?: string | null) {
  const supabase = await createSupabaseServerClient();
  const hiddenAt = hidden ? new Date().toISOString() : null;
  // Chunked so the id list stays within URL length limits.
  for (let start = 0; start < ids.length; start += 100) {
    let query = supabase.from("requests").update({ hidden_at: hiddenAt }).in("id", ids.slice(start, start + 100));
    if (lockedTeam) query = query.eq("team_id", lockedTeam);
    const { error } = await query;
    if (error) throw new Error(error.message);
  }
}

function selectedIds(formData: FormData) {
  const ids = [...new Set(formData.getAll("id").map((value) => String(value).trim()).filter(Boolean))];
  if (!ids.length) throw new Error("No requests selected");
  if (ids.length > 500) throw new Error("Too many requests selected");
  return ids;
}

export async function deleteRequests(formData: FormData) {
  await requireRole("PM");
  const returnTo = safeReturnPath(formData, "/requests");
  // Requests hidden from a team page can only belong to that team.
  await setRequestsHidden(selectedIds(formData), true, teamIdFromReturnPath(returnTo));
  revalidateRequestViews();
  redirect(returnTo);
}

export async function deleteRequest(formData: FormData) {
  await requireRole("PM");
  const returnTo = safeReturnPath(formData, "/requests");
  await setRequestsHidden([text(formData, "id")], true);
  revalidateRequestViews();
  redirect(returnTo);
}

/** Master data: hide or unhide one or more requests without losing them. */
export async function setRequestsHiddenFromMaster(formData: FormData) {
  await requireRole("PM");
  await setRequestsHidden(selectedIds(formData), text(formData, "hidden") === "true");
  revalidateRequestViews();
}

/** Master data only: permanently removes the rows. This is the one real delete. */
export async function permanentlyDeleteRequests(formData: FormData) {
  await requireRole("PM");
  const ids = selectedIds(formData);
  const supabase = await createSupabaseServerClient();
  for (let start = 0; start < ids.length; start += 100) {
    const { error } = await supabase.from("requests").delete().in("id", ids.slice(start, start + 100));
    if (error) throw new Error(error.message);
  }
  revalidateRequestViews();
}

export async function replaceMarkdownMonth(_state: { error?: string } | null, formData: FormData) {
  const pm = await requireRole("PM");
  const returnTo = safeReturnPath(formData, "/requests");
  if (teamIdFromReturnPath(returnTo) || optional(formData, "onlyTeamId")) return { error: "Replace month is only available from the main import page" };
  if (optional(formData, "confirmReplace") !== "yes") return { error: "Confirm replacing the selected month before continuing" };

  let context: Awaited<ReturnType<typeof getMarkdownContext>>;
  try {
    context = await getMarkdownContext(formData, undefined, true);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid Markdown import" };
  }
  const { supabase, rows, summary, year } = context;
  const newRows = rows.filter((row) => row.status === "new");
  if (!newRows.length) return { error: `Nothing to import; month was not changed (${summary.invalidRows} invalid)` };

  let range: { start: string; end: string };
  try {
    range = monthDateRange(`${text(formData, "year")}-${text(formData, "month")}`);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid month" };
  }
  if (summary.invalidRows) return { error: `Bulan tidak diubah: ${summary.invalidRows} baris perlu diperbaiki.` };
  const replacePayload = markdownRequestPayload(pm.id, year, rows);
  const linkMap = markdownLinkMap(replacePayload, rows);
  const picProblem = await ensurePicSupport(supabase, rows);
  if (picProblem) return { error: picProblem };
  const replaceBody = replacePayload.map((request) => ({ ...request, ...(linkMap.get(request.id) ?? { branch_ids: [] }) }));
  const { error: replaceError } = await supabase.rpc("replace_month_with_branches", { p_start: range.start, p_end: range.end, p_requests: replaceBody });
  if (replaceError) return { error: `Bulan tidak diubah: ${rpcMessage(replaceError)}` };
  revalidatePath("/dashboard");
  revalidatePath("/requests");
  revalidatePath("/teams");
  redirect(returnTo);
}
