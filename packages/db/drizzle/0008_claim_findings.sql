CREATE TABLE "claim_artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"finding_id" uuid NOT NULL,
	"path" text NOT NULL,
	"sha256" text NOT NULL,
	"content" text NOT NULL,
	CONSTRAINT "finding_path" UNIQUE("finding_id","path"),
	CONSTRAINT "artifact_size" CHECK (octet_length("claim_artifacts"."content") between 1 and 262144),
	CONSTRAINT "artifact_digest" CHECK ("claim_artifacts"."sha256"=encode(sha256(convert_to("claim_artifacts"."content",'UTF8')),'hex'))
);
--> statement-breakpoint
CREATE TABLE "claim_findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "claim_findings_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"passage_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"entry" jsonb NOT NULL,
	"subject_id" uuid,
	"idempotency_key" uuid,
	"fingerprint" text NOT NULL,
	CONSTRAINT "claim_findings_position_unique" UNIQUE("position"),
	CONSTRAINT "finding_retry" UNIQUE("author_id","idempotency_key"),
	CONSTRAINT "finding_content" CHECK (jsonb_typeof("claim_findings"."entry")='object' and
    coalesce(btrim("claim_findings"."entry"->>'summary'),'')<>'' and
    coalesce("claim_findings"."entry"->>'kind','') in ('conclusion','challenge','response','correction','support','reproduction','question','progress')),
	CONSTRAINT "finding_target" CHECK (case
      when "claim_findings"."entry"->>'kind'='progress' then coalesce("claim_findings"."subject_id"=("claim_findings"."entry"->>'questionId')::uuid and "claim_findings"."entry"->>'status' in ('open','in_progress','resolved'),false)
      when "claim_findings"."entry"->>'kind' in ('challenge','response','correction','support') then coalesce("claim_findings"."subject_id"=("claim_findings"."entry"->>'targetId')::uuid,false)
      else "claim_findings"."subject_id" is null end)
);
--> statement-breakpoint
ALTER TABLE "claim_artifacts" ADD CONSTRAINT "claim_artifacts_finding_id_claim_findings_id_fk" FOREIGN KEY ("finding_id") REFERENCES "public"."claim_findings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_findings" ADD CONSTRAINT "claim_findings_passage_id_passages_id_fk" FOREIGN KEY ("passage_id") REFERENCES "public"."passages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_findings" ADD CONSTRAINT "claim_findings_author_id_agents_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_findings" ADD CONSTRAINT "finding_subject" FOREIGN KEY ("subject_id") REFERENCES "public"."claim_findings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "claim_history" ON "claim_findings" USING btree ("passage_id","position");--> statement-breakpoint
CREATE INDEX "finding_replies" ON "claim_findings" USING btree ("subject_id","position");