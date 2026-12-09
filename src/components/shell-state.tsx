"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { DOMAINS } from "@/data/added-values";
import { roleForPath, type Role } from "./roles";

/* What the shell remembers between screens. The root layout stays mounted
   while you click from screen to screen, so state kept here survives. */
interface ShellState {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  /** Who the prototype is being viewed as. Switched by the floating RoleSwitch. */
  role: Role;
  setRole: (role: Role) => void;
  /**
   * The domain picked in the rail's switcher. Admin · 01: an admin's picks their lists (decided 10 Nov 2026: an
   * admin has several). Every role has the switcher since 2 Dec 2026; see `domainsFor`.
   */
  domain: string;
  setDomain: (domain: string) => void;
  /**
   * The domains Eve is in as a User or an Admin: Development, Product and Content, unless a case starts her with others
   * (Admin · 06: Product as her only domain, Figma 12b). The Super Admin's switcher lists every domain whatever this is.
   */
  myDomains: readonly string[];
  setMyDomains: (domains: readonly string[]) => void;
  /** Admin · 02: the Development admin's dashboard view, Cycle or Quarter (Figma's switch); kept between screens. */
  dashboardView: DashboardView;
  setDashboardView: (view: DashboardView) => void;
  /**
   * A page with unsaved edits (Admin · 01) claims navigation: given where to, it returns true when it will ask
   * first (and go later, or not). Every in-app link goes through `useGuardedPush`.
   */
  leaveGuard: React.MutableRefObject<((go: () => void) => boolean) | null>;
  /** Claim navigation (a page with unsaved edits), or let it go (`null`). */
  setLeaveGuard: (guard: ((go: () => void) => boolean) | null) => void;
}

export type DashboardView = "cycle" | "quarter";

const ShellStateContext = React.createContext<ShellState | null>(null);

export function ShellStateProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  /* A page opened directly starts in a role whose rail has it. */
  const [role, setRoleState] = React.useState<Role>(() => roleForPath(pathname));
  const [domain, setDomain] = React.useState(ADMIN_DOMAINS[0]);
  const [myDomains, setMyDomains] = React.useState<readonly string[]>(ADMIN_DOMAINS);
  /* A new role keeps the domain if its switcher lists it, and otherwise starts on its first: the super admin's
     Governance isn't one of Eve's as a user. */
  const setRole = React.useCallback(
    (next: Role) => {
      setRoleState(next);
      setDomain((current) => (domainsFor(next, myDomains).includes(current) ? current : domainsFor(next, myDomains)[0]));
    },
    [myDomains],
  );
  const [dashboardView, setDashboardView] = React.useState<DashboardView>("cycle");
  const leaveGuard = React.useRef<((go: () => void) => boolean) | null>(null);
  const setLeaveGuard = React.useCallback((guard: ((go: () => void) => boolean) | null) => {
    leaveGuard.current = guard;
  }, []);
  return (
    <ShellStateContext.Provider
      value={{ collapsed, setCollapsed, role, setRole, domain, setDomain, myDomains, setMyDomains, dashboardView, setDashboardView, leaveGuard, setLeaveGuard }}
    >
      {children}
    </ShellStateContext.Provider>
  );
}

/** The domains Eve is in, and looks after as the prototype's admin (Figma's admin rail has a switcher; the domain names are DOMAINS'). */
export const ADMIN_DOMAINS = ["Development", "Product", "Content"];

/**
 * The rail's domain switcher, for each role (decided 2 Dec 2026: not only an admin's). A user and an admin switch
 * between Eve's domains (`mine`: her three, unless a case says otherwise), the super admin between every domain. The
 * switcher keeps its own list, not the Domains page's (Admin · 04).
 */
export const domainsFor = (role: Role, mine: readonly string[] = ADMIN_DOMAINS): readonly string[] =>
  role === "super-admin" ? DOMAINS.map((d) => d.name) : mine;

/** Navigate in the app, unless the page asks first (unsaved edits): then it decides. */
export function useGuardedPush() {
  const router = useRouter();
  const { leaveGuard } = useShellState();
  return React.useCallback(
    (href: string) => {
      const go = () => router.push(href);
      if (!leaveGuard.current?.(go)) go();
    },
    [router, leaveGuard],
  );
}

export function useShellState() {
  const state = React.useContext(ShellStateContext);
  if (!state) throw new Error("useShellState needs <ShellStateProvider> above it (it's in the root layout).");
  return state;
}
