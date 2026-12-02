"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { EmptyState, Icon } from "@vdm-design-team/vcp-design-system";
import { useCase } from "@/components/case";
import { findCase } from "@/scenarios/catalogue";

/**
 * Opening a case's link sets its conditions, then opens its screen: a link
 * to the screen alone isn't enough. `?view=participant` starts it for a
 * usability session (the task only, no reviewer controls).
 */
export function CaseStart({ scenarioId, caseKey }: { scenarioId: string; caseKey: string }) {
  const router = useRouter();
  const { start } = useCase();
  const missing = !findCase(scenarioId, caseKey);
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current || missing) return;
    started.current = true;
    const view = new URLSearchParams(window.location.search).get("view") === "participant" ? "participant" : "reviewer";
    const route = start(scenarioId, caseKey, view);
    if (route) router.replace(route);
  }, [scenarioId, caseKey, start, router, missing]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-canvas p-8">
      <h1 className="sr-only">Scenarios</h1>
      {missing ? (
        <EmptyState
          headingLevel={2}
          icon={<Icon name="file" size="lg" />}
          title="This case isn't here"
          description="Its link may be out of date. Open the Scenarios catalogue to find it."
        />
      ) : (
        <p role="status" className="text-body-md-regular text-text-secondary">
          Setting up the case…
        </p>
      )}
    </main>
  );
}
