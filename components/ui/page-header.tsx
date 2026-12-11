import type { ReactNode } from "react";
import InfoTooltip from "@/components/ui/info-tooltip";
import { cn } from "@/lib/utils";

/** Hero card shared by every page: emerald eyebrow, title, short description, actions on the right. */
export default function PageHeader({
  eyebrow,
  title,
  description,
  help,
  children,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  /** Optional info-tooltip text beside the title. */
  help?: string;
  /** Filters, badges and buttons, aligned to the right on wide screens. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("surface-panel flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center md:justify-between", className)}>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#15803d] dark:text-[#b8fab8]">
          <span className="size-1.5 rounded-full bg-[#16a34a]" aria-hidden="true" />
          {eyebrow}
        </p>
        <div className="mt-2 flex items-center gap-1">
          <h1 className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{title}</h1>
          {help && <InfoTooltip label={typeof title === "string" ? title : eyebrow} text={help} />}
        </div>
        {description && <p className="mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}
