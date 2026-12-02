"use client";

import { AVListScreen } from "@/components/av-list";
import { CreateAVButton } from "@/components/create-av-button";
import { VIEWER, isInitiator } from "@/data/added-values";

/* My Values (Figma's My Values Page): every Added Value the viewer initiated, drafts and finished ones included (Eve,
   2 Dec 2026; Assigned is the ones they're an assignee of). DS AVListPage with its totals strip (each stat a filter) and
   each row's ⋯ menu, the AV page's own. Submit and Discard land here (AV · 01, AV · 02). */
export default function MyValuesScreen() {
  return (
    <AVListScreen
      active="my-values"
      title="My Values"
      stats
      rowMenu
      omit={["initiator"]}
      include={(av) => isInitiator(av, VIEWER.name)}
      empty={{ title: "Nothing initiated yet", description: "Added Values you initiate show here, from their draft on." }}
      emptyAction={<CreateAVButton />}
    />
  );
}
