import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { cviRatings, evaluators, heuristicIssues } from "@/lib/db/schema";
import { adminDenied, isAdminRequest } from "@/lib/study/admin";
import { CVI_DIMENSIONS, REVIEW_SCREENS, findScreen, summariseCvi } from "@/lib/study/cvi";
import { findHeuristic, severityLabel } from "@/lib/study/heuristics";

/**
 * Phase II data as CSV.
 *
 * ?dataset=ratings  one row per expert per screen (the raw CVI ratings)
 * ?dataset=cvi      one row per screen per dimension (I-CVI, kappa, verdict)
 * ?dataset=issues   one row per usability problem reported
 *
 * The summary file is derived, not stored: it is recomputed from the ratings on
 * every download, so it can never drift from the raw data it came from.
 */
const csvCell = (value: unknown): string => {
  if (value == null) return "";
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = (headers: string[], rows: unknown[][]): string =>
  [headers.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n") + "\r\n";

export async function GET(req: Request) {
  if (!isAdminRequest(req)) return adminDenied();

  const db = getDb();
  if (!db) return Response.json({ error: "Study database is not configured." }, { status: 503 });

  const dataset = new URL(req.url).searchParams.get("dataset") ?? "cvi";

  if (dataset === "issues") {
    const rows = await db.select().from(heuristicIssues);
    const panel = await db.select().from(evaluators);
    const byId = new Map(panel.map((e) => [e.id, e]));

    const headers = [
      "issue_id", "evaluator_id", "evaluator_profession", "page_url", "screen_id",
      "heuristic_id", "heuristic_name", "severity", "severity_label",
      "title", "description", "recommendation",
      "status", "resolved_in_version", "duplicate_of", "platform_version", "created_at",
    ];
    return csvResponse(
      "rxgenomics_heuristic_issues",
      toCsv(
        headers,
        rows.map((i) => [
          i.id, i.evaluatorId, byId.get(i.evaluatorId)?.profession, i.pageUrl, i.screenId,
          i.heuristic, findHeuristic(i.heuristic)?.name, i.severity, severityLabel(i.severity),
          i.title, i.description, i.recommendation,
          i.status, i.resolvedInVersion, i.duplicateOf, i.platformVersion, i.createdAt.toISOString(),
        ]),
      ),
    );
  }

  const ratings = await db
    .select()
    .from(cviRatings)
    .leftJoin(evaluators, eq(cviRatings.evaluatorId, evaluators.id));

  if (dataset === "ratings") {
    const headers = [
      "evaluator_id", "profession", "experience_years",
      "screen_id", "screen_name", "relevance", "clarity", "comment",
      "platform_version", "rated_at",
    ];
    return csvResponse(
      "rxgenomics_cvi_ratings",
      toCsv(
        headers,
        ratings.map(({ cvi_ratings: r, evaluators: e }) => [
          r.evaluatorId, e?.profession, e?.experienceYears,
          r.screenId, findScreen(r.screenId)?.name, r.relevance, r.clarity, r.comment,
          r.platformVersion, r.updatedAt.toISOString(),
        ]),
      ),
    );
  }

  const summary = summariseCvi(
    ratings.map(({ cvi_ratings: r }) => ({
      evaluatorId: r.evaluatorId,
      screenId: r.screenId,
      relevance: r.relevance,
      clarity: r.clarity,
    })),
  );

  const headers = [
    "screen_id", "screen_name", "dimension", "experts_rating", "endorsements",
    "i_cvi", "modified_kappa", "meets_threshold_0_78", "universal_agreement",
    "s_cvi_ave", "s_cvi_ua", "scale_meets_threshold_0_90",
  ];
  const rows: unknown[][] = [];
  for (const dimension of CVI_DIMENSIONS) {
    const d = summary.dimensions[dimension];
    for (const screen of REVIEW_SCREENS) {
      const s = d.screens.find((x) => x.screenId === screen.id);
      if (!s) continue;
      rows.push([
        screen.id, screen.name, dimension, s.raters, s.agreements,
        s.iCvi, s.kappa, s.meetsThreshold ? 1 : 0, s.universalAgreement ? 1 : 0,
        d.sCviAve, d.sCviUa, d.meetsThreshold ? 1 : 0,
      ]);
    }
  }

  return csvResponse("rxgenomics_cvi_summary", toCsv(headers, rows));
}

function csvResponse(name: string, body: string): Response {
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}_${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
