ALTER TABLE "import_jobs" ADD COLUMN "records" jsonb;--> statement-breakpoint
ALTER TABLE "paper_versions" ADD COLUMN "evidence" jsonb;--> statement-breakpoint
ALTER TABLE "import_jobs" DROP COLUMN "owner_id";