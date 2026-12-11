"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getPageItems } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const base = "flex size-8 cursor-pointer items-center justify-center rounded-lg text-xs font-medium tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50";

/** Shared pager: numbered pages, emerald current page, soft hover, prev/next arrows. */
export default function Pagination({
  label,
  totalPages,
  currentPage,
  onChange,
  className,
}: {
  label: string;
  totalPages: number;
  currentPage: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={label} className={cn("flex items-center justify-center gap-1", className)}>
      <button
        type="button"
        aria-label="Previous page"
        disabled={currentPage === 1}
        onClick={() => onChange(currentPage - 1)}
        className={cn(base, "text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30")}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>
      {getPageItems(totalPages, currentPage).map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} aria-label="More pages" className="flex size-8 items-center justify-center text-xs text-muted-foreground">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === currentPage ? "page" : undefined}
            onClick={() => onChange(item)}
            className={cn(
              base,
              item === currentPage
                ? "bg-[#16a34a]/12 font-bold text-[#15803d] ring-1 ring-[#16a34a]/30 dark:text-[#b8fab8]"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={currentPage === totalPages}
        onClick={() => onChange(currentPage + 1)}
        className={cn(base, "text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30")}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
