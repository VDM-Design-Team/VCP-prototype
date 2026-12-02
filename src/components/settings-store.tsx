"use client";

import * as React from "react";
import { ACCOUNTS, ANNOUNCEMENTS, DOMAIN_LIST, MANUALS, PANEL, PROJECT_LIST, TEAMS, chainOf, type Account, type Announcement, type PanelItem, type Team } from "@/data/settings";
import type { FlowLibraryFlow, ManualRow } from "@vdm-design-team/vcp-design-system";
import { CHAINS, CHAINS_AS_SHIPPED, setChain } from "@/data/added-values";
import { FLOWS } from "@/data/flows";

/* Admin · 04: what Settings, Accounts and Domains edit, and Admin · 05's flows. In the root layout, so a change survives moving
   around the app (the dashboard's team filter reads the teams); a case starting puts the samples back. */
type PanelList = "roles" | "statuses" | "assigneeTypes";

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
  /** Admin · 04's announcements, newest first: the admin's Announcements tab and everyone's System Changelog. */
  announcements: Announcement[];
  setAnnouncements: (announcements: Announcement[]) => void;
  /** Admin · 05: every domain's flows (V2 Flows). The Flows page shows an admin their domain's, the super admin all. */
  flows: readonly FlowLibraryFlow[];
  setFlows: (flows: readonly FlowLibraryFlow[]) => void;
  reset: () => void;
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
  const [announcements, setAnnouncements] = React.useState(ANNOUNCEMENTS);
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
      announcements,
      setAnnouncements,
      flows,
      setFlows,
      /* CHAINS is module state (every screen reads it when it draws), so it travels with the snapshot. */
      snapshot: () => ({ accounts, panel, teams, domains, projects, manuals, announcements, flows, chains: { ...CHAINS } }),
      restore: (s) => {
        const snap = s as { accounts: typeof accounts; panel: typeof panel; teams: typeof teams; domains: typeof domains; projects: typeof projects; manuals: typeof manuals; announcements: typeof announcements; flows: typeof flows; chains: typeof CHAINS };
        setAccounts(snap.accounts);
        setChain("development", snap.chains.development);
        setChain("design", snap.chains.design);
        setPanel(snap.panel);
        setTeams(snap.teams);
        setDomains(snap.domains);
        setProjects(snap.projects);
        setManuals(snap.manuals);
        setAnnouncements(snap.announcements);
        setFlows(snap.flows);
      },
      reset: () => {
        setAccounts(ACCOUNTS);
        setChain("development", CHAINS_AS_SHIPPED.development);
        setChain("design", CHAINS_AS_SHIPPED.design);
        setPanel(PANEL);
        setTeams(TEAMS);
        setDomains(DOMAIN_LIST);
        setProjects(PROJECT_LIST);
        setManuals(MANUALS);
        setAnnouncements(ANNOUNCEMENTS);
        setFlows(FLOWS);
      },
    }),
    [accounts, panel, teams, domains, projects, manuals, announcements, flows],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const store = React.useContext(Ctx);
  if (!store) throw new Error("useSettings needs SettingsStoreProvider");
  return store;
}
