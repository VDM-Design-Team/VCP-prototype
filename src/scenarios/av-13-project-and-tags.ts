import type { CaseDef, CaseStep, ScenarioDef } from "./types";
import { COMPLETE_DRAFT, type SubmitDraft } from "./av-01-submit";

/*
 * AV · 13 Project and Tags (AV VCP-14316 "Project Selection Refinement"; Figma section 2357:23109, final 8 Dec 2026;
 * FigJam AV · 13 279:425, approved 8 Dec 2026; DS 6.0.0, #546 and #547). An AV has one Project, from the Super
 * Admin's list (today's Global Tags, moved over), and Tags in two groups: a Category (Bug, Improvement, New Feature),
 * one and required, and one of the domain's own tags, optional. Figma's domain tags (Governance, HR) are placeholders,
 * as the prototype's are (Development's: Development, Frontend, Backend).
 */

/** Every other required field filled in: what is left is the Project and the Tags (Figma A1). */
const NO_PROJECT_OR_TAGS: SubmitDraft = {
  ...COMPLETE_DRAFT,
  details: { ...COMPLETE_DRAFT.details, project: undefined, category: undefined, tags: [] },
};

const pressSubmit = (text: string): CaseStep => ({ text, target: "button:Submit", action: true });
const submitted: CaseStep = {
  text: "The AV page opens, VCP-1211, Pending (Figma A5): the Project as a blue tag, the Tags as grey tags, the category first.",
  path: "/added-values/vcp-1211",
};

const onDomains = (text: string, target = "step:domains"): CaseStep => ({ text, target, path: "/domains" });
const pressOnDomains = (text: string, target: string, more: Partial<CaseStep> = {}): CaseStep => ({
  text,
  target,
  path: "/domains",
  action: true,
  ...more,
});

const base = {
  start: "/added-values/new",
  status: "Implemented",
  testing: "Not tested",
  role: "user",
} as const;

