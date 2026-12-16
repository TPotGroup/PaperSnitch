\set ON_ERROR_STOP on
BEGIN;
SELECT pg_advisory_xact_lock(810236);
CREATE TABLE IF NOT EXISTS schema_migrations (
  version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()
);
SELECT NOT EXISTS(SELECT FROM schema_migrations WHERE version=1) AS pending \gset
\if :pending
  \ir migrations/001_taxonomy.sql
  INSERT INTO schema_migrations(version) VALUES (1);
\endif
\if :{?taxonomy_only}
  COMMIT;
  \quit
\endif
SELECT NOT EXISTS(SELECT FROM schema_migrations WHERE version=2) AS pending \gset
\if :pending
  \ir migrations/002_library.sql
  INSERT INTO schema_migrations(version) VALUES (2);
\endif
COMMIT;
