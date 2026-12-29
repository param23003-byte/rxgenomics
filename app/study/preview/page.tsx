"use client";

import { useState } from "react";
import Link from "next/link";
import { LikertForm } from "@/components/study/likert-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SUS_ITEMS, scoreSus, susAdjective } from "@/lib/study/sus";
import { TAM_CONSTRUCTS } from "@/lib/study/stats";
import { TAM_CONSTRUCT_LABELS, TAM_ITEMS, TAM_OPEN_QUESTIONS, scoreTam } from "@/lib/study/tam";

const susItems = SUS_ITEMS.map((text, i) => ({ id: `SUS${i + 1}`, text }));

/** Both questionnaires as participants see them. Nothing is sent or stored. */
export default function QuestionnairePreviewPage() {
  const [sus, setSus] = useState<number | null>(null);
  const [tam, setTam] = useState<ReturnType<typeof scoreTam> | null>(null);

  function next(apply: () => void) {
    apply();
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-lg border bg-muted/40 p-3 text-sm">
        <span className="font-medium">Preview only.</span> Your answers are scored on this page and are not saved or
        counted in the study.
      </p>

      {sus == null ? (
        <LikertForm
          key="sus"
          title="System Usability Scale"
          description="Say how much you agree with each statement. Answer with your first impression; there are no right answers."
          items={susItems}
          instrument="SUS"
          sessionId=""
          nextHref=""
          onPreviewSubmit={(r) => next(() => setSus(scoreSus(susItems.map((i) => r[i.id]))))}
        />
      ) : tam == null ? (
        <LikertForm
          key="tam"
          title="Acceptability questionnaire"
          description="A few questions about how useful and usable you found RxGenomics, and whether you would use it."
          items={TAM_ITEMS}
          instrument="TAM"
          sessionId=""
          nextHref=""
          openQuestions={TAM_OPEN_QUESTIONS}
          onPreviewSubmit={(r) => next(() => setTam(scoreTam(r)))}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Example scores</CardTitle>
            <CardDescription>In a real session the participant does not see these.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <dl className="divide-y text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt>SUS score</dt>
                <dd className="font-medium tabular-nums">
                  {sus} / 100 · {susAdjective(sus)}
                </dd>
              </div>
              {TAM_CONSTRUCTS.map((c) => (
                <div key={c} className="flex justify-between gap-4 py-3">
                  <dt>{TAM_CONSTRUCT_LABELS[c]}</dt>
                  <dd className="font-medium tabular-nums">{tam[c].toFixed(2)} / 5</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() =>
                  next(() => {
                    setSus(null);
                    setTam(null);
                  })
                }
              >
                Start again
              </Button>
              <Button asChild variant="ghost">
                <Link href="/study">Back to the study page</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
