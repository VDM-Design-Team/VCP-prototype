"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Button, Menu, aboveModal, useToast } from "@vdm-design-team/vcp-design-system";
import { useAddedValues } from "./av-store";
import { useHolidays } from "./holiday-store";
import { useNotifications } from "./notification-store";
import { useBudgets } from "./budget-store";
import { useSettings } from "./settings-store";
import { ADMIN_DOMAINS, useShellState } from "./shell-state";
import { findCase } from "@/scenarios/catalogue";
import type { ScenarioDef, CaseDef, CaseStep, StepFill } from "@/scenarios/types";

export type CaseView = "reviewer" | "participant";

/**
 * One step walked: which step, the page it happened on, and how the walk got
 * there. `action`: the reviewer (or Next) pressed the previous step's target on
 * the same page, so what this step shows is that press's result. `fill`: the
 * previous step's change was made (by Next, or by the reviewer). `page`: the
 * reviewer's own click opened another page.
 */
export interface WalkedStep {
  index: number;
  path: string;
  via: "start" | "next" | "action" | "fill" | "enter" | "page";
}

/**
 * Whether each walked step (by its place in the trail) needs a dialog or popover Back can't rebuild: its part of the
 * screen was inside one when it began, and its own `first` can't open it again (it starts inside it, as a date
 * picker's field does, rather than on the page, as the bell does). Back then goes on to the press that opens it.
 */
const inDialogAt = new Map<number, boolean>();

type FormValues = Record<string, unknown>;
/** What Back does again after rebuilding a form's page: a fill, or a press (a blocked Submit's errors). */
type Redo = { set: FormValues } | { press: string };
interface CaseForm {
  set: (patch: FormValues) => void;
}

const isObject = (v: unknown): v is FormValues => typeof v === "object" && v !== null && !Array.isArray(v);

/** `set` merged into the form's values, a nested object (`details`) one level deep. */
const merged = <T extends object>(values: T, set: FormValues): T => {
  const out: FormValues = { ...(values as FormValues) };
  for (const [k, v] of Object.entries(set)) out[k] = isObject(v) && isObject(out[k]) ? { ...out[k], ...v } : v;
  return out as T;
};

/** Whether the form holds `set` (each key the same; a nested object, key by key). */
const holds = (values: FormValues, set: FormValues): boolean =>
  Object.entries(set).every(([k, v]) =>
    isObject(v) && isObject(values[k]) ? holds(values[k], v) : JSON.stringify(values[k]) === JSON.stringify(v),
  );

const fillDone = (fill: StepFill, values: FormValues) => (fill.done ? fill.done(values) : holds(values, fill.set));

interface CaseState {
  /** The case running now, if one was started. Explore prototype has none. */
  active?: { scenario: ScenarioDef; case: CaseDef };
  view: CaseView;
  /** Bumped on every start and Reset, so the screen remounts from the case's setup. */
  run: number;
  /** Bumped on Back, so the whole screen is rebuilt from the data put back (not on start: the start page would restart). */
  rebuilt: number;
  /** The steps walked so far; the last is the current one. Back goes to an earlier one. */
  trail: readonly WalkedStep[];
  /**
   * Go on: to the step with id `goto` (a branch), else to the current step's
   * `next`, else the following step. With `from`, only if the walk is still on
   * that step (a press that also opened another page has already moved it).
   * `via`: the walk moves because the current step's target was pressed (`action`), its change made (`fill`) or
   * its fields entered (`enter`).
   */
  next: (goto?: string, from?: number, via?: "action" | "fill" | "enter") => void;
  back: () => void;
  /** Set the case's conditions (fresh data, its role, an open rail) and return the route it opens on. */
  start: (scenarioId: string, caseKey: string, view?: CaseView) => string | undefined;
  /** Leave the case (Finish, Leave case): the sample data, toasts, role and rail all go back to how they were. */
  clear: () => void;
  /** The values of the form on screen (the AV form), for `fill` steps; undefined when there's none. */
  formValues?: FormValues;
  /** Makes a `fill` step's change on the form on screen. */
  fillForm: (set: FormValues) => void;
  /** For `useCaseForm`: the form on screen registers itself, reports its values, and takes the fills to put back. */
  connectForm: (form: CaseForm | null) => void;
  reportForm: (values: FormValues | undefined) => void;
  takeReplay: () => Redo[];
}

const CaseContext = React.createContext<CaseState | null>(null);

interface Snapshot {
  stores: unknown[];
  role: ReturnType<typeof useShellState>["role"];
  collapsed: boolean;
  domain: string;
  dashboardView: ReturnType<typeof useShellState>["dashboardView"];
}

/** Whether a step happens on this page. A `*` at the end matches the rest; one in the middle, one segment. */
const onPage = (step: CaseStep, caseDef: CaseDef, pathname: string) => {
  const path = step.path ?? caseDef.start;
  if (!path.includes("*")) return pathname === path;
  const parts = path.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  const last = path.endsWith("*") ? ".*" : "";
  return new RegExp(`^${parts.slice(0, path.endsWith("*") ? -1 : undefined).join("[^/]+")}${last}$`).test(pathname);
};

/**
 * The prototype's case runner, not part of VCP. A case
 * changes the data and conditions a screen starts with, never the screen.
 */
