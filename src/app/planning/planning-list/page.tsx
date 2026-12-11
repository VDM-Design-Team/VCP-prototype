"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  type BannerProps,
  type DataTableSort,
  formatCycleRange,
  formatDate,
  type MoveAVToCycleDraft,
  MoveAVToCycleModal,
  type MoveAVToCycleResult,
  type PlanningFiltersValue,
  PlanningPage,
  type PlanningRow,
  type PlanningSection,
  unavailableAssignee,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useShellState } from "@/components/shell-state";
import { actsAsUser } from "@/components/roles";
import { useAddedValues } from "@/components/av-store";
import { useHolidays } from "@/components/holiday-store";
import { useSettings } from "@/components/settings-store";
import { pointsIn } from "@/data/dashboard";
import { publicDays } from "@/data/holidays";
import { CYCLE_OPTIONS, stageLabel, type AddedValue } from "@/data/added-values";
import { CYCLES, PEOPLE, TODAY } from "@/data/gantt";
import {
  capacityOf,
  availability,
  cycleOf,
  cycleStart,
  estimateDue,
  estimateStart,
  freeFrom,
  inBacklog,
  inCycle,
  pointsOf,
  shownCycles,
} from "@/data/planning";
import { quoted, unavailableLine } from "@/components/toast-copy";

/* Planning → Planning List (Planning · 02). Figma "VCP Pages - Flows", Planning
   Page (147:9972): Development's cycles, each with its capacity, and the
   Backlog under them. Dragging a Backlog row onto a cycle plans it: Accepted,
   with its dates — its own, or the cycle's estimated ones — or, when it lacks
   an assignee or points, Add Required Details first (Assignee Availability,
   142:4943). Dates and points edit in place, and each recalculates the other. */

const NO_FILTERS: PlanningFiltersValue = { search: "", status: "", priority: "" };
/* A data attribute isn't in the table's props type, so it rides in as a spread; the table passes it to its root. */
const PLANNING_STEP = { "data-case-step": "planning" };

/* For a User given the page, every cell is read only, so the hints don't say "This column is editable" (Figma 13f-2). */
const LOOK_ONLY_HINTS = {
  start: "Start Date affects Due Date.",
  points: "Points affect Due Date.",
  due: "Due Date = Approx. Start Date + Approx. Working Days + Buffer",
};
type Field = "start" | "due";
const key = (id: string, field: Field) => `${id}:${field}`;
/** The assignee pill's date, dd/mm/yyyy as every date. */
const shortDate = (iso: string) => formatDate(iso);

