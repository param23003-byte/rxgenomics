"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CVI_DIMENSIONS,
  CVI_DIMENSION_LABELS,
  I_CVI_THRESHOLD,
  MIN_EXPERTS,
  REVIEW_SCREENS,
  S_CVI_AVE_THRESHOLD,
  kappaVerdict,
  type CviDimension,
} from "@/lib/study/cvi";
import { ISSUE_STATUSES, findHeuristic, severityLabel } from "@/lib/study/heuristics";

type ScreenCvi = {
  screenId: string;
  raters: number;
  agreements: number;
  iCvi: number;
  kappa: number | null;
  meetsThreshold: boolean;
  universalAgreement: boolean;
};

type Summary = {
  evaluators: { id: string; role: string; profession: string | null; experienceYears: number | null }[];
  cvi: {
    evaluators: string[];
    screensRated: number;
    screensExpected: number;
    complete: boolean;
    flagged: { screenId: string; dimension: CviDimension; iCvi: number }[];
    dimensions: Record<
      CviDimension,
      { screens: ScreenCvi[]; sCviAve: number | null; sCviUa: number | null; meetsThreshold: boolean }
    >;
  };
  cviComments: { evaluatorId: string; screenId: string; comment: string }[];
  heuristics: {
    evaluators: string[];
    total: number;
    counted: number;
    meanSeverity: number | null;
    priority: number;
    bySeverity: { severity: number; label: string; count: number }[];
    byHeuristic: { heuristic: number; name: string; count: number; meanSeverity: number | null }[];
  };
  issues: {
    id: number;
    evaluatorId: string;
    pageUrl: string;
    heuristic: number;
    severity: number;
    title: string;
    description: string;
    recommendation: string | null;
    status: string;
    resolvedInVersion: string | null;
    platformVersion: string;
    createdAt: string;
  }[];
};

