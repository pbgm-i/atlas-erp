"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun, UserPlus, UserRound } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { MODULES } from "@/lib/navigation";
import { can } from "@/lib/permissions";
import { visibleSettingsPages } from "@/lib/module-access";
import { logoutAction } from "@/server/actions/auth-actions";
import { updatePreferencesAction } from "@/server/actions/profile-actions";
import type { ShellUser } from "@/components/layout/types";

/**
 * Recherche universelle (Ctrl+K) : pages et actions.
 * Les phases suivantes y ajoutent les enregistrements (clients, factures…) et les articles d'aide.
 */
export function CommandPalette({
  open,
  onOpenChange,
  user,
  moduleKeys,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  user: ShellUser;
  moduleKeys: string[];
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const modules = MODULES.filter((m) => moduleKeys.includes(m.key));
  const settingsPages = visibleSettingsPages(user.roles);

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const toggleTheme = () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
    void updatePreferencesAction({ theme: next, reduceMotion: user.reduceMotion });
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[15vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">Recherche universelle</DialogPrimitive.Title>
          <Command loop>
            <CommandInput placeholder="Rechercher une page ou une action…" autoFocus />
            <CommandList>
              <CommandEmpty>
                Aucun résultat. Essayez un autre mot (ex. « société », « utilisateur »).
              </CommandEmpty>
              <CommandGroup heading="Pages">
                {modules.map((m) => {
                  const Icon = m.icon;
                  return (
                    <CommandItem
                      key={m.key}
                      value={`${m.label} ${m.description}`}
                      onSelect={() => run(() => router.push(m.href))}
                    >
                      <Icon style={{ color: m.color }} />
                      <span>{m.label}</span>
                      <span className="ml-auto truncate text-xs text-muted-foreground">{m.description}</span>
                    </CommandItem>
                  );
                })}
                {settingsPages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <CommandItem
                      key={p.href}
                      value={`Paramètres ${p.label} ${p.description}`}
                      onSelect={() => run(() => router.push(p.href))}
                    >
                      <Icon className="text-muted-foreground" />
                      <span>Paramètres › {p.label}</span>
                    </CommandItem>
                  );
                })}
                <CommandItem
                  value="Mon profil mot de passe préférences"
                  onSelect={() => run(() => router.push("/profil"))}
                >
                  <UserRound className="text-muted-foreground" />
                  <span>Mon profil</span>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                {can(user.roles, "settings.users.manage") && (
                  <CommandItem
                    value="Créer un utilisateur nouveau compte"
                    onSelect={() => run(() => router.push("/parametres/utilisateurs?nouveau=1"))}
                  >
                    <UserPlus className="text-muted-foreground" />
                    <span>Créer un utilisateur</span>
                  </CommandItem>
                )}
                <CommandItem
                  value="Basculer mode sombre clair thème apparence"
                  onSelect={() => run(toggleTheme)}
                >
                  {resolvedTheme === "dark" ? (
                    <Sun className="text-muted-foreground" />
                  ) : (
                    <Moon className="text-muted-foreground" />
                  )}
                  <span>{resolvedTheme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}</span>
                </CommandItem>
                <CommandItem
                  value="Se déconnecter déconnexion quitter"
                  onSelect={() => run(() => void logoutAction())}
                >
                  <LogOut className="text-muted-foreground" />
                  <span>Se déconnecter</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
