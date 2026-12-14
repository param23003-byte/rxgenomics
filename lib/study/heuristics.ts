/**
 * Heuristic evaluation (Phase II, secondary outcome).
 *
 * Nielsen's 10 usability heuristics and his 0-4 severity scale
 * (Nielsen 1994; protocol reference 24). 3-5 evaluators inspect the interface
 * independently, each recording the problems they find, the heuristic violated
 * and a severity rating.
 *
 * Evaluators must have usability, interface design or health informatics
 * experience and must not have worked on RxGenomics (protocol, selection
 * criteria).
 */

export type Heuristic = {
  id: number;
  name: string;
  description: string;
};

export const NIELSEN_HEURISTICS: Heuristic[] = [
  {
    id: 1,
    name: "Visibility of system status",
    description: "The system keeps the user informed about what is going on, through timely feedback.",
  },
  {
    id: 2,
    name: "Match between the system and the real world",
    description: "It speaks the user's language, with words and concepts familiar from clinical practice.",
  },
  {
    id: 3,
    name: "User control and freedom",
    description: "There is a clearly marked way out of an unwanted state: undo, back, start again.",
  },
  {
    id: 4,
    name: "Consistency and standards",
    description: "The same word, situation or action always means the same thing.",
  },
  {
    id: 5,
    name: "Error prevention",
    description: "The design prevents a problem from occurring rather than reporting it afterwards.",
  },
  {
    id: 6,
    name: "Recognition rather than recall",
    description: "Options and information are visible; the user need not remember them between steps.",
  },
  {
    id: 7,
    name: "Flexibility and efficiency of use",
    description: "Shortcuts let an experienced user work quickly without hindering a novice.",
  },
  {
    id: 8,
    name: "Aesthetic and minimalist design",
    description: "Nothing competes with the information that actually matters.",
  },
  {
    id: 9,
    name: "Help users recognise, diagnose and recover from errors",
    description: "Messages state the problem in plain language and suggest what to do.",
  },
  {
    id: 10,
    name: "Help and documentation",
    description: "Help is findable, task-focused and concrete when it is needed.",
  },
];

export function findHeuristic(id: number): Heuristic | undefined {
  return NIELSEN_HEURISTICS.find((h) => h.id === id);
}

/** Nielsen's severity scale. The protocol reports the count and severity of problems. */
export const SEVERITY_SCALE: { value: number; label: string; description: string }[] = [
  { value: 0, label: "Not a problem", description: "I do not agree that this is a usability problem at all." },
  { value: 1, label: "Cosmetic", description: "Need not be fixed unless time is available." },
  { value: 2, label: "Minor", description: "Fixing this should be given low priority." },
  { value: 3, label: "Major", description: "Important to fix, so should be given high priority." },
  { value: 4, label: "Catastrophic", description: "Imperative to fix before the product is released." },
];

export function severityLabel(value: number): string {
  return SEVERITY_SCALE.find((s) => s.value === value)?.label ?? "Unknown";
}

export function isValidSeverity(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 4;
}

export function isValidHeuristicId(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 10;
}

/** Where an evaluator can be asked to look. Mirrors the CVI screen list. */
export const REVIEW_PAGES: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/interactions", label: "Drug-gene interaction evaluator" },
  { href: "/panel", label: "Full case check" },
];

export type IssueStatus = "open" | "fixed" | "wont_fix" | "duplicate";

export const ISSUE_STATUSES: { value: IssueStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "fixed", label: "Fixed" },
  { value: "wont_fix", label: "Will not fix" },
  { value: "duplicate", label: "Duplicate" },
];

export function isValidStatus(value: unknown): value is IssueStatus {
  return ISSUE_STATUSES.some((s) => s.value === value);
}

export type IssueInput = {
  id?: number;
  evaluatorId: string;
  heuristic: number;
  severity: number;
  status?: IssueStatus;
};

export type HeuristicSummary = {
  evaluators: string[];
  total: number;
  /** Problems excluding those an evaluator rated 0 and those marked duplicate. */
  counted: number;
  meanSeverity: number | null;
  bySeverity: { severity: number; label: string; count: number }[];
  byHeuristic: { heuristic: number; name: string; count: number; meanSeverity: number | null }[];
  /** Severity 3 and 4: the problems Phase IV must address first. */
  priority: number;
};

function mean(values: number[]): number | null {
  if (!values.length) return null;
  return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2));
}

/**
 * Aggregates reported problems for the results table.
 *
 * Problems marked `duplicate` are excluded from the counts: when two evaluators
 * report the same defect, the facilitator merges them so one defect is counted
 * once, which is what the protocol's "number of problems" endpoint means.
 * Severity 0 entries stay in `total` but are excluded from `counted`, because an
 * evaluator who rated 0 is saying it is not a problem.
 */
export function summariseIssues(issues: IssueInput[]): HeuristicSummary {
  const live = issues.filter((i) => i.status !== "duplicate" && i.severity > 0);
  const severities = live.map((i) => i.severity);

  return {
    evaluators: [...new Set(issues.map((i) => i.evaluatorId))].sort(),
    total: issues.length,
    counted: live.length,
    meanSeverity: mean(severities),
    bySeverity: SEVERITY_SCALE.map((s) => ({
      severity: s.value,
      label: s.label,
      count: issues.filter((i) => i.status !== "duplicate" && i.severity === s.value).length,
    })),
    byHeuristic: NIELSEN_HEURISTICS.map((h) => {
      const matching = live.filter((i) => i.heuristic === h.id);
      return {
        heuristic: h.id,
        name: h.name,
        count: matching.length,
        meanSeverity: mean(matching.map((i) => i.severity)),
      };
    }),
    priority: live.filter((i) => i.severity >= 3).length,
  };
}
