import { DOMAIN_SETTINGS_PATH, settingsPathOf } from "@/data/domain-settings";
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
      onPage("Product's page, on Modules: seven areas, each on or off. Nothing in one is deleted when it's off. No Chat; Kanban is Development's only (Figma B1)."),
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
