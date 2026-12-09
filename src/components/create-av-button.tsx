"use client";

import { Button } from "@vdm-design-team/vcp-design-system";
import { useGuardedPush } from "./shell-state";

/**
 * "Create Added Value": the top bar's button (any page) and the empty Drafts page's. Opens the creation page.
 * `disabled`: a Super Admin in an inactive domain only looks (Admin · 06, Figma 12c).
 */
export function CreateAVButton({ disabled }: { disabled?: boolean }) {
  const push = useGuardedPush();
  return (
    <Button disabled={disabled} onClick={() => push("/added-values/new")}>
      Create Added Value
    </Button>
  );
}
