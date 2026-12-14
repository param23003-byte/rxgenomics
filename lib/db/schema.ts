import { boolean, integer, jsonb, pgTable, real, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/**
 * Study data (Phase III). Participants are identified by study ID only (P-001);
 * no names or contact details are stored. Written consent stays on paper.
 */

export const participants = pgTable("participants", {
  id: text("id").primaryKey(), // P-001
  group: text("group").notNull(), // pharmd_student | trainee | clinician
  experienceYears: real("experience_years"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  participantId: text("participant_id")
    .notNull()
    .references(() => participants.id),
  facilitator: text("facilitator"),
  platformVersion: text("platform_version").notNull(),
  scenarioIds: jsonb("scenario_ids").$type<string[]>().notNull(),
  feedback: text("feedback"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

/** One row per case scenario attempted: task success, time per task and errors. */
export const taskResults = pgTable("task_results", {
  id: serial("id").primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id),
  scenarioId: text("scenario_id").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull(),
  durationMs: integer("duration_ms").notNull(),
  answer: text("answer").notNull(),
  correct: boolean("correct").notNull(),
  /** Checks that returned an input error (unknown allele, invalid format, no genotype). */
  inputErrors: integer("input_errors").notNull(),
  checksRun: integer("checks_run").notNull(),
});

/**
 * Phase II evaluators: the expert content panel (E-01...) and the heuristic
 * evaluators (H-01...). As with participants, only a study code is stored.
 */
export const evaluators = pgTable("evaluators", {
  id: text("id").primaryKey(), // E-01 | H-01
  role: text("role").notNull(), // content_expert | heuristic_evaluator
  profession: text("profession"),
  experienceYears: real("experience_years"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * One row per expert per output screen (Level 2, Content Validity Index).
 * Unique on (evaluator, screen) so that an expert revising a rating replaces it
 * rather than being counted twice in the I-CVI denominator.
 */
export const cviRatings = pgTable(
  "cvi_ratings",
  {
    id: serial("id").primaryKey(),
    evaluatorId: text("evaluator_id")
      .notNull()
      .references(() => evaluators.id),
    screenId: text("screen_id").notNull(),
    relevance: integer("relevance").notNull(), // 1-4
    clarity: integer("clarity").notNull(), // 1-4
    comment: text("comment"),
    platformVersion: text("platform_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("cvi_ratings_evaluator_screen_idx").on(table.evaluatorId, table.screenId)],
);

/** One row per usability problem reported (Level 3, heuristic evaluation). */
export const heuristicIssues = pgTable("heuristic_issues", {
  id: serial("id").primaryKey(),
  evaluatorId: text("evaluator_id")
    .notNull()
    .references(() => evaluators.id),
  pageUrl: text("page_url").notNull(),
  screenId: text("screen_id"),
  heuristic: integer("heuristic").notNull(), // 1-10, Nielsen
  severity: integer("severity").notNull(), // 0-4
  title: text("title").notNull(),
  description: text("description").notNull(),
  recommendation: text("recommendation"),
  /** Facilitator triage, for tracking Phase IV refinement. */
  status: text("status").default("open").notNull(),
  resolvedInVersion: text("resolved_in_version"),
  duplicateOf: integer("duplicate_of"),
  platformVersion: text("platform_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const questionnaireResponses = pgTable("questionnaire_responses", {
  id: serial("id").primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id),
  instrument: text("instrument").notNull(), // SUS | TAM
  responses: jsonb("responses").$type<Record<string, number>>().notNull(),
  /** SUS: 0-100. TAM: per-construct means in `subscales`. */
  score: real("score"),
  subscales: jsonb("subscales").$type<Record<string, number>>(),
  /** Free-text answers to the open-ended questions, for thematic analysis. */
  openResponses: jsonb("open_responses").$type<Record<string, string>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
