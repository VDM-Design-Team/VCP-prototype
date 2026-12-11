import type {
  AVChainStep,
  AVStatus,
  AVType,
  AVUrgency,
  CommentData,
  DeliverableFile,
  DeliverableLinkItem,
  StatusHistoryEntry,
} from "@vdm-design-team/vcp-design-system";
import { CYCLES, TODAY } from "./gantt";
import { PLANNING_AVS } from "./planning-avs";

/* Sample Added Values for the AV pages and the lists that lead to them.
   No real people or work. "Today" is the Gantt chart's: 5 November 2026. */

/** Who the prototype is signed in as — the name in the top bar. */
export const VIEWER = { id: "u-eve", name: "Eve Kestrel" };

/**
 * References kept free for Added Values created in the prototype. The site is
 * static, so each needs its page built ahead (see generateStaticParams on
 * /added-values/[id]): new AVs get vcp-1211 … vcp-1410. Past the last one the
 * store creates nothing (an AV with no page would open a 404), and the page says so.
 */
export const NEW_AV_IDS = Array.from({ length: 200 }, (_, i) => `vcp-${1211 + i}`);

export type AVDomain = "development" | "design";

/* Each domain's own steps after In Progress. A domain names these itself,
   so they are data here, not design-system vocabulary. An admin renames and reorders them in Settings
   (Admin · 04, decided 10 Nov 2026: it shows on every Added Value in the domain at once); `setChain` is how. */
export const CHAINS: Record<AVDomain, readonly AVChainStep[]> = {
  development: [
    { id: "for-review", label: "For review" },
    { id: "for-qa", label: "For QA" },
    { id: "in-qa", label: "In QA" },
    { id: "ready-for-deploy", label: "Ready for deploy" },
    { id: "confirmed-prod", label: "Confirmed prod" },
  ],
  design: [
    { id: "in-design", label: "In design" },
    { id: "design-review", label: "Design review" },
  ],
};

/**
 * Every domain an AV can be initiated to (AV · 08), by `DuplicateToOtherDomain`'s
 * names. Only Product and Development run their own work in the prototype.
 */
export const DOMAINS = [
  { value: "design", name: "Product" },
  { value: "development", name: "Development" },
  { value: "content", name: "Content" },
  { value: "governance", name: "Governance" },
  { value: "partners", name: "Partners" },
  { value: "qa", name: "Quality Assurance" },
] as const;

/** A copy of an AV initiated to another domain (AV · 08), as its original shows it. */
export interface Duplicate {
  /** The domain's name: "Product". */
  domain: string;
  /** Its status there; it moves on its own, the original's doesn't. */
  status: string;
  /** The copy's own title. */
  title: string;
  /** The copy's own description, edited for its domain when it was initiated (AV · 08). */
  problems?: string[];
  solutions?: string[];
  deliverables?: string[];
  desiredOutcome?: string;
  /** Why it was rejected there. */
  rejection?: string;
  /** Why it was backlogged there. */
  remarks?: string;
}

export interface Handoff {
  date: string;
  links: string[];
  attachments: string[];
  overdueReason?: string;
}

/**
 * V2 Flows (AV VCP-14289, AV · 11): one visit of a flow's route, a domain's own piece of work. A visit whose AV the
 * prototype has names it, and its status comes from that AV. A visit in a domain the prototype doesn't run (Quality
 * Assurance, Content…) carries its status here; one the flow hasn't reached carries nothing. The Flow card shows no
 * people or dates (DS 4.2.0), so a visit keeps none.
 */
export interface JourneyVisit {
  /** The domain's name, as the flow names it: "Product". */
  domain: string;
  av?: string;
  status?: AVStatus;
}

