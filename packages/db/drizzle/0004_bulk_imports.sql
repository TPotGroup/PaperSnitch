CREATE TABLE "csv_rows" (
	"batch_id" uuid NOT NULL,
	"row_number" integer NOT NULL,
	"job_id" uuid,
	CONSTRAINT "csv_rows_batch_id_row_number_pk" PRIMARY KEY("batch_id","row_number"),
	CONSTRAINT "csv_rows_job_id_unique" UNIQUE("job_id"),
	CONSTRAINT "positive_row_number" CHECK ("csv_rows"."row_number">0)
);
--> statement-breakpoint
CREATE TABLE "provider_limits" (
	"provider" text PRIMARY KEY NOT NULL,
	"available_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_searches" ADD COLUMN "claim" uuid;--> statement-breakpoint
ALTER TABLE "saved_searches" ADD COLUMN "failures" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_searches" ADD COLUMN "hit_count" integer;--> statement-breakpoint
ALTER TABLE "saved_searches" ADD COLUMN "completed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "csv_rows" ADD CONSTRAINT "csv_rows_job_id_import_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."import_jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "scheduled_reference" ON "import_jobs" USING btree ("search_id","normalized_ref") WHERE "import_jobs"."search_id" is not null;--> statement-breakpoint
CREATE INDEX "due_searches" ON "saved_searches" USING btree ("next_run");--> statement-breakpoint
ALTER TABLE "saved_searches" ADD CONSTRAINT "nonnegative_failures" CHECK ("saved_searches"."failures">=0);