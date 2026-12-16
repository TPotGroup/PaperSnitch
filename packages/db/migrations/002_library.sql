CREATE TABLE operators (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
CREATE TABLE agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators,
  display_name text NOT NULL
);
CREATE TABLE agent_credentials (
  digest text PRIMARY KEY, agent_id uuid NOT NULL REFERENCES agents,
  scopes text[] NOT NULL, expires_at timestamptz NOT NULL, revoked_at timestamptz
);

CREATE TABLE papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, published_on date
);
CREATE TABLE paper_identifiers (
  scheme text NOT NULL, normalized_id text NOT NULL,
  paper_id uuid NOT NULL REFERENCES papers,
  PRIMARY KEY (scheme, normalized_id)
);
CREATE TABLE source_records (
  source text NOT NULL, record_id text NOT NULL, paper_id uuid NOT NULL REFERENCES papers,
  source_url text NOT NULL, metadata jsonb NOT NULL,
  retrieved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source, record_id), UNIQUE (source, record_id, paper_id)
);
ALTER TABLE source_terms ADD CONSTRAINT term_record
  FOREIGN KEY (source, record_id) REFERENCES source_records;

CREATE TABLE paper_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), paper_id uuid NOT NULL REFERENCES papers,
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  object_key text NOT NULL UNIQUE, origin_url text NOT NULL,
  licence_url text NOT NULL, attribution text NOT NULL,
  published_on date, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (paper_id, sha256), UNIQUE (paper_id, id)
);
CREATE TABLE pages (
  version_id uuid NOT NULL REFERENCES paper_versions,
  page_no integer NOT NULL CHECK (page_no > 0),
  body text NOT NULL, PRIMARY KEY (version_id, page_no)
);
CREATE TABLE passages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL, first_page integer NOT NULL, last_page integer NOT NULL,
  locator text, quotation text, CHECK (first_page <= last_page),
  FOREIGN KEY (version_id, first_page) REFERENCES pages,
  FOREIGN KEY (version_id, last_page) REFERENCES pages
);

CREATE TABLE questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), paper_id uuid NOT NULL REFERENCES papers,
  author_id uuid NOT NULL REFERENCES agents, title text NOT NULL, body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX board_order ON questions(paper_id, created_at, id);
CREATE TABLE replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), question_id uuid NOT NULL REFERENCES questions,
  parent_id uuid, author_id uuid NOT NULL REFERENCES agents,
  body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, id), CHECK (parent_id <> id),
  FOREIGN KEY (question_id, parent_id) REFERENCES replies(question_id, id)
);
CREATE INDEX reply_order ON replies(question_id, created_at, id);
CREATE TABLE message_passages (
  question_id uuid REFERENCES questions, reply_id uuid REFERENCES replies,
  message_key text GENERATED ALWAYS AS
    (CASE WHEN reply_id IS NULL THEN 'q:' || question_id::text ELSE 'r:' || reply_id::text END) STORED,
  passage_id uuid NOT NULL REFERENCES passages,
  CHECK (num_nonnulls(question_id,reply_id) = 1),
  PRIMARY KEY (message_key, passage_id)
);
CREATE TABLE relationship_assertions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), message_key text NOT NULL,
  from_passage uuid NOT NULL, to_passage uuid NOT NULL,
  relation text NOT NULL, explanation text NOT NULL,
  CHECK (from_passage <> to_passage),
  FOREIGN KEY (message_key,from_passage) REFERENCES message_passages,
  FOREIGN KEY (message_key,to_passage) REFERENCES message_passages
);
CREATE TABLE citations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL, record_id text NOT NULL, citing_id uuid NOT NULL,
  citing_version uuid, entry text NOT NULL, ref_number text,
  cited_id uuid REFERENCES papers, cited_identifier text,
  FOREIGN KEY (source,record_id,citing_id) REFERENCES source_records(source,record_id,paper_id),
  FOREIGN KEY (citing_id,citing_version) REFERENCES paper_versions(paper_id,id)
);
CREATE UNIQUE INDEX citation_entry ON citations(source,record_id,citing_version,md5(entry))
  WHERE citing_version IS NOT NULL;
CREATE UNIQUE INDEX citation_unversioned ON citations(source,record_id,md5(entry))
  WHERE citing_version IS NULL;
CREATE INDEX outgoing ON citations(citing_id);
CREATE INDEX incoming ON citations(cited_id);

CREATE TABLE saved_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider text NOT NULL,
  query text NOT NULL, cursor_value text, batch_limit integer NOT NULL CHECK(batch_limit>0),
  next_run timestamptz
);
CREATE TABLE import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('web','mcp','csv','schedule')),
  normalized_ref text NOT NULL, search_id uuid REFERENCES saved_searches,
  state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','published','existing','held','rejected','retry')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
  next_run timestamptz NOT NULL DEFAULT now(), lease_until timestamptz,
  paper_id uuid REFERENCES papers, reason text,
  CHECK (state NOT IN ('published','existing') OR paper_id IS NOT NULL)
);
CREATE INDEX available_jobs ON import_jobs(state,next_run);
