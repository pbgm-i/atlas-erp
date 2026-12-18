"use client";
import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/lib/roles";
import { logoutAction } from "@/server/actions/auth-actions";
import { updatePreferencesAction } from "@/server/actions/profile-actions";
import type { ShellUser } from "@/components/layout/types";

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function UserMenu({ user }: { user: ShellUser }) {
  const { theme, setTheme } = useTheme();

  const changeTheme = async (value: string) => {
    if (value !== "light" && value !== "dark" && value !== "system") return;
    setTheme(value);
    const res = await updatePreferencesAction({ theme: value, reduceMotion: user.reduceMotion });
    if (!res.ok) toast.error(res.error.message, { description: res.error.hint });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="ml-1 flex size-8 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary hover:bg-primary/20"
        aria-label={`Menu du profil de ${user.name}`}
        data-tour="user-menu"
      >
        {initials(user.name)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-2">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {user.roles.map((r) => ROLE_LABELS[r]).join(" · ")}
          </p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profil">
            <UserRound /> Mon profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Apparence</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={changeTheme}>
          <DropdownMenuRadioItem value="light">
            <Sun /> Clair
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon /> Sombre
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor /> Comme le système
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logoutAction()}>
          <LogOut /> Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
