"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/server/actions/profile-actions";
import type { ShellNotifications } from "@/components/layout/types";

export function NotificationBell({ notifications }: { notifications: ShellNotifications }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const openNotification = (id: string, link: string | null, read: boolean) => {
    startTransition(async () => {
      if (!read) {
        const res = await markNotificationReadAction(id);
        if (!res.ok) toast.error(res.error.message, { description: res.error.hint });
      }
      setOpen(false);
      if (link) router.push(link);
      else router.refresh();
    });
  };

  const markAll = () => {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) toast.error(res.error.message, { description: res.error.hint });
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications${notifications.unread ? ` (${notifications.unread} non lues)` : ""}`}
        >
          <Bell />
          {notifications.unread > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
              {notifications.unread > 9 ? "9+" : notifications.unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={markAll}
            disabled={pending || notifications.unread === 0}
          >
            <CheckCheck /> Tout marquer comme lu
          </Button>
        </div>
        {notifications.items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Aucune notification. Vous serez prévenu ici quand une action vous concerne (validation à faire,
            rôle modifié, stock bas…).
          </p>
        ) : (
          <ul className="max-h-96 overflow-y-auto py-1">
            {notifications.items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => openNotification(n.id, n.link, n.read)}
                  className="flex w-full gap-3 px-4 py-2.5 text-left hover:bg-accent"
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      n.read ? "bg-transparent" : "bg-primary",
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0">
                    <span className={cn("block text-sm", !n.read && "font-medium")}>{n.title}</span>
                    {n.body && <span className="block text-xs text-muted-foreground">{n.body}</span>}
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatRelative(n.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
