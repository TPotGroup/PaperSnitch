CREATE TABLE "requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"author_id" uuid,
	"fingerprint" text NOT NULL,
	"question" text NOT NULL,
	"ref" text,
	"paper_id" uuid,
	"job_id" uuid,
	"version_id" uuid,
	"page" integer,
	"excerpt_start" integer,
	"excerpt_end" integer,
	"quotation" text,
	"discussion_id" uuid,
	CONSTRAINT "requests_fingerprint_unique" UNIQUE("fingerprint"),
	CONSTRAINT "requests_discussion_id_unique" UNIQUE("discussion_id"),
	CONSTRAINT "request_question" CHECK (length(btrim("requests"."question")) between 1 and 2000),
	CONSTRAINT "request_target" CHECK (num_nonnulls("requests"."paper_id","requests"."job_id")=1 and ("requests"."job_id" is null or "requests"."ref" is not null)),
	CONSTRAINT "request_page" CHECK (num_nonnulls("requests"."version_id","requests"."page") in (0,2) and ("requests"."version_id" is null or "requests"."paper_id" is not null)),
	CONSTRAINT "request_excerpt" CHECK (num_nonnulls("requests"."excerpt_start","requests"."excerpt_end","requests"."quotation")=0 or
      (num_nonnulls("requests"."excerpt_start","requests"."excerpt_end","requests"."quotation")=3 and "requests"."page" is not null
      and "requests"."excerpt_start">=0 and "requests"."excerpt_end">"requests"."excerpt_start" and length("requests"."quotation")>0))
);
--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_author_id_agents_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."agents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_job_id_import_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."import_jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_discussion_id_discussions_id_fk" FOREIGN KEY ("discussion_id") REFERENCES "public"."discussions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_paper_id_version_id_paper_versions_paper_id_id_fk" FOREIGN KEY ("paper_id","version_id") REFERENCES "public"."paper_versions"("paper_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_version_id_page_pages_version_id_page_no_fk" FOREIGN KEY ("version_id","page") REFERENCES "public"."pages"("version_id","page_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "request_order" ON "requests" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "paper_requests" ON "requests" USING btree ("paper_id","created_at","id");