# Admin · 05 Manage flows

**ID:** `admin-05-flows` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 3.3.0 (`FlowsPage`, #480–#481) and 3.4.0 (the rail's Flows row, #486)
**FigJam:** [Admin · 05 Manage flows](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=116-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Sources:** V2 Flows, AV VCP-14289 (audit briefs ADMIN-D33-01, ADMIN-D34-01, SA-D07-01, SA-D36-01). V2's Handoff Flows page was the functional reference; there is no Figma frame.
**Cases:** [`src/scenarios/admin-05-flows.ts`](../src/scenarios/admin-05-flows.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Keep the routes that send an Added Value through several domains right: an Admin for the flows that start at their domain, the Super Admin for every domain's.

## Actor, entry points and starting conditions
- **An Admin**, from **Flows** in the rail, after Task Log Trail (decided 2 Dec 2026). The page shows the flows of the domain picked in the rail's switcher.
- **The Super Admin**, from **Flows** in their rail, before Contact List (where V2 had it): every domain's flows.
- **A user's rail has no Flows yet.** Letting a domain's users see its flows waits on the Domains AV (VCP-14294); one who opens the page anyway reads it, with no menus or Add Flow.

## Main steps and decision points
1. **Flows** (DS `FlowsPage`): the title, then a card that says whose flows they are, "Development’s flows" or, for the Super Admin, "All flows" (decided 2 Dec 2026). Each flow is its name, its route (`FlowRoute`), "In use on N AVs" when unfinished AVs are on it, and a ⋮ menu: **Edit**, **Duplicate**, **Delete**.
2. **Add Flow** (DS `FlowEditorModal`): a **Name**, the owner locked as **step 1** (a flow starts at its own domain), then the domains after it, one at a time (**Add step**), each movable up and down and removable, with a preview of the route. **Add Flow** saves: "Flow added".
3. **Edit** a flow: the same dialog, **Save Changes**. If AVs are on it, it says so first: "In use on 4 AVs. Those AVs keep the route they started with…". Saved: "Changes saved".
4. **Duplicate**: the same route and owner as a new flow, named "… (copy)".
5. **Delete**: "Delete this flow?" with its name and what happens to the AVs on it. Deleted: "Flow deleted".
6. **The Super Admin** also gets each flow's owner as a tag, a filter by **Owning domain**, a **Starting domain** to pick when adding, and **Create for several starting domains**: one flow per domain ticked, with the same name and the same route after it, every route previewed before anything is created.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Save with no name | "Give the flow a name." at the field; focus goes there | Type a name |
| The owner already has a flow of that name | "Development already has a flow called “Build and check”. (Another domain may use the same name.)" | Rename it |
| Nothing after the owner | "Add at least one domain after Development." | Add a step |
| A domain twice in a row (after moving steps) | "Quality Assurance comes twice in a row. Move or remove one." where it happened | Move or remove one |
| The last step offered again | It isn't: the list marks it "(already the last step)" | Pick another |
| Super Admin: no starting domain | "Choose the domain this flow starts at." / "Choose at least one starting domain." | Choose one |
| Super Admin: a starting domain whose step 2 is itself | "Development can't start this route: its next step is Development too…", and Create is blocked. V2 skipped such a domain without saying | Change step 2, or untick it |
| Closing the dialog with changes | "Discard your changes?"; **Keep editing** goes back with everything there | Keep editing, or Discard |
| A flow AVs are on, edited | The warning before saving; the AVs keep the route they started with | — |
| A flow AVs are on, deleted | The confirmation says they keep their route and carry on; "Flow deleted" says it again | — |
| Filtered to a domain with no flows | "No flows start at Partners", and how to see every flow | Choose All domains |

## Completion or exit
- **Done:** each domain's flows are the routes it uses; the AVs already on a flow carry on along the route they started with.
- **Not in this scenario:** choosing a flow for an AV, accepting it onto one, and following it along the route (the next scenario, with the AV form, the accept dialog and the journey card); a per-domain switch for who may see a domain's flows (part 6 of the AV, waiting on the Domains AV).

## The prototype's own rules
- **The flows live with the settings**, in the root layout, so a change survives moving around the app; a case starting puts the samples back.
- **"In use on N AVs" is sample data**: the AVs are counted, not listed or linked yet.
- **Toasts**: "Flow added" ("“Release check” was added."), "2 flows added" ("“Final review” now starts at Content and Quality Assurance."), "Changes saved", "Flow deleted" ("…The 4 AVs on it keep their route."). A delete has no Undo: the confirmation says it can't be undone.
- **`/flows` used to be the scenarios catalogue** (until 2 Dec 2026). An old link to one of its cards (`/flows#av-01-submit.happy`) or sections goes on to `/scenarios`.

## Decided (2 Dec 2026)
- The feature is called **Flows**; the page sits after Task Log Trail, and the Super Admin's before Contact List.
- **The Super Admin and Admins manage flows**; Admins and an AV's initiator choose them.
- **AVs keep their route** when the flow they're on changes or is deleted.
- **The card names the domain** ("Product’s flows", "All flows"), so it doesn't repeat the page's title.
