"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { HandoffFlowsPage, changesSaved, useToast, type HandoffFlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useAddedValues } from "@/components/av-store";
import { useSettings } from "@/components/settings-store";
import { useGuardedPush, useShellState } from "@/components/shell-state";
import { quoted } from "@/components/toast-copy";
import { CASES } from "@/scenarios/catalogue";
import { CHAINS } from "@/data/added-values";
import { domainName, flowUses } from "@/data/flows";

/* Admin · 05 (V2 Handoff Flows, AV VCP-14289): the routes that send an Added Value through several domains. An admin sees and
   manages the flows assigned to the domain in the rail's switcher; the super admin every domain's, with a filter, and
   chooses the domains each new flow is assigned to. Decided 2 Dec 2026: Super Admin and Admins manage flows (a User has
   no Handoff Flows page: `view-as` sends one home); the row sits after Task Log Trail (the super admin's before Contact
   List); a flow is assigned to one domain and its route can start at any domain (DS 4.0.0). Decided 7 Dec 2026 (DS 4.4.0):
   a flow AVs use keeps its steps and can't be deleted until they are removed from it; its name can always change.
   Decided 8 Dec 2026 (DS 5.0.0): the feature is Handoff Flows; an admin's flow starts in their own domain; a super admin
   can assign a new flow to several domains, each getting its own copy that starts there. */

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
  const { flows, setFlows, domains, unavailableDomains } = useSettings();
  const { avs, update } = useAddedValues();
  /* The AVs a flow is in use on are real links (HandoffFlowAVList, in Edit and in "You can't delete this flow"): a plain click
     stays in the app, so the prototype keeps its state, a case's AVs included. */
  const push = useGuardedPush();
  const inApp = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest("a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    push(a.getAttribute("href")!);
  };
  const { toast } = useToast();
  const superAdmin = role === "super-admin";
  const owner = (f: HandoffFlowLibraryFlow) => f.owner ?? f.steps[0];
  /* Each flow's AVs, worked out from the AVs as they are now: proposed (not accepted yet) or under way. */
  const shown = (superAdmin ? flows : flows.filter((f) => owner(f) === domain)).map((f) => {
    const usedOn = flowUses(f, avs);
    return { ...f, usedBy: usedOn.length, usedOn };
  });

  return (
    <Screen
      active="flows"
      /* HandoffFlowsPage is the whole page, title first, with its own 32 at the sides: it goes where the shell takes the
         title band, as the Domains page does. It owns the add, edit, duplicate and delete dialogs. */
      header={
        /* React's clicks bubble from the dialogs' portals to here, so this catches the list's links in them too. */
        <div className="contents" onClick={inApp}>
          <HandoffFlowsPage
            data-case-step="flows"
            flows={shown}
            domains={domains.map((d) => d.label)}
            /* Each domain's own stages after In Progress, for Customize: the ones the prototype runs, as Settings has them now. */
            domainStages={Object.fromEntries(Object.entries(CHAINS).map(([d, steps]) => [domainName(d), steps.map((s) => s.label)]))}
            domain={superAdmin ? undefined : domain}
            /* Admin · 07 (DS 4.4.0): a flow through a domain where Flows is off, or that is inactive, can't take new AVs:
               tagged, with the reason under its route; the editor lists those domains but won't let a step take one. */
            unavailableDomains={unavailableDomains}
            onSave={({ name, owner, route, skip, copies }, { mode, flow }) => {
              /* DS 4.0.0: a flow is assigned to `owner`, and its route can start elsewhere; `skip` is each step's left-out stages. */
              const saved = { name, owner, steps: route, skip };
              if (mode === "edit" && flow) {
                setFlows(flows.map((f) => (f.id === flow.id ? { ...f, ...saved } : f)));
                /* A flow in use can only be renamed (the dialog locks its steps): its AVs take the new name. */
                if (name !== flow.name)
                  for (const av of avs) {
                    if (av.journey?.flowId === flow.id) update(av.id, { journey: { ...av.journey, flowName: name } });
                    else if (av.flowChoice?.flowId === flow.id) update(av.id, { flowChoice: { ...av.flowChoice, name } });
                  }
                toast(changesSaved({ description: `Changes to ${quoted(name)} were saved.` }));
                return;
              }
              /* DS 5.0.0 (draft A, decided 8 Dec 2026): a super admin can assign a new flow to several domains, and each gets
                 its own copy, starting in that domain. `copies` holds them all: one, or one per domain. */
              const added = copies.map((c) => ({ id: newId(c.owner, c.name), name: c.name, owner: c.owner, steps: c.route, skip: c.skip }));
              setFlows([...flows, ...added]);
              toast({
                tone: "success",
                title: added.length > 1 ? "Flows added" : "Flow added",
                description:
                  added.length > 1
                    ? `${quoted(name)} was added to ${added.length} domains.`
                    : superAdmin
                      ? `${quoted(name)} was added to ${owner}.`
                      : `${quoted(name)} was added.`,
              });
            }}
            onDelete={(flow) => {
              /* Only a flow no AV uses gets here (the page refuses the others). A Draft that chose it keeps "Send it
                 through a flow" with none chosen, and picks again on Submit. */
              setFlows(flows.filter((f) => f.id !== flow.id));
              for (const av of avs)
                if (av.status === "Draft" && av.flowChoice?.flowId === flow.id) update(av.id, { flowChoice: { ...av.flowChoice, flowId: "" } });
              /* The confirmation said it can't be undone, so there is no Undo. */
              toast({ tone: "success", title: "Flow deleted", description: `${quoted(flow.name)} was deleted.` });
            }}
          />
        </div>
      }
    >
      {null}
    </Screen>
  );
}
