"use client";

import * as React from "react";
import { ACCOUNTS, CATEGORY_LIST, DOMAIN_LIST, MANUALS, PANEL, PROJECT_LIST, TEAMS, chainOf, type Account, type PanelItem, type Team } from "@/data/settings";
import { PROJECT_MANAGER_DEFAULT_RIGHTS, type HandoffFlowLibraryFlow, type HandoffFlowsPage, type ManualRow, type ProjectManagerRights } from "@vdm-design-team/vcp-design-system";
import { CHAINS, CHAINS_AS_SHIPPED, setChain } from "@/data/added-values";
import { FLOWS } from "@/data/flows";
import { defaultStateFor, type DomainState } from "@/data/domain-settings";

/* Admin · 04: what Settings, Accounts and Domains edit, and Admin · 05's flows. In the root layout, so a change survives moving
   around the app (the dashboard's team filter reads the teams); a case starting puts the samples back. */
type PanelList = "roles" | "statuses" | "assigneeTypes";

/**
 * Admin · 07 (DS 4.4.0): the domains that can't take new AVs, and why: `{ "Quality Assurance": "flows-off", Marketing:
 * "inactive" }`. Worked out from each domain's page (Admin · 06): inactive, or Handoff Flows switched off in its Modules.
 * The DS exports the map's type with no name of its own: it is HandoffFlowsPage's prop.
 */
export type UnavailableDomains = NonNullable<React.ComponentProps<typeof HandoffFlowsPage>["unavailableDomains"]>;

/** What a case starts the settings with, over the samples. */
export interface SettingsSetup {
  flows?: readonly HandoffFlowLibraryFlow[];
  /** Every domain, for a case that needs one the samples don't have (Admin · 07's Marketing). */
  domains?: PanelItem[];
  /** Domains a case starts inactive, or with Handoff Flows off: set on their pages (Admin · 06) as if saved there. */
  unavailableDomains?: UnavailableDomains;
  /** Modules a case starts switched off, by domain, as if saved on its page: `{ Development: ["cycles"] }` (Kanban K17). */
  modulesOff?: Readonly<Record<string, readonly string[]>>;
  /** Pages a case starts closed to a role, by domain, as if saved on Page access: `{ Development: { "kanban-board": ["user"] } }`. */
  pagesClosed?: Readonly<Record<string, Readonly<Record<string, readonly ("admin" | "user")[]>>>>;
  /** Pages a case starts open to a role, by domain, as if saved on Page access: `{ Development: { "manage-avs": ["user"] } }` (Figma 13e). */
  pagesOpened?: Readonly<Record<string, Readonly<Record<string, readonly ("admin" | "user")[]>>>>;
  /** The projects Eve manages when viewed as a Project Manager, by id, instead of VCP and OfferPump (Admin · 08). */
  myProjects?: readonly string[];
  /** Rights a case starts switched, over the defaults, as if saved on the Permissions page (Admin · 08). */
  rights?: Partial<ProjectManagerRights>;
}

/** What Eve manages as a Project Manager: Figma 10's John, VCP and OfferPump. */
export const MY_PROJECTS = ["vcp", "offerpump"];

