import { ADDED_VALUES, type AddedValue } from "@/data/added-values";
import { THREE_SETS } from "./av-10-multipart";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * AV · 11 Send an AV through a flow — the scenario doc is `scenarios/av-11-flows.md`. V2 Flows (AV VCP-14289): the
 * initiator can choose one of the domain's flows in the AV form (DS `FlowChoice`, the card); the Admin's accept dialog
 * opens on that choice and decides (`AcceptPendingAVModal`'s `flow`); an AV on a flow shows its journey under its
 * details (`FlowJourney`). Admin · 05 manages the flows themselves. No FigJam page yet.
 */

const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;

/** Marvin's Pending supplier scorecard, with what he chose when he submitted it. */
const PROPOSED = (flowId: string, name: string, av: AddedValue = sample("vcp-1201")): AddedValue => ({
  ...av,
  flowChoice: { flowId, name, by: "Marvin Ode" },
});

/* A piece of work that went through Design (BESA) and is now in Development, on "Build and test" (references kept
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
    visits: [{ domain: "Design (BESA)" }, { domain: "Development", av: DEV_ID }, { domain: "Quality Assurance" }],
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
    visits: [{ domain: "Design (BESA)", av: DESIGN_ID }, { domain: "Development" }, { domain: "Quality Assurance" }],
    viewed: 1,
    at: 1,
  },
};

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
    steps: [
      {
        text: "Eve's Pending VCP-1200, open to edit. Under the description is the Flow card: it starts on Keep it in Development, so nothing is routed unless someone chooses to.",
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
        "Back on VCP-1200, still Pending: “Changes saved”. Under the details, the Flow card: “Proposed by Eve Kestrel”, Development's Admin decides when accepting it (the next case), and the route.",
        "step:proposed-flow",
      ),
    ],
    name: "Choose a flow for your AV",
    demonstrates: "The initiator proposes one of the domain's flows in the AV form, before the AV is accepted.",
    conditions: "Eve as a user, editing her Pending VCP-1200 (Development). Development has two flows.",
    simulated: "Saved in the prototype only.",
    expected: "The Flow card with Build and check's route; after Submit, the AV still Pending, with the flow shown as proposed.",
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
        "Accepted: “After Development’s part it goes to Quality Assurance.” The Flow card under the details: Development is step 1, Now here and You're viewing this; Quality Assurance is not reached yet.",
        "step:journey",
      ),
    ],
    name: "Accept onto the initiator's flow",
    demonstrates: "The accept dialog opens on the flow the initiator chose; the Admin keeps it and the journey starts.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201. Marvin chose Build and check.",
    simulated: "Accepting always succeeds. Build and check counts one more AV on it (Admin · 05).",
    expected: "The dialog on Build and check; then the AV Accepted with its journey: Development now, Quality Assurance next.",
    task: "As an admin, accept Marvin's supplier scorecard the way he asked.",
  },
  {
    ...base,
    role: "admin",
    id: "av-11-flows.flow-gone",
    start: "/added-values/vcp-1201",
    avs: [PROPOSED("flow-dev-quick", "Quick check")],
    steps: [
      press("vcp-1201", "Admin view. Marvin's VCP-1201 is Pending; he chose a flow called Quick check. Press Accept, or Next.", "button:Accept"),
      press(
        "vcp-1201",
        "Development has deleted Quick check since. Nothing is chosen in its place: a warning names it, and Send it through a flow stays chosen. Press Confirm, or Next.",
        "button:Confirm",
      ),
      {
        ...at("vcp-1201", "Nothing was accepted: “Choose a flow, or keep it in Development.” at Which flow, where the cursor is. Pick Design review, or press Next.", "field:Which flow"),
        enter: { "Which flow": "Design review" },
      },
      press("vcp-1201", "Its route reads Development → Design (BESA) → Development. Press Confirm, or Next.", "button:Confirm"),
      at("vcp-1201", "Accepted on Design review: three visits, Development twice, each a step of its own. Development is Now here.", "step:journey"),
    ],
    name: "The chosen flow has gone",
    demonstrates: "When the initiator's flow is no longer offered, the dialog says so and lets the Admin decide, rather than routing or keeping the AV silently.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201. Marvin chose Quick check, which was deleted after.",
    simulated: "Accepting always succeeds once a choice is made.",
    expected: "A warning naming Quick check; Confirm blocked until a flow is picked or the work kept in Development.",
    task: "As an admin, accept Marvin's supplier scorecard. It should be checked by Design before Development finishes it.",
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
      { text: "The part's own journey: Development, Now here, then Quality Assurance.", target: "step:journey", path: "/added-values/*" },
    ],
    name: "Multipart onto a flow",
    demonstrates: "Accepting as multipart and onto a flow: each part goes through the flow; the parent tracks them.",
    conditions: "Eve as Admin of Development, on Marvin's Pending VCP-1201 with three problem sets. Marvin chose Build and check.",
    simulated: "Accepting always succeeds. Each part gets the next free reference, and Build and check counts three more AVs.",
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
        "VCP-1408, Design (BESA)'s Added Value, is Completed. Its Flow card: “Design (BESA)’s part is completed. The flow carries on in Development.” A domain's part done is not the flow done.",
        "step:journey",
      ),
      press(DESIGN_ID, "Step 2, Development, is Now here, with its own assignee, dates and points. Open it from its name, or press Next.", `link:/added-values/${DEV_ID}`),
      at(DEV_ID, "VCP-1409, Development's: You're viewing this and Now here are the same step. Step 1's name goes back to Design's AV; Quality Assurance is not reached yet.", "step:journey"),
    ],
    name: "Follow an AV through its flow",
    demonstrates: "The journey card from two of its visits: which one you are viewing, where the flow is now, and a domain's part done while the flow carries on.",
    conditions: "Eve as a user. VCP-1408 (Design, Completed) and VCP-1409 (Development, For review) are the same work on Build and test.",
    simulated: "Sample data only.",
    expected: "On VCP-1408: its part completed, the flow in Development. On VCP-1409: viewing and now here on the same step.",
    task: "Find out where the Drafts illustrations are now, and who is working on them.",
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
