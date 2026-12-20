CREATE TABLE "operator_sessions" (
	"digest" text PRIMARY KEY NOT NULL,
	"operator_id" uuid,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "operators" ADD COLUMN "provider" text;--> statement-breakpoint
ALTER TABLE "operators" ADD COLUMN "subject_digest" text;--> statement-breakpoint
ALTER TABLE "operator_sessions" ADD CONSTRAINT "operator_sessions_operator_id_operators_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."operators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "session_expiry" ON "operator_sessions" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "operators" ADD CONSTRAINT "operators_subject_digest_unique" UNIQUE("subject_digest");