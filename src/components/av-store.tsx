"use client";

import * as React from "react";
import type { AVStatus, CommentData } from "@vdm-design-team/vcp-design-system";
import { ADDED_VALUES, CHAINS, NEW_AV_IDS, VIEWER, stageLabel, type AddedValue } from "@/data/added-values";

/* The Added Values as the prototype has them right now. It lives in the root
   layout, so rejecting or handing off an AV on its page shows on every list
   until the page is reloaded — which starts from the sample data again. */
interface AVStore {
  avs: readonly AddedValue[];
  get: (id: string) => AddedValue | undefined;
  /** Move an AV to a spine status or a chain step, logging it in its Status History. */
  moveTo: (id: string, to: string, change?: Partial<AddedValue>) => void;
  update: (id: string, change: Partial<AddedValue>) => void;
  addComment: (id: string, comment: CommentData) => void;
  /**
   * Activity · 01: the viewer's reaction on a comment (or reply) flips — added, or taken back.
   * A new emoji goes after the others (Figma: in the order first added); one at 0 goes away.
   */
  react: (id: string, commentId: string, emoji: string) => void;
  /** Activity · 02: a reply to a comment (from the notification popover), and editing or deleting one. */
  replyTo: (id: string, parentId: string, reply: CommentData) => void;
  editComment: (id: string, commentId: string, body: CommentData["body"]) => void;
  deleteComment: (id: string, commentId: string) => void;
  remove: (id: string) => void;
  /**
   * Add a new AV (created in the prototype) under the next free reference, and return it. With no
   * reference left (NEW_AV_IDS, each with a page built ahead) it creates nothing and returns undefined:
   * say so with `NO_FREE_REFERENCE`.
   */
  create: (av: Omit<AddedValue, "id" | "ref">) => AddedValue | undefined;
  /** Several at once (a multipart AV's parts), each under its own free reference, in order. All or none, as `create`. */
  createMany: (avs: Omit<AddedValue, "id" | "ref">[]) => AddedValue[] | undefined;
  /**
   * Back to the sample data: what starting a case does, so nothing carries
   * over. A case's own AVs replace the sample ones with the same id, or are added.
   */
  reset: (overrides?: readonly AddedValue[]) => void;
  /** The guided walk's Back (case.tsx): what the store holds now, and putting it back. */
  snapshot: () => unknown;
  restore: (snapshot: unknown) => void;
}

const AVStoreContext = React.createContext<AVStore | null>(null);

/** The toast when `create` or `createMany` found no free reference. */
export const NO_FREE_REFERENCE = {
  tone: "critical",
  title: "No more new Added Values in this session",
  description: `The prototype keeps a page for ${NEW_AV_IDS.length} new Added Values. Reload it to start again from the sample data.`,
} as const;

/* One comment (or reply) changed, wherever it sits in the tree. */
function mapComment(comments: readonly CommentData[], id: string, change: (c: CommentData) => CommentData): CommentData[] {
  return comments.map((c) =>
    c.id === id ? change(c) : c.replies ? { ...c, replies: mapComment(c.replies, id, change) } : c,
  );
}
function dropComment(comments: readonly CommentData[], id: string): CommentData[] {
  return comments.filter((c) => c.id !== id).map((c) => (c.replies ? { ...c, replies: dropComment(c.replies, id) } : c));
}

/* Reactions keep who reacted by name; the count is how many. The page shows the viewer as "You". */
function toggleReaction(comments: readonly CommentData[], commentId: string, emoji: string): CommentData[] {
  return comments.map((c) => {
    if (c.id !== commentId) return c.replies ? { ...c, replies: toggleReaction(c.replies, commentId, emoji) } : c;
    const reactions = [...(c.reactions ?? [])];
    const at = reactions.findIndex((r) => r.emoji === emoji);
    const people = at === -1 ? [] : [...(reactions[at].people ?? [])];
    const next = people.includes(VIEWER.name) ? people.filter((p) => p !== VIEWER.name) : [...people, VIEWER.name];
    const reaction = { emoji, count: next.length, people: next };
    if (at === -1) reactions.push(reaction);
    else if (next.length) reactions[at] = reaction;
    else reactions.splice(at, 1);
    return { ...c, reactions };
  });
}

