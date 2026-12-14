import Link from "next/link";
import { CviForm } from "@/components/review/cvi-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isDbConfigured } from "@/lib/db";
import { isValidCode, normaliseCode } from "@/lib/study/evaluator";
import { MAX_EXPERTS, MIN_EXPERTS, REVIEW_SCREENS } from "@/lib/study/cvi";

export default async function CviPage({
  searchParams,
}: {
  searchParams: Promise<{ evaluator?: string }>;
}) {
  const { evaluator } = await searchParams;
  const code = evaluator ? normaliseCode(evaluator) : null;

  if (!isDbConfigured() || !code || !isValidCode(code, "content_expert")) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Start from the evaluation home page</CardTitle>
          <CardDescription>
            This instrument needs a registered expert code (E-01). Open it from the entry page so your code is recorded.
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
        <h1 className="text-2xl font-bold tracking-tight">Content validity rating</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Phase II, Level 2. {REVIEW_SCREENS.length} output screens, each rated for relevance and clarity on a 4-point
          scale. The panel is {MIN_EXPERTS}–{MAX_EXPERTS} experts; your ratings are combined with theirs into the
          Content Validity Index.
        </p>
      </div>
      <CviForm evaluatorId={code} />
    </div>
  );
}
