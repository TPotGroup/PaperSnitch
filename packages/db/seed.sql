\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE seed_categories (LIKE categories) ON COMMIT DROP;
CREATE TEMP TABLE seed_tags (LIKE tags) ON COMMIT DROP;
CREATE TEMP TABLE seed_terms AS SELECT source,vocabulary,term_key,target_kind,target_id FROM term_mappings WITH NO DATA;
\copy seed_categories FROM 'packages/db/seeds/categories.csv' CSV HEADER
\copy seed_tags FROM 'packages/db/seeds/tags.csv' CSV HEADER
\copy seed_terms FROM 'packages/db/seeds/mappings.csv' CSV HEADER
INSERT INTO categories SELECT * FROM seed_categories ON CONFLICT(id) DO UPDATE
  SET label=excluded.label,emoji=excluded.emoji,color=excluded.color;
INSERT INTO tags SELECT * FROM seed_tags ON CONFLICT(id) DO UPDATE
  SET label=excluded.label,emoji=excluded.emoji,color=excluded.color,
      "group"=excluded."group",category_id=excluded.category_id;
INSERT INTO term_mappings(source,vocabulary,term_key,target_kind,target_id)
  SELECT * FROM seed_terms ON CONFLICT DO NOTHING;
DROP TABLE seed_terms;
COMMIT;
