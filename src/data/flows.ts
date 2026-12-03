import type { FlowJourneyVisit, FlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { DOMAINS, type AVDomain, type AddedValue, type Journey } from "./added-values";

/**
 * Admin · 05 (V2 Flows, AV VCP-14289): the routes that send an Added Value through several domains. A flow is assigned
 * to one domain (`owner`; a flow without one is its first step's), and only that domain sends work along it. Its route
 * can start at another domain (DS 4.0.0, decided 2 Dec 2026): Design first is Development's, and starts at Design.
 * `usedBy` is how many unfinished AVs are on it now. Sample data: no real flows.
 *
 * Eve is admin of Development, Design (BESA) and Content. Partners has no flows, so the super admin's filter shows the
 * empty case.
 */
export const FLOWS: readonly FlowLibraryFlow[] = [
  { id: "flow-dev-qa", name: "Build and check", steps: ["Development", "Quality Assurance"], usedBy: 3 },
  { id: "flow-dev-design", name: "Design review", steps: ["Development", "Design (BESA)", "Development"] },
  { id: "flow-dev-design-first", name: "Design first", owner: "Development", steps: ["Design (BESA)", "Development"] },
  { id: "flow-design-dev", name: "Build in Development", steps: ["Design (BESA)", "Development"], usedBy: 4, skip: [undefined, ["For QA", "In QA"]] },
  { id: "flow-design-dev-qa", name: "Build and test", steps: ["Design (BESA)", "Development", "Quality Assurance"], usedBy: 1 },
  { id: "flow-content-design", name: "Visuals for an article", steps: ["Content", "Design (BESA)", "Content"] },
  { id: "flow-gov-partners", name: "Partner review", steps: ["Governance", "Partners", "Governance"], usedBy: 2 },
  { id: "flow-qa-dev", name: "Fix what we found", steps: ["Quality Assurance", "Development", "Quality Assurance"], usedBy: 1 },
];

/** An AV domain's name, as flows name it: "design" is "Design (BESA)". */
export const domainName = (value: string) => DOMAINS.find((d) => d.value === value)?.name ?? value;

/** The flows assigned to `domain` (a name): the only ones it can send its work along, wherever their routes start. */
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

/** Whether `flow`'s route starts at another domain than `domain` (a name), the one accepting work onto it. */
export const startsElsewhere = (flow: FlowLibraryFlow, domain: string) => flow.steps[0] !== domain;

/**
 * A journey along `flow` that starts now at another domain: `initiator` tracks it from outside, and the first visit is
 * the Start domain's copy (`copy`), or, in a domain the prototype doesn't run, its record: Pending, nobody yet.
 */
export const startJourneyElsewhere = (flow: FlowLibraryFlow, initiator: string, copy?: string): Journey => ({
  flowId: flow.id,
  flowName: flow.name,
  visits: flow.steps.map((domain, i) => (i > 0 ? { domain } : copy ? { domain, av: copy } : { domain, status: "Pending" as const })),
  at: 0,
  initiator,
});

/** The AV domain a flow step's domain is, when the prototype runs that domain's AVs: only Design and Development. */
export const runsAVs = (name: string): AVDomain | undefined =>
  name === "Design (BESA)" ? "design" : name === "Development" ? "development" : undefined;

/** The journey with this AV named on its own visit, so every AV on it can be found from any of them. */
export const withOwnVisit = (av: AddedValue, journey: Journey): Journey => ({
  ...journey,
  visits: journey.visits.map((v, i) => (i === journey.viewed ? { ...v, av: av.id } : v)),
});

/**
 * Every AV on `journey` gets it, each seen from its own visit. Journeys are kept on each AV, so a change to the flow's
 * progress (moving on, completed, stopped) goes to all of them at once.
 */
export function shareJourney(journey: Journey, update: (id: string, change: Partial<AddedValue>) => void) {
  journey.visits.forEach((v, i) => {
    if (v.av) update(v.av, { journey: { ...journey, viewed: i } });
  });
  /* The AV that started it from another domain tracks it too, as no visit. */
  if (journey.initiator) update(journey.initiator, { journey: { ...journey, viewed: undefined } });
}

/** A journey's next step from this AV's visit, while the flow is at it and goes on: undefined at the last step. */
export const nextStep = (journey: Journey | undefined): number | undefined =>
  journey &&
  journey.viewed !== undefined &&
  !journey.completed &&
  !journey.stopped &&
  journey.at === journey.viewed &&
  journey.viewed < journey.visits.length - 1
    ? journey.viewed + 1
    : undefined;

/** This AV is the flow's last step, and the flow is at it. */
export const isLastStep = (journey: Journey | undefined) =>
  !!journey &&
  journey.viewed !== undefined &&
  !journey.completed &&
  !journey.stopped &&
  journey.at === journey.viewed &&
  journey.viewed === journey.visits.length - 1;

/** The flow's state as `FlowJourney` takes it, from the journey's own record. */
export const flowStatusOf = (journey: Journey) => (journey.completed ? "completed" : journey.stopped ? "stopped" : "in-progress");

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
