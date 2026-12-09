"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Banner,
  Button,
  CopyText,
  EmptyState,
  Field,
  Icon,
  IconButton,
  Input,
  SearchSelect,
  Tabs,
  Tag,
  tabId,
  tabPanelId,
  type TagProps,
  useToast,
} from "@vdm-design-team/vcp-design-system";
import { backFromCase, useCase } from "@/components/case";
import { ROLES, type Role } from "@/components/roles";
import { rolesOf, startPageOf } from "@/scenarios/case-tags";
import { SCENARIOS } from "@/scenarios/catalogue";
import type { ScenarioDef, CaseDef, CaseStage } from "@/scenarios/types";

/**
 * The Scenarios list: the prototype's second way in (the first is
 * Explore, the Dashboard). Every runnable case as a card, under its scenario;
 * the scenarios with none yet are listed as planned. A case's card and its
 * start read the same definition.
 */
const built = SCENARIOS.filter((s) => s.cases.length > 0);
const planned = SCENARIOS.filter((s) => s.cases.length === 0);
/* Every page a case starts on, for the "Starts on" filter. */
const START_PAGES = [...new Set(built.flatMap((s) => s.cases.map(startPageOf)))].sort();
/* Every tag is tonal. A colour per role, so a card's people read at a glance; the start page has a colour no role
   has, so it never reads as one. */
const ROLE_TONE: Record<Role, TagProps["tone"]> = { user: "neutral", admin: "info", "super-admin": "brand" };
const roleLabel = (role: Role) => ROLES.find((r) => r.value === role)!.label;
/* The two tabs. Live: what the live product does. Proposed: an approved design and its cases, waiting to be built;
   once it's in the live product, its cases move to Live. A case is Live unless it says otherwise. */
const STAGES: readonly { key: CaseStage; label: string }[] = [
  { key: "live", label: "Live" },
  { key: "proposed", label: "Proposed" },
];
const stageOf = (c: CaseDef): CaseStage => c.stage ?? "live";
const STAGE_OF_CASE = new Map(built.flatMap((s) => s.cases.map((c) => [c.id, stageOf(c)] as const)));
/* A card's short reference, to say, search for or link to: "AV-09.handoff". Read off the case's id
   ("av-09-bulk-actions.handoff"), which never changes and is never reused, so the reference doesn't either, even if
   the scenario is renumbered or renamed. */
const refOf = (id: string) => {
  const parts = /^([a-z]+)-(\d+)-[^.]*\.(.+)$/.exec(id);
  if (!parts) return id;
  const [, area, number, key] = parts;
  return `${area.length <= 2 ? area.toUpperCase() : area[0].toUpperCase() + area.slice(1)}-${number}.${key}`;
};
/* A card's address names it by its id (`/scenarios#<case id>`, what its copy gives) or its reference, in any case
   (`/scenarios#AV-09.handoff`). */
const ID_OF_REF = new Map(built.flatMap((s) => s.cases.map((c) => [refOf(c.id).toLowerCase(), c.id] as const)));
const caseNamed = (name: string) => (STAGE_OF_CASE.has(name) ? name : ID_OF_REF.get(name.toLowerCase()));
/* What the search reads: what the card and its scenario heading show (title, description, scenario, tags, reference),
   and the case's id, so a pasted link's end finds it too. */
const searchText = (scenario: ScenarioDef, c: CaseDef) =>
  [
    c.name,
    c.demonstrates,
    `${scenario.area} ${scenario.number} ${scenario.name}`,
    ...rolesOf(c).map(roleLabel),
    startPageOf(c),
    refOf(c.id),
    c.id,
  ]
    .join(" ")
    .toLowerCase();

/* The address's #, as the list follows it. */
const readHash = () => decodeURIComponent(window.location.hash.slice(1));
const onHashChange = (then: () => void) => {
  window.addEventListener("hashchange", then);
  return () => window.removeEventListener("hashchange", then);
};
const noChange = () => () => {};
/* Drops the card's # from the address (without a new history entry), and tells the list, which listens for it. */
const unlink = () => {
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
};
/* The linked-case toast that's up, and for which card. Outside the component, so it outlives a remount (the
   development build mounts twice) and the toast is never raised twice for one link. */
