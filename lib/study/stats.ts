import { TAM_CONSTRUCT_LABELS, TAM_ITEMS, scoreTam, type TamConstruct } from "./tam";

/**
 * Descriptive summaries for the facilitator view. Hypothesis tests (ANOVA,
 * Kruskal-Wallis) are left to SPSS / PSPP, as the protocol states.
 */
export type Descriptive = { n: number; mean: number | null; sd: number | null };

export type AcceptanceRow = { group: string | null; sus: number | null; tam: Record<string, number> | null };

export type AcceptanceSummary = {
  groups: { group: string; sus: Descriptive; tam: Record<TamConstruct, Descriptive> }[];
  /** Cronbach's alpha per TAM construct; null when it cannot be calculated. */
  alpha: Record<TamConstruct, number | null>;
};

export const STUDY_GROUPS = ["pharmd_student", "trainee", "clinician"] as const;
export const TAM_CONSTRUCTS = Object.keys(TAM_CONSTRUCT_LABELS) as TamConstruct[];

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Sample variance (n - 1), as SPSS reports it. */
function variance(values: number[]): number {
  const m = mean(values);
  return values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
}

export function describeValues(values: number[]): Descriptive {
  return {
    n: values.length,
    mean: values.length ? mean(values) : null,
    sd: values.length > 1 ? Math.sqrt(variance(values)) : null,
  };
}

/** Rows are respondents, columns are items. */
export function cronbachAlpha(rows: number[][]): number | null {
  const k = rows[0]?.length ?? 0;
  if (rows.length < 2 || k < 2) return null;
  const totalVariance = variance(rows.map((row) => row.reduce((a, b) => a + b, 0)));
  if (totalVariance === 0) return null;
  const itemVariance = Array.from({ length: k }, (_, i) => variance(rows.map((row) => row[i]))).reduce((a, b) => a + b, 0);
  return (k / (k - 1)) * (1 - itemVariance / totalVariance);
}

export function summariseAcceptance(rows: AcceptanceRow[]): AcceptanceSummary {
  const summarise = (group: string, subset: AcceptanceRow[]) => {
    const scores = subset.flatMap((r) => (r.tam ? [scoreTam(r.tam)] : []));
    return {
      group,
      sus: describeValues(subset.flatMap((r) => (r.sus == null ? [] : [r.sus]))),
      tam: Object.fromEntries(
        TAM_CONSTRUCTS.map((c) => [c, describeValues(scores.map((s) => s[c]))]),
      ) as Record<TamConstruct, Descriptive>,
    };
  };

  return {
    groups: [...STUDY_GROUPS.map((g) => summarise(g, rows.filter((r) => r.group === g))), summarise("all", rows)],
    alpha: Object.fromEntries(
      TAM_CONSTRUCTS.map((c) => {
        const items = TAM_ITEMS.filter((i) => i.construct === c);
        return [c, cronbachAlpha(rows.flatMap((r) => (r.tam ? [items.map((i) => r.tam![i.id])] : [])))];
      }),
    ) as Record<TamConstruct, number | null>,
  };
}
