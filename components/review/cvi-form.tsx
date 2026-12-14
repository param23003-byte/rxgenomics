"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CVI_DIMENSIONS, CVI_DIMENSION_LABELS, CVI_SCALE, REVIEW_SCREENS, type CviDimension } from "@/lib/study/cvi";

type Saved = Record<string, { relevance: number; clarity: number; comment: string }>;

/**
 * The expert content validity instrument.
 *
 * One screen at a time, each rated 1-4 for relevance and clarity. Ratings are
 * saved per screen, so a panel member can stop and come back: re-entering the
 * same code reloads what they have already rated.
 */
export function CviForm({ evaluatorId }: { evaluatorId: string }) {
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState<Saved>({});
  const [relevance, setRelevance] = useState<number | null>(null);
  const [clarity, setClarity] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const screen = REVIEW_SCREENS[index];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/review/cvi?evaluator=${encodeURIComponent(evaluatorId)}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error ?? "Could not load your ratings");
        const map: Saved = {};
        for (const r of data.ratings ?? []) {
          map[r.screenId] = { relevance: r.relevance, clarity: r.clarity, comment: r.comment ?? "" };
        }
        setSaved(map);
        // Resume at the first screen this expert has not yet rated.
        const next = REVIEW_SCREENS.findIndex((s) => !map[s.id]);
        setIndex(next === -1 ? 0 : next);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your ratings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [evaluatorId]);

  // Show whatever was previously recorded for the screen now in view.
  useEffect(() => {
    const existing = saved[screen?.id ?? ""];
    setRelevance(existing?.relevance ?? null);
    setClarity(existing?.clarity ?? null);
    setComment(existing?.comment ?? "");
    setError(null);
    window.scrollTo({ top: 0 });
  }, [index, saved, screen?.id]);

  async function save() {
    if (relevance == null || clarity == null) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/review/cvi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evaluatorId, screenId: screen.id, relevance, clarity, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);

      setSaved((current) => ({ ...current, [screen.id]: { relevance, clarity, comment } }));
      if (index + 1 < REVIEW_SCREENS.length) setIndex(index + 1);
      else setFinished(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this rating");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading your ratings…
      </div>
    );
  }

  const completed = REVIEW_SCREENS.filter((s) => saved[s.id]).length;

  if (finished || completed === REVIEW_SCREENS.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-emerald-600" />
            All {REVIEW_SCREENS.length} screens rated
          </CardTitle>
          <CardDescription>
            Thank you. Your ratings are recorded against {evaluatorId}. You may close this page, or revisit any screen
            below to change a rating.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {REVIEW_SCREENS.map((s, i) => (
            <Button
              key={s.id}
              variant="outline"
              size="sm"
              onClick={() => {
                setFinished(false);
                setIndex(i);
              }}
            >
              {s.id} · {s.name}
            </Button>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Screen {index + 1} of {REVIEW_SCREENS.length}
          </span>
          <span className="font-mono text-xs">{evaluatorId}</span>
        </div>
        <Progress value={((index + 1) / REVIEW_SCREENS.length) * 100} />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {screen.id}
            </Badge>
            {saved[screen.id] && <Badge variant="secondary">Already rated</Badge>}
          </div>
          <CardTitle className="mt-2">{screen.name}</CardTitle>
          <CardDescription>{screen.purpose}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            <p className="font-medium">To see this screen</p>
            <p className="mt-1 text-muted-foreground">{screen.how}</p>
            <Button variant="outline" size="sm" className="mt-3" asChild>
              <a href={screen.href} target="_blank" rel="noreferrer">
                Open in a new tab <ExternalLink className="size-3.5" />
              </a>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Please rate this screen as an output for its intended users. You are not being asked whether the
            recommendation matches CPIC — the knowledge base is built from CPIC, so that is not what this panel
            establishes.
          </p>
        </CardContent>
      </Card>

      {CVI_DIMENSIONS.map((dimension) => {
        const value = dimension === "relevance" ? relevance : clarity;
        const setValue = dimension === "relevance" ? setRelevance : setClarity;
        return (
          <DimensionCard
            key={dimension}
            dimension={dimension}
            screenId={screen.id}
            value={value}
            onChange={setValue}
          />
        );
      })}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comments on this screen (optional)</CardTitle>
          <CardDescription>
            Anything that would make it clearer or more useful. Free-text comments are analysed thematically and inform
            the Phase IV revision.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0 || saving}>
          Back
        </Button>
        <Button onClick={save} disabled={relevance == null || clarity == null || saving} size="lg">
          {saving && <Loader2 className="size-4 animate-spin" />}
          {index + 1 < REVIEW_SCREENS.length ? "Save and next screen" : "Save and finish"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function DimensionCard({
  dimension,
  screenId,
  value,
  onChange,
}: {
  dimension: CviDimension;
  screenId: string;
  value: number | null;
  onChange: (value: number) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{CVI_DIMENSION_LABELS[dimension]}</CardTitle>
        <CardDescription>
          {dimension === "relevance"
            ? "How relevant is the content of this screen to genotype-guided prescribing?"
            : "How clearly is the content of this screen expressed?"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={value == null ? "" : String(value)}
          onValueChange={(v) => onChange(Number(v))}
          className="flex flex-col gap-3"
        >
          {CVI_SCALE[dimension].map((option) => {
            const id = `${screenId}-${dimension}-${option.value}`;
            return (
              <div key={option.value} className="flex items-center gap-3 rounded-lg border p-3">
                <RadioGroupItem value={String(option.value)} id={id} />
                <Label htmlFor={id} className="cursor-pointer font-normal">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">{option.value}</span>
                  {option.label}
                </Label>
              </div>
            );
          })}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}
