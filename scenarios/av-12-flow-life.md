# AV · 12 An AV's life on a flow

**ID:** `av-12-flow-life` (stable; never reused)
**Status:** Implemented in the prototype · Designed on FigJam and approved on 3 Dec 2026 · Needs DS 4.3.0 (`FlowJourney`'s `chosen`, `proposed-backlog`, `proposed-rejected`, `paused` and the Flow card redesign; `FlowChoice`'s `locked`; `NotificationItem`'s `flow-arrived` and `flow-stopped`; `AVTable`'s flow tag; DS #506)
**FigJam:** [AV · 12 An AV's life on a flow](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=147-76) (the life of one AV on a flow, then screen by screen, with the decisions on teal stickies)
**Sources:** V2 Flows, AV VCP-14289; AV · 11 and Admin · 05; the VCP-UX board's Added Value Lifecycle (`84:2710`).
**Cases:** [`src/scenarios/av-12-flow-life.ts`](../src/scenarios/av-12-flow-life.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Follow an Added Value on a flow off AV · 11's straight road: saved as a draft, parked in the Backlog, rejected, edited, at a step that skips some stages, and heard about from the bell.

## Actor, entry points and starting conditions
- **The initiator** (Eve, a user): her Draft's edit page, her AV's page, and the bell.
- **The Admin of a flow's domain**: the AV's page, its ⋮ menu (Move to Backlog, Move to Pending) and Reject.
- The work: Eve's "Plain-language labels on the Domain Budget page", on Product's flow **Build in Development** (Product, then Development). The flow leaves For QA and In QA out at Development's step (Admin · 05's Customize).

## Main steps and decision points
1. **A Draft needs no flow.** It saves without one. **Submit** asks for one when Send it through a flow is chosen: "Choose a flow, or keep it in Product." at Which flow, and the Missing input toast. A Draft that already has a flow chosen keeps it, and its page says **Chosen**, not proposed yet.
2. **A flow can't be changed when editing.** Once the AV is submitted, the edit page shows the AV page's Flow card, read-only, with one line under it: "A flow can't be changed when editing." (DS `FlowChoice` `locked`). Only the Admin, accepting, changes a proposal (AV · 11).
3. **The Backlog before acceptance keeps the proposal**: the Flow card keeps the route, with the AV's own step (Product) selected, Backlog. When it is moved to Pending, Product's Admin decides when accepting it.
4. **A rejection before acceptance keeps it too**: the AV's step says Rejected. Reopened (⋮ → Move to Pending), it is proposed as before.
5. **The Backlog mid-flow pauses the flow** at that step, on every AV on it: Development stays selected, Backlog, on Development's AV and on Product's. Tables carry the flow on the row: "2/2 · Paused", the step the flow is at, the same on every AV of it (decided reviewing DS #506); the flow's name is heard, not shown.
6. **A step's own stages.** The status buttons skip the stages the flow left out (For review → Ready for deploy). The Flow card shows the steps only.
7. **The initiator hears where the flow is**: "Maya Bennett handed off … to Development, the next step of its flow. Pending." and "Marvin Ode rejected …, so its flow stopped at Development."

## Alternatives, failures and recovery
- **Submit with Send it through a flow and no flow**: blocked at Which flow; pick one, or keep it in the domain.
- **Moved out of the Backlog**: a proposal goes back to Pending as it was; a paused flow carries on from its step.
- **A step rejected**: the flow stops there (AV · 11's `stopped`); an Admin reopening the AV resumes it.

## Completion or exit
The flow completes when its last step's review is accepted (AV · 11's `complete`). It stops when a step is rejected. An Admin of the flow's own domain can also **remove the AV from its flow** (⋮ → Remove from flow, Admin · 07), which ends a flow under way: decided 7 Dec 2026, reversing 3 December's "nobody stops a flow on purpose" for this case.

## The Flow card (redesigned 3 Dec 2026, DS #506)
Ali redesigned the card while reviewing DS #506; drawn on FigJam (section `157:458`) and approved on 3 Dec 2026. The route's domains as pills joined by arrows, two to a line; one step selected, its status on hover and focus; no other text. (The status was first drawn in a callout always above the step; Ali moved it to hover and focus the same day, since the callout took the card a line. Since DS 4.4.0 it shows on hover and focus in the callout's shape.)
- **Under way**, every AV of the flow selects the step the flow is at, with that step's AV's status (Q1).
- **The steps are plain**, not links to each domain's AV (Q2). Cases that opened another step's AV from its name now open it with Next.
- **The status is the Status tag**, in the status's own colour (Q3), shown on hover and focus.
- **Before acceptance**, the AV's own domain's step is selected, at the AV's status, even when the route starts elsewhere (Q4).
- **The edit page** shows the same card plus "A flow can't be changed when editing." (Q5).

## Decided (3 Dec 2026, reviewing the FigJam page)
- A step goes through only its domain's own stages, as the flow kept them; the domain stages are enough for the prototype.
- A Draft needs no flow; only Submit does. A Draft that already has one keeps it.
- The Backlog and a rejection before acceptance keep the flow selection.
- Tables (the flow tag) and notifications as drawn are enough.
- A flow can't be changed when editing.
- ~~A flow can't be stopped on purpose.~~ Reversed on 7 Dec 2026: Remove from flow (Admin · 07).
- Admins and Super Admins see flows as a section (the Flows page, Admin · 05). Users see a flow only when creating an AV and on the AV page, not as a section.

## Answered (7 Dec 2026, the Flows check)
- The Flow card is final as built: its status shows the status (In Progress), not the stage, and the card stays under the details.
- Cancelled journeys: Remove from flow (Admin · 07).
- Bulk Handoff moving a flow on: designed (Figma VCP Pages - Flows, section 2317:1438; FigJam AV · 09), not in the prototype yet.

## Cases
| Case | What it shows |
|---|---|
| `draft` | A Draft with no flow; Submit asks for one; once submitted, the Flow card is read-only |
| `backlog` | A Pending AV's proposed flow kept in the Backlog, and proposed again in Pending |
| `rejected` | A proposed flow kept through a rejection before acceptance, and reopened |
| `paused` | Development's step moved to the Backlog: Development selected at Backlog on every AV, and the table's tag |
| `stages` | The status buttons skip the stages the flow left out; the edit page's Flow card is read-only, with its one line |
| `notified` | A user has no Flows page; the bell's two flow notifications; the stopped one opens Development's AV |
