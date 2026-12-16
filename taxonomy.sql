CREATE TABLE categories (
  id TEXT PRIMARY KEY, label TEXT NOT NULL, emoji TEXT NOT NULL, color TEXT NOT NULL
);
CREATE TABLE tags (
  id TEXT PRIMARY KEY, "group" TEXT NOT NULL CHECK ("group" IN ('topic','design')),
  category_id TEXT REFERENCES categories(id),
  label TEXT NOT NULL, emoji TEXT NOT NULL, color TEXT NOT NULL,
  CHECK (("group" = 'topic') = (category_id IS NOT NULL))
);
CREATE TABLE term_mappings (
  source TEXT NOT NULL, vocabulary TEXT NOT NULL, term_key TEXT NOT NULL,
  target_kind TEXT NOT NULL CHECK (target_kind IN ('category','tag')),
  target_id TEXT NOT NULL,
  category_ref TEXT GENERATED ALWAYS AS (CASE WHEN target_kind='category' THEN target_id END) STORED REFERENCES categories(id),
  tag_ref TEXT GENERATED ALWAYS AS (CASE WHEN target_kind='tag' THEN target_id END) STORED REFERENCES tags(id),
  PRIMARY KEY (source,vocabulary,term_key,target_kind,target_id)
);
CREATE TABLE source_terms (
  source TEXT NOT NULL, record_id TEXT NOT NULL, vocabulary TEXT NOT NULL,
  term_key TEXT NOT NULL, original_label TEXT NOT NULL,
  PRIMARY KEY (source,record_id,vocabulary,term_key)
);
CREATE VIEW resolved_terms AS
SELECT s.*, m.target_kind, m.target_id, COALESCE(m.category_ref,t.category_id) AS category_id
FROM source_terms s LEFT JOIN term_mappings m USING (source,vocabulary,term_key)
LEFT JOIN tags t ON t.id=m.tag_ref;
