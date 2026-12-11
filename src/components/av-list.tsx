"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AV_LIST_PAGES,
  AVListPage,
  PENDING_REJECTION_REASONS,
  PROJECT_MANAGER_AV_RIGHTS,
  TableEmpty,
  type AVListPageKind,
  type AVTableRow,
  type DataTableSort,
  type FilterBarProps,
  type MyValuesStatsSegment,
  type ProjectManagerRights,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "./screen";
import { useBulkActions } from "./bulk-actions";
import { useAVRowMenu } from "./av-row-menu";
import { useAddedValues } from "./av-store";
import { useSettings, type UnavailableDomains } from "./settings-store";
import { PEOPLE, TODAY } from "@/data/gantt";
import { VIEWER, daysOverdue, isInitiator, stageLabel, updatedLabel, type AddedValue } from "@/data/added-values";
import { flowCard } from "@/data/flows";

const DAY = 86_400_000;
const dayOf = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY);

/** A multipart AV's tag (AV · 10, DS #275): the parent's progress, or a part's place and parent. */
function multipartOf(av: AddedValue, all: readonly AddedValue[]): AVTableRow["multipart"] {
  if (av.parts?.length) {
    const parts = av.parts.map((id) => all.find((x) => x.id === id)).filter(Boolean) as AddedValue[];
    return { kind: "parent", completed: parts.filter((p) => p.status === "Completed").length, total: av.parts.length };
  }
  const parent = av.parent ? all.find((x) => x.id === av.parent) : undefined;
  if (parent?.parts) return { kind: "child", position: parent.parts.indexOf(av.id) + 1, total: parent.parts.length, parentRef: parent.ref };
  return undefined;
}

/**
 * A person's home domain, for the members' tooltips (Admin · 03, Figma 2007:182516: "Jack (Development) —
 * Assignee"). The prototype's rule: the planning team (the Gantt's people) is Development's; anyone else is Product.
 */
const homeDomain = (name: string) => (PEOPLE.some((p) => p.name === name) ? "Development" : "Product");

/** Members, as Figma's Manage table lists them: the initiators first, then the assignees; someone who is both says so. */
function membersOf(av: AddedValue): NonNullable<AVTableRow["members"]> {
  const assignees = av.assignees.map((a) => a.name);
  const people = [...av.initiators, ...assignees.filter((n) => !isInitiator(av, n))];
  return people.map((name) => ({
    name,
    domain: homeDomain(name),
    role: isInitiator(av, name) ? (assignees.includes(name) ? "Initiator, Assignee" : "Initiator") : "Assignee",
  }));
}

/**
 * AV · 12 (DS 4.3.0): an AV on a flow carries the flow's tag, the same on every AV of the flow, as the Flow card is
 * (decided reviewing DS #506, 3 Dec 2026): the step the flow is at, not this AV's own; Paused while the AV at that step
 * is in the Backlog; Stopped where a step was rejected; Completed at the last. None before the flow starts. The AV that
 * follows the flow from outside its route carries it too (decided 7 Dec 2026). Admin · 07 (DS 4.4.0): Waiting while the
 * step it is at is in an inactive domain, over Paused.
 */
function flowTag(av: AddedValue, all: readonly AddedValue[], unavailable: UnavailableDomains): AVTableRow["flow"] {
  const journey = av.journey;
  if (!journey) return undefined;
  const of = journey.visits.length;
  if (journey.completed) return { name: journey.flowName, step: of, of, state: "completed" };
  if (journey.at === undefined) return undefined;
  const { state } = flowCard(av, journey, (id) => all.find((a) => a.id === id));
  const waiting = (state === "in-progress" || state === "paused") && unavailable[journey.visits[journey.at].domain] === "inactive";
  return { name: journey.flowName, step: journey.at + 1, of, state: waiting ? "waiting" : state === "in-progress" ? undefined : state };
}

/** One AV as AVTable draws it. */
function toRow(av: AddedValue, all: readonly AddedValue[] = [], unavailable: UnavailableDomains = {}): AVTableRow {
  const left = av.dueDate ? dayOf(av.dueDate) - dayOf(TODAY) : undefined;
  return {
    id: av.id,
    ref: av.ref,
    title: av.title,
    domain: av.project,
    attachments: av.files.length,
    comments: av.comments.length,
    due: av.dueDate
      ? { date: av.dueDate, proximity: left! < 0 ? "overdue" : left! <= 3 ? "due-soon" : "default" }
      : undefined,
    urgency: av.urgency,
    type: av.type,
    status: av.step ? { custom: stageLabel(av) } : { status: av.status },
    members: membersOf(av),
    lastUpdated: updatedLabel(av),
    multipart: multipartOf(av, all),
    flow: flowTag(av, all, unavailable),
    /* DS 2.0.0's row flags (Figma's Rejected_AV_Indicator and Backlogged_AV_Indicator): the reason in the tooltip. Backlogged is
       grey, not Figma's green (decided 17 Nov 2026). The prototype has no BESA data, so no seal. */
    rejected:
      av.status === "Rejected"
        ? {
            reason:
              (PENDING_REJECTION_REASONS.find((r) => r.value === av.rejection?.reason)?.label ?? "No reason was given") +
              (av.rejection?.detail ? `: ${av.rejection.detail}` : ""),
          }
        : undefined,
    backlogged: av.status === "Backlog" ? { reason: av.remarks ?? "No feedback was given" } : undefined,
  };
}

