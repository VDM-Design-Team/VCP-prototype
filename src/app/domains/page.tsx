"use client";

import * as React from "react";
import { DomainsPage, useToast, type DomainAddressState } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";
import { useAddedValues } from "@/components/av-store";
import { useGuardedPush } from "@/components/shell-state";
import { quoted } from "@/components/toast-copy";
import { addressOf, settingsPathOf } from "@/data/domain-settings";

/* Admin · 04: the super admin's Domains (Figma 808:104308): the domains and the projects, each with Add New, a
   rename and a delete. Add New Tag 984:376450 (a project), Add New Domain 984:376997, Delete Domain 984:377443.
   Admin · 06 (V2 Domains AV VCP-14294, Figma section 2188:2118, DS 4.2.0): each domain's status and address, a search in
   the card that is kept while a domain's page is open, ⋯ → Settings to that page, and the address a new name makes.
   AV VCP-14316 (Figma 2357:26455, DS 6.0.0): Projects (today's Global Tags, moved over) and a third list, Categories, the
   first group of every AV's Tags. Both are the same in every domain; a domain's Admin has neither. */
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The Invalid rule is a placeholder until engineering confirms how domains are provisioned (FigJam Admin · 06's sticky). */
const INVALID_REASON = "it needs at least one letter or number.";

export default function DomainsScreen() {
  const { domains, setDomains, projects, setProjects, categories, setCategories, stateOf, setDomainState, domainQuery, setDomainQuery } = useSettings();
  const { avs } = useAddedValues();
  const { toast } = useToast();
  const push = useGuardedPush();
  const setListOf = (id: string) => (id === "domains" ? setDomains : id === "categories" ? setCategories : setProjects);
  const itemsOf = (id: string) => (id === "domains" ? domains : id === "categories" ? categories : projects);
  /** The word the toasts use for one row of a list. */
  const nounOf = (id: string) => (id === "projects" ? "Project" : id === "categories" ? "Category" : "Domain");

  /* "Add a new Domain": the address is checked a moment after the typing stops, so Checking shows first. */
  const [name, setName] = React.useState("");
  const [checked, setChecked] = React.useState("");
  React.useEffect(() => {
    const id = window.setTimeout(() => setChecked(name), 400);
    return () => window.clearTimeout(id);
  }, [name]);
  /** The domain that already has a name's address, if one does. */
  const ownerOf = (n: string) => domains.find((d) => stateOf(d).address === addressOf(n));
  const owner = ownerOf(name);
  const state: DomainAddressState = !name.trim() ? "empty" : checked !== name ? "checking" : !slug(name) ? "invalid" : owner ? "taken" : "available";

  return (
    <Screen
      active="domains"
      /* DS 2.0's DomainsPage is the whole page, title first, with its own 32 at the sides: it goes where the shell
         takes the title band, not in the body (inset 32 already), as the Domain Budget page does. Its Tag Management
         owns the Add New, rename and delete dialogs, and puts focus on the card's Add New after a delete. */
      header={
        /* The dialog only reports the name as it is typed: a new "Add New" starts the preview empty again. */
        <div
          className="contents"
          onClickCapture={(e) => {
            if ((e.target as Element).closest("button")?.textContent?.trim() === "Add New") setName("");
          }}
        >
          <DomainsPage
            data-case-step="domains"
            management={{
              lists: [
                {
                  id: "domains",
                  title: "Domains",
                  items: domains.map((d) => ({ ...d, status: stateOf(d).status, address: stateOf(d).address })),
                  kind: "domain",
                  query: domainQuery,
                  onQueryChange: setDomainQuery,
                },
                { id: "projects", title: "Projects", items: projects, noun: "Project" },
                { id: "categories", title: "Categories", items: categories, noun: "Category" },
              ],
              onSettings: (_list, item) => push(settingsPathOf(item.label)),
              onAdd: (list, added) => {
                if (list.id === "domains") {
                  /* Submit checks again: a taken or invalid address keeps the dialog open, and the preview says why. */
                  setName(added);
                  setChecked(added);
                  if (!slug(added) || ownerOf(added)) return Promise.reject(new Error("address"));
                  const item = { id: `${slug(added)}-${Date.now()}`, label: added };
                  setDomains([...domains, item]);
                  setDomainState(item, { status: "active", address: addressOf(added) });
                  setName("");
                } else setListOf(list.id)([...list.items, { id: `${slug(added)}-${Date.now()}`, label: added }]);
                toast({ tone: "success", title: `${nounOf(list.id)} added`, description: `${quoted(added)} was added.` });
              },
              onRename: (list, item, renamed) => {
                /* A domain keeps its address when it is renamed: kept with its state, made from the old name. */
                if (list.id === "domains") {
                  const d = domains.find((x) => x.id === item.id)!;
                  setDomainState(d, { address: stateOf(d).address });
                  setDomains(domains.map((x) => (x.id === item.id ? { ...x, label: renamed } : x)));
                } else setListOf(list.id)(itemsOf(list.id).map((i) => (i.id === item.id ? { ...i, label: renamed } : i)));
                toast({ tone: "success", title: `${nounOf(list.id)} renamed`, description: `${quoted(item.label)} was renamed to ${quoted(renamed)}.` });
              },
              onDelete: (list, item) => {
                if (list.id !== "domains") {
                  /* Decided 10 Nov 2026: a project Added Values still belong to can't be deleted, and a category they
                     carry follows the same rule (AV VCP-14316). The dialog stays open, so the person can cancel. */
                  const noun = nounOf(list.id);
                  const n = avs.filter((av) => (list.id === "projects" ? av.project : av.category) === item.label).length;
                  if (n) {
                    toast({ tone: "critical", title: `${noun} in use`, description: `${quoted(item.label)} is used by ${n} Added ${n === 1 ? "Value" : "Values"}. Please move them to another ${noun.toLowerCase()} before deleting it.` });
                    return Promise.reject(new Error("in use"));
                  }
                }
                setListOf(list.id)(itemsOf(list.id).filter((i) => i.id !== item.id));
                /* The confirm says it can't be undone, so there is no Undo. */
                toast({ tone: "success", title: `${nounOf(list.id)} deleted`, description: `${quoted(item.label)} was deleted.` });
              },
              domainAddress: {
                state,
                address: addressOf(name),
                takenBy: owner?.label,
                invalidReason: INVALID_REASON,
                onNameChange: setName,
              },
            }}
          />
        </div>
      }
    >
      {null}
    </Screen>
  );
}
