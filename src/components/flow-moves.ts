"use client";

import type { HandoffFlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { useAddedValues } from "./av-store";
import type { AddedValue, Journey } from "@/data/added-values";
import { TODAY } from "@/data/gantt";
import { domainName, isLastStep, runsAVs, shareJourney, startJourney, startJourneyElsewhere, startsElsewhere, withOwnVisit } from "@/data/flows";

/**
 * What a move does to an AV's flow (AV · 11, AV · 12), in one place for the AV page and the bulk actions: each AV does
 * what its own action does (decided 7 Dec 2026, the Flows check, card 3).
 */
export function useFlowMoves() {
  const { get, moveTo: storeMoveTo, update, createMany } = useAddedValues();

  /** Moves an AV. A flow stopped at it goes on again when it is reopened (moved anywhere but Rejected). */
  const moveTo: typeof storeMoveTo = (id, to, change) => {
    storeMoveTo(id, to, change);
    const moving = get(id);
    const j = moving?.journey;
    if (moving && j?.stopped && j.at === j.viewed && to !== "Rejected") {
      shareJourney({ ...withOwnVisit(moving, j), stopped: false }, update);
    }
  };

  /**
   * DS 4.0.0, decided 2 Dec 2026: `source`, accepted onto a flow whose route starts at another domain. The System copies
   * it to the Start domain, Pending, nobody assigned and no dates, as moving on does; `source` tracks the flow from
   * outside it. No copy where the prototype doesn't run that domain, or no reference is free: the first visit then keeps
   * its record, Pending, nobody yet.
   */
  function sendToStart(source: AddedValue, flow: HandoffFlowLibraryFlow) {
    const domain = runsAVs(flow.steps[0]);
    const copy = domain
      ? createMany([
          {
            ...source,
            domain,
            status: "Pending",
            step: undefined,
            assignees: [],
            startDate: undefined,
            dueDate: undefined,
            startEstimated: undefined,
            dueEstimated: undefined,
            cycle: undefined,
            capacityPoints: undefined,
            dateAccepted: undefined,
            comments: [],
            parts: undefined,
            parent: undefined,
            duplicates: undefined,
            remarks: undefined,
            rejection: undefined,
            handoff: undefined,
            flowChoice: undefined,
            journey: undefined,
            history: [{ actor: "System", from: "Initial Creation", to: "Pending", when: "Just now" }],
            updatedAt: new Date().toISOString(),
            updatedLabel: "Just now",
          },
        ])?.[0]
      : undefined;
    const journey = startJourneyElsewhere(flow, source.id, copy?.id);
    if (copy) update(copy.id, { journey: { ...journey, viewed: 0 } });
    return { journey, copy };
  }

  /**
   * Accepts a Pending AV onto `flow`, or onto none: the flow starts here, or, when its route starts at another domain,
   * there (`copy`). Multipart is the AV page's own.
   */
  function acceptOnto(av: AddedValue, flow: HandoffFlowLibraryFlow | undefined) {
    if (flow && startsElsewhere(flow, domainName(av.domain))) {
      const { journey, copy } = sendToStart(av, flow);
      moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined, flowChoice: undefined, journey });
      return { elsewhere: true, copy };
    }
    moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined, flowChoice: undefined, journey: flow && startJourney(flow) });
    return { elsewhere: false, copy: undefined };
  }

  /**
   * A step a flow brought here, rejected by this domain's Admin (the VCP-UX board's AV lifecycle): the flow goes no
   * further, on every AV on it, until this one is reopened. Gives the journey it stopped; nothing when it wasn't at one.
   */
  function stopAt(av: AddedValue): Journey | undefined {
    const j = av.journey;
    if (!j || j.completed || j.stopped || j.at !== j.viewed) return undefined;
    shareJourney({ ...withOwnVisit(av, j), stopped: true }, update);
    return j;
  }

  /**
   * The review of a flow's last step, accepted: the flow is completed on every AV on it (the VCP-UX board: "Final
   * Completed" → "Update AV to Completed"), and the AV that started it from another domain with it ("Complete the
   * initiated AV"). Gives the journey and that AV; nothing when this wasn't the last step.
   */
  function completeAt(av: AddedValue): { journey: Journey; initiator?: AddedValue } | undefined {
    const j = av.journey;
    if (!j || !isLastStep(j)) return undefined;
    shareJourney({ ...withOwnVisit(av, j), completed: true, at: undefined }, update);
    const initiator = j.initiator ? get(j.initiator) : undefined;
    if (initiator) moveTo(initiator.id, "Completed");
    return { journey: j, initiator };
  }

  return { moveTo, sendToStart, acceptOnto, stopAt, completeAt };
}
