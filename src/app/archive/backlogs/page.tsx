"use client";

import { AVListScreen } from "@/components/av-list";

/* Archive → Backlogs. Figma 254:75230. */
export default function ArchiveBacklogsScreen() {
  return (
    <AVListScreen
      page="archive-backlogged"
      active="archive/backlogs"
      include={(av) => av.status === "Backlog"}
      noun="backlogged values"
    />
  );
}
