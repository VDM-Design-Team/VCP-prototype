"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AcceptPendingAVModal,
  PROJECT_MANAGER_AV_RIGHTS,
  type AVProgressionRole,
  type AVTransition,
  backloggedBanner,
  Banner,
  ChildPartModal,
  CommentSection,
  ConfirmDeleteAVModal,
  DeliverablesCard,
  DescriptionCard,
  DescriptionCardTitle,
  DescriptionSection,
  DetailCard,
  DetailCardMenu,
  EmptyState,
  fileKind,
  HandoffFlowJourney,
  HANDOFF_REJECTION_REASONS,
  HandoffAVModal,
  Icon,
  MIN_ACTION_TOAST_DURATION,
  MoveToBacklogModal,
  MultipartParentChip,
  MultipartSection,
  PageTitle,
  PENDING_REJECTION_REASONS,
  rejectedBanner,
  inactiveDomainBanner,
  RejectPendingAVModal,
  RemoveFromHandoffFlowModal,
  removedFromHandoffFlow,
  ReviewAVModal,
  StatusHistory,
  StatusProgression,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { AttachedFiles } from "@/components/attached-files";
import { openingEditFrom } from "@/components/edit-return";
import { useShellState } from "@/components/shell-state";
import { actsAsUser } from "@/components/roles";
import { useSettings } from "@/components/settings-store";
import {
  domainName,
  domainsWithAVs,
  flowCard,
  flowsOf,
  followsFlow,
  journeyAVs,
  liveFlow,
  nextStep,
  runsAVs,
  shareJourney,
  startJourney,
  startsElsewhere,
  withOwnVisit,
} from "@/data/flows";
import { MEMBERS, forViewer } from "@/components/comments";
import { NO_FREE_REFERENCE, useAddedValues } from "@/components/av-store";
import { useFlowMoves } from "@/components/flow-moves";
import { quoted } from "@/components/toast-copy";
import { TODAY } from "@/data/gantt";
import { CHAINS, CYCLE_OPTIONS, VIEWER, daysOverdue, isInitiator, stageLabel, type AddedValue } from "@/data/added-values";
import { useProjectManagerRights } from "@/components/project-manager";

type Dialog = "accept" | "reject" | "handoff" | "review" | "delete" | "backlog" | "remove-from-flow" | "add-part" | "rename-part" | null;

/* Decided 6 Nov 2026 (DS #272): the Multipart info glyph's words. */
const MULTIPART_HINT =
  "This Added Value is split into parts. Each part is tracked on its own; the Added Value is done when every part is completed.";
/** A part's default title, Figma's "(3/3) Parent AV Title" (ChildPartModal: a blank title means this). */
const defaultPartTitle = (position: number, total: number, parentTitle: string) => `(${position}/${total}) ${parentTitle}`;


/**
 * What an AV leaves behind when an admin moves it back before acceptance
 * (Draft, Pending or the Backlog) from the ⋮ menu: the reason it was rejected
 * or parked, the day it was accepted and what was handed off. Its plan
 * (assignees, dates, points) stays. Since 13 Nov 2026 the menu offers these
 * moves on a Rejected AV and on one that is accepted, in progress or in Review.
 */
const BEFORE_ACCEPTANCE = { remarks: undefined, rejection: undefined, dateAccepted: undefined, handoff: undefined } as const;

/** "05-11-2026" — the handoff dialog's date format. */
const ddmmyyyy = (iso: string) => iso.split("-").reverse().join("-");
/* Ids for new deliverables, after the ones there (a count alone can repeat one after a removal). */
const newIds = (taken: readonly { id: string }[], prefix: string, count: number) => {
  const used = new Set(taken.map((t) => t.id));
  const ids: string[] = [];
  for (let n = taken.length + 1; ids.length < count; n += 1) if (!used.has(`${prefix}-${n}`)) ids.push(`${prefix}-${n}`);
  return ids;
};
/* The statuses an AV reaches once it has been accepted. */
const ACCEPTED: readonly string[] = ["Accepted", "In Progress", "Review", "Completed", "Reopened"];

/** A toast's detail for a reason picked in a dialog ("Reason: Duplicate."), or none. */
const reasonLine = (label?: string) => (label ? `Reason: ${label}.` : undefined);

/** Who the viewer is to this AV, as the status buttons need it. */
function headerRole(av: AddedValue, admin: boolean): AVProgressionRole | undefined {
  if (admin) return "admin";
  const assignee = av.assignees.some((a) => a.name === VIEWER.name);
  const initiator = isInitiator(av, VIEWER.name);
  if (assignee && initiator) return "assignee-initiator";
  if (assignee) return "assignee";
  if (initiator) return "initiator";
  return undefined;
}

/**
 * An Added Value's page. Figma "AV Page: Viewing AVs" (153:13170): the page
 * title (`PageTitle size="sm"`: the ID, the status buttons for who is looking
 * and the ⋮ menu), then the title
 * card and the description on the left, the details and deliverables on the
 * right. The status buttons open the design system's dialogs — accept,
 * reject, hand off, review — and the AV moves when they are answered.
 */

