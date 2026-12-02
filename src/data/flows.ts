import type { FlowJourneyVisit, FlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { DOMAINS, type AddedValue, type Journey } from "./added-values";

/**
 * Admin · 05 (V2 Flows, AV VCP-14289): the routes that send an Added Value through several domains. A flow belongs to
 * the domain it starts at, its first step; only that domain sends work along it. `usedBy` is how many unfinished AVs
 * are on it now. Sample data: no real flows.
 *
 * Eve is admin of Development, Design (BESA) and Content. Partners has no flows, so the super admin's filter shows the
 * empty case.
 */
export const FLOWS: readonly FlowLibraryFlow[] = [
  { id: "flow-dev-qa", name: "Build and check", steps: ["Development", "Quality Assurance"], usedBy: 3 },
  { id: "flow-dev-design", name: "Design review", steps: ["Development", "Design (BESA)", "Development"] },
  { id: "flow-design-dev", name: "Build in Development", steps: ["Design (BESA)", "Development"], usedBy: 4 },
  { id: "flow-design-dev-qa", name: "Build and test", steps: ["Design (BESA)", "Development", "Quality Assurance"], usedBy: 1 },
  { id: "flow-content-design", name: "Visuals for an article", steps: ["Content", "Design (BESA)", "Content"] },
  { id: "flow-gov-partners", name: "Partner review", steps: ["Governance", "Partners", "Governance"], usedBy: 2 },
  { id: "flow-qa-dev", name: "Fix what we found", steps: ["Quality Assurance", "Development", "Quality Assurance"], usedBy: 1 },
];

/** An AV domain's name, as flows name it: "design" is "Design (BESA)". */
export const domainName = (value: string) => DOMAINS.find((d) => d.value === value)?.name ?? value;

/** The flows that start at `domain` (a name): the only ones it can send its work along. */
export const flowsOf = (flows: readonly FlowLibraryFlow[], domain: string) =>
  flows.filter((f) => (f.owner ?? f.steps[0]) === domain);

/** A journey along `flow` that starts now, with this AV as its first visit and the flow there. */
export const startJourney = (flow: FlowLibraryFlow): Journey => ({
  flowId: flow.id,
  flowName: flow.name,
  visits: flow.steps.map((domain) => ({ domain })),
  viewed: 0,
  at: 0,
});

/**
 * The visits as `FlowJourney` draws them. This AV's visit, and any other whose AV the prototype has, read that AV
 * (status, first assignee, dates, capacity points), so they move with it; the others say what the journey keeps.
 * A visit past the one the flow is at has not been reached: no status, no details.
 */
export function journeyVisits(av: AddedValue, journey: Journey, get: (id: string) => AddedValue | undefined): FlowJourneyVisit[] {
  return journey.visits.map((visit, i) => {
    const id = String(i + 1);
    const own = i === journey.viewed ? av : visit.av ? get(visit.av) : undefined;
    if (own)
      return {
        id,
        domain: visit.domain,
        status: own.status,
        assignee: own.assignees[0] && { name: own.assignees[0].name },
        start: own.startDate,
        due: own.dueDate,
        points: own.capacityPoints,
        href: i === journey.viewed ? undefined : `/added-values/${own.id}`,
      };
    if (journey.at === undefined ? !journey.completed : i > journey.at) return { id, domain: visit.domain };
    return {
      id,
      domain: visit.domain,
      status: visit.status,
      assignee: visit.assignee ? { name: visit.assignee } : undefined,
      start: visit.start,
      due: visit.due,
      points: visit.points,
    };
  });
}
