"use client";

import { useAddedValues } from "@/components/av-store";
import { useNotifications } from "@/components/notification-store";
import { useSettings } from "@/components/settings-store";
import { useShellState } from "@/components/shell-state";
import { reachesProjectManager } from "@/data/notifications";
import { managedProjects } from "@/data/settings";

/**
 * The notifications the person looking is told of, and how many are unread: what the bell and the inbox show. Everyone gets the
 * samples as they are, except a Project Manager (Admin · 08, Figma Note · 14): an Admin's rows reach them only on the AVs of the
 * projects they manage, each while its right is on (`reachesProjectManager`).
 */
export function useMyNotifications() {
  const { notifications } = useNotifications();
  const { role } = useShellState();
  const { get } = useAddedValues();
  const { projects, myProjects, rights } = useSettings();
  const managed = managedProjects(myProjects, projects).map((p) => p.label);
  /* A Project Manager's case adds an Admin's rows of more than one day (Admin · 08): newest day first, as the inbox groups them. */
  const mine =
    role === "project-manager"
      ? notifications.filter((n) => reachesProjectManager(n, get(n.avId), managed, rights)).sort((a, b) => b.on.localeCompare(a.on))
      : notifications;
  return { notifications: mine, unread: mine.filter((n) => n.unread).length };
}