export function CaseProvider({ children }: { children: React.ReactNode }) {
  const { reset } = useAddedValues();
  const { reset: resetHolidays } = useHolidays();
  const { reset: resetNotifications } = useNotifications();
  const { reset: resetBudgets } = useBudgets();
  const { reset: resetSettings } = useSettings();
  const avStore = useAddedValues();
  const holidayStore = useHolidays();
  const notificationStore = useNotifications();
  const budgetStore = useBudgets();
  const settingsStore = useSettings();
  const { role, collapsed, domain, dashboardView, setRole, setCollapsed, setDomain, setMyDomains, setDashboardView } = useShellState();
  const router = useRouter();
  const { dismissAll } = useToast();
  const pathname = usePathname();
  const [active, setActive] = React.useState<CaseState["active"]>();
  const [view, setView] = React.useState<CaseView>("reviewer");
  const [run, setRun] = React.useState(0);
  const [rebuilt, setRebuilt] = React.useState(0);
  const [trail, setTrail] = React.useState<WalkedStep[]>([{ index: 0, path: pathname, via: "start" }]);
  /* The form on screen, for fill steps: how to change it, what it holds, and the fills Back puts back into it. */
  const form = React.useRef<CaseForm | null>(null);
  const [formValues, setFormValues] = React.useState<FormValues>();
  const replay = React.useRef<{ at?: WalkedStep; redo: Redo[] }>({ redo: [] });

  /* What everything looked like when each walked step began: the sample data,
     the role, the rail. Taken once the step's page has drawn, so a press's
     result is in it. Back puts it back. */
  const snapshots = React.useRef(new WeakMap<WalkedStep, Snapshot>());
  const take = (): Snapshot => ({
    stores: [avStore, holidayStore, notificationStore, budgetStore, settingsStore].map((s) => s.snapshot()),
    role,
    collapsed,
    domain,
    dashboardView,
  });
  const latestTake = React.useRef(take);
  const stores = [avStore, holidayStore, notificationStore, budgetStore, settingsStore];
  const latestStores = React.useRef(stores);
  React.useEffect(() => {
    latestTake.current = take;
    latestStores.current = stores;
  });
  const top = trail[trail.length - 1];
  React.useEffect(() => {
    if (active && !snapshots.current.has(top)) snapshots.current.set(top, latestTake.current());
  }, [active, top]);

  /* When the user's own click lands them on another page (Submit opens the AV),
     the walk follows: to the first later step that happens there. */
  const [seenPath, setSeenPath] = React.useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (active) {
      const steps = active.case.steps;
      const current = trail[trail.length - 1].index;
      if (steps[current] && !onPage(steps[current], active.case, pathname)) {
        const later = steps.findIndex((s, i) => i > current && onPage(s, active.case, pathname));
        if (later !== -1) setTrail([...trail, { index: later, path: pathname, via: "page" }]);
      }
    }
  }

  const value = React.useMemo<CaseState>(
    () => ({
      active,
      view,
      run,
      rebuilt,
      trail,
      next: (goto, from, via) => {
        if (!active) return;
        const steps = active.case.steps;
        const current = trail[trail.length - 1].index;
        if (from !== undefined && from !== current) return;
        const target = goto ?? steps[current]?.next;
        const to = target ? steps.findIndex((s) => s.id === target) : current + 1;
        if (to >= 0 && to < steps.length) setTrail([...trail, { index: to, path: pathname, via: via ?? "next" }]);
      },
      back: () => {
        if (!active || trail.length < 2) return;
        /* Back rebuilds the screen as it was when that step began. A step that only shows what a press did on the
           same page (a blocked Submit's errors, an open dialog) can't be rebuilt without the press, so Back goes on
           to the step that asks for it: Next presses it again. */
        let to = trail.length - 1;
        /* Entries in a dialog or on a list (a reason, ticked rows) aren't sample data either: Back goes on to the step
           that asks for them, and Next enters them again. */
        const redone = (via: WalkedStep["via"]) => via === "action" || via === "enter";
        /* A branch picked on a press's result ("Which reason?" in the reject dialog) belongs to that press too. */
        const branched = (i: number) => trail[i].via === "next" && !!active.case.steps[trail[i - 1].index]?.options;
        /* Only a step that just shows a press's result goes: one that asks for something of its own (a press, an
           entry, a fill, a choice) stays, unless what it asks for was inside a dialog Back can't rebuild. */
        const resultOnly = (i: number) => {
          const step = active.case.steps[trail[i].index];
          const asks = !!(step?.action || step?.enter || step?.fill || step?.first || step?.options);
          return !asks || !!inDialogAt.get(i);
        };
        while (
          to > 1 &&
          (redone(trail[to - 1].via) || branched(to - 1)) &&
          resultOnly(to - 1) &&
          trail[to - 1].path === trail[to - 2].path
        )
          to -= 1;
        const kept = trail.slice(0, to);
        const landing = kept[kept.length - 1];
        /* The form isn't sample data: it's rebuilt from the case's setup. So what the walk did on this page
           before the landing step is done again, in order: its fills (as the steps wrote them, not as typed) and
           its presses that stayed on the page (a blocked Submit, so its errors are back). */
        const arrived = kept.findLastIndex((w, i) => i === 0 || kept[i - 1].path !== w.path);
        replay.current = {
          at: landing,
          redo: kept.slice(arrived, -1).flatMap((w, i, walked): Redo[] => {
            const step = active.case.steps[w.index];
            if (step?.fill) return [{ set: step.fill.set }];
            if (step?.action && step.target && walked[i + 1]?.via === "action") return [{ press: step.target }];
            return [];
          }),
        };
        const snap = snapshots.current.get(landing);
        if (snap) {
          latestStores.current.forEach((s, i) => s.restore(snap.stores[i]));
          setRole(snap.role);
          setCollapsed(snap.collapsed);
          setDomain(snap.domain);
          setDashboardView(snap.dashboardView);
        }
        dismissAll();
        setTrail(kept);
        setRun((n) => n + 1);
        setRebuilt((n) => n + 1);
        if (landing.path !== pathname) router.push(landing.path);
      },
      start: (scenarioId, caseKey, nextView = "reviewer") => {
        const found = findCase(scenarioId, caseKey);
        if (!found) return undefined;
        /* Isolation: nothing carries over from what ran before, shell state included. */
        reset(found.case.avs);
        resetHolidays();
        resetNotifications(found.case.notifications);
        resetBudgets();
        resetSettings(found.case.settings);
        dismissAll();
        setRole(found.case.role);
        setMyDomains(found.case.myDomains ?? ADMIN_DOMAINS);
        setDomain(found.case.domain ?? ADMIN_DOMAINS[0]);
        setDashboardView(found.case.dashboardView ?? "cycle");
        setCollapsed(false);
        setActive(found);
        setView(nextView);
        setTrail([{ index: 0, path: found.case.start, via: "start" }]);
        replay.current = { redo: [] };
        setRun((n) => n + 1);
        return found.case.start;
      },
      clear: () => {
        /* Nothing a case did outlives it: what it created or changed, its toasts, its role. */
        reset();
        resetHolidays();
        resetNotifications();
        resetBudgets();
        resetSettings();
        dismissAll();
        setRole("user");
        setMyDomains(ADMIN_DOMAINS);
        setDomain(ADMIN_DOMAINS[0]);
        setDashboardView("cycle");
        setCollapsed(false);
        setActive(undefined);
        setView("reviewer");
        setTrail([{ index: 0, path: "/scenarios", via: "start" }]);
      },
      formValues,
      fillForm: (set) => form.current?.set(set),
      connectForm: (f) => {
        form.current = f;
      },
      reportForm: setFormValues,
      /* Only while the walk is still on the step Back landed on. Not emptied on reading: a form can mount twice
         (React's development checks), and the second one must redo it too. */
      takeReplay: () => (replay.current.at === trail[trail.length - 1] ? replay.current.redo : []),
    }),
    [active, view, run, rebuilt, trail, formValues, pathname, router, reset, resetHolidays, resetNotifications, resetBudgets, resetSettings, dismissAll, setRole, setCollapsed, setDomain, setMyDomains, setDashboardView],
  );

  return <CaseContext.Provider value={value}>{children}</CaseContext.Provider>;
}

