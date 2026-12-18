"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { Sidebar, MobileSidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { CommandPalette } from "@/components/layout/command-palette";
import type { ShellNotifications, ShellUser } from "@/components/layout/types";

export function AppShell({
  user,
  companyName,
  moduleKeys,
  notifications,
  children,
}: {
  user: ShellUser;
  companyName: string;
  moduleKeys: string[];
  notifications: ShellNotifications;
  children: React.ReactNode;
}) {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const { setTheme } = useTheme();

  // Applique le thème enregistré dans le profil de l'utilisateur (une fois, à l'ouverture).
  const appliedTheme = React.useRef(false);
  React.useEffect(() => {
    if (appliedTheme.current) return;
    appliedTheme.current = true;
    setTheme(user.theme);
  }, [setTheme, user.theme]);

  // Préférence « Réduire les animations » du profil.
  React.useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", user.reduceMotion);
  }, [user.reduceMotion]);

  // Raccourci universel Ctrl+K / Cmd+K.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen">
      <a
        href="#contenu"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Aller au contenu
      </a>
      <Sidebar moduleKeys={moduleKeys} companyName={companyName} />
      <MobileSidebar
        moduleKeys={moduleKeys}
        companyName={companyName}
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          user={user}
          notifications={notifications}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />
        <main id="contenu" className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} user={user} moduleKeys={moduleKeys} />
    </div>
  );
}
