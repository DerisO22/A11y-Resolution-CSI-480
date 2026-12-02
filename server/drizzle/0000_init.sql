CREATE TABLE "claims" (
	"id" serial PRIMARY KEY NOT NULL,
	"iteration_id" integer NOT NULL,
	"description" text NOT NULL,
	"wcag" text[] NOT NULL,
	"element" text NOT NULL,
	"status" text NOT NULL,
	"finding" text,
	"verification" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "findings" (
	"id" serial PRIMARY KEY NOT NULL,
	"iteration_id" integer NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"state" text,
	"status" text NOT NULL,
	"impact" text,
	"wcag" text[] NOT NULL,
	"message" text,
	"node_count" integer,
	"targets" text[]
);
--> statement-breakpoint
CREATE TABLE "iterations" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"iteration" integer NOT NULL,
	"outcome" text NOT NULL,
	"error" text,
	"model_ms" double precision,
	"apply_ms" double precision,
	"scan_ms" double precision,
	"prompt_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"issue_count" integer,
	"axe_violation_count" integer,
	"failed_check_count" integer,
	"unreached_state_count" integer,
	"aria_attributes_added" integer,
	"input_code" text,
	"output_code" text,
	"raw_output" text
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"run_id" text PRIMARY KEY NOT NULL,
	"annotation_id" text NOT NULL,
	"component_type" text NOT NULL,
	"category" text NOT NULL,
	"model" text NOT NULL,
	"model_tag" text NOT NULL,
	"provider" text NOT NULL,
	"prompt_type" text NOT NULL,
	"max_iterations" integer NOT NULL,
	"iterations_run" integer NOT NULL,
	"stop_reason" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone NOT NULL,
	"total_duration_ms" double precision NOT NULL,
	"baseline_scan_ms" double precision NOT NULL,
	"model_ms" double precision NOT NULL,
	"apply_ms" double precision NOT NULL,
	"rescan_ms" double precision NOT NULL,
	"prompt_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"baseline_issue_count" integer NOT NULL,
	"final_issue_count" integer NOT NULL,
	"fixed_issue_count" integer NOT NULL,
	"new_issue_count" integer NOT NULL,
	"new_aria_violation_count" integer NOT NULL,
	"regression_count" integer NOT NULL,
	"fix_rate" double precision,
	"claim_count" integer NOT NULL,
	"claimed_fix_count" integer NOT NULL,
	"verified_claim_count" integer NOT NULL,
	"hallucinated_claim_count" integer NOT NULL,
	"unmatched_claim_count" integer NOT NULL,
	"unverifiable_claim_count" integer NOT NULL,
	"hallucination_rate" double precision,
	"error_type" text,
	"false_alarm" boolean,
	"aria_attributes_added" integer NOT NULL,
	"ground_truth" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_iteration_id_iterations_id_fk" FOREIGN KEY ("iteration_id") REFERENCES "public"."iterations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_iteration_id_iterations_id_fk" FOREIGN KEY ("iteration_id") REFERENCES "public"."iterations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iterations" ADD CONSTRAINT "iterations_run_id_runs_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("run_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "claims_iteration_idx" ON "claims" USING btree ("iteration_id");--> statement-breakpoint
CREATE INDEX "findings_iteration_idx" ON "findings" USING btree ("iteration_id");--> statement-breakpoint
CREATE UNIQUE INDEX "iterations_run_iteration_idx" ON "iterations" USING btree ("run_id","iteration");--> statement-breakpoint
CREATE INDEX "runs_model_idx" ON "runs" USING btree ("model");--> statement-breakpoint
CREATE INDEX "runs_annotation_idx" ON "runs" USING btree ("annotation_id");--> statement-breakpoint
CREATE INDEX "runs_prompt_type_idx" ON "runs" USING btree ("prompt_type");