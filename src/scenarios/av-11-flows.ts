import { ADDED_VALUES, type AddedValue } from "@/data/added-values";
import { THREE_SETS } from "./av-10-multipart";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * AV · 11 Send an AV through a flow — the scenario doc is `scenarios/av-11-flows.md`. V2 Flows (AV VCP-14289): the
 * initiator can choose one of the domain's flows in the AV form (DS `FlowChoice`, the card); the Admin's accept dialog
 * opens on that choice and decides (`AcceptPendingAVModal`'s `flow`); an AV on a flow shows its journey under its
 * details (`FlowJourney`). Admin · 05 manages the flows themselves. From the VCP-UX board's AV lifecycle: a step's
 * handoff moves the flow on (`move-on`, `accept-next`), the last step's review completes it (`complete`), and a step
 * rejected by its domain stops it (`stopped`). A flow assigned to the domain can start at another (DS 4.0.0): the AV
 * is copied there first and tracks the flow (`elsewhere`).
 */

const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;

/** Marvin's Pending supplier scorecard, with what he chose when he submitted it. */
const PROPOSED = (flowId: string, name: string, av: AddedValue = sample("vcp-1201")): AddedValue => ({
  ...av,
  flowChoice: { flowId, name, by: "Marvin Ode" },
});

/* A piece of work that went through Product and is now in Development, on "Build and test" (references kept
   free for new AVs). */
const DESIGN_ID = "vcp-1408";
const DEV_ID = "vcp-1409";
const BUILD_AND_TEST = { flowId: "flow-design-dev-qa", flowName: "Build and test" } as const;
const shared = {
  ...sample("vcp-1206"),
  title: "Empty-state illustrations for Drafts",
  initiators: ["Alice Carter"],
  tags: ["Design"],
  dateInitiated: "2026-10-12",
  problems: ["An empty Drafts page reads as an error: people think their drafts were lost."],
  solutions: ["An illustration and a line that says there are no drafts yet, and how to start one."],
  deliverables: ["The illustration, built into the Drafts page's empty state."],
  desiredOutcome: "Nobody reports lost drafts that never existed.",
  links: [],
  comments: [],
} satisfies AddedValue;
const DESIGN_DONE: AddedValue = {
  ...shared,
  id: DESIGN_ID,
  ref: DESIGN_ID.toUpperCase(),
  domain: "design",
  status: "Completed",
  step: undefined,
  assignees: [{ name: "Lena Novak", points: 3 }],
  startDate: "2026-10-19",
  dueDate: "2026-10-30",
  capacityPoints: 3,
  dateAccepted: "2026-10-16",
  history: [{ actor: "Lena Novak", from: "Design review", to: "Completed", when: "Last week" }],
  updatedAt: "2026-10-30T15:00:00Z",
  journey: {
    ...BUILD_AND_TEST,
    visits: [{ domain: "Product" }, { domain: "Development", av: DEV_ID }, { domain: "Quality Assurance" }],
    viewed: 0,
    at: 1,
  },
};
const DEV_NOW: AddedValue = {
  ...shared,
  id: DEV_ID,
  ref: DEV_ID.toUpperCase(),
  domain: "development",
  status: "In Progress",
  step: "for-review",
  assignees: [{ name: "Jack Morgan", points: 5 }],
  startDate: "2026-11-02",
  dueDate: "2026-11-13",
  capacityPoints: 5,
  dateAccepted: "2026-11-02",
  history: [{ actor: "Jack Morgan", from: "In Progress", to: "For review", when: "Yesterday" }],
  updatedAt: "2026-11-04T11:00:00Z",
  journey: {
    ...BUILD_AND_TEST,
    visits: [{ domain: "Product", av: DESIGN_ID }, { domain: "Development" }, { domain: "Quality Assurance" }],
    viewed: 1,
    at: 1,
  },
};

/* "Build in Development" (Product → Development), for moving on, completing and stopping: both domains are ones
   the prototype runs AVs in. Product's step and Development's are the same work, from the VCP-UX board's AV lifecycle. */
const MOVE_DESIGN_ID = "vcp-1405";
const MOVE_DEV_ID = "vcp-1406";
const BUILD_IN_DEV = { flowId: "flow-design-dev", flowName: "Build in Development" } as const;
const onboarding = {
  ...shared,
  title: "Onboarding checklist for new suppliers",
  initiators: ["Alice Carter"],
  tags: ["Design", "Development"],
  dateInitiated: "2026-10-20",
  problems: ["New suppliers miss steps in onboarding: half send their first invoice before their bank details are checked."],
  solutions: ["A checklist on the supplier's page, designed in Product, built in Development."],
  deliverables: ["The checklist on the supplier page, with each step ticked as it is done."],
  desiredOutcome: "No invoice arrives before the supplier's bank details are checked.",
} satisfies AddedValue;
/** Product's step, at its last step and on time; the flow at it. */
const DESIGN_AT_REVIEW: AddedValue = {
  ...onboarding,
  id: MOVE_DESIGN_ID,
  ref: MOVE_DESIGN_ID.toUpperCase(),
  domain: "design",
  status: "In Progress",
  step: "design-review",
  assignees: [{ name: "Lena Novak", points: 3 }],
  startDate: "2026-10-26",
  dueDate: "2026-11-13",
  capacityPoints: 3,
  dateAccepted: "2026-10-23",
  history: [{ actor: "Lena Novak", from: "In design", to: "Design review", when: "Yesterday" }],
  updatedAt: "2026-11-04T10:00:00Z",
  journey: { ...BUILD_IN_DEV, visits: [{ domain: "Product" }, { domain: "Development" }], viewed: 0, at: 0 },
};
/** Product's step once handed off: completed, the flow in Development. */
const DESIGN_HANDED_OFF: AddedValue = {
  ...DESIGN_AT_REVIEW,
  status: "Completed",
  step: undefined,
  history: [{ actor: "Lena Novak", from: "Design review", to: "Completed", when: "Yesterday" }, ...DESIGN_AT_REVIEW.history],
  journey: {
    ...BUILD_IN_DEV,
    visits: [{ domain: "Product", av: MOVE_DESIGN_ID }, { domain: "Development", av: MOVE_DEV_ID }],
    viewed: 0,
    at: 1,
  },
};
/** The System's copy in Development, waiting for Development's Admin. */
const DEV_PENDING: AddedValue = {
  ...onboarding,
  id: MOVE_DEV_ID,
  ref: MOVE_DEV_ID.toUpperCase(),
  domain: "development",
  status: "Pending",
  step: undefined,
  /* Nothing of its own yet: its Admin assigns it and sets its dates when accepting it. */
  assignees: [],
  startDate: undefined,
  dueDate: undefined,
  capacityPoints: undefined,
  cycle: undefined,
  dateAccepted: undefined,
  history: [{ actor: "System", from: "Initial Creation", to: "Pending", when: "Yesterday" }],
  updatedAt: "2026-11-04T16:00:00Z",
  journey: { ...DESIGN_HANDED_OFF.journey!, viewed: 1 },
};
/** Development's step at its own last step, the flow's last: what is left is the review. */
const DEV_AT_LAST: AddedValue = {
  ...DEV_PENDING,
  status: "In Progress",
  step: "confirmed-prod",
  assignees: [{ name: "Jack Morgan", points: 5 }],
  startDate: "2026-11-02",
  dueDate: "2026-11-12",
  capacityPoints: 5,
  dateAccepted: "2026-11-02",
  history: [{ actor: "Jack Morgan", from: "Ready for deploy", to: "Confirmed prod", when: "Today" }, ...DEV_PENDING.history],
};
/* The demo link a case types into the handoff dialog: a handoff needs a link or a file (AV · 07). */
const DEMO_LINK = { "Demo link 1": "https://www.figma.com/file/supplier-onboarding" };

const EDIT = "/added-values/*/edit";
const at = (id: string, text: string, target: string): CaseStep => ({ text, target, path: `/added-values/${id}` });
/* A step Next does for you: it presses the target. */
const press = (id: string, text: string, target: string): CaseStep => ({ ...at(id, text, target), action: true });

const base = { status: "Implemented", testing: "Not tested", setup: undefined } as const;

export const FLOW_JOURNEY_CASES: readonly CaseDef[] = [
  {
    ...base,
    role: "user",
    id: "av-11-flows.propose",
    start: "/added-values/vcp-1200/edit",
    /* A flow is chosen while the AV is a Draft: once it is submitted, it can't be changed when editing (AV · 12). */
    avs: [{ ...sample("vcp-1200"), status: "Draft", history: [{ actor: "Eve Kestrel", from: "Initial Creation", to: "Draft", when: "Yesterday" }] }],
    steps: [
      {
        text: "Eve's Draft VCP-1200, open to edit. Under the description is the Flow card: it starts on Keep it in Development, so nothing is routed unless someone chooses to.",
        target: "step:flow",
        path: EDIT,
      },
      {
        text: "Choose Send it through a flow, or press Next. Which flow appears under it, with nothing chosen for you.",
        target: "step:flow",
        path: EDIT,
        enter: { "Send it through a flow": true },
      },
      {
        text: "Pick Build and check, or press Next. Its route shows, Development first, and where it goes after Development's part.",
        target: "step:flow",
        path: EDIT,
        enter: { "Which flow": "Build and check" },
      },
      {
        text: "It is a proposal: the hint says the Admin sees it when accepting, and can change it. Press Submit, or Next.",
        target: "button:Submit",
        path: EDIT,
        action: true,
      },
      at(
        "vcp-1200",
        "On VCP-1200, now Pending. Under the details, the Flow card: the route, Development's step selected; hover it: Pending. Development's Admin decides when accepting it (the next case). Edit it again and the Flow card is read-only: a flow can't be changed when editing (AV · 12).",
        "step:proposed-flow",
      ),
    ],
    name: "Choose a flow for your AV",
    demonstrates: "The initiator proposes one of the domain's flows in the AV form, before the AV is accepted.",
    conditions: "Eve as a user, editing her Draft VCP-1200 (Development). Development has its flows.",
    simulated: "Saved in the prototype only.",
    expected: "The Flow card with Build and check's route; after Submit, the AV Pending, with the flow shown as proposed.",
    task: "When Development is done with your AV, Quality Assurance should check it. Set that up.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.accept",
    start: "/added-values/vcp-1201",
    avs: [PROPOSED("flow-dev-qa", "Build and check")],
    steps: [
      at("vcp-1201", "Admin view, Development. Marvin's VCP-1201 is Pending. Under its details, the flow he chose when he submitted it: Build and check, proposed.", "step:proposed-flow"),
      press("vcp-1201", "Press Accept, or Next.", "button:Accept"),
      press(
        "vcp-1201",
        "The dialog asks two things: Multipart (AV · 10) and Flow. Flow opens on Marvin's choice, “Build and check (chosen by Marvin Ode)”, with its route and where it goes after Development. Keep it and press Confirm, or Next.",
        "button:Confirm",
      ),
      at(
        "vcp-1201",
        "Accepted: “After Development’s part it goes to Quality Assurance.” The Flow card under the details: Development, step 1, is selected (hover it: Accepted); then Quality Assurance.",
        "step:journey",
      ),
    ],
    name: "Accept onto the initiator's flow",
    demonstrates: "The accept dialog opens on the flow the initiator chose; the Admin keeps it and the journey starts.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201. Marvin chose Build and check.",
    simulated: "Accepting always succeeds. Build and check was in use from Submit, proposed; now it is under way on VCP-1201 (Admin · 05).",
    expected: "The dialog on Build and check; then the AV Accepted with its journey: Development now, Quality Assurance next.",
    task: "As an admin, accept Marvin's supplier scorecard the way he asked.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.elsewhere",
    start: "/added-values/vcp-1201",
    avs: [PROPOSED("flow-dev-design-first", "Design first")],
    steps: [
      at(
        "vcp-1201",
        "Admin view, Development. Marvin's VCP-1201 is Pending, and he chose Design first: a flow assigned to Development whose route starts at Product (decided 2 Dec 2026). The card has no words: the route, Product then Development, with Development, the AV's own step, selected (hover it: Pending). Development's Admin decides.",
        "step:proposed-flow",
      ),
      press("vcp-1201", "Press Accept, or Next.", "button:Accept"),
      press(
        "vcp-1201",
        "Flow opens on Design first, and says where the work goes: “It goes to Product first, whose Admin accepts it, assigns it and sets its dates.” Press Confirm, or Next.",
        "button:Confirm",
      ),
      at(
        "vcp-1201",
        "Accepted: “It goes to Product first”, with the new reference. The System copied it to Product, Pending, as moving on does. VCP-1201 is no step of the route: it tracks the flow, and is completed with it. Its Flow card selects Product, Pending, where the copy is. While the flow is under way it has no status buttons, only ⋮ (decided 7 Dec 2026), and the AV list gives it the flow's tag, as every AV of the flow.",
        "step:journey",
      ),
    ],
    name: "Accept onto a flow that starts at another domain",
    demonstrates: "A flow assigned to Development whose route starts at Product: the AV is copied to Product, Pending, and Development's AV tracks the flow.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201. Marvin chose Design first.",
    simulated: "Accepting always succeeds; the copy takes the next free reference.",
    expected: "VCP-1201 Accepted, tracking Design first, with no status buttons while the flow is under way; a Pending copy in Product at step 1.",
    task: "As an admin, accept Marvin's supplier scorecard onto a flow that has it designed first.",
  },
  {
    ...base,
    role: "user",
    id: "av-11-flows.flow-gone",
    start: "/added-values/vcp-1200/edit",
    /* Decided 7 Dec 2026: a flow AVs proposed or are on can't be deleted, but a Draft's choice doesn't count. Eve chose
       Quick check for her Draft; Development's Admin deleted it after, and her choice was cleared (Admin · 05). */
    avs: [
      {
        ...sample("vcp-1200"),
        status: "Draft",
        history: [{ actor: "Eve Kestrel", from: "Initial Creation", to: "Draft", when: "Yesterday" }],
        flowChoice: { flowId: "", name: "Quick check", by: "Eve Kestrel" },
      },
    ],
    steps: [
      {
        text: "Eve's Draft VCP-1200, open to edit. She chose Quick check when she saved it, and Development's Admin has deleted it since: a Draft doesn't make a flow in use (decided 7 Dec 2026). Her choice was cleared: Send it through a flow is still chosen, with no flow.",
        target: "step:flow",
        path: EDIT,
      },
      { text: "Press Submit, or Next.", target: "button:Submit", path: EDIT, action: true },
      {
        text: "Submit asks for one: “Choose a flow, or keep it in Development.” at Which flow, and a toast. Pick Build and check, or press Next.",
        target: "field:Which flow",
        path: EDIT,
        enter: { "Which flow": "Build and check" },
      },
      { text: "Its route shows, Development first. Press Submit, or Next.", target: "button:Submit", path: EDIT, action: true },
      at("vcp-1200", "Pending, with Build and check proposed under the details. Development's Admin decides when accepting it.", "step:proposed-flow"),
    ],
    name: "The flow a draft chose was deleted",
    demonstrates: "A Draft's choice doesn't keep a flow from being deleted: the Draft keeps Send it through a flow with none chosen, and Submit asks for one.",
    conditions: "Eve as a user, editing her Draft VCP-1200 (Development). She chose Quick check, which Development's Admin deleted after.",
    simulated: "Saved in the prototype only.",
    expected: "Send it through a flow, with no flow chosen; Submit blocked at Which flow until one is picked or the work kept in Development; then Pending with the new flow proposed.",
    task: "Send your draft for approval. Quality Assurance should check it after Development.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.multipart",
    start: "/added-values/vcp-1201",
    avs: [PROPOSED("flow-dev-qa", "Build and check", THREE_SETS)],
    steps: [
      press("vcp-1201", "Admin view. Marvin's VCP-1201 has three problem sets, and he chose Build and check. Press Accept, or Next.", "button:Accept"),
      {
        ...at("vcp-1201", "Tick Multipart Value, or press Next. Flow still says Build and check.", "button:Confirm"),
        enter: { "Multipart Value": true },
      },
      press(
        "vcp-1201",
        "Two questions, both answered. With both, each part goes through the flow on its own, along the same route (decided 2 Dec 2026). Press Confirm, or Next.",
        "button:Confirm",
      ),
      at("vcp-1201", "Accepted in three parts, “each going through Build and check”. The parent only tracks the parts: it has no journey of its own.", "step:multipart"),
      press("vcp-1201", "Open a part from its title, or press Next.", "button:Part 2:*"),
      { text: "The part's own Flow card: Development selected, then Quality Assurance.", target: "step:journey", path: "/added-values/*" },
    ],
    name: "Multipart onto a flow",
    demonstrates: "Accepting as multipart and onto a flow: each part goes through the flow; the parent tracks them.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201 with three problem sets. Marvin chose Build and check.",
    simulated: "Accepting always succeeds. Each part gets the next free reference; Build and check is in use on the three parts instead of the one proposal (Admin · 05).",
    expected: "Three parts, each with its own journey on Build and check; none on the parent.",
    task: "As an admin, accept the supplier scorecard split into its three problems, each checked by Quality Assurance.",
  },
  {
    ...base,
    role: "user",
    id: "av-11-flows.follow",
    start: `/added-values/${DESIGN_ID}`,
    avs: [DESIGN_DONE, DEV_NOW],
    steps: [
      at(
        DESIGN_ID,
        "VCP-1408, Product's Added Value, is Completed. Its Flow card selects Development, where the flow is now, not Product: a domain's part done is not the flow done.",
        "step:journey",
      ),
      {
        text: "The steps are plain, not links (decided 3 Dec 2026). Open Development's AV, VCP-1409, or press Next.",
        target: "step:journey",
        path: `/added-values/${DESIGN_ID}`,
        open: `/added-values/${DEV_ID}`,
      },
      at(DEV_ID, "VCP-1409, Development's: the same Flow card, Development selected. Every AV of the flow shows where the flow is now.", "step:journey"),
    ],
    name: "Follow an AV through its flow",
    demonstrates: "The Flow card from two of its visits: the same card on both, where the flow is now, and a domain's part done while the flow carries on.",
    conditions: "Eve as a user. VCP-1408 (Product, Completed) and VCP-1409 (Development, For review) are the same work on Build and test.",
    simulated: "Sample data only.",
    expected: "On VCP-1408 and on VCP-1409: the same Flow card, Development selected.",
    task: "Find out where the Drafts illustrations are now.",
  },
  {
    ...base,
    role: "admin",
    domain: "Product",
    id: "av-11-flows.move-on",
    start: `/added-values/${MOVE_DESIGN_ID}`,
    avs: [DESIGN_AT_REVIEW],
    steps: [
      at(
        MOVE_DESIGN_ID,
        "Admin view, Product. VCP-1405 is at Design review, Product's last step, and on Build in Development: Product, step 1 of 2, is selected on the Flow card.",
        "step:journey",
      ),
      press(MOVE_DESIGN_ID, "Press Move to Handoff, or Next.", "button:Move to Handoff"),
      {
        ...press(MOVE_DESIGN_ID, "The usual handoff (AV · 07). Add a demo link and press Handoff, or press Next.", "button:Handoff"),
        enter: DEMO_LINK,
      },
      at(
        MOVE_DESIGN_ID,
        "“Product’s part is completed. The flow carries on in Development, as “VCP-1211”.” Not the flow's last step, so no review of its own: VCP-1405 is Completed, and the Flow card now selects Development.",
        "step:journey",
      ),
      { text: "Open Development's AV, VCP-1211, or press Next.", target: "step:journey", path: `/added-values/${MOVE_DESIGN_ID}`, open: "/added-values/vcp-1211" },
      {
        text: "VCP-1211, the System's copy in Development: Pending, nobody assigned yet, until Development's Admin accepts it (the next case). The same Flow card, Development selected.",
        target: "step:journey",
        path: "/added-values/vcp-1211",
      },
    ],
    name: "Hand off a step: the flow moves on",
    demonstrates: "A step that isn't the flow's last: its handoff completes the domain's part and copies the AV to the next domain, Pending.",
    conditions: "Eve as Admin of Product, on VCP-1405 at Design review, step 1 of Build in Development (Product → Development).",
    simulated: "The copy gets the next free reference. A step in a domain the prototype doesn't run (Quality Assurance, Content…) is kept on the journey as Pending, with no AV page.",
    expected: "VCP-1405 Completed; a Pending copy in Development; every AV on the flow shows it at Development.",
    task: "As Product's admin, hand off the supplier onboarding designs. Development builds them next.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.accept-next",
    start: `/added-values/${MOVE_DEV_ID}`,
    avs: [DESIGN_HANDED_OFF, DEV_PENDING],
    steps: [
      at(MOVE_DEV_ID, "Admin view, Development. VCP-1406 came from Product along Build in Development: Pending, step 2 of 2, selected on the Flow card.", "step:journey"),
      press(MOVE_DEV_ID, "Press Accept, or Next.", "button:Accept"),
      press(
        MOVE_DEV_ID,
        "No flow question: the AV is on its flow already. No Multipart either: its parts would leave the route. Press Confirm, or Next.",
        "button:Confirm",
      ),
      at(MOVE_DEV_ID, "Accepted: on the Flow card, Development's step is Accepted. Assign it and set its dates in the details, as for any AV.", "step:journey"),
    ],
    name: "Accept the step a flow brings",
    demonstrates: "The next domain's Admin accepts the work the flow brought, with no flow or Multipart question.",
    conditions: "Eve as Admin of Development, on VCP-1406, the copy Product's handoff made.",
    simulated: "Accepting always succeeds.",
    expected: "VCP-1406 Accepted; the journey unchanged but for its status.",
    task: "As Development's admin, take on the supplier onboarding work Product handed over.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.complete",
    start: `/added-values/${MOVE_DEV_ID}`,
    avs: [DESIGN_HANDED_OFF, DEV_AT_LAST],
    steps: [
      at(MOVE_DEV_ID, "Admin view, Development. VCP-1406 is at Confirmed prod, Development's last step, and the last step of Build in Development.", "step:journey"),
      press(MOVE_DEV_ID, "Press Move to Handoff, or Next.", "button:Move to Handoff"),
      {
        ...press(MOVE_DEV_ID, "The flow's last step hands off for review, as any AV does (AV · 07). Add a demo link and press Handoff, or press Next.", "button:Handoff"),
        enter: DEMO_LINK,
      },
      at(MOVE_DEV_ID, "“VCP-1406” is ready for review. The flow is still in progress, at Development, until the review.", "step:journey"),
      press(MOVE_DEV_ID, "Alice Carter, the initiator, or an Admin reviews it. Press Accept, or Next.", "button:Accept"),
      press(MOVE_DEV_ID, "The review shows what was handed off. Press Accept in it, or Next.", "button:Accept"),
      at(
        MOVE_DEV_ID,
        "“It was the last step of Build in Development, so the flow is completed.” The Flow card: the last step selected; hover it: Completed.",
        "step:journey",
      ),
      { text: "Open Product's AV, or press Next.", target: "step:journey", path: `/added-values/${MOVE_DEV_ID}`, open: `/added-values/${MOVE_DESIGN_ID}` },
      at(MOVE_DESIGN_ID, "Product's AV says the same: the flow is completed, on every AV on it.", "step:journey"),
    ],
    name: "Complete the flow's last step",
    demonstrates: "The last step hands off for review; accepting the review completes the AV and the whole flow.",
    conditions: "Eve as Admin of Development, on VCP-1406 at Confirmed prod, the last step of Build in Development. Product's part is done.",
    simulated: "The review always succeeds.",
    expected: "VCP-1406 in Review, then Completed; Flow completed on VCP-1406 and VCP-1405.",
    task: "As Development's admin, hand off the supplier onboarding checklist and sign it off.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.stopped",
    start: `/added-values/${MOVE_DEV_ID}`,
    avs: [DESIGN_HANDED_OFF, DEV_PENDING],
    steps: [
      press(
        MOVE_DEV_ID,
        "Admin view, Development. VCP-1406 came from Product along Build in Development and waits, Pending. Development won't take it on: press Reject, or Next.",
        "button:Reject",
      ),
      {
        ...press(MOVE_DEV_ID, "The usual rejection (AV · 06). Pick a reason (Duplicate, say) and press Reject, or press Next.", "button:Reject"),
        enter: { "Rejection Reason": "Duplicate" },
      },
      at(
        MOVE_DEV_ID,
        "“…so Build in Development stops at Development.” The Flow card: Development selected; hover it: Rejected. The flow stopped there.",
        "step:journey",
      ),
      { text: "Open Product's AV, or press Next.", target: "step:journey", path: `/added-values/${MOVE_DEV_ID}`, open: `/added-values/${MOVE_DESIGN_ID}` },
      at(MOVE_DESIGN_ID, "On Product's AV: the same Flow card, Development selected; hover it: Rejected. Whoever did a step sees where it stopped.", "step:journey"),
    ],
    name: "Reject a step: the flow stops",
    demonstrates: "The next domain's Admin rejects the work the flow brought: the flow goes no further, on every AV on it.",
    conditions: "Eve as Admin of Development, on VCP-1406, the copy Product's handoff made.",
    simulated: "Moving VCP-1406 out of Rejected (⋮ → Move to Pending or Backlog) reopens it, and the flow goes on from there.",
    expected: "VCP-1406 Rejected; Flow stopped at Development on VCP-1406 and VCP-1405.",
    task: "As Development's admin, turn down the supplier onboarding work Product handed over: it duplicates another AV.",
  },
];

export const FLOW_JOURNEY_SCENARIO: ScenarioDef = {
  id: "av-11-flows",
  area: "AV",
  number: "11",
  name: "Send an AV through a flow",
  actor: "The initiator chooses; a domain's Admin decides when accepting; anyone follows the journey",
  goal: "Send an Added Value through several domains in turn, along one of its domain's flows, and see where it is.",
  doc: "scenarios/av-11-flows.md",
  status: "Implemented",
  cases: FLOW_JOURNEY_CASES,
};
