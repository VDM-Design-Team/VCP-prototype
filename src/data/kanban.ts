import { PROJECT_MANAGER_AV_RIGHTS, type AVChainStep, type ProjectManagerRights } from "@vdm-design-team/vcp-design-system";
import { isInitiator, type AddedValue } from "./added-values";
import { actsAsUser, type Role } from "@/components/roles";

/**
 * Planning · 04 Kanban board (V2 AV 13, VCP-14299; Figma VCP Pages - Flows → Kanban Board, K1–K20, final 3 Dec 2026,
 * K19, K19b and K20 decided 9 Dec; DS 4.3.0's KanbanPage, 6.2.0's refused move and Cycles off). Development's board: one
 * cycle's AVs by stage. The rules here are V2's, as the DS stories use them; the board only draws what they answer.
 */

/** The board's own stages around the domain's chain: To Do is Accepted, Handoff is Review (handed off, waiting for its review). */
export const TO_DO = "to-do";
export const IN_PROGRESS = "in-progress";
export const HANDOFF = "handoff";
export const COMPLETED = "completed";

export interface Stage {
  id: string;
  name: string;
}

/**
 * The nine columns, in Development's order: To Do, In Progress, the domain's own steps, Handoff, Completed. The steps are
 * named as the domain names them (Settings, Admin · 04), so a rename shows on the board as it does on the AV page.
 */
export const stagesOf = (chain: readonly AVChainStep[]): Stage[] => [
  { id: TO_DO, name: "To Do" },
  { id: IN_PROGRESS, name: "In Progress" },
  ...chain.map((s) => ({ id: s.id, name: s.label })),
  { id: HANDOFF, name: "Handoff" },
  { id: COMPLETED, name: "Completed" },
];

/** The work stages, To Do to the last step: a card moves between these. Handoff and Completed end the board. */
const chainStages = (chain: readonly AVChainStep[]) => [TO_DO, IN_PROGRESS, ...chain.map((s) => s.id)];

/** Which column an AV is in. Undefined for one the board doesn't show (a Draft, Pending, Rejected or Backlog AV). */
export function stageOf(av: Pick<AddedValue, "status" | "step">): string | undefined {
  if (av.step) return av.step;
  if (av.status === "Accepted") return TO_DO;
  if (av.status === "In Progress") return IN_PROGRESS;
  if (av.status === "Review") return HANDOFF;
  if (av.status === "Completed") return COMPLETED;
  return undefined;
}

/** What the AV store's `moveTo` takes for a column: a spine status, or the step's own id. */
export const moveTargetOf = (stage: string) =>
  stage === TO_DO ? "Accepted" : stage === IN_PROGRESS ? "In Progress" : stage === COMPLETED ? "Completed" : stage;

/** Who is looking: their role, and their name for "on the AV". A Super Admin has an Admin's moves. */
export interface Viewer {
  role: Role;
  name: string;
  /** A Project Manager's projects (by label) and saved rights (Admin · 08): on those projects' cards they have an Admin's moves, by right. */
  projectManager?: { projects: readonly string[]; rights: ProjectManagerRights };
}

const isAssignee = (av: AddedValue, name: string) => av.assignees.some((a) => a.name === name);
const admin = (v: Viewer) => !actsAsUser(v.role);

/*
 * Admin · 08 (decided 10 Dec 2026, Figma's Project Manager section, Note · 13): on the cards of the projects they manage, a Project
 * Manager has an Admin's moves, each while its right is on: the right the AV page's buttons on that status need (`progression`), and
 * `menu`'s for Edit and Delete. On every other card they are a User.
 */
const managesProject = (av: AddedValue, v: Viewer) => !!v.projectManager?.projects.includes(av.project);
const projectManagerMay = (av: AddedValue, v: Viewer, right: keyof ProjectManagerRights) =>
  managesProject(av, v) && !!v.projectManager?.rights[right];
const { progression, menu } = PROJECT_MANAGER_AV_RIGHTS;
const rightAt = (stage: string) =>
  stage === TO_DO ? progression.Accepted : stage === IN_PROGRESS ? progression["In Progress"] : stage === HANDOFF ? progression.Review : progression.step;

/**
 * K11: a User sees only the AVs her own lists show her (those she is assigned to or raised); an Admin, all of them; a Project Manager,
 * their own and their projects', whatever the rights, as Manage lists them (Note · 13).
 */
export const sees = (av: AddedValue, v: Viewer) => admin(v) || isAssignee(av, v.name) || isInitiator(av, v.name) || managesProject(av, v);

/**
 * Where this person may send the card (K2, K3, K12, K13; decided 3 Dec 2026):
 * - a work stage: an Admin, to any other work stage, and a Project Manager on their projects' cards with the stage's right; a User on
 *   the AV, to the stage either side only (V2's task rule);
 * - Handoff: only to Completed, through the review, for its initiator or an Admin (a Project Manager, with Accept or reject a
 *   handoff). Nobody reviews their own delivery,
 *   so an assignee who isn't the initiator never gets it;
 * - Completed: nowhere. Reopen stays on the AV page.
 * Handoff itself is reached from the AV page, not the board (DS #513, decided 7 Dec 2026).
 */
export function movesFor(av: AddedValue, chain: readonly AVChainStep[], v: Viewer): string[] {
  const stage = stageOf(av);
  if (!stage || stage === COMPLETED) return [];
  if (stage === HANDOFF) return admin(v) || isInitiator(av, v.name) || projectManagerMay(av, v, rightAt(stage)) ? [COMPLETED] : [];
  const work = chainStages(chain);
  if (admin(v) || projectManagerMay(av, v, rightAt(stage))) return work.filter((s) => s !== stage);
  if (!isAssignee(av, v.name)) return [];
  const at = work.indexOf(stage);
  return [work[at - 1], work[at + 1]].filter((s): s is string => !!s);
}

/**
 * Edit and Delete, as the AV page offers them to this person (K13, decided 3 Dec 2026): an Admin, and an AV's initiator.
 * An assignee who didn't raise it gets neither. A Project Manager, on their projects' cards, each by its right (Note · 13).
 */
export const canEdit = (av: AddedValue, v: Viewer) => admin(v) || isInitiator(av, v.name) || projectManagerMay(av, v, menu.edit);
export const canDelete = (av: AddedValue, v: Viewer) => admin(v) || isInitiator(av, v.name) || projectManagerMay(av, v, menu.delete);

/** The page id of the board in Page access (Development's Cycles group, K15). */
export const KANBAN_PAGE = "kanban-board";
/** Only Development has a board. */
export const KANBAN_DOMAIN = "Development";

/** The scenario whose cases open the board (Planning · 04). */
export const KANBAN_SCENARIO_ID = "planning-04-kanban";

/** What a Planning · 04 case sets up on the board, beyond its role, domain and settings. */
export interface KanbanSetup {
  /**
   * The first move the board sends is refused when it is saved (K19, K19b, decided 9 Dec 2026): the save fails, and Retry
   * sends it again; or `by` moved the card to `to` first.
   */
  refuse?: { reason: "not-saved" } | { reason: "moved-first"; to: string; by: string };
  /** A Super Admin turns the board's access Off for this person's role while it is open (K18): their next move shows Access Denied. */
  accessOffOnMove?: boolean;
  /** The board fails to load (K9) until Retry. */
  loadFails?: boolean;
}
