import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isMissingTable } from "@/lib/db-errors";
import { compareNotionId } from "@/lib/notion-id";
import { displayTeamName } from "@/lib/team-name";
import type { Branch } from "@/types/branch";
import type { Pic } from "@/types/pic";
import type { Category } from "@/types/category";
import type { Request } from "@/types/request";
import type { Team } from "@/types/team";
import type { User } from "@/types/user";
import type { ManagedUser } from "@/types/managed-user";

function mapRequest(row: Record<string, unknown>, branchIds: string[] = [], picIds: string[] = []): Request {
  return {
    id: String(row.id),
    requestCode: String(row.request_code),
    notionId: String(row.notion_id),
    title: String(row.title),
    teamId: String(row.team_id),
    categoryId: String(row.category_id),
    branchIds,
    picIds,
    requesterId: String(row.requester_id),
    designerId: row.designer_id ? String(row.designer_id) : undefined,
    requestDate: String(row.request_date),
    deadline: String(row.deadline),
    completedDate: row.completed_date ? String(row.completed_date) : undefined,
    priority: row.priority as Request["priority"],
    status: row.status as Request["status"],
    estimatedHours: Number(row.estimated_hours),
    actualHours: row.actual_hours == null ? undefined : Number(row.actual_hours),
    outputCount: Number.isInteger(Number(row.output_count)) && Number(row.output_count) > 0 ? Number(row.output_count) : 1,
    description: row.description ? String(row.description) : undefined,
    figmaUrl: row.figma_url ? String(row.figma_url) : undefined,
    driveUrl: row.drive_url ? String(row.drive_url) : undefined,
    hidden: Boolean(row.hidden_at),
  };
}

export async function getTeams(): Promise<Team[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("teams")
    .select("id, name, short_name")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    name: displayTeamName(row.name),
    shortName: row.short_name,
  }));
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getBranches(): Promise<Branch[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("branches")
    .select("id, name, region")
    .order("region")
    .order("name");
  if (isMissingTable(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({ id: row.id, name: row.name, region: row.region ?? "" }));
}

/** request id -> branch ids, read in pages so more than 1000 links are never cut off. */
async function getBranchLinks(supabase: ReturnType<typeof createSupabaseAdminClient>, requestIds?: string[]) {
  const links = new Map<string, string[]>();
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    let query = supabase.from("request_branches").select("request_id, branch_id").order("request_id").order("branch_id").range(from, from + pageSize - 1);
    if (requestIds) query = query.in("request_id", requestIds);
    const { data, error } = await query;
    if (isMissingTable(error)) return links;
    if (error) throw new Error(error.message);
    for (const row of data ?? []) links.set(row.request_id, [...(links.get(row.request_id) ?? []), row.branch_id]);
    if (!data || data.length < pageSize) break;
  }
  return links;
}

export async function getPics(): Promise<Pic[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("pics").select("id, name").order("name");
  if (isMissingTable(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({ id: row.id, name: row.name }));
}

/** request id -> PIC ids, read in pages so more than 1000 links are never cut off. */
async function getPicLinks(supabase: ReturnType<typeof createSupabaseAdminClient>, requestIds?: string[]) {
  const links = new Map<string, string[]>();
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    let query = supabase.from("request_pics").select("request_id, pic_id").order("request_id").order("pic_id").range(from, from + pageSize - 1);
    if (requestIds) query = query.in("request_id", requestIds);
    const { data, error } = await query;
    if (isMissingTable(error)) return links;
    if (error) throw new Error(error.message);
    for (const row of data ?? []) links.set(row.request_id, [...(links.get(row.request_id) ?? []), row.pic_id]);
    if (!data || data.length < pageSize) break;
  }
  return links;
}

export async function getUsers(): Promise<User[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, role, initials")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as User[];
}

/** Hidden requests are left out unless `includeHidden` is set (only Master data does that). */
export async function getRequests({ includeHidden = false }: { includeHidden?: boolean } = {}): Promise<Request[]> {
  const supabase = createSupabaseAdminClient();
  const rows: Record<string, unknown>[] = [];
  const pageSize = 1000;

  for (let from = 0; ; from += pageSize) {
    let query = supabase.from("requests").select("*");
    if (!includeHidden) query = query.is("hidden_at", null);
    const { data, error } = await query
      .order("request_date", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  const [links, picLinks] = await Promise.all([getBranchLinks(supabase), getPicLinks(supabase)]);
  return rows.map((row) => mapRequest(row, links.get(String(row.id)) ?? [], picLinks.get(String(row.id)) ?? [])).sort((a, b) => compareNotionId(a.notionId, b.notionId) || a.id.localeCompare(b.id));
}

export async function getRequest(id: string): Promise<Request | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const admin = createSupabaseAdminClient();
  const [links, picLinks] = await Promise.all([getBranchLinks(admin, [String(data.id)]), getPicLinks(admin, [String(data.id)])]);
  return mapRequest(data, links.get(String(data.id)) ?? [], picLinks.get(String(data.id)) ?? []);
}

export async function getManagedUsers(): Promise<ManagedUser[]> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const admin = createSupabaseAdminClient();
  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, username, name, role, initials")
    .order("name");
  if (profileError) throw new Error(profileError.message);
  return (profiles ?? []) as ManagedUser[];
}
