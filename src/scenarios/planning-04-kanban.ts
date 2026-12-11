import { DOMAIN_SETTINGS_PATH, settingsPathOf } from "@/data/domain-settings";
import { KANBAN_SCENARIO_ID, type KanbanSetup } from "@/data/kanban";
import type { CaseDef, CaseStep, ScenarioDef } from "./types";

/**
 * Planning · 04 Kanban board — the scenario doc is `scenarios/planning-04-kanban.md`, the FigJam page is "Planning · 04
 * Kanban board". Development's board (V2 AV 13, VCP-14299; Figma VCP Pages - Flows → Kanban Board, K1–K20): one cycle's
 * AVs by stage, moved by dragging, by the keyboard or with ⋯ → Move to…, under V2's rules. The FigJam's eight cases, then
 * the ones decided on 9 Dec 2026 (K19, K19b, K20) and the Page access row (K15, K16).
 */

const PATH = "/kanban";
const on = (text: string, target = "step:kanban"): CaseStep => ({ text, target, path: PATH });
/* A step in a dialog or a menu: no outline (it covers the board). */
const say = (text: string): CaseStep => ({ text, path: PATH });
const press = (text: string, target: string): CaseStep => ({ text, target, path: PATH, action: true });
const enter = (text: string, fields: Record<string, string>): CaseStep => ({ ...on(text), enter: fields });
const drop = (text: string, card: string, column: string): CaseStep => ({ ...on(text), drop: { row: card, on: column } });

const base = { status: "Implemented", testing: "Not tested", start: PATH } as const;
const admin = { ...base, role: "admin", setup: {} } as const;
const user = { ...base, role: "user", setup: {} } as const;
const sample = "Development's sample AVs; today 05/11/2026, in Cycle 44 (27/10–09/11/2026).";
const CYCLES_OFF = { modulesOff: { Development: ["cycles"] } } as const;