interface SettingsStore {
  accounts: Account[];
  saveAccount: (account: Account) => void;
  removeAccount: (id: string) => void;
  panel: typeof PANEL;
  setPanelList: (domain: string, list: PanelList, items: PanelItem[]) => void;
  teams: Team[];
  setTeams: (teams: Team[]) => void;
  domains: PanelItem[];
  setDomains: (items: PanelItem[]) => void;
  projects: PanelItem[];
  setProjects: (items: PanelItem[]) => void;
  /** AV VCP-14316: the Super Admin's Categories, the first group of every AV's Tags. */
  categories: PanelItem[];
  setCategories: (items: PanelItem[]) => void;
  manuals: ManualRow[];
  addManual: (manual: ManualRow) => void;
  /** Admin · 05: every domain's flows (V2 Flows). The Flows page shows an admin their domain's, the super admin all. */
  flows: readonly HandoffFlowLibraryFlow[];
  setFlows: (flows: readonly HandoffFlowLibraryFlow[]) => void;
  /** Admin · 07: domains where Handoff Flows is off or that are inactive, from their pages (Admin · 06). */
  unavailableDomains: UnavailableDomains;
  /** Admin · 06: each domain's status and saved settings, by its id (`stateOf` fills in a domain's defaults). */
  stateOf: (domain: PanelItem) => DomainState;
  setDomainState: (domain: PanelItem, change: Partial<DomainState>) => void;
  /** Admin · 06: the Domains card's search, kept while the Super Admin is on a domain's page (Figma A2). */
  domainQuery: string;
  setDomainQuery: (query: string) => void;
  /** Admin · 08: what every Project Manager can do, as the Super Admin's Permissions page saved it. */
  rights: ProjectManagerRights;
  setRights: (rights: ProjectManagerRights) => void;
  /** Admin · 08: the projects Eve manages when viewed as a Project Manager, by id (`managedProjects` drops deleted ones). */
  myProjects: readonly string[];
  reset: (setup?: SettingsSetup) => void;
  /** The guided walk's Back (case.tsx): what the store holds now, and putting it back. */
  snapshot: () => unknown;
  restore: (snapshot: unknown) => void;
}

const Ctx = React.createContext<SettingsStore | null>(null);

