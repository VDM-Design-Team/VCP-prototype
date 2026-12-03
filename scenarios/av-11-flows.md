# AV · 11 Send an AV through a flow

**ID:** `av-11-flows` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 3.3.0 (`FlowChoice`, `AcceptPendingAVModal`'s `flow`, `FlowJourney`, #482–#483); the proposed flow in 3.6.0 (#492); a stopped flow in 3.7.0 (#494); a flow assigned to a domain whose route starts at another in 4.0.0 (#497); the proposed card naming the AV's own Admin in 4.1.0 (#500)
**FigJam:** [AV · 11 Send an AV through a flow](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=112-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Sources:** V2 Flows, AV VCP-14289 (audit briefs ADMIN-D23-01, ADMIN-D34-01). V2's flow select in the accept dialog and its "Cross-Domain Duplication: Domain 3 of 4" card were the functional reference; there is no Figma frame. Moving on, completing and stopping follow the AV lifecycle on the VCP-UX FigJam board (Added Value Lifecycle, `84:2710`): "Simplified AV Cycle Domain to Domain" and "AV Cross site collaboration lifecycle".
**Cases:** [`src/scenarios/av-11-flows.ts`](../src/scenarios/av-11-flows.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Send an Added Value through several domains in turn, along one of its domain's flows, and see where it is on the way. The flows themselves are kept on the Flows page (Admin · 05).

## Actor, entry points and starting conditions
- **The initiator**, in the AV form (new, or editing a Draft): the **Flow** card, under the description and "Initiate to other Domains". Their choice is a proposal. Once the AV is submitted, the card is read-only (AV · 12, decided 3 Dec 2026).
- **The domain's Admin**, accepting a Pending AV: the accept dialog asks the flow question beside Multipart. What the Admin confirms is what happens (decided 2 Dec 2026: the initiator and the Admin both choose).
- **Anyone** who opens an AV on a flow: the **Flow** card under its details.
- Only the flows assigned to the AV's own domain are offered: only that domain sends work along them. Their routes can start at that domain or another (DS 4.0.0, decided 2 Dec 2026). A part of a multipart AV has no choice of its own.

## Main steps and decision points
1. **The Flow card** (DS `FlowChoice`, `variant="card"`): **Keep it in Development** (chosen to begin with) or **Send it through a flow**, then **Which flow**. A chosen flow shows its route, Start step first, and "After Development's part it goes to Quality Assurance, whose Admin accepts it, assigns it and sets its dates." A route that starts at another domain says "It goes to Design (BESA) first, whose Admin accepts it, assigns it and sets its dates." The hint says the Admin sees the choice and can change it.
2. **Submit** (or Save as draft) keeps the choice on the AV for the Admin. The choice is made while the AV is new or a **Draft**: once it is submitted, a flow can't be changed when editing, and the Flow card is read-only (AV · 12, decided 3 Dec 2026). Until it is accepted, the AV's page shows it under the details (DS `FlowJourney`, `proposed`, 3.6.0): "Proposed by Eve Kestrel. Development's Admin decides when accepting it, and can change it.", then the route. The Admin who decides is the AV's own domain's (DS 4.1.0), even when the route starts elsewhere; then the card adds "It goes to Design (BESA) first." A flow deleted since isn't shown there; the accept dialog says it has gone.
3. **Accept** (DS `AcceptPendingAVModal` with `flow`): Multipart (Development's) and **Flow**. Flow opens on the initiator's choice, "Build and check (chosen by Marvin Ode)", or on Keep it in Development when they made none. The Admin keeps it, changes it or keeps the work local, then **Confirm**.
4. **Accepted onto a flow**: "Added Value accepted. “VCP-1201” was accepted. After Development’s part it goes to Quality Assurance." The flow counts one more AV on it (the Flows page's "In use on N AVs").
   **Onto a flow that starts at another domain** (DS 4.0.0): "“VCP-1201” was accepted. It goes to Design (BESA) first, as “VCP-1215”." The System copies the AV to the Start domain, **Pending**, nobody assigned and no dates, as moving on does. The accepted AV is no step of the route: it **tracks the flow** (its journey has no "You're viewing this") and is **completed with it** (the board: "Complete the initiated AV"). With Multipart, each part is copied and tracks its own journey.
5. **The journey** (DS `FlowJourney`), under the details: the flow's name, a summary ("In progress: now at Development, step 1 of 2."), then every visit in route order, each with its status, assignee, dates and points. The visit this page is reads "You're viewing this"; the one the flow is at reads "Now here"; a visit not reached says so and shows nothing else. A domain that comes back is a step of its own. Each other visit's domain opens that domain's AV.
6. **Multipart and a flow**: each part goes through the flow on its own, along the same route; the parent only tracks the parts and has no journey (decided 2 Dec 2026). "“VCP-1201” was split into 3 parts, each tracked on its own and each going through “Build and check”."
7. **Moving on** (the board: "Domain done on AV" → the next domain's work): a step that isn't the flow's last hands off as any AV does (AV · 07's dialog), but with **no review of its own**: its AV is **Completed** and the System **copies the AV to the next domain, Pending**, nobody assigned and no dates. "Handed off. Design (BESA)’s part is completed. The flow carries on in Development, as “VCP-1211”." Every AV on the flow shows it at the next step. The copy carries the AV's content and its files; the demo links stay on the step that handed them off, one click away on the journey.
8. **The next domain's Admin accepts it** (AV · 06's Accept): no flow question and no Multipart, since the AV is on its flow already and its parts would leave the route. Then they assign it and set its dates, as for any AV.
9. **The last step** hands off **for review**, as any AV does: "“VCP-1406” is ready for review." The initiator or an Admin reviews it (the board: "Is the Assignee also the Initiator?"). **Accept** completes the AV **and the flow**, on every AV on it: "“VCP-1406” was completed. It was the last step of “Build in Development”, so the flow is completed." The journey reads "Flow completed. Every domain’s part is done."

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Send it through a flow, no flow picked, Submit | "Missing input: Please select a Flow before submitting." and "Choose a flow, or keep it in Development." at Which flow; focus goes there | Pick a flow, or keep it in Development |
| Save as draft with no flow picked | Saved; no flow is kept | Choose one before submitting |
| The domain has no flows | Send it through a flow is off: "Partners has no flows yet." | Keep it in the domain; an Admin adds a flow (Admin · 05) |
| The initiator's flow was deleted since | Nothing chosen in its place; a warning names it: "The flow Marvin Ode chose is no longer offered…" | Choose another, or keep it in Development |
| Confirm with Send it through a flow and no flow | Not accepted: "Choose a flow, or keep it in Development." at Which flow, with focus there | Pick one, or keep it local |
| A domain's part completed, the flow not | "Design (BESA)'s part is completed. The flow carries on in Development." | — |
| The flow edited or deleted while an AV is on it | The AV keeps the route it started with (Admin · 05, decided 2 Dec 2026) | — |
| The next domain's Admin **rejects** the step (AV · 06's Reject, with a reason) | "“VCP-1406” was rejected, so “Build in Development” stops at Development." The **flow stops** there, on every AV on it (DS `FlowJourney` `stopped`): "Flow stopped at Development, step 2 of 2.", that step "Stopped here", and on an earlier step "Design (BESA)’s part is completed. The flow stopped at Development." | An Admin reopens the AV (⋮ → Move to Pending, Backlog or Draft): the flow goes on from that step |
| The next domain's Admin moves the step to the Backlog | The flow waits there: still in progress, the step's status Backlog | Move it back when the domain can take it on |
| The last step's review is rejected | Back to the domain's last step, as AV · 07; the flow stays at that step | Fix it and hand off again |
| The next step is in a domain the prototype doesn't run (Quality Assurance, Content…) | Simulated: the journey keeps that step as Pending, with no AV page | — |

## Completion or exit
An AV accepted onto a flow, its journey on its page; or kept in its domain, as before.

## Decided (2 Dec 2026, the flow editor redesign)
- **A flow is assigned to one domain, and its route can start at any domain.** An AV accepted onto one that starts elsewhere is sent there first: the System copies it to the Start domain, Pending, like moving on. The AV that was accepted tracks the flow and is completed with it.

## Decided (2 Dec 2026, reviewing moving on)
- **Only the last step goes to Review.** The board sets "AV set to Review" on both the initiating domain's AV and the working one's; in a flow every step's domain does a part, so each earlier step is Completed at its own handoff, and the last step's review completes the flow.
- **A rejected review at the end is handled as any AV's** (AV · 07): back to the last step's domain, and back to Pending once the 1 Dec 2026 rule is built. The flow stays at its last step; it doesn't go back to the first domain as the board draws it.

## Not built yet (open)
- **Cancelled journeys.** Neither the board nor the audit has them: an initiator or Admin calling the whole flow off.
- **Who sees a domain's flows** (part 6 of VCP-14289) waits on the Domains AV (VCP-14294).

## Cases
| Case | Shows |
|---|---|
| `propose` | The initiator chooses Build and check in her Draft's form and submits |
| `accept` | The Admin accepts onto the initiator's flow; the journey starts |
| `elsewhere` | The Admin accepts onto Design first, a Development flow that starts at Design (BESA): a Pending copy in Design, and Development's AV tracks the flow |
| `flow-gone` | The initiator's flow was deleted: a warning, a blocked Confirm, another flow chosen |
| `multipart` | Multipart and a flow: each part on the flow, none on the parent |
| `follow` | One piece of work seen from two visits: Design's done, Development now |
| `move-on` | Design's step hands off: Completed, and a Pending copy in Development |
| `accept-next` | Development's Admin accepts the step the flow brought: no flow or Multipart question |
| `complete` | The last step hands off for review; accepting it completes the flow on every AV |
| `stopped` | Development's Admin rejects the step: the flow stops, and Design's AV says so |
