import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 05 Manage flows — the scenario doc is `scenarios/admin-05-flows.md`. V2 Flows (AV VCP-14289): an admin
 * manages the flows assigned to their domain; the super admin every domain's, and chooses the domain each new flow is
 * assigned to. A route can start at any domain, and each step's stages can be customized (DS 4.0.0, 2 Dec 2026). Built
 * from the design system's FlowsPage (FlowLibrary, FlowEditorModal, FlowStepsEditor, ConfirmDeleteModal).
 */

const FLOWS = "/flows";
const on = (text: string, target = "step:flows"): CaseStep => ({ text, target, path: FLOWS });
const press = (text: string, button: string): CaseStep => ({ text, target: `button:${button}`, path: FLOWS, action: true });

const admin = { status: "Implemented", testing: "Not tested", role: "admin", start: FLOWS, setup: undefined } as const;

export const FLOWS_CASES: readonly CaseDef[] = [
  {
    ...admin,
    id: "admin-05-flows.add",
    steps: [
      on("Admin view, Development: Flows sits in the rail after Task Log Trail (decided 2 Dec 2026). The card is the flows assigned to Development, each a name and its route; Build and check is in use on 3 AVs."),
      press("Press Add Flow, or Next.", "Add Flow"),
      {
        text: "Add Flow: first the name. Type “Release check”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Release check" },
      },
      {
        text: "Then the Steps card: a First step and a Last step, one domain each, with + between them to add more. Choose Development first and Quality Assurance last, or press Next.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "First step": "Development", "Last step": "Quality Assurance" },
      },
      {
        text: "You're Development's Admin, so you can customize Development's step; Quality Assurance's Customize is greyed, and the line under Steps says why. Press Customize beside Development, or Next.",
        path: FLOWS,
        target: "button:Customize the stages of first step*",
        action: true,
      },
      {
        text: "Development's stages at this step: Draft (the first step only), Pending, In Progress, its own, Handoff, Completed. Untick For QA and In QA: quality is checked at the next step. Or press Next.",
        path: FLOWS,
        target: "field:In QA",
        enter: { "For QA": false, "In QA": false },
      },
      on("Under the boxes, what the step keeps: Draft → Pending → In Progress → For review → Ready for deploy → Confirmed prod → Handoff → Completed. Completed can't be left out. Below the card: “This flow will be created only in Development.”", "field:In QA"),
      press("Press Add Flow, or Next.", "Add Flow"),
      on("“Flow added”: Release check is last in Development's flows, Development → Quality Assurance."),
    ],
    name: "Add a flow",
    demonstrates: "Adding a flow as an Admin: the name, the First and Last step, customizing the own domain's step, and the flow kept to that domain.",
    conditions: "Eve as Admin of Development, on Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Release check in Development's flows: Development → Quality Assurance, with For QA and In QA left out at Development.",
    task: "Set up a route that sends Development's work to Quality Assurance.",
  },
  {
    ...admin,
    domain: "Design (BESA)",
    id: "admin-05-flows.change",
    steps: [
      on("Admin view, Design (BESA)'s flows. Build in Development is in use on 4 AVs."),
      {
        text: "Open ⋮ on Build in Development and press Edit, or press Next.",
        path: FLOWS,
        target: "button:Edit",
        action: true,
        first: ["button:Actions for Build in Development"],
      },
      {
        text: "Before anything changes, it says the AVs on it keep the route they started with; your change applies to AVs that choose it from now on (decided 2 Dec 2026). Press + to add a step before the last one, or press Next.",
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
      on("“Changes saved”: the route is Design (BESA) → Development → Quality Assurance, and it's still in use on 4 AVs, which carry on along the old route. ⋮ also has Duplicate: the same steps as a new flow, named “… (copy)”."),
    ],
    name: "Change a flow AVs are on",
    demonstrates: "Editing a flow in use: the warning, adding a step before the last, and AVs on it keeping their route.",
    conditions: "Eve as Admin of Design (BESA), on Flows. Build in Development has 4 AVs on it.",
    simulated: "Saved in the prototype only; the 4 AVs are counted, not listed.",
    expected: "Build in Development goes on to Quality Assurance for new AVs; the 4 on it keep the old route.",
    task: "Make work built in Development go on to Quality Assurance from now on.",
  },
  {
    ...admin,
    domain: "Design (BESA)",
    id: "admin-05-flows.delete",
    steps: [
      on("Admin view, Design (BESA)'s flows. Build in Development is in use on 4 AVs."),
      {
        text: "Open ⋮ on Build in Development and press Delete, or press Next.",
        path: FLOWS,
        /* The menu's Delete also says "destructive action" to screen readers: match its start. */
        target: "button:Delete*",
        action: true,
        first: ["button:Actions for Build in Development"],
      },
      press("“Delete this flow?” names it and what happens to the AVs on it: they keep their route and carry on; it's no longer offered for new AVs. It can't be undone. Press Delete, or Next.", "Delete"),
      on("“Flow deleted”, and the 4 AVs keep their route. Focus is on ⋮ of the flow now in its place, so the keyboard carries on from there."),
    ],
    name: "Delete a flow AVs are on",
    demonstrates: "Deleting a flow in use: what happens to its AVs, said before and after.",
    conditions: "Eve as Admin of Design (BESA), on Flows. Build in Development has 4 AVs on it.",
    simulated: "Deleted in the prototype only.",
    expected: "The flow is gone from the list and no longer offered; the AVs on it carry on.",
    task: "Remove a route your domain no longer uses.",
  },
  {
    ...admin,
    role: "super-admin",
    id: "admin-05-flows.assign",
    steps: [
      on("Super Admin view: All flows, every domain's, each tagged with the domain it is assigned to. Flows sits in the rail before Contact List, where V2 had it."),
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
        text: "A route can start at any domain (decided 2 Dec 2026). Choose Design (BESA) first and Development last, or press Next.",
        path: FLOWS,
        target: "field:Last step",
        enter: { "First step": "Design (BESA)", "Last step": "Development" },
      },
      {
        text: "A Super Admin can customize every step. Press Customize beside Design (BESA), or Next.",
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
      {
        text: "Last, the domain it is for: only that domain's initiators and Admins can choose it for an AV. Choose Development, or press Next.",
        path: FLOWS,
        target: "field:Assign to",
        enter: { "Assign to": "Development" },
      },
      press("Press Add Flow, or Next.", "Add Flow"),
      on("“Flow added”: “Design, then build” was added to Development. Its tag says Development while its route starts at Design (BESA): Development's AVs on it go to Design first."),
    ],
    name: "Add a flow for another domain",
    demonstrates: "The Super Admin's view: every domain's flows, the assigned-domain filter, a route that starts elsewhere, customizing any step, and assigning the flow.",
    conditions: "Eve as Super Admin, on Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Design, then build, assigned to Development: Design (BESA) → Development, Design review left out at Design (BESA).",
    task: "Give Development a flow that has its work designed first.",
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
