"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FlowsPage, changesSaved, useToast, type FlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";
import { useShellState } from "@/components/shell-state";
import { quoted } from "@/components/toast-copy";
import { CASES } from "@/scenarios/catalogue";

/* Admin · 05 (V2 Flows, AV VCP-14289): the routes that send an Added Value through several domains. An admin sees and
   manages the flows of the domain in the rail's switcher; the super admin every domain's, with a filter, a starting
   domain to pick and "Create for several starting domains". Decided 2 Dec 2026: Super Admin and Admins manage flows;
   the row sits after Task Log Trail (the super admin's before Contact List); AVs on a flow keep their route when it
   changes or goes. */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let created = 0;
const newId = (owner: string, name: string) => `flow-${slug(owner)}-${slug(name)}-${(created += 1)}`;
/** "Content", "Content and QA", "Content, Partners and QA". */
const listed = (names: readonly string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Until 2 Dec 2026 the scenarios catalogue was here: an old link to one of its cards (`/flows#av-01-submit.happy`) or
    sections (`#flow-av-01-submit`) goes on to it. */
function useOldCatalogueLinks() {
  const router = useRouter();
  React.useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    if (CASES.some((c) => c.case.id === hash)) router.replace(`/scenarios#${hash}`);
    else if (hash.startsWith("flow-")) router.replace(`/scenarios#scenario-${hash.slice("flow-".length)}`);
  }, [router]);
}

export default function FlowsScreen() {
  useOldCatalogueLinks();
  const { role, domain } = useShellState();
  const { flows, setFlows, domains } = useSettings();
  const { toast } = useToast();
  const superAdmin = role === "super-admin";
  const owner = (f: FlowLibraryFlow) => f.owner ?? f.steps[0];
  const shown = superAdmin ? flows : flows.filter((f) => owner(f) === domain);

  return (
    <Screen
      active="flows"
      /* FlowsPage is the whole page, title first, with its own 32 at the sides: it goes where the shell takes the
         title band, as the Domains page does. It owns the add, edit, duplicate and delete dialogs. */
      header={
        <FlowsPage
          data-case-step="flows"
          flows={shown}
          domains={domains.map((d) => d.label)}
          domain={superAdmin ? undefined : domain}
          /* A user's rail has no Flows yet (the Domains AV decides who else sees a domain's flows); one who opens it
             anyway reads it. */
          canManage={role !== "user"}
          onSave={(result, { mode, flow }) => {
            if (result.kind === "bulk") {
              const made = result.owners.map((o) => ({ id: newId(o, result.name), name: result.name, steps: [o, ...result.next] }));
              setFlows([...flows, ...made]);
              toast({
                tone: "success",
                title: made.length === 1 ? "Flow added" : `${made.length} flows added`,
                description: `${quoted(result.name)} now starts at ${listed(result.owners)}.`,
              });
              return;
            }
            if (mode === "edit" && flow) {
              setFlows(flows.map((f) => (f.id === flow.id ? { ...f, name: result.name, steps: result.route } : f)));
              /* AVs already on it keep the route they started with (decided 2 Dec 2026); the dialog said so. */
              toast(changesSaved({ description: `Changes to ${quoted(result.name)} were saved.` }));
              return;
            }
            setFlows([...flows, { id: newId(result.route[0], result.name), name: result.name, steps: result.route }]);
            toast({ tone: "success", title: "Flow added", description: `${quoted(result.name)} was added.` });
          }}
          onDelete={(flow) => {
            setFlows(flows.filter((f) => f.id !== flow.id));
            const n = flow.usedBy ?? 0;
            /* The confirmation said it can't be undone, so there is no Undo. */
            toast({
              tone: "success",
              title: "Flow deleted",
              description: n
                ? `${quoted(flow.name)} was deleted. The ${n === 1 ? "AV" : `${n} AVs`} on it keep their route.`
                : `${quoted(flow.name)} was deleted.`,
            });
          }}
        />
      }
    >
      {null}
    </Screen>
  );
}
