"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODULES } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

function NavLinks({ moduleKeys, onNavigate }: { moduleKeys: string[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const modules = MODULES.filter((m) => moduleKeys.includes(m.key));
  return (
    <nav aria-label="Modules" className="flex flex-col gap-0.5 px-3">
      {modules.map((m) => {
        const active = pathname === m.href || pathname.startsWith(`${m.href}/`);
        const Icon = m.icon;
        return (
          <Link
            key={m.key}
            href={m.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            data-tour={`nav-${m.key}`}
            className={cn(
              "group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              active && "bg-card text-foreground shadow-xs ring-1 ring-border",
            )}
          >
            <span
              className="flex size-6 items-center justify-center rounded-md"
              style={{ backgroundColor: `${m.color}1f`, color: m.color }}
            >
              <Icon className="size-3.5" aria-hidden />
            </span>
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ companyName }: { companyName: string }) {
  return (
    <div className="flex items-center gap-2.5 px-5 py-5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        A
      </div>
      <div className="min-w-0">
        <p className="text-sm leading-tight font-semibold">Atlas ERP</p>
        <p className="truncate text-xs text-muted-foreground">{companyName}</p>
      </div>
    </div>
  );
}

/** Barre latérale à UN SEUL niveau (pas de menus imbriqués), visible à partir de la largeur tablette. */
export function Sidebar({ moduleKeys, companyName }: { moduleKeys: string[]; companyName: string }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar lg:flex">
      <Brand companyName={companyName} />
      <NavLinks moduleKeys={moduleKeys} />
    </aside>
  );
}

export function MobileSidebar({
  moduleKeys,
  companyName,
  open,
  onOpenChange,
}: {
  moduleKeys: string[];
  companyName: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Brand companyName={companyName} />
        <NavLinks moduleKeys={moduleKeys} onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
