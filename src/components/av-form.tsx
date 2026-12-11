"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AttachmentsModal,
  type AttachmentsModalProps,
  Button,
  confirmations,
  ConfirmModal,
  type DeliverableFile,
  DescriptionCard,
  DescriptionCardTitle,
  DescriptionSection,
  DetailCard,
  type DetailCardField,
  type DetailCardValue,
  discarded,
  Field,
  fileKind,
  HandoffFlowChoice,
  PROJECT_MANAGER_AV_RIGHTS,
  PROJECT_MANAGER_ASSIGNEES_LOCKED,
  handoffFlowChoiceComplete,
  type HandoffFlowChoiceValue,
  focusFirstInvalid,
  initialHandoffFlowChoice,
  InitiateToOtherDomain,
  Input,
  MIN_ACTION_TOAST_DURATION,
  missingInput,
  PageTitle,
  type ToastOptions,
  unavailableAssignee,
  undoDeletion,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { AttachedFiles } from "@/components/attached-files";
import { cameFromAV, forgetEditOrigin } from "@/components/edit-return";
import { NO_FREE_REFERENCE, useAddedValues } from "@/components/av-store";
import { quoted, unavailableLine } from "@/components/toast-copy";
import { useCase, useCaseForm, useCaseSetup } from "@/components/case";
import { TODAY } from "@/data/gantt";
import { useShellState } from "@/components/shell-state";
import { useProjectManagerRights } from "@/components/project-manager";
import { useLeaveGuard } from "@/components/leave-guard";
import { useNotifications } from "@/components/notification-store";
import { useSettings } from "@/components/settings-store";
import { domainName, flowCard, flowsOf } from "@/data/flows";
import {
  CYCLE_OPTIONS,
  DOMAINS,
  VIEWER,
  isInitiator,
  type AddedValue,
  type AVDomain,
  type DescribedPart,
  type DescriptionFiles,
  type Duplicate,
} from "@/data/added-values";
import {
  availabilityClash,
  EMPTY_DRAFT,
  SUBMIT_SCENARIO,
  SUBMIT_PEOPLE,
  tagOptions,
  type SubmitDraft,
} from "@/scenarios/av-01-submit";
import { DRAFT_SCENARIO } from "@/scenarios/av-03-save-as-draft";
import { PROJECT_TAGS_SCENARIO } from "@/scenarios/av-13-project-and-tags";

type ListKey = "problems" | "solutions" | "deliverables";

/** Everything Submit checks, at once. Each message stays until its field is fixed. */
interface Problems {
  title?: string;
  problems: Record<number, string>;
  solutions: Record<number, string>;
  deliverables: Record<number, string>;
  desiredOutcome?: string;
  details: Partial<Record<DetailCardField, string>>;
  /** One toast each, in the page's order: DS recipes (missingInput, unavailableAssignee), beside the field errors. */
  toasts: ToastOptions[];
  /** A copy for another domain with no title (AV · 08), by domain value. */
  copies: Record<string, string>;
  /** "Send it through a flow" with no flow chosen (AV · 11). */
  flow?: boolean;
}

