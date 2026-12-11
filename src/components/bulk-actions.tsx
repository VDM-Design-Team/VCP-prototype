"use client";

import * as React from "react";
import {
  type AVType,
  type AVUrgency,
  type BulkAction,
  type BulkActionBarProps,
  BulkActionConfirmModal,
  BulkActionFailedModal,
  BulkActionHandoffModal,
  type BulkActionFailure,
  type BulkDomain,
  type BulkRejectionReason,
  bulkUpdated,
  type HandoffFlowLibraryFlow,
  ConfirmDeleteAVModal,
  formatDate,
  HandoffAVModal,
  HANDOFF_REJECTION_REASONS,
  type MenuItem,
  PENDING_REJECTION_REASONS,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { useAddedValues } from "./av-store";
import { useFlowMoves } from "./flow-moves";
import { useSettings, type UnavailableDomains } from "./settings-store";
import { quoted } from "./toast-copy";
import { TODAY } from "@/data/gantt";
import { CHAINS, CYCLE_OPTIONS, daysOverdue, stageLabel, type AddedValue } from "@/data/added-values";
import { domainName, flowsOf, followsFlow } from "@/data/flows";

/**
 * AV · 09 Bulk actions: what the bar over a list's selected rows offers (DS #279's
 * `BulkActionBar`, drawn by `AVListPage`), the confirmation each choice opens
 * (`BulkActionConfirmModal`, `ConfirmDeleteAVModal`), and, when some of the
 * selection can't take the change, `BulkActionFailedModal` naming them and why.
 * Every choice only asks; Confirm makes the change. Handoff opens DS
 * `BulkActionHandoffModal` (one page per Added Value; `HandoffAVModal` when only one can go).
 *
 * Flows (decided 7 Dec 2026, the Flows check, card 3; Figma VCP Pages - Flows, 08): each AV does what its own action
 * does. Accept puts it onto the flow its initiator chose; Reject of a step a flow brought stops the flow; Review →
 * Accept of the last step completes it; any other move reopens a stopped flow, and only the stages the flows kept are
 * offered. The AV that follows a flow from outside its route has no status moves, and a proposed flow that can't take
 * new AVs isn't accepted onto: both are named in the failure summary.
 */

const URGENCIES: AVUrgency[] = ["Low", "Normal", "High", "Urgent"];
const TYPES: AVType[] = ["Type 1", "Type 2", "Type 3"];
const cycleLabel = (c: (typeof CYCLE_OPTIONS)[number]) => `${c.code} (${formatDate(c.start)} - ${formatDate(c.end)})`;
const STEPS = [...CHAINS.development, ...CHAINS.design];
const stepLabel = (id: string) => STEPS.find((s) => s.id === id)?.label ?? id;

/**
 * Figma's "Move to Status" list (Bulk_Actions_Dropdowns, 1707:169333), with
 * only the domain steps every selected AV's domain has (decided 9 Nov 2026).
 * Save as Draft and Submit are left out (decided). Handoff, like every other move here, can skip steps: an AV
 * doesn't have to be on its domain's last step (Eve, 3 Dec 2026).
 */
const statusItems = (domains: ReadonlySet<AddedValue["domain"]>, leftOut: ReadonlySet<string>): MenuItem[] => {
  /* A step of a flow goes through only the stages the flow kept for it (AV · 12): one any selected AV's flow left out isn't offered. */
  const common = (domains.size === 1 ? CHAINS[[...domains][0]] : []).filter((s) => !leftOut.has(s.label));
  return [
    /* The keys DS PROJECT_MANAGER_BULK_RIGHTS reads (`pending-review`, `review`, `backlog`): keep them, or a Project
       Manager's bar can't find the choice (av-list-page.md). */
    { key: "pending-review", label: "Pending Review", items: [{ key: "pending-review/accept", label: "Accept" }, { key: "pending-review/reject", label: "Reject" }] },
    { key: "in-progress", label: "In Progress" },
    ...common.map((s) => ({ key: s.id, label: s.label })),
    { key: "handoff", label: "Handoff" },
    { key: "review", label: "Review", items: [{ key: "review/accept", label: "Accept" }, { key: "review/reject", label: "Reject" }] },
    { key: "backlog", label: "Backlog" },
  ] as MenuItem[];
};

const asReasons = (list: typeof PENDING_REJECTION_REASONS): BulkRejectionReason[] =>
  list.map((r) => ({ value: r.value, label: r.label, explanation: "description" in r ? r.description : undefined, other: "freeText" in r ? !!r.freeText : false }));

type Op =
  | { kind: "status"; key: string }
  | { kind: "urgency"; value: AVUrgency }
  | { kind: "type"; value: AVType }
  | { kind: "cycle"; value: string }
  | { kind: "delete" };

/**
 * Why `av` can't take `op`, or nothing when it can. Figma's bar (1707:166018)
 * offers the same changes to everyone and draws no rules, so there are no role
 * rules here (decided 9 Nov 2026). Kept where Figma is silent, because the
 * choice itself says so: Pending Review's Accept/Reject is for Pending AVs,
 * Review's for AVs in Review, and Product has no Cycle (DetailCard leaves it out).
 */
function refusal(av: AddedValue, op: Op, flows: Flows): string | undefined {
  if (op.kind === "cycle") return av.domain === "design" ? "Product Added Values have no Cycle." : undefined;
  if (op.kind !== "status") return undefined;
  /* Figma 09 (decided 7 Dec 2026): while its flow is under way, the flow's steps move it, not its own status. */
  if (followsFlow(av)) return `It follows ${quoted(av.journey!.flowName)} from outside its route: the flow's steps move it.`;
  if (op.key.startsWith("pending-review/")) {
    if (av.status !== "Pending") return `It's ${stageLabel(av)}, not Pending.`;
    /* Without Choose or change an AV's Handoff Flow, nothing is left out for its flow: it is accepted as on its own (see `flows.canChange`). */
    if (op.key === "pending-review/accept") return flows.canChange ? flowRefusal(av, flows) : undefined;
    return undefined;
  }
  if (op.key.startsWith("review/")) return av.status === "Review" ? undefined : `It's ${stageLabel(av)}, not in Review.`;
  return undefined;
}

/**
 * The flows and the domains that are off or inactive, as Settings and a case have them, and whether the viewer may change an AV's
 * flow: a Project Manager without Choose or change an AV's Handoff Flow can't (Admin · 08).
 */
type Flows = { all: readonly HandoffFlowLibraryFlow[]; unavailable: UnavailableDomains; canChange: boolean };

/** The flow its initiator proposed for a Pending AV, while it is still the AV's domain's. */
const proposedFlow = (av: AddedValue, flows: Flows) =>
  !av.journey && av.flowChoice ? flowsOf(flows.all, domainName(av.domain)).find((f) => f.id === av.flowChoice!.flowId) : undefined;

/** The flow a bulk Accept puts it onto: its proposed one while that can take new AVs; otherwise none, and it stays in its domain. */
const ontoFlow = (av: AddedValue, flows: Flows) => (flowRefusal(av, flows) ? undefined : proposedFlow(av, flows));

/**
 * Why a bulk Accept leaves a Pending AV out: its proposed flow is gone, or can't take new AVs (Admin · 07). Accepted
 * alone, the dialog says so and asks for another; a bulk Accept can't ask (Figma 08 draws no such case). Not for a viewer who
 * can't change a flow: accepted alone, theirs is asked nothing and kept in its domain, and so it is in bulk (decided 10 Dec
 * 2026 in the review of VCP-prototype#110, option B, Figma Note · 11).
 */
function flowRefusal(av: AddedValue, flows: Flows): string | undefined {
  if (av.journey || !av.flowChoice) return undefined;
  const flow = proposedFlow(av, flows);
  if (!flow) return `The flow its initiator chose, ${quoted(av.flowChoice.name)}, is no longer offered. Accept it on its own to choose another.`;
  const blocked = flow.steps.find((d) => flows.unavailable[d]);
  if (!blocked) return undefined;
  const why = flows.unavailable[blocked] === "inactive" ? `${blocked} is inactive` : `Handoff Flows is off in ${blocked}`;
  return `Its proposed flow, ${quoted(flow.name)}, can't take new AVs: ${why}. Accept it on its own to choose another.`;
}

/** What the confirmation shows, and what it's called in the toast and the failure summary. */
const describe = (op: Op): { property: string; value: string } => {
  if (op.kind === "urgency") return { property: "Urgency", value: op.value };
  if (op.kind === "type") return { property: "Type", value: op.value };
  if (op.kind === "cycle") return { property: "Cycle", value: CYCLE_OPTIONS.find((c) => c.value === op.value)?.code ?? op.value };
  /* The failure summary has one sentence, "failed to update {property} to {value}". */
  if (op.kind === "delete") return { property: "Status", value: "Deleted" };
  const map: Record<string, string> = { handoff: "Review", "pending-review/accept": "Accepted", "pending-review/reject": "Rejected", "review/accept": "Completed", "review/reject": "sent back", backlog: "Backlog", "in-progress": "In Progress" };
  return { property: "Status", value: map[op.key] ?? stepLabel(op.key) };
};

/**
 * The bar's props for DS `AVListPage`'s `bulk` (the pattern draws the bar, stuck to the bottom of the table and
 * centred over it), and the dialogs each choice opens, for the page to render beside the pattern.
 */
export function useBulkActions({
  selected,
  onClear,
  returnFocusRef,
  statusMoves = true,
  cycle = true,
  canChangeFlow = true,
}: {
  selected: readonly AddedValue[];
  onClear: () => void;
  /** Where focus goes when the selection empties and the bar goes with it: the list's select-all checkbox. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** Whether the bar offers Status. Drafts' doesn't: a draft leaves Draft only by Submit, on its own page. */
  statusMoves?: boolean;
  /**
   * Whether the bar offers Cycle. Manage's doesn't where its domain doesn't use cycles (Admin · 08, pin 14; DS
   * av-list-page.md: "only where the domain uses cycles"). Lists across domains keep it, and Product's AVs fail (AV · 09).
   */
  cycle?: boolean;
  /**
   * Whether the viewer may change an AV's flow by accepting it on its own. A Project Manager without *Choose or change an AV's
   * Handoff Flow* can't (DS `PROJECT_MANAGER_AV_RIGHTS.page.flow`), so bulk Accept's line says only where the AVs go (DS 6.10.0,
   * `proposedFlows.canChange`, decided 10 Dec 2026, Figma Note · 11), and an AV whose proposed flow can't take it is accepted and
   * kept in its domain, as when they accept it on its own (decided in the review of VCP-prototype#110, option B).
   */
  canChangeFlow?: boolean;
}): { bar: BulkActionBarProps; dialogs: React.ReactNode } {
  const { update, remove } = useAddedValues();
  const { moveTo, acceptOnto, stopAt, completeAt } = useFlowMoves();
  const { flows: allFlows, unavailableDomains } = useSettings();
  const flows: Flows = { all: allFlows, unavailable: unavailableDomains, canChange: canChangeFlow };
  const { toast } = useToast();
  const [op, setOp] = React.useState<Op | null>(null);
  const [failed, setFailed] = React.useState<{ failures: BulkActionFailure[]; total: number; property: string; value: string } | null>(null);

  /* The failure summary opens after the selection has emptied, so the button its dialog hands focus back to is gone.
     When it closes and focus has fallen to the page, it goes where the bar's would. */
  const hadFailed = React.useRef(false);
  React.useEffect(() => {
    const had = hadFailed.current;
    hadFailed.current = !!failed;
    if (!had || failed || !returnFocusRef) return undefined;
    const timer = window.setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body) returnFocusRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [failed, returnFocusRef]);

  const items = selected.map((av) => ({ ref: av.ref, title: av.title, href: `/added-values/${av.id}` }));
  const domains = new Set(selected.map((av) => av.domain));
  const domain: BulkDomain = domains.size === 1 ? ([...domains][0] as BulkDomain) : "other";
  /* The stages the selected AVs' flows left out of their steps (AV · 12). */
  const leftOut = new Set(
    selected.flatMap((av) =>
      av.journey?.viewed !== undefined ? ((allFlows.find((f) => f.id === av.journey!.flowId)?.skip?.[av.journey.viewed] ?? []) as readonly string[]) : [],
    ),
  );
  /** The AV's own chain, without the stages its flow left out of its step. */
  const keptChain = (av: AddedValue) => {
    const skip = av.journey?.viewed !== undefined ? ((allFlows.find((f) => f.id === av.journey!.flowId)?.skip?.[av.journey.viewed] ?? []) as readonly string[]) : [];
    return CHAINS[av.domain].filter((s) => !skip.includes(s.label));
  };

  /**
   * Apply `change` to every AV that can take it; summarise the rest. `change` may give a line about the AV's flow; the
   * toast adds what they say together (`flowNote`).
   */
  const run = <T,>(change: (av: AddedValue) => T | undefined, flowNote?: (results: T[]) => string | undefined) => {
    if (!op) return;
    const ok: AddedValue[] = [];
    const failures: BulkActionFailure[] = [];
    for (const av of selected) {
      const why = refusal(av, op, flows);
      if (why) failures.push({ ref: av.ref, title: av.title, href: `/added-values/${av.id}`, reason: why });
      else ok.push(av);
    }
    const results = ok.map(change).filter((r): r is T => r !== undefined);
    const { property, value } = describe(op);
    setOp(null);
    onClear();
    if (ok.length) {
      /* DS recipe for a change to several; a deletion gives the count in its message. */
      const updated = bulkUpdated({ property, value, count: ok.length });
      const note = flowNote?.(results);
      toast(
        op.kind === "delete"
          ? { tone: "success", title: ok.length === 1 ? "Added Value deleted" : "Added Values deleted", description: `${ok.length} Added ${ok.length === 1 ? "Value was" : "Values were"} deleted.` }
          : note
            ? { ...updated, description: `${updated.description} ${note}` }
            : updated,
      );
    }
    if (failures.length) setFailed({ failures, total: selected.length, property, value });
  };

  const actions: BulkAction[] = [
    ...(statusMoves
      ? [{ key: "status", label: "Status", heading: "Move to Status", items: statusItems(domains, leftOut), onSelect: (key?: string) => key && !["pending-review", "review"].includes(key) && setOp({ kind: "status", key }) } satisfies BulkAction]
      : []),
    { key: "urgency", label: "Urgency", heading: "Urgency", items: URGENCIES.map((u) => ({ key: u, label: u })), onSelect: (key) => key && setOp({ kind: "urgency", value: key as AVUrgency }) },
    { key: "type", label: "Type", heading: "Type", items: TYPES.map((t) => ({ key: t, label: t })), onSelect: (key) => key && setOp({ kind: "type", value: key as AVType }) },
    ...(cycle
      ? [{ key: "cycle", label: "Cycle", searchable: true, items: CYCLE_OPTIONS.map((c) => ({ key: c.value, label: cycleLabel(c) })), onSelect: (key?: string) => key && setOp({ kind: "cycle", value: key }) } satisfies BulkAction]
      : []),
  ];

  const close = () => setOp(null);
  const base = { open: true, onClose: close, items };
  const confirm = (() => {
    if (!op || op.kind === "delete") return null;
    if (op.kind === "urgency") return <BulkActionConfirmModal {...base} action="urgency" value={op.value} onConfirm={() => run((av) => update(av.id, { urgency: op.value }))} />;
    if (op.kind === "type") return <BulkActionConfirmModal {...base} action="type" value={op.value} onConfirm={() => run((av) => update(av.id, { type: op.value }))} />;
    if (op.kind === "cycle") {
      const c = CYCLE_OPTIONS.find((x) => x.value === op.value)!;
      return <BulkActionConfirmModal {...base} action="cycle" value={{ code: c.code, start: c.start, end: c.end }} onConfirm={() => run((av) => update(av.id, { cycle: c.value }))} />;
    }
    const key = op.key;
    if (key === "handoff") {
      /* Figma draws no rule on which can go (its failure reasons are placeholders), so every selected AV gets a page. */
      const going = selected;
      const handoffOf = (av: AddedValue, draft: { date: string; links: string[]; attachments: File[]; removedAttachments: string[]; overdueReason?: string }) => {
        const kept = av.files.filter((f) => !draft.removedAttachments.includes(f.id));
        return {
          date: draft.date.split("-").reverse().join("-"),
          links: draft.links.filter(Boolean),
          attachments: [...kept.map((f) => f.name), ...draft.attachments.map((f) => f.name)],
          overdueReason: draft.overdueReason,
        };
      };
      /* Figma draws two: Development's, with Publish, and the other domains'. A mix isn't drawn (a question in #72). */
      const handoffDomain = going.every((av) => av.domain === "development") ? "development" : "design-governance";
      if (going.length === 1) {
        const av = going[0];
        return (
          <HandoffAVModal
            open
            onClose={close}
            domain={handoffDomain}
            overdueDays={daysOverdue(av) || undefined}
            attachments={av.files.map((f) => ({ id: f.id, name: f.name, kind: f.kind }))}
            defaultDate={TODAY}
            onHandoff={(draft) => run((x) => moveTo(x.id, "Review", { handoff: handoffOf(x, draft) }))}
          />
        );
      }
      return (
        <BulkActionHandoffModal
          open
          onClose={close}
          domain={handoffDomain}
          items={going.map((av) => ({
            ref: av.ref,
            title: av.title,
            href: `/added-values/${av.id}`,
            overdueDays: daysOverdue(av) || undefined,
            attachments: av.files.map((f) => ({ id: f.id, name: f.name, kind: f.kind })),
            defaultDate: TODAY,
          }))}
          onHandoff={(drafts) =>
            run((x) => moveTo(x.id, "Review", { handoff: handoffOf(x, drafts[x.ref]) }))
          }
        />
      );
    }
    if (key === "pending-review/accept") {
      /* Figma 08: each goes onto the flow its initiator chose, and one line says how many. A step a flow brought here is
         accepted onto nothing new: its journey stays. */
      const onFlow = selected.filter((av) => !refusal(av, op, flows) && ontoFlow(av, flows)).length;
      return (
        <BulkActionConfirmModal
          {...base}
          action="accept-pending"
          domain={domain}
          proposedFlows={{ count: onFlow, domain: domains.size === 1 ? domainName([...domains][0]) : "its domain", canChange: canChangeFlow }}
          onConfirm={() =>
            run(
              (av) => {
                if (av.journey) {
                  moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined });
                  return undefined;
                }
                const flow = ontoFlow(av, flows);
                acceptOnto(av, flow);
                return flow ? true : undefined;
              },
              (onto) =>
                onto.length === 0
                  ? undefined
                  : onto.length === 1
                    ? "1 went onto the flow its initiator chose."
                    : `${onto.length} went onto the flow their initiator chose.`,
            )
          }
        />
      );
    }
    if (key === "pending-review/reject")
      return (
        <BulkActionConfirmModal
          {...base}
          action="reject-pending"
          reasons={asReasons(PENDING_REJECTION_REASONS)}
          onConfirm={(choice) =>
            run(
              (av) => {
                moveTo(av.id, "Rejected", { rejection: { reason: choice.overrides[av.ref] ?? choice.value, detail: choice.overrideDetails?.[av.ref] ?? choice.detail }, remarks: undefined });
                /* A step a flow brought here: the flow stops at it, on every AV on it, until it is reopened (AV · 11). */
                const stopped = stopAt(av);
                return stopped && { flow: stopped.flowName, at: domainName(av.domain) };
              },
              (stops) =>
                stops.length === 0
                  ? undefined
                  : stops.length === 1
                    ? `${quoted(stops[0].flow)} stops at ${stops[0].at}.`
                    : `${stops.length} flows stop where their step was rejected.`,
            )
          }
        />
      );
    if (key === "review/accept")
      return (
        <BulkActionConfirmModal
          {...base}
          action="accept"
          domain={domain}
          onConfirm={() =>
            run(
              (av) => {
                moveTo(av.id, "Completed");
                /* The last step of a flow: the flow is completed, and the AV that started it from outside with it (AV · 11). */
                const done = completeAt(av);
                return done && { flow: done.journey.flowName, initiator: done.initiator?.ref };
              },
              (done) =>
                done.length === 0
                  ? undefined
                  : done.length === 1
                    ? `It was the last step of ${quoted(done[0].flow)}, so the flow is completed${done[0].initiator ? `, and ${quoted(done[0].initiator)} with it` : ""}.`
                    : `${done.length} flows are completed: these were their last steps.`,
            )
          }
        />
      );
    if (key === "review/reject")
      return (
        <BulkActionConfirmModal
          {...base}
          action="reject"
          reasons={asReasons(HANDOFF_REJECTION_REASONS as typeof PENDING_REJECTION_REASONS)}
          onConfirm={() => run((av) => moveTo(av.id, keptChain(av)[keptChain(av).length - 1].id))}
        />
      );
    /* Feedback is required (decided 13 Nov 2026): the dialog refuses Confirm until every AV has some, the bulk one or its own. */
    if (key === "backlog")
      return (
        <BulkActionConfirmModal
          {...base}
          action="backlog"
          onConfirm={(choice) => run((av) => moveTo(av.id, "Backlog", { remarks: (choice.overrides[av.ref]?.trim() || choice.value).trim() }))}
        />
      );
    return <BulkActionConfirmModal {...base} action="status" value={describe(op).value} onConfirm={() => run((av) => moveTo(av.id, key === "in-progress" ? "In Progress" : key))} />;
  })();

  return {
    bar: {
      count: selected.length,
      onClear,
      actions,
      onDelete: () => setOp({ kind: "delete" }),
      returnFocusRef,
      /* The pattern sticks the bar 24 above the window's bottom; lifted 56 more, clear of the prototype's own View as. */
      className: "mb-14",
    },
    dialogs: (
      <>
        {confirm}
        <ConfirmDeleteAVModal
          open={op?.kind === "delete"}
          onClose={close}
          avTitles={selected.map((av) => `${av.ref} ${av.title}`)}
          onConfirm={() => run((av) => remove(av.id))}
        />
        {failed && (
          <BulkActionFailedModal
            open
            onClose={() => setFailed(null)}
            total={failed.total}
            property={failed.property}
            value={failed.value}
            failures={failed.failures}
          />
        )}
      </>
    ),
  };
}
