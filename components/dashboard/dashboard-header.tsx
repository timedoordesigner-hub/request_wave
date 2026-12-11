import type { ReactNode } from "react";
import PageHeader from "@/components/ui/page-header";

export default function DashboardHeader({ children }: { children?: ReactNode }) {
  return (
    <PageHeader
      eyebrow="Design workspace"
      title="Request overview"
      description="Track completed design work across teams and categories."
      help="Summary of completed design work based on the selected filters."
    >
      {children}
    </PageHeader>
  );
}
