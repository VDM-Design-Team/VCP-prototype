import { CASES } from "@/scenarios/catalogue";
import { CaseStart } from "./case-start";

/* One static page per runnable case: its shareable link. */
export function generateStaticParams() {
  return CASES.map(({ scenario, case: c }) => ({ scenario: scenario.id, case: c.id.slice(scenario.id.length + 1) }));
}

export default async function CaseStartPage({ params }: PageProps<"/scenarios/[scenario]/[case]">) {
  /* `case` is a reserved word: its segment is read as `caseKey`. */
  const { scenario, case: caseKey } = await params;
  return <CaseStart scenarioId={scenario} caseKey={caseKey} />;
}
