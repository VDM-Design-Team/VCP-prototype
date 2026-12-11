"use client";

import { AVListScreen } from "@/components/av-list";
import { useSettings } from "@/components/settings-store";
import { useShellState } from "@/components/shell-state";
import { ARCHIVED, DOMAINS } from "@/data/added-values";
import { managedProjects } from "@/data/settings";

/* Manage (Admin): every open Added Value in the domain, Pending ones
   included — where an admin accepts or rejects them. Figma 940:167946, with its filters, members and pages (Admin · 03). The
   domain is the one picked in the rail's switcher (Admin · 01, decided 10 Nov 2026).
   A Project Manager's (Admin · 08, Figma 10 and 11, final 9 Dec 2026): only the AVs of the projects they manage, in the domain
   they are in, under a subtitle naming them; the bulk bar keeps what the Permissions page allows. One with no projects left
   keeps the page, empty. */
export default function ManageScreen() {
  const { domain, role } = useShellState();
  const { domains, stateOf, projects, myProjects, rights } = useSettings();
  const value = DOMAINS.find((d) => d.name === domain)?.value;
  const pm = role === "project-manager";
  const mine = managedProjects(myProjects, projects).map((p) => p.label);
  /* Cycle only where the domain uses cycles (pin 14): its Cycles module, as Domain settings saved it (off in Product). */
  const item = domains.find((d) => d.label === domain);
  const usesCycles = !!item && stateOf(item).settings.modules.cycles !== false;
  return (
    <AVListScreen
      page="manage"
      active="manage"
      include={(av) => av.domain === value && av.status !== "Draft" && !ARCHIVED.includes(av.status) && (!pm || mine.includes(av.project))}
      noun="added values"
      /* A User here was given the page on Page access: she looks only (Figma 13f-1, decided 9 Dec 2026). */
      lookOnly={role === "user"}
      projectManager={pm ? { projects: mine, rights } : undefined}
      cycle={usesCycles}
    />
  );
}
