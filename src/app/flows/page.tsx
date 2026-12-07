"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FlowsPage, changesSaved, useToast, type FlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";
import { useShellState } from "@/components/shell-state";
import { quoted } from "@/components/toast-copy";
import { CASES } from "@/scenarios/catalogue";
import { CHAINS } from "@/data/added-values";
import { domainName } from "@/data/flows";

/* Admin · 05 (V2 Flows, AV VCP-14289): the routes that send an Added Value through several domains. An admin sees and
   manages the flows assigned to the domain in the rail's switcher; the super admin every domain's, with a filter, and
   chooses the domain each new flow is assigned to. Decided 2 Dec 2026: Super Admin and Admins manage flows; the row sits
   after Task Log Trail (the super admin's before Contact List); AVs on a flow keep their route when it changes or goes;
   a flow is assigned to one domain and its route can start at any domain (DS 4.0.0). */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let created = 0;
const newId = (owner: string, name: string) => `flow-${slug(owner)}-${slug(name)}-${(created += 1)}`;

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
          /* Each domain's own stages after In Progress, for Customize: the ones the prototype runs, as Settings has them now. */
          domainStages={Object.fromEntries(Object.entries(CHAINS).map(([d, steps]) => [domainName(d), steps.map((s) => s.label)]))}
          domain={superAdmin ? undefined : domain}
          /* A user's rail has no Flows yet (the Domains AV decides who else sees a domain's flows); one who opens it
             anyway reads it. */
          canManage={role !== "user"}
          onSave={({ name, owner, route, skip }, { mode, flow }) => {
            /* DS 4.0.0: a flow is assigned to `owner`, and its route can start elsewhere; `skip` is each step's left-out stages. */
            const saved = { name, owner, steps: route, skip };
            if (mode === "edit" && flow) {
              setFlows(flows.map((f) => (f.id === flow.id ? { ...f, ...saved } : f)));
              /* AVs already on it keep the route they started with (decided 2 Dec 2026); the dialog said so. */
              toast(changesSaved({ description: `Changes to ${quoted(name)} were saved.` }));
              return;
            }
            setFlows([...flows, { id: newId(owner, name), ...saved }]);
            toast({
              tone: "success",
              title: "Flow added",
              description: superAdmin ? `${quoted(name)} was added to ${owner}.` : `${quoted(name)} was added.`,
            });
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
