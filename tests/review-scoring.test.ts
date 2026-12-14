import { describe, expect, it } from "vitest";
import {
  CVI_SCALE,
  I_CVI_THRESHOLD,
  REVIEW_SCREENS,
  chanceAgreement,
  combinations,
  isEndorsement,
  kappaVerdict,
  modifiedKappa,
  summariseCvi,
  type CviInput,
} from "@/lib/study/cvi";
import { NIELSEN_HEURISTICS, SEVERITY_SCALE, summariseIssues } from "@/lib/study/heuristics";
import { normaliseCode, roleForCode, isValidCode } from "@/lib/study/evaluator";

/** Every expert rates every screen the same way. */
function panel(codes: string[], relevance: number, clarity = relevance): CviInput[] {
  return codes.flatMap((evaluatorId) =>
    REVIEW_SCREENS.map((screen) => ({ evaluatorId, screenId: screen.id, relevance, clarity })),
  );
}

describe("CVI instrument", () => {
  it("rates every output screen on a 4-point scale", () => {
    expect(REVIEW_SCREENS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(REVIEW_SCREENS.map((s) => s.id)).size).toBe(REVIEW_SCREENS.length);
    expect(CVI_SCALE.relevance).toHaveLength(4);
    expect(CVI_SCALE.clarity).toHaveLength(4);
  });

  it("counts 3 and 4 as an endorsement, 1 and 2 as not", () => {
    expect([1, 2, 3, 4].map(isEndorsement)).toEqual([false, false, true, true]);
  });
});

describe("I-CVI and S-CVI", () => {
  it("is 1.0 when every expert endorses every screen", () => {
    const summary = summariseCvi(panel(["E-01", "E-02", "E-03", "E-04", "E-05"], 4));
    expect(summary.dimensions.relevance.sCviAve).toBe(1);
    expect(summary.dimensions.relevance.sCviUa).toBe(1);
    expect(summary.dimensions.relevance.meetsThreshold).toBe(true);
    expect(summary.flagged).toEqual([]);
    expect(summary.complete).toBe(true);
  });

  it("is 0 when no expert endorses, and flags every screen", () => {
    const summary = summariseCvi(panel(["E-01", "E-02", "E-03", "E-04", "E-05"], 2));
    expect(summary.dimensions.relevance.sCviAve).toBe(0);
    expect(summary.dimensions.relevance.meetsThreshold).toBe(false);
    // Both dimensions flagged for every screen.
    expect(summary.flagged).toHaveLength(REVIEW_SCREENS.length * 2);
  });

  it("computes I-CVI as endorsements over raters", () => {
    // Four of five experts endorse S1's relevance; the fifth does not.
    const ratings: CviInput[] = [
      { evaluatorId: "E-01", screenId: "S1", relevance: 4, clarity: 4 },
      { evaluatorId: "E-02", screenId: "S1", relevance: 3, clarity: 4 },
      { evaluatorId: "E-03", screenId: "S1", relevance: 4, clarity: 4 },
      { evaluatorId: "E-04", screenId: "S1", relevance: 3, clarity: 4 },
      { evaluatorId: "E-05", screenId: "S1", relevance: 2, clarity: 4 },
    ];
    const summary = summariseCvi(ratings);
    const s1 = summary.dimensions.relevance.screens[0];
    expect(s1.raters).toBe(5);
    expect(s1.agreements).toBe(4);
    expect(s1.iCvi).toBe(0.8);
    expect(s1.meetsThreshold).toBe(true); // 0.80 >= 0.78
    expect(s1.universalAgreement).toBe(false);
    expect(summary.dimensions.clarity.screens[0].iCvi).toBe(1);
  });

  it("flags a screen just below the 0.78 threshold", () => {
    // Three of five = 0.60.
    const ratings: CviInput[] = ["E-01", "E-02", "E-03", "E-04", "E-05"].map((id, i) => ({
      evaluatorId: id,
      screenId: "S3",
      relevance: i < 3 ? 4 : 1,
      clarity: 4,
    }));
    const summary = summariseCvi(ratings);
    expect(summary.dimensions.relevance.screens[0].iCvi).toBe(0.6);
    expect(summary.flagged).toEqual([{ screenId: "S3", dimension: "relevance", iCvi: 0.6 }]);
    expect(0.6).toBeLessThan(I_CVI_THRESHOLD);
  });

  it("scores the two dimensions independently", () => {
    const summary = summariseCvi(panel(["E-01", "E-02", "E-03", "E-04", "E-05"], 4, 1));
    expect(summary.dimensions.relevance.sCviAve).toBe(1);
    expect(summary.dimensions.clarity.sCviAve).toBe(0);
  });

  it("counts only the experts who actually rated a screen", () => {
    // One expert rated S1 only; a missing rating is not a non-endorsement.
    const ratings: CviInput[] = [
      { evaluatorId: "E-01", screenId: "S1", relevance: 4, clarity: 4 },
      { evaluatorId: "E-02", screenId: "S1", relevance: 4, clarity: 4 },
      { evaluatorId: "E-03", screenId: "S2", relevance: 4, clarity: 4 },
    ];
    const summary = summariseCvi(ratings);
    const byScreen = Object.fromEntries(
      summary.dimensions.relevance.screens.map((s) => [s.screenId, s.raters]),
    );
    expect(byScreen.S1).toBe(2);
    expect(byScreen.S2).toBe(1);
    expect(summary.dimensions.relevance.screens).toHaveLength(2);
  });

  it("is not complete until every expert has rated every screen", () => {
    const full = panel(["E-01", "E-02", "E-03", "E-04", "E-05"], 4);
    expect(summariseCvi(full).complete).toBe(true);
    expect(summariseCvi(full.slice(0, -1)).complete).toBe(false);
    // Four experts is below the protocol's minimum panel of five.
    expect(summariseCvi(panel(["E-01", "E-02", "E-03", "E-04"], 4)).complete).toBe(false);
  });

  it("reports S-CVI/UA separately from S-CVI/Ave", () => {
    // Every screen endorsed by 4 of 5: Ave = 0.8 but no universal agreement.
    const ratings = ["E-01", "E-02", "E-03", "E-04", "E-05"].flatMap((id, i) =>
      REVIEW_SCREENS.map((screen) => ({
        evaluatorId: id,
        screenId: screen.id,
        relevance: i < 4 ? 4 : 1,
        clarity: 4,
      })),
    );
    const summary = summariseCvi(ratings);
    expect(summary.dimensions.relevance.sCviAve).toBe(0.8);
    expect(summary.dimensions.relevance.sCviUa).toBe(0);
  });
});