/**
 * An Added Value's life: from the day it was initiated to the day it was completed or rejected (its history's
 * date, else its due date, else its last update); an open one is still live. It is in a period's filter when
 * that life overlaps the period, not by its due or start date alone (the user, 10 Nov 2026).
 */
function lifeOf(av: AddedValue): { start: string; end?: string } {
  if (av.status !== "Completed" && av.status !== "Rejected") return { start: av.dateInitiated };
  const closed = [...av.history].reverse().find((h) => h.to === av.status);
  const when = typeof closed?.when === "string" ? closed.when.match(/^(\d{2})\/(\d{2})\/(\d{4})$/) : null;
  return { start: av.dateInitiated, end: when ? `${when[3]}-${when[2]}-${when[1]}` : (av.dueDate ?? av.updatedAt.slice(0, 10)) };
}
const liveDuring = (av: AddedValue, start: string, end: string) => {
  const life = lifeOf(av);
  return life.start <= end && (life.end === undefined || life.end >= start);
};

/* Quick picks for the Date field, from the prototype's today (05/11/2026). The prototype's, not Figma's. */
const PERIODS = [
  { label: "This month", value: `${TODAY.slice(0, 7)}-01`, rangeEnd: new Date(Date.UTC(Number(TODAY.slice(0, 4)), Number(TODAY.slice(5, 7)), 0)).toISOString().slice(0, 10) },
  {
    label: "Last month",
    value: new Date(Date.UTC(Number(TODAY.slice(0, 4)), Number(TODAY.slice(5, 7)) - 2, 1)).toISOString().slice(0, 10),
    rangeEnd: new Date(Date.UTC(Number(TODAY.slice(0, 4)), Number(TODAY.slice(5, 7)) - 1, 0)).toISOString().slice(0, 10),
  },
];

/** Figma's Assignee list starts with "Unassigned". */
/** An AV's Tags as its page shows them (AV VCP-14316): the category, then the domain tag. The Tags filter reads both. */
const tagsOf = (av: AddedValue) => [av.category, ...av.tags].filter(Boolean);

const UNASSIGNED = "__unassigned";
/* "All priorities": its own value, since `""` is the field's placeholder. */
const ALL = "__all";

/**
 * My Values' stats (DS MyValuesStats, Figma's My_AVs_Stats), each one a filter on the list (DS AVListPage's
 * MyValuesFilteredByStat). Active is every status between Accepted and Completed (In Progress and the domain's own
 * steps, then Review); Overdue is by due date, of what isn't finished. Rejected and Backlog are in the total only.
 */
const STAT_MATCHES: Record<string, (av: AddedValue) => boolean> = {
  completed: (av) => av.status === "Completed",
  draft: (av) => av.status === "Draft",
  pending: (av) => av.status === "Pending",
  accepted: (av) => av.status === "Accepted" && !av.step,
  active: (av) => av.status === "In Progress" || av.status === "Review" || (!!av.step && av.status !== "Completed"),
  overdue: (av) => daysOverdue(av) > 0 && !["Completed", "Rejected", "Backlog"].includes(av.status),
};
const SEGMENTS: readonly Omit<MyValuesStatsSegment, "count">[] = [
  { id: "draft", label: "Draft", tone: "neutral" },
  { id: "pending", label: "Pending", tone: "yellow" },
  { id: "accepted", label: "Accepted", tone: "blue" },
  { id: "active", label: "Active", tone: "brand" },
  { id: "overdue", label: "Overdue", tone: "critical" },
];

