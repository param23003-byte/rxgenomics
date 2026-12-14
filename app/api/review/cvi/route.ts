import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cviRatings, evaluators } from "@/lib/db/schema";
import { findScreen, isValidRating } from "@/lib/study/cvi";
import { isValidCode } from "@/lib/study/evaluator";
import { PLATFORM_VERSION } from "@/lib/version";

/** An expert's own ratings so far, so a review can be completed over several sittings. */
export async function GET(req: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Study database is not configured." }, { status: 503 });

  const code = new URL(req.url).searchParams.get("evaluator") ?? "";
  if (!isValidCode(code, "content_expert")) {
    return NextResponse.json({ error: "Expert code must look like E-01." }, { status: 400 });
  }

  const rows = await db.select().from(cviRatings).where(eq(cviRatings.evaluatorId, code));
  return NextResponse.json({
    ratings: rows.map((r) => ({
      screenId: r.screenId,
      relevance: r.relevance,
      clarity: r.clarity,
      comment: r.comment,
    })),
  });
}

/**
 * Records one expert's rating of one output screen.
 *
 * Upserts on (evaluator, screen): revising a rating replaces the earlier one, so
 * an expert can never be counted twice in the same I-CVI denominator.
 */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Study database is not configured." }, { status: 503 });

  const body = await req.json().catch(() => null);
  const code = typeof body?.evaluatorId === "string" ? body.evaluatorId : "";
  if (!isValidCode(code, "content_expert")) {
    return NextResponse.json({ error: "Expert code must look like E-01." }, { status: 400 });
  }
  if (typeof body?.screenId !== "string" || !findScreen(body.screenId)) {
    return NextResponse.json({ error: "Unknown screen." }, { status: 400 });
  }
  if (!isValidRating(body?.relevance) || !isValidRating(body?.clarity)) {
    return NextResponse.json({ error: "Relevance and clarity must each be a whole number from 1 to 4." }, { status: 400 });
  }

  const known = await db.select().from(evaluators).where(eq(evaluators.id, code)).limit(1);
  if (known.length === 0) {
    return NextResponse.json({ error: `${code} has not been registered. Start from /review.` }, { status: 404 });
  }

  const comment = typeof body?.comment === "string" ? body.comment.slice(0, 4000) : null;

  await db
    .insert(cviRatings)
    .values({
      evaluatorId: code,
      screenId: body.screenId,
      relevance: body.relevance,
      clarity: body.clarity,
      comment: comment || null,
      platformVersion: PLATFORM_VERSION,
    })
    .onConflictDoUpdate({
      target: [cviRatings.evaluatorId, cviRatings.screenId],
      set: {
        relevance: body.relevance,
        clarity: body.clarity,
        comment: comment || null,
        platformVersion: PLATFORM_VERSION,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ recorded: true, screenId: body.screenId });
}
