# AV · 11 Send an AV through a flow

**ID:** `av-11-flows` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 3.3.0 (`FlowChoice`, `AcceptPendingAVModal`'s `flow`, `FlowJourney`, #482–#483); the proposed flow in 3.6.0 (#492)
**FigJam:** not drawn yet
**Sources:** V2 Flows, AV VCP-14289 (audit briefs ADMIN-D23-01, ADMIN-D34-01). V2's flow select in the accept dialog and its "Cross-Domain Duplication: Domain 3 of 4" card were the functional reference; there is no Figma frame.
**Cases:** [`src/scenarios/av-11-flows.ts`](../src/scenarios/av-11-flows.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Send an Added Value through several domains in turn, along one of its domain's flows, and see where it is on the way. The flows themselves are kept on the Flows page (Admin · 05).

## Actor, entry points and starting conditions
- **The initiator**, in the AV form (new, or editing one that isn't accepted yet: Draft, Pending, Backlog, Rejected): the **Flow** card, under the description and "Initiate to other Domains". Their choice is a proposal.
- **The domain's Admin**, accepting a Pending AV: the accept dialog asks the flow question beside Multipart. What the Admin confirms is what happens (decided 2 Dec 2026: the initiator and the Admin both choose).
- **Anyone** who opens an AV on a flow: the **Flow** card under its details.
- Only the AV's own domain's flows are offered: a flow starts at its owner, and only that domain sends work along it. A part of a multipart AV has no choice of its own.

## Main steps and decision points
1. **The Flow card** (DS `FlowChoice`, `variant="card"`): **Keep it in Development** (chosen to begin with) or **Send it through a flow**, then **Which flow**. A chosen flow shows its route, the owner first, and "After Development's part it goes to Quality Assurance, whose Admin accepts it, assigns it and sets its dates." The hint says the Admin sees the choice and can change it.
2. **Submit** (or Save as draft) keeps the choice on the AV for the Admin. Until it is accepted, the AV's page shows it under the details (DS `FlowJourney`, `proposed`, 3.6.0): "Proposed by Eve Kestrel. Development's Admin decides when accepting it, and can change it.", then the route. A flow deleted since isn't shown there; the accept dialog says it has gone.
3. **Accept** (DS `AcceptPendingAVModal` with `flow`): Multipart (Development's) and **Flow**. Flow opens on the initiator's choice, "Build and check (chosen by Marvin Ode)", or on Keep it in Development when they made none. The Admin keeps it, changes it or keeps the work local, then **Confirm**.
4. **Accepted onto a flow**: "Added Value accepted. “VCP-1201” was accepted. After Development’s part it goes to Quality Assurance." The flow counts one more AV on it (the Flows page's "In use on N AVs").
5. **The journey** (DS `FlowJourney`), under the details: the flow's name, a summary ("In progress: now at Development, step 1 of 2."), then every visit in route order, each with its status, assignee, dates and points. The visit this page is reads "You're viewing this"; the one the flow is at reads "Now here"; a visit not reached says so and shows nothing else. A domain that comes back is a step of its own. Each other visit's domain opens that domain's AV.
6. **Multipart and a flow**: each part goes through the flow on its own, along the same route; the parent only tracks the parts and has no journey (decided 2 Dec 2026). "“VCP-1201” was split into 3 parts, each tracked on its own and each going through “Build and check”."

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

## Completion or exit
An AV accepted onto a flow, its journey on its page; or kept in its domain, as before.

## Not built yet (open)
- **Moving on.** When a visit's AV is completed, the flow should move to the next domain, where its Admin accepts the work. The prototype shows journeys under way from sample data, but completing an AV doesn't move its flow on yet.
- **Rejected or cancelled journeys.** Not designed (the audit never ran them).
- **Who sees a domain's flows** (part 6 of VCP-14289) waits on the Domains AV (VCP-14294).

## Cases
| Case | Shows |
|---|---|
| `propose` | The initiator chooses Build and check in the form and submits |
| `accept` | The Admin accepts onto the initiator's flow; the journey starts |
| `flow-gone` | The initiator's flow was deleted: a warning, a blocked Confirm, another flow chosen |
| `multipart` | Multipart and a flow: each part on the flow, none on the parent |
| `follow` | One piece of work seen from two visits: Design's done, Development now |