/** The flow an AV goes through, set when an Admin accepts it with one (AV · 11). */
export interface Journey {
  flowId: string;
  flowName: string;
  /** Every visit of the route, in order. */
  visits: JourneyVisit[];
  /**
   * Which visit this AV is (its own data comes from the AV itself). Absent on the AV that started the flow from its own
   * domain when the route starts at another (`initiator`): it tracks the flow without being a step of it.
   */
  viewed?: number;
  /** The visit the flow is at now. Absent once the whole flow is completed. */
  at?: number;
  /** From the flow's own record: never worked out from the visits' statuses. */
  completed?: boolean;
  /**
   * The flow went no further than `at`: that visit's Admin rejected it (from the VCP-UX board's AV lifecycle). Also the
   * flow's own record; reopening that AV clears it.
   */
  stopped?: boolean;
  /**
   * The AV accepted onto the flow in the domain the flow is assigned to, when its route starts at another domain (DS
   * 4.0.0, decided 2 Dec 2026): it was copied to the Start domain, Pending, and tracks the flow from outside it. It is
   * completed with the flow (the VCP-UX board: "Complete the initiated AV").
   */
  initiator?: string;
}

/** The parts of an Added Value's description that take attached files (not Desired outcome). */
export type DescribedPart = "problems" | "solutions" | "deliverables";
export type DescriptionFiles = Partial<Record<DescribedPart, DeliverableFile[]>>;

export interface AddedValue {
  /** The route segment: /added-values/vcp-1203. */
  id: string;
  /** "VCP-1203". */
  ref: string;
  title: string;
  domain: AVDomain;
  /** Where it is on the shared spine. */
  status: AVStatus;
  /** A step of the domain's chain, once past In Progress. Wins over `status` for what is shown. */
  step?: string;
  urgency: AVUrgency;
  type: AVType;
  /** One per AV, from the Super Admin's Projects, the same list in every domain (AV VCP-14316, DS 6.0.0). */
  project: string;
  /** The first group of Tags: one of the Super Admin's Categories (Bug, Improvement, New Feature). Required on Submit. */
  category: string;
  /** The second group of Tags: at most one of the domain's own tags, never required. */
  tags: string[];
  /** Whoever raised it. Decided 12 Nov 2026: an AV can have several, all equal — each has every initiator's rights. */
  initiators: string[];
  /** `role` is what they do on it, picked in the details card: QA, Design or Assignee. */
  assignees: { name: string; points?: number; role?: string }[];
  startDate?: string;
  dueDate?: string;
  /** Planning · 02: the date was worked out, not set by a person ("(est.)"). */
  startEstimated?: boolean;
  dueEstimated?: boolean;
  cycle?: string;
  capacityPoints?: number;
  dateInitiated: string;
  dateAccepted?: string;
  problems: string[];
  solutions: string[];
  deliverables: string[];
  desiredOutcome: string;
  files: DeliverableFile[];
  /**
   * Files attached to the description, by part: Figma's "Attached" under Problems, Solution and Acceptance Criteria /
   * Deliverables, added with each part's paperclip in edit mode (DS AttachmentsModal). Not the Deliverables card's
   * `files`, which are the work handed over.
   */
  descriptionFiles?: DescriptionFiles;
  links: DeliverableLinkItem[];
  /** Development's Video Links, a section of their own in the deliverables. */
  videoLinks?: DeliverableLinkItem[];
  history: StatusHistoryEntry[];
  comments: CommentData[];
  /** ISO date-time, for sorting. */
  updatedAt: string;
  /** Set when something changes in the prototype: "Just now". */
  updatedLabel?: string;
  rejection?: { reason: string; detail?: string };
  /** The Feedback given when it was moved to the Backlog (AV · 05), shown as Remarks. */
  remarks?: string;
  /** Copies initiated to other domains (AV · 08). */
  duplicates?: Duplicate[];
  /** A multipart AV's parts (AV · 10): the child AVs' ids, in order. */
  parts?: string[];
  /** A part's parent (AV · 10). */
  parent?: string;
  handoff?: Handoff;
  /**
   * V2 Flows (AV · 11): the flow the initiator chose in the form, before the AV is accepted. A proposal: the Admin's
   * accept dialog opens on it and keeps it, changes it or keeps the work in the domain. `name` says which flow it was
   * if it has gone since.
   */
  flowChoice?: { flowId: string; name: string; by: string };
  /** V2 Flows (AV · 11): the flow it goes through, once accepted with one. */
  journey?: Journey;
}

