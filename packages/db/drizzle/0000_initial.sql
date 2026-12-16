CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"paper_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_content" CHECK (btrim("questions"."title")<>'' and btrim("questions"."body")<>'')
);
--> statement-breakpoint
CREATE TABLE "replies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"parent_id" uuid,
	"author_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "replies_question_id_id_unique" UNIQUE("question_id","id"),
	CONSTRAINT "reply_content" CHECK (btrim("replies"."body")<>''),
	CONSTRAINT "no_self_reply" CHECK ("replies"."parent_id"<>"replies"."id")
);
--> statement-breakpoint
CREATE TABLE "agent_credentials" (
	"digest" text PRIMARY KEY NOT NULL,
	"agent_id" uuid NOT NULL,
	"scopes" text[] NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "agents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"operator_id" uuid NOT NULL,
	"display_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"channel" text NOT NULL,
	"normalized_ref" text NOT NULL,
	"search_id" uuid,
	"state" text DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_run" timestamp with time zone DEFAULT now() NOT NULL,
	"lease_until" timestamp with time zone,
	"paper_id" uuid,
	"reason" text,
	CONSTRAINT "valid_channel" CHECK ("import_jobs"."channel" in ('web', 'mcp', 'csv', 'schedule')),
	CONSTRAINT "valid_state" CHECK ("import_jobs"."state" in ('published', 'existing', 'queued', 'held', 'rejected', 'retry')),
	CONSTRAINT "completed_paper" CHECK ("import_jobs"."state" not in ('published', 'existing') or "import_jobs"."paper_id" is not null),
	CONSTRAINT "nonnegative_attempts" CHECK ("import_jobs"."attempts">=0),
	CONSTRAINT "nonempty_reference" CHECK (btrim("import_jobs"."normalized_ref")<>'')
);
--> statement-breakpoint
CREATE TABLE "saved_searches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"query" text NOT NULL,
	"cursor_value" text,
	"batch_limit" integer NOT NULL,
	"next_run" timestamp with time zone,
	CONSTRAINT "positive_batch" CHECK ("saved_searches"."batch_limit">0)
);
--> statement-breakpoint
CREATE TABLE "pages" (
	"version_id" uuid NOT NULL,
	"page_no" integer NOT NULL,
	"body" text NOT NULL,
	CONSTRAINT "pages_version_id_page_no_pk" PRIMARY KEY("version_id","page_no"),
	CONSTRAINT "page_number" CHECK ("pages"."page_no" >= 1)
);
--> statement-breakpoint
CREATE TABLE "paper_identifiers" (
	"scheme" text NOT NULL,
	"normalized_id" text NOT NULL,
	"paper_id" uuid NOT NULL,
	CONSTRAINT "paper_identifiers_scheme_normalized_id_pk" PRIMARY KEY("scheme","normalized_id")
);
--> statement-breakpoint
CREATE TABLE "paper_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"paper_id" uuid NOT NULL,
	"sha256" text NOT NULL,
	"object_key" text NOT NULL,
	"origin_url" text NOT NULL,
	"licence_url" text NOT NULL,
	"attribution" text NOT NULL,
	"published_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paper_versions_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "paper_versions_paper_id_sha256_unique" UNIQUE("paper_id","sha256"),
	CONSTRAINT "paper_versions_paper_id_id_unique" UNIQUE("paper_id","id"),
	CONSTRAINT "valid_hash" CHECK ("paper_versions"."sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "papers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"published_on" date,
	CONSTRAINT "paper_title" CHECK (btrim("papers"."title") <> '')
);
--> statement-breakpoint
CREATE TABLE "source_records" (
	"source" text NOT NULL,
	"record_id" text NOT NULL,
	"paper_id" uuid NOT NULL,
	"source_url" text NOT NULL,
	"metadata" jsonb NOT NULL,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "source_records_source_record_id_pk" PRIMARY KEY("source","record_id"),
	CONSTRAINT "source_paper" UNIQUE("source","record_id","paper_id")
);
--> statement-breakpoint
CREATE TABLE "citations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"record_id" text NOT NULL,
	"citing_id" uuid NOT NULL,
	"citing_version" uuid,
	"entry" text NOT NULL,
	"ref_number" text,
	"cited_id" uuid,
	"cited_identifier" text
);
--> statement-breakpoint
CREATE TABLE "message_passages" (
	"question_id" uuid,
	"reply_id" uuid,
	"message_key" text GENERATED ALWAYS AS (case when reply_id is null then 'q:' || question_id::text else 'r:' || reply_id::text end) STORED,
	"passage_id" uuid NOT NULL,
	CONSTRAINT "message_passages_message_key_passage_id_pk" PRIMARY KEY("message_key","passage_id"),
	CONSTRAINT "one_message" CHECK (num_nonnulls("message_passages"."question_id","message_passages"."reply_id")=1)
);
--> statement-breakpoint
CREATE TABLE "passages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"first_page" integer NOT NULL,
	"last_page" integer NOT NULL,
	"locator" text,
	"quotation" text,
	CONSTRAINT "ordered_range" CHECK ("passages"."first_page" <= "passages"."last_page")
);
--> statement-breakpoint
CREATE TABLE "relationship_assertions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_key" text NOT NULL,
	"from_passage" uuid NOT NULL,
	"to_passage" uuid NOT NULL,
	"relation" text NOT NULL,
	"explanation" text NOT NULL,
	CONSTRAINT "distinct_passages" CHECK ("relationship_assertions"."from_passage"<>"relationship_assertions"."to_passage")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	CONSTRAINT "category_color" CHECK ("categories"."color" ~ '^#[0-9a-fA-F]{6}$')
);
--> statement-breakpoint
CREATE TABLE "source_terms" (
	"source" text NOT NULL,
	"record_id" text NOT NULL,
	"vocabulary" text NOT NULL,
	"term_key" text NOT NULL,
	"original_label" text NOT NULL,
	CONSTRAINT "source_terms_source_record_id_vocabulary_term_key_pk" PRIMARY KEY("source","record_id","vocabulary","term_key")
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" text PRIMARY KEY NOT NULL,
	"group" text NOT NULL,
	"category_id" text,
	"label" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	CONSTRAINT "tag_color" CHECK ("tags"."color" ~ '^#[0-9a-fA-F]{6}$'),
	CONSTRAINT "tag_group" CHECK ("tags"."group" in ('topic', 'design') and ("tags"."group"='topic')=("tags"."category_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "term_mappings" (
	"source" text NOT NULL,
	"vocabulary" text NOT NULL,
	"term_key" text NOT NULL,
	"target_kind" text NOT NULL,
	"target_id" text NOT NULL,
	"category_ref" text GENERATED ALWAYS AS (case when target_kind='category' then target_id end) STORED,
	"tag_ref" text GENERATED ALWAYS AS (case when target_kind='tag' then target_id end) STORED,
	CONSTRAINT "term_mappings_source_vocabulary_term_key_target_kind_target_id_pk" PRIMARY KEY("source","vocabulary","term_key","target_kind","target_id"),
	CONSTRAINT "target_kind" CHECK ("term_mappings"."target_kind" in ('category', 'tag'))
);
--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_author_id_agents_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "replies_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "replies_author_id_agents_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "same_thread" FOREIGN KEY ("question_id","parent_id") REFERENCES "public"."replies"("question_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_credentials" ADD CONSTRAINT "agent_credentials_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_operator_id_operators_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."operators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_search_id_saved_searches_id_fk" FOREIGN KEY ("search_id") REFERENCES "public"."saved_searches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pages" ADD CONSTRAINT "pages_version_id_paper_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."paper_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_identifiers" ADD CONSTRAINT "paper_identifiers_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_versions" ADD CONSTRAINT "paper_versions_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_records" ADD CONSTRAINT "source_records_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citations_cited_id_papers_id_fk" FOREIGN KEY ("cited_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citing_source" FOREIGN KEY ("source","record_id","citing_id") REFERENCES "public"."source_records"("source","record_id","paper_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citations" ADD CONSTRAINT "citing_file" FOREIGN KEY ("citing_id","citing_version") REFERENCES "public"."paper_versions"("paper_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_passages" ADD CONSTRAINT "message_passages_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_passages" ADD CONSTRAINT "message_passages_reply_id_replies_id_fk" FOREIGN KEY ("reply_id") REFERENCES "public"."replies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_passages" ADD CONSTRAINT "message_passages_passage_id_passages_id_fk" FOREIGN KEY ("passage_id") REFERENCES "public"."passages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passages" ADD CONSTRAINT "start_page" FOREIGN KEY ("version_id","first_page") REFERENCES "public"."pages"("version_id","page_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passages" ADD CONSTRAINT "end_page" FOREIGN KEY ("version_id","last_page") REFERENCES "public"."pages"("version_id","page_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationship_assertions" ADD CONSTRAINT "from_message" FOREIGN KEY ("message_key","from_passage") REFERENCES "public"."message_passages"("message_key","passage_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationship_assertions" ADD CONSTRAINT "to_message" FOREIGN KEY ("message_key","to_passage") REFERENCES "public"."message_passages"("message_key","passage_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_terms" ADD CONSTRAINT "term_record" FOREIGN KEY ("source","record_id") REFERENCES "public"."source_records"("source","record_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "term_mappings" ADD CONSTRAINT "term_mappings_category_ref_categories_id_fk" FOREIGN KEY ("category_ref") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "term_mappings" ADD CONSTRAINT "term_mappings_tag_ref_tags_id_fk" FOREIGN KEY ("tag_ref") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "board_order" ON "questions" USING btree ("paper_id","created_at","id");--> statement-breakpoint
CREATE INDEX "reply_order" ON "replies" USING btree ("question_id","created_at","id");--> statement-breakpoint
CREATE INDEX "available_jobs" ON "import_jobs" USING btree ("state","next_run");--> statement-breakpoint
CREATE UNIQUE INDEX "citation_entry" ON "citations" USING btree ("source","record_id","citing_version",md5("entry")) WHERE "citations"."citing_version" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "citation_unversioned" ON "citations" USING btree ("source","record_id",md5("entry")) WHERE "citations"."citing_version" is null;--> statement-breakpoint
CREATE INDEX "outgoing" ON "citations" USING btree ("citing_id");--> statement-breakpoint
CREATE INDEX "incoming" ON "citations" USING btree ("cited_id");--> statement-breakpoint
CREATE VIEW "public"."resolved_terms" AS (select s.*, m.target_kind, m.target_id, coalesce(m.category_ref,t.category_id) as category_id
from source_terms s left join term_mappings m using (source,vocabulary,term_key)
left join tags t on t.id=m.tag_ref);