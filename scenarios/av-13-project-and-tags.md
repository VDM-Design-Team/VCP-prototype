# AV · 13 Project and Tags

**ID:** `av-13-project-and-tags` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is in DS 6.0.0: `DetailCard`'s one Project and grouped Tags (#546), and the Super Admin's Projects and Categories lists (#547)
**FigJam:** [AV · 13 Project and Tags](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=279-425) (approved 8 Dec 2026; screen by screen [279:427](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=279-427))
**Figma:** [VCP Pages - Flows → AV Details, section 2357:23109](https://www.figma.com/design/4tz6pVmHvyEV6KXVCrXVvs/VCP-Pages---Flows?node-id=2357-23109), final 8 Dec 2026
**Sources:** AV VCP-14316 "Project Selection Refinement".
**Cases:** [`src/scenarios/av-13-project-and-tags.ts`](../src/scenarios/av-13-project-and-tags.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Put each AV in one project, with its category and, if it helps, one of the domain's own tags.

## Actor, entry points and starting conditions
- **Whoever writes the AV**, on the creation or edit page (AV · 01, AV · 04), in the details card.
- **The Super Admin**, for the lists: **Domains** in the rail. Admins and Users have no Domains page.

## Main steps and decision points
1. **Project** (Figma A1, A2): one per AV, and required. One list, the same in every domain: today's Global Tags, moved over. Picking a project closes the list; picking another replaces it.
2. **Tags** (Figma A3): one list in two groups, one pick in each.
   - **Category · pick one**: Bug, Improvement, New Feature. Required.
   - **Domain Tags · optional**: the AV's domain's own tags, kept by its Admins as today. Never required.
   A second pick in a group replaces the first; picking closes the list.
3. **Chosen** (Figma A4): the Project as text; Tags as the category, then the domain tag.
4. **Submit** (Figma A5) checks the Project and the category with the AV's other required fields (AV · 01). The AV's page shows the Project as a blue tag and the Tags as grey tags, the category first.
5. **The lists** (Figma C1, `2357:26455`): Super Admin › Domains has **Domains**, **Projects** and **Categories**. Add New, or ⋯ › Rename and Delete, as on every list.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| No project on Submit | Project turns red: "Please select a project before submitting.", and a "Missing input" toast (Figma B1, `2357:23789`) | Pick a project |
| No category on Submit | Tags turns red: "Please select a category before submitting.", and a "Missing input" toast (Figma B1) | Pick Bug, Improvement or New Feature |
| Only a domain tag picked | The same: a domain tag isn't a category | Pick a category too |
| A part of a multipart AV (AV · 10) | Project and Tags are greyed: the part takes them from its parent | Change them on the parent |
| Delete a project or category Added Values use | Refused: "Project in use" or "Category in use", with how many; the dialog stays open | Cancel, or move the Added Values first |

## Completion or exit
- **Done:** the AV is submitted with its Project and Tags, or the lists are changed.
- **Exits:** AV · 01 Submit (the AV's other required fields, and what happens after Submit); Admin · 04 Users, tags and domains (domain Admins keep their own lists).

## The prototype's own rules
- **One store for every page.** The Super Admin's Projects and Categories are what every AV form offers: one added on Domains is offered at once.
- **The domain tags are placeholders**, as Figma's are (Governance, HR): Development has Development, Frontend and Backend; Product has Design, Visual design and UX research.
- **The sample AVs** were moved over by hand: each keeps its project (VCP), its category ("Feature" became New Feature), and at most one domain tag; the global tags they had (Performance, Accessibility, UX debt) are gone.
- **The AV lists' Tags filter** (Assigned, Manage, Drafts, the Archive pages) offers the categories and the domain tags together, in one A–Z list, as an AV's Tags show them (decided 9 Dec 2026).

## Not decided (FigJam's stickies)
- Filtering and sorting AV lists by Project and by Tags: not drawn in Figma.
- A domain Admin's Admin Panel without Global Tags, with Domain Tags: not drawn in Figma; the prototype's Admin Panel has no Domain Tags list.
- What existing AVs get: one with no Global Tag, or with several.
- The desired outcome "capacity per Project": no screen for it in this AV.

## Decided (8 Dec 2026)
- One Project per AV, required; one list for every domain, kept by the Super Admin.
- Tags: a required category (Bug, Improvement, New Feature, the Super Admin's list) and an optional domain tag, in one dropdown with two groups.
- A missing Project or category: the field's own error and a Missing input toast each.

## Decided (9 Dec 2026, on VCP-prototype#97)
- The three cases as built.
- A category Added Values carry can't be deleted, as a project can't: "Category in use", with the count; the dialog stays open.
- The lists' Tags filter: the categories and the domain tags in one A–Z list.
