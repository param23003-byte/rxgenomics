import { describe, expect, it } from "vitest";
import { cronbachAlpha, describeValues, summariseAcceptance } from "@/lib/study/stats";
import { TAM_ITEMS } from "@/lib/study/tam";

const tam = (value: number) => Object.fromEntries(TAM_ITEMS.map((i) => [i.id, value]));

describe("descriptive statistics", () => {
  it("uses the sample SD (n - 1)", () => {
    expect(describeValues([70, 80, 90])).toEqual({ n: 3, mean: 80, sd: 10 });
  });

  it("gives no SD for one value and no mean for none", () => {
    expect(describeValues([75])).toEqual({ n: 1, mean: 75, sd: null });
    expect(describeValues([])).toEqual({ n: 0, mean: null, sd: null });
  });
});

describe("Cronbach's alpha", () => {
  it("is 1 when every item agrees perfectly", () => {
    expect(cronbachAlpha([[1, 1, 1], [3, 3, 3], [5, 5, 5]])).toBeCloseTo(1);
  });

  it("matches a hand-worked example", () => {
    // Item variances 1 and 1; totals 3, 3, 6 have variance 3; 2 * (1 - 2/3).
    expect(cronbachAlpha([[1, 2], [2, 1], [3, 3]])).toBeCloseTo(2 / 3);
  });

  it("is undefined with one respondent or no variation", () => {
    expect(cronbachAlpha([[4, 4]])).toBeNull();
    expect(cronbachAlpha([[4, 4], [4, 4]])).toBeNull();
  });
});

describe("acceptance summary", () => {
  const summary = summariseAcceptance([
    { group: "pharmd_student", sus: 70, tam: tam(3) },
    { group: "pharmd_student", sus: 80, tam: tam(5) },
    { group: "clinician", sus: 90, tam: null },
  ]);
  const group = (name: string) => summary.groups.find((g) => g.group === name)!;

  it("keeps groups separate and reports all participants together", () => {
    expect(group("pharmd_student").sus.mean).toBe(75);
    expect(group("trainee").sus.n).toBe(0);
    expect(group("all").sus).toEqual({ n: 3, mean: 80, sd: 10 });
  });

  it("leaves a missing TAM out of the mean instead of counting it as zero", () => {
    expect(group("all").tam.perceived_usefulness).toMatchObject({ n: 2, mean: 4 });
    expect(group("clinician").tam.intention_to_use.mean).toBeNull();
  });
});