/** The steps as shipped, so a case can put them back. */
export const CHAINS_AS_SHIPPED: Record<AVDomain, readonly AVChainStep[]> = { development: [...CHAINS.development], design: [...CHAINS.design] };

/** A domain's steps, renamed or reordered in Settings. Every screen reads `CHAINS` when it draws. */
export function setChain(domain: string, steps: readonly AVChainStep[]) {
  if (domain in CHAINS) (CHAINS as Record<string, readonly AVChainStep[]>)[domain] = steps;
}

/** Whether `name` is one of the AV's initiators: each counts wherever "the initiator" does. */
export const isInitiator = (av: Pick<AddedValue, "initiators">, name: string) => av.initiators.includes(name);

/** Several people as one subject: "Alice Carter", "Alice Carter or Marvin Ode", "Alice Carter, Marvin Ode or Eve Kestrel". */
export const anyOf = (names: readonly string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;

/** What an AV's status reads as: its chain step's name, or its spine status. */
export const stageLabel = (av: Pick<AddedValue, "domain" | "status" | "step">) =>
  (av.step && CHAINS[av.domain].find((s) => s.id === av.step)?.label) || av.status;

/** The statuses that move an AV off the working lists and into Archive. */
export const ARCHIVED: readonly AVStatus[] = ["Completed", "Rejected", "Backlog"];

const DAY = 86_400_000;
const dayOf = (iso: string) => Math.floor(Date.parse(iso.length === 10 ? `${iso}T00:00:00Z` : iso) / DAY);

/** Whole days an AV is past its due date, or 0. */
export const daysOverdue = (av: Pick<AddedValue, "dueDate">) =>
  av.dueDate ? Math.max(0, dayOf(TODAY) - dayOf(av.dueDate)) : 0;

/** "7 days ago", counted from the prototype's today, so it never drifts between build and browser. */
export const updatedLabel = (av: Pick<AddedValue, "updatedAt" | "updatedLabel">) => {
  if (av.updatedLabel) return av.updatedLabel;
  const days = dayOf(TODAY) - dayOf(av.updatedAt);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
};

/** The cycles in the shape DetailCard's options take. */
export const CYCLE_OPTIONS = CYCLES.map((c) => ({ value: c.id, code: c.short ?? c.label, start: c.start, end: c.end }));

const text = (s: string) => [{ type: "text" as const, text: s }];

const SAMPLE_AVS: AddedValue[] = [
  /* Eve's own: a draft she started and a Pending AV she submitted (AV · 03, AV · 04). */
  {
    id: "vcp-1199",
    ref: "VCP-1199",
    title: "Saved filters on the AV table",
    domain: "development",
    status: "Draft",
    urgency: "Normal",
    type: "Type 2",
    project: "VCP",
    category: "Improvement",
    tags: ["Frontend"],
    initiators: [VIEWER.name],
    assignees: [],
    dateInitiated: "2026-11-04",
    problems: ["Everyone sets the same status and assignee filters on the AV table every morning."],
    solutions: ["Let people save a set of filters under a name and pick it from the filter bar."],
    deliverables: [],
    desiredOutcome: "",
    files: [],
    links: [],
    history: [{ actor: VIEWER.name, from: "Initial Creation", to: "Draft", when: "Yesterday" }],
    comments: [],
    updatedAt: "2026-11-04T16:20:00Z",
  },
  {
    id: "vcp-1200",
    ref: "VCP-1200",
    title: "Undo for deleted description cards",
    domain: "development",
    status: "Pending",
    urgency: "Normal",
    type: "Type 3",
    project: "VCP",
    category: "Improvement",
    tags: ["Frontend"],
    initiators: [VIEWER.name],
    assignees: [],
    dateInitiated: "2026-11-03",
    problems: ["Removing a problem or solution card can't be taken back; people retype whole paragraphs."],
    solutions: ["Show an Undo snackbar for 15 seconds after a card is removed."],
    deliverables: ["Undo restores the removed card, in its place, with its text."],
    desiredOutcome: "Nobody retypes a card they removed by mistake.",
    files: [],
    links: [],
    history: [{ actor: VIEWER.name, from: "Draft", to: "Pending", when: "2 days ago" }],
    comments: [],
    updatedAt: "2026-11-03T11:05:00Z",
  },
  {
    id: "vcp-1201",
    ref: "VCP-1201",
    title: "Supplier scorecard on the planning page",
    domain: "development",
    status: "Pending",
    urgency: "High",
    type: "Type 1",
    project: "VCP",
    category: "Improvement",
    tags: ["Development"],
    initiators: ["Marvin Ode"],
    assignees: [],
    dateInitiated: "2026-11-02",
    problems: ["Planners can't see which suppliers are behind until a delivery is already late."],
    solutions: ["Show a scorecard per supplier on the planning page, with their overdue count and trend."],
    deliverables: ["A scorecard panel on the planning page.", "A CSV export of the scorecard."],
    desiredOutcome: "Late suppliers are chased within a day of slipping.",
    files: [{ id: "f1", name: "scorecard-brief.pdf", kind: "pdf" }],
    links: [],
    history: [{ actor: "Marvin Ode", from: "Draft", to: "Pending", when: "3 days ago" }],
    comments: [
      {
        id: "c1",
        author: { id: "u-marvin", name: "Marvin Ode" },
        time: "2 days ago",
        createdAt: "2026-11-03T09:12:00Z",
        body: text("The planning team asked for this twice in the last retro."),
      },
    ],
    updatedAt: "2026-11-02T10:00:00Z",
  },
  {
    id: "vcp-1202",
    ref: "VCP-1202",
    title: "Empty states for the archive pages",
    domain: "design",
    status: "Pending",
    urgency: "Normal",
    type: "Type 3",
    project: "VCP",
    category: "Improvement",
    tags: ["Design"],
    initiators: ["Lena Novak"],
    assignees: [],
    dateInitiated: "2026-11-04",
    problems: ["An empty archive page shows a bare table header, which reads as broken."],
    solutions: ["Design an empty state for Completed, Rejected and Backlogs."],
    deliverables: ["Three empty states in Figma, light and dark."],
    desiredOutcome: "Nobody reports an empty archive as a bug again.",
    files: [],
    links: [],
    history: [{ actor: "Lena Novak", from: "Draft", to: "Pending", when: "Yesterday" }],
    comments: [],
    updatedAt: "2026-11-04T15:30:00Z",
  },
  {
    id: "vcp-1203",
    ref: "VCP-1203",
    title: "Collapsible sidebar for improved table workspace",
    domain: "development",
    status: "Accepted",
    urgency: "Normal",
    type: "Type 2",
    project: "VCP",
    category: "Improvement",
    tags: ["Development"],
    initiators: ["Marvin Ode"],
    assignees: [{ name: VIEWER.name, points: 5 }],
    startDate: "2026-11-09",
    dueDate: "2026-11-20",
    cycle: "c45",
    capacityPoints: 5,
    dateInitiated: "2026-10-20",
    dateAccepted: "2026-10-28",
    problems: ["Wide tables are cramped next to the open rail on a laptop screen."],
    solutions: ["Let the rail collapse to its icons, and remember the choice between pages."],
    deliverables: ["A collapse toggle on the rail.", "The choice kept while moving between pages."],
    desiredOutcome: "Tables show every column on a 1440 screen.",
    files: [{ id: "f1", name: "table-widths.png", kind: "image" }],
    links: [{ id: "l1", title: "Figma: collapsed rail", url: "https://www.figma.com/", domain: "design" }],
    history: [
      { actor: "Marvin Ode", from: "Draft", to: "Pending", when: "2 weeks ago" },
      { actor: "Alice Carter", from: "Pending", to: "Accepted", when: "8 days ago" },
    ],
    comments: [],
    updatedAt: "2026-10-28T11:00:00Z",
  },
  {
    id: "vcp-1204",
    ref: "VCP-1204",
    title: "Holiday registry export",
    domain: "development",
    status: "In Progress",
    step: "in-qa",
    urgency: "Low",
    type: "Type 3",
    project: "VCP",
    category: "New Feature",
    tags: ["Development"],
    initiators: ["Alice Carter"],
    assignees: [
      { name: VIEWER.name, points: 3 },
      { name: "Jack Morgan", points: 2 },
    ],
    startDate: "2026-10-26",
    dueDate: "2026-11-12",
    cycle: "c44",
    capacityPoints: 5,
    dateInitiated: "2026-10-12",
    dateAccepted: "2026-10-20",
    problems: ["HR copies the holiday registry into a spreadsheet by hand every month."],
    solutions: ["Add a CSV export to the Holiday Registry."],
    deliverables: ["An Export button on the Holiday Registry that downloads a CSV."],
    desiredOutcome: "The monthly copy takes one click.",
    files: [],
    links: [{ id: "l1", title: "Pull request", url: "https://github.com/", domain: "development" }],
    history: [
      { actor: "Alice Carter", from: "Pending", to: "Accepted", when: "2 weeks ago" },
      { actor: VIEWER.name, from: "Accepted", to: "In Progress", when: "10 days ago" },
      { actor: VIEWER.name, from: "For QA", to: "In QA", when: "2 days ago" },
    ],
    comments: [],
    updatedAt: "2026-11-03T14:00:00Z",
  },
  {
    id: "vcp-1205",
    ref: "VCP-1205",
    title: "Filters for the notification inbox",
    domain: "development",
    status: "In Progress",
    step: "confirmed-prod",
    urgency: "Urgent",
    type: "Type 1",
    project: "VCP",
    category: "New Feature",
    tags: ["Development"],
    initiators: ["Marvin Ode"],
    assignees: [{ name: VIEWER.name, points: 8 }],
    startDate: "2026-10-19",
    dueDate: "2026-11-02",
    cycle: "c43",
    capacityPoints: 8,
    dateInitiated: "2026-10-05",
    dateAccepted: "2026-10-12",
    problems: ["The notification inbox has no way to find older mentions."],
    solutions: ["Filter the inbox by type and by Added Value."],
    deliverables: ["Type and Added Value filters above the inbox.", "Filters kept in the URL."],
    desiredOutcome: "A mention from last month is found in seconds.",
    files: [{ id: "f1", name: "inbox-filters.png", kind: "image", domain: "design" }],
    links: [
      { id: "l1", title: "Figma: inbox filters", url: "https://www.figma.com/", domain: "design" },
      { id: "l2", title: "Pull request", url: "https://github.com/", domain: "development" },
    ],
    history: [
      { actor: "Alice Carter", from: "Pending", to: "Accepted", when: "3 weeks ago" },
      { actor: VIEWER.name, from: "Ready for deploy", to: "Confirmed prod", when: "Yesterday" },
    ],
    /* Activity · 01: a thread with reactions to add, join and take back (Figma 634:68928). */
    comments: [
      {
        id: "c1",
        author: { id: "u-marvin", name: "Marvin Ode" },
        time: "Yesterday",
        createdAt: "2026-11-04T16:40:00Z",
        body: text("Looks good on prod. Can you hand it off today? It's past due."),
        reactions: [{ emoji: "👀", count: 1, people: ["Alice Carter"] }],
        replies: [
          {
            id: "c1-r1",
            author: { id: VIEWER.id, name: VIEWER.name },
            time: "Yesterday",
            createdAt: "2026-11-04T17:05:00Z",
            body: text("On it: the handoff goes out this afternoon."),
            reactions: [{ emoji: "👍", count: 2, people: [VIEWER.name, "Marvin Ode"] }],
          },
        ],
      },
      {
        id: "c2",
        author: { id: "u-alice", name: "Alice Carter" },
        time: "Today",
        createdAt: "2026-11-05T09:20:00Z",
        body: text("The unread filter is lovely. Can it be the default when the inbox opens?"),
      },
      /* More emoji than the row shows (5), and a reaction from five people: "+N" and "and N others". */
      {
        id: "c0",
        author: { id: "u-lena", name: "Lena Novak" },
        time: "2 days ago",
        createdAt: "2026-11-03T11:00:00Z",
        body: [
          { type: "text" as const, text: "Shipped the first cut of the filters to staging. " },
          { type: "mention" as const, id: VIEWER.id, label: VIEWER.name },
          { type: "text" as const, text: ", have a look?" },
        ],
        reactions: [
          { emoji: "🎉", count: 5, people: ["Alice Carter", "Marvin Ode", "Jack Morgan", "Maya Bennett", "Noah Foster"] },
          { emoji: "🚀", count: 2, people: ["Jack Morgan", "Noah Foster"] },
          { emoji: "👀", count: 1, people: ["Maya Bennett"] },
          { emoji: "🔥", count: 1, people: ["Alice Carter"] },
          { emoji: "💯", count: 1, people: ["Marvin Ode"] },
          { emoji: "🙌", count: 1, people: ["John Mason Smith"] },
          { emoji: "✅", count: 1, people: ["Lena Novak"] },
        ],
      },
    ],
    updatedAt: "2026-11-04T16:00:00Z",
  },
  {
    id: "vcp-1206",
    ref: "VCP-1206",
    title: "Wording for the Gantt chart tooltip",
    domain: "design",
    status: "In Progress",
    step: "design-review",
    urgency: "Normal",
    type: "Type 3",
    project: "VCP",
    category: "Improvement",
    tags: ["Design"],
    initiators: ["Alice Carter"],
    assignees: [{ name: VIEWER.name, points: 2 }],
    startDate: "2026-11-02",
    dueDate: "2026-11-13",
    capacityPoints: 2,
    dateInitiated: "2026-10-27",
    dateAccepted: "2026-10-30",
    problems: ["Planners read the tooltip's “Est. Due Date” as the date it was promised."],
    solutions: ["Reword the tooltip's labels and test them with three planners."],
    deliverables: ["New tooltip wording in Figma."],
    desiredOutcome: "Planners read the dates correctly first time.",
    files: [],
    links: [{ id: "l1", title: "Figma: tooltip copy", url: "https://www.figma.com/", domain: "design" }],
    history: [{ actor: VIEWER.name, from: "In design", to: "Design review", when: "Today" }],
    comments: [],
    updatedAt: "2026-11-05T09:00:00Z",
    /* AV · 11: on a flow. Once the wording is done, Development builds it. */
    journey: {
      flowId: "flow-design-dev",
      flowName: "Build in Development",
      visits: [{ domain: "Product" }, { domain: "Development" }],
      viewed: 0,
      at: 0,
    },
  },
  {
    id: "vcp-1207",
    ref: "VCP-1207",
    title: "Export for the task log trail",
    domain: "development",
    status: "Review",
    urgency: "Normal",
    type: "Type 2",
    project: "VCP",
    category: "New Feature",
    tags: ["Development"],
    initiators: [VIEWER.name],
    assignees: [{ name: "Jack Morgan", points: 5 }],
    startDate: "2026-10-19",
    dueDate: "2026-11-06",
    cycle: "c44",
    capacityPoints: 5,
    dateInitiated: "2026-10-01",
    dateAccepted: "2026-10-08",
    problems: ["Auditors ask for the task log as a file."],
    solutions: ["Export the filtered task log as CSV."],
    deliverables: ["An Export button on the Task Log Trail."],
    desiredOutcome: "Audit requests are answered the same day.",
    files: [{ id: "f1", name: "task-log.csv", kind: "csv", domain: "development" }],
    links: [{ id: "l1", title: "Demo video", url: "https://example.com/demo", domain: "development" }],
    history: [{ actor: "Jack Morgan", from: "Confirmed prod", to: "Review", when: "Yesterday" }],
    comments: [],
    updatedAt: "2026-11-04T12:00:00Z",
    handoff: { date: "04-11-2026", links: ["https://example.com/demo"], attachments: ["task-log.csv"] },
  },
  {
    id: "vcp-1208",
    ref: "VCP-1208",
    title: "Filters for the planning list",
    domain: "development",
    status: "Completed",
    urgency: "Normal",
    type: "Type 2",
    project: "VCP",
    category: "New Feature",
    tags: ["Development"],
    initiators: ["Alice Carter"],
    assignees: [{ name: VIEWER.name, points: 3 }],
    startDate: "2026-10-14",
    dueDate: "2026-10-23",
    cycle: "c43",
    capacityPoints: 3,
    dateInitiated: "2026-10-01",
    dateAccepted: "2026-10-06",
    problems: ["The planning list can't be narrowed to one assignee."],
    solutions: ["Add assignee and status filters."],
    deliverables: ["Assignee and status filters above the planning list."],
    desiredOutcome: "A planner finds one person's work in one step.",
    files: [],
    links: [],
    history: [{ actor: "Alice Carter", from: "Review", to: "Completed", when: "12 days ago" }],
    comments: [],
    updatedAt: "2026-10-24T10:00:00Z",
  },
  {
    id: "vcp-1209",
    ref: "VCP-1209",
    title: "Bulk upload for offers",
    domain: "development",
    status: "Rejected",
    urgency: "Low",
    type: "Type 3",
    project: "VCP",
    category: "New Feature",
    tags: ["Development"],
    initiators: ["Lena Novak"],
    assignees: [],
    dateInitiated: "2026-10-15",
    problems: ["Offers are entered one at a time."],
    solutions: ["Upload a spreadsheet of offers."],
    deliverables: ["A spreadsheet upload on the offers page."],
    desiredOutcome: "A price list goes in in minutes.",
    files: [],
    links: [],
    history: [{ actor: "Alice Carter", from: "Pending", to: "Rejected", when: "2 weeks ago" }],
    comments: [],
    updatedAt: "2026-10-22T10:00:00Z",
    rejection: { reason: "duplicate" },
  },
  {
    id: "vcp-1210",
    ref: "VCP-1210",
    title: "Dark mode for the email templates",
    domain: "design",
    status: "Backlog",
    urgency: "Low",
    type: "Type 3",
    project: "VCP",
    category: "Improvement",
    tags: ["Design"],
    initiators: ["Noah Foster"],
    assignees: [],
    dateInitiated: "2026-09-30",
    problems: ["Our emails glare in a dark mail client."],
    solutions: ["Dark variants of the four email templates."],
    deliverables: ["Dark email templates in Figma."],
    desiredOutcome: "Emails look right in every mail client.",
    files: [],
    links: [],
    remarks: "Parked until the design domain has capacity next quarter.",
    history: [{ actor: "Alice Carter", from: "Pending", to: "Backlog", when: "A month ago" }],
    comments: [],
    updatedAt: "2026-10-05T10:00:00Z",
  },
];

/** The sample AVs, then the rest of the team's planned work (the Gantt Chart's bars). */
export const ADDED_VALUES: AddedValue[] = [...SAMPLE_AVS, ...PLANNING_AVS];
