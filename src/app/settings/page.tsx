"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ACCOUNT_STATUS_OPTIONS,
  AnnouncementsPanel,
  ChangePasswordForm,
  DomainCard,
  Field,
  Input,
  AddManualModal,
  ManualsTable,
  type ManualRow,
  Button,
  SystemChangelog,
  Modal,
  PersonalInfoForm,
  SETTINGS_TABS,
  SettingsPage,
  type SettingsTabKey,
  SearchSelect,
  TagManagement,
  type TagManagementList,
  UserAccountModal,
  UsersTable,
  changesSaved,
  undoDeletion,
  useToast,
  type DataTableSort,
  type UserAccountDraft,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { actionsFor, neighbourMenus, useFocusAfterRemove } from "@/components/focus-after-remove";
import { useShellState } from "@/components/shell-state";
import { useSettings } from "@/components/settings-store";
import { useAddedValues } from "@/components/av-store";
import { DOMAINS, VIEWER } from "@/data/added-values";
import { TODAY } from "@/data/gantt";
import { IN_PROGRESS, ago, type Account, type PanelItem, type Team } from "@/data/settings";
import { quoted } from "@/components/toast-copy";
import { markSeen } from "@/components/release-notes";

/* Admin · 04: Settings (Figma's Settings Pages (Admin), 806:102049), on DS SettingsPage. Its tabs are the DS's, by audience
   (SETTINGS_TABS): an admin's Personal Info, Users, Admin Panel, Announcements, Manuals, Password; a user's Personal Info,
   Manuals, Changelog, Password (DS 5.0.0). Everyone reads the manuals and only admins manage them (decided 10 Nov 2026,
   kept 7 Dec 2026), so a user's Manuals is the same table with no Add Manual. Users and Admin Panel are the
   domain picked in the rail's switcher. The Admin Panel's Teams card is decided, not drawn (Admin · 02, 10 Nov 2026). */

const PAGE_SIZE = 10;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function SettingsScreen() {
  const { role, domain } = useShellState();
  const domainValue: string = DOMAINS.find((d) => d.name === domain)?.value ?? "development";
  const admin = role === "admin";
  const [tab, setTab] = React.useState<SettingsTabKey>("personal-info");
  const shown = SETTINGS_TABS[admin ? "admin" : "user"].includes(tab) ? tab : "personal-info";
  const { toast } = useToast();
  const { manuals, addManual: saveManual, announcements } = useSettings();
  const router = useRouter();
  const [addManual, setAddManual] = React.useState(false);

  /* Where a guided case's step points (Admin · 04): see src/scenarios/types.ts. */
  const panel = (body: React.ReactNode) => <div data-case-step="settings">{body}</div>;
  return (
    <Screen
      active="settings"
      /* DS SettingsPage is the whole page, title and tabs first, and brings its own 32 at the sides: it goes where the
         shell takes the title band, as the Accounts page does. A tab shows only when it's given a panel. */
      header={
        <SettingsPage
          audience={admin ? "admin" : "user"}
          tab={shown}
          onTabChange={setTab}
          panels={{
            "personal-info": panel(
              <PersonalInfoForm
                initial={{ name: VIEWER.name, email: "eve.kestrel@example.com" }}
                emailReadOnly
                onSave={() => toast(changesSaved({ description: "Changes to your personal info were saved." }))}
              />,
            ),
            ...(admin && {
              users: panel(<UsersTab domainValue={domainValue} />),
              "admin-panel": panel(<AdminPanel domainValue={domainValue} />),
              announcements: panel(<AnnouncementsTab onViewChangelog={() => router.push("/settings/changelog")} />),
            }),
            /* Everyone's: a user reads the same table; only an admin gets Add Manual (below). */
            manuals: panel(<ManualsTab rows={manuals} />),
            ...(!admin && { changelog: panel(<SystemChangelog releases={announcements} />) }),
            password: panel(
              <ChangePasswordForm onSubmit={() => toast({ tone: "success", title: "Password changed", description: "Your new password has been set." })} />,
            ),
          }}
        />
      }
      /* Figma's admin Manuals tab has Add Manual in the top bar (1046:242262). Its dialog, decided 10 Nov 2026:
         a name and one or more files (DS AddManualModal). */
      primaryAction={
        admin && shown === "manuals" ? (
          <Button onClick={() => setAddManual(true)} data-case-step="add-manual">
            Add Manual
          </Button>
        ) : undefined
      }
    >
      {null}
      <AddManualModal
        open={addManual}
        onClose={() => setAddManual(false)}
        accept=".pdf,.docx,.pptx,.png,.jpg"
        hint="PDF, DOCX, PPTX or images"
        onSubmit={({ name, files }) => {
          /* Nothing is uploaded in the prototype. Every user in the domain reads it (decided 10 Nov 2026). */
          saveManual({ id: `m-${Date.now()}`, name, uploadedBy: { name: VIEWER.name, email: "eve.kestrel@example.com" }, attachmentCount: files.length, dateAdded: "Today" });
          setAddManual(false);
          toast({ tone: "success", title: "Manual added", description: `${quoted(name)} was added to the ${domain} domain.` });
        }}
      />
    </Screen>
  );
}

