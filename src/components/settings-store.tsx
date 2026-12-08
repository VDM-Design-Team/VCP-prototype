"use client";

import * as React from "react";
import { ACCOUNTS, DOMAIN_LIST, MANUALS, PANEL, PROJECT_LIST, TEAMS, chainOf, type Account, type PanelItem, type Team } from "@/data/settings";
import type { HandoffFlowLibraryFlow, HandoffFlowsPage, ManualRow } from "@vdm-design-team/vcp-design-system";
import { CHAINS, CHAINS_AS_SHIPPED, setChain } from "@/data/added-values";
import { FLOWS } from "@/data/flows";

/* Admin · 04: what Settings, Accounts and Domains edit, and Admin · 05's flows. In the root layout, so a change survives moving
   around the app (the dashboard's team filter reads the teams); a case starting puts the samples back. */
type PanelList = "roles" | "statuses" | "assigneeTypes";

/**
 * Admin · 07 (DS 4.4.0): the domains that can't take new AVs, and why: `{ "Quality Assurance": "flows-off", Marketing:
 * "inactive" }`. The prototype has no Domain settings page yet (Admin · 06 is drawn, not built), so only a case sets
 * them (decided 7 Dec 2026). The DS exports the map's type with no name of its own: it is HandoffFlowsPage's prop.
 */
export type UnavailableDomains = NonNullable<React.ComponentProps<typeof HandoffFlowsPage>["unavailableDomains"]>;

/** What a case starts the settings with, over the samples. */
export interface SettingsSetup {
  flows?: readonly HandoffFlowLibraryFlow[];
  /** Every domain, for a case that needs one the samples don't have (Admin · 07's Marketing). */
  domains?: PanelItem[];
  unavailableDomains?: UnavailableDomains;
}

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
  manuals: ManualRow[];
  addManual: (manual: ManualRow) => void;
  /** Admin · 05: every domain's flows (V2 Flows). The Flows page shows an admin their domain's, the super admin all. */
  flows: readonly HandoffFlowLibraryFlow[];
  setFlows: (flows: readonly HandoffFlowLibraryFlow[]) => void;
  /** Admin · 07: domains where Flows is off or that are inactive. A case sets them; nothing in the app does yet. */
  unavailableDomains: UnavailableDomains;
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
  const [manuals, setManuals] = React.useState(MANUALS);
  const [flows, setFlows] = React.useState(FLOWS);
  const [unavailableDomains, setUnavailableDomains] = React.useState<UnavailableDomains>({});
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
      manuals,
      addManual: (manual) => setManuals((all) => [manual, ...all]),
      flows,
      setFlows,
      unavailableDomains,
      /* CHAINS is module state (every screen reads it when it draws), so it travels with the snapshot. */
      snapshot: () => ({ accounts, panel, teams, domains, projects, manuals, flows, unavailableDomains, chains: { ...CHAINS } }),
      restore: (s) => {
        const snap = s as { accounts: typeof accounts; panel: typeof panel; teams: typeof teams; domains: typeof domains; projects: typeof projects; manuals: typeof manuals; flows: typeof flows; unavailableDomains: UnavailableDomains; chains: typeof CHAINS };
        setAccounts(snap.accounts);
        setChain("development", snap.chains.development);
        setChain("design", snap.chains.design);
        setPanel(snap.panel);
        setTeams(snap.teams);
        setDomains(snap.domains);
        setProjects(snap.projects);
        setManuals(snap.manuals);
        setFlows(snap.flows);
        setUnavailableDomains(snap.unavailableDomains);
      },
      reset: (setup = {}) => {
        setAccounts(ACCOUNTS);
        setChain("development", CHAINS_AS_SHIPPED.development);
        setChain("design", CHAINS_AS_SHIPPED.design);
        setPanel(PANEL);
        setTeams(TEAMS);
        setDomains(setup.domains ?? DOMAIN_LIST);
        setProjects(PROJECT_LIST);
        setManuals(MANUALS);
        setFlows(setup.flows ?? FLOWS);
        setUnavailableDomains(setup.unavailableDomains ?? {});
      },
    }),
    [accounts, panel, teams, domains, projects, manuals, flows, unavailableDomains],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const store = React.useContext(Ctx);
  if (!store) throw new Error("useSettings needs SettingsStoreProvider");
  return store;
}
