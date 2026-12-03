import { VIEWER, type AddedValue, type Journey } from "@/data/added-values";
import type { AppNotification } from "@/data/notifications";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * AV · 12 An AV's life on a flow — the scenario doc is `scenarios/av-12-flow-life.md`, the FigJam page is "AV · 12 An
 * AV's life on a flow" (approved 3 Dec 2026). What an AV on a flow looks like off AV · 11's straight road: a Draft
 * needs no flow but Submit does; a flow can't be changed when editing; the Backlog and a rejection before acceptance
 * keep the proposal; the Backlog mid-flow pauses it; a step goes through only the stages its flow kept; the initiator
 * hears when the flow moves on or stops. Nobody stops a flow on purpose. DS 4.2.0 (`FlowJourney`'s `chosen`,
 * `proposed-backlog`, `proposed-rejected`, `paused` and a step's `stages`; `FlowChoice`'s `locked`; the flow kinds of
 * `NotificationItem`; `AVTable`'s flow tag).
 */

/* One piece of work, Eve's, on Design (BESA)'s flow "Build in Development": Design's step, then Development's, where
   the flow leaves For QA and In QA out (Admin · 05's Customize). References kept free for new AVs. */
const DRAFT_ID = "vcp-1400";
const PROPOSED_ID = "vcp-1401";
const DESIGN_ID = "vcp-1402";
const DEV_ID = "vcp-1403";
const FLOW = { flowId: "flow-design-dev", flowName: "Build in Development" } as const;
const CHOICE = { flowChoice: { flowId: FLOW.flowId, name: FLOW.flowName, by: VIEWER.name } };

const work = {
  title: "Plain-language labels on the Domain Budget page",
  urgency: "Normal",
  type: "Type 3",
  project: "VCP",
  category: "Improvement",
  tags: ["UX debt", "Design"],
  initiators: [VIEWER.name],
  assignees: [],
  dateInitiated: "2026-11-02",
  problems: ["Admins read “Allocated” and “Committed” on the Domain Budget page as the same thing."],
  solutions: ["Rename the columns in plain words, with a one-line hint under each."],
  deliverables: ["The new labels and hints in Figma, then on the page."],
  desiredOutcome: "Admins tell allocated from committed budget at first glance.",
  files: [],
  links: [],
  comments: [],
  updatedAt: "2026-11-04T10:00:00Z",
} satisfies Partial<AddedValue>;

const as = (id: string, rest: Partial<AddedValue>): AddedValue => ({ ...work, id, ref: id.toUpperCase(), domain: "design", status: "Draft", history: [], ...rest }) as AddedValue;

/** Saved yesterday with no flow: a Draft needs none. */
const DRAFT = as(DRAFT_ID, { history: [{ actor: VIEWER.name, from: "Initial Creation", to: "Draft", when: "Yesterday" }] });
/** Submitted with the flow Eve chose: Design (BESA)'s Admin decides when accepting it. */
const PROPOSED = as(PROPOSED_ID, { ...CHOICE, status: "Pending", history: [{ actor: VIEWER.name, from: "Draft", to: "Pending", when: "Today" }] });

const journey = (viewed: number, extra: Partial<Journey> = {}): Journey => ({
  ...FLOW,
  visits: [{ domain: "Design (BESA)", av: DESIGN_ID }, { domain: "Development", av: DEV_ID }],
  viewed,
  at: 1,
  ...extra,
});
const design = { assignees: [{ name: "Maya Bennett", points: 2 }], startDate: "2026-10-26", dueDate: "2026-10-30", capacityPoints: 2, dateAccepted: "2026-10-23" };
/** Design's step, done: it handed off, and the System copied the AV to Development. */
const DESIGN_DONE = as(DESIGN_ID, {
  ...design,
  status: "Completed",
  handoff: { date: "30-10-2026", links: ["https://www.figma.com/file/domain-budget-labels"], attachments: [] },
  history: [{ actor: "Maya Bennett", from: "Design review", to: "Completed", when: "Last week" }],
  journey: journey(0),
});
const dev: Partial<AddedValue> = {
  domain: "development",
  assignees: [{ name: "Jack Morgan", points: 3 }],
  startDate: "2026-11-02",
  dueDate: "2026-11-13",
  capacityPoints: 3,
  dateAccepted: "2026-11-02",
};
/** Development's step, at For review: next comes Ready for deploy, since the flow left For QA and In QA out. */
const DEV_NOW = as(DEV_ID, {
  ...dev,
  status: "In Progress",
  step: "for-review",
  history: [{ actor: "Jack Morgan", from: "In Progress", to: "For review", when: "Yesterday" }],
  journey: journey(1),
});
/** Development's Admin turned the step down: the flow stopped there. */
const DEV_STOPPED = as(DEV_ID, {
  ...dev,
  status: "Rejected",
  assignees: [],
  startDate: undefined,
  dueDate: undefined,
  capacityPoints: undefined,
  dateAccepted: undefined,
  rejection: { reason: "duplicate" },
  history: [{ actor: "Marvin Ode", from: "Pending", to: "Rejected", when: "Today" }],
  journey: journey(1, { stopped: true }),
});

/** Eve hears it as the initiator: the step handed on to Development, then Development's Admin turned it down. */
const FLOW_NOTICES: readonly AppNotification[] = [
  { id: "av12-stopped", kind: "flow-stopped", actor: "Marvin Ode", avId: DEV_ID, domain: "Development", time: "a few minutes ago", on: "2026-11-05", unread: true },
  { id: "av12-arrived", kind: "flow-arrived", actor: "Maya Bennett", avId: DEV_ID, domain: "Development", time: "an hour ago", on: "2026-11-05", unread: true },
];

const page = (id: string) => `/added-values/${id}`;
const EDIT = "/added-values/*/edit";
const at = (id: string, text: string, target: string): CaseStep => ({ text, target, path: page(id) });
/* A step Next does for you: it presses the target. */
const press = (id: string, text: string, target: string): CaseStep => ({ ...at(id, text, target), action: true });
const BELL = "button:Notifications*";

const base = { status: "Implemented", testing: "Not tested", setup: undefined } as const;

export const FLOW_LIFE_CASES: readonly CaseDef[] = [
  {
    ...base,
    role: "user",
    id: "av-12-flow-life.draft",
    start: `${page(DRAFT_ID)}/edit`,
    avs: [DRAFT],
    steps: [
      {
        text: "Eve's Draft VCP-1400, saved yesterday with no flow: a Draft needs none (decided 3 Dec 2026). Its Flow card is on Keep it in Design (BESA).",
        target: "step:flow",
        path: EDIT,
      },
      { text: "Choose Send it through a flow, or press Next.", target: "step:flow", path: EDIT, enter: { "Send it through a flow": true } },
      { text: "Press Submit without picking one, or press Next.", target: "button:Submit", path: EDIT, action: true },
      {
        text: "Submit asks for it: “Choose a flow, or keep it in Design (BESA).” at Which flow, and a toast. Pick Build in Development, or press Next.",
        target: "field:Which flow",
        path: EDIT,
        enter: { "Which flow": "Build in Development" },
      },
      { text: "Its route shows, Design (BESA) first. Press Submit, or Next.", target: "button:Submit", path: EDIT, action: true },
      at(DRAFT_ID, "Pending. Under the details, the Flow card: Design (BESA)'s step is selected (hover it: Pending), then Development. Design (BESA)'s Admin decides when accepting it.", "step:proposed-flow"),
      { text: "Open Edit, or press Next.", path: page(DRAFT_ID), open: `${page(DRAFT_ID)}/edit` },
      {
        text: "The Flow card is read-only now: the same steps, Design (BESA) selected (Pending on hover), and “A flow can’t be changed when editing.” The Admin decides when accepting it.",
        target: "step:flow",
        path: EDIT,
      },
    ],
    name: "A draft needs no flow; Submit does",
    demonstrates: "A Draft saves without a flow; Submit asks for one when Send it through a flow is chosen; once submitted, the Flow card is read-only.",
    conditions: "Eve as a user, editing her Draft VCP-1400 (Design (BESA)), saved with no flow.",
    simulated: "Saved in the prototype only.",
    expected: "Submit blocked at Which flow until a flow is picked; then Pending with the flow proposed, and a read-only Flow card on its edit page.",
    task: "Send your Domain Budget labels draft for approval, built in Development once Design is done.",
  },
  {
    ...base,
    role: "admin",
    domain: "Design (BESA)",
    id: "av-12-flow-life.backlog",
    start: page(PROPOSED_ID),
    avs: [PROPOSED],
    steps: [
      at(PROPOSED_ID, "Admin view, Design (BESA). Eve's VCP-1401 is Pending, with the flow she proposed: Build in Development.", "step:proposed-flow"),
      press(PROPOSED_ID, "Not this cycle. Open ⋮, or press Next.", "step:av-menu"),
      press(PROPOSED_ID, "Choose Move to Backlog, or press Next.", "button:Move to Backlog"),
      { ...press(PROPOSED_ID, "Type why, then press Move to Backlog; or press Next.", "button:Move to Backlog"), enter: { Feedback: "After the budget page rebuild" } },
      at(
        PROPOSED_ID,
        "Backlog, and the flow is kept: on the Flow card Design (BESA)'s step is still selected; hover it: Backlog. When it is moved to Pending, Design (BESA)'s Admin decides when accepting it.",
        "step:proposed-flow",
      ),
      press(PROPOSED_ID, "Open ⋮, or press Next.", "step:av-menu"),
      press(PROPOSED_ID, "Choose Move to Pending, or press Next.", "button:Move to Pending"),
      at(PROPOSED_ID, "Pending again, still proposed: Accept opens on Eve's flow (AV · 11).", "step:proposed-flow"),
    ],
    name: "The Backlog keeps a proposed flow",
    demonstrates: "An AV moved to the Backlog before it was accepted keeps its flow as proposed, not started.",
    conditions: "Eve as Admin of Design (BESA), on her own Pending VCP-1401, which proposes Build in Development.",
    simulated: "The moves always succeed.",
    expected: "In the Backlog the Flow card keeps the flow, with Backlog on the AV's step; back in Pending it is proposed as before.",
    task: "As Design's admin, park the Domain Budget labels until after the page is rebuilt, then put them back in the queue.",
  },
  {
    ...base,
    role: "admin",
    domain: "Design (BESA)",
    id: "av-12-flow-life.rejected",
    start: page(PROPOSED_ID),
    avs: [PROPOSED],
    steps: [
      press(PROPOSED_ID, "Admin view, Design (BESA). Eve's VCP-1401 is Pending, proposing Build in Development. Press Reject, or Next.", "button:Reject"),
      { ...press(PROPOSED_ID, "The usual rejection (AV · 06). Pick a reason (Duplicate, say) and press Reject, or press Next.", "button:Reject"), enter: { "Rejection Reason": "Duplicate" } },
      at(
        PROPOSED_ID,
        "Rejected, and the flow is kept: on the Flow card Design (BESA)'s step says Rejected. If it is reopened, Design (BESA)'s Admin decides again.",
        "step:proposed-flow",
      ),
      press(PROPOSED_ID, "It wasn't a duplicate after all. Open ⋮, or press Next.", "step:av-menu"),
      press(PROPOSED_ID, "Choose Move to Pending, or press Next.", "button:Move to Pending"),
      at(PROPOSED_ID, "Pending again, with Eve's flow still proposed.", "step:proposed-flow"),
    ],
    name: "A rejection keeps a proposed flow",
    demonstrates: "An AV rejected before it was accepted keeps its flow as proposed; reopened, the Admin decides again.",
    conditions: "Eve as Admin of Design (BESA), on her own Pending VCP-1401, which proposes Build in Development.",
    simulated: "Rejecting and reopening always succeed.",
    expected: "Rejected: the Flow card keeps the flow, Rejected on the AV's step. Reopened (⋮ → Move to Pending): proposed as before.",
    task: "As Design's admin, turn down the Domain Budget labels as a duplicate, then reopen them when you find they aren't.",
  },
  {
    ...base,
    role: "admin",
    id: "av-12-flow-life.paused",
    start: page(DEV_ID),
    avs: [DESIGN_DONE, DEV_NOW],
    steps: [
      at(DEV_ID, "Admin view, Development. VCP-1403 is Development's step of Build in Development, at For review: on the Flow card, Development is selected; hover it: In Progress.", "step:journey"),
      press(DEV_ID, "Open ⋮, or press Next.", "step:av-menu"),
      press(DEV_ID, "Choose Move to Backlog, or press Next.", "button:Move to Backlog"),
      { ...press(DEV_ID, "Feedback is required (AV · 05). Type why and press Move to Backlog, or press Next.", "button:Move to Backlog"), enter: { Feedback: "Waiting for the new budget API" } },
      at(DEV_ID, "The flow is paused, not stopped: Development is still selected; hover it: Backlog. The flow carries on when it is moved out.", "step:journey"),
      { text: "Open Design's AV, or press Next.", target: "step:journey", path: page(DEV_ID), open: page(DESIGN_ID) },
      at(DESIGN_ID, "On Design's AV: the same Flow card, Development selected; hover it: Backlog. The flow is paused there.", "step:journey"),
      { text: "Open Archive → Backlogs, or press Next.", path: page(DESIGN_ID), open: "/archive/backlogs" },
      { text: "VCP-1403's row carries its flow: “2/2 · Paused”, where the flow is, the same tag as on every AV of it. The flow's name is for screen readers.", target: "step:av-list", path: "/archive/backlogs" },
    ],
    name: "The Backlog pauses a flow",
    demonstrates: "An AV on a flow moved to the Backlog pauses the flow at its step, on every AV on it; it carries on when the AV is moved out.",
    conditions: "Eve as Admin of Development, on VCP-1403, Development's step of Build in Development. Design's part is done.",
    simulated: "Moving it out of the Backlog (⋮ → Move to …) carries the flow on from there.",
    expected: "Paused at Development on VCP-1403 and VCP-1402; the Backlogs row's flow tag says Paused.",
    task: "As Development's admin, park the Domain Budget labels until the new budget API lands.",
  },
  {
    ...base,
    role: "admin",
    id: "av-12-flow-life.stages",
    start: page(DEV_ID),
    avs: [DESIGN_DONE, DEV_NOW],
    steps: [
      at(
        DEV_ID,
        "Admin view, Development. Build in Development leaves For QA and In QA out at Development's step (Admin · 05's Customize). The Flow card shows the steps only; the status buttons follow the stages the flow kept.",
        "step:journey",
      ),
      press(DEV_ID, "VCP-1403 is at For review. The next stage is Ready for deploy, not For QA: press Move to Ready for deploy, or Next.", "button:Move to Ready for deploy"),
      at(DEV_ID, "Ready for deploy: Status History logs For review → Ready for deploy.", "step:journey"),
      { text: "Open Edit, or press Next.", path: page(DEV_ID), open: `${page(DEV_ID)}/edit` },
      { text: "On the edit page the Flow card is read-only: the same steps, Development selected, and “A flow can’t be changed when editing.”", target: "step:flow", path: EDIT },
    ],
    name: "A step's own stages",
    demonstrates: "A step of a flow goes through only the stages the flow kept for it; its edit page can't change the flow.",
    conditions: "Eve as Admin of Development, on VCP-1403 at For review, Development's step of Build in Development.",
    simulated: "Moving on always succeeds.",
    expected: "The status buttons go from For review to Ready for deploy; the edit page's Flow card is read-only.",
    task: "As Development's admin, move the Domain Budget labels on to their next stage.",
  },
  {
    ...base,
    role: "user",
    id: "av-12-flow-life.notified",
    start: "/",
    avs: [DESIGN_DONE, DEV_STOPPED],
    notifications: FLOW_NOTICES,
    steps: [
      {
        text: "User view. The sidebar has no Flows: Admins and Super Admins keep the flows (Admin · 05). A user meets a flow in the AV form and on the AV page, and in these notifications.",
        path: "/",
      },
      { text: "Press the bell, or Next.", target: BELL, path: "/", action: true },
      {
        text: "Two about Eve's AV on its flow: Maya handed it off to Development, the next step of its flow, Pending; then Marvin rejected it, so its flow stopped at Development. Press Marvin's row, or Next.",
        target: "button:Unread: Marvin Ode rejected*",
        path: "/",
        action: true,
        first: [BELL],
      },
      at(DEV_ID, "Development's AV: rejected as a duplicate. On the Flow card Development is selected; hover it: Rejected, the flow stopped there. An Admin can reopen it (⋮ → Move to Pending), and the flow goes on.", "step:journey"),
    ],
    name: "Hear where your flow is",
    demonstrates: "The initiator is told when a step hands on to the next and when a step is rejected and the flow stops; a user has no Flows page.",
    conditions: "Eve as a user, the initiator of the Domain Budget labels on Build in Development. Design handed off; Development's Admin rejected the step.",
    simulated: "The notifications are set up by the case; nothing is sent.",
    expected: "No Flows in the sidebar; two flow notifications in the bell; the stopped one opens Development's AV with the flow stopped there.",
    task: "Find out what happened to your Domain Budget labels after Design finished.",
  },
];

export const FLOW_LIFE_SCENARIO: ScenarioDef = {
  id: "av-12-flow-life",
  area: "AV",
  number: "12",
  name: "An AV's life on a flow",
  actor: "The initiator; the Admins of a flow's domains",
  goal: "Follow an Added Value on a flow off the straight road: a draft, the Backlog, a rejection, an edit, a step's own stages.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=147-76",
  doc: "scenarios/av-12-flow-life.md",
  status: "Implemented",
  cases: FLOW_LIFE_CASES,
};
