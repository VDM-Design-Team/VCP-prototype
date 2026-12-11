"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DashboardHeader,
  DashboardPage,
  formatDateRange,
  MIN_ACTION_TOAST_DURATION,
  type Quarter,
  SuperAdminFilters,
  SuperAdminMetrics,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useAddedValues } from "@/components/av-store";
import { useNotifications } from "@/components/notification-store";
import { useShellState } from "@/components/shell-state";
import { actsAsUser } from "@/components/roles";
import { missedFor, stateKey } from "@/data/missed";
import { DOMAINS } from "@/data/added-values";
import { useBudgets } from "@/components/budget-store";
import { CURRENT, YEARS, consumedFor, periodOf, quarterKey } from "@/data/budgets";
import { useHolidays } from "@/components/holiday-store";
import { useSettings } from "@/components/settings-store";
import { partIsOn } from "@/components/page-access";
import { CYCLES } from "@/data/gantt";
import { CURRENT_CYCLE } from "@/data/planning";
import {
  ALL_PEOPLE,
  WHOSE,
  burndown,
  cycleById,
  cyclePerformance,
  cycleSummary,
  sprintMetrics,
  teamCapacity,
  userCapacity,
  valueCards,
  type Whose,
} from "@/data/dashboard";
import { quoted } from "@/components/toast-copy";
import { THIS_MONTH, superAdminMetrics } from "@/data/superadmin";

/** A cycle option: "C37 (21/07/2026 - 03/08/2026)", dates as everywhere (Figma writes "Jul 20, 2026"). */
const cycleOption = (c: (typeof CYCLES)[number]) => ({ value: c.id, label: `${c.short} (${formatDateRange(c.start, c.end)})` });
const CYCLE_YEARS = [...new Set(CYCLES.map((c) => c.start.slice(0, 4)))].sort().reverse();

/* The dashboard, on DS DashboardPage. A user's is Figma's ICYMI_Dashboard (1552:13939): their Value Cards, then "In Case You Missed it"
   (Activity · 03). An admin's is Admin · 02, below. Sample data. */