export default function ReviewAdminPage() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/review/summary", { headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
      setData(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the evaluation data");
    } finally {
      setLoading(false);
    }
  }

  async function updateIssue(id: number, patch: Record<string, unknown>) {
    setBusyId(id);
    try {
      const res = await fetch("/api/review/heuristics", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, ...patch }),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Could not update");
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that problem");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Phase II results</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Content validity and heuristic evaluation, for the facilitator.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Facilitator token</CardTitle>
          <CardDescription>The value of STUDY_ADMIN_TOKEN on this deployment. It is not stored by the browser.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={load} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="token">Token</Label>
              <Input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} required />
            </div>
            <Button type="submit" disabled={loading || !token}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Load results
            </Button>
          </form>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {data && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Panel</CardTitle>
              <CardDescription>
                {data.cvi.evaluators.length} expert{data.cvi.evaluators.length === 1 ? "" : "s"} have rated,{" "}
                {data.heuristics.evaluators.length} usability evaluator
                {data.heuristics.evaluators.length === 1 ? " has" : "s have"} reported.
                {data.cvi.evaluators.length < MIN_EXPERTS &&
                  ` The protocol asks for at least ${MIN_EXPERTS} experts, so treat the CVI below as provisional.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {data.evaluators.map((e) => (
                <Badge key={e.id} variant="outline" className="gap-1">
                  <span className="font-mono">{e.id}</span>
                  {e.profession ? ` · ${e.profession}` : ""}
                </Badge>
              ))}
              {data.evaluators.length === 0 && <p className="text-sm text-muted-foreground">No evaluators yet.</p>}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            {CVI_DIMENSIONS.map((dimension) => {
              const d = data.cvi.dimensions[dimension];
              return (
                <Card key={dimension}>
                  <CardHeader>
                    <CardDescription>S-CVI/Ave — {CVI_DIMENSION_LABELS[dimension]}</CardDescription>
                    <CardTitle className="text-3xl">
                      {d.sCviAve ?? "—"}
                      {d.sCviAve != null && (
                        <Badge variant={d.meetsThreshold ? "secondary" : "destructive"} className="ml-3 align-middle">
                          {d.meetsThreshold ? "Meets ≥ 0.90" : `Below ${S_CVI_AVE_THRESHOLD}`}
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription>S-CVI/UA {d.sCviUa ?? "—"}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Item-level CVI by screen</CardTitle>
              <CardDescription>
                I-CVI is the proportion of experts rating 3 or 4. Values below {I_CVI_THRESHOLD} are flagged for
                revision in Phase IV. κ* is the I-CVI corrected for chance agreement (Polit &amp; Beck 2006).
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Screen</th>
                    <th className="py-2 pr-4 font-medium">Raters</th>
                    <th className="py-2 pr-4 font-medium">I-CVI relevance</th>
                    <th className="py-2 pr-4 font-medium">κ*</th>
                    <th className="py-2 pr-4 font-medium">I-CVI clarity</th>
                    <th className="py-2 pr-4 font-medium">κ*</th>
                  </tr>
                </thead>
                <tbody>
                  {REVIEW_SCREENS.map((screen) => {
                    const rel = data.cvi.dimensions.relevance.screens.find((s) => s.screenId === screen.id);
                    const cla = data.cvi.dimensions.clarity.screens.find((s) => s.screenId === screen.id);
                    if (!rel && !cla) return null;
                    return (
                      <tr key={screen.id} className="border-b last:border-b-0">
                        <td className="py-2 pr-4">
                          <span className="font-mono text-xs text-muted-foreground">{screen.id}</span> {screen.name}
                        </td>
                        <td className="py-2 pr-4">{rel?.raters ?? cla?.raters ?? "—"}</td>
                        <Cvi cell={rel} />
                        <Cvi cell={cla} />
                      </tr>
                    );
                  })}
                  {data.cvi.screensRated === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-muted-foreground">
                        No ratings recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {data.cvi.flagged.length > 0 && (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardHeader>
                <CardTitle className="text-base">Screens below the I-CVI threshold</CardTitle>
                <CardDescription>These are the outputs to revise before Phase III.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {data.cvi.flagged.map((f) => (
                  <Badge key={`${f.screenId}-${f.dimension}`} variant="destructive">
                    {f.screenId} · {f.dimension} · {f.iCvi}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}

          {data.cviComments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Expert comments</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {data.cviComments.map((c, i) => (
                  <div key={i} className="rounded-lg border p-3 text-sm">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{c.evaluatorId}</span> on {c.screenId}
                    </p>
                    <p className="mt-1">{c.comment}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Problems reported", value: data.heuristics.total },
              { label: "Counted (not duplicate, severity > 0)", value: data.heuristics.counted },
              { label: "Mean severity", value: data.heuristics.meanSeverity ?? "—" },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardHeader>
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-3xl">{stat.value}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Problems by heuristic</CardTitle>
              <CardDescription>
                {data.heuristics.priority} problem{data.heuristics.priority === 1 ? "" : "s"} rated major or
                catastrophic (severity ≥ 3).
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Heuristic</th>
                    <th className="py-2 pr-4 font-medium">Problems</th>
                    <th className="py-2 pr-4 font-medium">Mean severity</th>
                  </tr>
                </thead>
                <tbody>
                  {data.heuristics.byHeuristic.map((h) => (
                    <tr key={h.heuristic} className="border-b last:border-b-0">
                      <td className="py-2 pr-4">
                        {h.heuristic}. {h.name}
                      </td>
                      <td className="py-2 pr-4">{h.count}</td>
                      <td className="py-2 pr-4">{h.meanSeverity ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Problem log</CardTitle>
              <CardDescription>
                Mark a problem fixed and record the version that fixed it, or mark it a duplicate so it is counted once.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {data.issues.length === 0 && <p className="text-sm text-muted-foreground">Nothing reported yet.</p>}
              {data.issues.map((issue) => (
                <div key={issue.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">#{issue.id}</span>
                    <Badge variant="outline" className="font-mono">
                      {issue.evaluatorId}
                    </Badge>
                    <Badge variant={issue.severity >= 3 ? "destructive" : "secondary"}>
                      {issue.severity} · {severityLabel(issue.severity)}
                    </Badge>
                    <Badge variant="outline">
                      H{issue.heuristic} · {findHeuristic(issue.heuristic)?.name}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">{issue.pageUrl}</span>
                    <span className="font-mono text-xs text-muted-foreground">v{issue.platformVersion}</span>
                  </div>
                  <p className="mt-2 font-medium">{issue.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{issue.description}</p>
                  {issue.recommendation && (
                    <p className="mt-2 border-l-2 border-primary pl-3 text-sm">Suggested: {issue.recommendation}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-end gap-3">
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Status</Label>
                      <Select
                        value={issue.status}
                        onValueChange={(value) => updateIssue(issue.id, { status: value })}
                      >
                        <SelectTrigger className="h-9 w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ISSUE_STATUSES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs" htmlFor={`ver-${issue.id}`}>
                        Fixed in version
                      </Label>
                      <Input
                        id={`ver-${issue.id}`}
                        className="h-9 w-32"
                        defaultValue={issue.resolvedInVersion ?? ""}
                        placeholder="1.1.0"
                        onBlur={(e) => {
                          const next = e.target.value.trim();
                          if (next !== (issue.resolvedInVersion ?? "")) {
                            updateIssue(issue.id, { resolvedInVersion: next });
                          }
                        }}
                      />
                    </div>
                    {busyId === issue.id && <Loader2 className="mb-2 size-4 animate-spin" />}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Export</CardTitle>
              <CardDescription>
                The summary file is recomputed from the raw ratings each time, so it cannot drift from them.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {[
                { dataset: "cvi", label: "CVI summary CSV" },
                { dataset: "ratings", label: "Raw expert ratings CSV" },
                { dataset: "issues", label: "Heuristic problems CSV" },
              ].map((d) => (
                <a
                  key={d.dataset}
                  href={`/api/review/export?dataset=${d.dataset}&token=${encodeURIComponent(token)}`}
                  className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-accent"
                >
                  <Download className="size-4" />
                  {d.label}
                </a>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Cvi({ cell }: { cell: ScreenCvi | undefined }) {
  if (!cell) {
    return (
      <>
        <td className="py-2 pr-4 text-muted-foreground">—</td>
        <td className="py-2 pr-4 text-muted-foreground">—</td>
      </>
    );
  }
  return (
    <>
      <td className={`py-2 pr-4 font-medium ${cell.meetsThreshold ? "" : "text-destructive"}`}>
        {cell.iCvi}
        <span className="ml-1 text-xs font-normal text-muted-foreground">
          ({cell.agreements}/{cell.raters})
        </span>
      </td>
      <td className="py-2 pr-4">
        {cell.kappa ?? "—"}
        {cell.kappa != null && (
          <span className="ml-1 text-xs text-muted-foreground">{kappaVerdict(cell.kappa)}</span>
        )}
      </td>
    </>
  );
}
