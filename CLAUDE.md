# VCP Prototype

The team's **shared clickable prototype** of VCP: one screen per route, built
only from the VCP Design System package (`@vdm-design-team/vcp-design-system`)
with sample data. Designers build screens here; the dev team builds the real
app from them. `main` is the prototype everyone clicks through.

@AGENTS.md

## Rules — apply to every change

1. **Build only from the design system.** Every control, tag, table, modal,
   bar and rail comes from `@vdm-design-team/vcp-design-system`. Before
   writing any UI, read the piece's page in
   `node_modules/@vdm-design-team/vcp-design-system/docs/<name>.md` (when to
   use it, props, accessibility, the "Don't" list). Use only props it
   documents. Never copy a component's code into this repo.
2. **Something missing is a design-system request, not a local component.**
   If a screen needs a section or control the package doesn't have, and it
   would appear on more than one screen, stop and say so: it belongs in the
   design-system repo (VDM-Design-Team/VCP-design-system) as a PR. Local
   pieces in `src/components/` are only for layout that one screen needs.
3. **Tokens only.** No hex, no px, no arbitrary Tailwind values
   (`bg-[#336afa]`, `p-[13px]`). Colours: `bg-surface-*` (`bg-surface-canvas`,
   `bg-surface-base`, `bg-surface-elevated`), `text-text-*` (`text-text-primary`,
   `text-text-secondary`, `text-text-subtle`), `border-stroke-*`
   (`border-stroke-default`), and the `action-*` / `accent-*` families.
   Spacing: Tailwind's numeric scale (`p-1` = 4px, `p-4` = 16px). Type:
   `text-{tier}-{size}-{weight}` (`text-body-md-regular`,
   `text-title-sm-semibold`). Radius `rounded-sm|md`, shadows `shadow-card`.
   Names like `text-content-*`, `border-line-*` or `p-md` are outdated and
   produce nothing.
4. **Light and dark.** Every screen must work in both; the top bar's switch
   flips them. Tokens make that free — a hardcoded colour breaks it.
5. **Accessible.** Real headings in order, labels on icon-only controls,
   nothing that only works with a mouse.

## How the app is laid out

- `src/app/<rail-key>/page.tsx` — one screen per route. The route is the
  rail row's key (`my-values`, `assigned`, `drafts`, `task-log`, …); the
  Dashboard is `/`.
- Every screen renders `<Screen active="<rail-key>" header={…}>` from
  `src/components/screen.tsx`: VCP's `AppShell` with the rail, the app bar
  and the screen's title band (`PageTitle`; an Added Value's page uses `size="sm"` with its status buttons and ⋮ menu).
- `src/app/[screen]/page.tsx` lists the rail rows not designed yet. When you
  build one, give it its own folder and take it off that list.
- Sample data lives in the screen's file, or in `src/data/` once more than
  one screen shares it. No real customer data, ever.

## Scenarios and cases

Two ways in, one set of screens: **Explore** (the Dashboard, with the sample
data) and the **Scenarios catalogue** (`/scenarios`). A scenario is a user's
task; a case is one set of conditions inside it. (Until 2 Dec 2026 these were
called flows and scenarios. **Flow** now means only the product feature:
reusable routes that send an Added Value through several domains. It is never
a catalogue entry.)

- `scenarios/<scenario-id>.md`: the scenario doc (goal, entry points, steps,
  failures and recovery, exit, open questions). The approved behaviour.
- `src/scenarios/<scenario-id>.ts`: the scenario's cases. **One definition per
  case** feeds both its catalogue card and its start. A case changes the
  data a screen starts with, never the screen.
- `src/scenarios/catalogue.ts`: every scenario, in the FigJam Index's order.
  Planned scenarios stay listed with no Start.
