import { ADDED_VALUES, VIEWER, type AddedValue, type Journey } from "@/data/added-values";
import { FLOWS } from "@/data/flows";
import { DOMAIN_LIST } from "@/data/settings";
import type { SettingsSetup } from "@/components/settings-store";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 07 Flows off, inactive or in use — the scenario doc is `scenarios/admin-07-flows-off.md`, the FigJam page is
 * "Admin · 07 Flows off, inactive or in use" (approved 7 Dec 2026), from the Figma design (VCP Pages - Flows, page Flows,
 * section 2273:9387, final 7 Dec 2026). A flow through a domain where Flows is off, or that is inactive, can't take new
 * AVs; a flow AVs use keeps its steps and can't be deleted, until an Admin removes them from it (⋮ → Remove from flow);
 * a flow under way waits at an inactive domain. DS 4.4.0 (#519–#525).
 *
 * The prototype has no Domain settings page yet (Admin · 06 is drawn, not built), so each case sets which domains are
 * off or inactive (decided 7 Dec 2026): Flows is off in Quality Assurance, and Marketing is inactive, as Figma draws it.
 */

const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;
const page = (id: string) => `/added-values/${id}`;
const FLOWS_PAGE = "/flows";

/* Product's flows, as Figma 01 draws them. Build in Development is the samples' own. */
const BUILD_TEST_REVIEW = {
  id: "flow-design-build-test-review",
  name: "Build, test, then final review",
  steps: ["Product", "Development", "Quality Assurance", "Product"],
};
const MARKETING_FIRST = { id: "flow-design-marketing-first", name: "Marketing first", steps: ["Product", "Marketing", "Product"] };
const TEST_BEFORE_RELEASE = { id: "flow-design-test-before-release", name: "Test before release", steps: ["Product", "Quality Assurance"] };
const BUILD_IN_DEV = FLOWS.find((f) => f.id === "flow-design-dev")!;
const others = FLOWS.filter((f) => (f.owner ?? f.steps[0]) !== "Product");

const SETTINGS: SettingsSetup = {
  flows: [...others, BUILD_TEST_REVIEW, MARKETING_FIRST, BUILD_IN_DEV, TEST_BEFORE_RELEASE],
  unavailableDomains: { "Quality Assurance": "flows-off", Marketing: "inactive" },
  domains: [...DOMAIN_LIST, { id: "marketing", label: "Marketing" }],
};
/* Figma 03b: none of Product's flows can take new AVs. */
const NONE_CAN: SettingsSetup = { ...SETTINGS, flows: [...others, BUILD_TEST_REVIEW, MARKETING_FIRST, TEST_BEFORE_RELEASE] };

/* The AVs that use Product's flows (references kept free for new AVs). */
const work = (id: string, title: string, base: AddedValue, change: Partial<AddedValue>): AddedValue => ({
  ...base,
  id,
  ref: id.toUpperCase(),
  title,
  comments: [],
  links: [],
  ...change,
});
const done = { status: "Completed", step: undefined } as const;
/* The initiator proposed the flow, so they are its initiator too. */
const proposing = (flow: { id: string; name: string }, by = "Alice Carter") => ({
  initiators: [by],
  flowChoice: { flowId: flow.id, name: flow.name, by },
});
const on = (flow: { id: string; name: string }, journey: Omit<Journey, "flowId" | "flowName">): Journey => ({
  flowId: flow.id,
  flowName: flow.name,
  ...journey,
});

/* Build, test, then final review, in use on 3 AVs: one under way, at Development; two proposed. */
const BTR_PRODUCT_ID = "vcp-1380";
const BTR_DEV_ID = "vcp-1381";
const BTR_PRODUCT = work(BTR_PRODUCT_ID, "Supplier risk flags on the planning page", sample("vcp-1206"), {
  ...done,
  history: [{ actor: "Maya Bennett", from: "Design review", to: "Completed", when: "Last week" }],
  journey: on(BUILD_TEST_REVIEW, {
    visits: [{ domain: "Product" }, { domain: "Development", av: BTR_DEV_ID }, { domain: "Quality Assurance" }, { domain: "Product" }],
    viewed: 0,
    at: 1,
  }),
});
const BTR_DEV = work(BTR_DEV_ID, BTR_PRODUCT.title, sample("vcp-1205"), {
  status: "In Progress",
  step: "for-review",
  history: [{ actor: "Jack Morgan", from: "In Progress", to: "For review", when: "Yesterday" }],
  journey: on(BUILD_TEST_REVIEW, {
    visits: [{ domain: "Product", av: BTR_PRODUCT_ID }, { domain: "Development" }, { domain: "Quality Assurance" }, { domain: "Product" }],
    viewed: 1,
    at: 1,
  }),
});
const BTR_PENDING_ID = "vcp-1382";
const BTR_PENDING = work(BTR_PENDING_ID, "Bulk export for the budget page", sample("vcp-1202"), proposing(BUILD_TEST_REVIEW));
const BTR_BACKLOG = work("vcp-1383", "Keyboard shortcuts for the Gantt chart", sample("vcp-1210"), proposing(BUILD_TEST_REVIEW));

/* Marketing first, in use on 1 AV: Product's part done, the flow waiting at Marketing. */
const MKT_WAITING = work("vcp-1384", "Launch page for the supplier portal", sample("vcp-1206"), {
  ...done,
  history: [{ actor: "Maya Bennett", from: "Design review", to: "Completed", when: "3 days ago" }],
  journey: on(MARKETING_FIRST, { visits: [{ domain: "Product" }, { domain: "Marketing", status: "Pending" }, { domain: "Product" }], viewed: 0, at: 1 }),
});

/** Product's flows as Figma 01 has them: two that can't take new AVs, three of the four in use. */
const PRODUCT_AVS: readonly AddedValue[] = [BTR_PRODUCT, BTR_DEV, BTR_PENDING, BTR_BACKLOG, MKT_WAITING];

/* Marketing first proposed before Marketing turned inactive (Figma 04). */
const MKT_PROPOSED_ID = "vcp-1385";
const MKT_PROPOSED = work(MKT_PROPOSED_ID, "Release notes page for VCP", sample("vcp-1202"), proposing(MARKETING_FIRST));

/* Product's step of Marketing first, at its last stage (Figma 06). */
const MKT_AT_PRODUCT_ID = "vcp-1386";
const MKT_AT_PRODUCT = work(MKT_AT_PRODUCT_ID, "Banner copy for the spring campaign", sample("vcp-1206"), {
  journey: on(MARKETING_FIRST, { visits: [{ domain: "Product" }, { domain: "Marketing" }, { domain: "Product" }], viewed: 0, at: 0 }),
});

/* Eve's own Draft in Product (Figma 03). */
const DRAFT_ID = "vcp-1387";
const DRAFT = work(DRAFT_ID, "Clearer labels on the supplier page", sample("vcp-1202"), {
  status: "Draft",
  initiators: [VIEWER.name],
  history: [{ actor: VIEWER.name, from: "Initial Creation", to: "Draft", when: "Yesterday" }],
});

/* Build in Development in use on 23 AVs (Figma 02f): the samples' VCP-1206 on it, and 22 that proposed it. */
const MANY_TITLES = [
  "Holiday overlap warning",
  "Cycle summary email",
  "Supplier contact card",
  "Budget alerts by domain",
  "Archive search by tag",
  "Faster Gantt scrolling",
  "Comment mentions in the inbox",
  "Planning list column picker",
  "Due-date reminders",
  "Read-only share link",
  "Team capacity chart",
  "Export the task log as CSV",
  "Bulk tag editor",
  "Empty state for Assigned",
  "Status colours in dark mode",
  "Saved views for Manage",
  "Attachment previews",
  "Supplier onboarding emails",
  "Weekly digest for admins",
  "Quarter budget summary",
  "Clearer reject reasons",
  "Notification settings page",
];
const MANY: readonly AddedValue[] = MANY_TITLES.map((title, i) =>
  work(`vcp-${1350 + i}`, title, sample(i % 3 === 2 ? "vcp-1210" : "vcp-1202"), proposing(BUILD_IN_DEV)),
);

const at = (id: string, text: string, target?: string): CaseStep => ({ text, target, path: page(id) });
const press = (id: string, text: string, target: string): CaseStep => ({ ...at(id, text, target), action: true });
const onFlows = (text: string, target = "step:flows"): CaseStep => ({ text, target, path: FLOWS_PAGE });
const pressOnFlows = (text: string, target: string, first?: readonly string[]): CaseStep => ({
  text,
  target,
  path: FLOWS_PAGE,
  action: true,
  ...(first && { first }),
});
const EDIT = "/added-values/*/edit";
const DEMO_LINK = { "Demo link 1": "https://www.figma.com/file/spring-campaign" };

const base = { status: "Implemented", testing: "Not tested", setup: undefined, settings: SETTINGS } as const;
const admin = { ...base, role: "admin", domain: "Product" } as const;

export const FLOWS_OFF_CASES: readonly CaseDef[] = [
  {
    ...admin,
    id: "admin-07-flows-off.cant-take",
    start: FLOWS_PAGE,
    avs: PRODUCT_AVS,
    steps: [
      onFlows(
        "Admin view, Product's flows. Handoff Flows is off in Quality Assurance, and Marketing is inactive (set by this case: the prototype has no Domain settings page yet).",
      ),
      onFlows(
        "Build, test, then final review and Test before release go through Quality Assurance; Marketing first through Marketing. Each is tagged “Can’t take new AVs”, with one line under its route saying why (decided 7 Dec 2026).",
      ),
      onFlows(
        "Nothing is hidden or greyed: each keeps its place, its ⋯ and every action. The AVs already under way on them still finish the route; one at Marketing waits there until Marketing is active again.",
      ),
    ],
    name: "A flow that can't take new AVs",
    demonstrates: "The Handoff Flows page tags a flow through a domain where Handoff Flows is off, or that is inactive, and says why.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Handoff Flows is off in Quality Assurance; Marketing is inactive.",
    simulated: "Which domains are off or inactive is set by the case.",
    expected: "Three of Product's four flows tagged “Can’t take new AVs”, each with its reason; Build in Development as before.",
    task: "Find out which of Product's routes can't be used for new work right now, and why.",
  },
  {
    ...base,
    role: "user",
    domain: "Product",
    id: "admin-07-flows-off.choose",
    start: `${page(DRAFT_ID)}/edit`,
    avs: [...PRODUCT_AVS, DRAFT],
    steps: [
      {
        text: "Eve's Draft VCP-1387 in Product, open to edit. Choose Send it through a flow on the Flow card, or press Next.",
        target: "step:flow",
        path: EDIT,
        enter: { "Send it through a flow": true },
      },
      {
        text: "Open Which flow: three of Product's flows are listed as “(can’t take new AVs)” and can't be chosen. No reason: users don't see domain settings. Pick Build in Development, or press Next.",
        target: "field:Which flow",
        path: EDIT,
        enter: { "Which flow": "Build in Development" },
      },
      { text: "Press Submit, or Next.", target: "button:Submit", path: EDIT, action: true },
      at(DRAFT_ID, "Pending, with Build in Development proposed. Product's Admin decides when accepting it.", "step:proposed-flow"),
    ],
    name: "Choose a flow when some can't take new AVs",
    demonstrates: "The AV form lists the flows that can't take new AVs, but won't let them be chosen.",
    conditions: "Eve as a user, editing her Draft VCP-1387 (Product). Handoff Flows is off in Quality Assurance; Marketing is inactive.",
    simulated: "Saved in the prototype only.",
    expected: "Only Build in Development can be chosen; the AV is submitted with it proposed.",
    task: "Send your Draft for approval, built in Development once Product is done.",
  },
  {
    ...base,
    role: "user",
    domain: "Product",
    settings: NONE_CAN,
    id: "admin-07-flows-off.none-can",
    start: `${page(DRAFT_ID)}/edit`,
    avs: [...PRODUCT_AVS, DRAFT],
    steps: [
      {
        text: "Eve's Draft VCP-1387 in Product. None of Product's flows can take new AVs: Send it through a flow is off, Keep it in Product is chosen, and one line says why.",
        target: "step:flow",
        path: EDIT,
      },
      { text: "Submit still works. Press Submit, or Next.", target: "button:Submit", path: EDIT, action: true },
      at(DRAFT_ID, "Pending in Product, with no flow: Product's Admin accepts it as any AV."),
    ],
    name: "None of the domain's flows can take new AVs",
    demonstrates: "When every flow of the domain can't take new AVs, the choice is off and the AV stays in the domain.",
    conditions: "Eve as a user, editing her Draft VCP-1387 (Product). Each of Product's flows goes through Quality Assurance (Handoff Flows off) or Marketing (inactive).",
    simulated: "Saved in the prototype only.",
    expected: "Send it through a flow off, with its line; the Draft submitted without a flow.",
    task: "Send your Draft for approval.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.accept",
    start: page(MKT_PROPOSED_ID),
    avs: [...PRODUCT_AVS, MKT_PROPOSED],
    steps: [
      at(MKT_PROPOSED_ID, "Admin view, Product. Alice's VCP-1385 is Pending; she chose Marketing first, and Marketing has been made inactive since.", "step:proposed-flow"),
      press(MKT_PROPOSED_ID, "Press Accept, or Next.", "button:Accept"),
      {
        ...at(
          MKT_PROPOSED_ID,
          "The dialog opens on her choice with the error already showing: “Marketing first can’t take new AVs: Marketing is inactive. Choose another flow, or keep it in Product.” Confirm waits for another. Pick Build in Development, or press Next.",
          "field:Which flow",
        ),
        enter: { "Which flow": "Build in Development" },
      },
      press(MKT_PROPOSED_ID, "Press Confirm, or Next.", "button:Confirm"),
      at(MKT_PROPOSED_ID, "Accepted on Build in Development: “After Product’s part it goes to Development.”", "step:journey"),
    ],
    name: "Accept when the proposed flow can't take new AVs",
    demonstrates: "The accept dialog opens on a proposal that can't be used any more, with the error showing, and waits for another choice.",
    conditions: "Eve as Admin of Product, on Alice's Pending VCP-1385. Alice chose Marketing first; Marketing is inactive.",
    simulated: "Accepting always succeeds once a usable choice is made.",
    expected: "The error under Which flow at once; Confirm blocked until another flow or Keep it in Product.",
    task: "As Product's admin, accept Alice's release notes page.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.remove",
    start: FLOWS_PAGE,
    avs: PRODUCT_AVS,
    steps: [
      onFlows("Admin view, Product's flows. Build, test, then final review is in use on 3 AVs."),
      pressOnFlows("Open ⋯ on it and press Edit, or press Next.", "button:Edit", ["button:Actions for Build, test, then final review"]),
      pressOnFlows("The name can change; the steps can't: “It’s in use on 3 AVs, so its steps can’t change.” Press 3 AVs, or Next.", "button:3 AVs"),
      pressOnFlows(
        "VCP-1380 under way, at Development, first; then VCP-1382 and VCP-1383, proposed. “Open an AV, then ⋮ → Remove from flow.” Open VCP-1380, Product's AV of it, or press Next.",
        `link:${page(BTR_PRODUCT_ID)}`,
      ),
      press(BTR_PRODUCT_ID, "Product's AV: Completed, Product's part done; its Flow card selects Development. Open ⋮, or press Next.", "step:av-menu"),
      press(BTR_PRODUCT_ID, "Remove from flow, after Edit: only Product's Admins and Super Admins get it, on Product's AV, while the flow is live. Press it, or Next.", "button:Remove from flow"),
      press(
        BTR_PRODUCT_ID,
        "In red, as it can't be undone: removing it ends the flow; each AV stays where it is, in Product and in Development, as an ordinary AV. Press Remove from flow, or Next.",
        "button:Remove from flow",
      ),
      at(BTR_PRODUCT_ID, "“Removed from the flow”. The Flow card is gone; VCP-1381 stays In Progress in Development, without its Flow card or flow tag."),
      { text: "Open Handoff Flows, or press Next.", path: page(BTR_PRODUCT_ID), open: FLOWS_PAGE },
      onFlows("Build, test, then final review is in use on 2 AVs now: the two that proposed it."),
    ],
    name: "Remove an AV from a flow under way",
    demonstrates: "A flow in use keeps its steps; the list leads to the AV, where ⋮ → Remove from flow ends the flow for every AV of it.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Build, test, then final review is under way on VCP-1380 (Product, done) and VCP-1381 (Development), and proposed by VCP-1382 and VCP-1383.",
    simulated: "Removed in the prototype only.",
    expected: "The flow ended; both AVs where they were, without the flow; In use on 2 AVs.",
    task: "Product wants to change the steps of “Build, test, then final review”. Free it up.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.remove-proposed",
    start: page(BTR_PENDING_ID),
    avs: PRODUCT_AVS,
    steps: [
      at(BTR_PENDING_ID, "Admin view, Product. VCP-1382 is Pending, and Alice proposed Build, test, then final review for it.", "step:proposed-flow"),
      press(BTR_PENDING_ID, "Open ⋮, or press Next.", "step:av-menu"),
      press(BTR_PENDING_ID, "Press Remove from flow, or Next.", "button:Remove from flow"),
      press(
        BTR_PENDING_ID,
        "In blue: only the proposal is cleared. It stays Pending in Product, and a flow can still be chosen when it's accepted. Press Remove from flow, or Next.",
        "button:Remove from flow",
      ),
      at(BTR_PENDING_ID, "“Removed from the flow”. Still Pending, with no proposed flow under the details."),
    ],
    name: "Remove a proposed flow",
    demonstrates: "Remove from flow on an AV not accepted yet clears its proposal, in blue.",
    conditions: "Eve as Admin of Product, on VCP-1382, Pending, proposing Build, test, then final review.",
    simulated: "Removed in the prototype only.",
    expected: "The proposal cleared; the AV Pending; the flow in use on one AV fewer.",
    task: "Take the proposed route off the budget export, so it can be decided when it's accepted.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.delete",
    start: FLOWS_PAGE,
    avs: [...PRODUCT_AVS, ...MANY],
    steps: [
      onFlows("Admin view, Product's flows. Build in Development is in use on 23 AVs."),
      pressOnFlows("Open ⋯ on it and press Delete, or press Next.", "button:Delete*", ["button:Actions for Build in Development"]),
      pressOnFlows("“You can’t delete this flow”: it's in use on 23 AVs. Press 23 AVs, or Next.", "button:23 AVs"),
      pressOnFlows("A long list shows five at a time: VCP-1206, under way, first. Press Next page, or Next.", "button:Next page"),
      pressOnFlows("The next five, all proposed. Close is the one way out: nothing was deleted. Press Close, or Next.", "button:Close"),
    ],
    name: "Delete a flow in use on many AVs",
    demonstrates: "Delete is refused for a flow in use; the AVs that use it are listed five at a time.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Build in Development is in use on 23 AVs.",
    simulated: "Sample data only.",
    expected: "“You can’t delete this flow” with the paged list; the flow stays.",
    task: "Remove “Build in Development” from Product's flows.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.edit",
    start: FLOWS_PAGE,
    avs: PRODUCT_AVS,
    steps: [
      onFlows("Admin view, Product's flows. No AV uses Test before release; it can't take new AVs, as Handoff Flows is off in Quality Assurance."),
      pressOnFlows("Open ⋯ on it and press Edit, or press Next.", "button:Edit", ["button:Actions for Test before release"]),
      {
        text: "Edit Flow as usual. The Last step keeps Quality Assurance, with a warning: Handoff Flows is off there. Its list shows Quality Assurance (Handoff Flows is off) and Marketing (inactive), and neither can be chosen for a step.",
        target: "field:Last step",
        path: FLOWS_PAGE,
      },
      pressOnFlows("Saving still works. Press Save Changes, or Next.", "button:Save Changes"),
      onFlows("“Changes saved”. Test before release can't take new AVs until its Quality Assurance step goes, or Handoff Flows is on there again."),
    ],
    name: "Edit a flow through a domain that's off",
    demonstrates: "A flow no AV uses can be edited; a step whose domain has Handoff Flows off warns, and off or inactive domains can't be chosen.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Handoff Flows is off in Quality Assurance; Marketing is inactive.",
    simulated: "Saved in the prototype only.",
    expected: "The warning on the Quality Assurance step; saving allowed; the flow still tagged.",
    task: "Check why “Test before release” can't be used, and what you can change.",
  },
  {
    ...admin,
    id: "admin-07-flows-off.waits",
    start: page(MKT_AT_PRODUCT_ID),
    avs: [MKT_AT_PRODUCT],
    steps: [
      at(MKT_AT_PRODUCT_ID, "Admin view, Product. VCP-1386 is at Design review, Product's step of Marketing first. Marketing, the next step, is inactive.", "step:journey"),
      press(MKT_AT_PRODUCT_ID, "Press Move to Handoff, or Next.", "button:Move to Handoff"),
      {
        ...press(
          MKT_AT_PRODUCT_ID,
          "A warning first: Marketing is inactive, so the AV waits there as Pending until it is active again. The handoff still goes. Add a demo link and press Handoff, or press Next.",
          "button:Handoff",
        ),
        enter: DEMO_LINK,
      },
      at(
        MKT_AT_PRODUCT_ID,
        "Product's part is completed. On the Flow card, Marketing is selected, and one line under the steps: “Marketing is inactive. The flow waits there until it is active again.” Hover or focus Marketing: Pending, in the callout.",
        "step:journey",
      ),
      { text: "Open Archive → Completed in the sidebar, or press Next.", path: page(MKT_AT_PRODUCT_ID), open: "/archive/completed" },
      { text: "VCP-1386's row carries its flow: “2/3 · Waiting”.", target: "step:av-list", path: "/archive/completed" },
    ],
    name: "The flow waits at an inactive domain",
    demonstrates: "A handoff to an inactive next step goes, with a warning first; the flow waits there, and the Flow card and tag say so.",
    conditions: "Eve as Admin of Product, on VCP-1386 at Design review, step 1 of Marketing first (Product → Marketing → Product). Marketing is inactive.",
    simulated: "Marketing's AVs aren't in the prototype: its step is kept on the journey, Pending.",
    expected: "VCP-1386 Completed; the flow at Marketing, waiting; the tag “2/3 · Waiting”.",
    task: "As Product's admin, hand off the spring campaign banner copy.",
  },
];

export const FLOWS_OFF_SCENARIO: ScenarioDef = {
  id: "admin-07-flows-off",
  area: "Admin",
  number: "07",
  name: "Handoff Flows off, inactive or in use",
  actor: "An Admin of the flow's domain; the initiator choosing a flow",
  goal: "Keep work moving when a flow can't take new AVs, waits at an inactive domain, or is in use and has to change.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=200-82",
  doc: "scenarios/admin-07-flows-off.md",
  status: "Implemented",
  cases: FLOWS_OFF_CASES,
};