export function AVStoreProvider({ children }: { children: React.ReactNode }) {
  const [avs, setAvs] = React.useState<AddedValue[]>(ADDED_VALUES);
  /* References handed out since the last render: `avs` is that render's, so two creates in one press (a multipart AV's
     parts, then each part's copy for a flow that starts elsewhere) would otherwise hand out the same one twice. */
  const takenSinceRender = React.useRef(new Set<string>());
  React.useEffect(() => {
    takenSinceRender.current = new Set();
  }, [avs]);

  const store = React.useMemo<AVStore>(() => {
    const touch = (id: string, change: (av: AddedValue) => AddedValue) =>
      setAvs((list) =>
        list.map((av) =>
          av.id === id ? { ...change(av), updatedAt: new Date().toISOString(), updatedLabel: "Just now" } : av,
        ),
      );
    return {
      avs,
      get: (id) => avs.find((av) => av.id === id),
      moveTo: (id, to, change) => {
        touch(id, (av) => {
          /* `to` is a chain step's id or a spine status. */
          const isStep = CHAINS[av.domain].some((s) => s.id === to);
          const next = isStep
            ? { ...av, status: "In Progress" as AVStatus, step: to }
            : { ...av, status: to as AVStatus, step: undefined };
          return {
            ...next,
            ...change,
            history: [
              { actor: VIEWER.name, from: stageLabel(av), to: stageLabel(next), when: "Just now" },
              ...av.history,
            ],
          };
        });
        /* AV · 10, decided 9 Nov 2026: a multipart parent completes when its last part does. */
        if (to === "Completed")
          setAvs((list) => {
            const parentId = list.find((av) => av.id === id)?.parent;
            const parent = parentId ? list.find((av) => av.id === parentId) : undefined;
            if (!parent?.parts || parent.status === "Completed") return list;
            const done = parent.parts.every((p) => list.find((av) => av.id === p)?.status === "Completed");
            if (!done) return list;
            return list.map((av) =>
              av.id === parent.id
                ? {
                    ...av,
                    status: "Completed" as AVStatus,
                    step: undefined,
                    history: [{ actor: VIEWER.name, from: stageLabel(av), to: "Completed", when: "Just now" }, ...av.history],
                    updatedAt: new Date().toISOString(),
                    updatedLabel: "Just now",
                  }
                : av,
            );
          });
      },
      update: (id, change) => touch(id, (av) => ({ ...av, ...change })),
      addComment: (id, comment) => touch(id, (av) => ({ ...av, comments: [comment, ...av.comments] })),
      react: (id, commentId, emoji) =>
        setAvs((list) => list.map((av) => (av.id === id ? { ...av, comments: toggleReaction(av.comments, commentId, emoji) } : av))),
      replyTo: (id, parentId, reply) =>
        setAvs((list) =>
          list.map((av) =>
            av.id === id
              ? { ...av, comments: mapComment(av.comments, parentId, (c) => ({ ...c, replies: [...(c.replies ?? []), reply] })) }
              : av,
          ),
        ),
      editComment: (id, commentId, body) =>
        setAvs((list) =>
          list.map((av) => (av.id === id ? { ...av, comments: mapComment(av.comments, commentId, (c) => ({ ...c, body })) } : av)),
        ),
      deleteComment: (id, commentId) =>
        setAvs((list) => list.map((av) => (av.id === id ? { ...av, comments: dropComment(av.comments, commentId) } : av))),
      remove: (id) => setAvs((list) => list.filter((av) => av.id !== id)),
      /* Only references kept free in NEW_AV_IDS have a page in the static export: one made up past
         them would open a 404, so the store creates nothing instead. */
      createMany: (list) => {
        const taken = new Set([...avs.map((av) => av.id), ...takenSinceRender.current]);
        const free = NEW_AV_IDS.filter((id) => !taken.has(id));
        if (free.length < list.length) return undefined;
        const created = list.map((fields, i) => ({ ...fields, id: free[i], ref: free[i].toUpperCase() }) as AddedValue);
        created.forEach((av) => takenSinceRender.current.add(av.id));
        setAvs((current) => [...created, ...current]);
        return created;
      },
      create: (fields) => {
        const id = NEW_AV_IDS.find((free) => !avs.some((av) => av.id === free) && !takenSinceRender.current.has(free));
        if (!id) return undefined;
        takenSinceRender.current.add(id);
        const created: AddedValue = { ...fields, id, ref: id.toUpperCase() };
        setAvs((list) => [created, ...list]);
        return created;
      },
      snapshot: () => avs,
      restore: (s) => setAvs(s as AddedValue[]),
      /* A case's AVs replace the sample ones with the same id; the rest are
         added (they use references kept free for new AVs, which have pages). */
      reset: (overrides = []) =>
        setAvs([
          ...overrides.filter((o) => !ADDED_VALUES.some((av) => av.id === o.id)),
          ...ADDED_VALUES.map((av) => overrides.find((o) => o.id === av.id) ?? av),
        ]),
    };
  }, [avs]);

  return <AVStoreContext.Provider value={store}>{children}</AVStoreContext.Provider>;
}

export function useAddedValues() {
  const store = React.useContext(AVStoreContext);
  if (!store) throw new Error("useAddedValues needs <AVStoreProvider> above it (it's in the root layout).");
  return store;
}