- Each case has **guided steps** (`steps` in its definition): the
  reviewer card walks through them with Back and Next, outlining the part of
  the screen each step is about (`target`: `step:<name>` for an element marked
  `data-case-step`, `group:<Label>`, `button:<Text>`, `link:<href>`). A step with two or more
  ways on has `options`, and Next opens a menu of them. **Next does what the
  step asks**, and doing it yourself moves the walk on too, so the card and the
  screen never disagree: a press step has `action` (Next presses the target;
  a `step:` target presses the button inside it), a change on the form has
  `fill` (Next fills it in; your own change counts once it's done and you stop
  typing), fields that aren't the AV form (a dialog's reason, a demo link, a
  row's checkbox, a filter, an assignee) have `enter` (field name → text,
  option words, a list of words for a multi-select, or true/false; Next enters
  them, your own entries count once they all hold something), a page to open
  has `open` (Next opens it), and a drag step has `drop` (row, section). A step
  can press `first` what it takes to reach its fields (`field:Date`, then the
  picker's days), skipping a button that's already open. Next's own click
  closes a popover (the bell's, a palette), so a step inside one presses its
  trigger `first`. With a dialog or menu open, targets and fields are looked for
  in it first, and the card stays usable above it (DS `aboveModal`);
  `button:<Text>[n]` picks the nth of a name ("Add reaction[2]").
  `enter` also types into a comment box, and gives a file field a stand-in file
  of the name it's given. Write such a step as "Type a title, or press Next".
  A step's `path` is exact, or
  uses `*` (one segment in the middle, the rest at the end). A case that needs
  sample AVs changed lists them in `avs` (matched by id). When the user's own
  click opens another page, the walk follows to the step for that page. **Back**
  puts back what the screen held when that step began (the sample data, the
  role, the rail and the page) and rebuilds the screen, then redoes the fills
  and presses walked on that page before it; a step that only shows what a
  press did on the same page (a dialog, its entries, a branch picked in it)
  goes back to the press. The
  participant view has no guidance. **Reset, Finish and Leave case** put
  everything back: the sample data (anything the case created or changed),
  its toasts, the role and the rail. Finish and Leave return to the list, at
  the case's card. While a case is open, View as sits beside its card,
  usable only if a step mentions View as or presses a role; otherwise it
  shows the case's role, disabled.
- **One card per outcome.** A case keeps its own card when its starting
  data, its person or its result differs. Cancel paths, "who sees it" checks
  and single validations are steps or branches of the case they belong to,
  and the scenario doc's failures table still lists every rule on its own row. A
  different person keeps a card only when they *do* something different: what
  a role can't do (no Accept for a user, no Add Part for a non-editor) is a row
  in the scenario doc, not a card. A cut case's id is never reused.
- The catalogue has two tabs. **Live**: what the live product does.
  **Proposed**: an approved design and its cases, waiting to be built. A
  case says `stage: "proposed"` until its design is in the live product,
  then the line goes and it's Live (the default). A design still in review
  is seen on its PR's preview link, never on `main`.
- Each card shows its reference (`AV-09.handoff`, read off the case id, so it
  never changes; searchable); a click copies the card's link,
  `/scenarios#<case-id>`, which opens the list at that card (on its tab,
  filters cleared, marked, focus on Start) without starting it.
  `/scenarios#AV-09.handoff` works too. A link to a case that isn't there (a
  cut one) says so. The mark is only a pointer: a click anywhere else puts it
  down and drops the `#`. Opened from a link (not on the way back from a
  case), a DS toast says so ("Linked case: …") with the case's **Start**; its
  ✕ puts the mark down too.
- **Does a change need a scenario?** Decide from what it changes, so the
  list holds only what someone needs to walk through:

  | The change | Scenario |
  |---|---|
  | A token, atom, component variant, restyle or accessibility fix | None: what a user does hasn't changed |
  | A page pattern or modal changed, same task and same result | Update the existing case's `steps`; no new card |
  | Same task, a new outcome (another person, other starting data, another result) | A new case in the existing scenario |
  | A new user task that spans screens or has a decision in it | A new scenario |
  | A cancel path, a validation, what a role can't do | Never a card: a step, or a row in the scenario doc (see "One card per outcome") |

  Two brakes keep the list short. **A new scenario needs its FigJam Index
  page first**: a flow nobody has drawn isn't a scenario yet. **A new case
  names the outcome it shows that no case shows yet**; without one, it's a
  step of an existing case.
- **A change to a scenario that's already Live** gets a Proposed version of
  a case only when both hold:
  1. **It's the scenario's own task.** A new bell belongs to Activity · 02
     Notifications; AV · 01 Submit only passes the bell, so it gets no copy.
  2. **The walk changes.** The steps would read differently, point at
     something else, or end somewhere else. If only the look changes, nothing
     goes in Proposed: the change ships and the Live cases pick it up.

  Then there are two versions, one per tab. The proposed one is its own case
  (`stage: "proposed"`, its own id) that names the Live case it `revises`,
  and the Live card points to it. The changed part of the screen shows the
  new design only while a proposed case is open, so the Live cases keep
  today's screen. Live means "the task works as the product does today", not
  a pixel match: a shared part (the bell, the app bar, the rail) switches only
  in the scenario that owns it. When it ships, one PR puts the proposed steps
  into the Live case under its own id (so shared links keep working), cuts
  the proposed case (its link goes to the Live card) and deletes the old
  screen code. `revises` and the screen switch get built in the first PR
  that revises a case.
- **How a design with a scenario gets approved.** Its design-system PR links
  this repo's PR, and the reviewer approves both together, the DS PR's
  pieces and this PR's preview link. Once the DS version is released, this
  PR merges with its cases `stage: "proposed"`, and when the dev team ships
  it, a one-line PR makes them Live.
- `/scenarios/<scenario-id>/<case>` is a case's shareable link. Opening it
  resets the sample data, the role and the rail, then opens its screen.
  `?view=participant` hides the reviewer controls for a usability session.
  Links from before the rename still work: `src/app/flows/[scenario]/[case]`
  forwards `/flows/<scenario-id>/<case>` here, query included. `/flows`
  itself is the product's Flows page (Admin · 05); an old link to one of the
  catalogue's cards (`/flows#<case-id>`) goes on to `/scenarios`.
- A scenario change updates the doc, its cases, the catalogue and the screens
  in the same PR. If its FigJam page also needs changing, say so.

## It's a static site

`next build` writes plain files to `out/` (`output: "export"`), which
Cloudflare Pages serves. So no Server Actions, cookies, route handlers,
redirects or rewrites, and a dynamic route needs `generateStaticParams`.
Interactivity is client state (`"use client"`).

## Workflow

- One branch per screen or change (`screen/drafts-list`, `fix/…`), from a
  freshly pulled `origin/main`. Never push to `main`.
- Open a PR. CI builds it and deploys a **preview link** for that branch;
  review the screen there, then merge.
- Bring `main` into a branch with merge, not rebase. Never force-push.
- Before committing, list the changed files and check they're the task's.
- `npm run lint` and `npm run build` must pass (CI runs both).
- New design-system version: `npm i @vdm-design-team/vcp-design-system@latest`
  in its own PR, and click through every screen on the preview.

## Commands

| | |
|---|---|
| `npm run dev` | The prototype at http://localhost:3000 |
| `npm run build` | The static site in `out/` (what Cloudflare serves) |
| `npm run lint` | ESLint |
