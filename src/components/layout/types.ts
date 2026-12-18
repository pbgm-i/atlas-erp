import type { RoleCode } from "@/generated/prisma/enums";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  roles: RoleCode[];
  theme: string;
  reduceMotion: boolean;
}

export interface ShellNotifications {
  unread: number;
  items: {
    id: string;
    title: string;
    body: string | null;
    link: string | null;
    read: boolean;
    createdAt: string;
  }[];
}
