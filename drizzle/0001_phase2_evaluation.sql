CREATE TABLE "cvi_ratings" (
	"id" serial PRIMARY KEY NOT NULL,
	"evaluator_id" text NOT NULL,
	"screen_id" text NOT NULL,
	"relevance" integer NOT NULL,
	"clarity" integer NOT NULL,
	"comment" text,
	"platform_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evaluators" (
	"id" text PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"profession" text,
	"experience_years" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "heuristic_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"evaluator_id" text NOT NULL,
	"page_url" text NOT NULL,
	"screen_id" text,
	"heuristic" integer NOT NULL,
	"severity" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"recommendation" text,
	"status" text DEFAULT 'open' NOT NULL,
	"resolved_in_version" text,
	"duplicate_of" integer,
	"platform_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cvi_ratings" ADD CONSTRAINT "cvi_ratings_evaluator_id_evaluators_id_fk" FOREIGN KEY ("evaluator_id") REFERENCES "public"."evaluators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "heuristic_issues" ADD CONSTRAINT "heuristic_issues_evaluator_id_evaluators_id_fk" FOREIGN KEY ("evaluator_id") REFERENCES "public"."evaluators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cvi_ratings_evaluator_screen_idx" ON "cvi_ratings" USING btree ("evaluator_id","screen_id");