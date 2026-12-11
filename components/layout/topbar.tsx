"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/layout/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { User } from "@/types/user";

export default function Topbar({ onMenu, user }: { onMenu: () => void; user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  async function logout() {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6 lg:ml-64 lg:px-10">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open navigation"><Menu /></Button>
      <Link href="/dashboard" className="text-base font-semibold tracking-tight text-foreground">Output Overview</Link>
      <span className="mx-3 hidden h-4 w-px bg-border sm:block" aria-hidden="true" />
      <div className="hidden text-[13px] font-medium text-muted-foreground sm:block">Design workspace</div>
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-haspopup="menu" aria-label={`Open account menu for ${user.name}`} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#16a34a]/15 text-xs font-bold text-[#15803d] outline-none transition-colors hover:bg-[#16a34a]/25 focus-visible:ring-2 focus-visible:ring-ring dark:text-[#b8fab8]">{user.initials}</button>
          {open && <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-border bg-card p-2 shadow-lg"><div className="px-3 py-2"><p className="truncate text-sm font-medium text-card-foreground">{user.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{user.role === "PM" ? "Project manager" : "Viewer"}</p></div><button role="menuitem" type="button" onClick={logout} className="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10">Log out</button></div>}
        </div>
      </div>
    </header>
  );
}
