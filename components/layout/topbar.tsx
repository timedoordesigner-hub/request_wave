"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, Menu, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/layout/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { User } from "@/types/user";

export default function Topbar({ onMenu, user }: { onMenu: () => void; user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open && !settingsOpen) return;
    const closeAll = () => { setOpen(false); setSettingsOpen(false); };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeAll();
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target)) setOpen(false);
      if (!settingsRef.current?.contains(target)) setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open, settingsOpen]);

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
        {user.role === "PM" && (
          <div ref={settingsRef} className="relative">
            <Button variant="ghost" size="icon" onClick={() => setSettingsOpen((current) => !current)} aria-expanded={settingsOpen} aria-haspopup="menu" aria-label="Open settings"><Settings /></Button>
            {settingsOpen && (
              <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-border bg-card p-2 shadow-lg">
                <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Settings</p>
                <Link role="menuitem" href="/manage/tasks" onClick={() => setSettingsOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"><Database className="size-4 text-muted-foreground" aria-hidden="true" />Master data</Link>
              </div>
            )}
          </div>
        )}
        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-haspopup="menu" aria-label={`Open account menu for ${user.name}`} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#16a34a]/15 text-xs font-bold text-[#15803d] outline-none transition-colors hover:bg-[#16a34a]/25 focus-visible:ring-2 focus-visible:ring-ring dark:text-[#b8fab8]">{user.initials}</button>
          {open && <div role="menu" className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-border bg-card p-2 shadow-lg"><div className="px-3 py-2"><p className="truncate text-sm font-medium text-card-foreground">{user.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{user.role === "PM" ? "Project manager" : "Viewer"}</p></div><button role="menuitem" type="button" onClick={logout} className="w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10">Log out</button></div>}
        </div>
      </div>
    </header>
  );
}
