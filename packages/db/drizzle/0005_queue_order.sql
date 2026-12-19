ALTER TABLE "import_jobs" ADD COLUMN "submitted_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "recent_imports" ON "import_jobs" USING btree ("submitted_at","id");--> statement-breakpoint
CREATE INDEX "paper_title_search" ON "papers" USING gin (to_tsvector('simple',"title"));