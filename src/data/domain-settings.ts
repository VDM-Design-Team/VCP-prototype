import type { AnnouncementDomain, DomainModule, DomainPageAccessGroup, DomainSettings } from "@vdm-design-team/vcp-design-system";
import type { AddedValue } from "./added-values";

/**
 * Admin · 06 Domain settings (V2 Domains AV VCP-14294; Figma VCP Pages - Flows → Domain Page, section 2188:2118, final 3 Dec
 * 2026; DS 4.2.0's DomainSettingsPage). What each domain's page shows and what it starts with. Product's is Figma's, word for
 * word; the set is the app's: Test Script Queue only on Quality Assurance. There is no Kanban module: Development's Kanban
 * Board is a Cycles page (Figma 04b, approved 9 Dec 2026).
 */

export type DomainStatus = "active" | "inactive";

/** One domain as the Super Admin keeps it: active or not, its address, and its saved settings. */
export interface DomainState {
  status: DomainStatus;
  /** Made from the name it was added with, and kept when it is renamed. */
  address: string;
  settings: DomainSettings;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A domain's address. A placeholder until engineering confirms how domains are provisioned (FigJam Admin · 06's sticky). */
export const ADDRESS_HOST = "valuechainplus.com";
export const addressOf = (name: string) => `${slug(name)}.${ADDRESS_HOST}`;
/** What a domain's page goes by in its URL: `product`. */
export const domainSlug = slug;
/** A domain's own page (Admin · 06): `/domains/settings?domain=product`. */
export const DOMAIN_SETTINGS_PATH = "/domains/settings";
export const settingsPathOf = (name: string) => `${DOMAIN_SETTINGS_PATH}?domain=${slug(name)}`;

/** "Product’s", "Besa Digital Funnels’": as Figma writes it. */
const own = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

/**
 * The modules a domain's page lists, each in that domain's own words (Figma B1 draws Product's seven, 04b Development's).
 * Development's Kanban Board comes and goes with Cycles (K15–K17), so its Cycles line names the board; there is no Kanban
 * module.
 */
export function modulesFor(name: string): DomainModule[] {
  return [
    {
      id: "cycles",
      title: "Cycles",
      description:
        name === "Development"
          ? "Cycles, the Planning List, the Kanban Board, the Gantt Chart and Cycle Settings."
          : "Cycles, the Planning List, the Gantt Chart and Cycle Settings.",
    },
    { id: "dashboard", title: "Dashboard", description: "Capacity, cycle metrics and burndown charts." },
    { id: "holiday-registry", title: "Holiday Registry", description: "A holiday calendar that capacity planning counts." },
    { id: "multipart", title: "Multipart", description: "Split an accepted AV into parts, one per value set." },
    { id: "flows", title: "Handoff Flows", description: "Send AVs through other domains in turn, on routes this domain’s Admins set." },
    /* Quality Assurance doesn't send its own completed AVs to itself: it keeps the queue the others send to. */
    ...(name === "Quality Assurance"
      ? [{ id: "test-script-queue", title: "Test Script Queue", description: "The completed AVs other domains send to QA, waiting for a test script." }]
      : [{ id: "send-to-qa", title: "Send completed AVs to QA", description: `Adds ${own(name)} completed AVs to the Test Script Queue in Quality Assurance.` }]),
    { id: "announcements", title: "Announcements", description: `${own(name)} Admins post announcements to ${name}.` },
  ];
}

