import type { Recommendation } from "./types";

/**
 * The one-line heading shown above a CPIC recommendation.
 *
 * The heading is read from the recommendation text, never from the alert tier.
 * The tier says how much attention a result needs; it does not say what to do.
 * (Capecitabine in a DPYD intermediate metabolizer and tacrolimus in a CYP3A5
 * expresser are both "critical", but CPIC asks for a dose change, not avoidance.)
 *
 * Text that matches no rule gets the neutral "review" heading, so a wording this
 * file does not know can never be presented as a firm instruction.
 */

export type HeadlineKind = "avoid" | "alternative" | "increase" | "reduce" | "dosing" | "monitor" | "standard" | "review" | "none";

export type Headline = { kind: HeadlineKind; text: string };

const RULES: [RegExp, HeadlineKind, string][] = [
  [/^(no recommendation|n\/a)?$/i, "none", "No CPIC recommendation"],

  // The result does not settle the question; the full text has to be read.
  [/^neither .* could be assigned|enzyme activity must be measured|^(clinical findings|no \w+ genotype is available)/i, "review", "Genotype alone is not enough"],
  [/previously used|alternative agents are not available/i, "review", "Depends on the patient's history"],

  // Standard use, including phrases that contain the word "avoid".
  [/^(no reason to avoid|there is no need to avoid|no adjustments needed)|no indication to change dose/i, "standard", "Use the standard dose"],
  [/^avoid moderate and strong cyp2d6 inhibitors/i, "standard", "Standard dose, but avoid CYP2D6 inhibitors"],

  // Avoid.
  [/^avoid\b.*\b(unless|except)\b/i, "avoid", "Avoid, except in specific situations"],
  [/^avoid\b.*(if possible|if (a |an )?(amitrip\w+|tca|tricyclic antidepressant|tertiary amine) is warranted|for tertiary amines, consider)/i, "avoid", "Avoid if possible"],
  [/^avoid\b|\bdo not use\b|is not recommended|contraindicated|contraindiated/i, "avoid", "Avoid this drug"],

  // Alternatives.
  [/^(select|choose|prescribe|recommend) (an )?alternative/i, "alternative", "Choose an alternative"],
  [/^consider (an? )?(clinically appropriate )?(alternative|antidepressant not|hormonal therapy)/i, "alternative", "Consider an alternative"],

  // Dose changes.
  [/^increase starting/i, "increase", "Increase the starting dose"],
  [/^for first dose, use typical/i, "reduce", "Usual first dose, then a lower maintenance dose"],
  [/^initiate therapy with lowest recommended/i, "reduce", "Start at the lowest recommended dose"],
  [/^(reduce starting|consider a lower starting|consider a \d+% reduction|initiate \d+% of starting|consider initiating \w+ with decreased|for malignancy: initiate therapy with drastically reduced)|^initiate therapy with ((drastically )?reduced|decreased|\d+(-\d+)?% of)/i, "reduce", "Reduce the starting dose"],
  [/^prescribe ≤/i, "reduce", "Limit the starting dose"],
  [/^(initiate with a dose of|consider a starting total daily dose|initiate therapy at a total daily dose)/i, "dosing", "Follow the CPIC dosing steps"],

  // Standard start with something extra to do.
  [/^initiate standard starting daily dose\. consider increasing/i, "monitor", "Standard start; a higher dose may be needed"],
  [/^initiate standard starting daily dose\. for chronic/i, "monitor", "Standard start; a lower dose may do later"],
  [/^initiate therapy with recommended starting dose\. consider a slower/i, "monitor", "Standard start, then increase slowly"],
  [/^initiate therapy with recommended starting dose\. if patient does not/i, "monitor", "Standard start; a higher dose may be needed"],
  [/^(prescribe desired starting dose).*increased risk for myopathy/i, "monitor", "Standard start; watch for muscle symptoms"],
  [/^use .*(with caution|if no response)|^use aminoglycoside|^initiate therapy with recommended standard of care dosing\. use therapeutic/i, "monitor", "Standard dose, with close follow-up"],

  // Plain standard use.
  [/^(use|if considering clopidogrel, use at standard|prescribe desired starting|initiate therapy with (recommended|standard)|initiate efavirenz with standard)/i, "standard", "Use the standard dose"],
];

export function headlineFor(recommendation: string | null | undefined): Headline {
  const text = (recommendation ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^based on (?!genotype)[\w-]+( status)?, /i, "");
  for (const [pattern, kind, heading] of RULES) if (pattern.test(text)) return { kind, text: heading };
  return { kind: "review", text: "Read the full recommendation" };
}

/**
 * One heading for a set of matching recommendations. CPIC sometimes gives
 * different advice by clinical situation; when it does and the situation is not
 * known, no single instruction would be right.
 */
export function headlineForAll(recommendations: Pick<Recommendation, "recommendation">[]): Headline {
  if (!recommendations.length) return { kind: "none", text: "No CPIC recommendation" };
  const all = recommendations.map((r) => headlineFor(r.recommendation));
  return all.every((h) => h.text === all[0].text) ? all[0] : { kind: "review", text: "Depends on the clinical situation" };
}
