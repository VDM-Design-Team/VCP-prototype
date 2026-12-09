"use client";

import { AVListScreen } from "@/components/av-list";
import { useShellState } from "@/components/shell-state";
import { ARCHIVED, DOMAINS } from "@/data/added-values";

/* Manage (Admin): every open Added Value in the domain, Pending ones
   included — where an admin accepts or rejects them. Figma 940:167946, with its filters, members and pages (Admin · 03). The
   domain is the one picked in the rail's switcher (Admin · 01, decided 10 Nov 2026). */
export default function ManageScreen() {
  const { domain, role } = useShellState();
  const value = DOMAINS.find((d) => d.name === domain)?.value;
  return (
    <AVListScreen
      page="manage"
      active="manage"
      include={(av) => av.domain === value && av.status !== "Draft" && !ARCHIVED.includes(av.status)}
      noun="added values"
      /* A User here was given the page on Page access: she looks only (Figma 13f-1, decided 9 Dec 2026). */
      lookOnly={role === "user"}
    />
  );
}
