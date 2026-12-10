import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 08 Project Managers — the scenario doc is `scenarios/admin-08-project-managers.md`, the FigJam page is "Admin · 08
 * Project Managers" (approved 9 Dec 2026), from the Figma design (VCP Pages - Flows → Accounts Page, section 2394:2471, screens
 * 01–11, final 9 Dec 2026). VCP v2, DS 6.4.0 (#561), 6.6.0 (#571) and 6.7.0 (#576). A Super Admin makes a user a Project
 * Manager in Accounts and picks the projects they manage; the Permissions page sets what every Project Manager can do; a Project
 * Manager has Manage, with only their projects' AVs and the bulk choices the rights allow.
 */

const ACCOUNTS = "/accounts";
const PERMISSIONS = "/permissions";
const MANAGE = "/manage";

const on = (path: string, text: string, target: string): CaseStep => ({ text, target, path });
const press = (path: string, text: string, button: string): CaseStep => ({ text, target: `button:${button}`, path, action: true });
const accounts = (text: string): CaseStep => on(ACCOUNTS, text, "step:accounts");
const inDialog = (text: string, target: string): CaseStep => on(ACCOUNTS, text, target);
const list = (text: string): CaseStep => on(MANAGE, text, "step:av-list");
const tick = (text: string, ...refs: string[]): CaseStep => ({ ...list(text), enter: Object.fromEntries(refs.map((ref) => [`Select ${ref}`, true])) });

const base = { status: "Implemented", testing: "Not tested", setup: undefined } as const;

/* The switch Figma 06 turns off, named by its right and its column. */
const MOVE_STAGES = "Move stages without being assigned, or skip one Project Manager";

export const PROJECT_MANAGER_CASES: readonly CaseDef[] = [
  {
    ...base,
    id: "admin-08-project-managers.make",
    role: "super-admin",
    start: ACCOUNTS,
    steps: [
      accounts(
        "Super Admin view: Accounts, with a new column, Project Manager: the projects each one manages. John Mason Smith manages VCP and OfferPump, Marvin Ode WHU; it's empty for everyone else (Figma 07).",
      ),
      press(ACCOUNTS, "Press Edit on Alice Carter, or Next.", "Edit Alice Carter"),
      {
        ...inDialog(
          "Her account. Under Domain Access & Admin Rights: Project Manager, “Admin rights on the Added Values of the projects they manage.”, off for everyone until a Super Admin turns it on (Figma 01). Switch it on, or press Next.",
          "field:Project Manager",
        ),
        enter: { "Project Manager": true },
      },
      press(
        ACCOUNTS,
        "Projects they manage appears, from the Super Admin's Projects list. Its helper says where they count: the domains Alice can open, Product and Development (Figma 02). Press Submit before choosing one, or Next.",
        "Submit",
      ),
      {
        ...inDialog(
          "Blocked: “Choose at least one project.” under the field, focus on it, and the Missing input toast (Figma 04). Choose VCP and WHU, or press Next.",
          "field:Projects they manage",
        ),
        enter: { "Projects they manage": ["VCP", "WHU"] },
      },
      press(ACCOUNTS, "Each project is a tag with ✕ (Figma 03). Press Submit, or Next.", "Submit"),
      accounts("“Changes saved”. Alice's row reads VCP and WHU in the Project Manager column. What she can do there is the Permissions page's."),
    ],
    name: "Make someone a Project Manager",
    demonstrates: "The Project Manager switch and Projects they manage in Edit User, Submit blocked with no project, and the Accounts list's new column (Figma 01–04, 07).",
    conditions: "Eve as Super Admin on Accounts. Alice Carter is a User in Development and Product, not a Project Manager.",
    simulated: "Saving always succeeds.",
    expected: "Submit with the switch on and no project is blocked, with the field's error and the Missing input toast; with VCP and WHU it saves, and the column shows them.",
    task: "Let Alice Carter run the VCP and WHU projects' Added Values.",
  },
  {
    ...base,
    id: "admin-08-project-managers.add",
    role: "super-admin",
    start: ACCOUNTS,
    steps: [
      press(ACCOUNTS, "Press Add Account, or Next.", "Add Account"),
      {
        ...inDialog("“Add New User”. Fill in who they are and tick Access to Product, or press Next.", "field:Name"),
        enter: { Status: "Pending", Name: "Sam Lee", Email: "sam.lee@example.com", Proficiency: "Mid", "Product access": true },
      },
      {
        ...inDialog(
          "The same Project Manager switch, under the domain table, with the same rule (Figma 08). Switch it on and choose OfferPump, or press Next.",
          "field:Projects they manage",
        ),
        enter: { "Project Manager": true, "Projects they manage": ["OfferPump"] },
      },
      press(ACCOUNTS, "The helper names Product, the one domain Sam can open. Press Submit, or Next.", "Submit"),
      accounts("“Account added”. Sam Lee is on the list, with OfferPump in the Project Manager column."),
    ],
    name: "Add a new user as a Project Manager",
    demonstrates: "Add New User has the same switch and projects as Edit User (Figma 08).",
    conditions: "Eve as Super Admin on Accounts.",
    simulated: "Saving always succeeds.",
    expected: "Sam Lee is added, Pending, in Product, managing OfferPump.",
    task: "Add Sam Lee to Product, to run the OfferPump project's Added Values.",
  },
  {
    ...base,
    id: "admin-08-project-managers.admin-too",
    role: "super-admin",
    start: ACCOUNTS,
    steps: [
      press(ACCOUNTS, "Press Edit on Marvin Ode, a Project Manager of WHU, or Next.", "Edit Marvin Ode"),
      inDialog(
        "He is a User in Product and Development. The helper under Projects they manage: “In the domains Marvin Ode can open: Product and Development.”",
        "field:Projects they manage",
      ),
      {
        ...inDialog("Tick Admin on Product, or press Next.", "field:Projects they manage"),
        enter: { "Product admin": true },
      },
      inDialog(
        "Admin wins (Figma 09): the helper follows the ticks. “In the domains Marvin Ode can open as a User: Development. In Product Marvin Ode is an Admin, which already covers every AV there.” His projects add rights only where he is a User.",
        "field:Projects they manage",
      ),
      press(ACCOUNTS, "Press Submit, or Next.", "Submit"),
      accounts("“Changes saved”. He stays a Project Manager of WHU: it counts in Development."),
    ],
    name: "A Project Manager who is also an Admin",
    demonstrates: "Admin wins: where someone is an Admin they already have every right on every AV, and the helper says where the projects count (Figma 09).",
    conditions: "Eve as Super Admin on Accounts. Marvin Ode manages WHU, as a User in Product and Development.",
    simulated: "Saving always succeeds.",
    expected: "The helper changes as Admin is ticked; Marvin is saved as Product's Admin, still managing WHU.",
    task: "Make Marvin Ode an Admin of Product, and check what his projects still give him.",
  },
  {
    ...base,
    id: "admin-08-project-managers.permissions",
    role: "super-admin",
    start: PERMISSIONS,
    steps: [
      on(
        PERMISSIONS,
        "Super Admin view: Permissions, under Accounts in the rail (Figma 05). Ten rights in five groups, one set for every Project Manager. Admins have each one Always. At first all are on but Delete AVs.",
        "step:permissions",
      ),
      {
        ...on(PERMISSIONS, "Switch off “Move stages without being assigned, or skip one”, or press Next.", "step:permissions"),
        enter: { [MOVE_STAGES]: false },
      },
      press(PERMISSIONS, "Nothing changes yet: the save bar says “1 unsaved change” (Figma 06). Press Accounts in the sidebar, or Next.", "Accounts"),
      press(PERMISSIONS, "The system's leave question, as on Domain settings: Confirm would drop the change. Press Cancel, or Next.", "Cancel"),
      press(PERMISSIONS, "Still here, with the change. Press Save Changes, or Next.", "Save Changes"),
      on(PERMISSIONS, "“Changes saved”, for every Project Manager at once. Who is one, and for which projects, stays in Accounts.", "step:permissions"),
      press(PERMISSIONS, "Switch View as to Project Manager, or press Next: Permissions is the Super Admin's, so the Dashboard opens.", "Project Manager"),
      press("/", "Press Manage in the sidebar, or Next.", "Manage"),
      tick("A Project Manager's Manage. Tick VCP-1203 and VCP-1204, or press Next.", "VCP-1203", "VCP-1204"),
      press(MANAGE, "Open Status, or press Next.", "Status"),
      list(
        "Only the moves a saved right still allows: Pending Review (Accept or reject pending AVs), Review (Accept or reject a handoff) and Backlog. In Progress and the domain's own steps went with “Move stages”.",
      ),
    ],
    name: "Set what Project Managers can do",
    demonstrates: "The Permissions page: switches that wait for Save Changes, the save bar's count, the leave question, and a saved right reaching every Project Manager's bulk bar (Figma 05, 06, 11).",
    conditions: "Eve as Super Admin on Permissions, with the default rights. Then as a Project Manager of VCP and OfferPump, in Development.",
    simulated: "Saving always succeeds.",
    expected: "Move stages is saved off; the Project Manager's Status menu keeps Pending Review, Review and Backlog only.",
    task: "Stop Project Managers moving their projects' Added Values through the stages; leave the rest as it is.",
  },
  {
    ...base,
    id: "admin-08-project-managers.manage",
    role: "project-manager",
    start: MANAGE,
    steps: [
      list(
        "Project Manager view, in Development: a User's rail plus Manage, after Kanban Board. Holiday Registry stays; Handoff Flows, Planning and the Admins' other pages don't come (Figma 10).",
      ),
      list(
        "Manage lists only the AVs of the projects Eve manages, in the domain she is in, and the subtitle names them: “Only the Added Values of the projects you manage: VCP and OfferPump.” WHU's and NT's aren't here.",
      ),
      tick("Tick VCP-1200 and VCP-1201, both Pending, or press Next.", "VCP-1200", "VCP-1201"),
      {
        ...on(MANAGE, "The bar holds only what the rights allow: Status, Urgency, Type and Cycle. Delete AVs is off at first, so there is no Delete (Figma 11).", "group:Bulk actions"),
      },
      press(MANAGE, "Open Status, or press Next.", "Status"),
      press(MANAGE, "Open Pending Review, or press Next.", "Pending Review"),
      press(MANAGE, "Choose Accept, or press Next.", "Accept"),
      press(MANAGE, "“Accept 2 Pending Added Values”, as an Admin's. Press Confirm, or Next.", "Confirm"),
      list("Both are Accepted (the toast), as “Accept or reject pending AVs” allows."),
    ],
    name: "Manage your projects' Added Values",
    demonstrates: "A Project Manager's rail and Manage: only their projects' AVs, the subtitle naming them, and a bulk bar with only what the rights allow (Figma 10, 11).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, a User in Development, with the default rights.",
    simulated: "Accepting always succeeds.",
    expected: "Ten AVs of VCP and OfferPump; Status, Urgency, Type and Cycle in the bar, no Delete; both Pending AVs accepted.",
    task: "Accept the two Added Values waiting in your projects.",
  },
  {
    ...base,
    id: "admin-08-project-managers.no-projects",
    role: "project-manager",
    start: MANAGE,
    settings: { myProjects: [] },
    steps: [
      list(
        "A Project Manager whose last project was deleted from the Projects list stays one, with none (decided 9 Dec 2026): Manage stays in the rail and says “You don’t manage any projects yet.”, over the table's empty state.",
      ),
    ],
    name: "A Project Manager with no projects",
    demonstrates: "A Project Manager left with no projects keeps Manage, empty (FigJam Admin · 08; DS Note · 10).",
    conditions: "Eve as a Project Manager whose projects were all deleted from the Projects list.",
    simulated: "Her projects start empty, as if the Super Admin had deleted them.",
    expected: "Manage is in the rail; its subtitle says she manages none, and the table is empty. The Accounts column would be empty too, and her next Edit User Submit asks for a project.",
    task: "Check which Added Values you manage.",
  },
];

export const PROJECT_MANAGERS_SCENARIO: ScenarioDef = {
  id: "admin-08-project-managers",
  area: "Admin",
  number: "08",
  name: "Project Managers",
  actor: "Super Admin, Project Manager",
  goal: "Let someone run their projects' Added Values without making them an Admin, and set what they can do.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=301-414",
  doc: "scenarios/admin-08-project-managers.md",
  status: "Implemented",
  cases: PROJECT_MANAGER_CASES,
};
