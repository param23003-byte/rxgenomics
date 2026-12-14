import Link from "next/link";
import { HeuristicForm } from "@/components/review/heuristic-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isDbConfigured } from "@/lib/db";
import { isValidCode, normaliseCode } from "@/lib/study/evaluator";

export default async function HeuristicsPage({
  searchParams,
}: {
  searchParams: Promise<{ evaluator?: string }>;
}) {
  const { evaluator } = await searchParams;
  const code = evaluator ? normaliseCode(evaluator) : null;

  if (!isDbConfigured() || !code || !isValidCode(code, "heuristic_evaluator")) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Start from the evaluation home page</CardTitle>
          <CardDescription>
            This instrument needs a registered evaluator code (H-01). Open it from the entry page so your code is
            recorded.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/review">Go to the entry page</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Heuristic evaluation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Phase II, Level 3. Inspect the interface against Nielsen&apos;s 10 usability heuristics and rate each problem
          you find for severity (0–4). Work alone: independent inspection is what makes the method work.
        </p>
      </div>
      <HeuristicForm evaluatorId={code} />
    </div>
  );
}
