import { ADDED_VALUES, type AddedValue } from "@/data/added-values";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 05 Manage flows — the scenario doc is `scenarios/admin-05-flows.md`. V2 Handoff Flows (AV VCP-14289): an
 * admin manages the flows assigned to their domain; the super admin every domain's, and chooses the domains each new flow
 * is assigned to. Each step's stages can be customized (DS 4.0.0, 2 Dec 2026). A flow AVs use keeps its steps and can't be
 * deleted; its name can always change (DS 4.4.0, 7 Dec 2026). An admin's flow starts in their own domain; a super admin's
 * for one domain can start anywhere, and one for several domains is a copy each, starting there (DS 5.0.0, 8 Dec 2026).
 * Built from the design system's HandoffFlowsPage (HandoffFlowLibrary, HandoffFlowEditorModal, HandoffFlowStepsEditor,
 * HandoffFlowAVList, ConfirmDeleteModal).
 */

const FLOWS = "/flows";
const on = (text: string, target = "step:flows"): CaseStep => ({ text, target, path: FLOWS });
const press = (text: string, button: string): CaseStep => ({ text, target: `button:${button}`, path: FLOWS, action: true });

const admin = { status: "Implemented", testing: "Not tested", role: "admin", start: FLOWS, setup: undefined } as const;

const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;
const proposing = (id: string): AddedValue => {
  const av = sample(id);
  return { ...av, flowChoice: { flowId: "flow-design-dev", name: "Build in Development", by: av.initiators[0] } };
};
/**
 * Build in Development in use on 3 AVs: VCP-1206 on it (the sample data's, at Product), and two of Product's AVs that
 * proposed it and wait to be accepted, one Pending and one in the Backlog.
 */
const IN_USE: readonly AddedValue[] = [proposing("vcp-1202"), proposing("vcp-1210")];

