# Admin · 05 Manage flows

**ID:** `admin-05-flows` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 3.3.0 (`FlowsPage`, #480–#481), 3.4.0 (the rail's Flows row, #486), 4.0.0 (the redesigned editor, #497), 4.1.0 (moving and removing steps, #501), 4.4.0 (a flow in use locked, and the AVs that use it listed, #519) and 5.0.0 (renamed Handoff Flows, `HandoffFlowsPage`, #540; an Admin's flow starts in their domain, #541; Select all pinned, #542; a flow for several domains, #544)
**FigJam:** [Admin · 05 Manage flows](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=116-72) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Sources:** V2 Handoff Flows, AV VCP-14289 (audit briefs ADMIN-D33-01, ADMIN-D34-01, SA-D07-01, SA-D36-01). V2's Handoff Flows page was the functional reference; there is no Figma frame.
**Cases:** [`src/scenarios/admin-05-flows.ts`](../src/scenarios/admin-05-flows.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Keep the routes that send an Added Value through several domains right: an Admin for the flows assigned to their domain, the Super Admin for every domain's.

## Actor, entry points and starting conditions
- **An Admin**, from **Handoff Flows** in the rail, after Task Log Trail (decided 2 Dec 2026). The page shows the flows of the domain picked in the rail's switcher.
- **The Super Admin**, from **Handoff Flows** in their rail, before Contact List (where V2 had it): every domain's flows.
- **A User never gets Handoff Flows** (decided 3 Dec 2026): it is for Admins and the Super Admin. The prototype's View as sends a User home from it.

## Main steps and decision points
1. **Handoff Flows** (DS `HandoffFlowsPage`): the title, then a card that says whose flows they are, "Development’s flows" or, for the Super Admin, "All flows" (decided 2 Dec 2026). It stops at a reading width (896 px) on a wide screen. Each flow is its name, its route (`HandoffFlowRoute`), "In use on N AVs" when AVs use it, and a ⋮ menu: **Edit**, **Duplicate**, **Delete**.
2. **Add Flow** (DS `HandoffFlowEditorModal`, redesigned 2 Dec 2026, reordered 8 Dec 2026), in the order it is thought through:
   1. **Name**.
   2. **The domains it is for** (the Super Admin only): **Assign to**, under the name, a list of domains with **Select all** pinned on top (DS 5.0.0). A flow is assigned to a domain, the only one whose initiators and Admins can choose it for an AV. An Admin isn't asked: their flow is their domain's.
   3. **Steps** (DS `HandoffFlowStepsEditor`): a **First step** and a **Last step**, one domain each, and a dashed **+** between them that adds a step before the Last. Every step but the first has a ✕ once there are three (the Last step too: the one before it becomes the Last) and a grip on its left to move it: drag it, or Space, ↑ / ↓, Space (DS 4.1.0, decided 2 Dec 2026). The first step never moves. A domain can come back later (First and Last can be the same, with a step between), never twice in a row. Where the route starts (decided 8 Dec 2026):
      - **An Admin's flow starts in their domain**: the First step is locked, "Development · Your domain", and the line under Steps says "It starts in Development, your domain."
      - **The Super Admin's flow for one domain can start at any domain.** Choosing the domain fills an empty First step with it; it can still change.
      - **The Super Admin's flow for several domains is a copy each**, starting in that domain (draft A). The First step says "Each assigned domain", locked, with "Step 1’s stages are set in each domain’s copy, once it’s added." A box under the card lists what Add saves, "Adds 3 flows, one in each domain", each copy's route, and the button says how many: **Add 3 Flows**. A domain that is step 2 can't be assigned too ("Development (its next step)"): its copy would go there twice in a row.
   4. **Customize** beside a step opens its stages under the heading "Stages in Development at this step", one box each, ticked: Draft (the First step only), Pending, In Progress, the domain's own (Development: For review … Confirmed prod; Product: In design, Design review), Handoff, Completed. No other text (decided 8 Dec 2026). Untick one to leave it out: an AV goes from the stage before it straight to the next. Completed always stays.

   **Add Flow** saves: "Flow added"; **Add 3 Flows**: "Flows added".
3. **Edit** a flow: the same dialog, **Save Changes**. Its domain stays. Saved: "Changes saved".

   **A flow in use keeps its steps** (decided 7 Dec 2026). It is in use while an AV has proposed it (Pending, in the Backlog or Rejected, not accepted yet) or is on it; Drafts, and flows completed or stopped, don't count. Its Steps card is read-only under "It’s in use on 3 AVs, so its steps can’t change. To change them, remove those AVs from the flow first." **3 AVs** opens the list of them (DS `FlowAVList`): each one's ID, its title as a link to the AV, and where it is, under way first, five at a time, then "Open an AV, then ⋮ → Remove from flow." (Admin · 07). Its **Name** can always change, and the AVs on it take the new name.
4. **Duplicate**: the same steps, left-out stages and domain as a new flow, named "… (copy)". The Super Admin may assign it elsewhere, or to several domains; an Admin's copy of a flow that starts elsewhere starts in their domain.
5. **Delete**: "Delete this flow?" with its name: it is no longer offered for new AVs, and it can't be undone. Deleted: "Flow deleted". **A flow in use can't be deleted** (decided 7 Dec 2026): "You can’t delete this flow" instead, "“Build in Development” is in use on 3 AVs. Remove them from the flow, then delete it.", with the same list and one button, **Close**.
6. **The Super Admin** also gets each flow's assigned domain as a tag (it need not be the route's first step) and a filter by **Assigned domain**, customizes every step, and assigns each new flow. An Admin customizes only the steps in their own domain; another domain's **Customize** is greyed, and a line under Steps says why (decided 2 Dec 2026).

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| Save with no name | "Give the flow a name." at the field; focus goes there | Type a name |
| The domain already has a flow of that name | "Development already has a flow called “Build and check”. (Another domain may use the same name.)" | Rename it |
| Save with a step empty | "Choose the domain this flow starts at." / "Choose a domain for step 2, or remove it." / "Choose the domain this flow ends at." at each | Choose one, or remove the step |
| A domain twice in a row | At once, at the second: "Development comes twice in a row. Choose another domain, or add a step between them." | Choose another, or press + |
| Super Admin: no domain assigned | "Choose at least one domain." | Choose one or more |
| An Admin's Customize on another domain's step | Greyed and inert; "You can customize the steps in Development, your domain." | — |
| Completed unticked | It can't be: its box is locked (a screen reader hears "Completed always stays: the step ends there.") | — |
| Closing the dialog with changes | "Discard your changes?"; **Keep editing** goes back with everything there | Keep editing, or Discard |
| A flow in use, edited | The steps are read-only, and the AVs that use it are listed; the name can change | Rename it, or remove those AVs from the flow first (Admin · 07) |
| A flow in use, deleted | "You can’t delete this flow", with the AVs that use it; nothing is deleted | Remove them from the flow (Admin · 07), then delete it |
| A Draft had chosen the flow that is deleted | Its form keeps "Send it through a flow" with none chosen; Submit asks for one | Choose another flow, or keep the work in the domain |
| Filtered to a domain with no flows | "No flows are assigned to Partners", and how to see every flow | Choose All domains |

## Completion or exit
- **Done:** each domain's flows are the routes it uses; a flow AVs use keeps its steps until they are removed from it.
- **Not in this scenario:** choosing a flow for an AV, accepting it onto one, and following it along the route (the next scenario, with the AV form, the accept dialog and the journey card); a per-domain switch for who may see a domain's flows (part 6 of the AV, waiting on the Domains AV).

## The prototype's own rules
- **The flows live with the settings**, in the root layout, so a change survives moving around the app; a case starting puts the samples back.
- **"In use on N AVs" is worked out from the AVs** as the prototype has them now: the ones that proposed the flow and the ones on it. A flow under way is one entry, its own domain's AV of it, and the list's titles open those AVs. Out of a case, the sample data has one: VCP-1206 on Build in Development. The `rename` and `delete` cases add two of Product's AVs that proposed it.
- **Toasts**: "Flow added" ("“Release check” was added.", for the Super Admin "“Design, then build” was added to Development."), "Flows added" ("“Hand off to Development” was added to 3 domains."), "Changes saved", "Flow deleted" ("“Build and test” was deleted."). A delete has no Undo: the confirmation says it can't be undone.
- **Stages to customize** are Settings' for the domains the prototype runs (Product, Development); another domain's step offers VCP's statuses only.
- **`/flows` used to be the scenarios catalogue** (until 2 Dec 2026). An old link to one of its cards (`/flows#av-01-submit.happy`) or sections goes on to `/scenarios`.

## Decided (2 Dec 2026)
- The feature is called **Flows** (renamed **Handoff Flows** on 8 Dec 2026); the page sits after Task Log Trail, and the Super Admin's before Contact List.
- **The Super Admin and Admins manage flows**; Admins and an AV's initiator choose them.
- ~~**AVs keep their route** when the flow they're on changes or is deleted.~~ Replaced on 7 Dec 2026: see below.
- **The card names the domain** ("Product’s flows", "All flows"), so it doesn't repeat the page's title.
- **The editor, redesigned** (DS 4.0.0): a flow is assigned to one domain; its route can start at any domain; Name, then the Steps card (First and Last step, + between), then the domain; each step's stages can be customized, Completed always kept; the same domain twice needs a step between; an Admin's Customize on another domain is greyed, not hidden; the Flows list stops at 896 px. The several-starting-domains Add is gone.
- **Steps move, and the Last step can go** (DS 4.1.0, reversing two 4.0.0 calls): a grip on every step but the first, to drag or move with the keyboard; a ✕ on the Last step once there are three steps. With two steps there's no grip, and the empty column stays so nothing jumps when a third is added.

## Decided (7 Dec 2026)
- **A flow AVs use keeps its steps and can't be deleted** until those AVs are removed from it (DS 4.4.0, Figma VCP Pages - Flows, page Flows, 02a–02f). In use means proposed (Pending, Backlog or Rejected) or under way; Drafts, completed and stopped flows don't count. Its name can always change.
- **The AVs that use it are listed** where the number is, in Edit and in "You can’t delete this flow", each linking to the AV page of the flow's own domain, where ⋮ → **Remove from flow** takes it off (Admin · 07).
- **A Draft's choice is cleared** when its flow is deleted: the initiator picks again on Submit.

## Decided (8 Dec 2026)
- **The feature is Handoff Flows** again, as V2 had it (DS 5.0.0, reversing the 2 Dec name). The rail, the page and the toasts say it.
- **An Admin's flow starts in their own domain**: the First step is theirs, locked, in Add and Duplicate alike. Only the Super Admin's route can start elsewhere.
- **Assign to comes under the name**, and the Super Admin can choose several domains. Each gets its own copy, starting in that domain (draft A, Figma VCP Pages - Flows `2346:4771`); its Admins change their copy. Select all stays on top while the list scrolls.
- **Customize shows its heading and the boxes**, nothing else.
