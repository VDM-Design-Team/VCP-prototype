"use client";

import * as React from "react";
import { ChangeLogModal, formatDate, type ChangeLogEntry } from "@vdm-design-team/vcp-design-system";
import { useCase } from "./case";
import { useSettings } from "./settings-store";
import { useGuardedPush, useShellState } from "./shell-state";
import type { Announcement } from "@/data/settings";

/* Which announcements each role has seen in this browser, so the popup shows only what's new to the person looking (Eve,
   2 Dec 2026). By role, because View as is how the prototype shows another person: whoever writes an announcement has
   seen it; the other roles get it. */
const SEEN_KEY = "vcp-prototype.seen-announcements";
const CHANGED = "vcp-prototype:seen-announcements";
type Seen = Record<string, string[]>;

const readRaw = () => {
  try {
    return window.localStorage.getItem(SEEN_KEY) ?? "{}";
  } catch {
    return "{}";
  }
};
const parse = (raw: string): Seen => {
  try {
    const seen = JSON.parse(raw) as unknown;
    return seen && typeof seen === "object" && !Array.isArray(seen) ? (seen as Seen) : {};
  } catch {
    return {};
  }
};
const subscribe = (listener: () => void) => {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
};

/** `role` has seen these announcements: the popup won't show them to that role again. */
export function markSeen(role: string, ids: readonly (string | number)[]) {
  const seen = parse(readRaw());
  seen[role] = [...new Set([...(seen[role] ?? []), ...ids.map(String)])];
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    /* Storage blocked: it shows again next time, which is harmless. */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const entryOf = (a: Announcement): ChangeLogEntry => ({
  kind: a.kind,
  title: a.title,
  date: formatDate(a.date),
  version: a.version,
  hint: a.description,
  items: a.features,
});

/**
 * The release popup (DS ChangeLogModal, Figma's Changelog_Update_Modal): every role sees the announcements it hasn't
 * seen yet, newest first, one at a time (Eve, 2 Dec 2026). Closing it, by Got It or otherwise, marks them seen for that
 * role; View Change Log opens the System Changelog. Never while a scenario's case is open: it would sit on the walk.
 */
export function ReleaseNotes() {
  const { announcements } = useSettings();
  const { role } = useShellState();
  const { active: openCase } = useCase();
  const push = useGuardedPush();
  /* `null` on the server: what this browser has seen is only known in it. */
  const raw = React.useSyncExternalStore(subscribe, readRaw, () => null);
  if (raw === null || openCase) return null;
  const seen = parse(raw)[role] ?? [];
  const unseen = announcements.filter((a) => !seen.includes(String(a.id)));
  if (unseen.length === 0) return null;

  const dismiss = () => markSeen(role, unseen.map((a) => a.id));
  return (
    <ChangeLogModal
      open
      onClose={dismiss}
      entries={unseen.map(entryOf)}
      onViewChangeLog={() => {
        dismiss();
        push("/settings/changelog");
      }}
    />
  );
}
