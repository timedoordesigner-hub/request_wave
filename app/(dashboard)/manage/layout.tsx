import { requireRole } from "@/lib/permissions";
import ManageNav from "@/components/manage/manage-nav";
import ManageContentWidth from "@/components/manage/manage-content-width";
import PageHeader from "@/components/ui/page-header";

export default async function ManageLayout({ children }: LayoutProps<"/manage">) {
  await requireRole("PM");
  return (
    <ManageContentWidth
      header={
        <>
          <PageHeader eyebrow="Admin" title="Manage data" description="Manage people, access, and request work areas." />
          <p className="rounded-2xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 p-4 text-[13px] text-foreground">
            PM accounts can change access for everyone. Use viewer access unless someone needs to manage requests.
          </p>
          <ManageNav />
        </>
      }
    >
      {children}
    </ManageContentWidth>
  );
}
