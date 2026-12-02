import type { FlowLibraryFlow } from "@vdm-design-team/vcp-design-system";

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
