# Admin · 08 Project Managers

**ID:** `admin-08-project-managers` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in the design system: the Project Manager switch and Projects they manage in `UserAccountModal`, and the Accounts list's column (6.4.0, #561), the Permissions page and the Super Admin's Permissions row (6.6.0, #571), a Project Manager's rail, Manage's subtitle and the bulk bar by rights (6.7.0, #576), the AV page by rights (6.8.0, #579), the edit page's Assignee lock (6.9.0, #581), and bulk Accept's line without the flow right (6.10.0, #583). The Kanban Board's moves and the notifications by rights need nothing new from it: the board reads `PROJECT_MANAGER_AV_RIGHTS`, and both rules are in its docs (`kanban-board.md`, *Who gets it* in `notification-item.md`)
**FigJam:** [Admin · 08 Project Managers](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=301-414) (approved 9 Dec 2026; its screens are exported from Figma)
**Figma:** [VCP Pages - Flows, Accounts Page, section 2394:2471](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2394-2471), screens 01–11, final 9 Dec 2026; the AV page is [Note · 12](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2457-232), the Kanban Board [Note · 13](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2479-232) and notifications [Note · 14](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2479-235) (not drawn on purpose)
**Sources:** VCP v2's Project Manager role: a new user type with Admin rights on the AVs of the projects they manage.
**Cases:** [`src/scenarios/admin-08-project-managers.ts`](../src/scenarios/admin-08-project-managers.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Let someone run their projects' Added Values without making them an Admin of the whole domain, and set once what every such person can do.

## Actor, entry points and starting conditions
- **The Super Admin**, from **Accounts** (Edit User, Add Account) and **Permissions**, under Accounts in their rail.
- **A Project Manager**: in the prototype, Eve viewed as **Project Manager** (View as). She is a User in her three domains and manages VCP and OfferPump, as Figma 10's John does. Her rail is a User's plus **Manage**.
- **Who manages what in the samples** (Figma 07, in the prototype's people): John Mason Smith manages VCP and OfferPump; Marvin Ode, a User in Development and Product, manages WHU.

## Main steps and decision points
1. **Making someone a Project Manager** (Figma 01–04). Under Domain Access & Admin Rights in Edit User: **Project Manager**, off for everyone until a Super Admin turns it on. On, **Projects they manage** shows: several picks from the Super Admin's Projects list (AV · 13), each a tag with ✕. Its helper says where they count, following the domain table's ticks.
2. **At least one project.** Switched on with none, Submit is blocked: "Choose at least one project." under the field, focus on it, and the Missing input toast ("Please select at least one project before submitting.").
3. **Saved** (Figma 07). The Accounts list's **Project Manager** column shows each one's projects; it's empty for everyone else.
4. **Add New User** (Figma 08) has the same switch and field, with the same rule.
5. **Admin wins** (Figma 09). Where someone is an Admin they already have every right on every AV, so their projects add rights only where they are a User. The helper says so as Admin is ticked.
6. **What Project Managers can do** (Figma 05, 06). The Permissions page: ten rights in five groups, a switch each for Project Managers, and **Always** for Admins. At first all are on but **Delete AVs**. Nothing changes until **Save Changes**; the save bar counts the changes, Cancel puts them back, and leaving with changes asks the system's leave question. Saved, the rights apply to every Project Manager at once.
7. **A Project Manager's Manage** (Figma 10). Only the AVs of the projects they manage, in the domain they are in, under the subtitle "Only the Added Values of the projects you manage: VCP and OfferPump."
8. **Their bulk bar** (Figma 11). Only what the saved rights allow, by the design system's own list (`PROJECT_MANAGER_BULK_RIGHTS`): Status › Pending Review needs *Accept or reject pending AVs*, Review *Accept or reject a handoff*, Backlog *Move to Backlog or Pending, reopen rejected AVs*, every other status *Move stages without being assigned, or skip one*; Urgency and Type *Edit any of the project's AVs*; Cycle *Move AVs into a cycle*, and only where the domain uses cycles; Delete *Delete AVs*. With nothing left, there is no bar and no checkbox column. Without *Choose or change an AV's Handoff Flow*, bulk Accept's line says only where the AVs go, "2 go onto the flow their initiator chose.", with nothing on how to change a flow (DS 6.10.0).
9. **Their AV page** (Figma Note · 12, decided 9 Dec 2026, option A; DS 6.8.0). On an AV of a project they manage, the Admin AV page with only what the rights allow, by the design system's list (`PROJECT_MANAGER_AV_RIGHTS`):
   - Accept / Reject on a Pending or Backlog AV: *Accept or reject pending AVs*.
   - ⋮ Move to Backlog, Pending or Draft, and reopening a Rejected AV: *Move to Backlog or Pending, reopen rejected AVs*.
   - ⋮ Edit on an AV they didn't raise, Add Part, renaming a part: *Edit any of the project's AVs, not only their own*.
   - The status buttons when not assigned: *Move stages without being assigned, or skip one*.
   - The Cycle on the edit page: *Move AVs into a cycle*.
   - Adding, removing and editing assignees on the edit page: *Assign and remove people*. Off, the + is dimmed with “Project Managers can't add or remove assignees here. Ask an Admin.”, and the chips have no pencil and no ✕ (DS 6.9.0).
   - Review › Accept / Reject: *Accept or reject a handoff*. The flow choice when accepting: *Choose or change an AV's Handoff Flow*.
   - ⋮ Remove from flow: *Remove an AV from its flow*. ⋮ Delete, and Discard on the edit page: *Delete AVs*.

   What they have on the AV as its initiator or assignee stays theirs whatever the rights. Every other AV opens as for a User.
10. **Their Kanban Board** (Figma Note · 13, decided 10 Dec 2026). Their own cards and their projects' cards, whatever the rights, with an Admin's Assignee and Team filters. On a card of their projects, an Admin's moves, each by the right the AV page's buttons need on its status: to any work stage with *Move stages without being assigned, or skip one*; Handoff → Completed (the review) with *Accept or reject a handoff*; ⋯ Edit with *Edit any of the project's AVs*, ⋯ Delete with *Delete AVs*. Without the right, a card they are on moves as a User's, one stage either way; one they aren't on can't be picked up. Plan this cycle stays the Development Admin's.
11. **Their notifications** (Figma Note · 14, decided 9 and 10 Dec 2026). On their projects' AVs, what an Admin is told, each while its right is on: a new Pending AV, and its row turning into "discarded", with *Accept or reject pending AVs*; a handoff ready for review, and how the review ended (completed, rejected), with *Accept or reject a handoff*; a move to the Backlog with *Move to Backlog or Pending, reopen rejected AVs*. The last three have no red dot, as for an Admin. On every other AV, what a User is told; what reaches them as an initiator, an assignee, a viewer or in comments stays theirs whatever the rights.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Project Manager on, no project, Submit | "Choose at least one project." under the field, and the Missing input toast | Choose a project, or switch it off |
| A Project Manager is also an Admin in a domain | The helper: "In Product … is an Admin, which already covers every AV there." | Nothing to do: their projects count where they are a User |
| Their last project is deleted from the Projects list | They stay a Project Manager with none: an empty Accounts cell, and Manage says "You don’t manage any projects yet." over the empty table | The Super Admin gives them a project; their next Submit in Edit User asks for one |
| Leaving Permissions with changes | The system's leave question | Cancel stays with the changes; Confirm drops them |
| A right is off | The bulk bar doesn't offer what needs it (no Delete at first) | The Super Admin switches it on |
| A domain without cycles (Product) | No Cycle in Manage's bulk bar, for an Admin too | — |
| A right is off, on the AV page | Its buttons and ⋮ items aren't there; the Cycle on the edit page shows its value but can't change; Assignee's + is dimmed and says why, and its chips can't be changed; with nothing left, no ⋮ | The Super Admin switches it on; as the AV's initiator or assignee they keep that role's buttons |
| Bulk Accept without *Choose or change an AV's Handoff Flow*, and an AV's proposed flow can't take new AVs | It is accepted and kept in the domain, as on its own; the toast counts only those that went onto a flow | — |
| An AV of a project they don't manage | The page reads as a User's | — |
| *Move stages without being assigned, or skip one* is off, on the Kanban Board | Their projects' cards they aren't on stay on the board but can't be picked up, and their ⋯ has no Move to…; a card they are on moves one stage either way | The Super Admin switches it on |
| A right behind an Admin's notification is off | That notification doesn't reach them; what reaches them as an initiator or an assignee still does | The Super Admin switches it on |

## Completion or exit
- **Done:** the person is a Project Manager of the projects chosen; every Project Manager can do what Permissions saved; their Manage lists their projects' AVs and offers only those choices.
- **Not in this scenario:** the projects themselves (AV · 13), what each bulk choice does once chosen (AV · 09), accepting and rejecting (AV · 06).

## The prototype's own rules
- **Project Manager is a fourth View as role**, between User and Admin. Eve manages VCP and OfferPump; a case can start her with others (`settings.myProjects`), or none.
- **A Project Manager is a User everywhere else**: the Dashboard, their own lists and the Planning pages. On the Kanban Board they are one on every card but their projects'.
- **Page access**: a Project Manager reads the Users' column, except for Manage, which follows the Admins' (an Admins' Manage closed in a domain is closed to them too). Figma doesn't draw it.
- **Projects are kept by the Projects list's ids**, so a deleted one drops out of the Accounts column, the dialog and Manage at once. In the prototype every project has AVs, and a project in use can't be deleted (Admin · 04), so the no-projects case starts with none.
- **Cycle in Manage's bulk bar** follows the domain's Cycles module, as Domain settings saved it (off in Product). Lists across domains (Assigned) keep it, and Product's AVs fail there (AV · 09).
- **The bulk bar's Pending Review key** is now `pending-review`, the one the design system's rights list reads.
- **Discard on the edit page** removes the AV, so a Project Manager who didn't raise it needs *Delete AVs*, as for the ⋮'s Delete.
- **Whose AV it is**: a Project Manager's rights apply where the AV's project is one they manage. The domains they can open are those in their switcher.
- **Notifications are sample data.** Nothing new is sent as people act; a case adds what an Admin would be told today (`notifications`), and the bell and the inbox show a Project Manager only what reaches them. A discarded row keeps its AV's project, as it keeps its title, so their bell can tell whose it was. Their rows are newest day first, as the inbox groups them.

## Decided (9 Dec 2026)
- A Project Manager has Admin rights on the AVs of the projects they manage, in the domains they can open, as far as the Permissions page allows. Every other AV opens as for a User.
- Admin wins where they are an Admin; one set of rights for every Project Manager; all on at first but Delete AVs.
- Their rail is a User's plus Manage, Holiday Registry kept (decided in the review of DS #576).
- A Project Manager whose last project is deleted stays one, with none.
- They get an Admin's notifications for their projects' AVs only, and only for what their rights allow (FigJam sticky): a new Pending AV with *Accept or reject pending AVs*, a handoff to review with *Accept or reject a handoff*.
- **Accepting without *Choose or change an AV's Handoff Flow*** (the review of VCP-prototype#108, Figma Note · 12): the accept dialog has no flow question, and the AV is accepted as its initiator proposed: onto their flow while it can take AVs, otherwise kept in the domain.
- **Bulk Accept without *Choose or change an AV's Handoff Flow*** (10 Dec 2026, option A, Figma Note · 11): the line under Multipart says only where they go, "2 go onto the flow their initiator chose.", without an Admin's "To change a flow, or keep one in Development, accept that Added Value on its own.", since accepting one alone asks them nothing either. And an AV whose proposed flow is gone, or can't take new AVs, is accepted and kept in the domain, as when they accept it on its own, with no failure summary; an Admin's bulk Accept still leaves it out, to choose its flow on its own (decided in the review of VCP-prototype#110, option B).
- **Assigning without *Assign and remove people*** (the review of VCP-prototype#108, Figma Note · 12): on an AV they didn't raise, the edit page's Assignee + is dimmed, as for an initiated AV, with “Project Managers can't add or remove assignees here. Ask an Admin.”, and the chips can't be removed or edited: no pencil, since editing can change the person (the review of DS #581). The Initiator field isn't part of this right: it follows *Edit any of the project's AVs* (the review of VCP-prototype#109). Built on DS 6.9.0 (#581).
- **The Kanban Board** (10 Dec 2026, closing the open question, Figma Note · 13): on their projects' cards they move with an Admin's moves, each by its right, as on the AV page.
- **The rest of an Admin's notifications** (10 Dec 2026, option B, Figma Note · 14): completed and rejected after its review come with *Accept or reject a handoff*, a move to the Backlog with *Move to Backlog or Pending, reopen rejected AVs*; no red dot, as for an Admin.

## Open questions
None.
