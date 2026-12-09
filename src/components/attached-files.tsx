"use client";

import * as React from "react";
import { AttachmentViewer, FileAttachment, type DeliverableFile } from "@vdm-design-team/vcp-design-system";

/**
 * The files attached to one part of an Added Value's description (Figma's "Attached", under Problems, Solution and
 * Acceptance Criteria / Deliverables), as DS `FileAttachment` cards for `DescriptionSection`'s `attachments`.
 * Pressing one opens it in the DS `AttachmentViewer` (DS DescriptionSection: "Opening one leads to the preview").
 * Adding and removing are the DS `AttachmentsModal`'s, from the section's paperclip in edit mode.
 */
export function AttachedFiles({ files }: { files: readonly DeliverableFile[] }) {
  const [open, setOpen] = React.useState<number>();
  if (files.length === 0) return null;
  return (
    <>
      {files.map((f, i) => (
        <FileAttachment key={f.id} name={f.name} kind={f.kind} thumb={f.thumb} onClick={() => setOpen(i)} />
      ))}
      <AttachmentViewer
        open={open !== undefined}
        index={open ?? 0}
        onIndexChange={setOpen}
        onClose={() => setOpen(undefined)}
        files={files.map((f) => ({ id: f.id, name: f.name, kind: f.kind ?? "doc", src: f.src, thumb: f.thumb }))}
      />
    </>
  );
}
