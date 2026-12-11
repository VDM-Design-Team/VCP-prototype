"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  AccessDenied,
  AppShell,
  NAV_BY_USER_TYPE,
  NotificationPopover,
  PageOff,
  ReportProblemModal,
  Sidebar,
  TopBar,
  inactiveDomainAccess,
  noPageAccess,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { domainsFor, useGuardedPush, useShellState } from "./shell-state";
import { useSettings } from "./settings-store";
import { useMyNotifications } from "./my-notifications";
import { CreateAVButton } from "./create-av-button";
import { useCase } from "./case";
import { railIn } from "./roles";
import { settingsPathOf } from "@/data/domain-settings";
import { PAGE_NAMES, givenRowsFor, hiddenRowsFor, refusalOf } from "./page-access";
import { useNotifications } from "./notification-store";
import { NotificationRow } from "./notification-rows";
import { quoted } from "./toast-copy";

/** The rail reports a row's key — `drafts`, or a sub-row's `planning/gantt-chart` —
    and every key is a route of the same name, except Dashboard (and "report", the Report a problem row, which opens a dialog). */
export const routeFor = (key: string) => (key === "dashboard" ? "/" : `/${key}`);

/* The theme is only known in the browser, so the server renders the switch as light. */
const useMounted = () =>
  React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/**
 * Activity · 02: the bell opens the latest notifications (DS NotificationPopover in TopBar's
 * `notificationPopover`, DS #342). All / Mentions and Unread only filter here; Mark all as read is in
 * its menu; a row opens its AV, and the footer link the inbox, both without leaving the app.
 */
