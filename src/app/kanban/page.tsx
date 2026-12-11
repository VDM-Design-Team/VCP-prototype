"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AccessDenied,
  AV_URGENCIES,
  ConfirmDeleteAVModal,
  HANDOFF_REJECTION_REASONS,
  KanbanPage,
  ReviewAVModal,
  addedValueNotMoved,
  type KanbanBoardCard,
  type KanbanBoardColumn,
  type KanbanCardAction,
  type KanbanPageState,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { Screen } from "@/components/screen";
import { useAddedValues } from "@/components/av-store";
import { useFlowMoves } from "@/components/flow-moves";
import { useSettings } from "@/components/settings-store";
import { useGuardedPush, useShellState } from "@/components/shell-state";
import { actsAsUser } from "@/components/roles";
import { useCase, useCaseSetup } from "@/components/case";
import { quoted } from "@/components/toast-copy";
import { CHAINS, VIEWER, type AddedValue } from "@/data/added-values";
import { CYCLES, PEOPLE, TODAY } from "@/data/gantt";
import { CURRENT_CYCLE, inPlanning, pointsOf } from "@/data/planning";
import { settingsPathOf } from "@/data/domain-settings";
import { managedProjects } from "@/data/settings";
import { followsFlow } from "@/data/flows";
import {
  COMPLETED,
  KANBAN_DOMAIN,
  KANBAN_PAGE,
  KANBAN_SCENARIO_ID,
  canDelete,
  canEdit,
  moveTargetOf,
  movesFor,
  sees,
  stageOf,
  stagesOf,
  type KanbanSetup,
  type Viewer,
} from "@/data/kanban";

/* Planning · 04 Kanban board (V2 AV 13, VCP-14299). Figma VCP Pages - Flows → Kanban Board (2195:3065), K1–K20, final
   3 Dec 2026; K19, K19b and K20 decided 9 Dec. DS 6.2.0's `KanbanPage`: Development's AVs of one cycle, one column per
   stage, moved by dragging, by the keyboard, or with ⋯ → Move to…. Who may move what is in data/kanban.ts. The page sits
   in AppShell's `page` slot, as the DS story does: it carries its own title. */

/** `/kanban?cycle=c45` opens that cycle; one that doesn't exist opens none (K10). */
export default function KanbanRoute() {
  return (
    <React.Suspense>
      <KanbanScreen />
    </React.Suspense>
  );
}

const DAY = 86_400_000;
const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / DAY);
const CYCLE_FIELD = CYCLES.map((c) => ({ value: c.id, code: c.short ?? c.label, start: c.start, end: c.end }));
const URGENCIES = AV_URGENCIES.map((u) => ({ value: u, label: u }));
const PEOPLE_FIELD = PEOPLE.map((p) => ({ value: p.name, label: p.name }));
/* A data attribute isn't in the page's props type, so it rides in as a spread; the page passes it to its root. */
const BOARD_STEP = { "data-case-step": "kanban" };

/* FigJam pin 4 (K1): the cycle, search and filters are kept when you come back to the board, until a case starts or is
   reset. The board's sideways scroll isn't kept in the prototype. */
interface Kept {
  run: number;
  cycle: string;
  search: string;
  assignee: string;
  team: string;
  urgency: string;
  tags: string[];
}
let kept: Kept | undefined;

