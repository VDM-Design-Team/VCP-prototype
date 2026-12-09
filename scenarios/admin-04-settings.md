# Admin · 04 Users, tags and domains

**ID:** `admin-04-settings` (stable; never reused)
**Status:** Implemented in the prototype · Not approved as product behaviour yet · Every piece is on DS `main` (Eve's #264, #267, #268 among them) but **Add Manual's dialog, DS #367** (`AddManualModal`), not merged; the local DS build also carries the open PRs earlier scenarios use
**FigJam:** [Admin · 04 Users, tags and domains](https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=85-257) (decision diagram, then screen by screen, drawn from the prototype's screens)
**Figma sources:** VCP Pages - Flows: Settings Pages (Admin) `806:102049` (Admin Panel `806:102342`, Add New Tag `985:377854`, Add New Domain `985:377864`, Delete Domain `985:377874`, Users Tab `992:3002`: New User `1119:112831`, View User `1119:112835`, Manuals Tab `1046:242262`, Password Tab `1037:238069`, Personal Info Tab `1037:238081`) · Accounts Page `921:123385` (Edit User `921:153865`, New User `921:154349`) · Domain Page `808:104305` (Tag Management `808:104308`, Add New Tag `984:376450`, Add New Domain `984:376997`, Delete Domain `984:377443`)
**Cases:** [`src/scenarios/admin-04-settings.ts`](../src/scenarios/admin-04-settings.ts), runnable from the Scenarios catalogue (`/scenarios`)

## User goal
Keep each domain's people, lists and teams right (an admin), and everyone's accounts and the domains themselves (the super admin).

## Actor, entry points and starting conditions
- **An admin**, from **Settings** in the menu under their name (top right). Users and Admin Panel are the domain picked in the rail's switcher (Admin · 01).
- **Anyone else** gets Settings with Personal Info, **Manuals** (read-only), **Changelog** (the System Changelog) and Password (decided 10 Nov 2026).
- **The super admin**, from **Accounts** and **Domains** in their rail.

## Main steps and decision points
1. **Settings** (Figma `806:102049`, DS `SettingsPage`): an admin's tabs are Personal Info, **Users**, **Admin Panel**, Announcements, Manuals, Password; a user's are Personal Info, Manuals, Changelog, Password (the DS's lists, `SETTINGS_TABS`, design system 5.0.0).
2. **Users** (DS `UsersTable`, Figma `992:3002`): the domain's people, their status (DS `AccountStatusTag`) and when they were added; a search, sorting, pages.
   - **+ New User** (DS `UserAccountModal`, "Create New User"): Status, Name, Email, Roles. Submit: "User added" ("“<Name>” was added.", or "…was added and is awaiting approval." when pending).
   - **View** (the same dialog, filled): Status, Name, Email, **Capacity Points** with its own **Save** (it saves the points alone), Roles. Submit: "Changes saved".
   - **Capacity Points are a per-person cap** (decided 10 Nov 2026): the most that person can take in one cycle. The cycle's fixed total stays separate. **The Planning List warns** when someone's work in an open cycle goes past their cap ("Jack Morgan: 12 of 8 points in C44"); the dashboard's User Capacity row is capped by it.
3. **Admin Panel** (DS `TagManagement`, Figma `806:102342`): **Roles**, **Status** and **Assignee Types**, each with Add New, and on every row one ⋯ ("Actions for <name>") with Rename and Delete (design system 4.2.0; one ⋯ per row, decided 3 Dec 2026). The pattern owns the dialogs and names them for the list ("Add a new Role", "Role Name"). Development's **Teams** is a DS `DomainCard` under them: a team is a name and its people, which `TagManagement`'s dialog doesn't hold.
   - **Status**: the shared steps are locked ("Default"); the domain's own steps have a grip and move by dragging, or by Space, ↑ ↓, Space. **Renaming or reordering them shows on every Added Value in the domain at once**, and on the AV page's progression (decided 10 Nov 2026).
   - **Something in use can't be deleted** (decided): a role someone holds ("held by 3 people"), a step Added Values are on ("used by 1 Added Value"), a project Added Values belong to, a category they carry (AV · 13). The message says what uses it, and the delete question stays open (the pattern's rule for a refused request); move them first.
   - **Add New / rename** (DS `TagManagement`'s dialog, "Add a new Role" / "Rename Status", Figma `985:377854`); a new status lands after the domain's last step.
   - **Teams** (Development; decided 10 Nov 2026, not in Figma): a name and its people (DS `Modal`, `Field`, `Input`, `SearchSelect`). The dashboard's team filter (Admin · 02) reads them.
4. **Accounts** (super admin; DS `AccountsTable`, Figma `921:152559`): everyone, their domains, when they were added; **Edit** and **Delete** per row; **Add Account** in the top bar.
   - **Edit / Add** (DS `UserAccountModal` with DS `DomainAccessTable`, Figma `921:153865`): Status, Name, Email, Proficiency, Capacity Points, and **Domain Access & Admin Rights**, a row per domain: Access, Admin, and the Role they add up to.
   - **Delete** (DS `ConfirmDeleteModal`): "Are you sure you want to delete?" with the name.
5. **Manuals** (Figma `1046:242262`, DS `ManualsTable`): the domain's manuals, who uploaded them, how many files, when. Everyone reads them, and only admins manage them: a user's Manuals tab is the same table with no Add Manual (decided 10 Nov 2026, kept 7 Dec 2026; Figma's user Manuals tab `2316:23837`).
   - **Add Manual** (admins, in the top bar; DS `AddManualModal`, #367; decided 10 Nov 2026, Figma draws no dialog): a **Manual Name** and **one or more files** (DS `Attachments`, the shared drop area and file cards). Submit: "Manual added"; it's on top, uploaded by the admin, "Today".
6. **Domains** (super admin; DS `DomainsPage`, its `TagManagement` owning the dialogs, Figma `808:104308`): **Domains**, **Projects** and, since AV · 13 (Figma `2357:26455`, DS 6.0.0), **Categories**: the lists every domain's AV form reads.
   - **Add New** on Domains: "Add a new Domain" (`984:376997`); on Projects and Categories: Figma's "Add a new Tag" (`984:376450`), in the list's own word ("Add a new Project", "Add a new Category").
   - **Delete** a domain: "Are you sure you want to delete this domain?" with its name (`984:377443`). A project's Delete asks "Are you sure you want to delete this project?" the same way, and can't be undone (design system 2.0, decided 20 Nov 2026).
7. **Announcements** (admin; DS `AnnouncementsPanel`, Figma's Announcement Tab): the overview (Total Announcements, the latest version, the last update) and the list. **New Announcement** opens "Create Announcement" (Title, Version, Description, Changelog Document URL, Announcement Type, Features); a row's ⋯ edits (the version is read-only) or deletes it, after a question. **View Changelog** opens the System Changelog (DS `SystemChangelog`), the list a user reads on their Changelog tab.
   - **The release popup** (DS `ChangeLogModal`, Figma's `Changelog_Update_Modal`): every role sees the announcements it hasn't seen yet, newest first, one at a time, whatever page it opens (*Eve, 2 Dec 2026*). Got It (or closing it) marks them seen; View Change Log opens the System Changelog. Whoever writes an announcement has seen it, so switch View as to see it as another role. "Seen" is kept in the browser, by role. It never shows while a case is open.

## Alternatives, failures and recovery
| Condition | What the user sees | How they recover |
|---|---|---|
| A required field empty (name, email) | The dialog's own error under the field | Fill it in |
| A team with no name | "Give the team a name." | Name it |
| Add Manual with no name, or no file | "Give the manual a name." / "Add at least one file." | Fill them in |
| A row deleted from its ⋯ (a role, a status step, an assignee type), after the question | "Role deleted" / "Status deleted" / "Assignee type deleted" ("“<name>” was deleted."), no Undo: the question says it can't be undone, as on the Domains page; focus on the card's Add New (DS `TagManagement`) | — |
| A team deleted from its ⋯ | "<name> deleted", with Undo (DS `undoDeletion` recipe); focus on the next row's ⋯ (or the previous one's, or Add New) | Undo |
| An account deleted after the confirm | "Account deleted" ("“<Name>” was deleted."), no Undo (the confirm says it can't be undone); focus on the next row's Delete, or the previous one's, or the search | — |
| A domain or a project deleted after the confirm | "Domain deleted" / "Project deleted" ("“<Name>” was deleted."), no Undo; focus on the card's Add New (DS `TagManagement`) | — |
| A project Added Values still belong to | Delete is refused: "Project in use", "“VCP” is used by…" (decided 10 Nov 2026); the dialog stays open | Cancel, or move the Added Values first |
| A category Added Values still carry | Delete is refused the same way: "Category in use" (AV · 13) | Cancel, or move the Added Values first |

## Completion or exit
- **Done:** the domain's people, lists and teams are right; the super admin's accounts and domains too.
- **Not in this scenario:** the announcement dialog a user sees after a release (DS `ChangeLogModal`), a user's own Personal Info and Password beyond the forms.

## The prototype's own rules (Figma doesn't say)
- **Who's on Users**: everyone with access to the domain, and pending accounts no domain has taken yet.
- **Roles are per domain**: each domain has its own list; a user's roles are per domain.
- **Statuses**: In Progress moves with the domain's own steps, as Figma draws it, but it stays on the shared spine; a new status lands after the domain's last step and becomes one of its steps.
- **The cap's warning** counts a person's own points (or an even share) in Development's open cycles, against their Capacity Points.
- **Teams** are Development's (the domain that plans in cycles). People are those with access to Development.
- **A delete from a row's ⋯** has Undo; **a delete after a confirm** has none, because the confirm says it can't be undone.
- **Focus after a delete** moves on purpose: the next row's Delete (on Teams, its ⋯), else the previous one's, else Add New or the search (the DS rule, `docs/accounts-table.md`). On the Admin Panel's lists and on Domains it goes to the card's Add New (DS `TagManagement`).
- **Domains and projects** live on the Domains page only: the rail's domain switcher and the AV forms keep their own lists.
- **Personal Info, Manuals, Changelog, Password** are the DS forms, table and changelog with sample data; saving shows a toast. **Announcements** is DS `AnnouncementsPanel`: the overview (total, latest version, last update), the list, and its own create, edit and delete dialogs; a new one goes on top, and nothing is sent. **View Changelog** opens `/settings/changelog`, DS `SystemChangelog` over the same list, which is also a user's Changelog tab. **Add Manual** is in the admin's top bar on Manuals (Figma `1046:242262`); nothing is uploaded, and the manual is kept in the prototype only.

## What Figma shows, and what the prototype uses
| Where | Figma | Prototype |
|---|---|---|
| Settings title | "Page Title" (a placeholder) | "Settings" |
| Admin Panel tab bar | the Personal Info tab underlined, over the Admin Panel's content | the tab that's open is the one underlined |
| Teams | not drawn | a Teams card in the Admin Panel (decided), with its own dialog from DS parts |
| Add Manual's dialog | not drawn | a name and one or more files (decided; DS `AddManualModal`, #367) |
| Deleting a tag | no confirm drawn | the row's ⋯ › Delete deletes, with Undo |
| Deleting a project | no confirm drawn | the domain's confirm, in the project's word (DS `TagManagement`, decided 20 Nov 2026) |
| Domains page title | "Page Title" | "Domains"; Accounts: "Accounts" |
| Emails | `@vdm.technology` | `@example.com` (sample people) |

## Decided (10 Nov 2026)
- **Teams' dialog stays in the prototype**, page-level, until Figma settles the Teams design. No DS piece.
- **Status steps: renamed or reordered, they show everywhere at once**, on every Added Value in the domain and on the AV page's progression.
- **Deleting something in use is blocked, with why** ("Used by 1 Added Value"); the admin moves them first.
- **Capacity Points are a per-person cap** for one cycle; the cycle's total stays separate; the Planning List warns when someone goes over.
- **Everyone reads the manuals; only admins manage them** (decided 10 Nov 2026, kept 7 Dec 2026). A user also reads the System Changelog. Between 2 and 8 Dec 2026 the prototype followed the DS's user tabs, which had no Manuals.
- **Add Manual asks for a name and one or more files**, with the shared attachments (DS #364); an admin of the domain sees it on Manuals. The dialog is DS `AddManualModal` (#367).

## Unresolved questions
- **Add Manual** (for creativedesignlead): the dialog (a name and one or more files) and who sees the manuals come from Figma `1046:242262` and the 10 Nov 2026 decisions. Is this how manuals are added?
