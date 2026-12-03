# AV · 12 An AV's life on a flow

**ID:** `av-12-flow-life` (stable; never reused)
**Status:** Implemented in the prototype · Designed on FigJam and approved on 3 Dec 2026 · Needs DS 4.2.0 (`FlowJourney`'s `chosen`, `proposed-backlog`, `proposed-rejected`, `paused` and a step's `stages`; `FlowChoice`'s `locked`; `NotificationItem`'s `flow-arrived` and `flow-stopped`; `AVTable`'s flow tag; DS #506)
**FigJam:** [AV · 12 An AV's life on a flow](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=147-76) (the life of one AV on a flow, then screen by screen, with the decisions on teal stickies)
**Sources:** V2 Flows, AV VCP-14289; AV · 11 and Admin · 05; the VCP-UX board's Added Value Lifecycle (`84:2710`).
**Cases:** [`src/scenarios/av-12-flow-life.ts`](../src/scenarios/av-12-flow-life.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Follow an Added Value on a flow off AV · 11's straight road: saved as a draft, parked in the Backlog, rejected, edited, at a step that skips some stages, and heard about from the bell.

## Actor, entry points and starting conditions
- **The initiator** (Eve, a user): her Draft's edit page, her AV's page, and the bell.
- **The Admin of a flow's domain**: the AV's page, its ⋮ menu (Move to Backlog, Move to Pending) and Reject.
- The work: Eve's "Plain-language labels on the Domain Budget page", on Design (BESA)'s flow **Build in Development** (Design (BESA), then Development). The flow leaves For QA and In QA out at Development's step (Admin · 05's Customize).

## Main steps and decision points
1. **A Draft needs no flow.** It saves without one. **Submit** asks for one when Send it through a flow is chosen: "Choose a flow, or keep it in Design (BESA)." at Which flow, and the Missing input toast. A Draft that already has a flow chosen keeps it, and its page says **Chosen**, not proposed yet.
2. **A flow can't be changed when editing.** Once the AV is submitted, the edit page's Flow card is read-only (DS `FlowChoice` `locked`): "Build in Development, proposed by Eve Kestrel." with "A flow can't be changed when editing. Design (BESA)'s Admin decides when accepting it."; on an AV already on its flow, "On Build in Development. Now at Development, step 2 of 2." Only the Admin, accepting, changes a proposal (AV · 11).
3. **The Backlog before acceptance keeps the proposal**: "Proposed by Eve Kestrel, not started: the AV is in the Backlog. When it is moved to Pending, Design (BESA)'s Admin decides when accepting it."
4. **A rejection before acceptance keeps it too**: "…not started: the AV was rejected before it was accepted. If it is reopened, Design (BESA)'s Admin decides again." Reopened (⋮ → Move to Pending), it is proposed as before.
5. **The Backlog mid-flow pauses the flow** at that step, on every AV on it: "Paused at Development, step 2 of 2: Development's AV is in the Backlog. The flow carries on when it is moved out.", "Paused here" instead of "Now here", and on Design's AV "The flow is paused at Development." Tables carry the flow on the row: "Build in Development · 2/2 · Paused".
6. **A step's own stages.** The status buttons skip the stages the flow left out (For review → Ready for deploy), and the Flow card lists the step's stages under the visit you are viewing, then "2 stages left out: For QA, In QA".
7. **The initiator hears where the flow is**: "Maya Bennett handed off … to Development, the next step of its flow. Pending." and "Marvin Ode rejected …, so its flow stopped at Development."

## Alternatives, failures and recovery
- **Submit with Send it through a flow and no flow**: blocked at Which flow; pick one, or keep it in the domain.
- **Moved out of the Backlog**: a proposal goes back to Pending as it was; a paused flow carries on from its step.
- **A step rejected**: the flow stops there (AV · 11's `stopped`); an Admin reopening the AV resumes it.

## Completion or exit
The flow completes when its last step's review is accepted (AV · 11's `complete`). **Nobody stops a flow on purpose** (decided 3 Dec 2026): it stops only when a step is rejected.

## Decided (3 Dec 2026, reviewing the FigJam page)
- A step goes through only its domain's own stages, as the flow kept them; the domain stages are enough for the prototype.
- A Draft needs no flow; only Submit does. A Draft that already has one keeps it.
- The Backlog and a rejection before acceptance keep the flow selection.
- Tables (the flow tag) and notifications as drawn are enough.
- A flow can't be changed when editing.
- A flow can't be stopped on purpose.
- Admins and Super Admins see flows as a section (the Flows page, Admin · 05). Users see a flow only when creating an AV and on the AV page, not as a section.

## Not built yet (open)
- Whether the journey shows a step's stage (For review) as well as its status.
- Where the Flow card sits on the AV page.
- Cancelled journeys, and bulk handoff (AV · 09) moving a flow on.

## Cases
| Case | What it shows |
|---|---|
| `draft` | A Draft with no flow; Submit asks for one; once submitted, the Flow card is read-only |
| `backlog` | A Pending AV's proposed flow kept in the Backlog, and proposed again in Pending |
| `rejected` | A proposed flow kept through a rejection before acceptance, and reopened |
| `paused` | Development's step moved to the Backlog: the flow paused on every AV, and the table's tag |
| `stages` | The status buttons skip the stages the flow left out; the edit page's Flow card is read-only |
| `notified` | A user has no Flows page; the bell's two flow notifications; the stopped one opens Development's AV |