/**
 * Admin · 04's Announcements tab: DS AnnouncementsPanel, which runs its own dialogs (create, edit, the delete question). The
 * prototype keeps the list (newest first) and says what happened; nothing reaches users beyond the changelog.
 */
function AnnouncementsTab({ onViewChangelog }: { onViewChangelog: () => void }) {
  const { announcements, setAnnouncements } = useSettings();
  const { role } = useShellState();
  const { toast } = useToast();
  const latest = announcements[0];
  return (
    <AnnouncementsPanel
      announcements={announcements}
      overview={{ total: announcements.length, latestVersion: latest?.version ?? "None yet", lastUpdated: latest?.date ?? TODAY }}
      onCreate={(draft) => {
        const id = `a-${Date.now()}`;
        setAnnouncements([{ ...draft, id, date: TODAY }, ...announcements]);
        /* Whoever wrote it has seen it; the other roles get the release popup (switch View as to see it). */
        markSeen(role, [id]);
        toast({ tone: "success", title: "Announcement created", description: `${quoted(draft.title)} was announced.` });
      }}
      onUpdate={(announcement, draft) => {
        setAnnouncements(announcements.map((a) => (a.id === announcement.id ? { ...a, ...draft } : a)));
        toast(changesSaved({ description: `Changes to ${quoted(draft.title)} were saved.` }));
      }}
      onDelete={(announcement) => {
        setAnnouncements(announcements.filter((a) => a.id !== announcement.id));
        toast({ tone: "success", title: "Announcement deleted", description: `${quoted(announcement.title)} was deleted.` });
      }}
      onViewChangelog={onViewChangelog}
      /* Nothing to fetch in the prototype: the list is already the latest. */
      onRefresh={() => setAnnouncements([...announcements])}
    />
  );
}

