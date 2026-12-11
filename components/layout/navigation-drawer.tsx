"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useEffect } from "react";
import { CalendarDays, ExternalLink, Globe2, ListChecks, PanelsTopLeft, Settings2, Users, X } from "lucide-react";
import cobee from "@/cobee/Cobee 02.png";
import timedoorLogo from "@/timedoor-academy-2022-black-green.png";
import { Button } from "@/components/ui/button";
import InfoTooltip from "@/components/ui/info-tooltip";
import { cn } from "@/lib/utils";
import type { User } from "@/types/user";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: PanelsTopLeft },
  { href: "/recap-yearly", label: "Recap Yearly", icon: CalendarDays },
  { href: "/teams", label: "Teams", icon: Users },
  { href: "/requests", label: "Requests", icon: ListChecks },
];

export default function NavigationDrawer({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: User;
}) {
  const pathname = usePathname();
  const items = user.role === "PM"
    ? [...navigation, { href: "/manage", label: "Manage data", icon: Settings2 }]
    : navigation;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 -translate-x-full flex-col border-r border-sidebar-border bg-sidebar px-5 py-6 shadow-xl shadow-black/[0.04] transition-transform duration-200 lg:translate-x-0",
          open && "translate-x-0",
        )}
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between px-1">
          <Link href="/dashboard" onClick={onClose} className="rounded-md bg-white px-1.5 py-1">
            <Image
              src={timedoorLogo}
              alt="Timedoor Academy"
              sizes="96px"
              className="h-auto w-24 max-w-full object-contain"
            />
          </Link>
          <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onClose} aria-label="Close navigation">
            <X />
          </Button>
        </div>
        <p className="mt-10 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-sidebar-foreground/55">Workspace</p>
        <nav className="mt-3 space-y-1" aria-label="Workspace navigation">
          {items.map(({ href, label, icon: Icon }, index) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            const iconTone = ["bg-[#2563eb]/12 text-[#1d4ed8] dark:text-[#93c5fd]", "bg-[#16a34a]/12 text-[#15803d] dark:text-[#86efac]", "bg-[#f59e0b]/15 text-[#b45309] dark:text-[#fcd34d]", "bg-[#16a34a]/12 text-[#15803d] dark:text-[#86efac]", "bg-slate-500/12 text-slate-600 dark:text-slate-300"][index] ?? "bg-slate-500/12 text-slate-600";
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-muted hover:text-foreground",
                  active && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                {active && <span className="absolute -left-5 h-6 w-1 rounded-r-full bg-[#16a34a]" aria-hidden="true" />}
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors", active ? "bg-[#16a34a] text-white" : iconTone)}><Icon className="size-4" aria-hidden="true" /></span>
                {label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-sidebar-foreground/55">Resources</p>
        <div className="mt-3 flex items-center gap-1">
          <a
            href="https://design-library-rosy.vercel.app/"
            target="_blank"
            rel="noreferrer"
            className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#2563eb]/15 text-[#1d4ed8] dark:text-[#93c5fd]">
              <Globe2 className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate">Design Library</span>
            <ExternalLink className="ml-auto size-3.5 shrink-0 text-sidebar-foreground/40 transition-colors group-hover:text-primary" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <InfoTooltip label="Design Library" text="Browse approved design references, assets, and resources. Opens in a new tab." />
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-sidebar-border bg-sidebar-accent/60 px-3 pt-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-sidebar-foreground/55">Keep it moving</p>
          <p className="mt-1 max-w-[125px] text-xs leading-5 text-sidebar-foreground/75">Your design queue is in good hands.</p>
          <Image src={cobee} alt="" sizes="100px" className="ml-auto mt-1 block h-auto w-24" />
        </div>
      </aside>
    </>
  );
}
