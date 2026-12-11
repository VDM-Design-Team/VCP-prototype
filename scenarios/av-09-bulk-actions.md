# AV · 09 Bulk actions

**ID:** `av-09-bulk-actions` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Built on DS 4.5.0: the bar and its dialogs (`BulkActionBar`, `BulkActionConfirmModal`, `BulkActionFailedModal`, `Menu` submenus and search, `ConfirmDeleteAVModal` with several titles) came in #279; bulk Accept's flow line in #532 · **Bulk Handoff** on DS `BulkActionHandoffModal` (2 Dec 2026)
**FigJam:** [AV · 09 Bulk actions](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=43-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Figma sources:** VCP Pages - Flows: AV Table (General) → Bulk Action in AV Tables `1699:152189` — Action bar `1707:166018` · Change Status `1722:278944` (confirmation popups `1714:248085` … `1714:261788`) · Changing Urgency `1722:280257` · Type `1722:280258` · Cycle `1722:280259` · Deleting `1722:280260` · Success toast `1728:282486` · Some failed `1737:287581`
**Figma, on a flow:** [VCP Pages - Flows, page Flows, section 2334:7270](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2334-7270) — [08 Bulk Accept onto proposed flows](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2335-335) · [09 The AV that follows a flow from outside its route](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2335-505), final 7 Dec 2026
**Cases:** [`src/scenarios/av-09-bulk-actions.ts`](../src/scenarios/av-09-bulk-actions.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Change several Added Values at once, instead of opening each one.

## Actor, entry points and starting conditions
- Anyone on an AV list with checkboxes: **Assigned** (a user), **Drafts** (their own drafts) and **Manage** (an admin), the lists DS `AVListPage`'s presets give the bulk bar. The bar is the same on each (Figma), except that **Drafts' has no Status**: a draft leaves Draft only by Submit, on its own page (decided 9 Nov 2026; Ali, 9 Dec 2026). It has Urgency, Type, Cycle and Delete.
- An admin's **Manage** lists one domain at a time, the one picked in the rail's switcher (Admin · 01, decided 10 Nov 2026). So a selection across domains happens on **Assigned**, which lists a person's AVs from every domain; the cases for it start there.
- Tick rows in the table (`AVTable` `selectable`).

## Main steps and decision points
1. Tick one or more rows. **The bar** appears under the table, centred: "2 Selected ✕" (clears), **Status**, **Urgency**, **Type**, **Cycle**, and a red **Delete** (DS `BulkActionBar`). Its menus open upward.
2. Choose:
   - **Status** ("Move to Status"): Pending Review › Accept / Reject, In Progress, the domains' steps, Handoff, Review › Accept / Reject, Backlog. A stage the flow of any selected AV leaves out isn't offered (see *On a flow*);
   - **Urgency**, **Type**;
   - **Cycle**, a searchable list;
   - **Delete**.
3. Every choice **only asks**: a confirmation (`BulkActionConfirmModal`) titled for the change ("Change Urgency for 2 Added Values"), with the value and a collapsible **List of Added Values**. Some collect something, for all and per AV unless overridden:
   - Accept Pending: the Multipart Value choice (Development only);
   - Accept (Review): Require Cypress Test Script (Development) or Copy to Dev (Product);
   - Reject: a **required Rejection Reason** ("Select a rejection reason, or one for each Added Value.");
   - Backlog: a **required Feedback** *(decided 13 Nov 2026, as moving one AV asks for it in AV · 05)*. The bulk feedback covers every AV that has none of its own; Confirm with an AV left without any is refused with "Enter feedback, or some for each Added Value." and the cursor goes to the field.

   Delete opens `ConfirmDeleteAVModal` with every title.
4. **Confirm** changes every selected AV that can take it, clears the selection and shows **"Added Values updated"** (the design system's `bulkUpdated`), e.g. "Urgency changed to High for 2 Added Values."; a deletion says "2 Added Values deleted" (Figma `1728:282486`).
5. If some can't: **"Added Values Failed to Update"** (`BulkActionFailedModal`): "1 of 3 added values failed to update Status to Accepted", each with its reference, title and why (Figma `1737:287581`). **Got it** closes it.

## What Figma defines (the action bar, `1707:166018`)
- **The bar is the same for everyone**: "n Selected ✕", **Status**, **Urgency**, **Type**, **Cycle**, **Delete**. Figma draws it on Assigned, a user's list, with nothing restricted by role, so the prototype has no role rules (decided 9 Nov 2026).
- **Status** ("Move to Status", `Bulk_Actions_Dropdowns` `1707:169333`): Save as Draft, Submit, Pending Review › Accept / Reject, In Progress, Handoff, For Review, In QA, For QA, Ready for Deploy, Confirmed Prod, Review › Accept / Reject, Backlog.
  - **Only the steps every selected AV can take** (decided 9 Nov 2026): a domain's own steps appear only when every selected AV is in that domain.
  - **Left out:** Save as Draft and Submit (decided: they're the edit page's).
  - **Handoff** opens DS `BulkActionHandoffModal` ("Handoff 3 Added Values", Figma `Bulk_Action_Handoff_Popup`), as Figma draws it and nothing more: one page per selected Added Value, from whatever step it's on (it can skip steps, like the other moves; Eve, 3 Dec 2026), each with a Handoff Date (today), Demo Links and Attachments (the AV's own files count), and an Overdue Reason when late; Handoff stays disabled until every page is complete. Development's has Publish, the other domains' doesn't (Figma draws both). All move to **Review**, as the AV page's Handoff does (AV · 07), with the bar's own toast (DS `bulkUpdated`, Figma's "Successful Update Toast Message"). With one selected, it's the single `HandoffAVModal`. Figma draws no rule on which can go, so none is refused. Open for Ali (#72): a flow AV, whose own Handoff moves the flow on (AV · 11), and a selection from both domains.
- **Urgency**: Low, Normal, High, Urgent. **Type**: Type 1–3. **Cycle**: the cycles, searchable.
- **Failures** are named with why in "Added Values Failed to Update" (`1737:287581`); Figma doesn't say what fails.

## Kept where Figma is silent
| Change | Fails when | Why it's kept |
|---|---|---|
| Pending Review › Accept / Reject | The AV isn't Pending: "It's Confirmed prod, not Pending." | The choice and its dialog ("Accept 3 Pending Added Values") are about Pending AVs |
| Review › Accept / Reject | The AV isn't in Review | The same, for a review |
| Cycle | The AV is Product's: "Product Added Values have no Cycle." | `DetailCard` gives Product no Cycle |

Everything else (In Progress, a step, Backlog, Urgency, Type, Delete) applies to every selected AV.

## On a flow (decided 7 Dec 2026, the Flows check)
**Each AV does what its own action does**, as on its own page (AV · 11, AV · 12) and as bulk Handoff will. The rules live in one place for both (`src/components/flow-moves.ts`).

| Change | On a flow | What the user sees |
|---|---|---|
| Pending Review › Accept | **Accepted onto the flow its initiator chose.** A flow whose route starts at another domain copies the AV there, as accepting it alone does. To choose another flow, or keep it in the domain, accept that AV on its own. | The dialog's line under the field (Figma 08): "2 go onto the flow their initiator chose. To change a flow, or keep one in Development, accept that Added Value on its own." The toast adds "2 went onto the flow their initiator chose." |
| Pending Review › Accept, the proposed flow can't take new AVs (Admin · 07) or is gone | Left out, Pending | In the failure summary: "Its proposed flow, “Build and check”, can't take new AVs: Flows is off in Quality Assurance. Accept it on its own to choose another." |
| Pending Review › Reject of a step a flow brought here | Rejected, and **the flow stops** there, on every AV of it, until it is reopened | The toast adds "“Build in Development” stops at Development." |
| Review › Accept of a flow's last step | Completed, and **the flow is completed**, with the AV that started it from another domain | The toast adds "It was the last step of “Design first”, so the flow is completed, and “VCP-1392” with it." |
| Any status, on the AV that follows a flow from outside its route | Not moved: the flow's steps move it (Figma 09: it has no status buttons either) | In the failure summary: "It follows “Design first” from outside its route: the flow's steps move it." |
| The Status menu | Only the stages every selected AV's flow kept (the flow editor's *Customize stages*) | Build in Development's Development step leaves out For QA and In QA, so they aren't listed |