const reminder: { current?: { id: string; for: string; shown?: boolean; starting?: boolean } } = {};
/* A case's start: `/scenarios/<scenario-id>/<case>`. */
const startOf = (id: string) => {
  const scenario = built.find((s) => s.cases.some((c) => c.id === id))!;
  return { scenario, caseDef: scenario.cases.find((c) => c.id === id)!, href: `/scenarios/${scenario.id}/${id.slice(scenario.id.length + 1)}` };
};

export function Catalogue() {
  const router = useRouter();
  const { clear } = useCase();
  /* Filters: any of the picked roles (a case can be seen as several), and the page it starts on. */
  const [roles, setRoles] = React.useState<ReadonlySet<Role>>(new Set());
  const [page, setPage] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [stage, setStage] = React.useState<CaseStage>("live");
  const filtering = roles.size > 0 || page !== "" || query.trim() !== "";
  const shown = React.useMemo(() => {
    /* Every word typed must appear somewhere on the card, in any order. */
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return built
        .map((s) => ({
          ...s,
          cases: s.cases.filter(
            (c) =>
              stageOf(c) === stage &&
              (roles.size === 0 || rolesOf(c).some((r) => roles.has(r))) &&
              (!page || startPageOf(c) === page) &&
              words.every((w) => searchText(s, c).includes(w)),
          ),
        }))
        .filter((s) => s.cases.length > 0);
  }, [stage, roles, page, query]);
  const areas = [...new Set(shown.map((s) => s.area))];
  const count = shown.reduce((n, s) => n + s.cases.length, 0);
  /* An address naming a card (`/scenarios#<case id>`: back from a case, or a card's copied link) opens the list at
     it: on its tab, with nothing filtering it out, marked, and with focus on its Start. Also when the address changes
     while the list is open (a link pasted into this tab). */
  const hash = React.useSyncExternalStore(onHashChange, readHash, () => "");
  const [followed, setFollowed] = React.useState("");
  if (hash !== followed) {
    setFollowed(hash);
    const named = caseNamed(hash);
    const to = named && STAGE_OF_CASE.get(named);
    if (to) {
      setStage(to);
      setQuery("");
      setRoles(new Set());
      setPage("");
    }
  }
  const linked = caseNamed(hash);
  /* An address naming a case the list doesn't have (case addresses always have a "."): a cut case, or a mistyped
     link. Said, rather than opening at the top as if it had worked. */
  const [dismissed, setDismissed] = React.useState("");
  const missing = !linked && hash.includes(".") && dismissed !== hash ? hash : undefined;
  /* Once the card is on the page. */
  React.useEffect(() => {
    const card = linked && document.getElementById(linked);
    if (!card) return;
    card.scrollIntoView({ block: "center" });
    card.querySelector<HTMLElement>("[data-start]")?.focus({ preventScroll: true });
  }, [linked]);
  /* The mark is only a pointer: a click anywhere but the card (or the toast below) puts it down, and the # goes with
     it, so the address is the list's again. */
  React.useEffect(() => {
    if (!linked) return;
    const onDown = (e: PointerEvent) => {
      const at = e.target as Element;
      if (at.closest(`[id="${CSS.escape(linked)}"]`) || at.closest("[data-tone]")) return;
      unlink();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [linked]);
  /* A link someone opened (not the way back from a case): a DS toast says what it is, with the case's Start, so it's a
     press away wherever the list is scrolled (an action keeps it up). Its ✕ puts the mark down too; once the link is
     gone (a click elsewhere, another link), so is it. */
  const { toast, dismiss, toasts } = useToast();
  React.useEffect(() => {
    if (!linked || reminder.current?.for === linked) return;
    if (backFromCase.id === linked) {
      /* Back from this case: no toast (noted as handled, so running the effect twice doesn't raise one either). */
      backFromCase.id = "";
      reminder.current = { id: "", for: linked };
      return;
    }
    const { caseDef, href } = startOf(linked);
    const id = toast({
      title: `Linked case: ${caseDef.name}`,
      description: refOf(linked),
      actionLabel: "Start",
      onAction: () => {
        if (reminder.current) reminder.current.starting = true;
        router.push(href);
      },
      dismissLabel: `Dismiss: linked case ${caseDef.name}`,
    });
    reminder.current = { id, for: linked };
  }, [linked, toast, router]);
  React.useEffect(() => {
    const up = reminder.current;
    if (!up) return;
    if (up.for !== linked) {
      /* The link changed or went: its reminder goes too. */
      if (up.id) dismiss(up.id);
      reminder.current = undefined;
    } else if (up.id && toasts.some((t) => t.id === up.id)) {
      up.shown = true;
    } else if (up.id && up.shown) {
      /* Its ✕: done with the link. (Start leaves the page; nothing to put down.) */
      reminder.current = undefined;
      if (!up.starting) unlink();
    }
  }, [linked, toasts, dismiss]);
  /* A card's link is this site's address, read once the page is in the browser (there's none while building). */
  const origin = React.useSyncExternalStore(noChange, () => window.location.origin, () => "");
  const clearFilters = () => {
    setQuery("");
    setRoles(new Set());
    setPage("");
  };
  /* The contents mark the scenario being read: the last one whose heading has scrolled past the top third. `visit` counts
     the areas entered, so a stay in an area can be told from a later one in the same area. */
  const [here, setHere] = React.useState<{ scenario?: string; visit: number }>({ scenario: shown[0]?.id, visit: 0 });
  const current = here.scenario;
  /* Each area of the contents opens and closes. On its own, the one being read is open and the others closed, so the
     contents follow you down the page. What you open or close by hand lasts while you stay in that area; once you're
     in another, it's gone, and coming back doesn't bring it back. */
  const currentArea = shown.find((s) => s.id === current)?.area;
  const [chosen, setChosen] = React.useState<{ visit?: number; open: Readonly<Record<string, boolean>> }>({ open: {} });
  const choices = chosen.visit === here.visit ? chosen.open : {};
  const isOpenArea = (area: string) => choices[area] ?? area === currentArea;
  const toggle = (area: string, to?: boolean) =>
    setChosen({ visit: here.visit, open: { ...choices, [area]: to ?? !isOpenArea(area) } });
  React.useEffect(() => {
    const areaOf = (id?: string) => shown.find((s) => s.id === id)?.area;
    const onScroll = () => {
      const line = window.innerHeight / 3;
      let at = shown[0]?.id;
      for (const s of shown) {
        const el = document.getElementById(`scenario-${s.id}`);
        if (el && el.getBoundingClientRect().top <= line) at = s.id;
      }
      setHere((was) =>
        was.scenario === at ? was : { scenario: at, visit: areaOf(at) === areaOf(was.scenario) ? was.visit : was.visit + 1 },
      );
    };
    onScroll();
    /* The page scrolls in the app's own container, not the window: listen for any scroll, in the capture phase. */
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, [shown]);
  return (
    <main className="min-h-screen bg-surface-canvas px-6 py-10">
      {/* Not centred: the contents sit at the window's left edge, with the list beside them. */}
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-10">
        {/* Contents: every scenario by area, a jump to each, and the way out. Sticky beside the list on a wide window;
            above it on a narrow one. It scrolls on its own, which clips at its edges: 4 inside (offset outside) keeps
            the fields' focus rings whole. Its children never shrink: on a window shorter than the list, the column
            scrolls instead of squeezing them (Explore the prototype fell to 20 high). */}
        <nav aria-label="Scenarios" className="flex shrink-0 flex-col gap-4 *:shrink-0 lg:sticky lg:top-10 lg:-mx-1 lg:-mt-1 lg:max-h-screen lg:w-66 lg:overflow-y-auto lg:px-1 lg:pb-10 lg:pt-1">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              clear();
              router.push("/");
            }}
          >
            Explore the prototype
          </Button>
          {/* Find a case: search what the cards say, filter by role and start page. */}
          <section aria-label="Find a case" className="flex flex-col gap-3">
            <Field label="Search">
              <Input
                type="search"
                size="sm"
                edge="neutral"
                fullWidth
                placeholder="Title, description, scenario…"
                leadingIcon={<Icon name="magnifying-glass" size={16} />}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </Field>
            <Field label="Roles">
              <SearchSelect
                size="sm"
                multiple
                display="tags"
                rows="tag"
                searchable={false}
                edge="neutral"
                emphasis="regular"
                placeholder="Any role"
                options={ROLES.map((r) => ({ value: r.value, label: r.label, tone: ROLE_TONE[r.value] }))}
                value={[...roles]}
                onChange={(picked) => setRoles(new Set(picked as Role[]))}
              />
            </Field>
            <Field label="Starts on">
              {/* The ✕ (once a page is picked) empties it: back to any page. */}
              <SearchSelect
                size="sm"
                edge="neutral"
                emphasis="regular"
                clearable
                placeholder="Any page"
                searchPlaceholder="Search pages"
                value={page}
                onChange={setPage}
                options={START_PAGES.map((p) => ({ value: p, label: p }))}
              />
            </Field>
            <div className="flex items-center justify-between gap-2">
              <p aria-live="polite" className="text-body-sm-regular text-text-secondary">
                {count} {count === 1 ? "case" : "cases"}
              </p>
              {filtering && (
                <Button size="sm" variant="tertiary" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </section>
          {areas.map((area) => {
            const scenarios = shown.filter((s) => s.area === area);
            const isOpen = isOpenArea(area);
            const listId = `contents-${area}`;
            return (
              <div key={area} className="flex flex-col gap-1">
                {/* The area's name jumps to its first scenario (and opens it here); the caret only opens and closes it.
                    Two controls, because one that both links and toggles would be neither (DS sidebar-item: a
                    disclosure is not a link). */}
                <div className="flex items-center gap-1">
                  {/* Closed while you read one of its scenarios: the area itself is marked, as its scenario would be. */}
                  <a
                    href={`#scenario-${scenarios[0].id}`}
                    onClick={() => toggle(area, true)}
                    aria-current={!isOpen && area === currentArea ? "location" : undefined}
                    className={`flex-1 rounded-sm px-2 py-1 text-label-sm-semibold hover:bg-surface-neutral-subtle ${
                      !isOpen && area === currentArea ? "bg-surface-neutral-subtle text-text-primary" : "text-text-secondary"
                    }`}
                  >
                    {area} <span className="text-text-tertiary">· {scenarios.length}</span>
                  </a>
                  <IconButton
                    size="xs"
                    variant="tonal"
                    icon={isOpen ? "caret-up" : "caret-down"}
                    label={isOpen ? `Hide ${area} scenarios` : `Show ${area} scenarios`}
                    aria-expanded={isOpen}
                    aria-controls={listId}
                    onClick={() => toggle(area)}
                  />
                </div>
                {isOpen && (
              <ul id={listId} className="flex flex-col">
                {scenarios.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#scenario-${s.id}`}
                        aria-current={current === s.id ? "location" : undefined}
                        className={`flex justify-between gap-2 rounded-sm px-2 py-1 text-body-sm-regular hover:bg-surface-neutral-subtle ${
                          current === s.id ? "bg-surface-neutral-subtle text-text-primary" : "text-text-secondary"
                        }`}
                      >
                        <span>
                          {s.number} {s.name}
                        </span>
                        <span className="text-text-tertiary">{s.cases.length}</span>
                      </a>
                    </li>
                  ))}
              </ul>
                )}
              </div>
            );
          })}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-heading-lg-semibold text-text-primary">Scenarios</h1>
          <p className="max-w-3xl text-body-md-regular text-text-secondary">
            Pick a case to be walked through it step by step, or explore the prototype freely.
            <br />
            <strong className="font-semibold text-text-primary">Start</strong>: guided, step by step.{" "}
            <strong className="font-semibold text-text-primary">As participant</strong>: the task only, for usability tests.
          </p>
        </header>
        {missing && (
          <Banner
            tone="warning"
            title="That case isn't in the list"
            onDismiss={() => setDismissed(missing)}
            dismissLabel="Dismiss"
          >
            No case here is called “{missing}”. It may have been cut (its id is never reused), or the link is
            mistyped. Search for it, or pick another.
          </Banner>
        )}
        <Tabs idPrefix="stage" aria-label="Stage" value={stage} onChange={(key) => setStage(key as CaseStage)} tabs={[...STAGES]} />
        {STAGES.map(({ key }) => (
          <div
            key={key}
            role="tabpanel"
            tabIndex={0}
            id={tabPanelId("stage", key)}
            aria-labelledby={tabId("stage", key)}
            hidden={key !== stage}
            className="-mt-6 flex flex-col gap-10"
          >
            {key === stage && (
              <>
                {shown.map((scenario) => (
                  <ScenarioGroup key={scenario.id} scenario={scenario} origin={origin} linked={linked} />
                ))}
                {shown.length === 0 &&
                  (filtering ? (
                    <EmptyState
                      headingLevel={2}
                      title="No cases match these filters"
                      description="Clear the search, roles and start page to see every case on this tab."
                      action={
                        <Button size="sm" variant="secondary" onClick={clearFilters}>
                          Clear filters
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      headingLevel={2}
                      title="No proposed cases yet"
                      description="An approved design's cases go here while it waits to be built. Once it's in the live product, they move to Live."
                    />
                  ))}
                {key === "live" && planned.length > 0 && (
                  <section aria-labelledby="planned" className="flex flex-col gap-2">
                    <h2 id="planned" className="text-title-sm-semibold text-text-secondary">
                      Planned scenarios
                    </h2>
                    <p className="text-body-sm-regular text-text-tertiary">
                      {planned.map((s) => `${s.area} · ${s.number} ${s.name}`).join("  ·  ")}
                    </p>
                  </section>
                )}
              </>
            )}
          </div>
        ))}
        </div>
      </div>
    </main>
  );
}

function ScenarioGroup({ scenario, origin, linked }: { scenario: ScenarioDef; origin: string; linked?: string }) {
  const headingId = `scenario-${scenario.id}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 id={headingId} className="scroll-mt-10 text-title-md-semibold text-text-primary">
          {scenario.area} · {scenario.number} {scenario.name}
        </h2>
        {scenario.figjam && (
          <a href={scenario.figjam} target="_blank" rel="noreferrer" className="text-body-sm-medium text-text-link-default underline">
            FigJam scenario<span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
      {/* As many columns as the window has room for (2, 3, then 4), with every card wide enough for Start and As
          participant side by side. */}
      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {scenario.cases.map((c) => (
          <CaseCard key={c.id} scenario={scenario} caseDef={c} origin={origin} linked={linked === c.id} />
        ))}
      </ul>
    </section>
  );
}

function CaseCard({
  scenario,
  caseDef,
  origin,
  linked,
}: {
  scenario: ScenarioDef;
  caseDef: CaseDef;
  origin: string;
  /** The address names this card: it's marked, so it's found at a glance. */
  linked: boolean;
}) {
  const router = useRouter();
  const headingId = React.useId();
  const href = `/scenarios/${scenario.id}/${caseDef.id.slice(scenario.id.length + 1)}`;
  return (
    <li
      /* Leaving the case comes back to this card (`/scenarios#<id>`). */
      id={caseDef.id}
      aria-labelledby={headingId}
      className={`flex flex-col gap-3 rounded-md border p-6 ${
        linked ? "border-stroke-brand-strong bg-surface-brand-faint" : "border-stroke-default bg-surface-elevated"
      }`}
    >
      <div className="flex flex-col gap-1">
        {/* Its reference; a click copies the card's link, which opens this list at this card. */}
        <CopyText text={`${origin}/scenarios#${caseDef.id}`} copiedLabel="Link copied" className="self-start">
          {refOf(caseDef.id)}
        </CopyText>
        <h3 id={headingId} className="text-body-md-semibold text-text-primary">
          {caseDef.name}
        </h3>
      </div>
      {/* Who it's seen as (each role it switches to too), and where it starts. */}
      <ul aria-label="Roles and start page" className="flex flex-wrap gap-1">
        {rolesOf(caseDef).map((role) => (
          <li key={role}>
            <Tag size="xs" tone={ROLE_TONE[role]}>{roleLabel(role)}</Tag>
          </li>
        ))}
        <li>
          <Tag size="xs" tone="success">{startPageOf(caseDef)}</Tag>
        </li>
      </ul>
      <p className="flex-1 text-body-sm-regular text-text-secondary">{caseDef.demonstrates}</p>
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" data-start onClick={() => router.push(href)}>
          Start<span className="sr-only"> {caseDef.name}</span>
        </Button>
        <Button size="sm" variant="secondary" onClick={() => router.push(`${href}?view=participant`)}>
          As participant<span className="sr-only">: {caseDef.name}</span>
        </Button>
      </div>
    </li>
  );
}
