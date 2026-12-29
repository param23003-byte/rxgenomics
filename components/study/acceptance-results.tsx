import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TAM_CONSTRUCTS, type AcceptanceSummary, type Descriptive } from "@/lib/study/stats";
import { TAM_CONSTRUCT_LABELS } from "@/lib/study/tam";

const GROUP_LABELS: Record<string, string> = {
  pharmd_student: "Pharm.D students",
  trainee: "Clinical pharmacy trainees",
  clinician: "Practicing clinicians",
  all: "All participants",
};

function format({ mean, sd }: Descriptive, digits: number): string {
  if (mean == null) return "—";
  return sd == null ? mean.toFixed(digits) : `${mean.toFixed(digits)} ± ${sd.toFixed(digits)}`;
}

export function AcceptanceResults({ summary }: { summary: AcceptanceSummary }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>SUS and TAM by group</CardTitle>
        <CardDescription>
          Mean ± SD, completed sessions only. SUS is out of 100; above 68 is above average, 80 or more is good, 85 or
          more is excellent. TAM constructs are out of 5. Use the CSV export for the ANOVA or Kruskal–Wallis test.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              {["Group", "n", "SUS", ...TAM_CONSTRUCTS.map((c) => TAM_CONSTRUCT_LABELS[c])].map((h) => (
                <th key={h} scope="col" className="py-2 pr-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summary.groups.map((g) => (
              <tr key={g.group} className="border-b last:font-medium">
                <th scope="row" className="py-2 pr-4 text-left font-[inherit]">
                  {GROUP_LABELS[g.group] ?? g.group}
                </th>
                <td className="py-2 pr-4 tabular-nums">{g.sus.n}</td>
                <td className="whitespace-nowrap py-2 pr-4 tabular-nums">{format(g.sus, 1)}</td>
                {TAM_CONSTRUCTS.map((c) => (
                  <td key={c} className="whitespace-nowrap py-2 pr-4 tabular-nums">
                    {format(g.tam[c], 2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="text-muted-foreground">
              <th scope="row" colSpan={3} className="py-2 pr-4 text-left font-normal">
                Cronbach&apos;s α (0.70 or more is acceptable)
              </th>
              {TAM_CONSTRUCTS.map((c) => (
                <td key={c} className="py-2 pr-4 tabular-nums">
                  {summary.alpha[c]?.toFixed(2) ?? "—"}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </CardContent>
    </Card>
  );
}