/** The domain's people (Figma's Users Tab, 992:3002): the table, then Create New User and View. */
function UsersTab({ domainValue }: { domainValue: string }) {
  const { accounts, saveAccount, panel } = useSettings();
  const { toast } = useToast();
  const roles = (panel[domainValue]?.roles ?? []).map((r) => ({ value: r.id, label: r.label }));
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<DataTableSort>({ key: "name", direction: "asc" });
  const [page, setPage] = React.useState(1);
  /* "new", an account being viewed, or closed. */
  const [open, setOpen] = React.useState<"new" | Account | null>(null);

  const q = search.trim().toLowerCase();
  const roleLabel = (a: Account) => (a.roles[domainValue] ?? []).map((id) => roles.find((r) => r.value === id)?.label ?? "").join(" ");
  const mine = accounts
    .filter((a) => a.access[domainValue]?.access || (a.status === "pending" && !Object.keys(a.access).length))
    .filter((a) => !q || `${a.name} ${a.email} ${roleLabel(a)}`.toLowerCase().includes(q))
    .sort((a, b) => {
      const by = sort.key === "dateAdded" ? a.added.localeCompare(b.added) : sort.key === "status" ? a.status.localeCompare(b.status) : a.name.localeCompare(b.name);
      return by * (sort.direction === "asc" ? 1 : -1);
    });
  const pageCount = Math.max(Math.ceil(mine.length / PAGE_SIZE), 1);
  const rows = mine.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((a) => ({ id: a.id, name: a.name, email: a.email, status: a.status, dateAdded: ago(a.added, TODAY) }));
  const editing = open && open !== "new" ? open : null;

  const onSubmit = (draft: UserAccountDraft) => {
    /* The latest saved copy: the capacity's own Save may have changed it since the dialog opened. */
    const base: Account = (editing && accounts.find((a) => a.id === editing.id)) ?? editing ?? {
      id: `u-${Date.now()}`,
      name: "",
      email: "",
      status: "pending",
      added: TODAY,
      proficiency: "Junior",
      capacityPoints: null,
      roles: {},
      access: { [domainValue]: { access: true, admin: false } },
    };
    saveAccount({
      ...base,
      name: draft.name,
      email: draft.email,
      status: draft.status as Account["status"],
      roles: { ...base.roles, [domainValue]: draft.roles ?? [] },
    });
    setOpen(null);
    toast(
      editing
        ? changesSaved({ description: `Changes to ${quoted(draft.name)} were saved.` })
        : { tone: "success", title: "User added", description: `${quoted(draft.name)} was added${draft.status === "approved" ? "" : " and is awaiting approval"}.` },
    );
  };

  return (
    <>
      <UsersTable
        rows={rows}
        search={search}
        onSearchChange={(s) => {
          setSearch(s);
          setPage(1);
        }}
        sort={sort}
        onSortChange={setSort}
        onNewUser={() => setOpen("new")}
        onView={(row) => setOpen(accounts.find((a) => a.id === row.id) ?? null)}
        page={page}
        pageCount={pageCount}
        onPageChange={setPage}
        itemCount={mine.length}
        pageSize={PAGE_SIZE}
      />
      <UserAccountModal
        key={editing?.id ?? String(open)}
        open={!!open}
        onClose={() => setOpen(null)}
        mode={editing ? "edit" : "new"}
        title={editing ? editing.name : "Create New User"}
        initial={
          editing
            ? { status: editing.status, name: editing.name, email: editing.email, proficiency: editing.proficiency, capacityPoints: editing.capacityPoints, roles: editing.roles[domainValue] ?? [] }
            : { status: "pending", name: "", email: "", proficiency: "", capacityPoints: null }
        }
        roles={roles}
        statusOptions={ACCOUNT_STATUS_OPTIONS}
        onSubmit={onSubmit}
        onSaveCapacity={(points) => {
          if (!editing) return;
          saveAccount({ ...(accounts.find((a) => a.id === editing.id) ?? editing), capacityPoints: points });
          toast({ tone: "success", title: "Capacity saved", description: `Capacity for ${quoted(editing.name)} was updated to ${points ?? 0} points a cycle.` });
        }}
      />
    </>
  );
}

type PanelList = "roles" | "statuses" | "assigneeTypes";

/**
 * The domain's lists (Figma's Admin Panel, 806:102342): Roles, Status (the shared steps locked, the domain's own
 * dragged into order) and Assignee Types, and Development's Teams (decided, not drawn).
 */
