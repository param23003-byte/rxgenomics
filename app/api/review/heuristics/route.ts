import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { evaluators, heuristicIssues } from "@/lib/db/schema";
import { isValidHeuristicId, isValidSeverity, isValidStatus } from "@/lib/study/heuristics";
import { isValidCode } from "@/lib/study/evaluator";
import { adminDenied, isAdminRequest } from "@/lib/study/admin";
import { PLATFORM_VERSION } from "@/lib/version";

/** An evaluator's own reported problems, so they can see what they have logged. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Study database is not configured." }, { status: 503 });

  const code = new URL(req.url).searchParams.get("evaluator") ?? "";
  if (!isValidCode(code, "heuristic_evaluator")) {
    return NextResponse.json({ error: "Evaluator code must look like H-01." }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(heuristicIssues)
    .where(eq(heuristicIssues.evaluatorId, code))
    .orderBy(desc(heuristicIssues.createdAt));

  return NextResponse.json({
    issues: rows.map((r) => ({
      id: r.id,
      pageUrl: r.pageUrl,
      heuristic: r.heuristic,
      severity: r.severity,
      title: r.title,
      description: r.description,
      recommendation: r.recommendation,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

/** Records one usability problem found by one evaluator. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Study database is not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const code = typeof body?.evaluatorId === "string" ? body.evaluatorId : "";
  if (!isValidCode(code, "heuristic_evaluator")) {
    return NextResponse.json({ error: "Evaluator code must look like H-01." }, { status: 400 });
  }
  if (!isValidHeuristicId(body?.heuristic)) {
    return NextResponse.json({ error: "Choose which of the 10 heuristics is violated." }, { status: 400 });
  }
  if (!isValidSeverity(body?.severity)) {
    return NextResponse.json({ error: "Severity must be a whole number from 0 to 4." }, { status: 400 });
  }
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 4000) : "";
  if (!title || !description) {
    return NextResponse.json({ error: "Give the problem a short title and a description." }, { status: 400 });
  }

  const known = await db.select().from(evaluators).where(eq(evaluators.id, code)).limit(1);
  if (known.length === 0) {
    return NextResponse.json({ error: `${code} has not been registered. Start from /review.` }, { status: 404 });
  }

  const [issue] = await db
    .insert(heuristicIssues)
    .values({
      evaluatorId: code,
      pageUrl: typeof body?.pageUrl === "string" ? body.pageUrl.slice(0, 500) : "/",
      screenId: typeof body?.screenId === "string" ? body.screenId.slice(0, 20) : null,
      heuristic: body.heuristic,
      severity: body.severity,
      title,
      description,
      recommendation:
        typeof body?.recommendation === "string" && body.recommendation.trim()
          ? body.recommendation.trim().slice(0, 4000)
          : null,
      platformVersion: PLATFORM_VERSION,
    })
    .returning();

  return NextResponse.json({ recorded: true, id: issue.id });
}

/**
 * Facilitator triage of a reported problem: status, the version that fixed it,
 * and merging duplicates. This is how Phase IV refinement is tracked, so it is
 * restricted to the facilitator token rather than the evaluators.
 */
export async function PATCH(req: Request) {
  if (!isAdminRequest(req)) return adminDenied();

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Study database is not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Which problem?" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if (body?.status !== undefined) {
    if (!isValidStatus(body.status)) return NextResponse.json({ error: "Unknown status." }, { status: 400 });
    update.status = body.status;
  }
  if (body?.resolvedInVersion !== undefined) {
    update.resolvedInVersion =
      typeof body.resolvedInVersion === "string" && body.resolvedInVersion.trim()
        ? body.resolvedInVersion.trim().slice(0, 40)
        : null;
  }
  if (body?.duplicateOf !== undefined) {
    const dup = body.duplicateOf;
    if (dup !== null && (!Number.isInteger(dup) || dup <= 0 || dup === id)) {
      return NextResponse.json({ error: "Duplicate must point at a different problem." }, { status: 400 });
    }
    update.duplicateOf = dup;
  }
  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  }

  await db.update(heuristicIssues).set(update).where(eq(heuristicIssues.id, id));
  return NextResponse.json({ updated: true, id });
}
