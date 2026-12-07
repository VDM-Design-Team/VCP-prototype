# Admin · 05 Manage flows

**ID:** `admin-05-flows` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 3.3.0 (`FlowsPage`, #480–#481), 3.4.0 (the rail's Flows row, #486), 4.0.0 (the redesigned editor, #497) and 4.1.0 (moving and removing steps, #501)
**FigJam:** [Admin · 05 Manage flows](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=116-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Sources:** V2 Flows, AV VCP-14289 (audit briefs ADMIN-D33-01, ADMIN-D34-01, SA-D07-01, SA-D36-01). V2's Handoff Flows page was the functional reference; there is no Figma frame.
**Cases:** [`src/scenarios/admin-05-flows.ts`](../src/scenarios/admin-05-flows.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Keep the routes that send an Added Value through several domains right: an Admin for the flows assigned to their domain, the Super Admin for every domain's.

## Actor, entry points and starting conditions
- **An Admin**, from **Flows** in the rail, after Task Log Trail (decided 2 Dec 2026). The page shows the flows of the domain picked in the rail's switcher.
- **The Super Admin**, from **Flows** in their rail, before Contact List (where V2 had it): every domain's flows.
- **A user's rail has no Flows yet.** Letting a domain's users see its flows waits on the Domains AV (VCP-14294); one who opens the page anyway reads it, with no menus or Add Flow.

## Main steps and decision points
1. **Flows** (DS `FlowsPage`): the title, then a card that says whose flows they are, "Development’s flows" or, for the Super Admin, "All flows" (decided 2 Dec 2026). It stops at a reading width (896 px) on a wide screen. Each flow is its name, its route (`FlowRoute`), "In use on N AVs" when unfinished AVs are on it, and a ⋮ menu: **Edit**, **Duplicate**, **Delete**.
2. **Add Flow** (DS `FlowEditorModal`, redesigned 2 Dec 2026), in the order it is thought through:
   1. **Name**.
   2. **Steps** (DS `FlowStepsEditor`): a **First step** and a **Last step**, one domain each, and a dashed **+** between them that adds a step before the Last. Every step but the first has a ✕ once there are three (the Last step too: the one before it becomes the Last) and a grip on its left to move it: drag it, or Space, ↑ / ↓, Space (DS 4.1.0, decided 2 Dec 2026). The first step never moves. A route can **start at any domain**, not only the one the flow is for. A domain can come back later (First and Last can be the same, with a step between), never twice in a row.
   3. **Customize** beside a step opens its stages, ticked: Draft (the First step only), Pending, In Progress, the domain's own (Development: For review … Confirmed prod; Product: In design, Design review), Handoff, Completed. Untick one to leave it out: an AV goes from the stage before it straight to the next. Completed always stays.
   4. **The domain it is for.** A flow is assigned to one domain, the only one whose initiators and Admins can choose it for an AV. An Admin isn't asked: "This flow will be created only in Development." The Super Admin chooses it: **Assign to**.

   **Add Flow** saves: "Flow added".
3. **Edit** a flow: the same dialog, **Save Changes**. If AVs are on it, it says so first: "In use on 4 AVs. Those AVs keep the route they started with…". Its domain stays. Saved: "Changes saved".
4. **Duplicate**: the same steps, left-out stages and domain as a new flow, named "… (copy)". The Super Admin may assign it elsewhere.
5. **Delete**: "Delete this flow?" with its name and what happens to the AVs on it. Deleted: "Flow deleted".
6. **The Super Admin** also gets each flow's assigned domain as a tag (it need not be the route's first step) and a filter by **Assigned domain**, customizes every step, and assigns each new flow. An Admin customizes only the steps in their own domain; another domain's **Customize** is greyed, and a line under Steps says why (decided 2 Dec 2026).

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Save with no name | "Give the flow a name." at the field; focus goes there | Type a name |
| The domain already has a flow of that name | "Development already has a flow called “Build and check”. (Another domain may use the same name.)" | Rename it |
| Save with a step empty | "Choose the domain this flow starts at." / "Choose a domain for step 2, or remove it." / "Choose the domain this flow ends at." at each | Choose one, or remove the step |
| A domain twice in a row | At once, at the second: "Development comes twice in a row. Choose another domain, or add a step between them." | Choose another, or press + |
| Super Admin: no domain assigned | "Choose the domain this flow is for." | Choose one |
| An Admin's Customize on another domain's step | Greyed and inert; "You can customize the steps in Development, your domain." | — |
| Completed unticked | It can't be: its box is locked, "Completed always stays: the step ends there." | — |
| Closing the dialog with changes | "Discard your changes?"; **Keep editing** goes back with everything there | Keep editing, or Discard |
| A flow AVs are on, edited | The warning before saving; the AVs keep the route they started with | — |
| A flow AVs are on, deleted | The confirmation says they keep their route and carry on; "Flow deleted" says it again | — |
| Filtered to a domain with no flows | "No flows are assigned to Partners", and how to see every flow | Choose All domains |

## Completion or exit
- **Done:** each domain's flows are the routes it uses; the AVs already on a flow carry on along the route they started with.
- **Not in this scenario:** choosing a flow for an AV, accepting it onto one, and following it along the route (the next scenario, with the AV form, the accept dialog and the journey card); a per-domain switch for who may see a domain's flows (part 6 of the AV, waiting on the Domains AV).

## The prototype's own rules
- **The flows live with the settings**, in the root layout, so a change survives moving around the app; a case starting puts the samples back.
- **"In use on N AVs" is sample data**: the AVs are counted, not listed or linked yet.
- **Toasts**: "Flow added" ("“Release check” was added.", for the Super Admin "“Design, then build” was added to Development."), "Changes saved", "Flow deleted" ("…The 4 AVs on it keep their route."). A delete has no Undo: the confirmation says it can't be undone.
- **Stages to customize** are Settings' for the domains the prototype runs (Product, Development); another domain's step offers VCP's statuses only.
- **`/flows` used to be the scenarios catalogue** (until 2 Dec 2026). An old link to one of its cards (`/flows#av-01-submit.happy`) or sections goes on to `/scenarios`.

## Decided (2 Dec 2026)
- The feature is called **Flows**; the page sits after Task Log Trail, and the Super Admin's before Contact List.
- **The Super Admin and Admins manage flows**; Admins and an AV's initiator choose them.
- **AVs keep their route** when the flow they're on changes or is deleted.
- **The card names the domain** ("Product’s flows", "All flows"), so it doesn't repeat the page's title.
- **The editor, redesigned** (DS 4.0.0): a flow is assigned to one domain; its route can start at any domain; Name, then the Steps card (First and Last step, + between), then the domain; each step's stages can be customized, Completed always kept; the same domain twice needs a step between; an Admin's Customize on another domain is greyed, not hidden; the Flows list stops at 896 px. The several-starting-domains Add is gone.
- **Steps move, and the Last step can go** (DS 4.1.0, reversing two 4.0.0 calls): a grip on every step but the first, to drag or move with the keyboard; a ✕ on the Last step once there are three steps. With two steps there's no grip, and the empty column stays so nothing jumps when a third is added.
