import { requireRole } from "@/lib/permissions";
import ManageNav from "@/components/manage/manage-nav";
import PageHeader from "@/components/ui/page-header";

export default async function ManageLayout({ children }: LayoutProps<"/manage">) {
  await requireRole("PM");
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10">
      <PageHeader eyebrow="Admin" title="Manage data" description="Manage people, access, and request work areas." />
      <p className="rounded-2xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 p-4 text-[13px] text-foreground">
        PM accounts can change access for everyone. Use viewer access unless someone needs to manage requests.
      </p>
      <ManageNav />
      <div>{children}</div>
    </div>
  );
}