export function SettingsStoreProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = React.useState(ACCOUNTS);
  const [panel, setPanel] = React.useState(PANEL);
  const [teams, setTeams] = React.useState(TEAMS);
  const [domains, setDomains] = React.useState(DOMAIN_LIST);
  const [projects, setProjects] = React.useState(PROJECT_LIST);
  const [categories, setCategories] = React.useState(CATEGORY_LIST);
  const [manuals, setManuals] = React.useState(MANUALS);
  const [flows, setFlows] = React.useState(FLOWS);
  /* Only domains whose page changed them, or a case set; the rest are their defaults. */
  const [domainStates, setDomainStates] = React.useState<Record<string, DomainState>>({});
  const [domainQuery, setDomainQuery] = React.useState("");
  const [rights, setRights] = React.useState<ProjectManagerRights>(PROJECT_MANAGER_DEFAULT_RIGHTS);
  const [myProjects, setMyProjects] = React.useState<readonly string[]>(MY_PROJECTS);
  const stateOf = React.useCallback((d: PanelItem) => domainStates[d.id] ?? defaultStateFor(d.label), [domainStates]);
  const unavailableDomains = React.useMemo<UnavailableDomains>(() => {
    const out: Record<string, UnavailableDomains[string]> = {};
    for (const d of domains) {
      const st = stateOf(d);
      if (st.status === "inactive") out[d.label] = "inactive";
      else if (st.settings.modules.flows === false) out[d.label] = "flows-off";
    }
    return out;
  }, [domains, stateOf]);
  const store = React.useMemo<SettingsStore>(
    () => ({
      accounts,
      saveAccount: (account) =>
        setAccounts((all) => (all.some((a) => a.id === account.id) ? all.map((a) => (a.id === account.id ? account : a)) : [account, ...all])),
      removeAccount: (id) => setAccounts((all) => all.filter((a) => a.id !== id)),
      panel,
      setPanelList: (domain, list, items) => {
        /* A domain's own steps show on its Added Values at once (decided 10 Nov 2026). */
        if (list === "statuses") setChain(domain, chainOf(items));
        setPanel((all) => ({ ...all, [domain]: { ...(all[domain] ?? { roles: [], statuses: [], assigneeTypes: [] }), [list]: items } }));
      },
      teams,
      setTeams,
      domains,
      setDomains,
      projects,
      setProjects,
      categories,
      setCategories,
      manuals,
      addManual: (manual) => setManuals((all) => [manual, ...all]),
      flows,
      setFlows,
      unavailableDomains,
      stateOf,
      setDomainState: (d, change) => setDomainStates((all) => ({ ...all, [d.id]: { ...(all[d.id] ?? defaultStateFor(d.label)), ...change } })),
      domainQuery,
      setDomainQuery,
      rights,
      setRights,
      myProjects,
      /* CHAINS is module state (every screen reads it when it draws), so it travels with the snapshot. */
      snapshot: () => ({ accounts, panel, teams, domains, projects, categories, manuals, flows, domainStates, domainQuery, rights, myProjects, chains: { ...CHAINS } }),
      restore: (s) => {
        const snap = s as { accounts: typeof accounts; panel: typeof panel; teams: typeof teams; domains: typeof domains; projects: typeof projects; categories: typeof categories; manuals: typeof manuals; flows: typeof flows; domainStates: Record<string, DomainState>; domainQuery: string; rights: ProjectManagerRights; myProjects: readonly string[]; chains: typeof CHAINS };
        setAccounts(snap.accounts);
        setChain("development", snap.chains.development);
        setChain("design", snap.chains.design);
        setPanel(snap.panel);
        setTeams(snap.teams);
        setDomains(snap.domains);
        setProjects(snap.projects);
        setCategories(snap.categories);
        setManuals(snap.manuals);
        setFlows(snap.flows);
        setDomainStates(snap.domainStates);
        setDomainQuery(snap.domainQuery);
        setRights(snap.rights);
        setMyProjects(snap.myProjects);
      },
      reset: (setup = {}) => {
        setAccounts(ACCOUNTS);
        setChain("development", CHAINS_AS_SHIPPED.development);
        setChain("design", CHAINS_AS_SHIPPED.design);
        setPanel(PANEL);
        setTeams(TEAMS);
        setDomains(setup.domains ?? DOMAIN_LIST);
        setProjects(PROJECT_LIST);
        setCategories(CATEGORY_LIST);
        setManuals(MANUALS);
        setFlows(setup.flows ?? FLOWS);
        setDomainStates(statesFrom(setup.domains ?? DOMAIN_LIST, setup));
        setDomainQuery("");
        setRights({ ...PROJECT_MANAGER_DEFAULT_RIGHTS, ...setup.rights } as ProjectManagerRights);
        setMyProjects(setup.myProjects ?? MY_PROJECTS);
      },
    }),
    [accounts, panel, teams, domains, projects, categories, manuals, flows, unavailableDomains, stateOf, domainStates, domainQuery, rights, myProjects],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** A case's unavailable domains, as their pages would have saved them: inactive, or Handoff Flows off in Modules. */
function statesFrom(domains: readonly PanelItem[], setup: SettingsSetup = {}): Record<string, DomainState> {
  const { unavailableDomains: unavailable = {}, modulesOff = {}, pagesClosed = {}, pagesOpened = {} } = setup;
  const out: Record<string, DomainState> = {};
  for (const d of domains) {
    const why = unavailable[d.label];
    const off = modulesOff[d.label] ?? [];
    const closed = Object.entries(pagesClosed[d.label] ?? {});
    const opened = Object.entries(pagesOpened[d.label] ?? {});
    if (!why && !off.length && !closed.length && !opened.length) continue;
    const st = defaultStateFor(d.label);
    const modules: Record<string, boolean> = { ...st.settings.modules, ...(why === "flows-off" ? { flows: false } : {}) };
    for (const m of off) modules[m] = false;
    const pageAccess = { ...st.settings.pageAccess };
    for (const [page, roles] of closed) pageAccess[page] = { ...pageAccess[page], ...Object.fromEntries(roles.map((r) => [r, false])) };
    for (const [page, roles] of opened) pageAccess[page] = { ...pageAccess[page], ...Object.fromEntries(roles.map((r) => [r, true])) };
    out[d.id] = { ...st, ...(why === "inactive" ? { status: "inactive" as const } : {}), settings: { ...st.settings, modules, pageAccess } };
  }
  return out;
}

export function useSettings() {
  const store = React.useContext(Ctx);
  if (!store) throw new Error("useSettings needs SettingsStoreProvider");
  return store;
}
