/**
 * Content Validity Index (Phase II, secondary outcome).
 *
 * Method: Lynn 1986 (protocol reference 22) and Polit & Beck 2006 (reference 23).
 * A panel of 5-7 experts rates every output screen on a 4-point ordinal scale for
 * RELEVANCE and, separately, CLARITY. An "endorsement" is a rating of 3 or 4.
 *
 *   I-CVI      = endorsements / raters, per screen per dimension
 *   S-CVI/Ave  = mean of the I-CVIs across screens
 *   S-CVI/UA   = proportion of screens every expert endorsed
 *   kappa*     = I-CVI corrected for chance agreement (Polit & Beck 2006)
 *
 * Protocol thresholds: I-CVI >= 0.78 and S-CVI/Ave >= 0.90.
 *
 * Experts judge the clarity, relevance and clinical usability of each output.
 * They do NOT judge whether a recommendation matches CPIC: the knowledge base is
 * built from CPIC, so that agreement is true by construction and is explicitly
 * not a study outcome (protocol, Validation Approach, Level 2).
 */

export type CviDimension = "relevance" | "clarity";

export const CVI_DIMENSIONS: CviDimension[] = ["relevance", "clarity"];

export const CVI_DIMENSION_LABELS: Record<CviDimension, string> = {
  relevance: "Relevance",
  clarity: "Clarity",
};

/** The 4-point scale. Ratings of 3 or 4 count as an endorsement. */
export const CVI_SCALE: Record<CviDimension, { value: number; label: string }[]> = {
  relevance: [
    { value: 1, label: "Not relevant" },
    { value: 2, label: "Somewhat relevant" },
    { value: 3, label: "Quite relevant" },
    { value: 4, label: "Highly relevant" },
  ],
  clarity: [
    { value: 1, label: "Not clear" },
    { value: 2, label: "Somewhat clear" },
    { value: 3, label: "Quite clear" },
    { value: 4, label: "Highly clear" },
  ],
};

export const I_CVI_THRESHOLD = 0.78;
export const S_CVI_AVE_THRESHOLD = 0.9;

/** Panel size the protocol asks for (Lynn 1986). */
export const MIN_EXPERTS = 5;
export const MAX_EXPERTS = 7;

export type ReviewScreen = {
  id: string;
  name: string;
  /** What this screen is for, in the expert's terms. */
  purpose: string;
  /** How to reach it. `?expert=1` reveals the SCREEN id tags in the evaluator. */
  href: string;
  /** How to get to this particular state once the page is open. */
  how: string;
};

/**
 * The output screens rated for content validity. The ids match the SCREEN tags
 * rendered in the evaluator when `?expert=1` is set, so an expert can always see
 * which screen they are rating.
 */
export const REVIEW_SCREENS: ReviewScreen[] = [
  {
    id: "S1",
    name: "Drug selection",
    purpose: "Choosing the medication to evaluate, and seeing which gene applies to it.",
    href: "/interactions?expert=1",
    how: "The first screen of the evaluator.",
  },
  {
    id: "S2",
    name: "Genotype entry",
    purpose: "Entering the result exactly as a pharmacogenomic laboratory report states it.",
    href: "/interactions?expert=1",
    how: "Choose a drug, for example clopidogrel, to reach step 2.",
  },
  {
    id: "S3",
    name: "Recommendation and alert",
    purpose: "The headline action, the assigned phenotype, and how that phenotype was derived.",
    href: "/interactions?expert=1",
    how: "Enter a genotype, for example CYP2C19 *2/*2, and select Check this result.",
  },
  {
    id: "S4",
    name: "Evidence detail",
    purpose: "The full CPIC recommendation text, evidence strength, implications and guideline links.",
    href: "/interactions?expert=1",
    how: "On the result screen, expand Full CPIC recommendation and evidence.",
  },
  {
    id: "S5",
    name: "Case profile entry",
    purpose: "Entering several pharmacogene results at once, before checking a whole medication list.",
    href: "/panel",
    how: "The left-hand panel. Select Load an example patient to see it populated.",
  },
  {
    id: "S6",
    name: "Full case report",
    purpose: "Every CPIC Level A drug affected by the entered genes, grouped with the most serious first.",
    href: "/panel",
    how: "Add results, then select Check all CPIC Level A drugs.",
  },
];

export function findScreen(id: string): ReviewScreen | undefined {
  return REVIEW_SCREENS.find((screen) => screen.id === id);
}

export function isValidRating(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 4;
}

/** A rating of 3 or 4 endorses the item; 1 or 2 does not. */
export function isEndorsement(value: number): boolean {
  return value >= 3;
}

