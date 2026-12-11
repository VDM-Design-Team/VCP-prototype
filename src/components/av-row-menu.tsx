"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ConfirmDeleteAVModal,
  MIN_ACTION_TOAST_DURATION,
  MoveToBacklogModal,
  useToast,
  type AVTableRow,
  type DetailCardMenuProps,
} from "@vdm-design-team/vcp-design-system";
import { useAddedValues } from "./av-store";
import { openingEditFrom } from "./edit-return";
import { SEARCH, useFocusAfterRemove } from "./focus-after-remove";
import { useShellState } from "./shell-state";
import { quoted } from "./toast-copy";

/* Moving an AV back before acceptance clears what acceptance and after brought (as on the AV page). */
const BEFORE_ACCEPTANCE = { remarks: undefined, rejection: undefined, dateAccepted: undefined, handoff: undefined } as const;

/**
 * A list row's ⋯ menu (My Values): the AV page's own DS DetailCardMenu, which DS AVListPage's My Values preset draws from
 * `rowMenu` (each row's menu props), for that row's Added Value, with the same
 * moves and dialogs (Edit, Delete after DS ConfirmDeleteAVModal, Backlog after DS MoveToBacklogModal's feedback, Draft,
 * Pending) and the same toasts. A delete stays on the list, and focus goes to the next row's ⋯ (else the previous one's,
 * else the search), never to the page. `rowMenu` goes to AVListPage; `dialogs` beside it. `area` is the list.
 */
export function useAVRowMenu(area: React.RefObject<HTMLElement | null>) {
  const router = useRouter();
  const { role } = useShellState();
  const admin = role !== "user";
  const { get, moveTo, remove } = useAddedValues();
  const { toast } = useToast();
  const [dialog, setDialog] = React.useState<{ kind: "delete" | "backlog"; id: string } | null>(null);
  const open = dialog ? get(dialog.id) : undefined;
  const close = () => setDialog(null);
  const focusAfter = useFocusAfterRemove(area);

  const rowMenu = (row: AVTableRow): Omit<DetailCardMenuProps, "trigger" | "label"> => {
    const av = get(String(row.id));
    if (!av) return { role: admin ? "admin" : "user", status: row.status?.status ?? "Draft" };
    return {
      role: admin ? "admin" : "user",
      status: av.status,
      onEdit: () => {
        openingEditFrom(av.id);
        router.push(`/added-values/${av.id}/edit`);
      },
      onDelete: () => setDialog({ kind: "delete", id: av.id }),
      onMoveToBacklog: () => setDialog({ kind: "backlog", id: av.id }),
      onMoveToDraft: () => {
        moveTo(av.id, "Draft", BEFORE_ACCEPTANCE);
        toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} moved back to Draft.` });
      },
      onMoveToPending: () => {
        moveTo(av.id, "Pending", BEFORE_ACCEPTANCE);
        toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} moved to Pending.` });
      },
    };
  };

  const dialogs = (
    <>
      <MoveToBacklogModal
        open={dialog?.kind === "backlog"}
        onClose={close}
        /* Feedback is required (decided 13 Nov 2026): the dialog only reports one that says something. */
        onMove={(feedback) => {
          if (!open) return;
          moveTo(open.id, "Backlog", { ...BEFORE_ACCEPTANCE, remarks: feedback });
          close();
          toast({
            tone: "success",
            title: "Moved to Backlog",
            description: `${quoted(open.ref)} was moved to Backlog.`,
            actionLabel: "Open the archive",
            duration: MIN_ACTION_TOAST_DURATION,
            onAction: () => router.push("/archive/backlogs"),
          });
        }}
      />
      <ConfirmDeleteAVModal
        open={dialog?.kind === "delete"}
        onClose={close}
        avTitle={open ? `${open.ref} — ${open.title}` : ""}
        onConfirm={() => {
          if (!open) return;
          close();
          /* The rows' ⋯, in the order they're shown: the one after this, else the one before, else the search. */
          const menus = [...(area.current?.querySelectorAll<HTMLElement>("tbody button") ?? [])]
            .map((b) => b.getAttribute("aria-label") || b.getAttribute("title") || "")
            .filter((name) => name.startsWith("Actions for "));
          const at = menus.indexOf(`Actions for ${open.ref}`);
          focusAfter([menus[at + 1], menus[at - 1], SEARCH].filter((n): n is string => !!n));
          remove(open.id);
          toast({ tone: "success", title: "Added Value deleted", description: `${quoted(open.ref)} was deleted.` });
        }}
      />
    </>
  );

  return { rowMenu, dialogs };
}