/** The pages on the Page access tab (Figma C1); each area's pages lock while its module is off. */
export function pageAccessGroupsFor(name: string): DomainPageAccessGroup[] {
  return [
    {
      id: "added-values",
      title: "Added Values",
      pages: [
        { id: "manage-avs", title: "Manage AVs" },
        { id: "task-log-trail", title: "Task Log Trail" },
        { id: "export-avs", title: "Export AVs" },
      ],
    },
    { id: "admin", title: "Admin", pages: [{ id: "admin-panel", title: "Admin Panel", adminsOnly: true }] },
    {
      id: "cycles",
      title: "Cycles",
      module: "cycles",
      pages: [
        { id: "planning-list", title: "Planning List" },
        /* Kanban K15 (decided 3 Dec 2026; DS 6.2.0's DomainSettingsPage stories): Development's board sits in Cycles, right
           after Planning List, as in V2, and locks with it while Cycles is off (K16). No other domain has the row. */
        ...(name === "Development" ? [{ id: "kanban-board", title: "Kanban Board" }] : []),
        { id: "gantt-chart", title: "Gantt Chart" },
        { id: "cycle-settings", title: "Cycle Settings" },
      ],
    },
    { id: "dashboard", title: "Dashboard", module: "dashboard", pages: [{ id: "export-cycle-report", title: "Export cycle report" }] },
    ...(name === "Quality Assurance"
      ? [{ id: "test-script-queue", title: "Test Script Queue", module: "test-script-queue", pages: [{ id: "test-script-queue-page", title: "Test Script Queue" }] }]
      : []),
    /* The Handoff Flows page is Admins only, locked like Admin Panel (decided 3 Dec 2026). */
    { id: "flows", title: "Handoff Flows", module: "flows", pages: [{ id: "flows-page", title: "Handoff Flows page", adminsOnly: true }] },
  ];
}

/** What a domain starts with. Product's is Figma's (Cycles off, as C1 draws it); the others have their areas on. */
export function defaultSettingsFor(name: string): DomainSettings {
  const product = name === "Product";
  return {
    modules: {
      cycles: !product,
      dashboard: true,
      "holiday-registry": !product,
      multipart: !product,
      flows: true,
      ...(name === "Quality Assurance" ? { "test-script-queue": true } : { "send-to-qa": name === "Development" }),
      announcements: true,
    },
    pageAccess: {
      "manage-avs": { admin: true, user: false },
      "task-log-trail": { admin: true, user: true },
      "export-avs": { admin: true, user: true },
      "admin-panel": { admin: true, user: false },
      "planning-list": { admin: true, user: false },
      "gantt-chart": { admin: true, user: false },
      "cycle-settings": { admin: true, user: false },
      "export-cycle-report": { admin: true, user: true },
      /* K15: the board's Admin and User switches are both On until a choice is saved (the table shows a page with no value as Off). */
      ...(name === "Development" ? { "kanban-board": { admin: true, user: true } } : {}),
      ...(name === "Quality Assurance" ? { "test-script-queue-page": { admin: true, user: false } } : {}),
      "flows-page": { admin: true, user: false },
    },
    cycleLength: 14,
    announcements: { toOtherDomains: false, allDomains: false, domains: [] },
  };
}

export const defaultStateFor = (name: string): DomainState => ({ status: "active", address: addressOf(name), settings: defaultSettingsFor(name) });

/** The other domains a domain's Admins could post announcements to, each with its status. */
export const otherDomainsOf = (name: string, all: readonly { id: string; label: string; status: DomainStatus }[]): AnnouncementDomain[] =>
  all.filter((d) => d.label !== name).map((d) => ({ id: d.id, name: d.label, ...(d.status === "inactive" ? { status: "inactive" as const } : {}) }));

/**
 * The AVs on a flow waiting at a domain's step: each unfinished flow that is at a step in that domain, counted once by the
 * AV at that step. They wait there while it is inactive (decided 3 Dec 2026).
 */
export function waitingAt(name: string, avs: readonly AddedValue[]): number {
  const at = new Set<string>();
  for (const av of avs) {
    const j = av.journey;
    if (!j || j.completed || j.stopped || j.at === undefined) continue;
    const visit = j.visits[j.at];
    /* The copies of one flow share its visits, so the step's AV (or the route, before there is one) counts it once. */
    if (visit?.domain === name) at.add(visit.av ?? `${j.flowId}:${j.at}:${j.visits.map((v) => v.av ?? "").join(",")}`);
  }
  return at.size;
}
