"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { maxPicName, picKey, picSlug } from "@/lib/pic-import";

function revalidatePics() {
  revalidatePath("/recap-yearly");
  revalidatePath("/manage/pics");
  revalidatePath("/requests");
}

function cleanName(formData: FormData) {
  const name = String(formData.get("name") ?? "").replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Nama PIC wajib diisi");
  if (name.length > maxPicName) throw new Error(`Nama PIC maksimal ${maxPicName} karakter`);
  return name;
}

/** Same person under another spelling ("mr woyo" vs "Mr. Woyo") is refused instead of creating a second PIC. */
async function ensureUniqueName(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, name: string, exceptId?: string) {
  const { data, error } = await supabase.from("pics").select("id, name");
  if (error) throw new Error(error.message);
  const clash = (data ?? []).find((pic) => pic.id !== exceptId && picKey(pic.name) === picKey(name));
  if (clash) throw new Error(`PIC "${clash.name}" sudah ada`);
  return new Set((data ?? []).map((pic) => pic.id as string));
}

export async function createPic(formData: FormData) {
  await requireRole("PM");
  const name = cleanName(formData);
  const supabase = await createSupabaseServerClient();
  const used = await ensureUniqueName(supabase, name);
  const base = `pic-${picSlug(name) || "pic"}`;
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  const { error } = await supabase.from("pics").insert({ id, name });
  if (error) throw new Error(error.code === "23505" ? "PIC dengan nama itu sudah ada" : error.message);
  revalidatePics();
}

export async function renamePic(formData: FormData) {
  await requireRole("PM");
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("PIC ID is required");
  const name = cleanName(formData);
  const supabase = await createSupabaseServerClient();
  await ensureUniqueName(supabase, name, id);
  const { error } = await supabase.from("pics").update({ name }).eq("id", id);
  if (error) throw new Error(error.code === "23505" ? "PIC dengan nama itu sudah ada" : error.message);
  revalidatePics();
}

export async function deletePic(formData: FormData) {
  await requireRole("PM");
  const id = String(formData.get("id") ?? "");
  if (!id) throw new Error("PIC ID is required");
  const supabase = await createSupabaseServerClient();
  const { count, error: usedError } = await supabase.from("request_pics").select("request_id", { count: "exact", head: true }).eq("pic_id", id);
  if (usedError) throw new Error(usedError.message);
  if (count) throw new Error(`PIC ini dipakai ${count} task. Hapus dari task itu dulu.`);
  const { error } = await supabase.from("pics").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePics();
}