describe("modified kappa (Polit & Beck 2006)", () => {
  it("computes combinations without overflowing", () => {
    expect(combinations(5, 5)).toBe(1);
    expect(combinations(5, 4)).toBe(5);
    expect(combinations(6, 3)).toBe(20);
  });

  it("matches the published chance-agreement probabilities", () => {
    // Pc for 5 of 5 experts = 1 x 0.5^5 = 0.03125
    expect(chanceAgreement(5, 5)).toBeCloseTo(0.03125, 5);
    // Pc for 4 of 5 = 5 x 0.5^5 = 0.15625
    expect(chanceAgreement(5, 4)).toBeCloseTo(0.15625, 5);
  });

  it("corrects I-CVI downwards for chance agreement", () => {
    // I-CVI 1.00 with 5 raters -> k* = (1 - 0.03125)/(1 - 0.03125) = 1
    expect(modifiedKappa(5, 5)).toBe(1);
    // I-CVI 0.80 with 5 raters -> (0.8 - 0.15625)/(1 - 0.15625) = 0.7630
    expect(modifiedKappa(5, 4)).toBeCloseTo(0.763, 3);
  });

  it("applies the published evaluation bands", () => {
    expect(kappaVerdict(0.8)).toBe("Excellent");
    expect(kappaVerdict(0.7)).toBe("Good");
    expect(kappaVerdict(0.5)).toBe("Fair");
    expect(kappaVerdict(0.2)).toBe("Poor");
  });
});

describe("heuristic evaluation", () => {
  it("has Nielsen's ten heuristics and the 0-4 severity scale", () => {
    expect(NIELSEN_HEURISTICS).toHaveLength(10);
    expect(NIELSEN_HEURISTICS.map((h) => h.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(SEVERITY_SCALE.map((s) => s.value)).toEqual([0, 1, 2, 3, 4]);
  });

  it("counts problems by heuristic and by severity", () => {
    const summary = summariseIssues([
      { evaluatorId: "H-01", heuristic: 1, severity: 3 },
      { evaluatorId: "H-01", heuristic: 1, severity: 1 },
      { evaluatorId: "H-02", heuristic: 5, severity: 4 },
    ]);
    expect(summary.total).toBe(3);
    expect(summary.counted).toBe(3);
    expect(summary.priority).toBe(2); // severity >= 3
    expect(summary.byHeuristic.find((h) => h.heuristic === 1)?.count).toBe(2);
    expect(summary.byHeuristic.find((h) => h.heuristic === 1)?.meanSeverity).toBe(2);
    expect(summary.bySeverity.find((s) => s.severity === 4)?.count).toBe(1);
    expect(summary.evaluators).toEqual(["H-01", "H-02"]);
  });

  it("excludes duplicates, so a defect two evaluators found is counted once", () => {
    const summary = summariseIssues([
      { id: 1, evaluatorId: "H-01", heuristic: 4, severity: 3 },
      { id: 2, evaluatorId: "H-02", heuristic: 4, severity: 3, status: "duplicate" },
    ]);
    expect(summary.total).toBe(2);
    expect(summary.counted).toBe(1);
    expect(summary.byHeuristic.find((h) => h.heuristic === 4)?.count).toBe(1);
  });

  it("excludes severity 0, which means the evaluator does not consider it a problem", () => {
    const summary = summariseIssues([
      { evaluatorId: "H-01", heuristic: 2, severity: 0 },
      { evaluatorId: "H-01", heuristic: 2, severity: 2 },
    ]);
    expect(summary.counted).toBe(1);
    expect(summary.meanSeverity).toBe(2);
  });

  it("reports no mean severity when nothing has been found", () => {
    expect(summariseIssues([]).meanSeverity).toBeNull();
  });
});

describe("evaluator codes", () => {
  it("normalises loose input to the study format", () => {
    expect(normaliseCode("e-1")).toBe("E-01");
    expect(normaliseCode("H2")).toBe("H-02");
    expect(normaliseCode(" E-07 ")).toBe("E-07");
    expect(normaliseCode("P-001")).toBeNull();
    expect(normaliseCode("")).toBeNull();
  });

  it("derives the role from the prefix, so an instrument cannot be opened with the wrong code", () => {
    expect(roleForCode("E-01")).toBe("content_expert");
    expect(roleForCode("H-01")).toBe("heuristic_evaluator");
    expect(isValidCode("H-01", "content_expert")).toBe(false);
    expect(isValidCode("E-01", "content_expert")).toBe(true);
  });
});
