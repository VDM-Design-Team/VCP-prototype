# Admin · 07 Flows off, inactive or in use

**ID:** `admin-07-flows-off` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 4.4.0: a flow in use locked and its AVs listed (`FlowAVList`, #519), flows that can't take new AVs (#520), choosing a flow (#521), waiting at an inactive domain (#524) and Remove from flow (`RemoveFromFlowModal`, #525)
**FigJam:** [Admin · 07 Flows off, inactive or in use](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=200-82) (approved 7 Dec 2026; its screens are exported from Figma)
**Figma:** [VCP Pages - Flows, page Flows, section 2273:9387](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2273-9387), screens 01–07, final 7 Dec 2026
**Sources:** V2 Flows, AV VCP-14289, the gap "a domain on the route is off or inactive, or the flow is in use".
**Cases:** [`src/scenarios/admin-07-flows-off.ts`](../src/scenarios/admin-07-flows-off.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Keep work moving when a flow can't take new AVs, when a flow under way reaches a domain that is inactive, or when a flow in use has to change.

## Actor, entry points and starting conditions
- **An Admin of the flow's domain** (or the Super Admin), from **Flows** in the rail, and from the AV page's ⋮.
- **The initiator**, choosing a flow on the AV form (AV · 11).
- **Flows is off in a domain, or a domain is inactive**: the Super Admin's, on the domain's own page (Admin · 06). Each case starts with them set, as if saved there: Flows is off in Quality Assurance, and Marketing is inactive, as Figma draws it.

## Main steps and decision points
1. **A flow that can't take new AVs** (Figma 01). A flow whose route passes a domain where Flows is off, or that is inactive, is tagged **Can’t take new AVs** on the Flows page, with one line under its route: "Flows is off in Quality Assurance. AVs already under way on this flow still finish the route." or "Marketing is inactive. AVs that reach its step wait there until it is active again." Nothing is hidden or greyed; the ⋯ keeps every action.
2. **Editing one** (Figma 02). The steps' lists name those domains, "Quality Assurance (Flows is off)", "Marketing (inactive)", and they can't be chosen. A step that already has one keeps it, with a warning. A flow no AV uses saves as usual.
3. **A flow in use** (Figma 02a–02f, with Admin · 05). It keeps its steps and can't be deleted. Edit shows "It’s in use on 3 AVs, so its steps can’t change. To change them, remove those AVs from the flow first."; Delete says "You can’t delete this flow". **3 AVs** opens the list (DS `FlowAVList`): under way first, then proposed, five at a time, each title a link to the flow's own domain's AV of it.
4. **Remove from flow** (Figma 07, 07b, 07c). On that AV, ⋮ → **Remove from flow**, after Edit. Only the Admins and Super Admins of the flow's domain get it, on that domain's AV, while the flow is proposed or under way; never on a Draft.
   - **Under way:** in red, "…is under way: it’s at Development now. Removing it ends the flow. The AV stays where it is in Product and in Development, as an ordinary AV, and nothing moves on by itself. This can’t be undone." Every AV of the flow loses its Flow card and flow tag, and stays where it is.
   - **Proposed:** in blue, "Its proposed flow … is cleared. It stays Pending in Product, and a flow can still be chosen when it’s accepted."

   Then "Removed from the flow", and the flow's In use count drops by one.
5. **Choosing a flow** (Figma 03, 03b). The initiator sees such a flow in **Which flow** as "Marketing first (can’t take new AVs)", not to be chosen, with no reason: users don't see domain settings. When none of the domain's flows can take new AVs, **Send it through a flow** is off, **Keep it in Product** is chosen, and one line says why. The AV can still be submitted.
6. **Accepting** (Figma 04). When the initiator's proposed flow can't take new AVs any more, the accept dialog opens on it with the error already showing: "Marketing first can’t take new AVs: Marketing is inactive. Choose another flow, or keep it in Product." Confirm waits for another choice.
7. **Waiting at an inactive domain** (Figma 05a, 06). A handoff whose next step is an inactive domain warns first, then goes: the AV waits there as Pending. The Flow card says "Marketing is inactive. The flow waits there until it is active again.", and the lists' tag says "2/3 · Waiting".

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| A flow passes a domain where Flows is off | "Can’t take new AVs", and "Flows is off in Quality Assurance. AVs already under way on this flow still finish the route." | Edit the flow to leave that step out, or the Super Admin turns Flows on there |
| A flow passes an inactive domain | "Can’t take new AVs", and "Marketing is inactive. AVs that reach its step wait there until it is active again." | The same, or the domain is made active again |
| Some of the domain's flows can't take new AVs | Listed in Which flow as "(can’t take new AVs)", not choosable | Choose another |
| None can | Send it through a flow off, Keep it in Product chosen, one line why | Submit it without a flow |
| The proposed flow can't take new AVs, at Accept | The error at once under Which flow; Confirm waits | Choose another flow, or keep it in the domain |
| A flow in use, edited or deleted | Steps locked, or "You can’t delete this flow", with the list | ⋮ → Remove from flow on each AV, then change or delete it |
| The flow under way reaches an inactive domain | A warning before the handoff; then the waiting line and "· Waiting" | Wait until it is active again, or remove it from the flow |

## Completion or exit
- **Done:** no new AV starts on a flow it can't finish; AVs under way finish their route or wait where they are; a flow in use is freed one AV at a time.
- **Not in this scenario:** turning Flows off or making a domain inactive (Admin · 06, the domain's own page); the rest of choosing and following a flow (AV · 11, AV · 12).

## The prototype's own rules
- **Which domains are off or inactive is set by each case** (decided 7 Dec 2026), with the flows and AVs it needs: the case's `settings`. Out of a case, every domain is on and active.
- **Marketing is added to the domains** for these cases. It has no AV pages in the prototype, so a flow waiting there keeps its step on the journey, Pending.
- **Product's flows are Figma 01's:** Build, test, then final review (Product → Development → Quality Assurance → Product), Marketing first (Product → Marketing → Product), Build in Development, and Test before release (Product → Quality Assurance). The `none-can` case leaves out Build in Development.
- **In use is worked out from the AVs** (as in Admin · 05): the ones that proposed the flow and the ones on it, a flow under way counted once, as its own domain's AV.
- **The `delete` case adds 22 of Product's AVs** that proposed Build in Development, so the list has pages.
- **The handoff toast** adds FlowJourney's waiting sentence when the next step is inactive; Figma draws the warning before it, not the toast's words.

## Decided (7 Dec 2026)
- **A flow through a domain where Flows is off, or that is inactive, can't take new AVs.** It is tagged and says why to Admins; it is listed but can't be chosen by initiators, without a reason; AVs under way on it finish the route, or wait at an inactive step.
- **A flow AVs use keeps its steps and can't be deleted** until they are removed from it; its name can always change. In use means proposed (Pending, Backlog or Rejected) or under way; Drafts, completed and stopped flows don't count.
- **Remove from flow** reverses 3 December's "a flow can't be stopped on purpose" for this case: the flow's domain's Admins, on its domain's AV, in red when under way (it ends the flow), in blue when proposed.
- **Off and inactive are seeded by the cases** (decided in the Flows check). Since 8 Dec 2026 the prototype has the domain's page too (Admin · 06), and what is saved there has the same effect.
