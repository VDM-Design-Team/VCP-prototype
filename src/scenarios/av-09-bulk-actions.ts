import { ADDED_VALUES, type AddedValue, type Journey } from "@/data/added-values";
import { FLOWS } from "@/data/flows";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * AV · 09 Bulk actions — the scenario doc is `scenarios/av-09-bulk-actions.md`, the
 * FigJam page is "AV · 09 Bulk actions". Select rows on an AV list; the bar
 * (DS #279) offers Status, Urgency, Type, Cycle and Delete; each choice opens a
 * confirmation, and Confirm changes every AV that can take it. The ones that
 * can't are named, with why, in "Added Values Failed to Update". The dialogs
 * make the page inert, the walk's card included, so those steps are answered in
 * the dialog and Next is pressed after. Status › Handoff opens DS
 * BulkActionHandoffModal, one page per Added Value, from whatever step it's on.
 */

const list = (path: string, text: string, target = "step:av-list"): CaseStep => ({ text, target, path });
/* The bar is DS AVListPage's, the toolbar "Bulk actions". */
const bar = (path: string, text: string): CaseStep => ({ text, target: "group:Bulk actions", path });
/* Steps Next does for you: tick rows, press a button (the bar's, a menu's or the dialog's), enter a dialog's fields. */
const tick = (path: string, text: string, ...refs: string[]): CaseStep => ({
  ...list(path, text),
  enter: Object.fromEntries(refs.map((ref) => [`Select ${ref}`, true])),
});
const press = (path: string, text: string, button: string): CaseStep => ({ text, target: `button:${button}`, path, action: true });

const base = { status: "Implemented", testing: "Not tested", setup: undefined } as const;

/* Bulk actions on flows (decided 7 Dec 2026, the Flows check, card 3; Figma VCP Pages - Flows, 08): the AVs the cases
   set up. References from vcp-1390 are kept free for them. */
const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;
const flow = (id: string) => FLOWS.find((f) => f.id === id)!;
const BUILD_AND_CHECK = flow("flow-dev-qa");
const DESIGN_REVIEW = flow("flow-dev-design");
const BUILD_IN_DEV = flow("flow-design-dev");
const DESIGN_FIRST = flow("flow-dev-design-first");
const proposing = (av: AddedValue, f: { id: string; name: string }): AddedValue => ({ ...av, flowChoice: { flowId: f.id, name: f.name, by: av.initiators[0] } });
const pending = (av: AddedValue): AddedValue => ({ ...av, status: "Pending", step: undefined, dateAccepted: undefined, handoff: undefined });
const on = (f: { id: string; name: string }, journey: Omit<Journey, "flowId" | "flowName">): Journey => ({ flowId: f.id, flowName: f.name, ...journey });
const seeded = (id: string, base: AddedValue, change: Partial<AddedValue>): AddedValue => ({
  ...base,
  id,
  ref: id.toUpperCase(),
  comments: [],
  ...change,
});

/* Figma 08: three Pending in Development, two with a flow their initiator chose. */
const FIGMA_08 = [proposing(sample("vcp-1201"), BUILD_AND_CHECK), proposing(pending(sample("vcp-1204")), DESIGN_REVIEW), pending(sample("vcp-1205"))];

/* Build in Development handed on to Development: Product's AV done, Development's copy Pending (it leaves out For QA and In QA). */
const STEP_PRODUCT = seeded("vcp-1390", sample("vcp-1206"), {
  status: "Completed",
  step: undefined,
  journey: on(BUILD_IN_DEV, { visits: [{ domain: "Product" }, { domain: "Development", av: "vcp-1391" }], viewed: 0, at: 1 }),
});
const STEP_DEV = seeded("vcp-1391", sample("vcp-1206"), {
  domain: "development",
  status: "Pending",
  step: undefined,
  assignees: [],
  history: [{ actor: "System", from: "Initial Creation", to: "Pending", when: "Today" }],
  journey: on(BUILD_IN_DEV, { visits: [{ domain: "Product", av: "vcp-1390" }, { domain: "Development" }], viewed: 1, at: 1 }),
});

/* Design first, started from Development: VCP-1392 tracks it from outside; Product's copy done; Development's step, the last, in Review. */
const DF_VISITS = [{ domain: "Product", av: "vcp-1393" }, { domain: "Development", av: "vcp-1394" }];
const TRACKING = seeded("vcp-1392", sample("vcp-1203"), {
  title: "Onboarding checklist for new suppliers",
  journey: on(DESIGN_FIRST, { visits: DF_VISITS, at: 1, initiator: "vcp-1392" }),
});
const DF_PRODUCT = seeded("vcp-1393", sample("vcp-1206"), {
  title: TRACKING.title,
  status: "Completed",
  step: undefined,
  journey: on(DESIGN_FIRST, { visits: DF_VISITS, viewed: 0, at: 1, initiator: "vcp-1392" }),
});
const DF_DEV = seeded("vcp-1394", sample("vcp-1207"), {
  title: TRACKING.title,
  journey: on(DESIGN_FIRST, { visits: DF_VISITS, viewed: 1, at: 1, initiator: "vcp-1392" }),
});

export const BULK_CASES: readonly CaseDef[] = [
  {
    ...base,
    id: "av-09-bulk-actions.urgency",
    role: "user",
    start: "/assigned",
    steps: [
      tick("/assigned", "Eve's Assigned list. Tick VCP-1204 and VCP-1205, or press Next.", "VCP-1204", "VCP-1205"),
      press("/assigned", "The bar appears under the table: 2 Selected (✕ clears), Status, Urgency, Type, Cycle, Delete. Open Urgency, or press Next.", "Urgency"),
      press("/assigned", "Choose High, or press Next.", "High"),
      press("/assigned", "\"Change Urgency for 2 Added Values\" shows the new value and the list. Press Confirm, or Next.", "Confirm"),
      list("/assigned", "Both read High; the toast says \"Urgency changed to High for 2 Added Values\". The selection clears."),
    ],
    name: "Change the urgency of several",
    demonstrates: "The basic bulk change: select, choose, confirm, toast.",
    conditions: "Eve (User) on Assigned, with three AVs.",
    simulated: "Urgency and Type always change.",
    expected: "The confirmation, then every selected AV at the new urgency and a toast; the bar goes.",
    task: "Two of your assigned Added Values just became more pressing. Mark both as High.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.accept-some-fail",
    role: "admin",
    start: "/manage",
    steps: [
      tick(
        "/manage",
        "Admin view, on Manage (Development, the admin's domain). Tick VCP-1200 and VCP-1201 (Pending) and VCP-1205 (Confirmed prod), or press Next.",
        "VCP-1200",
        "VCP-1201",
        "VCP-1205",
      ),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Pending Review opens a submenu (Figma's). Open it, or press Next.", "Pending Review"),
      press("/manage", "Choose Accept, or press Next.", "Accept"),
      press("/manage", "\"Accept 3 Pending Added Values\". All Development, so the dialog offers Multipart Value; leave it off. Press Confirm, or Next.", "Confirm"),
      list(
        "/manage",
        "Two are Accepted (the toast). VCP-1205 isn't Pending, so \"Added Values Failed to Update\" names it and why (Figma 1737:287581). Got it closes it.",
      ),
    ],
    name: "Accept several, some can't be",
    demonstrates: "A bulk change applies to the AVs that can take it and names the rest, with why.",
    conditions: "Eve as Admin on Manage, for Development; two Pending AVs and one at Confirmed prod.",
    simulated: "Pending Review's Accept fails for an AV that isn't Pending (kept: the choice says so; Figma draws no other rule).",
    expected: "A toast for the two accepted, and the failure summary for VCP-1205: \"It's Confirmed prod, not Pending.\"",
    task: "As an admin, accept the Added Values waiting for review in one go.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.reject-with-overrides",
    role: "admin",
    start: "/manage",
    steps: [
      tick("/manage", "Admin view, Development. Tick VCP-1200 and VCP-1201, both Pending, or press Next.", "VCP-1200", "VCP-1201"),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Open Pending Review, or press Next.", "Pending Review"),
      press("/manage", "Choose Reject, or press Next.", "Reject"),
      press("/manage", "A Rejection Reason is required. Press Confirm with none, or Next.", "Confirm"),
      {
        ...bar("/manage", "Refused: \"Select a rejection reason, or one for each Added Value.\" Pick one for all (Duplicate), or press Next."),
        enter: { "Rejection Reason": "Duplicate" },
      },
      press("/manage", "Open List of Added Values to give one AV its own reason, or press Next.", "List of Added Values"),
      {
        ...press("/manage", "Give VCP-1201 its own (Out of Scope) and press Confirm, or press Next.", "Confirm"),
        enter: { "Rejection reason for VCP-1201": "Out of Scope" },
      },
      list("/manage", "Both are Rejected, each with its reason, and gone from Manage (Archive → Rejected)."),
    ],
    name: "Reject several, one with its own reason",
    demonstrates: "One reason for all, overridden per AV where needed.",
    conditions: "Eve as Admin on Manage, for Development; two Pending AVs.",
    simulated: "Rejecting always succeeds for Pending AVs.",
    expected: "Each AV is Rejected with the bulk reason or its own; the toast confirms; they leave Manage.",
    task: "As an admin, reject both pending Added Values; one of them for a different reason.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.backlog-needs-feedback",
    role: "admin",
    start: "/manage",
    steps: [
      tick("/manage", "Admin view, Development. Tick VCP-1200 and VCP-1201, both Pending, or press Next.", "VCP-1200", "VCP-1201"),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Choose Backlog, or press Next.", "Backlog"),
      press(
        "/manage",
        "\"Move 2 Added Values to Backlog\" asks for Feedback, which is required (decided 13 Nov 2026). Press Confirm with it empty, or Next.",
        "Confirm",
      ),
      {
        ...press(
          "/manage",
          "Refused: \"Enter feedback, or some for each Added Value.\" under the field, and the cursor goes to it. Type feedback for all (\"Parked until next quarter's budget is set\") and press Confirm, or press Next. List of Added Values can give one AV its own; the bulk feedback covers every AV without one.",
          "Confirm",
        ),
        enter: { Feedback: "Parked until next quarter's budget is set" },
      },
      list("/manage", "Both are in the Backlog, each with its feedback as Remarks, and gone from Manage (Archive → Backlogs). The toast says \"Status changed to Backlog for 2 Added Values.\""),
    ],
    name: "Move several to the Backlog",
    demonstrates: "Bulk Backlog needs feedback too: one for all, or one for each Added Value.",
    conditions: "Eve as Admin on Manage, for Development; two Pending AVs.",
    simulated: "The move succeeds for every selected AV once each has feedback.",
    expected: "Confirm with no feedback is refused with \"Enter feedback, or some for each Added Value.\" and nothing moves. With feedback, each AV is in the Backlog with the bulk feedback or its own as Remarks; the toast confirms; they leave Manage.",
    task: "As an admin, park both pending Added Values in the backlog.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.common-steps",
    role: "user",
    start: "/assigned",
    steps: [
      tick(
        "/assigned",
        "Eve's Assigned list, across her domains (an admin's Manage shows one domain at a time, decided 10 Nov 2026). Tick VCP-1204 and VCP-1205, both Development, or press Next.",
        "VCP-1204",
        "VCP-1205",
      ),
      press("/assigned", "Open Status, or press Next.", "Status"),
      bar("/assigned", "Development's steps are there (For review … Confirmed prod), from Figma's list. Close it (Escape), then Next."),
      tick("/assigned", "Now also tick VCP-1206, a Product AV, or press Next.", "VCP-1206"),
      press("/assigned", "Open Status again, or press Next.", "Status"),
      bar("/assigned", "Only what all three share is left (Pending Review, In Progress, Review, Backlog); no domain's own steps (decided 9 Nov 2026). Close it, then Next."),
      press("/assigned", "A change one domain doesn't have: open Cycle, a searchable list, or press Next.", "Cycle"),
      press("/assigned", "Pick a cycle (C45), or press Next.", "C45 (10/11/2026 - 23/11/2026)"),
      press("/assigned", "Press Confirm, or Next.", "Confirm"),
      list("/assigned", "The Development AVs move to that cycle; VCP-1206 fails, named in \"Added Values Failed to Update\": \"Product Added Values have no Cycle.\""),
    ],
    name: "Mixed domains",
    demonstrates: "With AVs from two domains selected, the Status menu offers only the steps every one can take, and a change one domain doesn't have (Cycle, for Product) fails for that domain's AVs.",
    conditions: "Eve as a User on Assigned; two Development AVs and one Product AV.",
    simulated: "Product has no Cycle field (DetailCard leaves it out for Product).",
    expected: "Development's steps with two Development AVs; none of either domain's steps once a Product AV is in the selection. A cycle: a toast for the Development AVs, and the failure summary for the Product one.",
    task: "Move several Added Values to their next step together, then put them in the same cycle.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.accept-flows",
    role: "admin",
    start: "/manage",
    avs: FIGMA_08,
    steps: [
      tick(
        "/manage",
        "Admin view, Development. VCP-1201, VCP-1204 and VCP-1205 are Pending; Marvin chose Build and check for VCP-1201, Alice chose Design review for VCP-1204. Tick all three, or press Next.",
        "VCP-1201",
        "VCP-1204",
        "VCP-1205",
      ),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Open Pending Review, or press Next.", "Pending Review"),
      press("/manage", "Choose Accept, or press Next.", "Accept"),
      press(
        "/manage",
        "\"Accept 3 Pending Added Values\", with one line under Multipart (Figma 08): \"2 go onto the flow their initiator chose. To change a flow, or keep one in Development, accept that Added Value on its own.\" Press Confirm, or Next.",
        "Confirm",
      ),
      list(
        "/manage",
        "All three Accepted: \"Status changed to Accepted for 3 Added Values. 2 went onto the flow their initiator chose.\" VCP-1201 and VCP-1204 carry their flows' tags; VCP-1205 is on none.",
      ),
    ],
    name: "Accept several onto their proposed flows",
    demonstrates: "A bulk Accept puts each AV onto the flow its initiator chose, and says so before Confirm (Figma 08).",
    conditions: "Eve as Admin on Manage, for Development; three Pending AVs, two with a proposed flow.",
    simulated: "Accepting always succeeds for Pending AVs whose flow can take new AVs.",
    expected: "The dialog's flow line, then each AV Accepted: two on their proposed flows, one in Development only.",
    task: "As an admin, accept the three Added Values waiting for review in one go.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.accept-flow-off",
    role: "admin",
    start: "/manage",
    avs: [proposing(sample("vcp-1200"), BUILD_AND_CHECK), proposing(sample("vcp-1201"), DESIGN_REVIEW)],
    settings: { unavailableDomains: { "Quality Assurance": "flows-off" } },
    steps: [
      tick(
        "/manage",
        "Admin view, Development. Handoff Flows is off in Quality Assurance (set by this case). VCP-1200 proposes Build and check, through Quality Assurance; VCP-1201 proposes Design review. Tick both, or press Next.",
        "VCP-1200",
        "VCP-1201",
      ),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Open Pending Review, or press Next.", "Pending Review"),
      press("/manage", "Choose Accept, or press Next.", "Accept"),
      press(
        "/manage",
        "The line counts only the AV that can go onto its flow: \"1 goes onto the flow its initiator chose.\" Press Confirm, or Next.",
        "Confirm",
      ),
      list(
        "/manage",
        "VCP-1201 is Accepted onto Design review. VCP-1200 stays Pending: \"Added Values Failed to Update\" says its proposed flow can't take new AVs, as Handoff Flows is off in Quality Assurance, and to accept it on its own to choose another.",
      ),
    ],
    name: "A proposed flow that can't take new AVs",
    demonstrates: "A bulk Accept can't ask for another flow, so it leaves that AV out and says why.",
    conditions: "Eve as Admin on Manage, for Development; two Pending AVs with proposed flows, one through Quality Assurance, where Handoff Flows is off.",
    simulated: "Which domains are off is set by the case. Figma 08 draws no such case: leaving it out, with why, is the prototype's.",
    expected: "One AV Accepted onto its flow; the other named in the failure summary, still Pending.",
    task: "As an admin, accept both Added Values waiting for review.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.reject-step",
    role: "admin",
    start: "/manage",
    avs: [STEP_PRODUCT, STEP_DEV],
    steps: [
      tick(
        "/manage",
        "Admin view, Development. VCP-1391 is Pending: Build in Development brought it here from Product. VCP-1200 is Pending too. Tick both, or press Next.",
        "VCP-1391",
        "VCP-1200",
      ),
      press(
        "/manage",
        "Open Status, or press Next. Development's stages are listed without For QA and In QA: Build in Development leaves them out of its Development step.",
        "Status",
      ),
      press("/manage", "Open Pending Review, or press Next.", "Pending Review"),
      press("/manage", "Choose Reject, or press Next.", "Reject"),
      {
        ...press("/manage", "Pick a reason for both (Out of Scope) and press Confirm, or press Next.", "Confirm"),
        enter: { "Rejection Reason": "Out of Scope" },
      },
      list(
        "/manage",
        "Both Rejected: \"Status changed to Rejected for 2 Added Values. “Build in Development” stops at Development.\" Rejecting a step stops its flow, as it does on the AV's own page.",
      ),
      { text: "Open Product's AV of the flow, VCP-1390, or press Next.", path: "/manage", open: "/added-values/vcp-1390" },
      { text: "Its Flow card: stopped at Development.", target: "step:journey", path: "/added-values/vcp-1390" },
    ],
    name: "Reject a step: its flow stops",
    demonstrates: "A bulk Reject of a step a flow brought here stops the flow, and the menu offers only the stages the flow kept.",
    conditions: "Eve as Admin on Manage, for Development; VCP-1391 is Build in Development's Development step, Pending.",
    simulated: "Rejecting always succeeds for Pending AVs.",
    expected: "Both Rejected; the flow stopped at Development, on every AV of it.",
    task: "As an admin, reject both pending Added Values.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.complete-flow",
    role: "admin",
    start: "/manage",
    avs: [TRACKING, DF_PRODUCT, DF_DEV],
    steps: [
      tick(
        "/manage",
        "Admin view, Development. VCP-1392 started Design first from Development and follows it from outside its route; VCP-1203 is Accepted. Tick both, or press Next.",
        "VCP-1392",
        "VCP-1203",
      ),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Choose In Progress, or press Next.", "In Progress"),
      press("/manage", "Press Confirm, or Next.", "Confirm"),
      press(
        "/manage",
        "VCP-1203 is In Progress. VCP-1392 isn't moved: \"It follows “Design first” from outside its route: the flow's steps move it.\" (Figma 09: it has no status buttons either.) Press Got it, or Next.",
        "Got it",
      ),
      tick(
        "/manage",
        "VCP-1394 is Development's step of Design first, the last, in Review; VCP-1207 is in Review too. Tick both, or press Next.",
        "VCP-1394",
        "VCP-1207",
      ),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Open Review, or press Next.", "Review"),
      press("/manage", "Choose Accept, or press Next.", "Accept"),
      press("/manage", "Press Confirm, or Next.", "Confirm"),
      list(
        "/manage",
        "Both Completed: \"…It was the last step of “Design first”, so the flow is completed, and “VCP-1392” with it.\" VCP-1392 leaves Manage too.",
      ),
      { text: "Open VCP-1392, the AV that started the flow, or press Next.", path: "/manage", open: "/added-values/vcp-1392" },
      { text: "Completed with its flow: the Flow card shows the route done.", target: "step:journey", path: "/added-values/vcp-1392" },
    ],
    name: "Complete a flow's last step",
    demonstrates: "Review → Accept of a flow's last step completes the flow and the AV that started it; that AV can't be moved itself.",
    conditions: "Eve as Admin on Manage, for Development; Design first under way from VCP-1392, at its last step, VCP-1394, in Review.",
    simulated: "The moves always succeed for AVs in the right status.",
    expected: "VCP-1392 refused with why; then VCP-1394 and VCP-1207 Completed, the flow completed and VCP-1392 with it.",
    task: "As an admin, start VCP-1203 and the supplier checklist; then accept the two handed-off Added Values.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.delete",
    role: "user",
    start: "/assigned",
    steps: [
      tick("/assigned", "Eve's Assigned list. Tick VCP-1204 and VCP-1206, or press Next.", "VCP-1204", "VCP-1206"),
      press("/assigned", "Press Delete (red, at the end of the bar), or Next.", "Delete"),
      press("/assigned", "The delete confirmation lists every selected AV, one line each. Press Delete, or Next.", "Delete"),
      list("/assigned", "Both are gone; the toast says \"2 Added Values deleted.\" Figma's bar offers Delete to everyone, so there's no rule against it here."),
    ],
    name: "Delete several",
    demonstrates: "Bulk delete: one confirmation listing every title.",
    conditions: "Eve (User) on Assigned.",
    simulated: "Deleting always succeeds (Figma draws no rule for who may).",
    expected: "The delete confirmation with both titles, then both gone and a toast.",
    task: "Clear two of your assigned Added Values off the list.",
  },
  {
    ...base,
    id: "av-09-bulk-actions.handoff",
    role: "admin",
    start: "/manage",
    steps: [
      tick("/manage", "Admin view, on Manage. Tick VCP-1203 (Accepted), VCP-1204 (In QA) and VCP-1205 (Confirmed prod), or press Next. Handoff can skip steps: none of them has to be on the last one.", "VCP-1203", "VCP-1204", "VCP-1205"),
      press("/manage", "Open Status, or press Next.", "Status"),
      press("/manage", "Choose Handoff, or press Next.", "Handoff"),
      press(
        "/manage",
        "\"Handoff 3 Added Values\" (Figma's Bulk_Action_Handoff_Popup): one page each. Each needs a date (today) and something to review. VCP-1203's own file counts, so its page is complete. Go to the next one, or press Next.",
        "Next Added Value",
      ),
      {
        ...press("/manage", "VCP-1204 has no files: type a demo link, then go to the next one, or press Next.", "Next Added Value"),
        enter: { "Demo link 1": "https://staging.example.com/holiday-export" },
      },
      {
        ...list(
          "/manage",
          "VCP-1205 is late: the banner, and an Overdue Reason to pick. Its own file is what there is to review. Pick a reason, then Handoff (Development also has Publish), or press Next.",
          "button:Handoff",
        ),
        action: true,
        enter: { "Overdue Reason": "Dependencies" },
      },
      list("/manage", "\"Added Values updated\": Status changed to Review for 3 Added Values, all three now in Review."),
    ],
    name: "Hand off several",
    demonstrates: "Bulk Handoff (Figma Bulk_Action_Handoff_Popup): one page per Added Value, each with its own date, demo links or files, and a reason when late. Like the other moves, it can skip steps.",
    conditions: "Eve (Admin of Development) on Manage. Three Development AVs on different steps: Accepted, In QA, Confirmed prod.",
    simulated: "Nothing is uploaded; Publish does nothing more than Handoff.",
    expected: "VCP-1203, VCP-1204 and VCP-1205 in Review with a toast.",
    task: "Hand off three Added Values, whatever step they're on.",
  },
];

export const BULK_SCENARIO: ScenarioDef = {
  id: "av-09-bulk-actions",
  area: "AV",
  number: "09",
  name: "Bulk actions",
  actor: "All users (the same bar for everyone)",
  goal: "Change several Added Values at once: status, urgency, type, cycle, or delete them. On a flow, each does what its own action does.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=43-72",
  doc: "scenarios/av-09-bulk-actions.md",
  status: "Implemented",
  cases: BULK_CASES,
};