function KanbanScreen() {
  const push = useGuardedPush();
  const cycleParam = useSearchParams().get("cycle");
  const { role, domain } = useShellState();
  const { avs, get, update, remove } = useAddedValues();
  const flowMoves = useFlowMoves();
  const { domains, stateOf, setDomainState, teams, projects, myProjects, rights } = useSettings();
  const { toast } = useToast();
  const setup = useCaseSetup<KanbanSetup>(KANBAN_SCENARIO_ID);
  const { run } = useCase();
  const back = kept?.run === run ? kept : undefined;

  /* Admin · 08 (Note · 13): a Project Manager has an Admin's moves on their projects' cards, by right, and sees those cards too. */
  const projectManager =
    role === "project-manager" ? { projects: managedProjects(myProjects, projects).map((p) => p.label), rights } : undefined;
  const viewer: Viewer = { role, name: VIEWER.name, projectManager };
  const admin = !actsAsUser(role);
  const chain = CHAINS.development;
  const stages = stagesOf(chain);
  const nameOf = (stage: string) => stages.find((s) => s.id === stage)?.name ?? stage;

  /* Development's saved settings (Admin · 06): Cycles off (K17, K20) and the board's Page access row (K15, K18). */
  const dev = domains.find((d) => d.label === KANBAN_DOMAIN);
  const settings = dev ? stateOf(dev).settings : undefined;
  const cyclesOff = settings?.modules.cycles === false;
  const access = admin ? "admin" : "user";
  const closed = role !== "super-admin" && settings?.pageAccess[KANBAN_PAGE]?.[access] === false;

  /* A link's cycle wins over the one kept. */
  const [cycle, setCycle] = React.useState(() =>
    cycleParam === null ? (back?.cycle ?? CURRENT_CYCLE.id) : CYCLES.some((c) => c.id === cycleParam) ? cycleParam : "",
  );
  const [search, setSearch] = React.useState(back?.search ?? "");
  const [assignee, setAssignee] = React.useState(back?.assignee ?? "");
  const [team, setTeam] = React.useState(back?.team ?? "");
  const [urgency, setUrgency] = React.useState(back?.urgency ?? "");
  const [tags, setTags] = React.useState<string[]>(back?.tags ?? []);
  React.useEffect(() => {
    kept = { run, cycle, search, assignee, team, urgency, tags };
  }, [run, cycle, search, assignee, team, urgency, tags]);
  const [load, setLoad] = React.useState<"ready" | "loading" | "error">(setup?.loadFails ? "error" : "ready");
  const [reviewing, setReviewing] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState<string | null>(null);
  const [domainOption, setDomainOption] = React.useState(false);
  /* What the case set up happens once: to the first move after it starts. */
  const refusal = React.useRef(setup?.refuse);
  const accessGoes = React.useRef(!!setup?.accessOffOnMove);

  /* K11: a User sees only her own AVs, and the counts count only those. */
  const onBoard = avs.filter((av) => inPlanning(av) && av.cycle === cycle && stageOf(av) && sees(av, viewer));
  const teamPeople = team ? (teams.find((t) => t.id === team)?.people ?? []) : undefined;
  const q = search.trim().toLowerCase();
  const matches = (av: AddedValue) =>
    (!q || av.title.toLowerCase().includes(q) || av.ref.toLowerCase().includes(q)) &&
    (!assignee || av.assignees.some((a) => a.name === assignee)) &&
    (!teamPeople || av.assignees.some((a) => teamPeople.includes(a.name))) &&
    (!urgency || av.urgency === urgency) &&
    (!tags.length || tags.some((t) => av.tags.includes(t)));
  const filtered = !!(q || assignee || team || urgency || tags.length);
  const tagOptions = [...new Set(avs.filter(inPlanning).flatMap((av) => av.tags))].sort().map((t) => ({ value: t, label: t }));

  const cardOf = (av: AddedValue): KanbanBoardCard => {
    const left = av.dueDate && stageOf(av) !== COMPLETED ? daysUntil(av.dueDate) : undefined;
    const points = pointsOf(av);
    return {
      id: av.id,
      reference: av.ref,
      title: av.title,
      href: `/added-values/${av.id}`,
      tags: av.tags,
      urgency: av.urgency,
      type: av.type,
      points: points || undefined,
      people: av.assignees.map((a) => ({ name: a.name, role: "Assignee", domain: KANBAN_DOMAIN })),
      dueDate: av.dueDate,
      dueProximity: left === undefined ? undefined : left < 0 ? "overdue" : left <= 3 ? "due-soon" : "default",
      /* An AV following its flow from outside the route is moved by the flow's steps, as on its page (Figma 09, decided
         7 Dec 2026), so nobody moves it here. */
      moveTo: followsFlow(av) ? [] : movesFor(av, chain, viewer),
      canEdit: canEdit(av, viewer),
      canDelete: canDelete(av, viewer),
    };
  };
  const columns: KanbanBoardColumn[] = stages.map((s) => {
    const all = onBoard.filter((av) => stageOf(av) === s.id);
    return { id: s.id, name: s.name, cards: all.filter(matches).map(cardOf), ...(filtered ? { total: all.length } : {}) };
  });

  const resetFilters = () => {
    setSearch("");
    setAssignee("");
    setTeam("");
    setUrgency("");
    setTags([]);
  };

  /* After a move the board didn't make itself (Retry, the review, someone else's), focus goes with the card: to the card
     when this person can pick it up (it only takes focus then), else to its ⋯, else to its title. */
  const focusCard = (id: string) =>
    requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(id)}"]`);
      const ref = get(id)?.ref;
      const target =
        (card?.tabIndex === 0 && card) ||
        document.querySelector<HTMLElement>(`button[title="More actions for ${ref}"]`) ||
        card?.querySelector<HTMLElement>("a[href]");
      target?.focus();
    });

  /* The AV page's own move and toast (AV · 06): no confirmation in the prototype. */
  const move = (av: AddedValue, to: string) => {
    flowMoves.moveTo(av.id, moveTargetOf(to));
    toast({ tone: "success", title: "Status updated", description: `${quoted(av.ref)} moved to ${nameOf(to)}.` });
  };

  const onMove = (id: string, to: string) => {
    const av = get(id);
    if (!av) return false;
    /* K18 (decided 3 Dec 2026): nothing is pushed to an open board; the next request after the change is refused, and the
       page a fresh open would show takes the board's place: Access Denied. The rail loses the row at the same moment. */
    if (accessGoes.current && dev && settings) {
      accessGoes.current = false;
      const row = settings.pageAccess[KANBAN_PAGE];
      setDomainState(dev, { settings: { ...settings, pageAccess: { ...settings.pageAccess, [KANBAN_PAGE]: { ...row, [access]: false } } } });
      return false;
    }
    /* K3, K4: Handoff → Completed is the review; the card stays in Handoff while it is open. The dialog gives focus back
       to what had it when it opened, and K4 sends Close to the card's ⋯: so the ⋯ takes focus first. */
    if (to === COMPLETED) {
      document.querySelector<HTMLElement>(`button[title="More actions for ${av.ref}"]`)?.focus();
      requestAnimationFrame(() => setReviewing(id));
      return false;
    }
    /* K19, K19b (decided 9 Dec 2026): the save is refused. The card goes where the server says, and the toast says why. */
    const refuse = refusal.current;
    if (refuse) {
      refusal.current = undefined;
      if (refuse.reason === "not-saved") {
        toast(
          addedValueNotMoved(av.ref, {
            reason: "not-saved",
            stage: nameOf(stageOf(av)!),
            onRetry: () => {
              move(av, to);
              focusCard(id);
            },
          }),
        );
      } else {
        const target = moveTargetOf(refuse.to);
        const isStep = chain.some((s) => s.id === target);
        update(id, {
          status: isStep ? "In Progress" : (target as AddedValue["status"]),
          step: isStep ? target : undefined,
          history: [{ actor: refuse.by, from: nameOf(stageOf(av)!), to: nameOf(refuse.to), when: "Just now" }, ...av.history],
        });
        toast(addedValueNotMoved(av.ref, { reason: "moved-first", stage: nameOf(refuse.to) }));
        focusCard(id);
      }
      return false;
    }
    move(av, to);
  };

  const onAction = (id: string, action: KanbanCardAction) => {
    const av = get(id);
    if (!av) return;
    const href = `/added-values/${av.id}`;
    if (action === "view") push(href);
    /* As from the other lists: leaving the edit page opens the AV's page ("Back to VCP-…"), whose back arrow
       comes back here. */
    else if (action === "edit") push(`${href}/edit`);
    else if (action === "delete") setDeleting(id);
    else {
      const copy = action === "copy-id" ? av.ref : `${window.location.origin}${href}`;
      void navigator.clipboard?.writeText(copy).catch(() => undefined);
      toast({ tone: "success", title: action === "copy-id" ? "ID copied" : "Link copied" });
    }
  };

  /* A card's title is a real link (it opens in a new tab too); a plain click stays in the app, so the prototype keeps its state. */
  const inApp = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest("a[href^='/added-values/']");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    push(a.getAttribute("href")!);
  };

  const retry = () => {
    setLoad("loading");
    window.setTimeout(() => setLoad("ready"), 700);
  };

  const state: KanbanPageState = cyclesOff
    ? "cycles-off"
    : load !== "ready"
      ? load
      : !cycle
        ? "no-cycle"
        : onBoard.length === 0
          ? "empty"
          : "ready";

  const reviewed = reviewing ? get(reviewing) : undefined;
  /* Close gives focus back to the card's ⋯ (the dialog does it); a decision moves the card, and focus goes with it. */
  const endReview = (id?: string) => {
    setReviewing(null);
    setDomainOption(false);
    if (id) focusCard(id);
  };
  const doomed = deleting ? get(deleting) : undefined;

  /* K14 (another domain: only Development has a board) and K18 (Page access Off for this role): Current's Access
     Denied page. Go Back goes to the page before, or to the Dashboard when the board was the tab's first page. */
  const refused = domain !== KANBAN_DOMAIN || closed;
  const page = refused ? (
    <AccessDenied
      data-case-step="kanban-denied"
      autoFocus
      subject="Page: Kanban Board"
      reason="You don’t have permission to view this page. To access it, you need:"
      steps={[
        <>
          Access to the <strong>Kanban Board</strong> page in the <strong>Development Domain</strong>.
        </>,
        <>
          Please contact a <strong>SUPER ADMIN</strong> for page access.
        </>,
      ]}
      onBack={() => (window.history.length > 1 ? window.history.back() : push("/"))}
    />
  ) : (
    <>
      <KanbanPage
        {...BOARD_STEP}
        onClick={inApp}
        domain={KANBAN_DOMAIN}
        state={state}
        filters={{
          search,
          onSearchChange: setSearch,
          cycle: { options: CYCLE_FIELD, value: cycle, onChange: setCycle },
          /* K11: a User filters by Urgency and Tags only, as V2. A Project Manager, whose board has other people's cards, by
             Assignee and Team too, as an Admin (Note · 13). */
          users: admin || projectManager
            ? [
                { label: "Assignee", options: PEOPLE_FIELD, placeholder: "Select user", value: assignee, onChange: setAssignee },
                {
                  label: "Team",
                  options: teams.map((t) => ({ value: t.id, label: t.name })),
                  placeholder: "Select team",
                  rows: "text",
                  value: team,
                  onChange: setTeam,
                },
              ]
            : undefined,
          urgency: { options: URGENCIES, value: urgency, onChange: setUrgency },
          tags: { options: tagOptions, value: tags, onChange: setTags },
          onReset: resetFilters,
        }}
        board={{ columns, onMove, onAction, filtered, onClearFilters: resetFilters }}
        onRetry={retry}
        /* K6: only someone who plans (a Development Admin) gets Plan this cycle. The Planning List opens on the running
           cycle and the next; it has no link to one cycle yet. */
        onPlanCycle={role === "admin" ? () => push("/planning/planning-list") : undefined}
        /* K20: the Super Admin's way back, Domain settings › Modules. */
        onOpenDomainSettings={role === "super-admin" ? () => push(settingsPathOf(KANBAN_DOMAIN)) : undefined}
      />
      {/* The dialogs ride with the page: AppShell's `page` slot takes the place of the content. */}
      {reviewed && (
        <ReviewAVModal
          open
          onClose={() => endReview()}
          domain={reviewed.domain}
          avName={reviewed.title}
          estimate={reviewed.dueDate && reviewed.dueDate.split("-").reverse().join("-")}
          completionDate={reviewed.handoff?.date}
          links={reviewed.handoff?.links ?? []}
          attachments={(reviewed.handoff?.attachments ?? []).map((name) => ({ name }))}
          domainOption={domainOption}
          onDomainOptionChange={setDomainOption}
          onAccept={() => {
            const av = reviewed;
            flowMoves.moveTo(av.id, "Completed");
            endReview(av.id);
            /* AV · 11: the review of a flow's last step completes the flow, as on the AV page. */
            const done = flowMoves.completeAt(av);
            toast({
              tone: "success",
              title: "Added Value completed",
              description: done
                ? `${quoted(av.ref)} was completed. It was the last step of ${quoted(done.journey.flowName)}, so the flow is completed${done.initiator ? `, and ${quoted(done.initiator.ref)} with it` : ""}.`
                : `${quoted(av.ref)} was completed.`,
            });
          }}
          onReject={({ reason }) => {
            const av = reviewed;
            const last = chain[chain.length - 1];
            flowMoves.moveTo(av.id, last.id);
            endReview(av.id);
            const why = HANDOFF_REJECTION_REASONS.find((r) => r.value === reason)?.label;
            toast({
              tone: "success",
              title: "Sent back",
              description: `${quoted(av.ref)} moved back to ${last.label}.${why ? ` Reason: ${why}.` : ""}`,
            });
          }}
        />
      )}
      <ConfirmDeleteAVModal
        open={!!doomed}
        onClose={() => setDeleting(null)}
        avTitle={doomed ? `${doomed.ref} — ${doomed.title}` : ""}
        onConfirm={() => {
          if (!doomed) return;
          /* Never drop focus: the dialog hands it back to the ⋯ that goes with the card. As the board does when a card
             leaves (kanban-board.md), it goes to the card that takes its place, else the one before, else the stage. */
          const card = document.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(doomed.id)}"]`);
          const column = card?.closest<HTMLElement>("[data-drop-state]");
          const ids = [...(column?.querySelectorAll<HTMLElement>("[data-kanban-card]") ?? [])].map((c) => c.dataset.kanbanCard!);
          const at = ids.indexOf(doomed.id);
          const neighbour = ids[at + 1] ?? ids[at - 1];
          setDeleting(null);
          remove(doomed.id);
          toast({ tone: "success", title: "Added Value deleted", description: `${quoted(doomed.ref)} was deleted.` });
          window.setTimeout(() => (neighbour ? focusCard(neighbour) : column?.focus()), 0);
        }}
      />
    </>
  );

  return <Screen active="kanban" page={page} />;
}
