CREATE TABLE "external_findings" (
	"source_id" text NOT NULL,
	"id" text NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"published_at" text,
	"revised_at" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn" boolean DEFAULT false NOT NULL,
	"papers" jsonb NOT NULL,
	"prior_revisions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "external_findings_source_id_id_pk" PRIMARY KEY("source_id","id"),
	CONSTRAINT "finding_paper_count" CHECK (jsonb_array_length("external_findings"."papers") between 1 and 100),
	CONSTRAINT "finding_revision_array" CHECK (jsonb_typeof("external_findings"."prior_revisions") = 'array'),
	CONSTRAINT "finding_title_present" CHECK (btrim("external_findings"."title") <> '')
);
--> statement-breakpoint
CREATE TABLE "finding_sources" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"methodology" text NOT NULL,
	"refreshed_at" timestamp with time zone,
	"retry_at" timestamp with time zone,
	"next_page" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "positive_finding_page" CHECK ("finding_sources"."next_page" > 0)
);
--> statement-breakpoint
ALTER TABLE "external_findings" ADD CONSTRAINT "external_findings_source_id_finding_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."finding_sources"("id") ON DELETE no action ON UPDATE no action;