/**
 * Phase II evaluator codes.
 *
 * Experts and heuristic evaluators are identified by a study code only, the
 * same way participants are: no names, no contact details. Written informed
 * consent is held on paper by the facilitator (protocol, Materials and Methods).
 */

export type EvaluatorRole = "content_expert" | "heuristic_evaluator";

export const EVALUATOR_ROLES: { value: EvaluatorRole; label: string; prefix: string; description: string }[] = [
  {
    value: "content_expert",
    label: "Expert panel member",
    prefix: "E",
    description: "Rates each output screen for relevance and clarity (Content Validity Index).",
  },
  {
    value: "heuristic_evaluator",
    label: "Usability evaluator",
    prefix: "H",
    description: "Inspects the interface against Nielsen's 10 heuristics and rates problem severity.",
  },
];

export function rolePrefix(role: EvaluatorRole): string {
  return role === "content_expert" ? "E" : "H";
}

export function roleForCode(code: string): EvaluatorRole | null {
  if (/^E-\d{2,}$/.test(code)) return "content_expert";
  if (/^H-\d{2,}$/.test(code)) return "heuristic_evaluator";
  return null;
}

/** Normalises "e-1" to "E-01". Returns null when it is not a usable code. */
export function normaliseCode(input: string): string | null {
  const match = /^([EH])-?(\d{1,3})$/i.exec(input.trim());
  if (!match) return null;
  return `${match[1].toUpperCase()}-${match[2].padStart(2, "0")}`;
}

export function isValidCode(code: string, role?: EvaluatorRole): boolean {
  const actual = roleForCode(code);
  if (!actual) return false;
  return role ? actual === role : true;
}

export function homeFor(role: EvaluatorRole, code: string): string {
  const path = role === "content_expert" ? "/review/cvi" : "/review/heuristics";
  return `${path}?evaluator=${encodeURIComponent(code)}`;
}