/**
 * The screen, rebuilt on Back: it starts again from the data put back, with
 * nothing left open from the step it came from. (Start and Reset rebuild the
 * form through `run`; keying this on `run` would restart the start page.)
 */
export function CaseScreen({ children }: { children: React.ReactNode }) {
  const { rebuilt } = useCase();
  return <React.Fragment key={rebuilt}>{children}</React.Fragment>;
}

/**
 * Whether a case shows how the roles differ: one of its steps says to switch View as, or presses a role.
 * Only then is View as usable while it's open; otherwise it shows the case's role, disabled.
 */
export const switchesRole = (caseDef: CaseDef) =>
  caseDef.steps.some((s) => /\bView as\b/.test(s.text) || /^button:(User|Project Manager|Admin|Super Admin)$/.test(s.target ?? ""));

export function useCase() {
  const state = React.useContext(CaseContext);
  if (!state) throw new Error("useCase needs <CaseProvider> above it (it's in the root layout).");
  return state;
}

/**
 * A form a case's `fill` steps can change (the AV form): Next makes a step's
 * change through `setValues`, and the walk moves on when the user makes it
 * themselves. After Back rebuilds the screen, the fills walked before go back in.
 */
export function useCaseForm<T extends object>(values: T, setValues: React.Dispatch<React.SetStateAction<T>>) {
  const { connectForm, reportForm, takeReplay } = useCase();
  React.useEffect(() => {
    connectForm({ set: (set) => setValues((v) => merged(v, set)) });
    const redo = takeReplay();
    let stopped = false;
    void (async () => {
      for (const r of redo) {
        /* Each after the page has drawn the one before. */
        await new Promise((done) => window.setTimeout(done, 60));
        if (stopped) return;
        if ("set" in r) setValues((v) => merged(v, r.set));
        else redoPress(r.press);
      }
    })();
    return () => {
      stopped = true;
      connectForm(null);
      reportForm(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per form: a rebuilt screen mounts a new one
  }, []);
  React.useEffect(() => {
    reportForm(values as FormValues);
  }, [values, reportForm]);
}

/** The case's setup, when the running case belongs to one of the scenarios that open this screen. */
export function useCaseSetup<T>(scenarioIds: string | readonly string[]): T | undefined {
  const { active } = useCase();
  const ids: readonly string[] = typeof scenarioIds === "string" ? [scenarioIds] : scenarioIds;
  return active && ids.includes(active.scenario.id) ? (active.case.setup as T) : undefined;
}

/* ---------- Finding and highlighting what a step is about ---------- */

const nameOf = (el: Element) =>
  (
    el.getAttribute("aria-label") ??
    (el.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
  ).trim();

/** A button's words as a screen reader hears them: its text without the `aria-hidden` parts ("+2" → "Show 2 more reactions"). */
const spokenText = (el: HTMLElement) => {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return copy.textContent?.trim();
};

/** See `CaseStep.target`: `step:<name>`, `group:<Label>`, `region:<Heading>`, `button:<Text>` or `link:<href>`. */
/**
 * Where to look: what's in front first (the topmost open dialog, then an open menu, its submenu before it), then
 * the whole page. A dialog over a dialog (the review's reason over the review), a menu over the page, can share a
 * button's words ("Reject", "Backlog"), and the one in front is the one meant.
 */
function scopes(): ParentNode[] {
  const dialogs = [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')];
  const menus = [...document.querySelectorAll<HTMLElement>('[role="menu"]')].reverse();
  return [...dialogs.slice(-1), ...menus, document];
}

function findTarget(target: string): HTMLElement | null {
  const at = target.indexOf(":");
  const kind = target.slice(0, at);
  const value = target.slice(at + 1);
  const outsideBar = (el: Element) => !el.closest("[data-case-bar]");
  if (kind === "step") return document.querySelector<HTMLElement>(`[data-case-step="${CSS.escape(value)}"]`);
  if (kind === "button") {
    /* A trailing `[n]` picks the nth button of that name in its scope ("Add reaction[2]": the second comment's). */
    const nth = value.match(/^(.*)\[(\d+)\]$/);
    const name = nth ? nth[1] : value;
    const index = nth ? Number(nth[2]) - 1 : 0;
    for (const root of scopes()) {
      /* A trailing `*` matches the start of the name ("Part 2:*"), for a name that depends on what was typed. */
      const matches = (text: string | null | undefined) => !!text && (name.endsWith("*") ? text.startsWith(name.slice(0, -1)) : text === name);
      const found = [...root.querySelectorAll<HTMLElement>("button")].filter(
        /* By its words, or for an icon-only button its name (`aria-label`, or a `title`, as IconButton's). */
        (b) => outsideBar(b) && [b.textContent?.trim(), spokenText(b), b.getAttribute("aria-label"), b.title].some(matches),
      );
      if (found.length) return found[index] ?? null;
    }
    return null;
  }
  if (kind === "group")
    /* A toolbar too: DS AVListPage's bulk bar is the toolbar "Bulk actions". */
    return [...document.querySelectorAll<HTMLElement>('[role="group"], [role="toolbar"]')].find((g) => nameOf(g).startsWith(value)) ?? null;
  /* A named section (a DS card names its region by its heading: "Cycle Summary", "In Case You Missed it"), for the
     parts of a DS page pattern the prototype can't wrap in a `data-case-step` of its own. */
  if (kind === "region")
    return [...document.querySelectorAll<HTMLElement>('section, [role="region"]')].find((r) => outsideBar(r) && nameOf(r).startsWith(value)) ?? null;
  if (kind === "field") return findField(value);
  if (kind === "link")
    return [...document.querySelectorAll<HTMLElement>("a")].find((a) => outsideBar(a) && a.getAttribute("href") === value) ?? null;
  return null;
}

/** What a press step presses: its target, or for a `step:` wrapper the button in it (the ⋮ menu's trigger, the back arrow). */
function pressable(target: string): HTMLElement | null {
  const found = findTarget(target);
  return found && found.tagName !== "BUTTON" ? (found.querySelector<HTMLElement>("button") ?? found) : found;
}
/* ---------- Entering fields (`CaseStep.enter`) ---------- */

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLElement;
type Entry = string | boolean | readonly string[];

/** A field's names: its `aria-label`, its labels' words and its placeholder. */
const fieldNames = (el: HTMLElement) =>
  [
    el.getAttribute("aria-label"),
    nameOf(el),
    ...[...((el as HTMLInputElement).labels ?? [])].map((l) => l.textContent),
    (el as HTMLInputElement).placeholder,
  ]
    .map((n) => n?.replace(/\s+/g, " ").trim())
    .filter((n): n is string => !!n);

/**
 * The field `name` names (its start is enough): a text field, a `<select>`, a checkbox, or a dropdown button (a
 * combobox, or a button that opens a list of options). Looked for in the topmost dialog, then in the step's own
 * part of the screen (a copy's "Title", not the AV's), then anywhere.
 */
function findField(name: string, within?: HTMLElement | null): Field | null {
  const roots = scopes();
  if (within) roots.splice(roots.length - 1, 0, within);
  for (const root of roots) {
    const found = [
      ...root.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]), textarea, [role="textbox"][contenteditable], select, button[role="combobox"], button[aria-haspopup="listbox"]',
      ),
    ].find((el) => !el.closest("[data-case-bar]") && fieldNames(el).some((n) => n.startsWith(name)));
    if (found) return found;
  }
  return null;
}

const isCheck = (el: Field): el is HTMLInputElement => el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio");
/** A file field ("Upload a file"): Next attaches a stand-in file of the step's name, made here, never uploaded. */
const isFile = (el: Field): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "file";
const isText = (el: Field): el is HTMLInputElement | HTMLTextAreaElement =>
  (el instanceof HTMLInputElement && !isFile(el)) || el instanceof HTMLTextAreaElement;
/** A comment box: an editable `role="textbox"` (DS `CommentInput`), not an input. */
const isEditable = (el: Field) => !isText(el) && el.isContentEditable;
/** What a text field or comment box holds. */
const textOf = (el: Field) => (isText(el) ? el.value : (el.textContent ?? ""));
const wordsOf = (value: Entry) => (Array.isArray(value) ? value : [String(value)]) as readonly string[];
/** A dropdown button's options: in its list, or its lists when they're grouped (`aria-controls` names each). */
const optionsOf = (el: HTMLElement) =>
  (el.getAttribute("aria-controls") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((id) => [...(document.getElementById(id)?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]);
const says = (option: HTMLElement, words: string) => (spokenText(option) ?? "").includes(words);
const selectText = (el: HTMLSelectElement) => el.options[el.selectedIndex]?.text.trim() ?? "";

/**
 * Whether the field holds what the step asks. `exact` is Next's question: a checkbox as asked, a dropdown on the
 * asked option(s). Without it, the reviewer's: anything chosen counts (they may pick another reason). Text counts
 * once there is some either way, so Next never types over what the reviewer wrote. An empty value asks for the
 * field to be cleared ("clear the copy's title"), so it holds when it's empty.
 */
function holdsEntry(el: Field, value: Entry, exact: boolean, before?: string): boolean {
  if (isCheck(el)) return el.checked === value;
  if (isFile(el)) return !!el.files?.length;
  if (value === "" && (isText(el) || isEditable(el))) return textOf(el) === "";
  /* Text the field held when the step began (an edit's old name) is the page's, not the reviewer's: Next types over it. */
  if (isText(el) || isEditable(el)) {
    const text = textOf(el);
    return text.trim() !== "" && !(exact && before !== undefined && text === before && text !== value);
  }
  if (el instanceof HTMLSelectElement) return exact ? selectText(el).startsWith(String(value)) : el.value !== "";
  const options = optionsOf(el);
  const chosen = options.filter((o) => o.getAttribute("aria-selected") === "true");
  /* The reviewer's own picks count once there are as many as the step asks for ("pick VCP and NT"). */
  if (options.length) return exact ? wordsOf(value).every((w) => chosen.some((o) => says(o, w))) : chosen.length >= wordsOf(value).length;
  /* No list on the page while it's shut: the button shows its choice as its text, or its placeholder. */
  const shown = spokenText(el) ?? "";
  if (exact) return wordsOf(value).every((w) => shown.includes(w));
  return shown !== "" && !fieldNames(el).includes(shown) && !/^Select\b/.test(shown);
}

/** Set a React-controlled field the way typing or picking would, so the page hears the change. */
function setNative(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string, event: "input" | "change") {
  const proto = Object.getPrototypeOf(el) as object;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event(event, { bubbles: true }));
}

const pause = (ms: number) => new Promise((done) => window.setTimeout(done, ms));

/** Enter one value: tick or untick, pick an option (or several) by its words, or type the text. */
async function enterValue(el: Field, value: Entry) {
  if (isCheck(el)) {
    if (el.checked !== value) el.click();
    return;
  }
  if (isFile(el)) {
    const files = new DataTransfer();
    files.items.add(new File(["Sample file for the prototype."], String(value), { type: "application/pdf" }));
    el.files = files.files;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (el instanceof HTMLSelectElement) {
    const words = String(value);
    const options = [...el.options];
    const option = options.find((o) => o.text.trim() === words) ?? options.find((o) => o.text.trim().startsWith(words));
    if (option) setNative(el, option.value, "change");
    return;
  }
  if (isText(el)) {
    /* As typing would: in, the words, then out. A number field (DS `Stepper`) keeps what's typed only on Enter or
       on leaving it, so it gets the Enter; no other field does, where Enter could submit or send. */
    el.focus();
    setNative(el, String(value), "input");
    await pause(30);
    if (el.inputMode === "numeric") el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    el.blur();
    return;
  }
  /* A comment box: type into it as the keyboard would, so its editor hears every change. */
  if (isEditable(el)) {
    el.focus();
    document.getSelection()?.selectAllChildren(el);
    document.execCommand("insertText", false, String(value));
    return;
  }
  /* A dropdown button: press each option that isn't chosen yet, opening the list first if its options aren't on
     the page. Some lists choose on the press (mouse-down) rather than the click, so that follows if the click
     didn't choose it. */
  if (!optionsOf(el).length) {
    el.click();
    await pause(150);
  }
  for (const words of wordsOf(value)) {
    const option = optionsOf(el).find((o) => says(o, words));
    if (!option || option.getAttribute("aria-selected") === "true") continue;
    option.click();
    await pause(60);
    if (option.getAttribute("aria-selected") !== "true") option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await pause(100);
  }
}

/** The step's own part of the screen, when its target is a `step:` element. */
const stepArea = (target?: string) => (target?.startsWith("step:") ? findTarget(target) : null);

/** Every field the step names holds something (`exact`: what the step asks). */
const entered = (enter: Record<string, Entry>, target?: string, exact = false) =>
  Object.entries(enter).every(([name, value]) => {
    const el = findField(name, stepArea(target));
    return !!el && holdsEntry(el, value, exact);
  });

/** The text fields' words when the current step began, so Next can tell the page's text from the reviewer's. */
let textAtStart = new Map<string, string>();
const noteTextAtStart = (enter: Record<string, Entry> | undefined, target?: string) => {
  textAtStart = new Map();
  for (const name of Object.keys(enter ?? {})) {
    const el = findField(name, stepArea(target));
    if (el && (isText(el) || isEditable(el))) textAtStart.set(name, textOf(el));
  }
};

/** Next's part: enter what isn't entered yet, in order, each after the page has drawn the one before. */
async function enterAll(enter: Record<string, Entry>, target?: string) {
  for (const [name, value] of Object.entries(enter)) {
    const el = findField(name, stepArea(target));
    if (el && !holdsEntry(el, value, true, textAtStart.get(name))) await enterValue(el, value);
    await pause(60);
  }
}

/* Back's own presses (redoing a blocked Submit) aren't the reviewer's: the walk doesn't move on them. */
let redoing = false;
const redoPress = (target: string) => {
  redoing = true;
  try {
    pressable(target)?.click();
  } finally {
    redoing = false;
  }
};

/**
 * A drag a reviewer would make with the mouse (`CaseStep.drop`), done with
 * the same drag events, so the page handles it as theirs. Nothing happens when
 * the row is already in that section (they dragged it themselves).
 */
async function dropRow({ row, on }: { row: string; on: string }) {
  const pause = () => new Promise((r) => window.setTimeout(r, 80));
  if (document.querySelector("[data-kanban-card]")) return moveCard({ row, on }, pause);
  const sections = [...document.querySelectorAll<HTMLElement>("main section")];
  const titled = (title: string) => sections.find((s) => s.querySelector("h2")?.textContent?.startsWith(title));
  const rowIn = (section?: HTMLElement) =>
    [...(section?.querySelectorAll<HTMLTableRowElement>("tbody tr") ?? [])].find((r) =>
      r.cells[0]?.textContent?.startsWith(row),
    );
  if (rowIn(titled(on))) return;
  const tr = sections.map(rowIn).find(Boolean);
  const target = titled(on);
  if (!tr || !target) return;
  const data = new DataTransfer();
  tr.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
  await pause();
  target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: data }));
  await pause();
  target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));
  tr.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: data }));
  await pause();
}

