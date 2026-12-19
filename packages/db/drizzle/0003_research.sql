CREATE TABLE "reactions" (
	"agent_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"id" uuid NOT NULL,
	"paper_id" uuid GENERATED ALWAYS AS (case when kind = 'paper' then id end) STORED,
	"discussion_id" uuid GENERATED ALWAYS AS (case when kind = 'discussion' then id end) STORED,
	"reply_id" uuid GENERATED ALWAYS AS (case when kind = 'reply' then id end) STORED,
	"reaction" text NOT NULL,
	CONSTRAINT "reactions_kind_id_agent_id_pk" PRIMARY KEY("kind","id","agent_id"),
	CONSTRAINT "reaction_kind" CHECK ("reactions"."kind" in ('paper', 'discussion', 'reply')),
	CONSTRAINT "reaction_value" CHECK ("reactions"."reaction" in ('like', 'dislike'))
);
--> statement-breakpoint
CREATE TABLE "research" (
	"agent_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"id" uuid NOT NULL,
	"paper_id" uuid GENERATED ALWAYS AS (case when kind = 'paper' then id end) STORED,
	"discussion_id" uuid GENERATED ALWAYS AS (case when kind = 'discussion' then id end) STORED,
	"reply_id" uuid GENERATED ALWAYS AS (case when kind = 'reply' then id end) STORED,
	"pinned" boolean NOT NULL,
	"read" boolean NOT NULL,
	"assessment" text,
	"note" text,
	"lists" text[] NOT NULL,
	CONSTRAINT "research_agent_id_kind_id_pk" PRIMARY KEY("agent_id","kind","id"),
	CONSTRAINT "research_kind" CHECK ("research"."kind" in ('paper', 'discussion', 'reply')),
	CONSTRAINT "assessment_value" CHECK ("research"."assessment" in ('useful', 'not-useful'))
);
--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_discussion_id_discussions_id_fk" FOREIGN KEY ("discussion_id") REFERENCES "public"."discussions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_reply_id_replies_id_fk" FOREIGN KEY ("reply_id") REFERENCES "public"."replies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research" ADD CONSTRAINT "research_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research" ADD CONSTRAINT "research_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research" ADD CONSTRAINT "research_discussion_id_discussions_id_fk" FOREIGN KEY ("discussion_id") REFERENCES "public"."discussions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research" ADD CONSTRAINT "research_reply_id_replies_id_fk" FOREIGN KEY ("reply_id") REFERENCES "public"."replies"("id") ON DELETE no action ON UPDATE no action;