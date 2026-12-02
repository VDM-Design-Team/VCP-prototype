import { CASES } from "@/scenarios/catalogue";
import { ForwardToCase } from "./forward-to-case";

/* A case's old shareable link, from before user flows were renamed scenarios (and their scenarios cases): one static
   page per case, over the same ids as /scenarios/<scenario>/<case>, that forwards there. It stays when the
   product's Flows page takes over the bare /flows. */
export function generateStaticParams() {
  return CASES.map(({ scenario, case: c }) => ({ scenario: scenario.id, case: c.id.slice(scenario.id.length + 1) }));
}

export default async function OldCaseLink({ params }: PageProps<"/flows/[scenario]/[case]">) {
  /* `case` is a reserved word: its segment is read as `caseKey`. */
  const { scenario, case: caseKey } = await params;
  return <ForwardToCase to={`/scenarios/${scenario}/${caseKey}`} />;
}