function AdminPanel({ domainValue }: { domainValue: string }) {
  const { panel, setPanelList, teams, setTeams, accounts } = useSettings();
  const { toast } = useToast();
  const lists = panel[domainValue] ?? { roles: [], statuses: [], assigneeTypes: [] };
  const [teamFor, setTeamFor] = React.useState<Team | "new" | null>(null);
  /* Never drop focus: after a team's delete, the next row's ⋯, the previous one's, or the card's Add New; after its Undo, the row that came back. */
  const area = React.useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfterRemove(area);

  const { avs } = useAddedValues();
  /* Decided 10 Nov 2026: what's still in use can't be deleted; the message says what uses it. */
  /* A list item as the toasts name it ("Role added", "Status in use"). */
  const KIND: Record<PanelList, string> = { roles: "Role", statuses: "Status", assigneeTypes: "Assignee type" };
  const inUse = (list: PanelList, item: PanelItem): string | null => {
    if (list === "roles") {
      const n = accounts.filter((a) => a.roles[domainValue]?.includes(item.id)).length;
      return n ? `${quoted(item.label)} is held by ${n} ${n === 1 ? "person" : "people"}. Please remove it from them before deleting it.` : null;
    }
    if (list === "statuses") {
      const n = avs.filter((av) => av.domain === domainValue && (item.id === IN_PROGRESS ? av.status === "In Progress" && !av.step : av.step === item.id)).length;
      return n ? `${quoted(item.label)} is used by ${n} Added ${n === 1 ? "Value" : "Values"}. Please move them to another status before deleting it.` : null;
    }
    return null;
  };
  /* The lists as they are now, for an Undo pressed after other changes: it puts the row back where it was
     and keeps those changes, rather than going back to the copy from before the delete. */
  const latest = React.useRef({ teams });
  React.useEffect(() => {
    latest.current = { teams };
  });
  const putBack = <T,>(now: readonly T[], before: readonly T[], at: (x: T) => boolean): T[] => {
    const i = before.findIndex(at);
    const row = before[i];
    return row === undefined || now.some(at) ? [...now] : [...now.slice(0, i), row, ...now.slice(i)];
  };
  const listOf = (list: TagManagementList) => list.id as PanelList;
  const itemOf = (list: PanelList, id: string | number) => lists[list].find((i) => i.id === id)!;

  /* DS TagManagement draws the cards, the add and rename dialog and the delete question; the prototype keeps the lists. */
  return (
    <div ref={area} className="flex flex-col gap-3">
      <TagManagement
        lists={[
          { id: "roles", title: "Roles", noun: "Role", items: lists.roles },
          { id: "statuses", title: "Status", noun: "Status", items: lists.statuses },
          { id: "assigneeTypes", title: "Assignee Types", noun: "Assignee Type", items: lists.assigneeTypes },
        ]}
        onAdd={(l, name) => {
          const list = listOf(l);
          const items = lists[list];
          if (list === "statuses") {
            /* A new status is one of the domain's own steps: after the last one, before Review. */
            const at = items.findIndex((i) => i.label === "Review");
            const next = [...items];
            next.splice(at < 0 ? next.length : at, 0, { id: `${slug(name)}-${Date.now()}`, label: name, variant: "draggable" });
            setPanelList(domainValue, list, next);
          } else setPanelList(domainValue, list, [...items, { id: `${slug(name)}-${Date.now()}`, label: name }]);
          toast({ tone: "success", title: `${KIND[list]} added`, description: `${quoted(name)} was added.` });
        }}
        onRename={(l, item, name) => {
          const list = listOf(l);
          setPanelList(domainValue, list, lists[list].map((i) => (i.id === item.id ? { ...i, label: name } : i)));
          toast({ tone: "success", title: `${KIND[list]} renamed`, description: `${quoted(item.label)} was renamed to ${quoted(name)}.` });
        }}
        onDelete={(l, it) => {
          const list = listOf(l);
          const item = itemOf(list, it.id);
          const why = inUse(list, item);
          /* Refused: the question stays open (the pattern's rule for a failed request), and the toast says why. */
          if (why) {
            toast({ tone: "critical", title: `${KIND[list]} in use`, description: why });
            return Promise.reject(new Error(why));
          }
          /* The question said it can't be undone, so no Undo, as on the Domains page. */
          setPanelList(domainValue, list, lists[list].filter((i) => i.id !== item.id));
          toast({ tone: "success", title: `${KIND[list]} deleted`, description: `${quoted(item.label)} was deleted.` });
        }}
        /* Only the domain's own steps move (the Status card's draggable rows); the shared ones keep their places. */
        onReorder={(l, ids) => {
          const list = listOf(l);
          setPanelList(domainValue, list, ids.map((id) => itemOf(list, id)));
        }}
      />
      {/* Development's Teams (decided 10 Nov 2026, not drawn): not one of TagManagement's lists, since a team is a name
          and its people (TeamModal), so it's DS DomainCard on its own, under them. */}
      {domainValue === "development" && (
        /* Sized as TagManagement sizes its cards (its own width: two columns from 48rem, three from 72rem), so Teams
           lines up with the cards above. */
        <div className="@container">
          <div className="grid grid-cols-1 gap-3 @3xl:grid-cols-2 @6xl:grid-cols-3">
          <DomainCard
            title="Teams"
            items={teams.map((t) => ({ id: t.id, label: t.name }))}
            onAdd={() => setTeamFor("new")}
            onEdit={(item) => setTeamFor(teams.find((t) => t.id === item.id) ?? null)}
            onDelete={(item) => {
              const before = teams;
              focusAfter(neighbourMenus(teams.map((t) => t.name), item.label, "Add New"));
              setTeams(teams.filter((t) => t.id !== item.id));
              toast(
                undoDeletion(item.label, () => {
                  setTeams(putBack(latest.current.teams, before, (t) => t.id === item.id));
                  focusAfter([actionsFor(item.label), "Add New"]);
                }),
              );
            }}
          />
          </div>
        </div>
      )}
      {teamFor && (
        <TeamModal
          team={teamFor === "new" ? undefined : teamFor}
          people={accounts.filter((a) => a.access.development?.access).map((a) => a.name)}
          onClose={() => setTeamFor(null)}
          onSave={(team) => {
            setTeams(teamFor === "new" ? [...teams, team] : teams.map((t) => (t.id === team.id ? team : t)));
            setTeamFor(null);
            toast(
              teamFor === "new"
                ? { tone: "success", title: "Team added", description: `${quoted(team.name)} was added with ${team.people.length} ${team.people.length === 1 ? "person" : "people"}.` }
                : changesSaved({ description: `Changes to ${quoted(team.name)} were saved.` }),
            );
          }}
        />
      )}
    </div>
  );
}

