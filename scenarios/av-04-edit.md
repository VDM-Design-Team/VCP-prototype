# AV · 04 Edit an AV

**ID:** `av-04-edit` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet
**FigJam:** [AV · 04 Edit an AV](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=26-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Figma sources:** VCP Pages - Flows: Editing AV in Draft `1026:166675` · Editing AV in Pending `1043:239669` · "Projects" field error `1026:166742` · AV options menus `1101:106850`
**Cases:** [`src/scenarios/av-04-edit.ts`](../src/scenarios/av-04-edit.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Change an Added Value: finish a saved draft and submit it, or correct one already submitted.

## Actor, entry points and starting conditions
- The AV's initiator, any of them when it has several *(decided 12 Nov 2026)*. An admin sees Edit in the same menu. A User who didn't raise the AV (an assignee) has no ⋮ on its page at all *(Figma `2425:9170`, approved 9 Dec 2026; DS 6.5.0)*.
- Starts from **Edit** in the ⋮ menu on the AV's page (`DetailCardMenu`). It opens **Edit VCP-1199** (`/added-values/<id>/edit`): the creation form, filled in from the AV, with its Status History under the description.
- **The same page at every status** *(decided 9 Nov 2026)*. Figma draws it for a Draft and a Pending AV; the prototype reuses it for the rest.

## Main steps and decision points
1. Open the AV, then ⋮ → **Edit**.
2. Change what's needed. The buttons depend on the status:
   - **Draft and Pending:** Discard · Save as draft · Submit (Figma `1026:166675`; Discard is AV · 02, allowed in Draft and Pending by Figma's Discard note, `1026:168578`, though the Pending frame `1043:239669` draws none).
   - **Any other status:** Save as draft · Submit.
3. **Submit** runs every check AV · 01 runs, the Project and the category included (AV · 13):
   - a **Draft** moves to **Pending**: the edit page closes and the **AV's page** opens with the "Submitted" toast (as AV · 01, decided 13 Nov 2026);
   - any other AV keeps its status: the edit page closes and the AV's page opens, with "Changes saved" ("Changes to “VCP-1200” were saved.") *(inferred)*.
4. **Save as draft** checks nothing on a Draft (with no title it's named "Draft - *date time*", as AV · 03), and only the Title past Draft *(24 Nov 2026)*:
   - **it only saves the changes**: the AV keeps its status, Draft or not *(decided 9 Nov 2026)*. The AV's page opens, with "Changes saved" *(inferred)*.
5. **Leaving** happens at once if nothing changed. With unsaved changes it asks first *(decided 9 Nov 2026)*, however you leave: the back arrow, the sidebar or any other link in the app, or the browser's back *(24 Nov 2026, for creativedesignlead to confirm)*. The question is the design system's (`ConfirmModal`, `confirmations.leavePage()`): **"Are you sure you want to leave?"**, "You have unsaved changes which will be lost if you leave this page.", **Cancel** keeps the changes, a red **Confirm** drops them and goes on. Closing or reloading the tab gets the browser's own prompt. Create Added Value asks the same.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Any Submit check fails (empty field, unpaired problem, no project or category, assignee away) | As AV · 01: one "Missing input" toast per problem and the field errors; the first error is scrolled to and focused | Fix the field; Submit again |
| No project or no category | "Please select a project before submitting." under Project, "Please select a category before submitting." under Tags, each with a "Missing input" toast (Figma `2357:23789`, AV · 13) | Pick them. *Applies to AV · 01 Submit too* |
| No Title on Save as draft | As AV · 03 | Type a title |
| Discard on a Draft or Pending AV | AV · 02: the confirm, then the AV is gone | Cancel keeps it |

## Completion or exit
- **Done:** the change is saved; a submitted draft is Pending, anything else keeps its status.
- **Leave early:** the back arrow, the sidebar or the browser's back, which all ask first if anything changed. **Discard** (AV · 02) is a separate scenario.
- **Not covered yet:** Figma's AV View/Edit pages also draw how the parts of the form behave: assignee chips (`221:38212`), the tag dropdown (`221:38266`), deliverable links (`219:34084`), undo after removing a card (`23:5379`) and the viewers popover (`779:13784`). The prototype uses the design system's pieces as they are; those details get their own pass.

## Unresolved questions
- **Decided 9 Nov 2026:** the same edit page at every status; Save as draft on an AV past Draft only saves the changes; the back arrow asks before dropping unsaved changes.
- **Where an edit lands.** The prototype opens the AV's page after a save, and after a draft is submitted too (AV · 01's rule since 13 Nov 2026).
- **May an admin edit someone else's AV?** The ⋮ menu gives an admin Edit; the prototype lets them.
- **Past Draft, Save as draft and Submit both save.** Submit runs every check, Save as draft only the Title. Is a second button needed there?
- **Decided 25 Nov 2026:** the leave question is the design system's `confirmations.leavePage()` ("Are you sure you want to leave?", Cancel and a red Confirm), the same on every page. Domain Budget uses it too.
- **"Initiate to other Domains"** checkboxes sit on Figma's edit pages: AV · 08 Initiate to another domain.
- **The page title.** Figma strikes through "Added Value Creation" on its edit pages; the prototype says "Edit VCP-1199".
- **Design system:** Figma's Discard is red text: DS `Button` `critical-tertiary` (built for AV · 02; `danger-tertiary` before 1.0.0).
- **The Project is checked on Submit** for new AVs too (AV · 01), since Figma's error says "before submitting".
- **Project and Tags** (AV · 13, AV VCP-14316, DS 6.0.0; replaces 26 Nov's "at least one tag, of any kind"): one Project, and Tags as a required category plus an optional domain tag. A Product AV offers Product's own tags (placeholders: Design, Visual design, UX research).
