import type { DomainState } from "@/data/domain-settings";
import { actsAsUser, type Role } from "./roles";

/**
 * Admin · 06 row F, who opens what (decided 9 Dec 2026; Figma VCP Pages - Flows → Domain Page, 13a–13d; DS 6.3.0): a
 * domain's saved Modules and Page access decide which rail rows a person has there, and what a saved link to a page that
 * isn't theirs shows. The DS Sidebar leaves out what is in `hiddenRows` (sidebar.md, "Rows that are off aren't there").
 */

type Settings = DomainState["settings"];

/** Page access rows (Domain settings → Page access) by the rail key whose page they open. */
const PAGE_OF_ROW: Readonly<Record<string, string>> = {
  manage: "manage-avs",
  "task-log": "task-log-trail",
  "planning/planning-list": "planning-list",
  "planning/gantt-chart": "gantt-chart",
  kanban: "kanban-board",
};

/** The rows a module takes with it when it's off (DS sidebar.md): Cycles takes its pages and the Kanban Board. */
const ROWS_OF_MODULE: Readonly<Record<string, readonly string[]>> = {
  cycles: ["planning/planning-list", "planning/gantt-chart", "kanban"],
  dashboard: ["dashboard"],
  "holiday-registry": ["planning/holiday-registry"],
  kanban: ["kanban"],
};

/** Each module's name, as Domain settings' Modules tab says it. */
const MODULE_NAMES: Readonly<Record<string, string>> = { cycles: "Cycles", dashboard: "Dashboard", "holiday-registry": "Holiday Registry", kanban: "Kanban" };

/** Each page's name, as the rail and Page access say it: what Access Denied and "The … is off" name. */
export const PAGE_NAMES: Readonly<Record<string, string>> = {
  dashboard: "Dashboard",
  manage: "Manage AVs",
  "task-log": "Task Log Trail",
  "planning/planning-list": "Planning List",
  "planning/gantt-chart": "Gantt Chart",
  "planning/holiday-registry": "Holiday Registry",
  kanban: "Kanban Board",
};

/** Why a page doesn't open: its module is off for the domain (`PageOff`), or Page access closes it to this role (`AccessDenied`). */
export type Refusal = { kind: "module-off"; module: string; moduleName: string } | { kind: "no-access" };

/**
 * The Page access column a role reads for a page. A Super Admin opens every page; only a module that's off stops her. A
 * Project Manager reads the Users' column, except on Manage, which they have as a Project Manager: the Admins' column
 * closes it to them too (the prototype's reading; Admin · 08 doesn't draw it).
 */
const columnOf = (role: Role, key?: string) =>
  role === "admin" || (role === "project-manager" && key === "manage") ? "admin" : actsAsUser(role) ? "user" : undefined;

/** Why this role can't open a rail key's page in a domain with these settings, or `undefined` when they can. */
export function refusalOf(key: string, role: Role, settings: Settings | undefined): Refusal | undefined {
  if (!settings) return undefined;
  for (const [module, rows] of Object.entries(ROWS_OF_MODULE))
    if (settings.modules[module] === false && rows.includes(key)) return { kind: "module-off", module, moduleName: MODULE_NAMES[module] };
  const column = columnOf(role, key);
  const page = PAGE_OF_ROW[key];
  if (column && page && settings.pageAccess[page]?.[column] === false) return { kind: "no-access" };
  return undefined;
}

/** The rail keys this role can't open here, for the Sidebar's `hiddenRows`. */
export const hiddenRowsFor = (role: Role, settings: Settings | undefined): string[] =>
  [...new Set([...Object.values(ROWS_OF_MODULE).flat(), ...Object.keys(PAGE_OF_ROW)])].filter((key) => refusalOf(key, role, settings));

/**
 * The Admins' pages Page access gives this domain's Users, for the Sidebar's `givenRows` (Figma 13e, decided 9 Dec 2026):
 * each row goes where the Admin rail has it, and a Planning page brings Holiday Registry into Planning. The DS leaves out
 * a row the User rail has already, and one that's also hidden.
 */
export const givenRowsFor = (role: Role, settings: Settings | undefined): string[] =>
  actsAsUser(role) && settings ? Object.keys(PAGE_OF_ROW).filter((key) => settings.pageAccess[PAGE_OF_ROW[key]]?.user === true) : [];

/**
 * Whether a part of a page is on for this role (Export cycle report, Export AVs): Figma 13d, rule 5. Off, its button
 * isn't there, and nothing says why.
 */
export const partIsOn = (part: string, role: Role, settings: Settings | undefined) => {
  const column = columnOf(role);
  return !column || settings?.pageAccess[part]?.[column] !== false;
};
