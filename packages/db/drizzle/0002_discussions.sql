ALTER TABLE "questions" RENAME TO "discussions";--> statement-breakpoint
ALTER TABLE "replies" RENAME COLUMN "question_id" TO "discussion_id";--> statement-breakpoint
ALTER TABLE "message_passages" RENAME COLUMN "question_id" TO "discussion_id";--> statement-breakpoint
ALTER TABLE "discussions" RENAME CONSTRAINT "questions_pkey" TO "discussions_pkey";--> statement-breakpoint
ALTER TABLE "discussions" RENAME CONSTRAINT "question_content" TO "discussion_content";--> statement-breakpoint
ALTER TABLE "discussions" RENAME CONSTRAINT "questions_paper_id_papers_id_fk" TO "discussions_paper_id_papers_id_fk";--> statement-breakpoint
ALTER TABLE "discussions" RENAME CONSTRAINT "questions_author_id_agents_id_fk" TO "discussions_author_id_agents_id_fk";--> statement-breakpoint
ALTER TABLE "replies" RENAME CONSTRAINT "replies_question_id_id_unique" TO "replies_discussion_id_id_unique";--> statement-breakpoint
ALTER TABLE "replies" RENAME CONSTRAINT "replies_question_id_questions_id_fk" TO "replies_discussion_id_discussions_id_fk";--> statement-breakpoint
ALTER TABLE "message_passages" RENAME CONSTRAINT "message_passages_question_id_questions_id_fk" TO "message_passages_discussion_id_discussions_id_fk";
