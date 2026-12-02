import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 05 Manage flows — the scenario doc is `scenarios/admin-05-flows.md`. V2 Flows (AV VCP-14289): an admin
 * manages the flows that start at their domain; the super admin every domain's, and can create one flow for several
 * starting domains at once. Built from the design system's FlowsPage (FlowLibrary, FlowEditorModal,
 * ConfirmDeleteModal). No FigJam page yet.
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
      on("Admin view, Development: Flows sits in the rail after Task Log Trail (decided 2 Dec 2026). The card is Development's flows, each a name and its route; Build and check is in use on 3 AVs."),
      press("Press Add Flow, or Next.", "Add Flow"),
      {
        text: "Add Flow: a name, Development locked as step 1 (a flow starts at its own domain), then the domains after it. Type “Release check”, or press Next.",
        path: FLOWS,
        target: "field:Name",
        enter: { Name: "Release check" },
      },
      {
        text: "Choose Quality Assurance as the next domain and press Add step, or press Next. The last step is never offered again: a domain can come back later, never twice in a row.",
        path: FLOWS,
        target: "button:Add step",
        action: true,
        enter: { "Domain to add": "Quality Assurance" },
      },
      press("The preview reads Development → Quality Assurance. Press Add Flow, or Next.", "Add Flow"),
      on("“Flow added”: Release check is last in Development's flows, with its route."),
    ],
    name: "Add a flow",
    demonstrates: "Adding a flow: a name, the owner fixed as step 1, the steps after it and a preview of the route.",
    conditions: "Eve as Admin of Development, on Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Release check in Development's flows: Development → Quality Assurance.",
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
        text: "Before anything changes, it says the AVs on it keep the route they started with; your change applies to AVs that choose it from now on (decided 2 Dec 2026). Add Quality Assurance after Development, or press Next.",
        path: FLOWS,
        target: "button:Add step",
        action: true,
        enter: { "Domain to add": "Quality Assurance" },
      },
      press("Press Save Changes, or Next.", "Save Changes"),
      on("“Changes saved”: the route is Design (BESA) → Development → Quality Assurance, and it's still in use on 4 AVs, which carry on along the old route. ⋮ also has Duplicate: the same route as a new flow, named “… (copy)”."),
    ],
    name: "Change a flow AVs are on",
    demonstrates: "Editing a flow in use: the warning, and AVs on it keeping their route.",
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
    id: "admin-05-flows.several-domains",
    steps: [
      on("Super Admin view: All flows, every domain's, each with the domain it belongs to. Flows sits in the rail before Contact List, where V2 had it."),
      {
        text: "Filter by owning domain: choose Partners, or press Next. No flows start there, and the card says how to see every flow.",
        path: FLOWS,
        target: "step:flows",
        enter: { "Owning domain": "Partners" },
      },
      { ...press("Set the filter back to All domains and press Add Flow, or press Next.", "Add Flow"), enter: { "Owning domain": "All domains" } },
      {
        text: "Add Flow: the Super Admin chooses where it starts. Tick Create for several starting domains, or press Next.",
        path: FLOWS,
        target: "field:Create for several starting domains",
        enter: { "Create for several starting domains": true },
      },
      {
        text: "Name it “Final review”, tick Content and Quality Assurance, then choose Development as the next step and press Add step. Or press Next.",
        path: FLOWS,
        target: "button:Add step",
        action: true,
        enter: { Name: "Final review", Content: true, "Quality Assurance": true, "Domain to add": "Development" },
      },
      {
        text: "The preview: Will create 2 flows, one per starting domain. Tick Development as a starting domain too, or press Next.",
        path: FLOWS,
        target: "field:Development",
        enter: { Development: true },
      },
      {
        text: "Development can't start this route: its next step is Development too. V2 skipped it without saying; here it's named and Create is blocked. Untick it, or press Next.",
        path: FLOWS,
        target: "field:Development",
        enter: { Development: false },
      },
      press("Press Create 2 Flows, or Next.", "Create 2 Flows"),
      on("“2 flows added”: Final review now starts at Content and at Quality Assurance, each its own flow with its own owner."),
    ],
    name: "One flow for several domains",
    demonstrates: "The Super Admin's view: every domain's flows, the owner filter, and creating one flow per starting domain.",
    conditions: "Eve as Super Admin, on Flows.",
    simulated: "Saved in the prototype only.",
    expected: "Two flows named Final review, Content → Development and Quality Assurance → Development; Development refused as a start.",
    task: "Give Content and Quality Assurance the same route to Development.",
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
