# Admin · 06 Domain settings

**ID:** `admin-06-domain-settings` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 6.4.0: the Domains list with status, address and search (#509), the domain's own page (`DomainSettingsPage`, #510), and while a domain is inactive: `AccessDenied` and the rail's "Choose a domain" (#548), the look-only AV page (#549), and Initiate to other Domains greying it (#550); who opens what: the Sidebar's `hiddenRows`, `noPageAccess` and `PageOff` (#557)
**FigJam:** [Admin · 06 Domain settings](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=168-296) (approved 3 Dec 2026; its screens are exported from Figma). Row E, while a domain is inactive (pins 23–27), approved 8 Dec 2026
**Figma:** [VCP Pages - Flows → Domain Page, section 2188:2118](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2188-2118), screens 01–11 and 08b, final 3 Dec 2026; note 12 and screens [12a](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2371-232), [12b](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2371-2835), [12c](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2371-11557) and [12d](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2371-13597), approved 8 Dec 2026
**Sources:** V2 Domains, AV VCP-14294 (audit briefs SA-D01, D02, D03, D05, D09, D14, D15, D21–D23, D25, D33–D37, D39).
**Cases:** [`src/scenarios/admin-06-domain-settings.ts`](../src/scenarios/admin-06-domain-settings.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Find a domain and set what it has, who opens which of its pages, and whether it is in use.

## Actor, entry points and starting conditions
- **The Super Admin**, from **Domains** in the rail, then a row's **⋯ → Settings**. Admins and Users have no Domains page.
- The domain's page is `/domains/settings?domain=product`. Every domain starts Active, with its defaults (below).

## Main steps and decision points
1. **Find a domain** (Figma A1, A2). Each row shows the name, **Active** or **Inactive** in words, and the address under it. Inactive domains stay in the list. The search in the Domains card matches a name, an address or a pasted URL. When nothing matches: "No domains match your search", and **Clear search**. The search is kept while a domain's page is open.
2. **Add a domain** (Figma A3). **Add New** → "Add a new Domain": the name, and under it the address it makes, read-only. While you type it says Checking, then **Available**, **Taken** ("Product already has this address. Choose another name.") or **Invalid**. Submit stays on whatever the check says, and checks again: a taken or invalid name keeps the dialog open. Then "Domain added", and the domain is at the end, Active.
3. **The domain's page** (Figma B1). ← its name, its status and address, **Deactivate domain** (red outlined), then the tabs **Modules**, **Page access** and **Settings** under one save bar (Cancel, Save Changes). Nothing changes until Save Changes, and switching tabs keeps the edits.
4. **Modules** (Figma B1–B3, 04b). Seven areas, each on or off; nothing in one is deleted. Test Script Queue only on Quality Assurance (where the others have Send completed AVs to QA). There is no Kanban module: Development's Kanban Board is a Cycles page, so its Cycles line names the board and the board goes while Cycles is off. Turning **Handoff Flows** off asks first, in blue: "Turn off Handoff Flows for Product?", with the domain's own flows and the other domains' flows through it counted. **Turn off Handoff Flows** saves; Cancel goes back with the change still unsaved.
5. **Page access** (Figma C1). Admin and User columns for each page. A module's pages wait while it is off, with a line saying where to turn it on. The Handoff Flows page is Admins only, locked like Admin Panel.
6. **Settings** (Figma C2, C3). The cycle length (14 days, for new cycles only), off while Cycles is off. **Announcements to other domains**: when on, which domains, none ticked to begin with, or **All domains**, which ticks and locks every one. Save Changes stays off until one is ticked.
7. **Deactivate and activate** (Figma D1, D2). **Deactivate domain** asks in red, "Deactivate Product?", counting the AVs on a flow waiting at its step, and applies at once, not with Save Changes. The page then reads Inactive, with a banner; its settings can still be changed. **Activate domain** (blue) applies at once, with no question.
8. **While a domain is inactive** (Figma 12a–12d, FigJam row E).
   - **An Admin or a User in it** keeps the page they had open. Their next page there is **Access Denied**: "Domain: Product", why, and what to do, with no Go Back, since every page in the domain would refuse it too (12a). Their domain menu says **Choose a domain** until they pick another of theirs, and the top bar has no Create Added Value.
   - **When it was their only domain**, there's no domain menu, and the box says to contact a Super Admin if they need it sooner (12b).
   - **A Super Admin** can still open it, and only looks: a banner across the AV page says so; no Accept, Reject or ⋮, no comment box, the Deliverables can't be changed, and Create Added Value is off (12c).
   - **Initiate to other Domains** keeps it listed, greyed, with Inactive beside it; it can't be ticked. Copies sent there before wait (12d).
9. **Who opens what** (Figma 13a–13d, FigJam row F). What Modules and Page access save is what each person's rail and pages follow.
   - **A page Page access turns off** for their column leaves their rail. A saved link to it shows **Access Denied**: "Page: Task Log Trail", the page and the domain, who to ask, and **Go Back** (13a).
   - **A page whose module is off** leaves everyone's rail. A saved link says **"The Dashboard is off"**, not Access Denied; a Super Admin's has **Open Domain settings** (13b). With the Dashboard off, switching to the domain opens its first row, My Values.
   - **A sub-page** goes on its own, and its group keeps the rest: Gantt Chart off for Admins leaves Planning with Planning List and Holiday Registry, and on the refused page Planning starts open to show them. A group with nothing left goes (13c).
   - **A part of a page that's off** (Export cycle report) isn't there, and nothing says why (13d).
   - **An Admins' page turned on for Users** joins the User's rail where the Admin rail has it: given Manage AVs and Planning List in Development, Planning comes after Kanban Board, then Manage. Planning holds what was given and Holiday Registry, which moves in from the User's own row (13e).
   - **On a page she's given, a User looks only** (13f): Manage AVs has no checkbox column and no bulk bar, and the Planning List is read only, with no edits in place or moves, its hints without "This column is editable".

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| The search matches nothing | "No domains match your search", Clear search | Clear search, or type another |
| The name's address is taken | Taken, naming the domain that has it; Submit keeps the dialog open | Choose another name |
| The name makes no address | Invalid, with the rule; Submit keeps the dialog open | Use a letter or a number |
| Leaving with changes unsaved (Cancel, ←, the sidebar) | "Are you sure you want to leave?" | Cancel stays, with the changes; Confirm drops them and goes |
| Handoff Flows turned off | The blue question, with the counts | Turn off Handoff Flows saves; Cancel keeps the change unsaved |
| Announcements on, no domain ticked | Save Changes off | Tick a domain, or All domains |
| Deactivate | The red question | Cancel, or Deactivate |
| An Admin or a User's domain is deactivated while they're in it | Access Denied on their next page there, and "Choose a domain" | Pick another of their domains |
| It was their only domain | Access Denied, no domain menu, "Contact a Super Admin" | A Super Admin activates it |
| A saved link to a page Page access turns off for them | Access Denied: the page, the domain, who to ask; Go Back | Go Back, or ask a Super Admin |
| A saved link to a page whose module is off | "The … is off"; a Super Admin gets Open Domain settings | A Super Admin turns the module on |

## Completion or exit
- **Done:** the domain's modules, page access and settings saved ("Changes saved"); or the domain inactive or active again.
- **Exits:** a flow through a domain where Handoff Flows is off, or that is inactive, can't take new AVs, and the AVs at an inactive step wait there (Admin · 07). Rename and Delete a domain are Admin · 04's.

## The prototype's own rules
- **One store for every page.** What is saved here is what the other pages read: Handoff Flows off or an inactive domain tags the flows through it on the Handoff Flows page, and keeps them from being chosen on an AV (Admin · 07). Admin · 07's and AV · 09's cases still start with their domains off or inactive, as if set here.
- **An inactive domain leaves the Admins' and Users' domain switcher**; the Super Admin's keeps it. One they were in shows Access Denied on every page until they pick another (in the product, from the first request after the change). The cases start on that next page.
- **Eve's domains** are Development, Product and Content, except in "The only domain is deactivated", where Product is her only one.
- **A Super Admin only looks on the AV page and Create Added Value** so far; the lists' bulk actions and the Kanban board don't yet.
- **No new cycles, reminders, emails or bell notifications** for an inactive domain (decided 8 Dec 2026) aren't shown: the prototype sends none of them anyway.
- **The rails and pages follow Modules and Page access** in every domain (DS 6.4.0). Cases start with them already saved. A change shows when the next page opens; in the product it's the person's next request.
- **Product's defaults have Cycles and Holiday Registry off**, so Product's rails have no Planning pages or Holiday Registry row.
- **Export AVs** isn't on the prototype's Manage, so only Export cycle report shows rule 5.
- **Each domain's defaults:** Product's are Figma's (Cycles, Holiday Registry and Multipart off); the others have every area on. Send completed AVs to QA is on for Development only. Kanban Board is open to Admins and Users in Development; Test Script Queue to Admins in Quality Assurance.
- **The address** is `name.valuechainplus.com`, made when the domain is added and kept when it is renamed. The pattern and the Invalid rule ("it needs at least one letter or number") are placeholders until engineering confirms how domains are provisioned.
- **The counts are the prototype's:** the flows come from the Handoff Flows page (a flow's own domain is the one it is assigned to); the waiting AVs are those on a flow at the domain's step.
- **The page is one path with the domain in its query**, so the static export has it for every domain, one added in the prototype too.

## Decided (3 Dec 2026)
- Domains list: a search in the card; each row's status in words and its address; one ⋯ per row (Settings, Rename, Delete). Inactive domains stay.
- The domain's settings are a page, not a dialog, with one save bar and the system's leave question.
- Handoff Flows off stops new AVs on every flow with the domain on its route, other domains' too; AVs on a flow finish. It asks first, in blue.
- The Handoff Flows page stays Admins only.
- Deactivate asks in red and applies at once; AVs on a flow wait at an inactive domain's step until it is active again. Activate applies at once.

## Decided (8 Dec 2026)
What a deactivated domain does (Figma note 12, screens 12a–12d; FigJam row E):
- **Admins and Users** get Current's Access Denied page on their next request in it: "Domain: Product", why, and what to do. No Go Back. Their domain menu says "Choose a domain"; with no other domain there is no menu, and the box says to contact a Super Admin.
- **Super Admins** look only: a banner, no status moves or ⋮, no comments, nothing created.
- **Initiate to other Domains** lists it greyed, with Inactive beside it; it can't be ticked. Copies sent before wait there.
- **No new cycles start**, and **no reminders, emails or bell notifications** go out about its AVs.

## Decided (9 Dec 2026)
Who opens what (Figma note 13, screens 13a–13f; FigJam row F):
- **The rail shows only what the person can open.** A row goes when its page is off for their role or its module is off, and a group with no rows left goes too.
- **A saved link to a page that's off for their role** shows Access Denied with the page and the domain, and Go Back.
- **A page whose module is off** says "The … is off", not Access Denied. A Super Admin gets Open Domain settings.
- **With the Dashboard off**, signing in, switching to the domain and the logo open My Values, its first row.
- **A part of a page that's off** (Export AVs, Export cycle report) isn't there, and nothing says why.
- **A change shows at the person's next request**: nothing moves under them while they read.
- **A page turned on for Users adds its row** where the Admin rail has it, and a Planning page brings Holiday Registry into Planning (13e). A page that's also off isn't given.
- **A User given an Admins' page looks only** (13f): changing other people's Added Values stays with Admins and Project Managers.
