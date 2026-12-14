"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REVIEW_SCREENS } from "@/lib/study/cvi";
import {
  NIELSEN_HEURISTICS,
  REVIEW_PAGES,
  SEVERITY_SCALE,
  findHeuristic,
  severityLabel,
} from "@/lib/study/heuristics";

type Issue = {
  id: number;
  pageUrl: string;
  heuristic: number;
  severity: number;
  title: string;
  description: string;
  recommendation: string | null;
  createdAt: string;
};

const EMPTY = { pageUrl: "/interactions", screenId: "", heuristic: "", severity: "", title: "", description: "", recommendation: "" };

/**
 * The heuristic evaluation instrument.
 *
 * Each evaluator inspects the interface alone and logs the problems they find.
 * Problems are not shown across evaluators: independence is the whole point of
 * the method, and seeing someone else's list first would bias the inspection.
 */
export function HeuristicForm({ evaluatorId }: { evaluatorId: string }) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/review/heuristics?evaluator=${encodeURIComponent(evaluatorId)}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load your reports");
        setIssues(data.issues ?? []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your reports");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [evaluatorId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setJustSaved(false);
    try {
      const res = await fetch("/api/review/heuristics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evaluatorId,
          pageUrl: form.pageUrl,
          screenId: form.screenId || null,
          heuristic: Number(form.heuristic),
          severity: Number(form.severity),
          title: form.title,
          description: form.description,
          recommendation: form.recommendation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);

      setIssues((current) => [
        {
          id: data.id,
          pageUrl: form.pageUrl,
          heuristic: Number(form.heuristic),
          severity: Number(form.severity),
          title: form.title,
          description: form.description,
          recommendation: form.recommendation || null,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
      setForm({ ...EMPTY, pageUrl: form.pageUrl });
      setJustSaved(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this problem");
    } finally {
      setSaving(false);
    }
  }

  const ready = form.heuristic && form.severity !== "" && form.title.trim() && form.description.trim();

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pages to inspect</CardTitle>
          <CardDescription>
            Open each in a new tab and work through it against the ten heuristics. Add <code className="font-mono">?expert=1</code>{" "}
            to the evaluator to reveal the screen tags (S1–S4).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {REVIEW_PAGES.map((page) => (
            <Button key={page.href} variant="outline" size="sm" asChild>
              <a href={page.href} target="_blank" rel="noreferrer">
                {page.label} <ExternalLink className="size-3.5" />
              </a>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Report a usability problem</CardTitle>
          <CardDescription>
            One problem per report. If the same defect appears on several screens, report it once and say where.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="page">Where is it?</Label>
                <Select value={form.pageUrl} onValueChange={(v) => set("pageUrl", v)}>
                  <SelectTrigger id="page">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEW_PAGES.map((p) => (
                      <SelectItem key={p.href} value={p.href}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="screen">Screen (optional)</Label>
                <Select value={form.screenId} onValueChange={(v) => set("screenId", v)}>
                  <SelectTrigger id="screen">
                    <SelectValue placeholder="Not screen-specific" />
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEW_SCREENS.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.id} · {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Short title</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. No way to go back from the result screen"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="heuristic">Heuristic violated</Label>
              <Select value={form.heuristic} onValueChange={(v) => set("heuristic", v)}>
                <SelectTrigger id="heuristic">
                  <SelectValue placeholder="Choose one of Nielsen's ten" />
                </SelectTrigger>
                <SelectContent>
                  {NIELSEN_HEURISTICS.map((h) => (
                    <SelectItem key={h.id} value={String(h.id)}>
                      {h.id}. {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.heuristic && (
                <p className="text-xs text-muted-foreground">{findHeuristic(Number(form.heuristic))?.description}</p>
              )}
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-medium">Severity</legend>
              <RadioGroup
                value={form.severity}
                onValueChange={(v) => set("severity", v)}
                className="flex flex-col gap-2"
              >
                {SEVERITY_SCALE.map((s) => (
                  <div key={s.value} className="flex items-start gap-3 rounded-lg border p-3">
                    <RadioGroupItem value={String(s.value)} id={`sev-${s.value}`} className="mt-0.5" />
                    <Label htmlFor={`sev-${s.value}`} className="cursor-pointer font-normal leading-6">
                      <span className="mr-2 font-mono text-xs text-muted-foreground">{s.value}</span>
                      <span className="font-medium">{s.label}</span>
                      <span className="block text-xs text-muted-foreground">{s.description}</span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>

            <div className="flex flex-col gap-2">
              <Label htmlFor="description">What happens, and why is it a problem?</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={4}
                placeholder="Describe what you did, what you expected, and what the system did instead."
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="fix">Suggested fix (optional)</Label>
              <Textarea id="fix" value={form.recommendation} onChange={(e) => set("recommendation", e.target.value)} rows={2} />
            </div>

            <Button type="submit" disabled={!ready || saving} size="lg">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Add this problem
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {justSaved && !error && <p className="text-sm text-emerald-600">Recorded. Add the next one when ready.</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Problems you have reported
            <Badge variant="secondary" className="ml-2">
              {issues.length}
            </Badge>
          </CardTitle>
          <CardDescription>Only your own reports. Other evaluators work independently.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading…
            </p>
          ) : issues.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing reported yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {issues.map((issue) => (
                <li key={issue.id} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">H{issue.heuristic}</Badge>
                    <Badge variant={issue.severity >= 3 ? "destructive" : "secondary"}>
                      {issue.severity} · {severityLabel(issue.severity)}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">{issue.pageUrl}</span>
                  </div>
                  <p className="mt-2 font-medium">{issue.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{issue.description}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