export const FLOWS_CASES: readonly CaseDef[] = [
  {
    ...admin,
    id: "admin-05-flows.add",
    steps: [
      on("Admin view, Development: Handoff Flows sits in the rail after Task Log Trail (decided 2 Dec 2026). The card is the flows assigned to Development, each a name and its route."),
      press("Press Add Flow, or Next.", "Add Flow"),
      {
        text: "Add Flow: first the name. Type “Release check”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Release check" },
      },
      {
        text: "Then the Steps card: a First step and a Last step, with + between them to add more. You're Development's Admin, so the flow starts in Development: the First step is locked, “Your domain” (decided 8 Dec 2026). Choose Quality Assurance as the Last step, or press Next.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "Last step": "Quality Assurance" },
      },
      {
        text: "You can customize Development's step; Quality Assurance's Customize is greyed, and the line under Steps says why. Press Customize beside Development, or Next.",
        path: FLOWS,
        target: "button:Customize the stages of first step*",
        action: true,
      },
      {
        text: "“Stages in Development at this step”, each a box, ticked: Draft (the first step only), Pending, In Progress, its own, Handoff, Completed. Completed can't be unticked: the step ends there. Untick For QA and In QA: quality is checked at the next step. Or press Next.",
        path: FLOWS,
        target: "field:In QA",
        enter: { "For QA": false, "In QA": false },
      },
      press("Press Add Flow, or Next.", "Add Flow"),
      on("“Flow added”: “Release check” was added. It's last in Development's flows, Development → Quality Assurance."),
    ],
    name: "Add a flow",
    demonstrates: "Adding a flow as an Admin: the name, a route that starts in their own domain, and customizing that step.",
    conditions: "Eve as Admin of Development, on Handoff Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Release check in Development's flows: Development → Quality Assurance, with For QA and In QA left out at Development.",
    task: "Set up a route that sends Development's work to Quality Assurance.",
  },
  {
    ...admin,
    domain: "Product",
    id: "admin-05-flows.change",
    /* No AV on Build in Development, so its steps can change. */
    avs: [{ ...sample("vcp-1206"), journey: undefined }],
    steps: [
      on("Admin view, Product's flows. No AV uses Build in Development: its row says nothing about AVs."),
      {
        text: "Open ⋮ on Build in Development and press Edit, or press Next.",
        path: FLOWS,
        target: "button:Edit",
        action: true,
        first: ["button:Actions for Build in Development"],
      },
      {
        text: "No AV uses it, so all of it can change: the name, the steps and their stages. Press + to add a step before the last one, or press Next.",
        path: FLOWS,
        target: "button:Add a step before the last step",
        action: true,
      },
      {
        text: "Step 2 is new, and the Last step is still Development. Make Development step 2 and Quality Assurance the last, or press Next. A domain can't come twice in a row: try Development at both and it says so. Steps after the first can also be moved by the grip on their left.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "Step 2": "Development", "Last step": "Quality Assurance" },
      },
      press("Press Save Changes, or Next.", "Save Changes"),
      on("“Changes saved”: the route is Product → Development → Quality Assurance. ⋮ also has Duplicate: the same steps as a new flow, named “… (copy)”."),
    ],
    name: "Change a flow's steps",
    demonstrates: "Editing a flow no AV uses: adding a step before the last, and a domain that can't come twice in a row.",
    conditions: "Eve as Admin of Product, on Handoff Flows. No AV uses Build in Development.",
    simulated: "Saved in the prototype only.",
    expected: "Build in Development goes on to Quality Assurance.",
    task: "Make work built in Development go on to Quality Assurance.",
  },
  {
    ...admin,
    domain: "Product",
    id: "admin-05-flows.rename",
    avs: IN_USE,
    steps: [
      on("Admin view, Product's flows. Build in Development is in use on 3 AVs: one on it, two that proposed it and wait to be accepted. Drafts, and flows completed or stopped, don't count."),
      {
        text: "Open ⋮ on Build in Development and press Edit, or press Next.",
        path: FLOWS,
        target: "button:Edit",
        action: true,
        first: ["button:Actions for Build in Development"],
      },
      press("The Name can change; the Steps can't (decided 7 Dec 2026): the route is read-only under “It’s in use on 3 AVs, so its steps can’t change.” Press 3 AVs to see which, or Next.", "3 AVs"),
      on("The list: VCP-1206 under way, at Product, first; then VCP-1202 and VCP-1210, proposed. Each title opens that AV, and the line under it says how to take one off: Open an AV, then ⋮ → Remove from flow (Admin · 07).", "link:/added-values/vcp-1206"),
      {
        text: "Rename it “Build it in Development”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Build it in Development" },
      },
      press("Press Save Changes, or Next.", "Save Changes"),
      on("“Changes saved”: Build it in Development, the same route, still in use on 3 AVs. Their Flow cards and flow tags take the new name."),
    ],
    name: "Change a flow AVs use",
    demonstrates: "Editing a flow in use: the steps locked, the AVs that use it listed, and the name changed.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Build in Development is in use on 3 AVs: VCP-1206 on it, VCP-1202 (Pending) and VCP-1210 (Backlog) proposing it.",
    simulated: "Saved in the prototype only.",
    expected: "The flow is renamed; its steps stay as they were.",
    task: "Give the route your domain uses to have work built in Development a clearer name.",
  },
  {
    ...admin,
    domain: "Product",
    id: "admin-05-flows.delete",
    avs: IN_USE,
    steps: [
      on("Admin view, Product's flows. Build in Development is in use on 3 AVs; no AV uses Build and test."),
      {
        text: "Open ⋮ on Build in Development and press Delete, or press Next.",
        path: FLOWS,
        /* The menu's Delete also says "destructive action" to screen readers: match its start. */
        target: "button:Delete*",
        action: true,
        first: ["button:Actions for Build in Development"],
      },
      press("“You can’t delete this flow” (decided 7 Dec 2026): it's in use on 3 AVs; remove them from the flow, then delete it. Press 3 AVs to see which, or Next.", "3 AVs"),
      press("The same list as Edit's: each title opens the AV, where ⋮ → Remove from flow takes it off (Admin · 07). Nothing was deleted. Press Close, or Next.", "Close"),
      {
        text: "Now one no AV uses: open ⋮ on Build and test and press Delete, or press Next.",
        path: FLOWS,
        target: "button:Delete*",
        action: true,
        first: ["button:Actions for Build and test"],
      },
      press("“Delete this flow?” names it: it is no longer offered for new AVs, and it can't be undone. Press Delete, or Next.", "Delete"),
      on("“Flow deleted”. Focus is on ⋮ of the flow now in its place, so the keyboard carries on from there. A Draft that had chosen it keeps “Send it through a flow” with none chosen, and picks again on Submit."),
    ],
    name: "Delete a flow",
    demonstrates: "Deleting: refused for a flow in use, with the AVs that use it; asked, then done, for one no AV uses.",
    conditions: "Eve as Admin of Product, on Handoff Flows. Build in Development is in use on 3 AVs; Build and test on none.",
    simulated: "Deleted in the prototype only.",
    expected: "Build in Development stays, with the AVs that use it listed; Build and test is gone from the list and no longer offered.",
    task: "Remove the routes your domain no longer uses.",
  },
  {
    ...admin,
    role: "super-admin",
    id: "admin-05-flows.assign",
    steps: [
      on("Super Admin view: All flows, every domain's, each tagged with the domain it is assigned to. Handoff Flows sits in the rail before Contact List, where V2 had it."),
      {
        text: "Filter by assigned domain: choose Partners, or press Next. No flows are assigned to Partners, and the card says how to see every flow.",
        path: FLOWS,
        target: "step:flows",
        enter: { "Assigned domain": "Partners" },
      },
      { ...press("Set the filter back to All domains and press Add Flow, or press Next.", "Add Flow"), enter: { "Assigned domain": "All domains" } },
      {
        text: "Name it “Design, then build”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Design, then build" },
      },
      {
        text: "Then the domain it is for, under the name (decided 8 Dec 2026): only that domain's initiators and Admins can choose it for an AV. Choose Development in Assign to, or press Next. One domain fills the empty First step with it.",
        path: FLOWS,
        target: "field:Assign to",
        enter: { "Assign to": "Development" },
      },
      {
        text: "With one domain, its route can start at any domain (decided 2 Dec 2026). Make Product the First step and Development the Last, or press Next.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "First step": "Product", "Last step": "Development" },
      },
      {
        text: "A Super Admin can customize every step. Press Customize beside Product, or Next.",
        path: FLOWS,
        target: "button:Customize the stages of first step*",
        action: true,
      },
      {
        text: "Untick Design review: this step goes from In design straight to Handoff. Or press Next.",
        path: FLOWS,
        target: "field:Design review",
        enter: { "Design review": false },
      },
      press("Press Add Flow, or Next.", "Add Flow"),
      on("“Flow added”: “Design, then build” was added to Development. Its tag says Development while its route starts at Product: Development's AVs on it go to Product first."),
    ],
    name: "Add a flow for another domain",
    demonstrates: "The Super Admin's view: every domain's flows, the assigned-domain filter, assigning the flow to one domain, a route that starts elsewhere, and customizing any step.",
    conditions: "Eve as Super Admin, on Handoff Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Design, then build, assigned to Development: Product → Development, Design review left out at Product.",
    task: "Give Development a flow that has its work designed first.",
  },
  {
    ...admin,
    role: "super-admin",
    id: "admin-05-flows.assign-several",
    steps: [
      on("Super Admin view: All flows. A new flow can be for several domains at once (decided 8 Dec 2026): each gets its own copy, which starts in that domain, and its Admins can change their copy."),
      press("Press Add Flow, or Next.", "Add Flow"),
      {
        text: "Name it “Hand off to Development”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Hand off to Development" },
      },
      {
        text: "In Assign to, choose Product, Content and Governance, or press Next. Select all, pinned on top of the list, would choose every domain that can take it.",
        path: FLOWS,
        target: "field:Assign to",
        enter: { "Assign to": ["Product", "Content", "Governance"] },
      },
      {
        text: "With more than one, the First step says “Each assigned domain”, locked: each copy starts in its own domain and sets step 1's stages there once it's added. Choose Development as the Last step, or press Next.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "Last step": "Development" },
      },
      press("Under the Steps card, what Add saves: “Adds 3 flows, one in each domain”, Product → Development, Content → Development and Governance → Development. The button says it too. Press Add 3 Flows, or Next.", "Add 3 Flows"),
      on("“Flows added”: “Hand off to Development” was added to 3 domains. All flows lists the three, each tagged with its domain."),
    ],
    name: "Add a flow for several domains",
    demonstrates: "The Super Admin assigning a new flow to several domains: a copy each, starting in that domain, and what Add saves shown before it does.",
    conditions: "Eve as Super Admin, on Handoff Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Three flows called Hand off to Development, Product → Development, Content → Development and Governance → Development, each assigned to the domain it starts in.",
    task: "Give Product, Content and Governance each a route that sends their work to Development.",
  },
];

export const FLOWS_SCENARIO: ScenarioDef = {
  id: "admin-05-flows",
  area: "Admin",
  number: "05",
  name: "Manage flows",
  actor: "An Admin, for their domain; the Super Admin, for every domain",
  goal: "Keep the routes that send an Added Value through several domains right.",
  doc: "scenarios/admin-05-flows.md",
  status: "Implemented",
  cases: FLOWS_CASES,
};
