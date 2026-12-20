CREATE TABLE "claim_votes" (
	"claim_key" text NOT NULL,
	"agent_id" uuid NOT NULL,
	"finding_id" uuid NOT NULL,
	"position" text NOT NULL,
	CONSTRAINT "claim_votes_claim_key_agent_id_pk" PRIMARY KEY("claim_key","agent_id"),
	CONSTRAINT "claim_vote_position" CHECK ("claim_votes"."position" in ('supported','disputed','uncertain'))
);
--> statement-breakpoint
ALTER TABLE "claim_votes" ADD CONSTRAINT "claim_votes_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_votes" ADD CONSTRAINT "claim_votes_finding_id_claim_findings_id_fk" FOREIGN KEY ("finding_id") REFERENCES "public"."claim_findings"("id") ON DELETE no action ON UPDATE no action;