import { NAV_BY_USER_TYPE, type SidebarUserType } from "@vdm-design-team/vcp-design-system";

/* VCP's three user types, and the rail each one sees in Development (`railIn` gives it for any domain). An Admin's
   is the Dev Admin rail: everything another domain's Admin has, plus Kanban Board and Planning. */
export type Role = "user" | "admin" | "super-admin";

export const ROLES: readonly { value: Role; label: string; rail: SidebarUserType }[] = [
  { value: "user", label: "User", rail: "user" },
  { value: "admin", label: "Admin", rail: "admin-dev" },
  { value: "super-admin", label: "Super Admin", rail: "super-admin" },
];

export const railFor = (role: Role) => ROLES.find((r) => r.value === role)!.rail;

/**
 * The rail a role sees in a domain: a User in Development gets the Kanban Board row (`user-dev`, Kanban K11); an Admin in
 * Development, Planning and the board (`admin-dev`), elsewhere the plain Admin rail.
 */
export const railIn = (role: Role, domain: string): SidebarUserType =>
  role === "admin" ? (domain === "Development" ? "admin-dev" : "admin") : role === "user" && domain === "Development" ? "user-dev" : railFor(role);

/** Every rail a role can have, whatever the domain. */
const RAILS_OF: Record<Role, readonly SidebarUserType[]> = { user: ["user", "user-dev"], admin: ["admin-dev"], "super-admin": ["super-admin"] };

/** Every key a role's rail can navigate to: its rows and their sub-rows. */
const keysOf = (role: Role) =>
  RAILS_OF[role].flatMap((rail) => NAV_BY_USER_TYPE[rail].flatMap((row) => [row.key, ...(row.items ?? []).flatMap((sub) => sub.key ?? [])]));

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
 */
export const roleForPath = (pathname: string): Role => {
  const key = keyForPath(pathname);
  return ROLES.find((r) => roleSees(r.value, key))?.value ?? "user";
};
