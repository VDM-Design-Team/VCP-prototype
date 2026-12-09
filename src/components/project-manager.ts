"use client";

import type { ProjectManagerRights } from "@vdm-design-team/vcp-design-system";
import { useShellState } from "@/components/shell-state";
import { useSettings } from "@/components/settings-store";
import { managedProjects } from "@/data/settings";
import type { AddedValue } from "@/data/added-values";

/**
 * Admin · 08 (DS 6.8.0, decided 9 Dec 2026, Figma Note · 12): the viewer's Project Manager rights on this AV, if they manage its
 * project. On such an AV a Project Manager gets the Admin's page with only what the Permissions page allows them; on every
 * other AV (or with no AV) this is `undefined` and they are a User, as everywhere else in the prototype.
 */
export function useProjectManagerRights(av: AddedValue | undefined): ProjectManagerRights | undefined {
  const { role } = useShellState();
  const { projects, myProjects, rights } = useSettings();
  if (!av || role !== "project-manager") return undefined;
  return managedProjects(myProjects, projects).some((p) => p.label === av.project) ? rights : undefined;
}
