import { desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cviRatings, evaluators, heuristicIssues } from "@/lib/db/schema";
import { adminDenied, isAdminRequest } from "@/lib/study/admin";
import { summariseCvi } from "@/lib/study/cvi";
import { summariseIssues } from "@/lib/study/heuristics";

/** Facilitator view of Phase II: CVI results and the heuristic problem log. */
export async function GET(req: Request) {
  if (!isAdminRequest(req)) return adminDenied();

  const db = getDb();
  if (!db) return Response.json({ error: "Study database is not configured." }, { status: 503 });

  const panel = await db.select().from(evaluators);
  const ratings = await db.select().from(cviRatings);
  const issues = await db.select().from(heuristicIssues).orderBy(desc(heuristicIssues.createdAt));

  return Response.json({
    evaluators: panel.map((e) => ({
      id: e.id,
      role: e.role,
      profession: e.profession,
      experienceYears: e.experienceYears,
    })),
    cvi: summariseCvi(
      ratings.map((r) => ({
        evaluatorId: r.evaluatorId,
        screenId: r.screenId,
        relevance: r.relevance,
        clarity: r.clarity,
      })),
    ),
    cviComments: ratings
      .filter((r) => r.comment)
      .map((r) => ({ evaluatorId: r.evaluatorId, screenId: r.screenId, comment: r.comment })),
    heuristics: summariseIssues(
      issues.map((i) => ({
        id: i.id,
        evaluatorId: i.evaluatorId,
        heuristic: i.heuristic,
        severity: i.severity,
        status: i.status as "open" | "fixed" | "wont_fix" | "duplicate",
      })),
    ),
    issues: issues.map((i) => ({
      id: i.id,
      evaluatorId: i.evaluatorId,
      pageUrl: i.pageUrl,
      heuristic: i.heuristic,
      severity: i.severity,
      title: i.title,
      description: i.description,
      recommendation: i.recommendation,
      status: i.status,
      resolvedInVersion: i.resolvedInVersion,
      duplicateOf: i.duplicateOf,
      platformVersion: i.platformVersion,
      createdAt: i.createdAt.toISOString(),
    })),
  });
}