export const KANBAN_CASES: readonly CaseDef<KanbanSetup>[] = [
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.board`,
    steps: [
      on("Kanban Board is in Development's rail, after Planning. It opens on today's cycle, Cycle 44: its seven AVs in nine columns, To Do to Completed, each with its count. The board scrolls sideways."),
      on("A card: its ID, title (a link to the AV), Tags, Urgency, Type, points, who's on it and the due date. VCP-1207's is amber: due tomorrow. Handoff and Completed end the board: they're how an AV ends, not stages of the work."),
      enter("Search by title or ID: “price”. Type it, or press Next.", { "Search by title or ID": "price" }),
      on("Only VCP-1111 is left. Each count reads what matches of what the column holds (In Progress: 1 of 3); the other columns say No matches, with Clear filters."),
      press("Press Reset Filters, or Next.", "button:Reset Filters"),
      enter("Filters: Assignee, Team, Urgency and Tags. Pick Jack Morgan as the Assignee, or press Next.", { Assignee: "Jack Morgan" }),
      on("His three cards: VCP-1109 in In Progress, VCP-1204 in In QA, which he shares with Eve, and VCP-1207 in Handoff."),
      press("Press Reset Filters, or Next.", "button:Reset Filters"),
      enter("The cycle: pick C45, or press Next.", { Cycle: "C45" }),
      on("Cycle 45 is all To Do: four AVs accepted into it and not started. Leave the board and come back: the cycle, search and filters are as you left them."),
    ],
    name: "See a cycle's work",
    demonstrates: "The board, its card, search, the filters and the cycle (K1, K2; FigJam A1, A2, D1).",
    conditions: `Eve as a Development Admin. ${sample}`,
    simulated: "The board reads the prototype's AVs; nothing is fetched or saved. A card's place in its column isn't kept.",
    expected: "Each search, filter and cycle shows only its AVs, and the counts follow.",
    task: "As an admin, see where this cycle's work stands, then what Jack is working on.",
  },
  {
    ...user,
    id: `${KANBAN_SCENARIO_ID}.user`,
    steps: [
      on("Eve as a User. Her rail has Kanban Board after My Values. She sees only her own AVs: VCP-1204, which she's on, and VCP-1207, which she raised. The counts are hers. Her filters are Urgency and Tags only."),
      press("Press ⋯ on VCP-1204, or Next.", "button:More actions for VCP-1204"),
      say("Copy ›, View Details and Move to… ›: no Edit or Delete, since she didn't raise it (the AV page offers her neither). Move to… lists only the stages either side, For QA and Ready for deploy: a User moves a card one stage at a time. Press Escape."),
      drop("Drag VCP-1204 to Ready for deploy, or press Next (Space, the arrow, Space). The columns it can go to get a dashed edge; the rest fade.", "VCP-1204", "Ready for deploy"),
      on("It's in Ready for deploy, and a toast says so, as the AV page's status buttons do."),
      drop("Now try two stages back, to For QA. Press Next to do it with the keys.", "VCP-1204", "For QA"),
      on("Refused on the spot: For QA was faded, the card stays in Ready for deploy, and a screen reader hears that it can't move there. No toast: nothing was sent."),
    ],
    name: "A User's board",
    demonstrates: "A User's view, her card's menu and the one-stage rule (K11, K12; FigJam A3, B4).",
    conditions: `Eve as a User in Development. ${sample}`,
    simulated: "Which AVs a User sees is what her lists show her: those she's on or raised.",
    expected: "One stage either side moves; two stages is refused and the card stays.",
    task: "As a developer, move your AV on to Ready for deploy.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.move`,
    steps: [
      drop("Drag VCP-1102 from To Do two stages, to For review, or press Next.", "VCP-1102", "For review"),
      on("It's in For review. An Admin moves a card to any stage from To Do to Confirmed prod; Handoff and Completed fade while it's dragged."),
      press("Press ⋯ on VCP-1105, or Next.", "button:More actions for VCP-1105"),
      say("Copy ›, View Details, Edit, Move to… › (every other work stage) and Delete: what the AV page offers an Admin. Open Move to… and pick In QA, or press Escape."),
    ],
    name: "Move a card",
    demonstrates: "An Admin's moves, by dragging or Move to… (K2, K5; FigJam B1, B2, B3).",
    conditions: `Eve as a Development Admin. ${sample}`,
    simulated: "A move saves at once, with the AV page's toast. The AV page's checks and its confirmation aren't in the prototype.",
    expected: "The card lands in the column, and the counts follow.",
    task: "As an admin, move the template editor on to review.",
  },
  {
    ...user,
    id: `${KANBAN_SCENARIO_ID}.complete`,
    steps: [
      on("VCP-1207 is in Handoff: Jack handed it off. Eve raised it, so she reviews it: only its initiator or a Development Admin can move it on, and only to Completed."),
      drop("Drag VCP-1207 to Completed, or press Next.", "VCP-1207", "Completed"),
      press("Today's review dialog opens over the board, with Development's Require Cypress Test Script; the card stays in Handoff while it's open. Reject opens the rejection dialog; Close leaves it where it was. Press Accept, or Next.", "button:Accept"),
      on("It's in Completed, and a toast says so. A Completed card can't be moved: Reopen stays on the AV page."),
    ],
    name: "Complete a handed-off AV",
    demonstrates: "Handoff → Completed through the review (K3, K4; FigJam C1, C2, C3).",
    conditions: `Eve as a User who raised VCP-1207, handed off by Jack Morgan. ${sample}`,
    simulated: "Accept completes it at once; Reject sends it back to Confirmed prod, as on the AV page.",
    expected: "Accepted, the card is in Completed; closed, it stays in Handoff.",
    task: "Jack has handed off the AV you asked for. Review it from the board.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.nothing`,
    start: `${PATH}?cycle=c99`,
    setup: { loadFails: true },
    steps: [
      on("The board couldn't load: a red banner with Retry, and no search or filters."),
      press("Press Retry, or Next.", "button:Retry"),
      on("A moment's skeleton, then the board. This link named a cycle that doesn't exist, so none is chosen: the cycle field says Select cycle, and that's the way on. No button."),
      enter("Pick C46, or press Next.", { Cycle: "C46" }),
      on("Cycle 46 has nothing planned yet: it says so in place of the columns. Plan this cycle opens the Planning List, for people who can plan."),
      enter("Pick C44, then search for “zzz”. Or press Next.", { Cycle: "C44", "Search by title or ID": "zzz" }),
      on("No matches: every column says so, each with Clear filters, and each count reads 0 of its total."),
      press("Press Clear filters, or Next.", "button:Clear filters"),
      on("The search is cleared and Cycle 44's seven AVs are back. Clear filters clears the search and the filters, never the cycle."),
    ],
    name: "When there's nothing to show",
    demonstrates: "Loading, a failed load and Retry, no cycle, an empty cycle and no matches (K6–K10; FigJam E1–E4, D1).",
    conditions: `Eve as a Development Admin, opening a saved link to a cycle that doesn't exist. ${sample}`,
    simulated: "The first load fails; Retry takes a moment, then works.",
    expected: "Each state says what happened and the way on.",
    task: "Open the board from an old link, and find this cycle's work.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.refused`,
    setup: { refuse: { reason: "not-saved" } },
    steps: [
      drop("Drag VCP-1105 from For QA to In QA, or press Next.", "VCP-1105", "In QA"),
      on("The save failed: VCP-1105 is back in For QA, and a red toast, Added Value not moved, says why, with Retry. It stays until you close it."),
      press("Press Retry on the toast, or Next.", "button:Retry"),
      on("Sent again, it's in In QA, and focus went with the card."),
    ],
    name: "A move that wasn't saved",
    demonstrates: "A refused move, with Retry (K19; DS addedValueNotMoved).",
    conditions: `Eve as a Development Admin; the connection drops for her first move. ${sample}`,
    simulated: "The first move fails to save; Retry works.",
    expected: "The card goes back, the toast says why, and Retry moves it.",
    task: "As an admin, move the warehouse sync on to QA.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.moved-first`,
    setup: { refuse: { reason: "moved-first", to: "ready-for-deploy", by: "Alice Carter" } },
    steps: [
      drop("Drag VCP-1105 from For QA to In QA, or press Next.", "VCP-1105", "In QA"),
      on("Alice had already moved it, to Ready for deploy. The card shows where it is now, and the toast says someone else moved it first. No Retry: the move no longer fits."),
    ],
    name: "Someone moved it first",
    demonstrates: "A move refused because the AV changed meanwhile (K19b).",
    conditions: `Eve as a Development Admin; Alice Carter moves VCP-1105 just before her. ${sample}`,
    simulated: "Alice's move is saved first; Eve's is refused.",
    expected: "The card is where Alice put it, and the toast says so.",
    task: "As an admin, move the warehouse sync on to QA.",
  },
  {
    ...user,
    id: `${KANBAN_SCENARIO_ID}.access`,
    setup: { accessOffOnMove: true },
    steps: [
      on("Eve as a User, with the board open. Meanwhile a Super Admin turns the Kanban Board's User access Off (Development › Page access). Nothing is pushed to her open board."),
      drop("Drag VCP-1204 to Ready for deploy, or press Next.", "VCP-1204", "Ready for deploy"),
      on("Her move was the next request: it's refused, and the board gives way to Access Denied, which takes focus. Her rail lost Kanban Board at the same moment. A search, a filter, the cycle or opening a card would have done the same.", "step:kanban-denied"),
    ],
    name: "Access turned off while it's open",
    demonstrates: "An access change reaching an open board on its next request (K18; FigJam F4).",
    conditions: `Eve as a User; a Super Admin turns her board access Off while she has it open. ${sample}`,
    simulated: "The Super Admin's change is saved as Eve moves the card.",
    expected: "The move is refused and she sees Access Denied; Go Back goes to the page before.",
    task: "As a developer, move your AV on to Ready for deploy.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.cycles-off`,
    settings: CYCLES_OFF,
    steps: [
      on("Cycles is off for Development, so the board is off: it says why and who can turn it on. No button: an Admin has nothing to do here. Kanban Board has left the rail, and Planning keeps only Holiday Registry, which isn't Cycles' (Admin · 06, Figma 13c); this page is reached from a saved link."),
      on("Nothing is lost: the AVs, the cycles and the board's saved access stay. Turning Cycles on brings the board back as it was."),
    ],
    name: "Cycles off",
    demonstrates: "The board while Development's Cycles is off (K17; FigJam F3).",
    conditions: `Eve as a Development Admin; a Super Admin has turned Cycles off for Development. ${sample}`,
    simulated: "Cycles is off from the start, as if saved on Development's Domain settings.",
    expected: "The board says it's off; the rail has no Planning or Kanban Board.",
    task: "Open the board from a saved link.",
  },
  {
    ...base,
    role: "super-admin",
    setup: {},
    id: `${KANBAN_SCENARIO_ID}.cycles-off-super-admin`,
    settings: CYCLES_OFF,
    steps: [
      on("A Super Admin sees the same page, with the way back: Open Domain settings. Her rail never has Kanban Board."),
      press("Press Open Domain settings, or Next.", "button:Open Domain settings"),
      {
        text: "Development's Domain settings, on Modules: Cycles is off. Turning it on and saving brings the board and Planning's pages back as they were.",
        target: "step:domain-settings",
        path: DOMAIN_SETTINGS_PATH,
      },
    ],
    name: "Cycles off, as a Super Admin",
    demonstrates: "The Super Admin's version of the page, with Open Domain settings (K20, decided 9 Dec 2026).",
    conditions: `Eve as the Super Admin; Cycles is off for Development. ${sample}`,
    simulated: "Cycles is off from the start, as if saved on Development's Domain settings.",
    expected: "Open Domain settings opens Development's settings, where Cycles is turned on.",
    task: "As the Super Admin, bring the Kanban Board back.",
  },
  {
    ...admin,
    id: `${KANBAN_SCENARIO_ID}.other-domain`,
    domain: "Product",
    steps: [
      on("Eve as a Product Admin opens a saved Kanban link. Only Development has a board: Current's Access Denied page, with Go Back. Her Product rail has no Kanban Board.", "step:kanban-denied"),
    ],
    name: "From another domain",
    demonstrates: "Access Denied for a domain with no board (K14; FigJam F5).",
    conditions: "Eve as an Admin in Product, opening a saved link to the board.",
    simulated: "Nothing: the page checks the domain.",
    expected: "Access Denied; Go Back goes to the page before, or the Dashboard.",
    task: "As a Product admin, open a Kanban link a developer sent you.",
  },
  {
    ...base,
    role: "super-admin",
    setup: {},
    id: `${KANBAN_SCENARIO_ID}.page-access`,
    start: settingsPathOf("Development"),
    steps: [
      {
        text: "Development's Domain settings. Press Page access, or Next.",
        target: "button:Page access",
        path: DOMAIN_SETTINGS_PATH,
        action: true,
      },
      {
        text: "Under Cycles: Planning List, then Kanban Board, with an Admin and a User switch, both On unless saved Off. Turn User off and save, and Development's Users lose the row and the page. Only Development has the row.",
        target: "step:domain-settings",
        path: DOMAIN_SETTINGS_PATH,
      },
      {
        text: "Turn Cycles off on Modules, and the Kanban Board row greys out with the rest of Cycles, keeping its switches for when Cycles is back.",
        target: "step:domain-settings",
        path: DOMAIN_SETTINGS_PATH,
      },
    ],
    name: "Who can open the board",
    demonstrates: "The board's row in Development's Page access (K15, K16; FigJam F1, F2; DS 6.2.0).",
    conditions: "Eve as the Super Admin, on Development's Domain settings.",
    simulated: "Saving changes the prototype's rails and the board at once.",
    expected: "The row is in Cycles, after Planning List; with Cycles off it greys out.",
    task: "As the Super Admin, see who can open Development's Kanban Board.",
  },
];

export const KANBAN_SCENARIO: ScenarioDef = {
  id: KANBAN_SCENARIO_ID,
  area: "Planning",
  number: "04",
  name: "Kanban board",
  actor: "Dev Admin, User",
  goal: "See a cycle's work by stage, and move it along under the same rules as the AV page.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=179-425",
  doc: "scenarios/planning-04-kanban.md",
  status: "Implemented",
  cases: KANBAN_CASES,
};