const EMPTY_FIELD = "You need to fill in this field before submitting the Added Value";
const PAIR = "Problem and solution should be filled together";
const blank = (s: string) => !s.trim();
/** A picked person as the draft keeps them: their availability is worked out from the dates, never stored. */
const withoutAvailability = <P extends { availability?: unknown; until?: unknown }>(person: P) => {
  const kept = { ...person };
  delete kept.availability;
  delete kept.until;
  return kept;
};
/** When someone away until `to` (ISO) is free again: the day after, as the card's "until" ("Nov 21"). */
const freeFrom = (to: string) => {
  const day = new Date(`${to}T00:00:00`);
  day.setDate(day.getDate() + 1);
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

function check(d: SubmitDraft): Problems {
  const p: Problems = { problems: {}, solutions: {}, deliverables: {}, details: {}, toasts: [], copies: {} };
  if (blank(d.title)) {
    p.title = EMPTY_FIELD;
    p.toasts.push(missingInput("Title"));
  }

  /* One toast per empty field, named by its label and, when the form has several, its number (Figma 2:11967,
     Missing information at 2:3928; toast checklist v3). Nothing about how the fields pair up: each empty one says so itself. */
  /* The field error under an empty card whose partner is filled stays Figma's pair message (2:3928). */
  const eachEmpty = (values: string[], label: string, errors: Record<number, string>, partner?: string[]) =>
    values.forEach((v, i) => {
      if (!blank(v)) return;
      errors[i] = partner && !blank(partner[i] ?? "") ? PAIR : EMPTY_FIELD;
      p.toasts.push(missingInput(values.length > 1 ? `${label} ${i + 1}` : label));
    });
  eachEmpty(d.problems.length ? d.problems : [""], "Problem", p.problems, d.solutions);
  eachEmpty(d.solutions.length ? d.solutions : [""], "Solution", p.solutions, d.problems);
  eachEmpty(d.deliverables.length ? d.deliverables : [""], "Acceptance Criteria / Deliverables", p.deliverables);
  /* One Desired Outcome on this form, so no number (a set with its own is a question for Ali, toast checklist v3). */
  if (blank(d.desiredOutcome)) {
    p.desiredOutcome = EMPTY_FIELD;
    p.toasts.push(missingInput("Desired Outcome"));
  }

  /* AV VCP-14316 (Figma 05, 2357:23789; DS 6.0.0): the Project and the category in Tags are required, each with its
     field's message and a Missing input toast. A domain tag never is. */
  if (!d.details.project) {
    p.details.project = "Please select a project before submitting.";
    p.toasts.push(missingInput("Project", "select"));
  }
  if (!d.details.category) {
    p.details.category = "Please select a category before submitting.";
    p.toasts.push(missingInput("Category", "select"));
  }

  /* An assignee away during the AV's dates blocks it; a busy one only warns. */
  /* The card marks the chip (red edge, a line under it); refusing the Submit is the page's, with a toast per person,
     named (toast checklist v3; the DS recipe takes no name yet, so the message is the page's). */
  for (const a of d.details.assignees ?? []) {
    const clash = availabilityClash(a.name, d.details.startDate, d.details.dueDate);
    if (clash?.state === "unavailable") p.toasts.push(unavailableAssignee({ description: unavailableLine(a.name) }));
  }
  return p;
}

const blocked = (p: Problems) => p.toasts.length > 0;

/** Save as draft checks one thing: a Title, so the draft can be found on Drafts (AV · 03). */
const DRAFT_TITLE = "You need to fill in this field before saving the Added Value as a draft";
/* A draft needs nothing: with no title it's saved as "Draft - Nov 24, 2026 6:19 PM", as the live product does
   (24 Nov 2026). An AV past Draft keeps needing its title (it isn't a draft, so it can't be named one), and an
   initiated domain's copy still needs its own (`withCopies`). */
function checkDraft(d: SubmitDraft, isDraft: boolean): Problems {
  const p: Problems = { problems: {}, solutions: {}, deliverables: {}, details: {}, toasts: [], copies: {} };
  if (!isDraft && blank(d.title)) {
    p.title = DRAFT_TITLE;
    p.toasts.push(missingInput("Title", "fill", { description: "Title can’t be empty. Please fill it in before saving." }));
  }
  return p;
}

/** The title a draft saved without one gets: "Draft - Nov 24, 2026 6:19 PM". */
const untitledDraft = (now = new Date()) =>
  `Draft - ${now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;

/** An AV as the form holds it (AV · 04 opens the form on it). An empty list keeps one blank card to type in. */
function fromAV(av: AddedValue): SubmitDraft {
  const list = (l: string[]) => (l.length ? [...l] : [""]);
  return {
    title: av.title,
    problems: list(av.problems),
    solutions: list(av.solutions),
    deliverables: list(av.deliverables),
    desiredOutcome: av.desiredOutcome,
    details: {
      initiators: av.initiators.map((name) => ({ name })),
      assignees: av.assignees.map((a) => ({ name: a.name, description: a.role ?? "Assignee", points: a.points })),
      startDate: av.startDate,
      dueDate: av.dueDate,
      cycle: av.cycle,
      urgency: av.urgency,
      type: av.type,
      project: av.project || undefined,
      category: av.category || undefined,
      tags: [...av.tags],
      capacityPoints: av.capacityPoints,
    },
  };
}

/** The initiators the form holds, each once; none falls back to the viewer. */
const initiatorsOf = (d: SubmitDraft) => {
  const names = [...new Set((d.details.initiators ?? []).map((p) => p.name))];
  return names.length ? names : [VIEWER.name];
};

/** A free id for each of `count` new items, after the ones `taken`: one counted from a list's length can repeat one after a
    removal, and removing either would then remove both. */
function freeIds(taken: readonly { id: string }[], prefix: string, count: number) {
  const used = new Set(taken.map((t) => t.id));
  let n = taken.length;
  return Array.from({ length: count }, () => {
    do n += 1;
    while (used.has(`${prefix}-${n}`));
    used.add(`${prefix}-${n}`);
    return `${prefix}-${n}`;
  });
}

/** The copy of the AV for another domain (AV · 08): its own description, prefilled from the AV's. */
type Copy = Pick<SubmitDraft, "title" | "problems" | "solutions" | "deliverables" | "desiredOutcome">;
const copyOf = (d: SubmitDraft): Copy => structuredClone({
  title: d.title,
  problems: d.problems,
  solutions: d.solutions,
  deliverables: d.deliverables,
  desiredOutcome: d.desiredOutcome,
});

/**
 * The Added Value form: Added Value Creation (Figma 2:11984; AV · 01 Submit,
 * AV · 03 Save as Draft) and, given `editing`, an AV's edit page at any status
 * (Figma 1026:166675 and 1043:239669; AV · 04 Edit an AV). The
 * description on the left, the details and deliverables on the right, the
 * buttons under them. Submit runs every check at once; a blocked Submit raises
 * one "Missing Input" toast per problem (not announced: the field errors
 * announce themselves) and an error under each field until it's fixed. Save as
 * draft checks nothing on a draft (no title: "Draft - <date and time>"), and
 * only the Title past Draft.
 */
export function AVForm({ editing }: { editing?: AddedValue }) {
  const { run } = useCase();
  /* A case's start or Reset remounts the form from its setup. */
  return <Form key={run} editing={editing} />;
}

function Form({ editing }: { editing?: AddedValue }) {
  const router = useRouter();
  const { toast, dismissAll } = useToast();
  const { create, update, moveTo, remove, get } = useAddedValues();
  const setup = useCaseSetup<SubmitDraft>([SUBMIT_SCENARIO.id, DRAFT_SCENARIO.id, PROJECT_TAGS_SCENARIO.id]);
  const [initial] = React.useState<SubmitDraft>(() => structuredClone(editing ? fromAV(editing) : (setup ?? EMPTY_DRAFT)));
  const [draft, setDraft] = React.useState<SubmitDraft>(() => structuredClone(initial));
  /* A case's fill steps change the form: Next fills a field in, or the walk moves on once you have. */
  useCaseForm(draft, setDraft);
  /* AV · 02 Discard (Figma 1026:166776): the confirm before an AV is removed for good. */
  const [askDiscard, setAskDiscard] = React.useState(false);
  const { role } = useShellState();
  const { markDiscarded } = useNotifications();
  /* Admin · 08 (DS 6.8.0): a Project Manager editing an AV of a project they manage, with their rights. */
  const pmRights = useProjectManagerRights(editing);
  const initiator = !!editing && isInitiator(editing, VIEWER.name);
  /* Figma: Discard is there while the AV is a Draft or Pending, and on a new one not yet saved.
     Decided 10 Nov 2026: only for whoever raised it and the domain's admins. Admin · 08: discarding removes the AV, so a
     Project Manager needs Delete AVs, as for the ⋮'s Delete. */
  const canDiscard =
    !editing ||
    ((editing.status === "Draft" || editing.status === "Pending") &&
      (initiator || role === "admin" || !!pmRights?.[PROJECT_MANAGER_AV_RIGHTS.menu.delete]));
  const discard = () => {
    setAskDiscard(false);
    if (editing) {
      remove(editing.id);
      /* Decided 10 Nov 2026: whoever was told of it keeps the row, which now says it was discarded and opens nothing. */
      markDiscarded(editing.id, editing.title, "You", editing.project);
    }
    dismissAll();
    /* DS 2.0.0's recipe: "Draft discarded", naming the reference when there is one (a new AV has none yet). */
    /* The DS recipe says "Added Value VCP-1234 was discarded."; the quotes wait for its PR (toast checklist v3). */
    toast(discarded(editing?.ref, editing ? { description: `${quoted(editing.ref)} was discarded.` } : undefined));
    /* Figma goes to My Values (built 2 Dec 2026; the Dashboard until then). */
    router.push("/my-values");
  };
  /* Errors show from the first Submit (or Save as draft) on, and each clears as
     its field is fixed. Which one was pressed last decides which checks show. */
  const [attempted, setAttempted] = React.useState<"submit" | "draft">();
  /* Deliverables: Links, and Development's Video Links, each kept in its own list. */
  /* Each part's attached files (Figma's "Attached", "Editing Existing AV" 1026:166675): its paperclip opens the DS
     AttachmentsModal, whose Upload (or Save) changes them here, and saving the form keeps them. */
  const [describedFiles, setDescribedFiles] = React.useState<DescriptionFiles>(() => ({ ...editing?.descriptionFiles }));
  const [attachingTo, setAttachingTo] = React.useState<DescribedPart>();
  const attach = (part: DescribedPart, { files, removed }: Parameters<AttachmentsModalProps["onUpload"]>[0]) => {
    setDescribedFiles((all) => {
      const kept = (all[part] ?? []).filter((f) => !removed.some((r) => r.id === f.id));
      const ids = freeIds(kept, `${part}-file`, files.length);
      /* The prototype's upload, as the Deliverables card's: kept for the session under an address of its own. */
      const added = files.map((file, i): DeliverableFile => {
        const kind = fileKind(file);
        const src = URL.createObjectURL(file);
        return { id: ids[i], name: file.name, kind, src, thumb: kind === "image" ? src : undefined };
      });
      return { ...all, [part]: [...kept, ...added] };
    });
    setAttachingTo(undefined);
  };
  /* A new AV is Development's for now (the prototype's viewer is a developer). */
  const avDomain: AVDomain = editing?.domain ?? "development";
  /* AV · 08: the domains ticked in "Initiate to other Domains", and each one's copy. */
  const [initiate, setInitiate] = React.useState<string[]>([]);
  const [copies, setCopies] = React.useState<Record<string, Copy>>({});
  /* Each copy needs a title, on Submit and on Save as draft alike (both send it). */
  const withCopies = React.useCallback(
    (p: Problems, before: string) => {
      for (const d of initiate) {
        if (blank(copies[d]?.title ?? "")) {
          p.copies[d] = before === "submitting" ? EMPTY_FIELD : DRAFT_TITLE;
          p.toasts.push(
            missingInput("", "fill", {
              title: "Missing input in initiated Added Value",
              description: `Title in the ${domainName(d)} domain can’t be empty. Please fill it in before ${before}.`,
            }),
          );
        }
      }
      return p;
    },
    [initiate, copies],
  );
  /* V2 Flows (AV · 11, decided 2 Dec 2026): the initiator can choose a flow while the AV waits to be accepted; the
     Admin sees it in the accept dialog and decides. Only the AV's own domain's flows are offered. A part has no
     choice of its own: it goes through the flow its parent was accepted with. */
  /* AV · 12 (decided 3 Dec 2026): a flow can't be changed when editing. It is chosen while creating, a Draft
     included; after Submit only the Admin's accept dialog changes it, and the card shows it read-only (DS 4.3.0
     `locked`): proposed, or where the flow is now. */
  const onFlow = editing?.journey;
  const canChooseFlow = !onFlow && !editing?.parent && (!editing || editing.status === "Draft");
  const lockedFlow = !onFlow && editing && editing.status !== "Draft" && editing.flowChoice;
  /* Admin · 07 (DS 4.4.0): a flow through a domain where Flows is off, or that is inactive, can't take new AVs. */
  const { flows, unavailableDomains, projects, categories } = useSettings();
  const domainFlows = flowsOf(flows, domainName(avDomain));
  const [initialFlow] = React.useState<HandoffFlowChoiceValue>(() => initialHandoffFlowChoice(editing?.flowChoice));
  const [flow, setFlow] = React.useState<HandoffFlowChoiceValue>(initialFlow);
  const chosenFlow = flow.mode === "flow" ? domainFlows.find((f) => f.id === flow.flowId) : undefined;
  const flowMissing = canChooseFlow && flow.mode === "flow" && !handoffFlowChoiceComplete(flow, domainFlows, unavailableDomains);
  const problems = React.useMemo(() => {
    const p = withCopies(check(draft), "submitting");
    if (flowMissing) {
      p.flow = true;
      p.toasts.push(missingInput("Flow", "select"));
    }
    return p;
  }, [draft, withCopies, flowMissing]);
  const draftProblems = React.useMemo(() => withCopies(checkDraft(draft, !editing || editing.status === "Draft"), "saving a draft"), [draft, editing, withCopies]);
  /* Each blocked press, once its inline errors are on screen: bring the first
     one into view and put the cursor in it (Figma: "scroll to the highest
     missing field"; the DS's focusFirstInvalid). An assignee the card can't
     mark is reached by its banner and toast. */
  const [blockedPresses, setBlockedPresses] = React.useState(0);
  React.useEffect(() => {
    if (blockedPresses) focusFirstInvalid(document.querySelector("main"));
  }, [blockedPresses]);
  const shown = attempted === "submit" ? problems : attempted === "draft" ? draftProblems : undefined;
  /* Who's free over the AV's dates (DS DetailCard's Assignee availability): a busy or unavailable assignee's chip
     takes an amber or red edge and says so under it, and the list groups people by it. Development only, as
     capacity planning is (decided 13 Nov 2026). With no dates yet, the card says availability is unknown. */
  const { startDate, dueDate } = draft.details;
  const withAvailability = React.useCallback(
    <P extends { name: string }>(person: P) => {
      if (avDomain !== "development") return person;
      const clash = availabilityClash(person.name, startDate, dueDate);
      return clash ? { ...person, availability: clash.state, until: freeFrom(clash.to) } : { ...person, availability: "available" as const };
    },
    [avDomain, startDate, dueDate],
  );
  /* On the list to pick from, and on the picked chips: the card marks a chip from its own person. */
  const people = React.useMemo(() => SUBMIT_PEOPLE.map(withAvailability), [withAvailability]);
  const details = React.useMemo(
    () => ({ ...draft.details, assignees: draft.details.assignees?.map(withAvailability) }),
    [draft.details, withAvailability],
  );

  const setItem = (key: ListKey, i: number, value: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].map((v, j) => (j === i ? value : v)) }));

  /* DS 3.0.0 ("A problem is a set", docs/description-section.md): a problem, its solution and its acceptance
     criterion are one set. Only the Problems section adds and only a problem card removes, and both act on the
     whole set, so the lists never get out of step. (The desired outcome is still one field in the prototype.) */
  type Sets = Pick<SubmitDraft, "problems" | "solutions" | "deliverables">;
  const withSetAdded = <T extends Sets>(d: T): T => ({ ...d, problems: [...d.problems, ""], solutions: [...d.solutions, ""], deliverables: [...d.deliverables, ""] });
  const withSetRemoved = <T extends Sets>(d: T, i: number): T => ({
    ...d,
    problems: d.problems.filter((_, j) => j !== i),
    solutions: d.solutions.filter((_, j) => j !== i),
    deliverables: d.deliverables.filter((_, j) => j !== i),
  });
  /* Undo puts the set back in its place, keeping whatever was typed since. */
  const withSetRestored = <T extends Sets>(d: T, i: number, set: Record<keyof Sets, string | undefined>): T => {
    const put = (list: string[], v: string | undefined) => (v === undefined ? list : [...list.slice(0, i), v, ...list.slice(i)]);
    return { ...d, problems: put(d.problems, set.problems), solutions: put(d.solutions, set.solutions), deliverables: put(d.deliverables, set.deliverables) };
  };
  /* Never drop focus: once a set is removed, the problem that took its place (or Add problem when it was the
     last); once Undo puts it back, its problem. `where` names the section, `at` the card. */
  const focusTarget = React.useRef<{ where: string; at: number }>(undefined);
  const [focusTick, setFocusTick] = React.useState(0);
  const setFocusAfter = (target: { where: string; at: number }) => {
    focusTarget.current = target;
    setFocusTick((n) => n + 1);
  };
  React.useEffect(() => {
    const t = focusTarget.current;
    if (!t) return;
    focusTarget.current = undefined;
    const section = document.querySelector<HTMLElement>(`[data-case-step="${t.where}"]`);
    const fields = section?.querySelectorAll<HTMLElement>("textarea, input");
    const target = fields?.[t.at] ?? section?.querySelector<HTMLElement>("button[title^='Add']");
    target?.focus();
  }, [focusTick]);
  const removeSet = (i: number) => {
    const set = { problems: draft.problems[i], solutions: draft.solutions[i], deliverables: draft.deliverables[i] };
    setDraft((d) => withSetRemoved(d, i));
    setFocusAfter({ where: "problems", at: i });
    toast(
      undoDeletion("Problem set", () => {
        setDraft((d) => withSetRestored(d, i, set));
        setFocusAfter({ where: "problems", at: i });
      }),
    );
  };

  /* One press of Submit or Save as draft: its checks, its toasts. A new press
     replaces the last one's toasts rather than stacking on them. */
  const press = (kind: "submit" | "draft") => {
    const found = kind === "submit" ? problems : draftProblems;
    setAttempted(kind);
    dismissAll();
    if (!blocked(found)) return true;
    /* The DS recipes (missingInput, unavailableAssignee): critical, not announced, timed out, since the field errors
       stay; each names its field. */
    for (const options of found.toasts) toast(options);
    setBlockedPresses((n) => n + 1);
    return false;
  };

  /** What the form holds, as the AV's fields. */
  const content = () => ({
    /* Submit needs a title; a draft saved without one gets "Draft - <date and time>". */
    title: draft.title.trim() || untitledDraft(),
    urgency: draft.details.urgency ?? "Normal",
    type: draft.details.type ?? "Type 3",
    project: draft.details.project ?? "",
    category: draft.details.category ?? "",
    tags: [...(draft.details.tags ?? [])],
    /* Every initiator, all equal (decided 12 Nov 2026). With none left, whoever saves it is its initiator. */
    initiators: initiatorsOf(draft),
    assignees: (draft.details.assignees ?? []).map((a) => ({ name: a.name, points: a.points, role: a.description })),
    startDate: draft.details.startDate,
    dueDate: draft.details.dueDate,
    cycle: draft.details.cycle,
    capacityPoints: draft.details.capacityPoints,
    problems: draft.problems.filter((s) => !blank(s)),
    solutions: draft.solutions.filter((s) => !blank(s)),
    deliverables: draft.deliverables.filter((s) => !blank(s)),
    desiredOutcome: draft.desiredOutcome.trim(),
    /* No Deliverables card on an edit page (Figma's edit frames, AVPage's edit mode): its links and files are the work
       handed over, added from the AV's page, so the form keeps what the AV has. */
    links: (editing?.links ?? []).map((l) => ({ ...l })),
    videoLinks: editing?.videoLinks?.map((l) => ({ ...l })),
    files: [...(editing?.files ?? [])],
    descriptionFiles: describedFiles,
    /* AV · 11: the flow chosen here, kept as a proposal for the Admin. Whoever chose it first stays its chooser. A
       draft saved on "Send it through a flow" with none picked keeps none. */
    ...(canChooseFlow && {
      flowChoice: chosenFlow && {
        flowId: chosenFlow.id,
        name: chosenFlow.name,
        by: editing?.flowChoice?.flowId === chosenFlow.id ? editing.flowChoice.by : VIEWER.name,
      },
    }),
  });

  /** A new AV (Added Value Creation), in `status`. Undefined when the prototype has no free reference left. */
  const createAs = (status: "Pending" | "Draft") =>
    create({
      ...content(),
      domain: avDomain,
      status,
      dateInitiated: TODAY,
      history: [
        status === "Pending"
          ? { actor: VIEWER.name, from: "Draft", to: "Pending", when: "Just now" }
          : { actor: VIEWER.name, from: "Initial Creation", to: "Draft", when: "Just now" },
      ],
      comments: [],
      updatedAt: new Date().toISOString(),
      updatedLabel: "Just now",
    } satisfies Omit<AddedValue, "id" | "ref">);

  /* Decided 13 Nov 2026, as the live product does (it replaces 6 Nov's "the
     Dashboard opens"): a submitted AV lands on its own page, where its
     reference and its Pending status are, with a success toast. The toast has
     no Open it: this is the page it would open. (Figma draws no landing page.) */
  const submitted = (av: Pick<AddedValue, "id" | "ref">) => {
    router.push(`/added-values/${av.id}`);
    toast({ tone: "success", title: "Submitted", description: `${quoted(av.ref)} was submitted.` });
  };
  /* AV · 04: an edit that keeps the AV where it is, or moves it back, closes
     the form and opens the AV's page (inferred: Figma draws no landing page). */
  /* Back to the AV's page: the one behind this page when the AV page opened it, so the history doesn't keep the
     edit page between them (its back arrow would come back here); otherwise in this page's place. */
  const [openedFromAV] = React.useState(() => !!editing && cameFromAV(editing.id));
  React.useEffect(() => forgetEditOrigin, []);
  const returnToAV = (id: string) => (openedFromAV ? router.back() : router.replace(`/added-values/${id}`));
  const backToAV = (av: Pick<AddedValue, "id" | "ref">, title: string, description: string) => {
    returnToAV(av.id);
    toast({ tone: "success", title, description });
  };

  /* AV · 08: Submit, or Save as draft (decided 9 Nov 2026), initiates a copy
     in each ticked domain, "Initiated" there, with the description as it was edited for that domain.
     The original keeps its own status. */
  const initiated = (): Duplicate[] => [
    ...(editing?.duplicates ?? []),
    ...initiate.map((d) => {
      const copy = copies[d];
      return {
        domain: domainName(d),
        status: "Initiated",
        title: copy.title.trim(),
        problems: copy.problems.filter((s) => !blank(s)),
        solutions: copy.solutions.filter((s) => !blank(s)),
        deliverables: copy.deliverables.filter((s) => !blank(s)),
        desiredOutcome: copy.desiredOutcome.trim(),
      };
    }),
  ];

  const submit = () => {
    if (!press("submit")) return;
    if (!editing) {
      const av = createAs("Pending");
      return av ? submitted(av) : toast(NO_FREE_REFERENCE);
    }
    if (editing.status === "Draft") {
      moveTo(editing.id, "Pending", { ...content(), duplicates: initiated() });
      return submitted(editing);
    }
    update(editing.id, { ...content(), duplicates: initiated() });
    backToAV(editing, "Changes saved", `Changes to ${quoted(editing.ref)} were saved.`);
  };

  /* AV · 03: nothing is checked on a draft, the Title past Draft. A new draft closes the page and opens
     Drafts, where it waits until it's edited and submitted (inferred: Figma
     draws no landing page). */
  const saveDraft = () => {
    if (!press("draft")) return;
    if (!editing) {
      const av = createAs("Draft");
      if (!av) return toast(NO_FREE_REFERENCE);
      router.push("/drafts");
      toast({
        tone: "success",
        title: "Draft saved",
        description: `${quoted(av.ref)} was saved as a draft.`,
        actionLabel: "Open it",
        /* With an action, a toast times out only from 15 s (DS): VCP's toasts close on their own. */
        duration: MIN_ACTION_TOAST_DURATION,
        onAction: () => router.push(`/added-values/${av.id}`),
      });
      return;
    }
    /* Decided 9 Nov 2026: a Backlog AV comes back to Draft this way (Figma
       1090:27191, AV · 05); everywhere else Save as draft only saves the
       changes and the status stays. */
    if (editing.status === "Backlog") {
      moveTo(editing.id, "Draft", { ...content(), remarks: undefined, duplicates: initiated() });
      return backToAV(editing, "Moved to Draft", `${quoted(editing.ref)} was moved to Draft.`);
    }
    update(editing.id, { ...content(), duplicates: initiated() });
    backToAV(editing, "Changes saved", `Changes to ${quoted(editing.ref)} were saved.`);
  };

  /** Edits not saved yet: what the back arrow asks about. */
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initial) ||
    JSON.stringify(describedFiles) !== JSON.stringify({ ...editing?.descriptionFiles }) ||
    initiate.length > 0 ||
    JSON.stringify(flow) !== JSON.stringify(initialFlow);
  /* AV · 04, decided 9 Nov 2026: leaving with unsaved changes asks first, now however you leave (the back
     arrow, the rail, the browser's back, closing the tab), on a new one too. */
  const { leave, goBack, dialog: leaveDialog } = useLeaveGuard(dirty);

  /* AV · 08: one copy's description, as editable as the AV's own. */
  const setCopy = (d: string, change: Partial<Copy>) => setCopies((c) => ({ ...c, [d]: { ...c[d], ...change } }));
  /* A copy's description works in sets too: its Problems section adds one, its problem cards remove one. */
  const copySection = (d: string, key: ListKey, type: "problem" | "solution" | "deliverable", noun: string) => (
    <DescriptionSection
      type={type}
      onAdd={type === "problem" ? () => setCopies((c) => ({ ...c, [d]: withSetAdded(c[d]) })) : undefined}
      addLabel={`Add ${noun} to the ${domainName(d)} copy`}
      data-case-step={`copy-${d}-${key}`}
    >
      {copies[d][key].map((value, i) => (
        <DescriptionCard
          key={i}
          editing
          value={value}
          onChange={(v) => setCopy(d, { [key]: copies[d][key].map((x, j) => (j === i ? v : x)) })}
          onRemove={
            type === "problem" && copies[d].problems.length > 1
              ? () => {
                  setCopies((c) => ({ ...c, [d]: withSetRemoved(c[d], i) }));
                  setFocusAfter({ where: `copy-${d}-problems`, at: i });
                }
              : undefined
          }
          removeLabel={`Remove ${noun} ${i + 1} from the ${domainName(d)} copy`}
        />
      ))}
    </DescriptionSection>
  );

  const section = (key: ListKey, type: "problem" | "solution" | "deliverable", noun: string, part: string) => (
    <DescriptionSection
      type={type}
      onAdd={type === "problem" ? () => setDraft((d) => withSetAdded(d)) : undefined}
      addLabel={`Add ${noun}`}
      /* The paperclip: the DS AttachmentsModal, with the files already attached here. */
      onAttach={() => setAttachingTo(key)}
      attachLabel={`Attach files to ${part}`}
      attachments={<AttachedFiles files={describedFiles[key] ?? []} />}
      /* Where a guided case's step points: see src/scenarios/types.ts. */
      data-case-step={key}
    >
      {draft[key].map((value, i) => (
        <DescriptionCard
          key={i}
          editing
          value={value}
          onChange={(v) => setItem(key, i, v)}
          error={shown?.[key][i]}
          onRemove={type === "problem" && draft.problems.length > 1 ? () => removeSet(i) : undefined}
          removeLabel={`Remove ${noun} ${i + 1}`}
        />
      ))}
    </DescriptionSection>
  );

  const header = editing ? (
    /* Where a guided case's step points: see src/scenarios/types.ts. */
    <div data-case-step="back">
      <PageTitle
        title={`Edit ${editing.ref}`}
        onBack={() => leave(() => returnToAV(editing.id))}
        backLabel={`Back to ${editing.ref}`}
      />
    </div>
  ) : (
    <div data-case-step="back">
      <PageTitle title="Added Value Creation" onBack={() => leave(goBack)} backLabel="Back" />
    </div>
  );

  return (
    <Screen active="" header={header}>
      <div className="grid gap-4 lg:grid-cols-3">
        <div data-case-step="form" className="flex flex-col gap-4 lg:col-span-2">
          {/* DS 2.0.0: the title card's Editing state is the Title field (Figma's DescriptionCardTitle). */}
          <div data-case-step="title">
            <DescriptionCardTitle
              editing
              title={draft.title}
              onChange={(title) => setDraft((d) => ({ ...d, title }))}
              error={shown?.title}
            />
          </div>
          {section("problems", "problem", "problem", "Problems")}
          {section("solutions", "solution", "solution", "Solution")}
          {section("deliverables", "deliverable", "acceptance criterion", "Acceptance Criteria / Deliverables")}
          <DescriptionSection type="desired-outcome" data-case-step="desired-outcome">
            <DescriptionCard
              editing
              value={draft.desiredOutcome}
              onChange={(v) => setDraft((d) => ({ ...d, desiredOutcome: v }))}
              error={shown?.desiredOutcome}
            />
          </DescriptionSection>
          {/* No Status History on an edit page: it is for reading only, like Comments (DS 2.0.0, the design lead's call;
              Figma's edit frames draw it closed). */}
          {/* AV · 08 Initiate to another domain (Figma 1141:138917): tick a domain,
              its copy appears; Submit initiates it there. */}
          {editing && (
            <div data-case-step="duplicate">
              <InitiateToOtherDomain
                options={DOMAINS.filter((d) => d.value !== avDomain).map((d) => ({
                  value: d.value,
                  name: d.name,
                  /* Already initiated there: it can't go twice. */
                  disabled: editing.duplicates?.some((x) => x.domain === d.name),
                  /* Admin · 06 (DS 6.1.0, decided 8 Dec 2026, Figma 12d): an inactive domain stays listed, greyed, with
                     Inactive beside it, and can't be ticked. Copies sent there before wait for it. */
                  status: unavailableDomains[d.name] === "inactive" ? ("inactive" as const) : undefined,
                }))}
                value={initiate}
                onChange={(value, change) => {
                  setInitiate(value);
                  if (change.checked && !copies[change.value]) setCopies((c) => ({ ...c, [change.value]: copyOf(draft) }));
                }}
              />
            </div>
          )}
          {initiate.map((d) => (
            <section
              key={d}
              data-case-step={`copy-${d}`}
              aria-labelledby={`copy-${d}-heading`}
              className="overflow-hidden rounded-md border border-stroke-default"
            >
              <h2 id={`copy-${d}-heading`} className="bg-surface-neutral-subtle px-4 py-2 text-center text-body-md-semibold text-text-primary">
                The copy in {domainName(d)} domain
              </h2>
              <div className="flex flex-col gap-4 p-4">
                <section className="rounded-md bg-surface-elevated p-6">
                  <Field label="Title" error={shown?.copies[d]}>
                    <Input fullWidth value={copies[d].title} onChange={(e) => setCopy(d, { title: e.target.value })} />
                  </Field>
                </section>
                {copySection(d, "problems", "problem", "problem")}
                {copySection(d, "solutions", "solution", "solution")}
                {copySection(d, "deliverables", "deliverable", "acceptance criterion")}
                <DescriptionSection type="desired-outcome">
                  <DescriptionCard editing value={copies[d].desiredOutcome} onChange={(v) => setCopy(d, { desiredOutcome: v })} />
                </DescriptionSection>
              </div>
            </section>
          ))}
          {/* AV · 11 (DS HandoffFlowChoice, the AV form's card): under "Initiate to other Domains" and its copies. A copy goes
              to each domain at once; a flow sends this AV through domains in turn. */}
          {lockedFlow && (
            <div data-case-step="flow">
              <HandoffFlowChoice
                variant="card"
                domain={domainName(avDomain)}
                flows={domainFlows}
                value={flow}
                onChange={setFlow}
                locked={{
                  name: lockedFlow.name,
                  steps: flows.find((f) => f.id === lockedFlow.flowId)?.steps ?? [],
                  state: "proposed",
                  /* The AV's own step is selected, at its status: Pending, or Backlog/Rejected before acceptance. */
                  status: editing?.status,
                }}
              />
            </div>
          )}
          {onFlow &&
            editing &&
            (() => {
              /* The same card as on the AV page (flowCard): the step the flow is at, that step's AV's status, and Paused
                 on every AV of the flow while that step is in the Backlog. */
              const card = flowCard(editing, onFlow, get);
              return (
                <div data-case-step="flow">
                  <HandoffFlowChoice
                    variant="card"
                    domain={domainName(avDomain)}
                    flows={domainFlows}
                    value={flow}
                    onChange={setFlow}
                    locked={{
                      name: onFlow.flowName,
                      steps: onFlow.visits.map((v) => v.domain),
                      at: onFlow.at,
                      status: card.status,
                      state: card.state,
                    }}
                  />
                </div>
              );
            })()}
          {canChooseFlow && (
            <div data-case-step="flow">
              <HandoffFlowChoice
                variant="card"
                domain={domainName(avDomain)}
                flows={domainFlows}
                value={flow}
                onChange={setFlow}
                showRequired={!!shown?.flow}
                unavailableDomains={unavailableDomains}
                /* The DS default, which holds wherever the route starts (decided 7 Dec 2026), and what the Admin can do. */
                flowHint="The flow’s domains work on it, one after another. The Admin sees your choice when accepting it, and can change it."
              />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <div data-case-step="details">
            <DetailCard
              type="editing"
              value={details}
              /* The availability is worked out each time from the dates: it isn't kept on the draft. */
              onChange={(next: DetailCardValue) =>
                setDraft((d) => ({
                  ...d,
                  details: { ...next, assignees: next.assignees?.map(withoutAvailability) },
                }))
              }
              options={{
                people,
                cycles: CYCLE_OPTIONS,
                /* AV VCP-14316: the Super Admin's Projects and Categories (the same in every domain), and the domain's own tags. */
                projects: projects.map((p) => p.label),
                categories: categories.map((c) => c.label),
                tags: tagOptions(avDomain),
              }}
              errors={shown?.details}
              /* AV · 10 (DS #333): a part takes these from its parent, so they're
                 locked on its edit page, as Figma 1404:132644 greys them. */
              readOnly={[
                ...(editing?.parent ? (["project", "tags", "type", "urgency"] as const) : []),
                /* Admin · 08: on an AV they didn't raise, a Project Manager moves it into a cycle only with Move AVs into a
                   cycle (DS PROJECT_MANAGER_AV_RIGHTS.page.cycle). */
                ...(pmRights && !initiator && !pmRights[PROJECT_MANAGER_AV_RIGHTS.page.cycle] ? (["cycle"] as const) : []),
              ]}
              /* Admin · 08 (DS 6.9.0; decided in the reviews of #108 and DS #581, Figma Note · 12): without Assign and remove people,
                 on an AV they didn't raise, a Project Manager's Assignee is locked: the + dimmed with its own words, and the chips
                 with no pencil and no ✕. Left out, it follows the AV (an initiated AV locks adding). */
              lockAssignees={
                pmRights && !initiator && !pmRights[PROJECT_MANAGER_AV_RIGHTS.page.assignees] ? PROJECT_MANAGER_ASSIGNEES_LOCKED : undefined
              }
            />
          </div>
          <div data-case-step="actions" className="flex justify-end gap-3">
            {/* AV · 02: Discard, in red text (DS critical-tertiary), while the AV is a Draft or Pending. */}
            {canDiscard && (
              <Button variant="critical-tertiary" onClick={() => setAskDiscard(true)}>
                Discard
              </Button>
            )}
            <Button variant="secondary" onClick={saveDraft}>
              Save as draft
            </Button>
            <Button onClick={submit}>Submit</Button>
          </div>
        </div>
      </div>
      {/* AV · 02: the plain confirm question (DS 2.0.0's ConfirmModal with the discardAV recipe, Figma's copy). */}
      <ConfirmModal open={askDiscard} onClose={() => setAskDiscard(false)} onConfirm={discard} {...confirmations.discardAV()} />
      <AttachmentsModal
        open={attachingTo !== undefined}
        onClose={() => setAttachingTo(undefined)}
        attachments={attachingTo ? (describedFiles[attachingTo] ?? []) : []}
        onUpload={(change) => attachingTo && attach(attachingTo, change)}
      />
      {/* Leaving with unsaved changes: DS ConfirmModal, confirmations.leavePage(). */}
      {leaveDialog}
    </Screen>
  );
}