export default function DashboardScreen() {
  const router = useRouter();
  const { avs } = useAddedValues();
  const { dismissed, dismiss, undoDismiss } = useNotifications();
  const { role, domain, setDomain, dashboardView, setDashboardView } = useShellState();
  const { holidays } = useHolidays();
  const domainValue: string = DOMAINS.find((d) => d.name === domain)?.value ?? "development";
  const { toast } = useToast();
  /* Admin · 01: the budget of the domain picked in the rail's switcher (Figma 696:55584), with the super admin's note. */
  const { budgets } = useBudgets();
  const [budgetQ, setBudgetQ] = React.useState<{ year: number; quarter: Quarter }>(CURRENT);
  const budgetKey = quarterKey(budgetQ.year, budgetQ.quarter);
  const keyOf = (id: string) => {
    const av = avs.find((a) => a.id === id);
    return av ? stateKey(av) : "";
  };
  /* Decided 9 Nov 2026: a dismissed card stays away until its AV's status or due date changes. */
  /* An admin's strip is their domain's (decided 10 Nov 2026: the switcher picks the lists). */
  const missed = missedFor(role === "admin" ? avs.filter((av) => av.domain === domainValue) : avs, !actsAsUser(role)).filter(
    (item) => !dismissed.some((d) => d.id === item.id && d.key === keyOf(item.id)),
  );
  /* Undo brings the card back; the toast's button goes with the toast, so focus goes to the card. */
  const restore = (id: string, title: string) => {
    undoDismiss(id);
    window.setTimeout(() => {
      [...([...document.querySelectorAll("section")].find((r) => r.textContent?.startsWith("In Case You Missed it"))?.querySelectorAll<HTMLElement>("button") ?? [])]
        .find((b) => !b.getAttribute("aria-label") && b.textContent?.includes(title))
        ?.focus();
    }, 100);
  };
  /* Admin · 02: the Development admin's dashboard (Figma 947:304368), Cycle or Quarter. */
  const [cycleId, setCycleId] = React.useState(CURRENT_CYCLE.id);
  const [team, setTeam] = React.useState("all");
  /* Teams are the admin's, from Settings (Admin · 04); All Teams is the whole planning team. */
  const { teams, accounts, domains, stateOf } = useSettings();
  /* Admin · 06, Figma 13d (rule 5): Export cycle report off for this role on Page access, so the button isn't there. */
  const here = domains.find((d) => d.label === domain);
  const canExport = partIsOn("export-cycle-report", role, here ? stateOf(here).settings : undefined);
  /* Each person's cap, from Settings (Admin · 04). */
  const caps = Object.fromEntries(accounts.map((a) => [a.name, a.capacityPoints]));
  const teamOptions = [{ value: "all", label: "All Teams" }, ...teams.map((t) => ({ value: t.id, label: t.name }))];
  const peopleFor = (id: string) => (id === "all" ? ALL_PEOPLE : (teams.find((t) => t.id === id)?.people ?? ALL_PEOPLE));
  const teamName = (id: string) => teamOptions.find((t) => t.value === id)?.label ?? "All Teams";
  /* Figma draws "Assigned" chosen. */
  const [whose, setWhose] = React.useState<Whose>("Assigned");
  const [perf, setPerf] = React.useState<{ team: string; year: number; quarter: Quarter }>({ team: "all", ...CURRENT });
  const cycleYear = cycleById(cycleId).start.slice(0, 4);
  /* The super admin's month (Figma's month picker); it opens on this one. */
  const [month, setMonth] = React.useState(THIS_MONTH);

  /* Activity · 03's strip, on every role's Cycle view. */
  const missedSection = {
    items: missed,
    onOpen: (item: { id: string }) => router.push(`/added-values/${item.id}`),
    onDismiss: (item: { id: string; title: string }) => {
      dismiss(item.id, keyOf(item.id));
      toast({
        tone: "info",
        title: "Card dismissed",
        description: `${quoted(item.title)} comes back if its status or due date changes.`,
        actionLabel: "Undo",
        duration: MIN_ACTION_TOAST_DURATION,
        onAction: () => restore(item.id, item.title),
      });
    },
  };

  /* Whose dashboard it is: the DS pattern's `audience` preset decides its views, cards and filters (DS 6.1.0).
     Only Development plans in cycles (Planning · 02): an admin of another domain gets the Quarter view alone, its budget,
     its Value Cards and the strip ("admin-without-cycles"). A user sees only their own figures (CDL, 1 Dec 2026 on #52;
     Figma 1552:13939): Value Cards and the strip, no team figures, no switch, no filters ("user"). */
  const admin = role === "admin";
  const dev = domainValue === "development";
  const audience = !admin ? "user" : dev ? "admin" : "admin-without-cycles";
  const people = admin ? peopleFor(team) : ALL_PEOPLE;
  const valueCardsSection = {
    items: valueCards(avs, domainValue, whose, teams),
    filter: { label: "Whose Added Values", value: whose, options: admin ? [...WHOSE] : WHOSE.filter((w) => w !== "Team"), onChange: (v: string) => setWhose(v as Whose) },
  };
  const summary = cycleSummary(avs, cycleId, people, holidays);
  const capacity = teamCapacity(avs, cycleId, people);
  const burn = burndown(avs, cycleId, people, holidays);

  const cycle = !admin
    ? { valueCards: valueCardsSection, missed: missedSection }
    : dev
      ? {
          summary: {
            committed: summary.committed,
            completed: summary.completed,
            carriedOver: summary.carriedOver,
            completion: summary.completion,
            /* A running cycle is measured against the even burn to date (decided 10 Nov 2026). */
            completionLabel: summary.running ? "Of plan to date" : "Completion",
          },
          valueCards: valueCardsSection,
          missed: missedSection,
          teamCapacity: {
            segments: capacity.segments,
            remaining: capacity.remaining,
            hint: "The team's points this cycle by where they stand, and what's left of its Total Capacity, the Planning List's for the cycle.",
          },
          userCapacity: {
            members: userCapacity(avs, cycleId, people, holidays, caps),
            hint: "Each person's points this cycle, their leave from the Holiday Registry, and what's left.",
          },
          sprintMetrics: { data: sprintMetrics(avs, cycleId, people), description: `Current: ${cycleById(cycleId).short}` },
          burndown: {
            data: burn.data,
            stats: burn.stats,
            /* No Available line: a burndown is what's left, not what's free. */
            series: ["completed", "committed", "overdue"] as const,
            hint: "What's left of the cycle's points each working day, against an even burn to zero.",
          },
        }
      : undefined;

  const quarter = admin
    ? {
        /* Admin · 01: the budget of the domain picked in the rail's switcher (Figma 696:55584), with the super admin's note. */
        budget: {
          allocated: budgets[budgetKey]?.[domainValue]?.allocated ?? 0,
          consumed: consumedFor(domainValue, budgetKey, avs),
          note: budgets[budgetKey]?.[domainValue]?.notes,
          quarter: budgetQ.quarter,
          year: budgetQ.year,
          years: YEARS,
          period: periodOf(budgetQ.year, budgetQ.quarter),
          onQuarterChange: (quarter: Quarter) => setBudgetQ((b) => ({ ...b, quarter })),
          onYearChange: (year: number) => setBudgetQ((b) => ({ ...b, year })),
          onGoToCurrent: () => setBudgetQ(CURRENT),
        },
        valueCards: valueCardsSection,
        /* The strip, for a domain with no Cycle view; the "admin" preset leaves it out here. */
        missed: missedSection,
        ...(dev && {
          performance: {
            data: cyclePerformance(avs, perf.year, perf.quarter, peopleFor(perf.team)),
            filters: [
              { key: "team", label: "Show", value: perf.team, options: teamOptions.map((t) => (t.value === "all" ? { ...t, label: "All" } : t)), onChange: (v: string) => setPerf((p) => ({ ...p, team: v })) },
              { key: "quarter", label: "Quarter", value: `Q${perf.quarter}`, options: ["Q1", "Q2", "Q3", "Q4"], onChange: (v: string) => setPerf((p) => ({ ...p, quarter: Number(v.slice(1)) as Quarter })) },
              { key: "year", label: "Year", value: String(perf.year), options: CYCLE_YEARS, onChange: (v: string) => setPerf((p) => ({ ...p, year: Number(v) })) },
            ],
          },
        }),
      }
    : undefined;

  const filters = {
    filters: [
      {
        key: "cycle",
        label: "Cycle",
        value: cycleId,
        options: CYCLES.filter((c) => c.start.startsWith(cycleYear)).map(cycleOption),
        onChange: setCycleId,
        searchable: true,
        searchPlaceholder: "Search...",
      },
      {
        key: "year",
        label: "Year",
        value: cycleYear,
        options: CYCLE_YEARS,
        /* A year's first cycle, or the running one in this year. */
        onChange: (y: string) => setCycleId(CURRENT_CYCLE.start.startsWith(y) ? CURRENT_CYCLE.id : CYCLES.find((c) => c.start.startsWith(y))!.id),
      },
      ...(admin ? [{ key: "team", label: "Team", value: team, options: teamOptions, onChange: setTeam }] : []),
    ],
    resetLabel: "Reset Filters",
    onReset: () => {
      setCycleId(CURRENT_CYCLE.id);
      setTeam("all");
    },
    ...(admin && {
      exportLabel: canExport ? "Export Cycle Report" : undefined,
      exportOptions: [
        { key: "pdf", label: "PDF (.pdf)" },
        { key: "csv", label: "CSV (.csv)" },
      ],
      /* No file in the prototype: the toast says what the file would hold (decided 10 Nov 2026). */
      onExport: (key?: string) => {
        const c = cycleById(cycleId).short;
        const who = teamName(team);
        toast({
          tone: "success",
          title: "Cycle Report exported",
          description:
            key === "csv"
              ? `CSV: one row per Added Value in ${c} (${who}), with its status, points, assignees and dates.`
              : `PDF: the ${c} dashboard as shown, for ${who}.`,
        });
      },
    }),
  };

  /* The super admin's dashboard is Figma's SuperAdmin Dashboard: DS DashboardHeader with its domain and month filters
     in the title band (the header's SuperAdmin story), then SuperAdminMetrics without its own. The domain is the rail's
     switcher's, so the two never disagree; the options read "Development Domain", as the DS names them. */
  if (role === "super-admin") {
    const label = (name: string) => `${name} Domain`;
    const filters = {
      domains: DOMAINS.map((d) => label(d.name)),
      domain: label(domain),
      onDomainChange: (picked: string) => setDomain(DOMAINS.find((d) => label(d.name) === picked)?.name ?? domain),
      month,
      onMonthChange: setMonth,
    };
    return (
      <Screen active="dashboard" header={<DashboardHeader filters={<SuperAdminFilters size="compact" {...filters} />} />}>
        <SuperAdminMetrics data-case-step="dashboard" metrics={superAdminMetrics(month)} filters={false} {...filters} />
      </Screen>
    );
  }

  return (
    <Screen
      active="dashboard"
      /* DS DashboardPage is the whole page, title band first, and brings its own 32 at the sides: it goes where the
         shell takes the title band, as the Accounts page does. Scenario steps point at its cards by name (`group:`). */
      header={
        <DashboardPage
          data-case-step="dashboard"
          audience={audience}
          cycle={cycle}
          quarter={quarter}
          filters={admin ? filters : undefined}
          view={dashboardView}
          onViewChange={setDashboardView}
        />
      }
    >
      {null}
    </Screen>
  );
}