/**
 * The same on the Kanban Board (Planning · 04), with the keys a keyboard user would press: Space picks the card up, the
 * arrows carry it to the column, Space drops it. The board's pointer drag holds the pointer, which a script can't, and the
 * keys run the same moves and checks. `row` is the card's AV reference, `on` the column's name. Nothing happens when the
 * card is already there.
 */
async function moveCard({ row, on }: { row: string; on: string }, pause: () => Promise<unknown>) {
  const columns = [...document.querySelectorAll<HTMLElement>("[data-drop-state]")];
  const nameOfColumn = (col: HTMLElement) =>
    document.getElementById(col.getAttribute("aria-labelledby") ?? "")?.querySelector('[aria-hidden="true"]')?.textContent?.trim();
  const card = document.querySelector<HTMLElement>(`[data-kanban-card="${CSS.escape(row.toLowerCase())}"]`);
  const from = card ? columns.indexOf(card.closest<HTMLElement>("[data-drop-state]")!) : -1;
  const to = columns.findIndex((col) => nameOfColumn(col) === on);
  if (!card || from < 0 || to < 0 || from === to) return;
  const press = (key: string) => card.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  card.focus();
  press(" ");
  await pause();
  for (let i = 0; i < Math.abs(to - from); i++) {
    press(to > from ? "ArrowRight" : "ArrowLeft");
    await pause();
  }
  press(" ");
  await pause();
}

