"use client";
import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import type { ShellNotifications, ShellUser } from "@/components/layout/types";

export function Header({
  user,
  notifications,
  onOpenPalette,
  onOpenMobileNav,
}: {
  user: ShellUser;
  notifications: ShellNotifications;
  onOpenPalette: () => void;
  onOpenMobileNav: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        aria-label="Ouvrir le menu"
      >
        <Menu />
      </Button>
      <button
        type="button"
        onClick={onOpenPalette}
        data-tour="search"
        className="flex h-9 w-full max-w-md items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:bg-accent"
      >
        <Search className="size-4" aria-hidden />
        <span className="flex-1 text-left">Rechercher une page, une action…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline">
          Ctrl K
        </kbd>
      </button>
      <div className="ml-auto flex items-center gap-1">
        <NotificationBell notifications={notifications} />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
