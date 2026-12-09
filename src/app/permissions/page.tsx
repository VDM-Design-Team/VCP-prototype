"use client";

import * as React from "react";
import { ConfirmModal, PermissionsPage, changesSaved, confirmations, useToast } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";
import { useShellState } from "@/components/shell-state";

/* Admin · 08 (VCP v2; Figma VCP Pages - Flows → Accounts Page, section 2394:2471, screens 05 and 06, final 9 Dec 2026; DS
   6.6.0): the Super Admin's Permissions page, under Accounts in their rail. What every Project Manager can do on the AVs of the
   projects they manage, one set for all of them. Nothing changes until Save Changes; a Project Manager's Manage and bulk bar
   follow the saved rights at once (the settings store). Who is a Project Manager, and for which projects, is set in Accounts. */
export default function PermissionsScreen() {
  const { rights, setRights } = useSettings();
  const { toast } = useToast();

  /* Figma 06's note: the rail and the top bar's links go through the leave guard, and with unsaved changes they ask the
     system's leave question first, as Domain settings does (Admin · 06). */
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<(() => void) | null>(null);
  const { setLeaveGuard } = useShellState();
  React.useEffect(() => {
    setLeaveGuard((go) => (dirty ? (setLeaving(() => go), true) : false));
    return () => setLeaveGuard(null);
  }, [dirty, setLeaveGuard]);

  return (
    <>
      <Screen
        active="permissions"
        /* The page carries its own title and save bar: it goes in AppShell's `page` slot, as the DS doc shows. */
        page={
          <PermissionsPage
            data-case-step="permissions"
            rights={rights}
            onSave={(next) => {
              setRights(next);
              toast(changesSaved());
            }}
            onDirtyChange={(d) => setDirty(d)}
          />
        }
      />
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
    </>
  );
}
