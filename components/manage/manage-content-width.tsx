"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Master data (/manage/tasks) is a bare full-width table; other Manage pages keep the header, notice, tabs and narrow column. */
export default function ManageContentWidth({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const masterData = usePathname().startsWith("/manage/tasks");
  return (
    <div className={cn("flex flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8", masterData ? "w-full" : "mx-auto max-w-6xl lg:px-10")}>
      {!masterData && header}
      <div>{children}</div>
    </div>
  );
}