function Bell() {
  const push = useGuardedPush();
  const { markAllRead } = useNotifications();
  const { notifications, unread } = useMyNotifications();
  const [open, setOpen] = React.useState(false);
  const [filter, setFilter] = React.useState<"all" | "mentions">("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const rows = notifications
    .filter((n) => filter === "all" || n.kind === "mention")
    .filter((n) => !unreadOnly || n.unread);
  /* The footer is a real link; a plain click stays in the app, so the prototype keeps its state. */
  const inApp = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest("a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setOpen(false);
    push(a.getAttribute("href")!);
  };
  return (
    <span onClick={inApp} data-case-step="bell">
      <NotificationPopover
        count={unread}
        open={open}
        onOpenChange={setOpen}
        filter={filter}
        onFilterChange={setFilter}
        unreadOnly={unreadOnly}
        onUnreadOnlyChange={setUnreadOnly}
        onMarkAllRead={markAllRead}
        inboxHref="/notifications"
        emptyLabel={unreadOnly ? "No unread notifications" : "No notifications"}
      >
        {rows.map((n) => (
          <NotificationRow key={n.id} n={n} withComment onOpened={() => setOpen(false)} />
        ))}
      </NotificationPopover>
    </span>
  );
}

/**
 * Every screen sits in this: VCP's AppShell with the rail, the app bar and the
 * screen's own title band. `active` is the rail row this screen belongs to —
 * a sub-row's key (`planning/gantt-chart`) for a screen under Planning or Archive.
 * The rail is the one for the role the floating RoleSwitch is set to.
 */
export function Screen({
  active,
  header,
  children,
  rail = true,
  primaryAction,
  page,
}: {
  active: string;
  header?: React.ReactNode;
  /** Left out when `page` takes the content's place. */
  children?: React.ReactNode;
  /** `false`: no left menu, and the top bar's logo instead of Create Added Value (Figma's inbox, decided 9 Nov 2026). */
  rail?: boolean;
  /** The top bar's button, instead of Create Added Value (the super admin's Accounts: Add Account, Figma 921:152559). */
  primaryAction?: React.ReactNode;
  /**
   * A whole page in place of the title band and the content (AppShell's `page`): one that carries its own title (the Kanban
   * Board's `KanbanPage`), or what stands in for a page that can't open. An inactive domain's Access Denied wins.
   */
  page?: React.ReactNode;
}) {
  const push = useGuardedPush();
  const { resolvedTheme, setTheme } = useTheme();
  const { collapsed, setCollapsed, role, domain, setDomain, myDomains } = useShellState();
  /* Admin · 06: an inactive domain leaves the Admins' and Users' switcher (the Super Admin's keeps it, to set it up). */
  const { unavailableDomains, domains, stateOf } = useSettings();
  const switchable = React.useMemo(
    () => domainsFor(role, myDomains).filter((d) => role === "super-admin" || unavailableDomains[d] !== "inactive"),
    [role, myDomains, unavailableDomains],
  );
  const inactive = unavailableDomains[domain] === "inactive";
  /* Admin · 06 (DS 6.1.0, decided 8 Dec 2026, Figma 12a and 12b): a User or an Admin whose domain is deactivated while
     they are in it gets Access Denied on their next page there, and on every page after, until they pick another of
     their domains. Their switcher says "Choose a domain" meanwhile; with no other domain, there is no switcher. */
  const refused = inactive && role !== "super-admin";
  /* Figma 12c: a Super Admin in an inactive domain only looks, so Create Added Value is off. */
  const lookOnly = inactive && role === "super-admin";
  /* Admin · 01: an admin switches between their domains (Figma's admin rail). Development's admin has Planning and the
     Kanban Board, and its User the board (Kanban K11). */
  const userType = railIn(role, domain);
  /* Admin · 06 row F (decided 9 Dec 2026, DS 6.3.0): the domain's saved Modules and Page access. A row this role can't
     open here isn't in the rail (Figma 13a–13c; with Cycles off, Kanban K17), and a saved link to its page says why:
     Access Denied with Go Back for Page access, "The … is off" for a module (13a, 13b). The Kanban Board says its own
     (K17, K18), so it isn't refused here. */
  const settingsOf = (label: string) => {
    const d = domains.find((x) => x.label === label);
    return d ? stateOf(d).settings : undefined;
  };
  const settings = settingsOf(domain);
  const hiddenRows = hiddenRowsFor(role, settings);
  const refusal = active === "kanban" ? undefined : refusalOf(active, role, settings);
  /* Rule 4 (Figma 13b): with the Dashboard off, the logo and switching to the domain open its first row, My Values. */
  const firstRowIn = (label: string) => {
    const hidden = hiddenRowsFor(role, settingsOf(label));
    return routeFor(NAV_BY_USER_TYPE[railIn(role, label)].find((row) => !hidden.includes(row.key))?.key ?? "dashboard");
  };
  const mounted = useMounted();
  const { active: openCase, view } = useCase();
  /* The rail's "Report a problem" row (key "report") opens DS ReportProblemModal, the form the DS docs give that row and
     nothing else. Nothing is sent in the prototype. */
  const [reporting, setReporting] = React.useState(false);
  const { toast } = useToast();

  return (
    <>
      <AppShell
        sidebar={
          rail && (
            <Sidebar
              userType={userType}
              hiddenRows={hiddenRows}
              /* Figma 13e: the Admins' pages Page access gives Users come in where the Admin rail has them. */
              givenRows={givenRowsFor(role, settings)}
              /* Admin · 08 (Figma 10, DS 6.7.0): a Project Manager's rail is a User's plus Manage, Holiday Registry kept. */
              projectManager={role === "project-manager"}
              active={active}
              /* A refused sub-page's group starts open, so the rail shows what it still has (Figma 13c, decided 9 Dec 2026);
                 not in the narrow rail, where the group is a flyout that mustn't pop open over the page. */
              defaultOpen={refusal && active.includes("/") && !collapsed ? [active.split("/")[0]] : undefined}
              onNavigate={(key) => (key === "report" ? setReporting(true) : push(routeFor(key)))}
              /* The domain switcher, above the nav: every role's (decided 2 Dec 2026), each with its own list. */
              showDomainSelector={switchable.length > 0}
              domain={refused ? undefined : domain}
              domains={switchable}
              onDomainChange={(next) => {
                setDomain(next);
                if (active === "dashboard" && refusalOf("dashboard", role, settingsOf(next))) push(firstRowIn(next));
              }}
              collapsed={collapsed}
              onToggleCollapse={() => setCollapsed(!collapsed)}
            />
          )
        }
        topBar={
          /* The logo is a real link home; a plain click stays in the app, so the prototype keeps its state. */
          <div
            onClick={(e) => {
              const a = (e.target as Element).closest("a[href='/']");
              if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              push(firstRowIn(domain));
            }}
          >
            <TopBar
              primaryAction={primaryAction ?? (rail ? <CreateAVButton disabled={lookOnly} /> : undefined)}
              /* Figma 12a and 12b draw the left side empty: no Create Added Value, which would have no domain to go to. */
              showLeftSide={!refused}
              homeHref={rail ? undefined : "/"}
              notificationPopover={<Bell />}
              theme={mounted && resolvedTheme === "dark" ? "dark" : "light"}
              onThemeChange={setTheme}
              user={{ name: "Eve Kestrel" }}
              /* The user menu: Settings opens Admin · 04's page; Logout has nowhere to go in the prototype. */
              onUserMenuSelect={(key) => {
                if (key === "settings") push("/settings");
              }}
            />
          </div>
        }
        header={header}
        /* In place of the title band and the page, centred in it as Figma 12a and 12b draw it (AppShell's `page`, as the DS
           doc says). No Go Back: every page in the domain would refuse it too (FigJam Admin · 06, pin 23). The title takes
           focus, so a screen reader hears why the page they asked for isn't there. */
        page={
          refused ? (
            <AccessDenied data-case-step="access-denied" autoFocus {...inactiveDomainAccess({ domain, otherDomains: switchable.length > 0 })} />
          ) : refusal?.kind === "no-access" ? (
            /* Go Back goes to the page before, or to the domain's first row when this was the tab's first page. */
            <AccessDenied
              data-case-step="page-denied"
              autoFocus
              {...noPageAccess({ page: PAGE_NAMES[active], domain })}
              onBack={() => (window.history.length > 1 ? window.history.back() : push(firstRowIn(domain)))}
            />
          ) : refusal?.kind === "module-off" ? (
            <PageOff
              data-case-step="page-off"
              page={PAGE_NAMES[active]}
              /* A module of another name is said (Cycles for the Planning List); the Dashboard's is its own. */
              module={refusal.moduleName === PAGE_NAMES[active] ? undefined : refusal.moduleName}
              domain={domain}
              onOpenDomainSettings={role === "super-admin" ? () => push(settingsPathOf(domain)) : undefined}
            />
          ) : (
            page
          )
        }
      >
        {children}
        {/* Room under the content for the prototype's floating controls (the role
            switch, and a case's card), so the last field can scroll clear of them. */}
        <div aria-hidden="true" className={openCase && view === "reviewer" ? "h-64 shrink-0" : "h-20 shrink-0"} />
      </AppShell>
      <ReportProblemModal
        open={reporting}
        onClose={() => setReporting(false)}
        onSubmit={(report) => {
          setReporting(false);
          /* The DS form asks for nothing, so a report can come with no problem typed (a question for the DS). */
          const what = report.problem.trim();
          toast({ tone: "success", title: "Problem reported", description: what ? `${quoted(what)} was sent to the team.` : "Your report was sent to the team." });
        }}
      />
    </>
  );
}
