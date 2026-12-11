import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import { notFound } from "next/navigation";
import RequestForm from "@/components/requests/request-form";
import { getBranches, getCategories, getPics, getRequest, getTeams } from "@/lib/data";
import { requireRole } from "@/lib/permissions";

export default async function EditRequestPage({ params, searchParams }: PageProps<"/requests/[requestId]/edit">) {
  await requireRole("PM");
  const { requestId } = await params;
  const rawSearchParams = await searchParams;
  const returnToValue = Array.isArray(rawSearchParams?.returnTo) ? rawSearchParams.returnTo[0] : rawSearchParams?.returnTo;
  const returnTo = returnToValue && (returnToValue === "/dashboard" || returnToValue.startsWith("/dashboard?") || returnToValue === "/requests" || returnToValue.startsWith("/requests?") || /^\/teams\/[A-Za-z0-9_-]+$/.test(returnToValue)) ? returnToValue : "/requests";
  const [request, teams, categories, branches, pics] = await Promise.all([
    getRequest(requestId),
    getTeams(),
    getCategories(),
    getBranches(),
    getPics(),
  ]);
  if (!request) notFound();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
      <Link href={returnTo} className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-primary">← Back</Link>
      <PageHeader eyebrow="Requests" title="Edit request" description="Update the request details and save when finished." />
      <RequestForm request={request} teams={teams} categories={categories} branches={branches} pics={pics} returnTo={returnTo} />
    </div>
  );
}
