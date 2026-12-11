import { DOMAIN_SETTINGS_PATH, settingsPathOf } from "@/data/domain-settings";
import { ADDED_VALUES } from "@/data/added-values";
import type { ScenarioDef, CaseDef, CaseStep } from "./types";

/**
 * Admin · 06 Domain settings — the scenario doc is `scenarios/admin-06-domain-settings.md`, the FigJam page is "Admin · 06
 * Domain settings" (approved 3 Dec 2026), from the Figma design (VCP Pages - Flows → Domain Page, section 2188:2118, final
 * 3 Dec 2026). V2 Domains AV VCP-14294, DS 4.2.0 (#509, #510). The Super Admin finds a domain on Domains and opens its own
 * page: Modules, Page access and Settings save together; Deactivate and Activate apply at once. Handoff Flows off and an
 * inactive domain reach the other pages (Admin · 07): they are the same store's.
 */

const LIST = "/domains";
/* A domain's page is one path with the domain in its query: the steps match the path, the starts open Product's. */
const PAGE = DOMAIN_SETTINGS_PATH;
const PRODUCT = settingsPathOf("Product");

const onList = (text: string, target = "step:domains"): CaseStep => ({ text, target, path: LIST });
const pressOnList = (text: string, target: string, first?: readonly string[]): CaseStep => ({
  text,
  target,
  path: LIST,
  action: true,
  ...(first && { first }),
});
const onPage = (text: string, target = "step:domain-settings", path = PAGE): CaseStep => ({ text, target, path });
const pressOnPage = (text: string, target: string, path = PAGE): CaseStep => ({ text, target, path, action: true });

const base = { status: "Implemented", testing: "Not tested", role: "super-admin", setup: undefined } as const;

/* Row E, while a domain is inactive (Figma 12a–12d, decided 8 Dec 2026, DS 6.1.0): each case starts with Product already
   inactive, as the Super Admin's Deactivate leaves it. */
const PRODUCT_INACTIVE = { unavailableDomains: { Product: "inactive" } } as const;
const sample = (id: string) => ADDED_VALUES.find((av) => av.id === id)!;