const compare: Record<string, (a: AddedValue, b: AddedValue) => number> = {
  title: (a, b) => a.title.localeCompare(b.title),
  due: (a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
  lastUpdated: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
};

/**
 * A list screen of Added Values — My Values, Assigned, Drafts, Manage, the Archive pages — on DS `AVListPage`'s preset for
 * the page (`page`): the preset sets the title, which filter fields it has, whether it has the checkboxes and the bulk bar,
 * and My Values' totals strip and row ⋯ menu, so
 * the list follows the design system with each release. This screen passes the data and every handler; the preset keeps
 * only what its page has. Each row's reference opens the AV's page.
 */
export function AVListScreen({
  active,
  page: kind,
  include,
  noun,
  emptyAction,
  lookOnly = false,
  projectManager,
  cycle = true,
}: {
  active: string;
  /** Which list page this is: DS `AV_LIST_PAGES`. */
  page: AVListPageKind;
  /** Which AVs this list shows. */
  include: (av: AddedValue) => boolean;
  /** What the list holds, plural and lower case, for DS `TableEmpty`'s words: "No drafts yet.", "No drafts match “zzz”.". */
  noun: string;
  /** Under the empty state when there's nothing yet (not when filters hide everything). */
  emptyAction?: React.ReactNode;
  /**
   * The list to look at only: no checkbox column and no bulk bar, for a User given an Admins' page (Figma 13f-1,
   * decided 9 Dec 2026). Changing other people's Added Values stays with Admins and Project Managers.
   */
  lookOnly?: boolean;
  /**
   * Manage, for a Project Manager (Admin · 08, Figma 10 and 11; DS 6.7.0): the subtitle names the projects (as they read), and
   * the DS keeps only the bulk choices the saved rights allow. `include` gives the rows: only those projects' AVs.
   */
  projectManager?: { projects: readonly string[]; rights: ProjectManagerRights };
  /** Whether the bulk bar offers Cycle: Manage's doesn't where its domain doesn't use cycles. */
  cycle?: boolean;
}) {
  const preset = AV_LIST_PAGES[kind];
  const router = useRouter();
  const { avs } = useAddedValues();
  const [search, setSearch] = React.useState("");
  const [statuses, setStatuses] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<DataTableSort>({ key: "lastUpdated", direction: "desc" });
  const [selected, setSelected] = React.useState<string[]>([]);
  const [priority, setPriority] = React.useState("");
  const [tags, setTags] = React.useState<string[]>([]);
  const [period, setPeriod] = React.useState<{ start?: string; end?: string }>({});
  const [assignee, setAssignee] = React.useState("");
  const [initiator, setInitiator] = React.useState("");
  const [page, setPage] = React.useState(1);
  /* My Values: the stat picked in the totals strip, a filter like the others. */
  const [stat, setStat] = React.useState<string | null>(null);
  /* Real data starts at 50 a page (Figma, decided 10 Nov 2026); the prototype starts at 10 so its few AVs still show the pages. */
  const [pageSize, setPageSize] = React.useState(10);

  /* AV · 09: when the selection empties the bulk bar goes, and the button in it that had focus. Focus goes to the
     table's select-all checkbox, or to the search box when the list is left empty and has none to offer. */
  const listRef = React.useRef<HTMLDivElement>(null);
  const afterBulk = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    const list = listRef.current;
    afterBulk.current =
      list?.querySelector<HTMLElement>('input[aria-label="Select all rows"]:not(:disabled)') ?? list?.querySelector<HTMLElement>('input[type="search"]') ?? null;
  });

  const { unavailableDomains } = useSettings();
  const mine = avs.filter(include);
  const statusOptions = [...new Set(mine.map(stageLabel))];
  const q = search.trim().toLowerCase();
  const all = mine
    .filter((av) => !q || av.title.toLowerCase().includes(q) || av.ref.toLowerCase().includes(q))
    .filter((av) => !statuses.length || statuses.includes(stageLabel(av)))
    .filter((av) => !priority || priority === ALL || av.urgency === priority)
    .filter((av) => !tags.length || tags.some((t) => tagsOf(av).includes(t)))
    /* Date (decided 10 Nov 2026): the Added Values that were live during the period picked. */
    .filter((av) => !period.start || liveDuring(av, period.start, period.end ?? period.start))
    .filter((av) => !assignee || (assignee === UNASSIGNED ? !av.assignees.length : av.assignees.some((a) => a.name === assignee)))
    .filter((av) => !initiator || isInitiator(av, initiator))
    .filter((av) => !stat || STAT_MATCHES[stat](av))
    .sort((a, b) => compare[sort.key](a, b) * (sort.direction === "asc" ? 1 : -1));
  const pageCount = Math.max(Math.ceil(all.length / pageSize), 1);
  const shownPage = Math.min(page, pageCount);
  const rows = all.slice((shownPage - 1) * pageSize, shownPage * pageSize).map((av) => toRow(av, avs, unavailableDomains));
  const filtered = !!stat || !!q || statuses.length > 0 || (!!priority && priority !== ALL) || tags.length > 0 || !!period.start || !!assignee || !!initiator;
  /* Every filter change starts again from page 1. */
  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const people = (pick: (av: AddedValue) => string[]) =>
    [...new Set(mine.flatMap(pick))].sort().map((name) => ({ value: name, label: name }));

  const filters: FilterBarProps = {
    search,
    onSearchChange: filter(setSearch),
    /* Every row on Drafts is a draft, so it has no Status filter, as the Archive tabs have none (Ali, 9 Dec 2026). */
    ...(kind !== "drafts" && { status: { options: statusOptions, value: statuses, onChange: filter(setStatuses) } }),
        priority: {
          options: [{ value: ALL, label: "All priorities" }, ...["Urgent", "High", "Normal", "Low"].map((u) => ({ value: u, label: u }))],
          value: priority,
          onChange: filter(setPriority),
          placeholder: "Search priority",
        },
        tags: { options: [...new Set(mine.flatMap(tagsOf))].sort(), value: tags, onChange: filter(setTags), placeholder: "Select tags" },
        period: { value: period, onChange: filter(setPeriod), placeholder: "Select period", presets: PERIODS },
        users: [
          {
            label: "Assignee",
            placeholder: "Select User",
            options: [{ value: UNASSIGNED, label: "Unassigned" }, ...people((av) => av.assignees.map((a) => a.name))],
            value: assignee,
            onChange: filter(setAssignee),
          },
          { label: "Initiator", placeholder: "Select User", options: people((av) => av.initiators), value: initiator, onChange: filter(setInitiator) },
        ],
    onReset: () => {
        setSearch("");
        setStatuses([]);
        setPriority("");
        setTags([]);
        setPeriod({});
        setAssignee("");
        setInitiator("");
        setStat(null);
        setPage(1);
    },
    resetLabel: "Reset Filters",
  };
  const menu = useAVRowMenu(listRef);
  const { bar, dialogs } = useBulkActions({
    selected: avs.filter((av) => selected.includes(av.id)),
    onClear: () => setSelected([]),
    returnFocusRef: afterBulk,
    /* A draft leaves Draft only by Submit, on its own page (decided 9 Nov 2026), so Drafts' bar has no Status (Ali, 9 Dec 2026). */
    statusMoves: kind !== "drafts",
    cycle,
    /* Admin · 08 (DS 6.10.0, decided 10 Dec 2026, Figma Note · 11): a Project Manager without Choose or change an AV's Handoff Flow
       isn't told how to change one, as accepting an AV alone asks them nothing about its flow either. */
    canChangeFlow: !projectManager || projectManager.rights[PROJECT_MANAGER_AV_RIGHTS.page.flow],
  });
  return (
    <Screen
      active={active}
      /* DS AVListPage is the whole page, title first, and brings its own 32 at the sides: it goes where the shell takes
         the title band, as the Accounts page does. Its filters are in the table's card. */
      header={
        /* Where a guided case's step points: see src/scenarios/types.ts. */
        <div ref={listRef} data-case-step="av-list">
          <AVListPage
            page={kind}
            /* Only My Values keeps these: the preset leaves out what its page doesn't have. */
            stats={{
              user: { name: VIEWER.name },
              total: mine.length,
              completed: mine.filter(STAT_MATCHES.completed).length,
              segments: SEGMENTS.map((seg) => ({ ...seg, count: mine.filter(STAT_MATCHES[String(seg.id)]).length })),
              selected: stat,
              onSelectedChange: (next: string | number | null) => {
                setStat(next === null ? null : String(next));
                setPage(1);
              },
            }}
            rowMenu={menu.rowMenu}
            projectManager={projectManager}
            filters={filters}
            table={{
              rows,
              sort,
              onSortChange: setSort,
              onOpen: (row) => router.push(`/added-values/${row.id}`),
              onOpenParent: (row) => {
                const parent = avs.find((x) => x.id === avs.find((a) => a.id === row.id)?.parent);
                if (parent) router.push(`/added-values/${parent.id}`);
              },
              caption: preset.title,
              ...(lookOnly ? { selectable: false } : { selected, onSelectedChange: setSelected }),
              page: shownPage,
              pageCount,
              onPageChange: setPage,
              itemCount: all.length,
              pageSize,
              pageSizeOptions: [10, 25, 50, 100],
              onPageSizeChange: (size: number) => {
                setPageSize(size);
                setPage(1);
              },
              /* DS TableEmpty in the page's own noun (Ali, 9 Dec 2026). Not the pattern's default, which knows only the
                 search: a field filter alone would read "No added values yet." Its Reset goes away with the filters, so
                 focus is handed to the search box, which stays. */
              empty: (
                <TableEmpty
                  headingLevel={2}
                  noun={noun}
                  filtered={filtered}
                  search={search}
                  onReset={() => {
                    filters.onReset?.();
                    window.requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>('input[type="search"]')?.focus());
                  }}
                  action={emptyAction}
                />
              ),
            }}
            bulk={lookOnly ? undefined : bar}
          />
        </div>
      }
    >
      {/* The dialogs each bulk choice opens; mounted while the list is, so the failure summary outlives the cleared selection. */}
      {preset.bulk && !lookOnly && dialogs}
      {preset.rowMenu && menu.dialogs}
    </Screen>
  );
}