/** C(n, k), computed iteratively so no factorial overflows for a panel of 5-10. */
export function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const limit = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= limit; i++) result = (result * (n - limit + i)) / i;
  return Math.round(result);
}

/**
 * Probability of chance agreement for `agreements` endorsements out of `raters`:
 * Pc = [N! / (A!(N-A)!)] x 0.5^N  (Polit & Beck 2006).
 */
export function chanceAgreement(raters: number, agreements: number): number {
  if (raters <= 0) return 0;
  return combinations(raters, agreements) * Math.pow(0.5, raters);
}

/**
 * I-CVI corrected for chance agreement.
 * Polit & Beck's evaluation: >0.74 excellent, 0.60-0.74 good, 0.40-0.59 fair.
 */
export function modifiedKappa(raters: number, agreements: number): number | null {
  if (raters <= 0) return null;
  const iCvi = agreements / raters;
  const pc = chanceAgreement(raters, agreements);
  if (1 - pc === 0) return null;
  return round4((iCvi - pc) / (1 - pc));
}

export function kappaVerdict(kappa: number): "Excellent" | "Good" | "Fair" | "Poor" {
  if (kappa > 0.74) return "Excellent";
  if (kappa >= 0.6) return "Good";
  if (kappa >= 0.4) return "Fair";
  return "Poor";
}

export type CviInput = {
  evaluatorId: string;
  screenId: string;
  relevance: number;
  clarity: number;
};

export type ScreenCvi = {
  screenId: string;
  raters: number;
  agreements: number;
  iCvi: number;
  kappa: number | null;
  meetsThreshold: boolean;
  /** True when every expert endorsed it, which S-CVI/UA counts. */
  universalAgreement: boolean;
};

export type DimensionCvi = {
  dimension: CviDimension;
  screens: ScreenCvi[];
  /** Mean of the I-CVIs. The protocol's scale-level endpoint. */
  sCviAve: number | null;
  /** Proportion of screens endorsed by every expert. Reported alongside Ave. */
  sCviUa: number | null;
  meetsThreshold: boolean;
};

export type CviSummary = {
  evaluators: string[];
  screensRated: number;
  screensExpected: number;
  dimensions: Record<CviDimension, DimensionCvi>;
  /** Screens where either dimension falls below 0.78, for Phase IV revision. */
  flagged: { screenId: string; dimension: CviDimension; iCvi: number }[];
  complete: boolean;
};

function round4(value: number): number {
  return Number(value.toFixed(4));
}

/**
 * Summarises a panel's ratings.
 *
 * Only experts who actually rated a screen count towards that screen's I-CVI,
 * so a partially completed panel reports honestly rather than treating a missing
 * rating as a non-endorsement.
 */
export function summariseCvi(ratings: CviInput[], screens: ReviewScreen[] = REVIEW_SCREENS): CviSummary {
  const evaluators = [...new Set(ratings.map((r) => r.evaluatorId))].sort();

  const dimensions = {} as Record<CviDimension, DimensionCvi>;
  const flagged: CviSummary["flagged"] = [];

  for (const dimension of CVI_DIMENSIONS) {
    const perScreen: ScreenCvi[] = [];

    for (const screen of screens) {
      const values = ratings
        .filter((r) => r.screenId === screen.id)
        .map((r) => r[dimension])
        .filter(isValidRating);
      if (values.length === 0) continue;

      const agreements = values.filter(isEndorsement).length;
      const iCvi = round4(agreements / values.length);
      const meets = iCvi >= I_CVI_THRESHOLD;
      if (!meets) flagged.push({ screenId: screen.id, dimension, iCvi });

      perScreen.push({
        screenId: screen.id,
        raters: values.length,
        agreements,
        iCvi,
        kappa: modifiedKappa(values.length, agreements),
        meetsThreshold: meets,
        universalAgreement: agreements === values.length,
      });
    }

    const sCviAve = perScreen.length
      ? round4(perScreen.reduce((sum, s) => sum + s.iCvi, 0) / perScreen.length)
      : null;
    const sCviUa = perScreen.length
      ? round4(perScreen.filter((s) => s.universalAgreement).length / perScreen.length)
      : null;

    dimensions[dimension] = {
      dimension,
      screens: perScreen,
      sCviAve,
      sCviUa,
      meetsThreshold: sCviAve != null && sCviAve >= S_CVI_AVE_THRESHOLD,
      };
  }

  const screensRated = new Set(ratings.map((r) => r.screenId)).size;

  return {
    evaluators,
    screensRated,
    screensExpected: screens.length,
    dimensions,
    flagged,
    complete:
      evaluators.length >= MIN_EXPERTS &&
      screens.every((screen) =>
        evaluators.every((id) => ratings.some((r) => r.evaluatorId === id && r.screenId === screen.id)),
      ),
  };
}
