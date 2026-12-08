import type { HandoffFlowAV, HandoffFlowJourneyVisit, HandoffFlowLibraryFlow } from "@vdm-design-team/vcp-design-system";
import { DOMAINS, type AVDomain, type AddedValue, type Journey } from "./added-values";

/**
 * Admin · 05 (V2 Flows, AV VCP-14289): the routes that send an Added Value through several domains. A flow is assigned
 * to one domain (`owner`; a flow without one is its first step's), and only that domain sends work along it. Its route
 * can start at another domain (DS 4.0.0, decided 2 Dec 2026): Design first is Development's, and starts at Product.
 * Which AVs use a flow isn't kept here: `flowUses` works it out from the AVs themselves (decided 7 Dec 2026). Sample
 * data: no real flows.
 *
 * Eve is admin of Development, Product and Content. Partners has no flows, so the super admin's filter shows the
 * empty case.
 */
export const FLOWS: readonly HandoffFlowLibraryFlow[] = [
  { id: "flow-dev-qa", name: "Build and check", steps: ["Development", "Quality Assurance"] },
  { id: "flow-dev-design", name: "Design review", steps: ["Development", "Product", "Development"] },
  { id: "flow-dev-design-first", name: "Design first", owner: "Development", steps: ["Product", "Development"] },
  { id: "flow-design-dev", name: "Build in Development", steps: ["Product", "Development"], skip: [undefined, ["For QA", "In QA"]] },
  { id: "flow-design-dev-qa", name: "Build and test", steps: ["Product", "Development", "Quality Assurance"] },
  { id: "flow-content-design", name: "Visuals for an article", steps: ["Content", "Product", "Content"] },
  { id: "flow-gov-partners", name: "Partner review", steps: ["Governance", "Partners", "Governance"] },
  { id: "flow-qa-dev", name: "Fix what we found", steps: ["Quality Assurance", "Development", "Quality Assurance"] },
];

/** An AV domain's name, as flows name it: "design" is "Product". */
export const domainName = (value: string) => DOMAINS.find((d) => d.value === value)?.name ?? value;

/** The flows assigned to `domain` (a name): the only ones it can send its work along, wherever their routes start. */
export const flowsOf = (flows: readonly HandoffFlowLibraryFlow[], domain: string) =>
  flows.filter((f) => (f.owner ?? f.steps[0]) === domain);

/** A journey along `flow` that starts now, with this AV as its first visit and the flow there. */
export const startJourney = (flow: HandoffFlowLibraryFlow): Journey => ({
  flowId: flow.id,
  flowName: flow.name,
  visits: flow.steps.map((domain) => ({ domain })),
  viewed: 0,
  at: 0,
});

/** Whether `flow`'s route starts at another domain than `domain` (a name), the one accepting work onto it. */
export const startsElsewhere = (flow: HandoffFlowLibraryFlow, domain: string) => flow.steps[0] !== domain;

/**
 * A journey along `flow` that starts now at another domain: `initiator` tracks it from outside, and the first visit is
 * the Start domain's copy (`copy`), or, in a domain the prototype doesn't run, its record: Pending, nobody yet.
 */
export const startJourneyElsewhere = (flow: HandoffFlowLibraryFlow, initiator: string, copy?: string): Journey => ({
  flowId: flow.id,
  flowName: flow.name,
  visits: flow.steps.map((domain, i) => (i > 0 ? { domain } : copy ? { domain, av: copy } : { domain, status: "Pending" as const })),
  at: 0,
  initiator,
});

/** The AV domain a flow step's domain is, when the prototype runs that domain's AVs: only Product and Development. */
export const runsAVs = (name: string): AVDomain | undefined =>
  name === "Product" ? "design" : name === "Development" ? "development" : undefined;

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

/** The flow's state as `HandoffFlowJourney` takes it, from the journey's own record. */
export const flowStatusOf = (journey: Journey): "completed" | "stopped" | "in-progress" =>
  journey.completed ? "completed" : journey.stopped ? "stopped" : "in-progress";

/**
 * The visits as `HandoffFlowJourney` draws them: each one's domain and, once the flow has reached it, its status. This AV's
 * visit, and any other whose AV the prototype has, read that AV's status, so they move with it; the others say what the
 * journey keeps. A visit past the one the flow is at has not been reached: no status. (HandoffFlowJourney has ignored a
 * visit's people, dates and link since DS 4.2.0, so none are passed.)
 */
export function journeyVisits(av: AddedValue, journey: Journey, get: (id: string) => AddedValue | undefined): HandoffFlowJourneyVisit[] {
  return journey.visits.map((visit, i) => {
    const id = String(i + 1);
    const own = i === journey.viewed ? av : visit.av ? get(visit.av) : undefined;
    if (own) return { id, domain: visit.domain, status: own.status };
    if (journey.at === undefined ? !journey.completed : i > journey.at) return { id, domain: visit.domain };
    return { id, domain: visit.domain, status: visit.status };
  });
}

