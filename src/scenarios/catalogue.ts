import { SUBMIT_SCENARIO } from "./av-01-submit";
import { DRAFT_SCENARIO } from "./av-03-save-as-draft";
import { EDIT_SCENARIO } from "./av-04-edit";
import { BACKLOG_SCENARIO } from "./av-05-move-to-backlog";
import { DECIDE_SCENARIO } from "./av-06-accept-reject";
import { HANDOFF_SCENARIO } from "./av-07-hand-off";
import { INITIATE_SCENARIO } from "./av-08-initiate";
import { BULK_SCENARIO } from "./av-09-bulk-actions";
import { MULTIPART_SCENARIO } from "./av-10-multipart";
import { FLOW_JOURNEY_SCENARIO } from "./av-11-flows";
import { FLOW_LIFE_SCENARIO } from "./av-12-flow-life";
import { PROJECT_TAGS_SCENARIO } from "./av-13-project-and-tags";
import { GANTT_SCENARIO } from "./planning-01-gantt";
import { CYCLES_SCENARIO } from "./planning-02-cycles";
import { HOLIDAYS_SCENARIO } from "./planning-03-holidays";
import { KANBAN_SCENARIO } from "./planning-04-kanban";
import { REACTIONS_SCENARIO } from "./activity-01-reactions";
import { NOTIFICATIONS_SCENARIO } from "./activity-02-notifications";
import { ICYMI_SCENARIO } from "./activity-03-icymi";
import { BUDGETS_SCENARIO } from "./admin-01-budgets";
import { DASHBOARD_SCENARIO } from "./admin-02-dashboard";
import { MANAGE_SCENARIO } from "./admin-03-manage";
import { SETTINGS_SCENARIO } from "./admin-04-settings";
import { FLOWS_SCENARIO } from "./admin-05-flows";
import { DOMAIN_SETTINGS_SCENARIO } from "./admin-06-domain-settings";
import { FLOWS_OFF_SCENARIO } from "./admin-07-flows-off";
import { PROJECT_MANAGERS_SCENARIO } from "./admin-08-project-managers";
import { DISCARD_SCENARIO } from "./av-02-discard";
import type { ScenarioDef } from "./types";

/* Every VCP scenario, in the FigJam Index's order. All are built (10 Nov 2026); a new one that has no cases
   yet would be Planned: in the catalogue, marked unavailable, with no Start. */

export const SCENARIOS: readonly ScenarioDef[] = [
  SUBMIT_SCENARIO,
  DISCARD_SCENARIO,
  DRAFT_SCENARIO,
  EDIT_SCENARIO,
  BACKLOG_SCENARIO,
  DECIDE_SCENARIO,
  HANDOFF_SCENARIO,
  INITIATE_SCENARIO,
  BULK_SCENARIO,
  MULTIPART_SCENARIO,
  FLOW_JOURNEY_SCENARIO,
  FLOW_LIFE_SCENARIO,
  PROJECT_TAGS_SCENARIO,
  GANTT_SCENARIO,
  CYCLES_SCENARIO,
  HOLIDAYS_SCENARIO,
  KANBAN_SCENARIO,
  REACTIONS_SCENARIO,
  NOTIFICATIONS_SCENARIO,
  ICYMI_SCENARIO,
  BUDGETS_SCENARIO,
  DASHBOARD_SCENARIO,
  MANAGE_SCENARIO,
  SETTINGS_SCENARIO,
  FLOWS_SCENARIO,
  DOMAIN_SETTINGS_SCENARIO,
  FLOWS_OFF_SCENARIO,
  PROJECT_MANAGERS_SCENARIO,
];

export const AREAS = ["AV", "Planning", "Activity", "Admin"] as const;

/** Every runnable case, for its static start page. */
export const CASES = SCENARIOS.flatMap((s) => s.cases.map((c) => ({ scenario: s, case: c })));

export function findCase(scenarioId: string, caseKey: string) {
  return CASES.find((x) => x.scenario.id === scenarioId && x.case.id === `${scenarioId}.${caseKey}`);
}