/**
 * An outline around the part of the screen the current step is about. It
 * follows the element as the page scrolls or changes, and never takes a click.
 */
function StepHighlight({ target, stepKey }: { target: string; stepKey: string }) {
  const [rect, setRect] = React.useState<DOMRect | null>(null);

  React.useEffect(() => {
    let frame = 0;
    let scrolled = false;
    const tick = () => {
      const el = findTarget(target);
      if (el && !scrolled) {
        /* Only when it's out of view, and only as far as needed, so it never
           fights the page's own scrolling (a blocked Submit scrolls to its first error). A part taller than the
           screen (the whole form) is in view once any of it shows: scrolling to its nearest edge would pull the
           page away from that first error. And none while the page has just put the cursor in an invalid field. */
        const box = el.getBoundingClientRect();
        const showing = box.bottom > 0 && box.top < window.innerHeight;
        const fits = box.height <= window.innerHeight;
        const onError = document.activeElement?.getAttribute("aria-invalid") === "true";
        if (!onError && (!showing || (fits && (box.top < 0 || box.bottom > window.innerHeight))))
          el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        scrolled = true;
      }
      const r = el?.getBoundingClientRect() ?? null;
      setRect((prev) =>
        prev && r && prev.x === r.x && prev.y === r.y && prev.width === r.width && prev.height === r.height ? prev : r,
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, stepKey]);

  if (!rect || rect.width === 0) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-60 rounded-md outline-4 outline-offset-4 outline-stroke-focused shadow-card transition-all"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
    />
  );
}

/** Moves the walk on when the user presses an action step's target themselves. */
function ActionWatcher({ target, onDone }: { target: string; onDone: () => void }) {
  const done = React.useRef(onDone);
  React.useEffect(() => {
    done.current = onDone;
  });
  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const el = findTarget(target);
      /* After the page has handled the press, so the step after sees its result. */
      if (!redoing && el && event.target instanceof Node && el.contains(event.target)) window.setTimeout(() => done.current());
    };
    /* In the capture phase: a dialog takes its buttons off the page while it handles the click, so by the
       time the click bubbles up to `document`, its Cancel or Confirm is gone and can't be found. */
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [target]);
  return null;
}