export const DOMAIN_SETTINGS_CASES: readonly CaseDef[] = [
  {
    ...base,
    id: "admin-06-domain-settings.find",
    start: LIST,
    steps: [
      onList("Super Admin view: Domains. Each domain shows its name, Active or Inactive in words, and its address (Figma A1). Inactive domains stay in the list."),
      {
        ...onList("Search in the Domains card: a name, an address or a pasted URL. Type marketing, or press Next."),
        enter: { "Search domains": "marketing" },
      },
      onList("“No domains match your search”, and Clear search, which empties the field and puts focus back in it (Figma A2)."),
      {
        ...onList("Type quality instead, or press Next."),
        enter: { "Search domains": "quality" },
      },
      pressOnList("Only Quality Assurance is left. Open its ⋯ and press Settings, or press Next.", "button:Settings", ["button:Actions for Quality Assurance"]),
      onPage(
        "Quality Assurance's own page: ← its name, Active and its address, Deactivate domain, then Modules, Page access and Settings. Its Modules have Test Script Queue where the others have Send completed AVs to QA.",
        "step:domain-settings",
        PAGE,
      ),
      pressOnPage("Press ← Quality Assurance, or Next.", "button:Back to Domains", PAGE),
      onList("Back on Domains, and the search is kept: still quality."),
    ],
    name: "Find a domain",
    demonstrates: "The Domains list with each domain's status and address, its search (with no match), and ⋯ → Settings to a domain's page.",
    conditions: "Eve as Super Admin on Domains.",
    simulated: "The addresses follow a placeholder pattern (name.valuechainplus.com) until engineering confirms how domains are provisioned.",
    expected: "The search narrows the list, says when nothing matches, and is kept after visiting Quality Assurance's page.",
    task: "Open the settings of the Quality Assurance domain.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.add",
    start: LIST,
    steps: [
      pressOnList("Press Add New on Domains, or Next.", "button:Add New"),
      {
        ...onList("“Add a new Domain”: the name first. Type Product, or press Next.", "field:Domain Name"),
        enter: { "Domain Name": "Product" },
      },
      onList("Under it, the address the name makes: read-only, never typed. Checking while you type, then Taken: “Product already has this address. Choose another name.”", "field:Domain Name"),
      {
        ...onList("Type Marketing instead, or press Next.", "field:Domain Name"),
        enter: { "Domain Name": "Marketing" },
      },
      pressOnList("marketing.valuechainplus.com, Available. Submit stays on whatever the check says, and checks the address again. Press Submit, or Next.", "button:Submit"),
      onList("“Domain added”. Marketing is at the end of the list, Active, with its address. Renamed later, it keeps that address."),
    ],
    name: "Add a domain",
    demonstrates: "Add a new Domain shows the address the name makes and whether it can be had; Submit checks again.",
    conditions: "Eve as Super Admin on Domains.",
    simulated: "The check takes a moment, then finds the address taken when another domain has it. The pattern and the Invalid rule are placeholders.",
    expected: "Product's name is refused as Taken; Marketing is added, Active, with marketing.valuechainplus.com.",
    task: "Add a Marketing domain.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.flows-off",
    start: PRODUCT,
    steps: [
      onPage("Product's page, on Modules: seven areas, each on or off. Nothing in one is deleted when it's off. No Chat, and no Kanban module: Development's board goes with Cycles (Figma B1, 04b)."),
      {
        ...onPage("Switch Handoff Flows off, or press Next."),
        enter: { "Handoff Flows": false },
      },
      onPage("“Off when you save. Nothing in it is deleted.” The save bar counts the change, and Save Changes is on (Figma B2)."),
      pressOnPage("Press Save Changes, or Next.", "button:Save Changes"),
      pressOnPage(
        "It asks first, in blue since nothing is lost: “Turn off Handoff Flows for Product?”, with Product's own flows and the other domains' flows through it counted. Cancel goes back with the change still unsaved. Press Turn off Handoff Flows, or Next.",
        "button:Turn off Handoff Flows",
      ),
      onPage("“Changes saved”. The page stays on Modules, with Handoff Flows off (not drawn in Figma)."),
      {
        ...onPage("Now switch Multipart on, and leave it unsaved. Press Next."),
        enter: { Multipart: true },
      },
      pressOnPage("Press Handoff Flows in the sidebar, or Next.", "button:Handoff Flows"),
      pressOnPage(
        "“Are you sure you want to leave?”: the system's leave question, for the sidebar as for Cancel and ←. Cancel stays, with the change; Confirm drops it and goes. Press Confirm, or Next.",
        "button:Confirm",
      ),
      {
        text: "The Handoff Flows page. Every flow with Product on its route, other domains' too, is tagged “Can’t take new AVs”, with the reason under its route (Admin · 07).",
        target: "step:flows",
        path: "/flows",
      },
    ],
    name: "Turn off Handoff Flows for a domain",
    demonstrates: "A module switched off on the domain's page, saved after its question; the leave question for unsaved changes; the flows it touches tagged.",
    conditions: "Eve as Super Admin on Product's page.",
    simulated: "Saving always succeeds.",
    expected: "Handoff Flows off in Product; Multipart's change dropped; every flow through Product tagged “Can’t take new AVs”.",
    task: "Stop new work from being sent through Product on a flow, without losing its flows.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.page-access",
    start: PRODUCT,
    steps: [
      pressOnPage("Product's page. Press Page access, or Next.", "button:Page access"),
      onPage(
        "Who opens each page: Admin and User columns. Cycles' pages wait while Cycles is off in Modules, with a line saying where to turn it on. The Handoff Flows page is Admins only, locked like Admin Panel: Users see a flow only on an AV (Figma C1).",
      ),
      {
        ...onPage("Let Users manage AVs: tick Manage AVs under User, or press Next."),
        enter: { "Manage AVs User": true },
      },
      pressOnPage("Press Save Changes, or Next.", "button:Save Changes"),
      onPage("“Changes saved”. The prototype keeps it; its rails don't follow page access yet."),
    ],
    name: "Page access",
    demonstrates: "Which pages Admins and Users open in a domain, with the pages of a module that's off waiting for it.",
    conditions: "Eve as Super Admin on Product's page. Cycles is off in Product, as Figma draws it.",
    simulated: "Saving always succeeds. The rails don't change with it in the prototype.",
    expected: "Manage AVs ticked for Users and saved.",
    task: "Let Product's users manage its AVs.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.settings",
    start: PRODUCT,
    steps: [
      pressOnPage("Product's page. Press Settings, or Next.", "button:Settings"),
      onPage("Cycle length, 14 days, for new cycles only: off while Cycles is off. Announcements to other domains, Off (Figma C2)."),
      {
        ...onPage("Switch Announcements to other domains on, or press Next."),
        enter: { "Announcements to other domains": true },
      },
      onPage("Which domains Product's Admins can post to: none ticked to begin with, so Save Changes stays off until one is (Figma C3). An inactive domain says so beside its name."),
      {
        ...onPage("Tick All domains, including ones added later, or press Next."),
        enter: { "All domains": true },
      },
      pressOnPage("Every domain ticks and locks; unticking All domains brings the old ticks back. Press Save Changes, or Next.", "button:Save Changes"),
      onPage("“Changes saved”."),
    ],
    name: "Settings and announcements",
    demonstrates: "The domain's cycle length and which other domains its Admins can post announcements to.",
    conditions: "Eve as Super Admin on Product's page.",
    simulated: "Saving always succeeds. Announcements aren't posted in the prototype.",
    expected: "Announcements to other domains on, to all domains, saved.",
    task: "Let Product's admins post announcements to every domain.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.deactivate",
    start: PRODUCT,
    steps: [
      pressOnPage("Product's page. Press Deactivate domain (red outlined), or Next.", "button:Deactivate domain"),
      pressOnPage(
        "“Deactivate Product?”: red, no ✕, a grey Cancel. It says what changes and what is kept, and counts the AVs on a flow waiting at its step. Press Deactivate, or Next.",
        "button:Deactivate",
      ),
      onPage("At once, not with Save Changes: Inactive in words, and a banner. Its settings can still be changed (Figma D2)."),
      {
        text: "Switch View as to Admin: this page is the Super Admin's, so the Dashboard opens. Open the domain switcher in the sidebar: Product isn't there.",
        target: "button:Admin",
        path: PAGE,
        action: true,
      },
      { text: "Admins and Users can't open Product while it's inactive. Switch View as back to Super Admin, or press Next.", target: "button:Super Admin", path: "/", action: true },
      { text: "Open Product's page again, or press Next.", path: "/", open: PRODUCT },
      pressOnPage("Press Activate domain (blue), where Deactivate was, or Next.", "button:Activate domain"),
      onPage("Active again, at once, with no question. The AVs waiting at its step carry on (not drawn in Figma)."),
    ],
    name: "Deactivate and activate a domain",
    demonstrates: "Deactivate asks in red and applies at once; an inactive domain leaves the Admins' and Users' domain switcher; Activate applies at once.",
    conditions: "Eve as Super Admin on Product's page.",
    simulated: "Nothing is sent. The AVs on a flow waiting at Product's step are counted from the prototype's AVs.",
    expected: "Product inactive, out of the Admin's switcher, then active again.",
    task: "Take Product out of use for a while, then bring it back.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.access-denied",
    role: "user",
    domain: "Product",
    settings: PRODUCT_INACTIVE,
    start: "/assigned",
    steps: [
      {
        text: "User view. Eve was in Product when a Super Admin deactivated it, and her next click there was Assigned: Access Denied, “Domain: Product”, why, and what to do (Figma 12a). No Go Back: every page in Product would refuse it too.",
        target: "step:access-denied",
        path: "/assigned",
      },
      {
        text: "Product has left her domain menu, so it says “Choose a domain”, and there's no Create Added Value. Press Dashboard in the rail, or Next.",
        target: "button:Dashboard",
        path: "/assigned",
        action: true,
      },
      {
        text: "The same on every page until she picks a domain. Open the domain menu and pick Development, or press Next.",
        target: "button:Development",
        path: "/",
        action: true,
        first: ["button:Choose a domain. No domain chosen"],
      },
      { text: "Development's Dashboard. Her AVs in Product are kept: they come back when a Super Admin activates it.", path: "/" },
    ],
    name: "In a domain when it's deactivated",
    demonstrates: "Access Denied on the next page in a domain that was deactivated (Figma 12a), the domain menu's “Choose a domain”, and picking another domain.",
    conditions: "Eve as User in Product, which a Super Admin has just deactivated.",
    simulated: "The case starts on the page she opened next; in the product it's the first request after the change, wherever she clicks.",
    expected: "Access Denied on every page until she picks Development, then Development's pages.",
    task: "Carry on working after your domain is switched off.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.only-domain",
    role: "user",
    domain: "Product",
    myDomains: ["Product"],
    settings: PRODUCT_INACTIVE,
    start: "/assigned",
    steps: [
      {
        text: "User view. Product was Eve's only domain: Access Denied, and the box says to contact a Super Admin if she needs it sooner (Figma 12b).",
        target: "step:access-denied",
        path: "/assigned",
      },
      {
        text: "No domain menu: she has no other domain to pick. Press Dashboard in the rail, or Next.",
        target: "button:Dashboard",
        path: "/assigned",
        action: true,
      },
      { text: "The same, until a Super Admin activates Product.", target: "step:access-denied", path: "/" },
    ],
    name: "The only domain is deactivated",
    demonstrates: "Access Denied when the deactivated domain was someone's only one: no domain menu, and who to contact (Figma 12b).",
    conditions: "Eve as User, in Product only, which a Super Admin has just deactivated.",
    simulated: "Eve is in Product only for this case; elsewhere she has Development, Product and Content.",
    expected: "Access Denied on every page, with no domain to switch to.",
    task: "Find out why VCP won't open.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.look-only",
    domain: "Product",
    settings: PRODUCT_INACTIVE,
    /* Figma 12c draws a Pending AV with a comment: Lena's VCP-1202, with one. */
    avs: [{ ...sample("vcp-1202"), comments: sample("vcp-1201").comments }],
    start: "/added-values/vcp-1202",
    steps: [
      {
        text: "Super Admin view, in Product while it's inactive: Lena's VCP-1202. A banner across the page says Product is inactive and what can't be done (Figma 12c).",
        target: "step:look-only",
        path: "/added-values/vcp-1202",
      },
      {
        text: "No Accept, no Reject and no ⋮ beside the title, and Create Added Value is off.",
        target: "button:Create Added Value",
        path: "/added-values/vcp-1202",
      },
      {
        text: "The comments can be read, not written: no box, and no Reply, Edit, Delete or reactions. The sort stays.",
        target: "step:comments",
        path: "/added-values/vcp-1202",
      },
      { text: "To work here again, activate Product on its page (Deactivate and activate a domain).", path: "/added-values/vcp-1202" },
    ],
    name: "A Super Admin in an inactive domain",
    demonstrates: "A Super Admin looks only in an inactive domain: the banner, no status buttons or ⋮, read-only comments, Create Added Value off (Figma 12c).",
    conditions: "Eve as Super Admin in Product, which is inactive, on a Pending AV.",
    simulated: "Only the AV page and Create Added Value look only so far; the lists' bulk actions don't yet.",
    expected: "The AV can be read, nothing on it changed.",
    task: "Check an AV in a domain that's switched off.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.initiate",
    role: "user",
    settings: PRODUCT_INACTIVE,
    start: "/added-values/vcp-1200/edit",
    steps: [
      {
        text: "User view, in Development: Eve's Pending AV, open for editing. Under the cards, Initiate to other Domains: Product stays listed, greyed, with Inactive beside it, and can't be ticked (Figma 12d).",
        target: "step:duplicate",
        path: "/added-values/*/edit",
      },
      {
        text: "The other domains work as usual. Tick Initiate to Content assignment, or press Next.",
        target: "step:duplicate",
        path: "/added-values/*/edit",
        enter: { "Initiate to Content": true },
      },
      {
        text: "Content's copy opens under it. Copies sent to Product before it was deactivated wait there until it's active again.",
        target: "step:copy-content",
        path: "/added-values/*/edit",
      },
    ],
    name: "Initiate while a domain is inactive",
    demonstrates: "Initiate to other Domains with an inactive domain: listed, greyed, Inactive beside it, can't be ticked (Figma 12d).",
    conditions: "Eve as User in Development, editing her Pending VCP-1200; Product is inactive.",
    simulated: "Figma 12d draws it on a new AV; the prototype has Initiate on the edit page, as AV · 08 does.",
    expected: "Product can't be ticked; Content can.",
    task: "Send an AV to another domain while Product is switched off.",
  },
  /* Row F, who opens what (Figma 13a–13d, decided 9 Dec 2026, DS 6.3.0): Product's or Development's saved Modules and
     Page access, as the Super Admin's page would have saved them. */
  {
    ...base,
    id: "admin-06-domain-settings.page-closed",
    role: "user",
    domain: "Product",
    settings: { pagesClosed: { Product: { "task-log-trail": ["user"] } } },
    start: "/task-log",
    steps: [
      {
        text: "User view, in Product. Page access has Task Log Trail off for Product's Users, and Eve opens her saved Task Log Trail link: Access Denied names the page and the domain, says who to ask, and has Go Back (Figma 13a).",
        target: "step:page-denied",
        path: "/task-log",
      },
      {
        text: "Her rail has no Task Log Trail row: it shows only what she can open. Press Drafts in the rail, or Next.",
        target: "button:Drafts",
        path: "/task-log",
        action: true,
      },
      { text: "Drafts, as usual. When a Super Admin turns the page back on, its row is back at her next request.", path: "/drafts" },
    ],
    name: "A page that's off for Users",
    demonstrates: "Page access Off for the User column: the row leaves the rail, and a saved link shows Access Denied with Go Back (Figma 13a; FigJam F1).",
    conditions: "Eve as User in Product, where Page access has Task Log Trail off for Users.",
    simulated: "Task Log Trail is off from the start, as if saved on Product's Page access.",
    expected: "No Task Log Trail row; Access Denied on the link, with the page and the domain named.",
    task: "Open the Task Log Trail link you saved last week.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.module-off",
    role: "user",
    domain: "Product",
    settings: { modulesOff: { Product: ["dashboard"] } },
    start: "/",
    steps: [
      {
        text: "User view, in Product. Product's Dashboard module is off, and Eve opens a saved Dashboard link: “The Dashboard is off”, not Access Denied. It says her AVs haven't changed and who can turn it on (Figma 13b).",
        target: "step:page-off",
        path: "/",
      },
      {
        text: "No Dashboard row in her rail: My Values is first. Open the domain menu and pick Development, or press Next.",
        target: "button:Development",
        path: "/",
        action: true,
        first: ["button:Domain: Product. Change domain"],
      },
      {
        text: "Development's Dashboard is on, so here it is. Now pick Product again, or press Next.",
        target: "button:Product",
        path: "/",
        action: true,
        first: ["button:Domain: Development. Change domain"],
      },
      { text: "Switching to Product opens My Values, its first row, since its Dashboard is off. Signing in would too.", path: "/my-values" },
    ],
    name: "A module that's off",
    demonstrates: "A module off for the domain: its row leaves everyone's rail, a saved link says “The Dashboard is off”, and switching to the domain opens its first row (Figma 13b; FigJam F2).",
    conditions: "Eve as User, in Product, where the Dashboard module is off.",
    simulated: "The Dashboard is off from the start, as if saved on Product's Modules. There is no sign-in in the prototype.",
    expected: "“The Dashboard is off” on the link; My Values when she switches to Product.",
    task: "Check Product's dashboard from your bookmark.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.module-off-super-admin",
    domain: "Product",
    settings: { modulesOff: { Product: ["dashboard"] } },
    start: "/",
    steps: [
      {
        text: "Super Admin view, in Product, on the same saved link: the same page, with the way back, Open Domain settings (as Kanban K20). Press it, or Next.",
        target: "button:Open Domain settings",
        path: "/",
        action: true,
      },
      {
        text: "Product's own page. On Modules the Dashboard is off: turning it on and saving brings it back as it was.",
        target: "step:domain-settings",
        path: PAGE,
      },
    ],
    name: "A module that's off, for a Super Admin",
    demonstrates: "The Super Admin's “The Dashboard is off” page, with Open Domain settings (Figma 13b; FigJam F2).",
    conditions: "Eve as Super Admin in Product, where the Dashboard module is off.",
    simulated: "The Dashboard is off from the start, as if saved on Product's Modules.",
    expected: "Open Domain settings opens Product's page.",
    task: "Find out why Product's dashboard is gone, and bring it back.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.sub-row-closed",
    role: "admin",
    domain: "Development",
    settings: { pagesClosed: { Development: { "gantt-chart": ["admin"] } } },
    start: "/planning/gantt-chart",
    steps: [
      {
        text: "Admin view, in Development. Page access has Gantt Chart off for Development's Admins, and Eve opens a saved Gantt Chart link: Access Denied, as for any page that's off for her (Figma 13c).",
        target: "step:page-denied",
        path: "/planning/gantt-chart",
      },
      {
        text: "Planning is open in the rail, so she sees what it still has: Planning List and Holiday Registry. Press Planning List, or Next.",
        target: "button:Planning List",
        path: "/planning/gantt-chart",
        action: true,
      },
      { text: "The Planning List, as usual. A group with none of its pages left would leave the rail too.", path: "/planning/planning-list" },
    ],
    name: "A sub-page that's off for Admins",
    demonstrates: "A page under Planning off for the Admin column: its sub-row goes and Planning keeps the rest; a saved link shows Access Denied (Figma 13c; FigJam F3).",
    conditions: "Eve as Admin in Development, where Page access has Gantt Chart off for Admins.",
    simulated: "Gantt Chart is off from the start, as if saved on Development's Page access.",
    expected: "The Gantt Chart link shows Access Denied, with Planning open in the rail holding Planning List and Holiday Registry.",
    task: "Open the Gantt Chart from a link a teammate sent.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.part-closed",
    role: "admin",
    domain: "Development",
    settings: { pagesClosed: { Development: { "export-cycle-report": ["admin"] } } },
    start: "/",
    steps: [
      {
        text: "Admin view, Development's Dashboard. Page access has Export cycle report off for Development's Admins: Reset Filters is there, Export Cycle Report isn't, and nothing says why (Figma 13d).",
        target: "group:Dashboard filters",
        path: "/",
      },
    ],
    name: "A part of a page that's off",
    demonstrates: "A part of a page off on Page access: its button isn't there, with nothing in its place (Figma 13d; FigJam F4).",
    conditions: "Eve as Admin in Development, where Page access has Export cycle report off for Admins.",
    simulated: "Export cycle report is off from the start, as if saved on Development's Page access. Export AVs on Manage would go the same way; the prototype's Manage has no Export AVs.",
    expected: "No Export Cycle Report button for the Admin.",
    task: "Export this cycle's report for your team.",
  },
  {
    ...base,
    id: "admin-06-domain-settings.page-given",
    role: "user",
    domain: "Development",
    settings: { pagesOpened: { Development: { "manage-avs": ["user"], "planning-list": ["user"] } } },
    start: "/planning/planning-list",
    steps: [
      {
        text: "User view, in Development. Page access gives Development's Users two Admins' pages, Manage AVs and Planning List. Each row comes in where the Admins' rail has it: Planning after Kanban Board, then Manage (Figma 13e).",
        target: "step:planning",
        path: "/planning/planning-list",
      },
      {
        text: "Planning holds Planning List and Holiday Registry, which moved in from her own row, so it isn't listed twice. Gantt Chart wasn't given.",
        target: "step:planning",
        path: "/planning/planning-list",
      },
      {
        text: "She looks only: every cell is read only, with no edits in place and no moves, and the hints don't say “This column is editable” (“Points affect Due Date.”). Changing other people's AVs stays with Admins (Figma 13f-2). Press Manage, or Next.",
        target: "button:Manage",
        path: "/planning/planning-list",
        action: true,
      },
      {
        text: "Manage AVs opens for her to look at: the domain's whole list to search, filter and open, with no checkbox column and no bulk bar (Figma 13f-1).",
        target: "step:av-list",
        path: "/manage",
      },
    ],
    name: "Users given Admins' pages",
    demonstrates: "Page access On in the User column for Admins' pages: their rows join the User's rail where the Admin rail has them, and Holiday Registry moves into Planning; she looks at those pages only (Figma 13e, 13f; FigJam F5, F6).",
    conditions: "Eve as User in Development, where Page access gives Users Manage AVs and Planning List.",
    simulated: "Both are on from the start, as if saved on Development's Page access.",
    expected: "Dashboard, My Values, Kanban Board, Planning (Planning List, Holiday Registry), Manage, Assigned, Drafts, Task Log Trail, Archive. The Planning List is read only, and Manage AVs has no checkboxes or bulk bar.",
    task: "Check this cycle's plan, then the domain's open AVs.",
  },
];

export const DOMAIN_SETTINGS_SCENARIO: ScenarioDef = {
  id: "admin-06-domain-settings",
  area: "Admin",
  number: "06",
  name: "Domain settings",
  actor: "Super Admin",
  goal: "Find a domain and set what it has, who opens what, and whether it is in use.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=168-296",
  doc: "scenarios/admin-06-domain-settings.md",
  status: "Implemented",
  cases: DOMAIN_SETTINGS_CASES,
};