export default function PlanningListScreen() {
  const router = useRouter();
  const lookOnly = actsAsUser(useShellState().role);
  const { avs, get, moveTo, update } = useAddedValues();
  const { toast } = useToast();
  /* Leave and holidays come from the Holiday Registry (Planning · 03). */
  const { holidays } = useHolidays();
  /* Admin · 04 (decided 10 Nov 2026): a person's Capacity Points are the most they can take in one cycle;
     the Planning List warns when someone's work in an open cycle goes past it. */
  const { accounts } = useSettings();
  const daysOff = React.useMemo(() => publicDays(holidays), [holidays]);
  const [filters, setFilters] = React.useState(NO_FILTERS);
  const [sort, setSort] = React.useState<DataTableSort | undefined>();
  /* Dates this session just worked out: they play the table's animation once. */
  const [animated, setAnimated] = React.useState<ReadonlySet<string>>(new Set());
  const [details, setDetails] = React.useState<{ id: string; cycle: string } | null>(null);

  const animate = (id: string, ...fields: Field[]) =>
    setAnimated((s) => new Set([...s, ...fields.map((f) => key(id, f))]));

  const toRow = (av: AddedValue): PlanningRow => {
    const first = av.assignees[0];
    const points = pointsOf(av);
    return {
      id: av.id,
      ref: av.ref,
      title: av.title,
      urgency: av.urgency,
      type: av.type,
      /* The table has one Initiator column: the first of them. */
      initiator: { name: av.initiators[0] },
      ...(first && {
        assignee: {
          name: first.name,
          availability: availability(first.name, { start: av.startDate, end: av.dueDate }, avs, holidays, av.id),
        },
      }),
      ...(av.startDate && {
        start: { value: av.startDate, estimated: av.startEstimated, animated: animated.has(key(av.id, "start")) },
      }),
      ...(points > 0 && { points }),
      ...(av.dueDate && {
        due: { value: av.dueDate, estimated: av.dueEstimated, animated: animated.has(key(av.id, "due")) },
      }),
      status: av.step ? { custom: stageLabel(av) } : { status: av.status },
    };
  };

  const q = filters.search.trim().toLowerCase();
  const shown = (av: AddedValue) =>
    (!q || av.title.toLowerCase().includes(q) || av.ref.toLowerCase().includes(q)) &&
    (!filters.status || stageLabel(av) === filters.status) &&
    (!filters.priority || av.urgency === filters.priority);
  const order = (list: AddedValue[]) =>
    sort
      ? [...list].sort((a, b) => a.title.localeCompare(b.title) * (sort.direction === "asc" ? 1 : -1))
      : [...list].sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""));

  const overCap = shownCycles(avs)
    .filter((c) => c.end >= TODAY)
    .flatMap((c) =>
      accounts
        .filter((a) => a.capacityPoints != null && a.access.development?.access)
        .map((a) => ({ name: a.name, cycle: c.short ?? c.label, points: pointsIn(avs, c.id, a.name), cap: a.capacityPoints! }))
        .filter((o) => o.points > o.cap),
    );

  const overPeople = new Set(overCap.map((o) => o.name)).size;

  const sections: PlanningSection[] = [
    ...shownCycles(avs).map((c) => {
      const mine = avs.filter((av) => inCycle(av) && av.cycle === c.id);
      return {
        id: c.id,
        kind: "cycle" as const,
        title: c.label,
        dates: `(${formatCycleRange(c.start, c.end)})`,
        totalCapacity: capacityOf(c.id),
        remainingCapacity: capacityOf(c.id) - mine.reduce((sum, av) => sum + pointsOf(av), 0),
        /* A cycle that has ended takes no more work; its own late AVs can still move on (DS #335). */
        acceptsRows: c.end >= TODAY,
        rows: order(mine.filter(shown)).map(toRow),
      };
    }),
    {
      id: "backlog",
      kind: "backlog" as const,
      title: "Backlog",
      rows: (sort ? order(avs.filter(inBacklog).filter(shown)) : avs.filter(inBacklog).filter(shown).sort((a, b) => a.ref.localeCompare(b.ref))).map(toRow),
    },
  ];

  const statusOptions = [...new Set(avs.filter((av) => inCycle(av) || inBacklog(av)).map(stageLabel))];
  const cycleLabel = (id: string) => CYCLES.find((c) => c.id === id)?.label ?? id;

  /* Planned or moved, one toast that names where it went (toast checklist v3). An AV whose Start Date puts it in
     another cycle than the one it was dropped on also says why, with the date and that cycle (CDL, 30 Nov 2026 on #50). */
  const moved = (av: AddedValue, to: string, landed?: { start: string; dropped: string }) =>
    toast({
      tone: "success",
      title: to === "backlog" ? "Moved to Backlog" : "Moved to Cycle",
      description:
        `${quoted(av.ref)} was moved to ${to === "backlog" ? "Backlog" : cycleLabel(to)}.` +
        (landed && landed.dropped !== to
          ? ` Its Start Date, ${formatDate(landed.start)}, is in ${cycleLabel(to)}, not ${cycleLabel(landed.dropped)}.`
          : ""),
    });

  /* A row dragged onto a section, or sent there from its "Move … to…" button (DS #335): one handler. */
  const onMoveRow = (row: PlanningRow, from: PlanningSection, to: PlanningSection) => {
    const av = get(row.id);
    if (!av) return;
    const points = pointsOf(av);
    /* Back to the Backlog (decided 9 Nov 2026): no longer planned. It keeps its assignee and points. */
    if (to.kind === "backlog") {
      moveTo(av.id, "Backlog", { cycle: undefined });
      moved(av, "backlog");
      return;
    }
    /* Missing who or how much: Add Required Details asks (142:4943). */
    if (!av.assignees.length || points <= 0) {
      setDetails({ id: av.id, cycle: to.id });
      return;
    }
    /* From one cycle to another (decided): it keeps its status, with that cycle's estimated dates. */
    if (from.kind === "cycle") {
      const start = cycleStart(to.id, daysOff);
      update(av.id, { cycle: to.id, startDate: start, dueDate: estimateDue(start, points, daysOff), startEstimated: true, dueEstimated: true });
      animate(av.id, "start", "due");
      moved(av, to.id);
      return;
    }
    /* From the Backlog (Figma 1155:77276), with its own dates: it joins their cycle, shown on the page or
       not (1155:77333, 1155:77350). Dates in a cycle that has ended count as none (Figma doesn't say). */
    const own = av.startDate && av.dueDate ? cycleOf(av.startDate) : undefined;
    if (own && own.end >= TODAY) {
      moveTo(av.id, "Accepted", { cycle: own.id });
      moved(av, own.id, { start: av.startDate!, dropped: to.id });
      return;
    }
    /* No dates: the cycle's estimated ones, highlighted (1155:77293). */
    const start = cycleStart(to.id, daysOff);
    moveTo(av.id, "Accepted", {
      cycle: to.id,
      startDate: start,
      dueDate: estimateDue(start, points, daysOff),
      startEstimated: true,
      dueEstimated: true,
    });
    animate(av.id, "start", "due");
    moved(av, to.id);
  };

  /* The dialog opens from a drag, so it has no trigger to hand focus back to:
     focus goes to the AV's title wherever it is now (never to the page). */
  const focusRow = (ref: string) =>
    window.setTimeout(() => {
      const row = [...document.querySelectorAll<HTMLTableRowElement>('[data-case-step="planning"] tbody tr')].find((r) =>
        r.cells[0]?.textContent?.startsWith(ref),
      );
      row?.querySelector<HTMLElement>("td:nth-child(2) button")?.focus();
    }, 50);
  const closeDetails = () => {
    if (detailsAV) focusRow(detailsAV.ref);
    setDetails(null);
  };

  const detailsAV = details ? get(details.id) : undefined;
  /* The dialog's latest draft, kept as it asks for its people, so the unavailable-assignee toast can name them. */
  const lastDraft = React.useRef<MoveAVToCycleDraft | null>(null);
  const people = (draft: MoveAVToCycleDraft) => {
    lastDraft.current = draft;
    return PEOPLE.map((p) => {
      const dates = { start: draft.start?.value, end: draft.due?.value };
      const free = freeFrom(p.name, dates, holidays);
      return {
        value: p.name,
        label: p.name,
        availability: availability(p.name, dates, avs, holidays, details?.id),
        ...(free && { until: shortDate(free) }),
      };
    });
  };
  const estimate = (draft: MoveAVToCycleDraft) => {
    const start = draft.start && !draft.start.estimated ? draft.start.value : cycleStart(draft.cycle ?? details!.cycle, daysOff);
    const points = draft.points ?? draft.assignees.reduce((sum, a) => sum + (a.points ?? 0), 0);
    const anyone = draft.assignees.some((a) => a.person);
    return anyone && points > 0 ? { start, due: estimateDue(start, points, daysOff) } : { start };
  };
  const confirmDetails = (r: MoveAVToCycleResult) => {
    if (!detailsAV || !details) return;
    const cycle = r.cycle ?? (r.start ? cycleOf(r.start.value)?.id : undefined) ?? details.cycle;
    const change = {
      assignees: r.assignees.map((a) => ({ name: a.person, points: a.points })),
      capacityPoints: r.points,
      cycle,
      startDate: r.start?.value,
      dueDate: r.due?.value,
      startEstimated: !!r.start?.estimated,
      dueEstimated: !!r.due?.estimated,
    };
    /* From the Backlog it is Accepted; a planned AV moving cycles keeps its status. */
    if (detailsAV.status === "Backlog") moveTo(detailsAV.id, "Accepted", change);
    else update(detailsAV.id, change);
    animate(detailsAV.id, ...(["start", "due"] as Field[]).filter((f) => r[f]?.estimated));
    closeDetails();
    moved(detailsAV, cycle, r.start ? { start: r.start.value, dropped: details.cycle } : undefined);
  };

  /* An edit can move the row to another cycle's table, which drops the focus
     with it: put it back on the same control in the row's new place. */
  const refocus = (label: string) =>
    /* After the picker has handed focus back to its pen — which may be the old, removed one. */
    window.setTimeout(() => {
      const el = document.activeElement;
      if (el && el !== document.body && el.isConnected) return;
      const named = (b: HTMLElement) => (b.getAttribute("aria-label") || b.title || b.textContent || "").trim() === label;
      [...document.querySelectorAll<HTMLElement>('[data-case-step="planning"] tbody button')].find(named)?.focus();
    }, 200);

  /* In place: each date and the points recalculate the other date (the column hints). */
  const onStartChange = (row: PlanningRow, iso: string) => {
    const av = get(row.id)!;
    update(av.id, {
      startDate: iso,
      startEstimated: false,
      dueDate: estimateDue(iso, pointsOf(av), daysOff),
      dueEstimated: true,
      ...(av.status !== "Backlog" && { cycle: cycleOf(iso)?.id }),
    });
    animate(av.id, "due");
    refocus(`Change start date for ${av.ref}`);
  };
  const onDueChange = (row: PlanningRow, iso: string) => {
    const av = get(row.id)!;
    const start = estimateStart(iso, pointsOf(av), daysOff);
    update(av.id, {
      dueDate: iso,
      dueEstimated: false,
      startDate: start,
      startEstimated: true,
      ...(av.status !== "Backlog" && { cycle: cycleOf(start)?.id }),
    });
    animate(av.id, "start");
    refocus(`Change due date for ${av.ref}`);
  };
  const onPointsChange = (row: PlanningRow, points: number) => {
    const av = get(row.id)!;
    update(av.id, {
      capacityPoints: points,
      ...(av.assignees.length === 1 && { assignees: [{ ...av.assignees[0], points }] }),
      ...(av.startDate && { dueDate: estimateDue(av.startDate, points, daysOff), dueEstimated: true }),
    });
    if (av.startDate) animate(av.id, "due");
  };

  /* A guided case's step points at it (Planning · 02): see src/scenarios/types.ts. */
  const overCapBanner: (BannerProps & { "data-case-step": string }) | undefined =
    overCap.length > 0
      ? {
          "data-case-step": "over-cap",
          tone: "warning",
          title: overPeople === 1 ? "Someone is over their cap" : `${overPeople} people are over their cap`,
          children: `${overCap.map((o) => `${o.name}: ${o.points} of ${o.cap} points in ${o.cycle}`).join(" · ")}. A person's cap is their Capacity Points in Settings; move work to another cycle or person.`,
        }
      : undefined;

  return (
    <Screen
      active="planning/planning-list"
      /* DS 2.1's PlanningPage is the whole page, title first, with its own 32 at the sides: it goes where the shell
         takes the title band, not in the body (inset 32 already), as the Domain Budget page does. */
      header={
        <PlanningPage
          filters={{ value: filters, onChange: setFilters, statusOptions, onReset: () => setFilters(NO_FILTERS) }}
          /* The over-cap warning, in the page's notice spot between the filters and the sections (DS 2.1, #431). */
          banner={overCapBanner}
          table={{
            sections,
            sort,
            onSortChange: setSort,
            onOpen: (row) => router.push(`/added-values/${row.id}`),
            /* A User here was given the page on Page access: she looks only, with no edits in place and no moves
               (Figma 13f-2, decided 9 Dec 2026). Changing other people's Added Values stays with Admins. */
            ...(lookOnly
              ? /* Nothing moves: without this a Backlog row would still drag (DS: a drop with no handler does nothing). */
                { hints: LOOK_ONLY_HINTS, canMove: () => false }
              : {
                  onMoveRow,
                  moves: "anywhere" as const,
                  canMove: (row: PlanningRow) => get(row.id)?.status !== "Completed",
                  onStartChange,
                  onDueChange,
                  onPointsChange,
                }),
            onAnimationDismiss: (row, field) => setAnimated((s) => new Set([...s].filter((k) => k !== key(row.id, field)))),
            empty: "No Added Values here.",
            /* Where a guided case's step points (Planning · 02): see src/scenarios/types.ts. */
            ...PLANNING_STEP,
          }}
        />
      }
    >
      {detailsAV && details && (
        <MoveAVToCycleModal
          key={detailsAV.id}
          open
          onClose={closeDetails}
          onConfirm={confirmDetails}
          onInvalid={(reason) => {
            if (reason !== "unavailable-assignee") return;
            /* One toast per away person, named (toast checklist v3), as the AV form does. */
            const draft = lastDraft.current;
            const away = draft
              ? draft.assignees.map((a) => a.person).filter((name): name is string => !!name && people(draft).find((p) => p.value === name)?.availability === "unavailable")
              : [];
            if (!away.length) toast(unavailableAssignee());
            for (const name of away) toast(unavailableAssignee({ description: unavailableLine(name) }));
          }}
          people={people}
          cycles={CYCLE_OPTIONS}
          initial={{
            start: { value: cycleStart(details.cycle, daysOff), estimated: true },
            cycle: details.cycle,
            ...(pointsOf(detailsAV) > 0 && { points: pointsOf(detailsAV) }),
          }}
          estimate={estimate}
        />
      )}
    </Screen>
  );
}
