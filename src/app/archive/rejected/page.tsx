"use client";

import { AVListScreen } from "@/components/av-list";

/* Archive → Rejected. Figma 254:75230. */
export default function ArchiveRejectedScreen() {
  return (
    <AVListScreen
      page="archive-rejected"
      active="archive/rejected"
      include={(av) => av.status === "Rejected"}
      noun="rejected values"
    />
  );
}
