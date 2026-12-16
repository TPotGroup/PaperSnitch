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
ALTER TABLE "pages" ADD CONSTRAINT "pages_version_id_paper_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."paper_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_identifiers" ADD CONSTRAINT "paper_identifiers_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paper_versions" ADD CONSTRAINT "paper_versions_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_records" ADD CONSTRAINT "source_records_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_terms" ADD CONSTRAINT "term_record" FOREIGN KEY ("source","record_id") REFERENCES "public"."source_records"("source","record_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "term_mappings" ADD CONSTRAINT "term_mappings_category_ref_categories_id_fk" FOREIGN KEY ("category_ref") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "term_mappings" ADD CONSTRAINT "term_mappings_tag_ref_tags_id_fk" FOREIGN KEY ("tag_ref") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE VIEW "public"."resolved_terms" AS (select s.*, m.target_kind, m.target_id, coalesce(m.category_ref,t.category_id) as category_id
from source_terms s left join term_mappings m using (source,vocabulary,term_key)
left join tags t on t.id=m.tag_ref);