/**
 * Moves the walk on when the user makes a fill step's change themselves: once
 * it's done and they've stopped typing for a moment, so it doesn't move on the
 * first letter.
 */
function FillWatcher({ fill, values, onDone }: { fill: StepFill; values: FormValues; onDone: () => void }) {
  const done = React.useRef(onDone);
  React.useEffect(() => {
    done.current = onDone;
  });
  /* Only a change made on this step counts: a step that starts done waits for Next. */
  const [start] = React.useState(values);
  React.useEffect(() => {
    if (values === start || !fillDone(fill, values)) return;
    const t = window.setTimeout(() => done.current(), 800);
    return () => window.clearTimeout(t);
  }, [fill, values, start]);
  return null;
}

/**
 * Moves the walk on when the user enters an `enter` step's fields themselves: once they all hold something and
 * the user has stopped typing for a moment. A step whose fields start filled waits for Next.
 */
function EnterWatcher({ enter, target, onDone }: { enter: Record<string, Entry>; target?: string; onDone: () => void }) {
  const done = React.useRef(onDone);
  React.useEffect(() => {
    done.current = onDone;
  });
  React.useEffect(() => {
    const startedDone = entered(enter, target);
    let timer: number | undefined;
    const onChange = () => {
      window.clearTimeout(timer);
      if (startedDone || !entered(enter, target)) return;
      timer = window.setTimeout(() => done.current(), 800);
    };
    /* A pick in a combobox is a click, not an input event. */
    const onClick = () => window.setTimeout(onChange, 100);
    document.addEventListener("input", onChange, true);
    document.addEventListener("change", onChange, true);
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("input", onChange, true);
      document.removeEventListener("change", onChange, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [enter, target]);
  return null;
}

/* ---------- The card ---------- */

/**
 * While a case runs. The reviewer is walked through it a step at a time:
 * Back and Next, Next opening a menu where the step has more than one way on,
 * and the part of the screen each step is about outlined. A participant sees
 * only the task, with no guidance. The prototype's own control, floating bottom
 * left (the role switch is bottom centre, the toasts bottom right).
 */
export function CaseBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { active, view, trail, next, back, start, clear, formValues, fillForm } = useCase();
  const headingId = React.useId();
  /* What the step's text fields hold as it begins (once the page has drawn it), for Next's `enter`. */
  const current = active?.case.steps[trail[trail.length - 1].index];
  React.useEffect(() => {
    const t = window.setTimeout(() => noteTextAtStart(current?.enter, current?.target), 50);
    return () => window.clearTimeout(t);
  }, [current, pathname]);
  /* As a step begins: note whether its part of the screen is in a dialog (for Back), and if it's inside a popover
     or menu that isn't open (Next's own click on the step before closed it), open it, so the reviewer can do the
     step themselves. Only `first` presses that open something (`aria-expanded`) are made: a step's other `first`
     presses (dismissing cards, ticking rows) stay Next's. */
  const at = trail.length - 1;
  const guided = view !== "participant";
  const stepHere = !!active && !!current && onPage(current, active.case, pathname);
  React.useEffect(() => {
    if (!current || !stepHere) return;
    let cancelled = false;
    const part = () =>
      current.target
        ? findTarget(current.target)
        : current.enter
          ? (Object.keys(current.enter).map((name) => findField(name)).find(Boolean) ?? null)
          : null;
    const shown = () =>
      current.target ? !!findTarget(current.target) : !current.enter || Object.keys(current.enter).every((name) => !!findField(name));
    const t = window.setTimeout(async () => {
      if (guided && current.first && !shown()) {
        for (const f of current.first) {
          const el = pressable(f);
          if (cancelled || !el?.hasAttribute("aria-expanded") || el.getAttribute("aria-expanded") === "true") continue;
          el.click();
          await pause(150);
        }
      }
      if (cancelled) return;
      const inDialog = (el: Element | null | undefined) => !!el?.closest('[role="dialog"], [role="alertdialog"]');
      const opener = current.first?.[0] ? pressable(current.first[0]) : null;
      inDialogAt.set(at, inDialog(part()) && !(opener && !inDialog(opener)));
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [current, stepHere, at, guided]);
  if (!active || pathname.startsWith("/scenarios")) return null;
  const { scenario, case: caseDef } = active;
  const key = caseDef.id.slice(scenario.id.length + 1);
  /* Back to the list, at this case's card. */
  const leave = () => {
    clear();
    router.push(`/scenarios#${encodeURIComponent(caseDef.id)}`);
  };

  if (view === "participant") {
    return createPortal(
      <aside
        data-case-bar
        {...aboveModal}
        aria-labelledby={headingId}
        className="fixed bottom-4 left-4 z-60 w-80 rounded-md border border-stroke-default bg-surface-elevated p-4 shadow-card"
      >
        {/* The task only: no steps, no outlines. The participant says when they're done (a usability test's rule:
            whether they really got there is what the facilitator watches), which also takes them back to the list. */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id={headingId} className="text-label-sm-medium text-text-secondary">
              Your task
            </h2>
            <p className="text-body-sm-medium text-text-primary">{caseDef.task}</p>
          </div>
          <div>
            <Button size="sm" onClick={leave}>
              I&apos;m done
            </Button>
          </div>
        </div>
      </aside>,
      document.body,
    );
  }

  const index = trail[trail.length - 1].index;
  const step = caseDef.steps[index];
  const last = !step?.options && !step?.next && index >= caseDef.steps.length - 1;
  const here = step && onPage(step, caseDef, pathname);
  /* A press whose next step is on another page (Submit → the AV's page) can fail: a blocked Submit stays put. So the
     walk moves only when that page opens, which the page-change follow above does; moving on the click would describe
     a success that did not happen. A press whose next step is on this page (a menu, a dialog, "Blocked: …") moves on
     the click. */
  const following = step?.next ? caseDef.steps.find((s) => s.id === step.next) : caseDef.steps[index + 1];
  const movesOnClick = !following || onPage(following, caseDef, pathname);
  /* Next does what the step asks: the press, the change, the page, the drop. The walk then moves on as it would
     if the reviewer had done it. */
  const actOrNext = () => {
    if (step?.drop && !document.querySelector('[role="dialog"]')) {
      void dropRow(step.drop).then(() => next(undefined, undefined, "action"));
      return;
    }
    if (step?.fill && here && formValues) {
      if (!fillDone(step.fill, formValues)) fillForm(step.fill.set);
      next(undefined, undefined, "fill");
      return;
    }
    if (step?.open && pathname !== step.open) {
      router.push(step.open);
      return;
    }
    if ((step?.enter || step?.first) && here) {
      const { enter, first, action, target } = step;
      void (async () => {
        /* After Next's own click is done, as a press step does: a palette or menu opened during that click would
           take it as one outside it and close at once. */
        await pause(0);
        for (const t of first ?? []) {
          const el = pressable(t);
          /* Already open (a popover the reviewer left open): pressing it again would close it. */
          if (el?.getAttribute("aria-expanded") === "true") continue;
          el?.click();
          await pause(150);
        }
        if (enter) await enterAll(enter, target);
      })().then(() => {
        /* With a press too ("pick a reason and press Reject"), the press moves the walk on, as the reviewer's would. */
        if (action && target) window.setTimeout(() => pressable(target)?.click(), 60);
        else next(undefined, undefined, "enter");
      });
      return;
    }
    if (step?.action && step.target) {
      const target = step.target;
      /* After Next's own click is done: a menu the press opens would otherwise take that click as one
         outside it and close at once. */
      window.setTimeout(() => {
        const el = pressable(target);
        /* "Open Status" when it's open already (the reviewer left it open): pressing would close it. Leave it open. */
        if (el?.getAttribute("aria-expanded") === "true") return next(undefined, undefined, "action");
        if (el) return el.click();
        /* Not on screen: Next's click closed the menu it's in, and any menu that one opened from (Status ›
           Pending Review › Reject). Open them again with the presses before it, back to the first one still on
           screen, then press it. Never move on without doing it, unless it can't be found at all. */
        const openers: string[] = [];
        for (let t = trail.length - 2; t >= 0; t--) {
          const before = caseDef.steps[trail[t].index];
          if (!before?.action || !before.target) break;
          openers.unshift(before.target);
          if (pressable(before.target)) break;
        }
        if (!openers.length) return next();
        void (async () => {
          for (const opener of openers) {
            const el = pressable(opener);
            if (el && el.getAttribute("aria-expanded") !== "true") el.click();
            await pause(150);
          }
          const again = pressable(target);
          if (again) again.click();
          else next();
        })();
      });
      return;
    }
    next();
  };

  return (
    <>
      {step?.target && here && <StepHighlight target={step.target} stepKey={`${caseDef.id}:${index}`} />}
      {step?.action && step.target && here && movesOnClick && (
        <ActionWatcher target={step.target} onDone={() => next(undefined, index, "action")} />
      )}
      {step?.fill && here && formValues && (
        <FillWatcher key={index} fill={step.fill} values={formValues} onDone={() => next(undefined, index, "fill")} />
      )}
      {step?.enter && !step.action && !step.first && here && (
        <EnterWatcher key={index} enter={step.enter} target={step.target} onDone={() => next(undefined, index, "enter")} />
      )}
      {/* The card is a layer of its own above the page and any open dialog (DS aboveModal, 3.5.0): portalled to <body>,
          drawn above the dialog's backdrop, and left usable while a dialog makes the rest of the page inert, so Back,
          Next and Reset work on a dialog step. The step's outline is drawn above the backdrop too. */}
      {createPortal(
        <aside
          data-case-bar
          {...aboveModal}
          aria-labelledby={headingId}
          className="fixed bottom-4 left-4 z-60 flex w-96 flex-col gap-3 rounded-md border border-stroke-default bg-surface-elevated p-4 shadow-card"
        >
          <div className="flex flex-col gap-1">
            <p className="text-label-sm-medium text-text-secondary">
              {scenario.area} · {scenario.number} {scenario.name}
            </p>
            <h2 id={headingId} className="text-title-sm-semibold text-text-primary">
              {caseDef.name}
            </h2>
          </div>
          {step && (
            <div className="flex flex-col gap-1 rounded-sm bg-surface-neutral-subtle p-3">
              <p className="text-label-sm-medium text-text-secondary">Step {trail.length}</p>
              {/* Polite: a new step is read out after whatever the user just did. */}
              <p aria-live="polite" className="text-body-sm-medium text-text-primary">
                {step.text}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" disabled={trail.length < 2} onClick={back}>
              Back
            </Button>
            {last ? (
              <Button size="sm" onClick={leave}>
                Finish
              </Button>
            ) : step?.options ? (
              <Menu
                align="left"
                trigger={<Button size="sm">Next</Button>}
                items={step.options.map((o) => ({ key: o.goto, label: o.label }))}
                onSelect={(goto) => goto && next(goto)}
              />
            ) : (
              <Button size="sm" onClick={actOrNext}>
                Next
              </Button>
            )}
            <span className="flex-1" />
            <Button
              size="sm"
              variant="tertiary"
              onClick={() => {
                const route = start(scenario.id, key, view);
                if (route) router.push(route);
              }}
            >
              Reset
            </Button>
            {/* On the last step Finish already goes back to the list. */}
            {!last && (
              <Button size="sm" variant="tertiary" onClick={leave}>
                Leave case
              </Button>
            )}
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
