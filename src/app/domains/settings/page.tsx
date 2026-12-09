"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ConfirmModal, DomainSettingsPage, EmptyState, Icon, PageTitle, changesSaved, confirmations, useToast } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";
import { useAddedValues } from "@/components/av-store";
import { useShellState } from "@/components/shell-state";
import { domainSlug, modulesFor, otherDomainsOf, pageAccessGroupsFor, waitingAt } from "@/data/domain-settings";

/* Admin · 06 (V2 Domains AV VCP-14294; Figma VCP Pages - Flows → Domain Page, section 2188:2118, final 3 Dec 2026; DS 4.2.0):
   the Super Admin's page for one domain, from ⋯ → Settings on the Domains list. Modules, Page access and Settings save
   together; Deactivate and Activate apply at once. Handoff Flows off and an inactive domain reach other pages through the
   store: other domains' Handoff Flows pages and the AV page's flow picker (Admin · 07), and an inactive domain leaves the
   Admins' and Users' domain switcher. Page access and the other modules are kept, but the prototype's rails don't follow
   them yet. */
/* `/domains/settings?domain=product`: a query, not a path of its own, so the static export has the page for every domain, one
   added in the prototype too. The query is read in the browser, under Suspense. */
export default function DomainSettingsRoute() {
  return (
    <React.Suspense>
      <DomainSettingsScreen />
    </React.Suspense>
  );
}

function DomainSettingsScreen() {
  const param = useSearchParams().get("domain");
  const router = useRouter();
  const { domains, flows, stateOf, setDomainState } = useSettings();
  const { avs } = useAddedValues();
  const { toast } = useToast();
  const item = domains.find((d) => domainSlug(d.label) === param);

  /* The sidebar and the top bar's links go through the leave guard: with unsaved changes they ask first. The page asks
     its own question for its Cancel and its ←. */
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<(() => void) | null>(null);
  const { setLeaveGuard } = useShellState();
  React.useEffect(() => {
    setLeaveGuard((go) => (dirty ? (setLeaving(() => go), true) : false));
    return () => setLeaveGuard(null);
  }, [dirty, setLeaveGuard]);

  if (!item)
    return (
      <Screen active="domains" header={<PageTitle title="Domain not found" />}>
        <div className="flex flex-1 items-center justify-center py-16">
          <EmptyState
            headingLevel={2}
            icon={<Icon name="globe" size="lg" />}
            title="This domain isn't here"
            description="It may have been renamed or deleted. Reload the prototype to start from the sample data again."
          />
        </div>
      </Screen>
    );

  const name = item.label;
  const { status, address, settings } = stateOf(item);
  const owner = (f: (typeof flows)[number]) => f.owner ?? f.steps[0];
  const ownFlows = flows.filter((f) => owner(f) === name).length;
  const passingFlows = flows.filter((f) => owner(f) !== name && f.steps.includes(name)).length;

  return (
    <Screen
      active="domains"
      /* Like the Domains list, the page is the whole page, title first, with its own 32 at the sides. */
      header={
        <DomainSettingsPage
          /* A new page for each domain: its tab and its unsaved edits don't carry over. */
          key={item.id}
          data-case-step="domain-settings"
          domain={{ name, address, status }}
          modules={modulesFor(name)}
          pageAccessGroups={pageAccessGroupsFor(name)}
          otherDomains={otherDomainsOf(name, domains.map((d) => ({ ...d, status: stateOf(d).status })))}
          settings={settings}
          ownFlows={ownFlows}
          passingFlows={passingFlows}
          waitingAVs={waitingAt(name, avs)}
          onSave={(next) => {
            setDomainState(item, { settings: next });
            toast(changesSaved());
          }}
          onDeactivate={() => setDomainState(item, { status: "inactive" })}
          onActivate={() => setDomainState(item, { status: "active" })}
          onLeave={() => {
            setDirty(false);
            router.push("/domains");
          }}
          onDirtyChange={(d) => setDirty(d)}
        />
      }
    >
      <ConfirmModal
        open={!!leaving}
        onClose={() => setLeaving(null)}
        onConfirm={() => {
          const go = leaving;
          setLeaving(null);
          setDirty(false);
          go?.();
        }}
        {...confirmations.leavePage()}
      />
    </Screen>
  );
}