export function AVScreen({ id }: { id: string }) {
  const router = useRouter();
  const { role } = useShellState();
  /* AV · 11: the flows an AV can be accepted onto. Which AVs use each is worked out on the Flows page, from the AVs.
     Admin · 07: the domains where Flows is off or that are inactive, as a case set them. */
  const { flows, unavailableDomains } = useSettings();
  const { get, addComment, react, remove, update, createMany } = useAddedValues();
  /* AV · 11: what a move does to the AV's flow (a stopped flow goes on again when the AV is reopened; Reject stops it; the
     last step's review completes it), shared with the bulk actions (decided 7 Dec 2026, card 3). */
  const flowMoves = useFlowMoves();
  /* AV · 10: the part being renamed. */
  const [renaming, setRenaming] = React.useState<string>();
  const moveTo: typeof flowMoves.moveTo = (...args) => {
    flowMoves.moveTo(...args);
    setMoved((n) => n + 1);
  };
  const { toast } = useToast();
  const [dialog, setDialog] = React.useState<Dialog>(null);
  const [multipart, setMultipart] = React.useState(false);
  const [domainOption, setDomainOption] = React.useState(false);
  const headerRef = React.useRef<HTMLElement>(null);
  /* Set as a delete navigates away, so the page doesn't flash "not found" on the way out. */
  const [leaving, setLeaving] = React.useState(false);
  /* Bumped after every status move. The button that started a move — or the
     dialog's trigger — is gone once the AV moves, so focus would fall to the
     page. It goes to the header's last button instead: the next move, or the
     ⋮ menu when there is none. */
  const [moved, setMoved] = React.useState(0);
  React.useEffect(() => {
    if (!moved) return;
    /* After the dialog has tried to hand focus back to its vanished trigger. */
    const t = window.setTimeout(() => {
      const buttons = headerRef.current?.querySelectorAll<HTMLButtonElement>("button");
      buttons?.[buttons.length - 1]?.focus();
    });
    return () => window.clearTimeout(t);
  }, [moved]);
  const av = get(id);
  const pmRights = useProjectManagerRights(av);

  if (!av) {
    if (leaving) return null;
    return (
      <Screen active="" header={<PageTitle title="Added Value not found" />}>
        <div className="flex flex-1 items-center justify-center py-16">
          <EmptyState
            headingLevel={2}
            icon={<Icon name="file" size="lg" />}
            title="This Added Value isn't here"
            description="It may have been deleted. Reload the prototype to start from the sample data again."
          />
        </div>
      </Screen>
    );
  }

  /* Admin · 08 (DS 6.8.0, decided 9 Dec 2026, Figma Note · 12): on an AV of a project they manage, a Project Manager gets
     the Admin page with only what their rights allow (`PROJECT_MANAGER_AV_RIGHTS`); every other AV opens as for a User. What
     they have as its initiator or assignee (`as`) stays theirs whatever the rights. */
  const admin = !actsAsUser(role) || !!pmRights;
  const own = headerRole(av, false);
  const pm = pmRights ? { rights: pmRights, as: own === "admin" ? undefined : own } : undefined;
  /* The page's own controls follow the same list: an Admin may always, a Project Manager where the right is on. */
  const may = (control: keyof typeof PROJECT_MANAGER_AV_RIGHTS.page) => !pm || pm.rights[PROJECT_MANAGER_AV_RIGHTS.page[control]];
  const viewer = headerRole(av, admin);
  /* AV · 12 (FigJam, approved 3 Dec 2026): a step of a flow goes through only the stages the flow kept for it (the flow
     editor's Customize, Admin · 05), so the status buttons skip the ones it left out. */
  const onFlow = av.journey?.viewed !== undefined ? flows.find((f) => f.id === av.journey!.flowId) : undefined;
  const leftOut = ((av.journey?.viewed !== undefined && onFlow?.skip?.[av.journey.viewed]) || []) as readonly string[];
  const chain = CHAINS[av.domain].filter((s) => !leftOut.includes(s.label));
  const nextAt = nextStep(av.journey);
  const handoffNext =
    av.journey && nextAt !== undefined
      ? { domain: av.journey.visits[nextAt].domain, reason: unavailableDomains[av.journey.visits[nextAt].domain] }
      : undefined;
  const close = () => {
    /* A dialog opened from the ⋮ menu: its menu item is gone, so focus goes
       back to the ⋮ button rather than falling to the page. */
    const fromMenu = dialog === "backlog" || dialog === "delete" || dialog === "remove-from-flow";
    setDialog(null);
    if (fromMenu)
      window.setTimeout(() => headerRef.current?.querySelector<HTMLElement>('[data-case-step="av-menu"] button')?.focus());
  };
  const archiveToast = (title: string, archive: string, description?: string) =>
    toast({
      tone: "success",
      title,
      description,
      actionLabel: "Open the archive",
      /* With an action, a toast times out only from 15 s (DS): VCP's toasts close on their own. */
      duration: MIN_ACTION_TOAST_DURATION,
      onAction: () => router.push(`/archive/${archive}`),
    });

  const onTransition = (t: AVTransition) => {
    if (t.kind === "accept") setDialog(av.status === "Review" ? "review" : "accept");
    else if (t.kind === "reject") setDialog(av.status === "Review" ? "review" : "reject");
    else if (t.kind === "handoff") setDialog("handoff");
    else if ((t.kind === "move" || t.kind === "return") && t.to) {
      /* `to` is a chain step's id or a spine status; say it by name. */
      const name = chain.find((s) => s.id === t.to)?.label ?? t.to;
      moveTo(av.id, t.to);
      toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} ${t.kind === "return" ? "moved back" : "moved"} to ${name}.` });
    }
  };

  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push(admin ? "/manage" : "/assigned");
  };

  const rejection = av.rejection && PENDING_REJECTION_REASONS.find((r) => r.value === av.rejection!.reason);
  /* AV · 11: only the flows assigned to the AV's own domain are offered, wherever their routes start (DS 4.0.0). */
  const ownDomain = domainName(av.domain);
  /* Admin · 06 (DS 6.1.0, decided 8 Dec 2026, Figma 12c): a Super Admin opening an AV of an inactive domain only looks. A
     banner says so; no status buttons, no ⋮, no comment box, and the Deliverables can't be changed. */
  const lookOnly = role === "super-admin" && unavailableDomains[ownDomain] === "inactive";
  const domainFlows = flowsOf(flows, ownDomain);
  /* The flow the initiator chose, while the AV waits to be accepted. One deleted since isn't shown: the accept dialog
     says it has gone. */
  const proposedFlow = !av.journey && av.flowChoice ? domainFlows.find((f) => f.id === av.flowChoice!.flowId) : undefined;
  /* Admin · 08: what a Project Manager who may not choose the flow accepts it onto: the proposal, while every domain on it can take AVs. */
  const asProposed = proposedFlow && !proposedFlow.steps.some((d) => unavailableDomains[d]) ? proposedFlow.id : undefined;
  /* AV · 11 (DS 4.0.0, decided 2 Dec 2026): accepted onto a flow whose route starts at another domain, it is copied to
     the Start domain and tracks the flow from outside it (`useFlowMoves`). */
  const { sendToStart } = flowMoves;

  return (
    <Screen
      active=""
      header={
        <PageTitle
          ref={headerRef}
          size="sm"
          title={av.ref}
          onBack={back}
          backLabel="Back to the list"
          actions={
            <>
              {/* A draft's page has no status buttons (Figma 1331:26533): it's
                  submitted from its edit page (AV · 04). Neither has an AV that follows its flow from outside the route
                  while the flow is under way (Figma 09, decided 7 Dec 2026): the flow's steps move it, and it is
                  Completed with the flow. Its ⋮ stays. */}
              {viewer && !lookOnly && av.status !== "Draft" && !followsFlow(av) && (
                <StatusProgression
                  role={viewer}
                  {...(av.step ? { step: av.step } : { status: av.status })}
                  chain={chain}
                  projectManager={pm}
                  onTransition={onTransition}
                />
              )}
              {/* The ⋮ menu comes after the buttons (DS 3.0.0). Where a guided case's step points: see src/scenarios/types.ts.
                  `empty:hidden`: with no menu (a User who didn't raise the AV) the empty box would add the row's gap. */}
              {!lookOnly && (
                <div data-case-step="av-menu" className="flex empty:hidden">
                  <DetailCardMenu
                    role={admin ? "admin" : "user"}
                    /* DS 6.5.0 (Figma 2425:9170, approved 9 Dec 2026): a User who didn't raise the AV gets no Edit,
                       no Delete and no Move to Backlog, so no ⋮ at all, as the Kanban card's menu (K12). */
                    initiator={isInitiator(av, VIEWER.name)}
                    /* Admin · 08: each item follows a Project Manager's right; an initiator's own stay theirs. */
                    projectManager={pm && { rights: pm.rights }}
                    status={av.status}
                    /* Decided 9 Nov 2026: the same edit page at every status (AV · 04). */
                    onEdit={() => {
                      openingEditFrom(av.id);
                      router.push(`/added-values/${av.id}/edit`);
                    }}
                    onDelete={() => setDialog("delete")}
                    /* `DetailCardMenu` owns which moves a role and a status get. Decided
                       13 Nov 2026: an admin also gets them on a Rejected AV (Backlog,
                       Pending, Draft) and on one that is accepted, on a domain step or in
                       Review (Backlog, Draft). Every move is the same whatever it leaves. */
                    /* AV · 05: the Feedback dialog first. */
                    onMoveToBacklog={() => setDialog("backlog")}
                    onMoveToDraft={() => {
                      moveTo(av.id, "Draft", BEFORE_ACCEPTANCE);
                      toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} moved back to Draft.` });
                    }}
                    onMoveToPending={() => {
                      moveTo(av.id, "Pending", BEFORE_ACCEPTANCE);
                      toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} moved to Pending.` });
                    }}
                    /* Admin · 07 (DS 4.4.0, decided 7 Dec 2026): Remove from flow, on the flow's own domain's AV of it,
                       while the flow is proposed or under way. The menu gives it to admins only, never on a Draft. */
                    flow={liveFlow(av)}
                    onRemoveFromFlow={() => setDialog("remove-from-flow")}
                  />
                </div>
              )}
            </>
          }
        />
      }
    >
      <div className="grid grid-cols-3 items-start gap-4 py-6">
        {/* About the page, not the AV: across both columns, as AVPage's `notice` (DS 6.1.0). */}
        {lookOnly && (
          <div data-case-step="look-only" className="col-span-3">
            <Banner {...inactiveDomainBanner({ domain: ownDomain })} />
          </div>
        )}
        <div className="col-span-2 flex min-w-0 flex-col gap-4">
          {/* The headlines are DS 2.0.0's (rejectedBanner, backloggedBanner; decided 17 Nov 2026), not Figma's
              "This Task was rejected" and "Remarks". */}
          {av.status === "Rejected" && (
            <Banner
              {...rejectedBanner({
                message: `${rejection?.label ?? "No reason was given"}${av.rejection?.detail ? `: ${av.rejection.detail}` : ""}`,
              })}
            />
          )}
          {/* Figma (1090:27191): a backlogged AV shows why. Feedback is required since 13 Nov 2026, so there always is one. */}
          {av.status === "Backlog" && av.remarks && (
            <div data-case-step="remarks">
              <Banner {...backloggedBanner({ message: av.remarks })} />
            </div>
          )}
          {/* AV · 08 (Figma 1144:46613): a copy rejected or backlogged in its own
              domain says so on the original, whose own status stays. */}
          {av.duplicates?.map((d) =>
            d.status === "Rejected" ? (
              <Banner key={d.domain} {...rejectedBanner({ message: d.rejection ?? "No reason was given", domain: d.domain })} />
            ) : d.status === "Backlog" ? (
              <Banner key={d.domain} {...backloggedBanner({ message: d.remarks ?? "No feedback was given", domain: d.domain })} />
            ) : null,
          )}
          {/* AV · 10: a part links back to its parent (DS #275's chip). */}
          {av.parent && get(av.parent) && (
            <div data-case-step="parent">
              <MultipartParentChip parentRef={get(av.parent)!.ref} onOpen={() => router.push(`/added-values/${av.parent}`)} />
            </div>
          )}
          <DescriptionCardTitle reference={av.ref} title={av.title} />
          {/* AV · 10: a multipart AV's parts (DS #272), each its own AV, at the top, under the title (the AV 10 review). Add Part
              and renaming are for editors (decided 6 Nov 2026): an admin or the initiator. Admin · 08: a Project Manager who
              didn't raise it, with Edit any of the project's AVs on. */}
          {av.parts && av.parts.length > 0 && (
            <div data-case-step="multipart">
              <MultipartSection
                hint={MULTIPART_HINT}
                parts={av.parts
                  .map((id) => get(id))
                  .filter((p): p is AddedValue => !!p)
                  .map((p) => ({
                    id: p.id,
                    title: p.title,
                    assignee: p.assignees[0] ? { name: p.assignees[0].name } : undefined,
                    capacityPoints: p.capacityPoints,
                    dueDate: p.dueDate,
                    ...(p.step ? { customStatus: stageLabel(p) } : { status: p.status }),
                  }))}
                onOpenPart={(part) => router.push(`/added-values/${part.id}`)}
                {...((admin && may("parts")) || isInitiator(av, VIEWER.name)
                  ? {
                      onEditPartTitle: (part: { id: string | number }) => {
                        setRenaming(String(part.id));
                        setDialog("rename-part");
                      },
                      onAddPart: () => setDialog("add-part"),
                    }
                  : {})}
              />
            </div>
          )}
          {av.problems.length > 0 && (
            <DescriptionSection type="problem" data-case-step="multipart-source" attachments={av.descriptionFiles?.problems?.length ? <AttachedFiles files={av.descriptionFiles.problems} /> : undefined}>
              {av.problems.map((p) => (
                <DescriptionCard key={p}>{p}</DescriptionCard>
              ))}
            </DescriptionSection>
          )}
          {av.solutions.length > 0 && (
            <DescriptionSection type="solution" attachments={av.descriptionFiles?.solutions?.length ? <AttachedFiles files={av.descriptionFiles.solutions} /> : undefined}>
              {av.solutions.map((s) => (
                <DescriptionCard key={s}>{s}</DescriptionCard>
              ))}
            </DescriptionSection>
          )}
          {av.deliverables.length > 0 && (
            <DescriptionSection type="deliverable" attachments={av.descriptionFiles?.deliverables?.length ? <AttachedFiles files={av.descriptionFiles.deliverables} /> : undefined}>
              {av.deliverables.map((d) => (
                <DescriptionCard key={d}>{d}</DescriptionCard>
              ))}
            </DescriptionSection>
          )}
          {/* A draft can leave any of these blank: a section with nothing in it isn't drawn. */}
          {av.desiredOutcome && (
            <DescriptionSection type="desired-outcome">
              <DescriptionCard>{av.desiredOutcome}</DescriptionCard>
            </DescriptionSection>
          )}
          <StatusHistory headingLevel={2} entries={av.history} />
          {/* Where a guided case's step points (Activity · 01): see src/scenarios/types.ts. */}
          <div data-case-step="comments">
            <CommentSection
              /* Figma 12c: read, never written, while the domain is inactive (DS 6.1.0). */
              readOnly={lookOnly}
              currentUser={VIEWER}
              members={MEMBERS}
              comments={forViewer(av.comments)}
              /* Activity · 01: the reaction row (Figma 634:68928). A pick and a pill toggle are the same thing:
                 yours is added, or taken back (Figma's "Removing Your Reaction", from a pill or the popover). */
              onReact={(id, emoji) => react(av.id, id, emoji)}
              onAddComment={(body) =>
                addComment(av.id, {
                  id: `c-${Date.now()}`,
                  author: VIEWER,
                  time: "Just now",
                  createdAt: new Date().toISOString(),
                  body,
                })
              }
            />
          </div>
        </div>

        <div className="col-span-1 flex min-w-0 flex-col gap-4">
          {/* Initiated to other domains (AV · 08): Figma's "Viewing Initiated AV"
              uses the initiated card ("Initiated to"), with each copy's domain and status. */}
          <div data-case-step="details">
            <DetailCard
              type={av.duplicates?.length ? "initiated" : "viewing"}
              domain={av.domain}
              value={{
                initiators: av.initiators.map((name) => ({ name })),
                /* An empty list would still draw the Assignee heading. Each one's role is under their name. */
                assignees: av.assignees.length
                  ? av.assignees.map(({ name, points, role }) => ({ name, points, description: role }))
                  : undefined,
                startDate: av.startDate,
                dueDate: av.dueDate,
                cycle: av.cycle,
                status: stageLabel(av),
                urgency: av.urgency,
                type: av.type,
                project: av.project || undefined,
                category: av.category || undefined,
                tags: av.tags,
                capacityPoints: av.capacityPoints,
                dateInitiated: av.dateInitiated,
                dateAccepted: av.dateAccepted,
                initiatedTo: av.duplicates?.map(({ domain, status }) => ({ domain, status })),
              }}
              options={{ cycles: CYCLE_OPTIONS }}
            />
          </div>
          {/* AV · 11 (DS HandoffFlowJourney): an AV on a flow, under its details. The Flow card redesign (DS #506, FigJam AV · 12,
              approved 3 Dec 2026): the route as steps, the one the flow is at selected, its AV's status in a tooltip on hover and focus. The
              same card on every AV of the flow, and the steps are plain, not links. */}
          {av.journey &&
            (() => {
              const card = flowCard(av, av.journey, get);
              return (
                <div data-case-step="journey">
                  <HandoffFlowJourney
                    flowName={av.journey.flowName}
                    visits={card.visits}
                    activeId={card.activeId}
                    flowStatus={card.state}
                    /* Admin · 07: at an inactive domain, a line says the flow waits there. */
                    unavailableDomains={unavailableDomains}
                  />
                </div>
              );
            })()}
          {/* AV · 11 (DS 3.6.0, decided 2 Dec 2026): before it is accepted, the flow its initiator chose, so the page says
              so and the Admin sees it before pressing Accept. `domain` (DS 4.1.0): this AV's Admin decides, even when the
              route starts at another domain, and its own step is selected. AV · 12 (DS 4.3.0, decided 3 Dec 2026):
              a Draft's flow is only chosen; moved to the Backlog or rejected before it was accepted, it stays proposed. */}
          {proposedFlow && av.flowChoice && (
            <div data-case-step="proposed-flow">
              <HandoffFlowJourney
                flowName={proposedFlow.name}
                visits={proposedFlow.steps.map((domain, i) => ({ id: String(i + 1), domain }))}
                flowStatus={
                  av.status === "Draft" ? "chosen" : av.status === "Backlog" ? "proposed-backlog" : av.status === "Rejected" ? "proposed-rejected" : "proposed"
                }
                /* Before it starts, the AV's own domain's step is selected, at its own status (decided 3 Dec 2026). */
                domain={ownDomain}
              />
            </div>
          )}
          {/* The Deliverables card: the work handed over. Only once the AV has been accepted (a Backlog AV, only if it was),
              and only here, never on the edit page. Its assignees add and change it; everyone else reads it. */}
          {(ACCEPTED.includes(av.status) || (av.status === "Backlog" && (!!av.dateAccepted || av.history.some((h) => h.to === "Accepted")))) &&
            (!lookOnly && av.assignees.some((a) => a.name === VIEWER.name) ? (
              <DeliverablesCard
                data-case-step="deliverables"
                domain={av.domain}
                mode="edit"
                /* DS: removing a link or a file asks first. */
                confirmRemove
                links={av.links}
                videoLinks={av.videoLinks}
                files={av.files}
                onAddLinks={(section, added) => {
                  const list = (section === "video" ? av.videoLinks : av.links) ?? [];
                  const ids = newIds(list, section === "video" ? "video" : "link", added.length);
                  const next = [...list, ...added.map((l, i) => ({ ...l, id: ids[i], domain: av.domain }))];
                  update(av.id, section === "video" ? { videoLinks: next } : { links: next });
                }}
                onEditLink={(section, linkId, edited) => {
                  const list = (section === "video" ? av.videoLinks : av.links) ?? [];
                  const next = list.map((l) => (l.id === linkId ? { ...l, title: edited.title, url: edited.url } : l));
                  update(av.id, section === "video" ? { videoLinks: next } : { links: next });
                }}
                onRemoveLink={(section, linkId) => {
                  const list = (section === "video" ? av.videoLinks : av.links) ?? [];
                  const next = list.filter((l) => l.id !== linkId);
                  update(av.id, section === "video" ? { videoLinks: next } : { links: next });
                }}
                /* The prototype's upload: each file is kept for the session under an address of its own. */
                onFiles={(picked) => {
                  const ids = newIds(av.files, "f", picked.length);
                  const added = picked.map((file, i) => {
                    const kind = fileKind(file);
                    const src = URL.createObjectURL(file);
                    return { id: ids[i], name: file.name, kind, src, thumb: kind === "image" ? src : undefined, domain: av.domain };
                  });
                  update(av.id, { files: [...av.files, ...added] });
                }}
                onRemoveFile={(fileId) => update(av.id, { files: av.files.filter((f) => f.id !== fileId) })}
              />
            ) : (
              <DeliverablesCard domain={av.domain} mode="view" links={av.links} videoLinks={av.videoLinks} files={av.files} />
            ))}
        </div>
      </div>

      <AcceptPendingAVModal
        open={dialog === "accept"}
        onClose={close}
        /* AV · 10: Multipart is Development's (a Dev Admin's choice, Figma 1404:132249). Not for a step a flow brought
           here: its route is set, and its parts would leave it. */
        showMultipart={av.domain === "development" && !av.journey}
        multipart={multipart}
        onMultipartChange={setMultipart}
        /* One part per problem set, each with its problem as the preview (DS #332). */
        parts={av.problems.map((problem, i) => ({ label: `Problem Set ${i + 1}`, preview: problem }))}
        /* AV · 11 (decided 2 Dec 2026): the Admin decides whether it goes through a flow. The dialog opens on the
           initiator's choice from the form, if they made one, and never picks one for the Admin. */
        /* A step a flow brought here is on its flow already: no flow question. */
        /* Admin · 08: without Choose or change an AV's Handoff Flow, a Project Manager isn't asked; it is accepted as its initiator
           proposed (onto their flow while it can take AVs, otherwise kept in the domain). Decided in the review of #108 (Figma Note · 12). */
        flow={av.journey || !may("flow") ? undefined : { domain: ownDomain, flows: domainFlows, suggested: av.flowChoice, unavailableDomains }}
        onConfirm={({ multipart: split, titles, flowId: chosen }) => {
          const flowId = may("flow") ? chosen : asProposed;
          if (av.journey) {
            /* AV · 11 (the VCP-UX board's AV lifecycle): this domain's Admin takes on its step. The journey stays as it
               is; the visit's status comes from this AV. */
            moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined });
            close();
            toast({ tone: "success", title: "Added Value accepted", description: `${quoted(av.ref)} was accepted.` });
            return;
          }
          const flow = flowId ? domainFlows.find((f) => f.id === flowId) : undefined;
          if (split && av.domain === "development") {
            const total = av.problems.length;
            const parts = createMany(
              av.problems.map((problem, i) => ({
                ...av,
                title: titles?.[i] || defaultPartTitle(i + 1, total, av.title),
                status: "Accepted",
                step: undefined,
                dateAccepted: TODAY,
                problems: [problem],
                solutions: av.solutions[i] ? [av.solutions[i]] : [],
                assignees: [],
                startDate: undefined,
                dueDate: undefined,
                capacityPoints: undefined,
                comments: [],
                files: [],
                parts: undefined,
                duplicates: undefined,
                remarks: undefined,
                parent: av.id,
                /* Multipart and a flow (decided 2 Dec 2026): each part goes through the flow on its own. */
                flowChoice: undefined,
                journey: flow && !startsElsewhere(flow, ownDomain) ? startJourney(flow) : undefined,
                history: [{ actor: VIEWER.name, from: "Initial Creation", to: "Accepted", when: "Just now" }],
                updatedAt: new Date().toISOString(),
                updatedLabel: "Just now",
              })),
            );
            if (!parts) {
              close();
              toast(NO_FREE_REFERENCE);
              return;
            }
            /* A route that starts at another domain: each part is copied there and tracks its own journey. */
            const elsewhere = !!flow && startsElsewhere(flow, ownDomain);
            if (flow && elsewhere) parts.forEach((p) => update(p.id, { journey: sendToStart(p, flow).journey }));
            /* The parent only tracks the parts: it has no journey of its own. */
            moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined, flowChoice: undefined, parts: parts.map((p) => p.id) });
            close();
            setMultipart(false);
            toast({
              tone: "success",
              title: "Added Value accepted",
              description: flow
                ? `${quoted(av.ref)} was split into ${total} parts, each tracked on its own and each going through ${quoted(flow.name)}${elsewhere ? `, starting at ${flow.steps[0]}` : ""}.`
                : `${quoted(av.ref)} was split into ${total} parts, each tracked on its own.`,
            });
            return;
          }
          if (flow && startsElsewhere(flow, ownDomain)) {
            const { journey, copy } = sendToStart(av, flow);
            moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined, flowChoice: undefined, journey });
            close();
            toast({
              tone: "success",
              title: "Added Value accepted",
              /* What HandoffFlowChoice said before Confirm: the work goes to the Start domain first. */
              description: `${quoted(av.ref)} was accepted. It goes to ${flow.steps[0]} first${copy ? `, as ${quoted(copy.ref)}` : ""}.`,
            });
            return;
          }
          moveTo(av.id, "Accepted", { dateAccepted: TODAY, remarks: undefined, flowChoice: undefined, journey: flow && startJourney(flow) });
          close();
          toast({
            tone: "success",
            title: "Added Value accepted",
            /* What HandoffFlowChoice said before Confirm: where it goes after this domain's part. */
            description: flow
              ? `${quoted(av.ref)} was accepted. After ${ownDomain}’s part it goes to ${flow.steps[1]}.`
              : `${quoted(av.ref)} was accepted.`,
          });
        }}
      />
      {/* AV · 10: adding a part, and renaming one (DS #272's ChildPartModal). */}
      <ChildPartModal
        open={dialog === "add-part"}
        onClose={close}
        mode="new"
        statusChange={av.status === "Completed" ? { from: "Completed", to: "In Progress" } : undefined}
        onConfirm={(title) => {
          const total = (av.parts?.length ?? 0) + 1;
          const [part] = createMany([
            {
              ...av,
              title: title || defaultPartTitle(total, total, av.title),
              status: "Accepted",
              step: undefined,
              dateAccepted: TODAY,
              assignees: [],
              startDate: undefined,
              dueDate: undefined,
              capacityPoints: undefined,
              comments: [],
              files: [],
              parts: undefined,
              duplicates: undefined,
              remarks: undefined,
              parent: av.id,
              history: [{ actor: VIEWER.name, from: "Initial Creation", to: "Accepted", when: "Just now" }],
              updatedAt: new Date().toISOString(),
              updatedLabel: "Just now",
            },
          ]) ?? [];
          if (!part) {
            close();
            toast(NO_FREE_REFERENCE);
            return;
          }
          const wasCompleted = av.status === "Completed";
          /* Decided 9 Nov 2026: default titles are renumbered to the new count; typed ones stay. */
          (av.parts ?? []).forEach((id, i) => {
            const p = get(id);
            if (p && /^\(\d+\/\d+\) /.test(p.title) && p.title.endsWith(av.title)) update(id, { title: defaultPartTitle(i + 1, total, av.title) });
          });
          if (wasCompleted) moveTo(av.id, "In Progress", { parts: [...(av.parts ?? []), part.id] });
          else update(av.id, { parts: [...(av.parts ?? []), part.id] });
          close();
          toast({
            tone: "success",
            title: "Part added",
            description: `${quoted(part.ref)} was added as part ${total}.${wasCompleted ? ` ${quoted(av.ref)} is back In Progress.` : ""}`,
          });
        }}
      />
      <ChildPartModal
        open={dialog === "rename-part"}
        onClose={close}
        mode="edit"
        initialTitle={renaming ? get(renaming)?.title : undefined}
        onConfirm={(title) => {
          if (renaming) {
            const position = (av.parts ?? []).indexOf(renaming) + 1;
            /* Decided 6 Nov 2026: a blank renamed title restores the default. */
            update(renaming, { title: title || defaultPartTitle(position, av.parts?.length ?? position, av.title) });
          }
          close();
        }}
      />
      <RejectPendingAVModal
        open={dialog === "reject"}
        onClose={close}
        onReject={({ reason, detail }) => {
          moveTo(av.id, "Rejected", { rejection: { reason, detail }, remarks: undefined });
          close();
          /* AV · 11 (the VCP-UX board's AV lifecycle): a step a flow brought here, rejected by this domain's Admin. The
             flow goes no further, on every AV on it, until this one is reopened. */
          const j = flowMoves.stopAt(av);
          if (j) {
            toast({
              tone: "success",
              title: "Added Value rejected",
              description: `${quoted(av.ref)} was rejected, so ${quoted(j.flowName)} stops at ${ownDomain}.`,
            });
            return;
          }
          /* The person who rejected it knows why: no reason in the toast (toast checklist v3). No "Open the archive"
             (CDL, 30 Nov 2026 on #50): when a rejected AV reaches the Archive is unconfirmed. */
          toast({ tone: "success", title: "Added Value rejected", description: `${quoted(av.ref)} was rejected.` });
        }}
      />
      <HandoffAVModal
        open={dialog === "handoff"}
        onClose={close}
        domain={av.domain === "design" ? "design-governance" : "development"}
        overdueDays={daysOverdue(av) || undefined}
        attachments={av.files.map((f) => ({ id: f.id, name: f.name, kind: f.kind }))}
        /* Admin · 07 (DS 4.4.0): a step that moves the flow on to an inactive domain says so first; it still goes. */
        nextStep={handoffNext}
        defaultDate={TODAY}
        onHandoff={(draft, { publish }) => {
          const kept = av.files.filter((f) => !draft.removedAttachments.includes(f.id));
          const handoff = {
            date: ddmmyyyy(draft.date),
            links: draft.links.filter(Boolean),
            attachments: [...kept.map((f) => f.name), ...draft.attachments.map((f) => f.name)],
            overdueReason: draft.overdueReason,
          };
          /* AV · 11, from the VCP-UX board's AV lifecycle ("Domain done on AV" → the next domain's work → "Complete the
             initiated AV"): a step that isn't the flow's last moves the flow on. This domain's part is completed, with
             no review of its own; the System copies the AV to the next domain, Pending, where its Admin accepts it
             and assigns it. The last step hands off for review, as any AV does (AV · 07). */
          const j = av.journey;
          const next = nextStep(j);
          if (j && next !== undefined) {
            const step = j.visits[next];
            const domain = runsAVs(step.domain);
            let copy: AddedValue | undefined;
            if (domain) {
              copy = createMany([
                {
                  ...av,
                  domain,
                  status: "Pending",
                  step: undefined,
                  assignees: [],
                  startDate: undefined,
                  dueDate: undefined,
                  startEstimated: undefined,
                  dueEstimated: undefined,
                  cycle: undefined,
                  capacityPoints: undefined,
                  dateAccepted: undefined,
                  comments: [],
                  files: kept,
                  parts: undefined,
                  parent: undefined,
                  duplicates: undefined,
                  remarks: undefined,
                  rejection: undefined,
                  handoff: undefined,
                  flowChoice: undefined,
                  history: [{ actor: "System", from: "Initial Creation", to: "Pending", when: "Just now" }],
                  updatedAt: new Date().toISOString(),
                  updatedLabel: "Just now",
                },
              ])?.[0];
              if (!copy) {
                close();
                toast(NO_FREE_REFERENCE);
                return;
              }
            }
            moveTo(av.id, "Completed", { handoff });
            /* A domain the prototype doesn't run keeps its visit on the journey's record: Pending, nobody yet. */
            const visits = withOwnVisit(av, j).visits.map((v, i) =>
              i !== next ? v : copy ? { ...v, av: copy.id } : { ...v, status: "Pending" as const },
            );
            shareJourney({ ...j, visits, at: next }, update);
            close();
            toast({
              tone: "success",
              title: publish ? "Handed off and published" : "Handed off",
              /* HandoffFlowJourney's own words for a part done while the flow carries on. */
              description:
                `${ownDomain}’s part is completed. The flow carries on in ${step.domain}${copy ? `, as ${quoted(copy.ref)}` : ""}.` +
                /* HandoffFlowJourney's words for a flow at an inactive domain. */
                (unavailableDomains[step.domain] === "inactive" ? ` ${step.domain} is inactive. The flow waits there until it is active again.` : ""),
            });
            return;
          }
          moveTo(av.id, "Review", { handoff });
          close();
          toast({
            tone: "success",
            /* No reviewer's name: there can be 2 or 3 (toast checklist v3, a question for Ali). */
            title: publish ? "Handed off and published" : "Handed off",
            description: `${quoted(av.ref)} is ready for review.`,
          });
        }}
      />
      <ReviewAVModal
        open={dialog === "review"}
        onClose={close}
        domain={av.domain}
        avName={av.title}
        estimate={av.dueDate && ddmmyyyy(av.dueDate)}
        completionDate={av.handoff?.date}
        links={av.handoff?.links ?? []}
        attachments={(av.handoff?.attachments ?? []).map((name) => ({ name }))}
        domainOption={domainOption}
        onDomainOptionChange={setDomainOption}
        onAccept={() => {
          moveTo(av.id, "Completed");
          close();
          /* AV · 11: the review of a flow's last step completes the flow, on every AV on it (the VCP-UX board: "Final
             Completed" → "Update AV to Completed"). */
          const done = flowMoves.completeAt(av);
          if (done) {
            /* The AV that started it from another domain is completed with it (the VCP-UX board: "Complete the initiated AV"). */
            const { journey: j, initiator } = done;
            toast({
              tone: "success",
              title: "Added Value completed",
              description: `${quoted(av.ref)} was completed. It was the last step of ${quoted(j.flowName)}, so the flow is completed${initiator ? `, and ${quoted(initiator.ref)} with it` : ""}.`,
            });
            return;
          }
          /* No "Open the archive" (CDL, 30 Nov 2026 on #50), as for a rejection. */
          toast({ tone: "success", title: "Added Value completed", description: `${quoted(av.ref)} was completed.` });
        }}
        onReject={({ reason }) => {
          const last = chain[chain.length - 1];
          moveTo(av.id, last.id);
          close();
          toast({
            tone: "success",
            /* v2's copy: v3 says "rejected", once Ali confirms that rejecting a handoff rejects the AV outright (toast checklist). */
            title: "Sent back",
            description: `${quoted(av.ref)} moved back to ${last.label}. ${reasonLine(HANDOFF_REJECTION_REASONS.find((r) => r.value === reason)?.label) ?? ""}`.trim(),
          });
        }}
      />
      <MoveToBacklogModal
        open={dialog === "backlog"}
        onClose={close}
        /* Feedback is required (decided 13 Nov 2026): the dialog only reports one that says something. */
        onMove={(feedback) => {
          moveTo(av.id, "Backlog", { ...BEFORE_ACCEPTANCE, remarks: feedback });
          close();
          /* Figma keeps the AV open, now Backlog; the toast is inferred. */
          archiveToast("Moved to Backlog", "backlogs", `${quoted(av.ref)} was moved to Backlog.`);
        }}
      />
      {/* Admin · 07 (DS 4.4.0, Figma 07b/07c): red when the flow is under way (it ends it for every AV of it, each staying
          where it is as an ordinary AV), blue when only proposed (the proposal is cleared). */}
      <RemoveFromHandoffFlowModal
        open={dialog === "remove-from-flow"}
        onClose={close}
        avTitle={av.title}
        flowName={av.journey?.flowName ?? av.flowChoice?.name ?? ""}
        state={av.journey ? "under-way" : "proposed"}
        domain={ownDomain}
        status={av.status === "Backlog" || av.status === "Rejected" ? av.status : "Pending"}
        at={av.journey?.at === undefined ? undefined : av.journey.visits[av.journey.at].domain}
        domains={av.journey ? domainsWithAVs(av, av.journey) : undefined}
        onConfirm={() => {
          const j = av.journey;
          if (j) for (const id of journeyAVs(av, j)) update(id, { journey: undefined });
          else update(av.id, { flowChoice: undefined });
          close();
          toast(removedFromHandoffFlow());
        }}
      />
      <ConfirmDeleteAVModal
        open={dialog === "delete"}
        onClose={close}
        avTitle={`${av.ref} — ${av.title}`}
        onConfirm={() => {
          close();
          setLeaving(true);
          router.push(admin ? "/manage" : "/assigned");
          remove(av.id);
          toast({ tone: "success", title: "Added Value deleted", description: `${quoted(av.ref)} was deleted.` });
        }}
      />
    </Screen>
  );
}
