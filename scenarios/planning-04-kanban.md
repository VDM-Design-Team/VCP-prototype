# Planning · 04 Kanban board

**ID:** `planning-04-kanban` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Built from the design system's `KanbanPage` (4.3.0; Cycles off for a Super Admin and the refused-move toast `addedValueNotMoved` in 6.2.0), `ReviewAVModal`, `ConfirmDeleteAVModal`, `AccessDenied` and `DomainSettingsPage`'s Page access
**FigJam:** [Planning · 04 Kanban board](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=179-425) (decision diagram, then screen by screen; approved 3 Dec 2026)
**Figma sources:** VCP Pages - Flows → [Kanban Board](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2195-3065), section "Kanban · V2 structure in VCP UI": K1–K18 (final 3 Dec 2026), K19, K19b and K20 (decided 9 Dec 2026).
**Sources:** V2 Kanban on staging (read only), AV VCP-14299 (audit briefs USER-D10-01, SA-D35-01; SA-D33, D34, D36 and D39 for open pages).
**Cases:** [`src/scenarios/planning-04-kanban.ts`](../src/scenarios/planning-04-kanban.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
See where a cycle's work stands, stage by stage, and move it along without opening each AV, under the same rules as the AV page.

## Actor, entry points and starting conditions
- **A Development Admin** sees every AV of the cycle, with the Assignee and Team filters, and moves any card between the work stages. **A Development User** sees only the AVs her lists show her (those she's on or raised), with Urgency and Tags only, and moves her own card one stage either side. A **Super Admin** never has the row in her rail; she reaches the page from a link.
- **Kanban Board** is a row of Development's rail: after My Values, for an Admin and a User (K11). Only Development has a board. Outside Development an Admin has the plain Admin rail, with no Kanban Board and no Planning (K14).
- Sample data: Development's AVs; today is 05/11/2026, in **Cycle 44** (27/10–09/11/2026), which holds seven AVs: VCP-1102 To Do, VCP-1109, 1111 and 1115 In Progress, VCP-1105 For QA, VCP-1204 In QA (Eve and Jack), VCP-1207 Handoff (raised by Eve, handed off by Jack). Cycle 45 has four in To Do; Cycle 46 has none.

## Main steps and decision points
1. **The board** (K1, K2): the cycle's AVs in nine columns, **To Do, In Progress, the domain's own steps (For review, For QA, In QA, Ready for deploy, Confirmed prod), Handoff, Completed**, each with its count; the row scrolls sideways. A card shows its ID, title (a link to the AV), Tags, Urgency, Type, points, the people on it and the due date (amber within three days, red when late).
2. **Find**: search by title or ID; **Filters** opens Assignee, Team, Urgency and Tags (a User: Urgency and Tags); **Reset Filters** clears them. The **cycle** field, top right, picks the cycle. While a search or filter is on, each count reads matches of the total. The cycle, search and filters are kept when you leave the board and come back.
3. **Move a card**: drag it; or with the keyboard, Space, the arrows, Space (Escape puts it back); or ⋯ → **Move to…**. The columns it may go to get a dashed edge while it's dragged; the rest fade. A move saves at once, with the AV page's toast: "Status updated", "“VCP-1102” moved to For review."
   - **An Admin** moves a card to any work stage, To Do to Confirmed prod.
   - **A User** moves only a card she's on, and only to the stage either side (V2's task rule). Any other drop is refused on the spot: the card stays, and a screen reader hears that it can't move there. No toast, since nothing was sent.
4. **Complete** (K3, K4): a Handoff card moves only to Completed, and only for its initiator or a Development Admin. That move opens today's **review dialog** over the board (Development: Require Cypress Test Script); the card stays in Handoff while it's open. **Accept** completes it; **Reject** asks for a reason and sends it back to Confirmed prod (as on the AV page); **Close** leaves it in Handoff and focus goes back to the card's ⋯.
5. **The card's ⋯ menu**: Copy › (Copy ID, Copy Link), View Details, Edit, Move to… ›, Delete. Edit and Delete only for an Admin and the AV's initiator (K12, K13). A Completed card has no Move to…: Reopen stays on the AV page.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| The board is loading (K8) | A skeleton of the filter row and six columns | — |
| It couldn't load (K9) | A red banner, "We couldn't load the board", with Retry; no search or filters | **Retry**: focus goes to the board, and it loads |
| A link to a cycle that doesn't exist (K10) | "No cycle selected"; the cycle field reads Select cycle | Pick a cycle; there's no button |
| A cycle with nothing planned (K6) | "No added values in this cycle yet", in place of the columns; **Plan this cycle** for a Development Admin | Plan this cycle opens the Planning List |
| A search or filter matches nothing (K7) | Every column says No matches, with Clear filters; each count reads 0 of its total | **Clear filters** (search and filters, never the cycle) |
| A move's save fails (K19) | The card goes back; a red toast, "Added Value not moved", "VCP-1105 stays in For QA. Check your connection, then try again.", with **Retry**. It stays until closed | **Retry** sends the move again; focus goes with the card |
| Someone moved it first (K19b) | The card is where they put it; the toast says so. No Retry | — |
| Access turned off while it's open (K18) | Nothing is pushed: the next move is refused and **Access Denied** takes the board's place, with focus on its heading; the rail loses the row at the same moment | Go Back: the page before, or the Dashboard |
| Cycles off for Development (K17) | "The Kanban Board is off", why, and who can turn it on. No button. Planning and Kanban Board leave the rail | Ask a Super Admin |
| Cycles off, as a Super Admin (K20) | The same page, with **Open Domain settings** | It opens Development's settings on Modules, where Cycles is turned on |
| Another domain (K14) | Current's **Access Denied** page | Go Back |

## Who can open it (K15, K16)
Development's **Domain settings › Page access** has a **Kanban Board** row in Cycles, after Planning List, with an Admin and a User switch, both On unless saved Off. With Cycles off the row greys out with the rest of Cycles and keeps its switches. No other domain has the row. Saving changes the rails and the board at once.

## Completion or exit
- **Done:** the cycle's work is where it really is, and anything handed off is reviewed.

## The prototype's own rules
- **What a User sees** is what her lists show her: the AVs she's on (Assigned) and raised (My Values).
- **No server**: a move saves at once. The refused moves (K19, K19b) and access turned off (K18) are set up by their cases, and happen to the case's first move. Only a move is a "next request" here; a search, a filter or the cycle don't check access in the prototype.
- **A card's place in its column isn't kept**: cards sit in the AV list's order.
- **The board's sideways scroll isn't kept** when you come back; the cycle, search and filters are.
- **Close after a keyboard drop** gives focus back to the card that was held, not its ⋯.
- **An AV following its flow from outside the route** (AV · 11) has no moves here, as it has no status buttons on its page: the flow's steps move it.
- **After a delete** focus goes to the card that takes its place in the column, else the one before, else the stage. **Edit** opens as from the other lists: leaving the edit page opens the AV's page, whose back arrow returns to the board.

## Decided
- 3 Dec 2026 (Ali): copy V2's board exactly, drawn with our design system; Handoff → Completed opens today's review; Clear filters in every empty column; the ⋯ menu offers what the AV page offers that person; errors are a red banner with Retry; another domain gets Access Denied; Cycles off is our EmptyState with no button; an access change reaches an open board on its next request.
- 7 Dec 2026 (DS #513): Move to… and dragging go between work stages only; Handoff is reached from the AV page.
- 9 Dec 2026: a refused move is "Added Value not moved" (K19, K19b); a Super Admin's Cycles off has Open Domain settings (K20).
- 9 Dec 2026, review of VCP-prototype#101 (Ali):
  - **Stage names** are Development's own steps, as on the AV page: a domain names its steps (Admin · 04), so Figma's V2 names are sample data.
  - **A move has no confirmation**: the board does what the AV page does, the toast only. FigJam B3's "checks and confirmation" is reworded when Planning · 04 is re-shot.
  - **Handoff by drop**: the Figma K11 note now says the board can't hand off (DS #513). FigJam's "The handoff form" box, its AV · 07 exit and the yellow sticky are fixed when Planning · 04 is re-shot.
  - **Edit and Delete for a User** stay as K12 draws (only on an AV she raised). The AV page's ⋮ (DS `DetailCardMenu`) still gives every User both; bringing it in line is a separate DS change.
  - **Outside Development an Admin's rail has no Planning**, as K14 and the DS's rails draw it.
  - **The Kanban module**: Development's Modules tab is drawn in Figma first, without a Kanban module; then it leaves the prototype.
- 9 Dec 2026 (Ali): Development's Modules tab is Figma 04b: seven areas, no Kanban module, and the Cycles line names the Kanban Board. The prototype follows it.
- 9 Dec 2026 (Ali): the AV page's ⋮ follows K12 too (Figma `2425:9170`, DS 6.5.0 `DetailCardMenu` `initiator`): a User who didn't raise the AV gets no ⋮ there either. The board and the AV page now offer her the same.

## Unresolved questions
- **K13, a card she isn't on.** A User sees only her own AVs here, so the card with Copy and View Details only never shows.
- **FigJam** has no case for K19, K19b, K20 or the Page access row: they were decided after it was approved. Its screens are Figma's; it is re-shot from the prototype after merge, with B3 and the handoff-form box and sticky reworded.