/**
 * The Flow card of an AV on a flow, the same on every AV of it and on its edit page (Q1 and Q5, 3 Dec 2026): the visits,
 * the step the flow is at, its state, and that step's status for the callout. Paused on every AV of the flow while the
 * step it is at is in the Backlog, not only on that step's AV.
 */
export function flowCard(av: AddedValue, journey: Journey, get: (id: string) => AddedValue | undefined) {
  const visits = journeyVisits(av, journey, get);
  const paused = !journey.completed && !journey.stopped && journey.at !== undefined && visits[journey.at]?.status === "Backlog";
  return {
    visits,
    activeId: journey.at === undefined ? undefined : String(journey.at + 1),
    state: paused ? ("paused" as const) : flowStatusOf(journey),
    status: journey.completed ? ("Completed" as const) : journey.at === undefined ? undefined : visits[journey.at]?.status,
  };
}

/** Whether `av` follows its flow from outside the route (DS 4.0.0, decided 2 Dec 2026) while the flow is under way. */
export const followsFlow = (av: AddedValue) => !!av.journey?.initiator && av.journey.viewed === undefined && !av.journey.completed && !av.journey.stopped;

/** The statuses an AV proposes its flow from: submitted, not accepted yet. */
const PROPOSING = new Set(["Pending", "Backlog", "Rejected"]);

/**
 * How `av` uses a flow, when it is the AV that stands for that use (decided 7 Dec 2026): `proposed` while its flow is
 * chosen and not accepted yet (Pending, Backlog or Rejected; a Draft's choice doesn't count), `under-way` on the flow's
 * own domain's AV of a flow under way: the one that follows it from outside the route, or else its first step's. That
 * AV is the one the Flows page lists, and where ⋮ → Remove from flow is (Admin · 07).
 */
export function liveFlow(av: AddedValue): "proposed" | "under-way" | undefined {
  const j = av.journey;
  if (!j) return av.flowChoice?.flowId && PROPOSING.has(av.status) ? "proposed" : undefined;
  if (j.completed || j.stopped || j.at === undefined) return undefined;
  const anchor = j.initiator ?? j.visits[0]?.av ?? (j.viewed === 0 ? av.id : undefined);
  return anchor === av.id ? "under-way" : undefined;
}

/** Every AV of the flow `av` is on, by id: its own, the one that follows it from outside the route, and each step's. */
export const journeyAVs = (av: AddedValue, journey: Journey): string[] => [
  ...new Set([av.id, ...(journey.initiator ? [journey.initiator] : []), ...journey.visits.flatMap((v) => (v.av ? [v.av] : []))]),
];

/**
 * The AVs that use `flow` (decided 7 Dec 2026), as HandoffFlowAVList lists them: proposed or under way, one entry for a flow
 * under way (`liveFlow`). Drafts, completed and stopped flows don't count.
 */
export function flowUses(flow: HandoffFlowLibraryFlow, avs: readonly AddedValue[]): HandoffFlowAV[] {
  const get = (id: string) => avs.find((a) => a.id === id);
  const uses: HandoffFlowAV[] = [];
  for (const av of avs) {
    const live = liveFlow(av);
    const j = av.journey;
    if (live === "proposed" && av.flowChoice?.flowId === flow.id)
      uses.push({ id: av.ref, title: av.title, href: `/added-values/${av.id}`, state: "proposed", domain: domainName(av.domain), status: av.status });
    if (live !== "under-way" || !j || j.flowId !== flow.id || j.at === undefined) continue;
    uses.push({
      id: av.ref,
      title: av.title,
      href: `/added-values/${av.id}`,
      state: "under-way",
      domain: j.visits[j.at].domain,
      status: flowCard(av, j, get).status ?? "Pending",
      step: j.at,
    });
  }
  return uses;
}

/**
 * The domains with an AV of a flow under way, each once, in route order (RemoveFromHandoffFlowModal's `domains`): every step
 * the flow has reached, and the domain of the AV that follows it from outside the route.
 */
export function domainsWithAVs(av: AddedValue, journey: Journey): string[] {
  const route = journey.visits.map((v) => v.domain);
  const reached = new Set(route.slice(0, (journey.at ?? route.length - 1) + 1));
  if (journey.initiator === av.id) reached.add(domainName(av.domain));
  return [...reached].sort((a, b) => (route.indexOf(a) + 1 || route.length + 1) - (route.indexOf(b) + 1 || route.length + 1));
}
