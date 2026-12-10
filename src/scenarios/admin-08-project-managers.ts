import { ADDED_VALUES, type AddedValue } from "@/data/added-values";
import { FLOWS } from "@/data/flows";
import type { AppNotification } from "@/data/notifications";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 08 Project Managers — the scenario doc is `scenarios/admin-08-project-managers.md`, the FigJam page is "Admin · 08
 * Project Managers" (approved 9 Dec 2026), from the Figma design (VCP Pages - Flows → Accounts Page, section 2394:2471, screens
 * 01–11, final 9 Dec 2026). VCP v2, DS 6.4.0 (#561), 6.6.0 (#571) and 6.7.0 (#576). A Super Admin makes a user a Project
 * Manager in Accounts and picks the projects they manage; the Permissions page sets what every Project Manager can do; a Project
 * Manager has Manage, with only their projects' AVs and the bulk choices the rights allow. DS 6.8.0 (#579): on an AV of a project
 * they manage, a Project Manager gets the Admin page with only what the rights allow (decided 9 Dec 2026, Figma Note · 12). DS
 * 6.10.0 (#583): without Choose or change an AV's Handoff Flow, bulk Accept's line says only where the AVs go, and an AV whose proposed
 * flow can't take it is accepted and kept in its domain, as on its own (decided 10 Dec 2026, Figma Note · 11). On the Kanban Board, a
 * Project Manager has an Admin's moves on their projects' cards, by right (decided 10 Dec 2026, Figma Note · 13), and an Admin's
 * notifications about their projects' AVs reach them by right too (decided 9 and 10 Dec 2026, Figma Note · 14).
 */

const ACCOUNTS = "/accounts";
const PERMISSIONS = "/permissions";
const MANAGE = "/manage";
const KANBAN = "/kanban";
const av = (id: string) => `/added-values/${id}`;

const on = (path: string, text: string, target: string): CaseStep => ({ text, target, path });
const press = (path: string, text: string, button: string): CaseStep => ({ text, target: `button:${button}`, path, action: true });
const accounts = (text: string): CaseStep => on(ACCOUNTS, text, "step:accounts");
const inDialog = (text: string, target: string): CaseStep => on(ACCOUNTS, text, target);
const list = (text: string): CaseStep => on(MANAGE, text, "step:av-list");
const tick = (text: string, ...refs: string[]): CaseStep => ({ ...list(text), enter: Object.fromEntries(refs.map((ref) => [`Select ${ref}`, true])) });

const base = { status: "Implemented", testing: "Not tested", setup: undefined } as const;

/* The Kanban Board (Note · 13): a step on the board, one in its open menu (no outline, it covers the board), and a drop with its keys. */
const board = (text: string): CaseStep => on(KANBAN, text, "step:kanban");
const inMenu = (text: string): CaseStep => ({ text, path: KANBAN });
const drop = (text: string, card: string, column: string): CaseStep => ({ ...board(text), drop: { row: card, on: column } });

/* The bell (Note · 14), on Manage: the bell itself, a step in its open popover, and the inbox its footer opens. */
const bell = (text: string): CaseStep => on(MANAGE, text, "step:bell");
const inBell = (text: string): CaseStep => ({ text, path: MANAGE });
const BELL = "button:Notifications*";
/* What an Admin would be told about Development's AVs today, on top of Eve's own samples: a Pending AV and a handoff on her projects,
   then, without a red dot, how a review ended and a move to the Backlog; and Maya's completed AV, which is WHU's. */
const ADMIN_NOTICES: readonly AppNotification[] = [
  { id: "pm-pending", kind: "pending", actor: "Marvin Ode", avId: "vcp-1201", time: "Just now", on: "2026-11-05", unread: true },
  { id: "pm-handoff", kind: "handoff", actor: "Lena Novak", avId: "vcp-1111", time: "a few minutes ago", on: "2026-11-05", unread: true },
  { id: "pm-completed", kind: "completed", actor: "Lena Novak", avId: "vcp-1121", time: "Yesterday", on: "2026-11-04", unread: false },
  { id: "pm-backlog", kind: "backlog", actor: "Alice Carter", avId: "vcp-1125", time: "Yesterday", on: "2026-11-04", unread: false },
  { id: "pm-other", kind: "completed", actor: "Maya Bennett", avId: "vcp-1122", time: "Yesterday", on: "2026-11-04", unread: false },
];

/* Bulk Accept onto proposed flows, as AV · 09's Figma 08 case sets it up: three Pending AVs of VCP, two with a flow their initiator chose.
   Here Build and check can't take new AVs (Handoff Flows is off in Quality Assurance). */
const sample = (id: string) => ADDED_VALUES.find((x) => x.id === id)!;
const flow = (id: string) => FLOWS.find((f) => f.id === id)!;
const proposing = (a: AddedValue, f: { id: string; name: string }): AddedValue => ({ ...a, flowChoice: { flowId: f.id, name: f.name, by: a.initiators[0] } });
const pending = (a: AddedValue): AddedValue => ({ ...a, status: "Pending", step: undefined, dateAccepted: undefined, handoff: undefined });
const ON_FLOWS = [proposing(sample("vcp-1201"), flow("flow-dev-qa")), proposing(pending(sample("vcp-1204")), flow("flow-dev-design")), pending(sample("vcp-1205"))];
/* Lena handed VCP-1111 off this morning, so it waits in Review. */
const HANDED_OFF: AddedValue = { ...sample("vcp-1111"), status: "Review", step: undefined, handoff: { date: "05-11-2026", links: ["https://example.com/demo"], attachments: [] } };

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
  {
    ...base,
    id: "admin-08-project-managers.av-page",
    role: "project-manager",
    start: av("vcp-1201"),
    steps: [
      on(
        av("vcp-1201"),
        "VCP-1201 is VCP's, a project Eve manages, so she gets the Admin page (DS 6.8.0, Figma Note · 12): Reject and Accept on a Pending AV, as “Accept or reject pending AVs” allows.",
        "button:Accept",
      ),
      press(av("vcp-1201"), "Open the ⋮, or press Next.", "AV options"),
      on(
        av("vcp-1201"),
        "Move to Backlog, Move to Draft and Edit, each by its right. No Delete: Delete AVs is off until a Super Admin turns it on. Marvin raised it, so nothing here is hers as its initiator.",
        "step:av-menu",
      ),
      press(av("vcp-1201"), "Press Accept, or Next.", "Accept"),
      press(
        av("vcp-1201"),
        "The accept dialog, as an Admin's: with “Choose or change an AV's Handoff Flow” on, she decides whether it stays in Development or goes through a flow. Press Confirm, or Next.",
        "Confirm",
      ),
      on(av("vcp-1201"), "Accepted (the toast). It is In Progress next, by Move to In Progress, as for an Admin.", "step:details"),
    ],
    name: "A Project Manager's AV page",
    demonstrates: "On an AV of a project they manage, the Admin page with only what the rights allow (DS 6.8.0, Figma Note · 12).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, a User in Development, with the default rights. VCP-1201 is VCP's, Pending, raised by Marvin.",
    simulated: "Accepting always succeeds.",
    expected: "Reject and Accept in the header; the ⋮ has Move to Backlog, Move to Draft and Edit, no Delete; VCP-1201 is Accepted.",
    task: "Accept VCP-1201, the Added Value waiting in your project.",
  },
  {
    ...base,
    id: "admin-08-project-managers.av-page-rights",
    role: "project-manager",
    start: av("vcp-1204"),
    settings: { rights: { "move-stages": false, "accept-pending": false, "move-to-cycle": false, assign: false } },
    steps: [
      on(
        av("vcp-1204"),
        "A Super Admin switched off “Move stages…”, “Accept or reject pending AVs”, “Move AVs into a cycle” and “Assign and remove people”. VCP-1204 is in In QA and Eve is one of its assignees, so she keeps an assignee's Return to For QA and Move to Ready for deploy: what she has on it as its assignee stays hers whatever the rights.",
        "button:Move to Ready for deploy",
      ),
      { ...press(av("vcp-1204"), "Open the ⋮ and choose Edit (Edit any of the project's AVs is on), or press Next.", "Edit"), first: ["button:AV options"] },
      {
        ...on(
          av("vcp-1204/edit"),
          "Its edit page. She didn't raise it, so Cycle keeps its value but can't change (Move AVs into a cycle is off), and Assignee's + is dimmed: hover it for why. The chips have no pencil and no ✕ (Assign and remove people is off). Then open VCP-1201, or press Next.",
          "step:details",
        ),
        open: av("vcp-1201"),
      },
      on(
        av("vcp-1201"),
        "VCP-1201, Pending: no Reject or Accept, as Accept or reject pending AVs is off. The ⋮ stays: its moves and Edit have rights of their own.",
        "step:av-menu",
      ),
    ],
    name: "Fewer rights on the AV page",
    demonstrates: "A switched-off right takes its buttons off a Project Manager's AV page; what they have as its assignee or initiator stays (Figma Note · 12).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, with Move stages, Accept or reject pending AVs, Move AVs into a cycle and Assign and remove people off. She is an assignee of VCP-1204, not its initiator.",
    simulated: "The four rights start off, as if a Super Admin had saved them so on the Permissions page.",
    expected: "VCP-1204 keeps its assignee's buttons; its Cycle and Assignee are locked on the edit page; VCP-1201 has no Reject or Accept, and its ⋮ is unchanged.",
    task: "Move VCP-1204 on, then look at VCP-1201.",
  },
  {
    ...base,
    id: "admin-08-project-managers.other-project",
    role: "project-manager",
    start: av("vcp-1110"),
    steps: [
      on(
        av("vcp-1110"),
        "VCP-1110 is WHU's, a project Eve doesn't manage, so she is a User here, as everywhere outside her projects. She didn't raise it and isn't on it: no status buttons, and no ⋮.",
        "step:details",
      ),
    ],
    name: "An AV of another project",
    demonstrates: "Outside the projects they manage, a Project Manager is a User (decided 9 Dec 2026).",
    conditions: "Eve as a Project Manager of VCP and OfferPump. VCP-1110 is WHU's, raised by Alice and assigned to Jack.",
    simulated: "Nothing.",
    expected: "The page reads as a User's: no status buttons, no ⋮.",
    task: "Open VCP-1110, Dock scheduling.",
  },
  {
    ...base,
    id: "admin-08-project-managers.bulk-accept-flows",
    role: "project-manager",
    start: MANAGE,
    avs: ON_FLOWS,
    settings: { rights: { "choose-flow": false }, unavailableDomains: { "Quality Assurance": "flows-off" } },
    steps: [
      tick(
        "A Super Admin switched off “Choose or change an AV's Handoff Flow”. VCP-1201, VCP-1204 and VCP-1205 are VCP's and Pending; Alice chose Design review for VCP-1204, and Marvin chose Build and check for VCP-1201, which can't take new AVs: Handoff Flows is off in Quality Assurance. Tick all three, or press Next.",
        "VCP-1201",
        "VCP-1204",
        "VCP-1205",
      ),
      press(MANAGE, "Open Status, or press Next.", "Status"),
      press(MANAGE, "Open Pending Review, or press Next.", "Pending Review"),
      press(MANAGE, "Choose Accept, or press Next.", "Accept"),
      press(
        MANAGE,
        "“Accept 3 Pending Added Values”. The line under Multipart says only where one goes: “1 goes onto the flow its initiator chose.” An Admin's goes on to say how to change the flow; hers doesn't, as accepting one alone asks her nothing about its flow either (decided 10 Dec 2026, Figma Note · 11). Press Confirm, or Next.",
        "Confirm",
      ),
      list(
        "All three Accepted: “Status changed to Accepted for 3 Added Values. 1 went onto the flow its initiator chose.” VCP-1204 carries Design review's tag. VCP-1201 is kept in Development, as when she accepts it on its own; an Admin's bulk Accept would leave it out, to choose its flow (decided in the review of VCP-prototype#110).",
      ),
    ],
    name: "Bulk Accept without the flow right",
    demonstrates: "Without Choose or change an AV's Handoff Flow, a bulk Accept's line says where the AVs go and nothing about changing a flow, and an AV whose flow can't take it is kept in its domain, as on its own (DS 6.10.0, Figma Note · 11).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, with Choose or change an AV's Handoff Flow off. Three Pending AVs of VCP; two with a proposed flow, one of which can't take new AVs.",
    simulated: "The right starts off, as if a Super Admin had saved it so on the Permissions page, and Handoff Flows is off in Quality Assurance. Accepting always succeeds.",
    expected: "The line reads “1 goes onto the flow its initiator chose.” and nothing more; all three are Accepted, VCP-1204 onto Design review, VCP-1201 kept in Development.",
    task: "Accept the three Added Values waiting in VCP.",
  },
  {
    ...base,
    id: "admin-08-project-managers.board",
    role: "project-manager",
    start: KANBAN,
    steps: [
      board(
        "Eve's Kanban Board as a Project Manager (decided 10 Dec 2026, Figma Note · 13): her own cards, VCP-1204 (she's on it) and VCP-1207 (she raised it), and OfferPump's VCP-1102 and VCP-1111, which she isn't on. WHU's and NT's aren't here. With other people's cards, she filters by Assignee and Team too, as an Admin.",
      ),
      press(KANBAN, "Press ⋯ on VCP-1102, or Next.", "More actions for VCP-1102"),
      inMenu(
        "Edit, and Move to… › every other work stage: an Admin's, as “Edit any of the project's AVs” and “Move stages without being assigned, or skip one” are on. No Delete: Delete AVs is off. Press Escape, or Next.",
      ),
      drop("Drag VCP-1102 from To Do to For review, past In Progress, or press Next (Space, the arrows, Space).", "VCP-1102", "For review"),
      board("It's in For review, and a toast says so, as when an Admin moves it."),
    ],
    name: "Your projects' cards on the Kanban Board",
    demonstrates: "On the board, a Project Manager sees their projects' cards and moves them with an Admin's moves, by right (Figma Note · 13).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, a User in Development, with the default rights. Development's sample AVs; today 05/11/2026, in Cycle 44.",
    simulated: "Moving always succeeds.",
    expected: "Four cards: VCP-1204, VCP-1207, VCP-1102 and VCP-1111; Assignee and Team filters; VCP-1102 moves from To Do to For review in one go.",
    task: "Move VCP-1102 on to For review.",
  },
  {
    ...base,
    id: "admin-08-project-managers.board-rights",
    role: "project-manager",
    start: KANBAN,
    settings: { rights: { "move-stages": false } },
    steps: [
      board(
        "A Super Admin switched off “Move stages without being assigned, or skip one”. OfferPump's VCP-1102 and VCP-1111 stay on her board, as they stay on Manage, but she isn't on them, so they can't be picked up.",
      ),
      press(KANBAN, "Press ⋯ on VCP-1102, or Next.", "More actions for VCP-1102"),
      inMenu("Copy ›, View Details and Edit (by Edit any of the project's AVs): no Move to…. Press Escape, or Next."),
      drop(
        "VCP-1204 is hers as an assignee, so it moves as a User's: one stage either way, whatever the rights. Drag it to Ready for deploy, or press Next.",
        "VCP-1204",
        "Ready for deploy",
      ),
      board("It's in Ready for deploy. Two stages, back to For QA, would be refused on the spot, as for a User."),
    ],
    name: "Fewer rights on the Kanban Board",
    demonstrates: "Without Move stages, their projects' cards stay on the board but don't move; a card they're on moves as a User's (Figma Note · 13).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, with Move stages without being assigned, or skip one off. She is an assignee of VCP-1204, not of VCP-1102 or VCP-1111.",
    simulated: "The right starts off, as if a Super Admin had saved it so on the Permissions page. Moving always succeeds.",
    expected: "VCP-1102 and VCP-1111 can't be picked up and have no Move to…; VCP-1204 moves one stage, to Ready for deploy.",
    task: "Move VCP-1204 on to Ready for deploy.",
  },
  {
    ...base,
    id: "admin-08-project-managers.notifications",
    role: "project-manager",
    start: MANAGE,
    avs: [HANDED_OFF],
    notifications: ADMIN_NOTICES,
    steps: [
      bell("The bell says 6 unread: her four, and two that come to her as the Project Manager of VCP and OfferPump (decided 9 Dec 2026, Figma Note · 14)."),
      press(MANAGE, "Press the bell, or Next.", "Notifications, 6 unread"),
      inBell(
        "Marvin submitted VCP-1201, Pending (“Accept or reject pending AVs” is on), and Lena handed off VCP-1111, Ready for Review (“Accept or reject a handoff”): an Admin's, about her projects' AVs. Eve is on neither.",
      ),
      { text: "At the foot: View notification inbox. Press it, or Next.", target: "link:/notifications", path: MANAGE, action: true, first: [BELL] },
      on(
        "/notifications",
        "Yesterday: Lena completed VCP-1121 and Alice moved VCP-1125 to the Backlog, without a dot, as for an Admin (decided 10 Dec 2026, option B). Maya completed VCP-1122 too, but it's WHU's: an Admin is told, Eve isn't.",
        "step:inbox",
      ),
    ],
    name: "Your projects' notifications",
    demonstrates: "A Project Manager is told what an Admin is about their projects' AVs, each by its right; nothing about other projects (Figma Note · 14).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, with the default rights. Her own samples, and what an Admin would be told today: a Pending AV and a handoff on her projects, a review ended and a move to the Backlog yesterday, and a completed AV of WHU.",
    simulated: "The notifications are sample data; VCP-1111 is in Review, handed off by Lena this morning.",
    expected: "6 unread; the Pending AV and the handoff in the bell; the completion and the Backlog move in the inbox without a dot; nothing about VCP-1122.",
    task: "See what's waiting for you in your projects.",
  },
  {
    ...base,
    id: "admin-08-project-managers.notifications-rights",
    role: "project-manager",
    start: MANAGE,
    avs: [HANDED_OFF],
    notifications: ADMIN_NOTICES,
    settings: { rights: { "accept-pending": false, "accept-handoff": false } },
    steps: [
      bell(
        "A Super Admin switched off “Accept or reject pending AVs” and “Accept or reject a handoff”. The bell says 4 unread: only her own. Marvin's Pending AV and Lena's handoff don't come to her.",
      ),
      press(MANAGE, "Press the bell, or Next.", "Notifications, 4 unread"),
      inBell(
        "Jack's handoff of VCP-1207 is still here: she raised it, so it's hers as its initiator, whatever the rights. Lena's of VCP-1111, which she isn't on, isn't.",
      ),
      { text: "At the foot: View notification inbox. Press it, or Next.", target: "link:/notifications", path: MANAGE, action: true, first: [BELL] },
      on(
        "/notifications",
        "Yesterday: only Alice's move of VCP-1125 to the Backlog (“Move to Backlog or Pending” is still on). Lena's completed VCP-1121 went with the handoff right, and Lena's submitted VCP-1202 and Marvin's discarded draft with the Pending one.",
        "step:inbox",
      ),
    ],
    name: "Fewer rights, fewer notifications",
    demonstrates: "A switched-off right takes its Admin's notifications away; what reaches them as an initiator or an assignee stays (Figma Note · 14).",
    conditions: "Eve as a Project Manager of VCP and OfferPump, with Accept or reject pending AVs and Accept or reject a handoff off. The same notifications as the case before.",
    simulated: "The two rights start off, as if a Super Admin had saved them so on the Permissions page.",
    expected: "4 unread, all her own; Jack's handoff of VCP-1207 stays; no Pending AV, no handoff of VCP-1111, no completion; Alice's Backlog move stays.",
    task: "See what's waiting for you in your projects.",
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
