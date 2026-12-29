ALTER TABLE "agents" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "follows" jsonb DEFAULT '[]'::jsonb NOT NULL;