import { NAV_BY_USER_TYPE, type SidebarUserType } from "@vdm-design-team/vcp-design-system";

/* VCP's user types, and the rail each one sees in Development (`railIn` gives it for any domain). An Admin's
   is the Dev Admin rail: everything another domain's Admin has, plus Kanban Board and Planning. A Project Manager (VCP v2,
   Admin · 08, Figma 2394:2471, final 9 Dec 2026) is a User with Admin rights on the AVs of the projects they manage: a
   User's rail plus Manage (DS Sidebar `projectManager`). */
export type Role = "user" | "project-manager" | "admin" | "super-admin";

export const ROLES: readonly { value: Role; label: string; rail: SidebarUserType }[] = [
  { value: "user", label: "User", rail: "user" },
  { value: "project-manager", label: "Project Manager", rail: "user" },
  { value: "admin", label: "Admin", rail: "admin-dev" },
  { value: "super-admin", label: "Super Admin", rail: "super-admin" },
];

/**
 * Whether a role is a User wherever it has no rights of its own: a User, and a Project Manager everywhere outside Manage
 * and their projects' AVs (FigJam Admin · 08, pin 11: "Every AV outside their projects opens as for a User").
 */
export const actsAsUser = (role: Role) => role === "user" || role === "project-manager";

export const railFor = (role: Role) => ROLES.find((r) => r.value === role)!.rail;

/**
 * The rail a role sees in a domain: a User in Development gets the Kanban Board row (`user-dev`, Kanban K11); an Admin in
 * Development, Planning and the board (`admin-dev`), elsewhere the plain Admin rail.
 */
export const railIn = (role: Role, domain: string): SidebarUserType =>
  role === "admin" ? (domain === "Development" ? "admin-dev" : "admin") : actsAsUser(role) && domain === "Development" ? "user-dev" : railFor(role);

/** Every rail a role can have, whatever the domain. */
const RAILS_OF: Record<Role, readonly SidebarUserType[]> = {
  user: ["user", "user-dev"],
  "project-manager": ["user", "user-dev"],
  admin: ["admin-dev"],
  "super-admin": ["super-admin"],
};

/** Rows a role has on top of its rail's: a Project Manager's Manage (DS Sidebar `projectManager`). */
const EXTRA_KEYS: Partial<Record<Role, readonly string[]>> = { "project-manager": ["manage"] };

/** Every key a role's rail can navigate to: its rows and their sub-rows. */
const keysOf = (role: Role) => [
  ...RAILS_OF[role].flatMap((rail) => NAV_BY_USER_TYPE[rail].flatMap((row) => [row.key, ...(row.items ?? []).flatMap((sub) => sub.key ?? [])])),
  ...(EXTRA_KEYS[role] ?? []),
];

/** Whether a rail key (`drafts`, `planning/gantt-chart`) is one this role's rail shows. */
export const roleSees = (role: Role, key: string) => keysOf(role).includes(key);

/** Rail rows whose pages go deeper: a domain's own page, `/domains/settings`, is the Domains row's (Admin · 06). */
const ROWS_WITH_SUBPAGES = ["domains"];

/** The rail key a path belongs to: `/` is the Dashboard, `/planning/gantt-chart` is itself, `/domains/settings` is Domains. */
export const keyForPath = (pathname: string) => {
  const key = pathname.replace(/^\/+|\/+$/g, "") || "dashboard";
  const top = key.split("/")[0];
  return ROWS_WITH_SUBPAGES.includes(top) ? top : key;
};

/**
 * The role to start in for a page opened directly: User, unless only another
 * role's rail has the page (Gantt Chart is Admin's, Accounts is Super Admin's).
 * Manage opens as an Admin's, as it did before Project Managers: a link to it is a Project Manager's only in a case.
 */
export const roleForPath = (pathname: string): Role => {
  const key = keyForPath(pathname);
  return ROLES.find((r) => r.value !== "project-manager" && roleSees(r.value, key))?.value ?? "user";
};
