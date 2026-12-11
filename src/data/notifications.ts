import type { NotificationKind, ProjectManagerRights } from "@vdm-design-team/vcp-design-system";
import { PROJECT_MANAGER_AV_RIGHTS } from "@vdm-design-team/vcp-design-system";
import { VIEWER, isInitiator, type AddedValue } from "./added-values";

/* Activity · 02: Eve's notifications. Each points at an AV, and a comment one at the comment, whose text,
   reactions and Eve's reply the popover reads live from the AV store: one copy of every comment. */
export interface AppNotification {
  id: string;
  kind: NotificationKind;
  actor: string;
  avId: string;
  /** For `moved`: where to. */
  status?: string;
  /** For the flow kinds (AV · 12): the domain it went to, or where its flow stopped. */
  domain?: string;
  /** For `discarded`: the Added Value's title, kept because the AV is gone (decided 10 Nov 2026, AV · 02). */
  title?: string;
  /** For `discarded`: its project, kept as its title is, so a Project Manager's bell can tell whose it was (Admin · 08). */
  project?: string;
  /** For comment kinds: which comment the row previews. */
  commentId?: string;
  time: string;
  /** The day it happened (ISO): the inbox groups by it (decided 9 Nov 2026). */
  on: string;
  unread: boolean;
}

export const NOTIFICATIONS: readonly AppNotification[] = [
  { id: "n1", kind: "commented", actor: "Alice Carter", avId: "vcp-1205", commentId: "c2", time: "a few minutes ago", on: "2026-11-05", unread: true },
  /* Decided 9 Nov 2026 (Activity · 01): the author hears of a reaction to their comment. */
  { id: "n2", kind: "reacted", actor: "Marvin Ode", avId: "vcp-1205", commentId: "c1-r1", time: "an hour ago", on: "2026-11-05", unread: true },
  { id: "n3", kind: "mention", actor: "Lena Novak", avId: "vcp-1205", commentId: "c0", time: "2 days ago", on: "2026-11-03", unread: true },
  { id: "n4", kind: "handoff", actor: "Jack Morgan", avId: "vcp-1207", time: "3 days ago", on: "2026-11-02", unread: true },
  { id: "n5", kind: "moved", actor: "Alice Carter", avId: "vcp-1204", status: "In QA", time: "Yesterday", on: "2026-11-04", unread: false },
  { id: "n6", kind: "assigned", actor: "Marvin Ode", avId: "vcp-1203", time: "a week ago", on: "2026-10-29", unread: false },
  { id: "n7", kind: "commented", actor: "Marvin Ode", avId: "vcp-1201", commentId: "c1", time: "2 days ago", on: "2026-11-03", unread: false },
  /* AV · 02: an admin is told of a Pending one; if it's discarded, this row says so (decided 10 Nov 2026). */
  { id: "n8", kind: "pending", actor: "Lena Novak", avId: "vcp-1202", time: "4 days ago", on: "2026-11-01", unread: false },
  { id: "n9", kind: "discarded", actor: "Marvin Ode", avId: "vcp-1198", title: "Bulk export for the archive", project: "VCP", time: "5 days ago", on: "2026-10-31", unread: false },
];

/*
 * Admin · 08 (decided 9 Dec 2026; the last three 10 Dec 2026, option B; Figma's Project Manager section, Note · 14; DS
 * docs/notification-item.md, Who gets it): what an Admin is told about an AV, and the right a Project Manager needs to be told
 * too, on the AVs of the projects they manage. Each is the right of what the row asks for: deciding a Pending AV (and its row
 * turning into "discarded"), reviewing a handoff (and how the review ended), moving to the Backlog. `rejected` here is the
 * review's: a rejection from Pending is told to its initiator only.
 */
const { progression, menu } = PROJECT_MANAGER_AV_RIGHTS;
const ADMIN_KINDS: Partial<Record<NotificationKind, keyof ProjectManagerRights>> = {
  pending: progression.Pending,
  discarded: progression.Pending,
  handoff: progression.Review,
  completed: progression.Review,
  rejected: progression.Review,
  backlog: menu.backlog,
};
/* Told to the Admins only: the initiator is the one who submitted it. The rest are also the initiator's and the assignees'. */
const ADMINS_ONLY = new Set<NotificationKind>(["pending", "discarded"]);

/**
 * Whether a notification reaches a Project Manager: every kind an Admin isn't told of, as for anyone; what reaches them as the AV's
 * initiator or an assignee, whatever the rights; and an Admin's, on an AV of a project they manage, while its right is on. On
 * every other AV they are told only what a User is.
 */
export function reachesProjectManager(
  n: AppNotification,
  av: AddedValue | undefined,
  managed: readonly string[],
  rights: ProjectManagerRights,
): boolean {
  const right = ADMIN_KINDS[n.kind];
  if (!right) return true;
  if (av && !ADMINS_ONLY.has(n.kind) && (isInitiator(av, VIEWER.name) || av.assignees.some((a) => a.name === VIEWER.name))) return true;
  const project = av?.project ?? n.project;
  return !!project && managed.includes(project) && rights[right];
}
