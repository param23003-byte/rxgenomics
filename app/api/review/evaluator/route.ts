import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { evaluators } from "@/lib/db/schema";
import { homeFor, normaliseCode, roleForCode, type EvaluatorRole } from "@/lib/study/evaluator";

/**
 * Registers a Phase II evaluator by study code, or re-opens an existing one.
 *
 * The code's prefix decides the role (E- expert panel, H- heuristic evaluator),
 * so a code cannot be used for the wrong instrument by mistake.
 */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) {
    return NextResponse.json(
      { error: "Study database is not configured. Set DATABASE_URL on the deployment." },
      { status: 503 },
    );
  }

  const body = await req.json().catch(() => null);
  const code = typeof body?.code === "string" ? normaliseCode(body.code) : null;
  if (!code) {
    return NextResponse.json({ error: "Evaluator code must look like E-01 or H-01." }, { status: 400 });
  }

  const role = roleForCode(code) as EvaluatorRole;
  const profession = typeof body?.profession === "string" ? body.profession.slice(0, 120) : null;
  const experienceYears = body?.experienceYears;
  if (
    experienceYears != null &&
    (typeof experienceYears !== "number" || experienceYears < 0 || experienceYears > 60)
  ) {
    return NextResponse.json({ error: "Years of experience must be between 0 and 60." }, { status: 400 });
  }

  const existing = await db.select().from(evaluators).where(eq(evaluators.id, code)).limit(1);
  if (existing.length === 0) {
    await db.insert(evaluators).values({
      id: code,
      role,
      profession: profession || null,
      experienceYears: experienceYears ?? null,
    });
  } else if (existing[0].role !== role) {
    return NextResponse.json(
      { error: `${code} is already registered as a different kind of evaluator.` },
      { status: 409 },
    );
  }

  return NextResponse.json({ code, role, href: homeFor(role, code), returning: existing.length > 0 });
}