export const PROJECT_TAGS_CASES: readonly CaseDef<SubmitDraft | undefined>[] = [
  {
    ...base,
    id: "av-13-project-and-tags.choose",
    steps: [
      { text: "Every other required field is filled in. Project and Tags are empty (Figma A1).", target: "step:details" },
      {
        text: "Open Project and pick VCP, or press Next. One project per AV: picking one closes the list, and picking another replaces it.",
        target: "group:Project",
        fill: { set: { details: { project: "VCP" } }, done: (d: SubmitDraft) => !!d.details.project },
      },
      {
        text: "Open Tags: one list in two groups (Figma A3). Pick Bug under “Category · pick one”, or press Next.",
        target: "group:Tags",
        fill: { set: { details: { category: "Bug" } }, done: (d: SubmitDraft) => !!d.details.category },
      },
      {
        text: "Then one of Development's own tags under “Domain Tags · optional”: Frontend, or press Next. A second pick in a group replaces the first.",
        target: "group:Tags",
        fill: { set: { details: { tags: ["Frontend"] } }, done: (d: SubmitDraft) => !!d.details.tags?.length },
      },
      { text: "Chosen (Figma A4): the Project as text; Tags as the category, then the domain tag.", target: "step:details" },
      pressSubmit("Press Submit, or Next. The Project and the category are checked with the AV's other required fields."),
      submitted,
    ],
    name: "Choose a project and tags",
    demonstrates: "One Project per AV; Tags as one list in two groups, a required category and an optional domain tag (Figma A1–A5).",
    conditions: "Eve (User) on the creation page, every field filled in but Project and Tags.",
    simulated: "Nothing is sent. The Projects and Categories are the Super Admin's lists in the prototype; the domain tags are placeholders.",
    expected: "VCP-1211 Pending, its Project VCP, its Tags Bug and Frontend.",
    task: "Put a new AV in the VCP project, as a bug, with one of Development's tags.",
    setup: NO_PROJECT_OR_TAGS,
  },
  {
    ...base,
    id: "av-13-project-and-tags.missing",
    steps: [
      { text: "Every other required field is filled in. Project and Tags are empty.", target: "step:details" },
      pressSubmit("Press Submit, or Next."),
      {
        text: "Figma B1: Project and Tags turn red, each with its message: “Please select a project before submitting.” and “Please select a category before submitting.” One Missing input toast for each.",
        target: "step:details",
      },
      {
        text: "A domain tag alone isn't enough: pick Frontend under Domain Tags, or press Next. Tags stays red until a category is picked.",
        target: "group:Tags",
        fill: { set: { details: { tags: ["Frontend"] } }, done: (d: SubmitDraft) => !!d.details.tags?.length },
      },
      {
        text: "Pick VCP as the Project and Improvement under Category, or press Next. Each error clears as its field is filled.",
        target: "step:details",
        fill: {
          set: { details: { project: "VCP", category: "Improvement" } },
          done: (d: SubmitDraft) => !!d.details.project && !!d.details.category,
        },
      },
      pressSubmit("Press Submit again, or Next."),
      submitted,
    ],
    name: "Submit without a Project or a Category",
    demonstrates: "Both are required: each field's error and its own Missing input toast; a domain tag doesn't count as a category (Figma B1).",
    conditions: "Eve (User) on the creation page, every field filled in but Project and Tags.",
    simulated: "Nothing is sent.",
    expected: "Two field errors and two toasts, then VCP-1211 Pending once the Project and a category are picked.",
    task: "Submit an AV before choosing its project or its category, then put it right.",
    setup: NO_PROJECT_OR_TAGS,
  },
  {
    ...base,
    role: "super-admin",
    start: "/domains",
    id: "av-13-project-and-tags.lists",
    steps: [
      onDomains(
        "Super Admin › Domains (Figma C1): Domains, Projects (every Global Tag moved over) and Categories. Projects and Categories are the same in every domain, and only the Super Admin changes them.",
      ),
      pressOnDomains("Press Add New on Categories, or Next.", "button:Add New[3]"),
      pressOnDomains("“Add a new Category”: type Documentation and Submit, or press Next.", "button:Submit", {
        enter: { "Category Name": "Documentation" },
      }),
      pressOnDomains("Documentation is at the end, and every AV's Tags now offer it. Open its ⋯ and press Rename, or Next.", "button:Rename", {
        first: ["button:Actions for Documentation"],
      }),
      pressOnDomains("“Rename Category”: change it to Docs and Save, or press Next.", "button:Save", { enter: { "Category Name": "Docs" } }),
      pressOnDomains(
        "Now Improvement's ⋯ → Delete, or Next. Added Values carry it, so the next step refuses it.",
        /* The menu's Delete also says "destructive action" to screen readers: match its start. */
        "button:Delete*",
        { first: ["button:Actions for Improvement"] },
      ),
      pressOnDomains("“Are you sure you want to delete this category?” Press Delete, or Next.", "button:Delete"),
      pressOnDomains(
        "Refused: “Category in use”, with how many Added Values carry it, as for a project in use. The dialog stays open: press Cancel, or Next.",
        "button:Cancel",
      ),
      onDomains("A domain's Admin has no Domains page: they keep their own Domain Tags, as today (Admin · 04)."),
    ],
    name: "Keep the Projects and Categories lists",
    demonstrates: "The Super Admin's Projects and Categories: Add New, ⋯ Rename and Delete, as on every list; one in use can't be deleted (Figma C1).",
    conditions: "Eve as Super Admin on Domains.",
    simulated: "Kept in the prototype only. Every AV form reads the lists, so a category added here is offered at once.",
    expected: "Docs added and renamed; Improvement refused, still in the list.",
    task: "Add a category, rename it, and try to delete one that Added Values use.",
    setup: undefined,
  },
];

export const PROJECT_TAGS_SCENARIO: ScenarioDef = {
  id: "av-13-project-and-tags",
  area: "AV",
  number: "13",
  name: "Project and Tags",
  actor: "User, Super Admin",
  goal: "Put each AV in one project, with its category and, if it helps, one of the domain's tags.",
  figjam: "https://www.figma.com/board/Jl6ANWtBbRbTTo4ItjtdoQ/VCP-Flows---Scenarios?node-id=279-425",
  doc: "scenarios/av-13-project-and-tags.md",
  status: "Implemented",
  cases: PROJECT_TAGS_CASES,
};