/** A team's name and people (decided 10 Nov 2026; Figma draws no team dialog, so it's DS Modal, Field and SearchSelect). */
function TeamModal({ team, people, onClose, onSave }: { team?: Team; people: string[]; onClose: () => void; onSave: (team: Team) => void }) {
  const [name, setName] = React.useState(team?.name ?? "");
  const [members, setMembers] = React.useState<string[]>(team?.people ?? []);
  const [tried, setTried] = React.useState(false);
  const nameError = tried && !name.trim() ? "Give the team a name." : undefined;
  return (
    <Modal
      open
      onClose={onClose}
      title={team ? `Edit ${team.name}` : "Add a new Team"}
      size="sm"
      actions={{
        cancelLabel: "Cancel",
        confirm: {
          label: team ? "Save" : "Submit",
          onClick: () => {
            setTried(true);
            if (!name.trim()) return;
            onSave({ id: team?.id ?? `team-${Date.now()}`, name: name.trim(), people: members });
          },
        },
      }}
    >
      <div className="flex flex-col gap-4">
        <Field label="Team Name" htmlFor="team-name" error={nameError}>
          <Input id="team-name" value={name} onChange={(e) => setName(e.target.value)} invalid={!!nameError} />
        </Field>
        <Field label="People" htmlFor="team-people">
          <SearchSelect
            id="team-people"
            multiple
            display="tags"
            rows="avatar"
            searchPlaceholder="Search by name"
            placeholder="Select people"
            options={people.map((p) => ({ value: p, label: p }))}
            value={members}
            onChange={setMembers}
          />
        </Field>
      </div>
    </Modal>
  );
}

/** The manuals; nothing opens in the prototype. */
function ManualsTab({ rows }: { rows: readonly ManualRow[] }) {
  const [page, setPage] = React.useState(1);
  return <ManualsTable rows={rows} page={page} pageCount={1} onPageChange={setPage} />;
}