A flow stopped at an AV goes on again when that AV moves anywhere but Rejected, as on its own page. Rejected AVs are in the Archive, which has no bulk selection, so no case shows it here.

**Cases:** *Accept several onto their proposed flows* (Figma 08), *A proposed flow that can't take new AVs*, *Reject a step: its flow stops*, *Complete a flow's last step*.

**Not drawn in Figma:** leaving out an AV whose proposed flow can't take new AVs, and its reason (the prototype's own; raised in DS #532); the toasts' added sentences; the singular wording of 08's line ("1 goes onto the flow its initiator chose…", DS 4.5.0).

## Completion or exit
- **Done:** the AVs that could take it are changed; the failures are named.
- **Bulk Handoff** (Figma `Bulk_Action_Handoff_Popup`) is on the shared handoff form now (DS `HandoffForm`, in both `HandoffAVModal` and `BulkActionHandoffModal`), so the Status menu has it (2 Dec 2026). Save as Draft and Submit, which Figma's Development list starts with, are left out: they belong to the edit page.

## Unresolved questions
- **Decided 13 Nov 2026:** feedback is required to move to the Backlog (design system 1.2.0); the bulk action follows the single move (AV · 05). The decision was made for one AV; applying it to the bulk action is the design system's choice (#396), still to be confirmed.
- **Decided 9 Nov 2026:** the bar and its choices are Figma's, with no role rules; mixed domains get only their common steps; Save as Draft and Submit stay out; the failure dialog gets delete wording in the design system.
- **Resolved:** the delete wording came with `BulkActionFailedModal` in DS #279, merged 12 Nov 2026.
- **References in the summaries** are links that open the AV in a new tab, where the prototype starts from its sample data again.
