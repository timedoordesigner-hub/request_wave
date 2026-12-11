import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import BulkRequestForm from "@/components/requests/bulk-request-form";
import MarkdownImportForm from "@/components/requests/markdown-import-form";
import { getBranches, getCategories, getPics, getTeams } from "@/lib/data";
import { requireRole } from "@/lib/permissions";

export default async function NewRequestPage() {
  await requireRole("PM");
  const [teams, categories, branches, pics] = await Promise.all([getTeams(), getCategories(), getBranches(), getPics()]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
      <Link href="/requests" className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-[#15803d] dark:hover:text-[#b8fab8]">
        ← Back to requests
      </Link>
      <PageHeader eyebrow="New request" title="Add completed designs" description="Set the shared details, then add each completed design below." />
      <div className="space-y-8">
        <BulkRequestForm teams={teams} categories={categories} branches={branches} pics={pics} />
        <section>
          <h2 className="mb-3 text-[15px] font-semibold tracking-tight">Or import a month from Markdown</h2>
          <MarkdownImportForm availableTeams={teams} />
        </section>
      </div>
    </div>
  );
}
