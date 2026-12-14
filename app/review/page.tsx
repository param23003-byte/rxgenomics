import { EvaluatorEntry } from "@/components/review/evaluator-entry";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isDbConfigured } from "@/lib/db";

export default function ReviewStartPage() {
  if (!isDbConfigured()) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Expert evaluation is not set up on this deployment</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            Ratings cannot be recorded until a database is connected. Add a Postgres database to the project (Vercel
            Marketplace → Neon), which sets <code className="font-mono">DATABASE_URL</code>, then run the migrations in{" "}
            <code className="font-mono">drizzle/</code> and redeploy.
          </p>
          <p>The drug checker works without a database and is unaffected.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Expert evaluation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Phase II — content validity and heuristic evaluation.
        </p>
      </div>
      <EvaluatorEntry />
    </div>
  );
}
