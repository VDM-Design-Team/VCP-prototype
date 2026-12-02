"use client";

import { usePathname, useRouter } from "next/navigation";
import { Button } from "@vdm-design-team/vcp-design-system";
import { switchesRole, useCase } from "./case";
import { ViewAs } from "./view-as";

/**
 * The prototype's own floating bar, not part of VCP: View as, and the way to the Scenarios list. It sits
 * bottom centre, out of the way of the design system's toasts (bottom right). With a case open it sits just
 * right of the case's card, which would otherwise cover it, and View as is usable only when the case
 * switches roles; otherwise it shows the case's role, disabled.
 */
export function RoleSwitch() {
  const router = useRouter();
  const pathname = usePathname();
  const { active, view } = useCase();
  /* The catalogue is its own page, and a usability participant gets the task only. */
  if (pathname.startsWith("/scenarios") || view === "participant") return null;

  return (
    <div
      className={`fixed bottom-4 z-50 flex flex-wrap items-center gap-3 rounded-md border border-stroke-default bg-surface-elevated py-2 pl-4 pr-2 shadow-card ${
        /* The card is w-96 from left-4: start just past it, and wrap rather than run off a narrow window. */
        active ? "left-104 right-4 max-w-fit" : "left-1/2 -translate-x-1/2"
      }`}
    >
      <ViewAs locked={!!active && !switchesRole(active.case)} />
      <Button size="sm" variant="tertiary" onClick={() => router.push("/scenarios")}>
        Scenarios
      </Button>
    </div>
  );
}
