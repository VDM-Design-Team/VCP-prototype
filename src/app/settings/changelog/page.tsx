"use client";

import { PageTitle, SystemChangelog } from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useSettings } from "@/components/settings-store";

/* Admin · 04: where the Announcements tab's View Changelog goes (DS AnnouncementsTable: "View Changelog" opens the System
   Changelog page). DS SystemChangelog, the same releases a user reads on their Changelog tab, newest first. */
export default function ChangelogScreen() {
  const { announcements } = useSettings();
  return (
    <Screen active="settings" header={<PageTitle title="Settings" backHref="/settings" backLabel="Back to Settings" />}>
      {/* Where a guided case's step points (Admin · 04): see src/scenarios/types.ts. */}
      <div className="py-6" data-case-step="changelog">
        <SystemChangelog releases={announcements} />
      </div>
    </Screen>
  );
}
