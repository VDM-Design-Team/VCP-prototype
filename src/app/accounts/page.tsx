"use client";

import * as React from "react";
import {
  ACCOUNT_STATUS_OPTIONS,
  AccountsPage,
  Button,
  changesSaved,
  ConfirmDeleteModal,
  missingInput,
  type DataTableSort,
  type UserAccountDraft,
  UserAccountModal,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { SEARCH, neighbours, useFocusAfterRemove } from "@/components/focus-after-remove";
import { useSettings } from "@/components/settings-store";
import { TODAY } from "@/data/gantt";
import { accessRows, ago, managedProjects, type Account } from "@/data/settings";
import { quoted } from "@/components/toast-copy";

/* Admin · 04: the super admin's Accounts (Figma 921:123385): everyone, their domains, and the user dialog with
   Domain Access & Admin Rights (Edit User 921:153865, Add New User 921:154349). Admin · 08 (DS 6.4.0; Figma 2394:2471,
   01–04 and 07–09): the dialog's Project Manager switch and Projects they manage, from the Super Admin's Projects list, and
   the list's Project Manager column. What a Project Manager can do is the Permissions page's. */
const PAGE_SIZE = 10;
const PROFICIENCY = ["Junior", "Mid", "Senior"];

export default function AccountsScreen() {
  const { accounts, saveAccount, removeAccount, domains, projects } = useSettings();
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<DataTableSort>({ key: "name", direction: "asc" });
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<"new" | Account | null>(null);
  const [deleting, setDeleting] = React.useState<Account | null>(null);
  const editing = open && open !== "new" ? open : null;
  /* Never drop focus: after a delete, the next row's Delete, the previous one's, or the search. */
  const searchRef = React.useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfterRemove(searchRef);

  const domainsOf = (a: Account) => domains.filter((d) => a.access[d.id]?.access).map((d) => d.label);
  const q = search.trim().toLowerCase();
  const all = accounts
    .filter((a) => !q || `${a.name} ${a.email} ${domainsOf(a).join(" ")}`.toLowerCase().includes(q))
    .sort((a, b) => (sort.key === "dateAdded" ? a.added.localeCompare(b.added) : a.name.localeCompare(b.name)) * (sort.direction === "asc" ? 1 : -1));
  const pageCount = Math.max(Math.ceil(all.length / PAGE_SIZE), 1);
  /* Figma 07: the projects each Project Manager manages, empty for everyone else and for one whose last project was deleted. */
  const rows = all
    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    .map((a) => ({ id: a.id, name: a.name, email: a.email, domains: domainsOf(a), projects: a.projectManager ? managedProjects(a.projects, projects).map((p) => p.label) : [], dateAdded: ago(a.added, TODAY) }));

  const onSubmit = (draft: UserAccountDraft) => {
    /* The latest saved copy: the capacity's own Save may have changed it since the dialog opened. */
    const base: Account = (editing && accounts.find((a) => a.id === editing.id)) ?? editing ?? { id: `u-${Date.now()}`, name: "", email: "", status: "pending", added: TODAY, proficiency: "Junior", capacityPoints: null, roles: {}, access: {} };
    saveAccount({
      ...base,
      name: draft.name,
      email: draft.email,
      status: draft.status as Account["status"],
      proficiency: (draft.proficiency || base.proficiency) as Account["proficiency"],
      access: Object.fromEntries(draft.access.map((r) => [String(r.id), { access: r.access, admin: r.admin }])),
      projectManager: draft.projectManager,
      projects: draft.projects,
    });
    setOpen(null);
    toast(
      editing
        ? changesSaved({ description: `Changes to ${quoted(draft.name)} were saved.` })
        : { tone: "success", title: "Account added", description: `${quoted(draft.name)} was added.` },
    );
  };

  return (
    <Screen
      active="accounts"
      primaryAction={<Button onClick={() => setOpen("new")}>Add Account</Button>}
      /* DS 2.0's AccountsPage is the whole page, title first, and brings its own 32 at the sides: it goes where the
         shell takes the title band, not in the body (inset 32 already), as the Domain Budget page does. */
      header={
        <div data-case-step="accounts" ref={searchRef}>
          <AccountsPage
            table={{
              rows,
              search,
              onSearchChange: (s) => {
                setSearch(s);
                setPage(1);
              },
              sort,
              onSortChange: setSort,
              onEdit: (row) => setOpen(accounts.find((a) => a.id === row.id) ?? null),
              onDelete: (row) => setDeleting(accounts.find((a) => a.id === row.id) ?? null),
              page,
              pageCount,
              onPageChange: setPage,
              itemCount: all.length,
              pageSize: PAGE_SIZE,
            }}
          />
        </div>
      }
    >
      <UserAccountModal
        key={editing?.id ?? String(open)}
        open={!!open}
        onClose={() => setOpen(null)}
        mode={editing ? "edit" : "new"}
        title={editing ? editing.name : "Add New User"}
        initial={
          editing
            ? {
                status: editing.status,
                name: editing.name,
                email: editing.email,
                proficiency: editing.proficiency,
                capacityPoints: editing.capacityPoints,
                projectManager: !!editing.projectManager,
                projects: managedProjects(editing.projects, projects).map((p) => p.id),
              }
            : { status: "pending", name: "", email: "", proficiency: "", capacityPoints: null, projectManager: false, projects: [] }
        }
        domains={accessRows(editing ?? undefined, domains)}
        projectOptions={projects.map((p) => ({ value: p.id, label: p.label }))}
        /* Figma 04: on with no project, the dialog marks the field and the page says it with the Missing input toast. */
        onInvalid={() => toast(missingInput("project", "select-any"))}
        statusOptions={ACCOUNT_STATUS_OPTIONS}
        proficiencyOptions={PROFICIENCY}
        onSubmit={onSubmit}
        onSaveCapacity={(points) => {
          if (!editing) return;
          saveAccount({ ...(accounts.find((a) => a.id === editing.id) ?? editing), capacityPoints: points });
          toast({ tone: "success", title: "Capacity saved", description: `Capacity for ${quoted(editing.name)} was updated to ${points ?? 0} points a cycle.` });
        }}
      />
      <ConfirmDeleteModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        itemLabel="User"
        itemName={deleting?.name ?? ""}
        onConfirm={() => {
          if (!deleting) return;
          const gone = deleting;
          focusAfter(neighbours(rows.map((r) => r.name), gone.name, SEARCH));
          removeAccount(gone.id);
          setDeleting(null);
          /* The confirm says it can't be undone (Figma's copy), so there is no Undo. */
          toast({ tone: "success", title: "Account deleted", description: `${quoted(gone.name)} was deleted.` });
        }}
      />
    </Screen>
  );
}
