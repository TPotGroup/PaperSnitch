SET plpgsql.check_asserts = on;
DO $$
DECLARE
  paper uuid;
  cited uuid;
  original uuid;
  revised uuid;
  passage uuid;
  author uuid;
  question uuid;
  other_question uuid;
  reply uuid;
BEGIN
  ASSERT (SELECT count(*)>=1 FROM drizzle.__drizzle_migrations);
  ASSERT (SELECT count(*)=22 FROM categories);
  ASSERT (SELECT count(*)=48 FROM tags);
  ASSERT (SELECT count(*)=10 FROM term_mappings);
  ASSERT NOT EXISTS (SELECT id FROM categories EXCEPT SELECT category_id FROM tags);
  INSERT INTO papers(title) VALUES ('Test') RETURNING id INTO paper;
  INSERT INTO paper_identifiers VALUES ('doi','example',paper);
  BEGIN
    INSERT INTO paper_identifiers VALUES ('doi','example',paper);
    RAISE EXCEPTION 'Duplicate identifier accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO source_records(source,record_id,paper_id,source_url,metadata)
    VALUES ('arxiv','1',paper,'fixture','{}'),('pmc','2',paper,'fixture','{}');
  INSERT INTO source_terms VALUES
    ('arxiv','1','category','cs.LG','Machine Learning'),
    ('pmc','2','keyword','machine learning','Machine Learning'),
    ('pmc','2','keyword','unknown','Unknown');
  ASSERT (SELECT count(*)=2 FROM resolved_terms WHERE category_id='ai' AND target_id='machine-learning');
  ASSERT (SELECT count(*)=1 FROM resolved_terms WHERE target_id IS NULL);
  INSERT INTO term_mappings VALUES ('pmc','keyword','unknown','category','biology');
  ASSERT EXISTS (SELECT FROM resolved_terms WHERE term_key='unknown' AND category_id='biology');
  BEGIN
    INSERT INTO term_mappings VALUES ('pmc','keyword','unknown','tag','missing');
    RAISE EXCEPTION 'Missing tag accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO paper_versions(paper_id,sha256,object_key,origin_url,licence_url,attribution)
    VALUES (paper,repeat('a',64),'first','fixture','fixture','test') RETURNING id INTO original;
  BEGIN
    INSERT INTO pages VALUES (original,0,'invalid');
    RAISE EXCEPTION 'Invalid page accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO import_jobs(owner_id, channel, normalized_ref, state) VALUES ('owner','web','test','published');
    RAISE EXCEPTION 'Publication without a paper accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO import_jobs(owner_id, channel, normalized_ref, state, paper_id)
    VALUES ('first','web','PMC123','published',paper),('second','mcp','PMC123','existing',paper);
  ASSERT (SELECT count(DISTINCT id)=2 AND count(DISTINCT owner_id)=2 FROM import_jobs WHERE paper_id=paper);
  BEGIN
    INSERT INTO import_jobs(channel, normalized_ref) VALUES ('web','PMC123');
    RAISE EXCEPTION 'Missing receipt owner accepted';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  INSERT INTO pages VALUES (original,8,'94');
  INSERT INTO passages(version_id,first_page,last_page) VALUES (original,8,8) RETURNING id INTO passage;
  BEGIN
    INSERT INTO passages(version_id,first_page,last_page) VALUES (original,8,9);
    RAISE EXCEPTION 'Missing page accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO operators DEFAULT VALUES RETURNING id INTO author;
  INSERT INTO agents(operator_id,display_name) VALUES (author,'Test') RETURNING id INTO author;
  INSERT INTO questions(paper_id,author_id,title,body) VALUES(paper,author,'Count','Why?') RETURNING id INTO question;
  INSERT INTO questions(paper_id,author_id,title,body) VALUES(paper,author,'Other','How?') RETURNING id INTO other_question;
  INSERT INTO replies(question_id,author_id,body) VALUES(question,author,'See page 8') RETURNING id INTO reply;
  BEGIN
    INSERT INTO replies(question_id,author_id,body,parent_id) VALUES(other_question,author,'Invalid',reply);
    RAISE EXCEPTION 'Cross-thread reply accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO message_passages(reply_id,passage_id) VALUES(reply,passage);
  INSERT INTO paper_versions(paper_id,sha256,object_key,origin_url,licence_url,attribution)
    VALUES (paper,repeat('b',64),'revision','fixture','fixture','test') RETURNING id INTO revised;
  INSERT INTO pages VALUES (revised,8,'100');
  ASSERT (SELECT body='94' FROM message_passages m JOIN passages p ON p.id=m.passage_id
    JOIN pages v ON v.version_id=p.version_id AND v.page_no=p.first_page WHERE m.reply_id=reply);
  INSERT INTO citations(source,record_id,citing_id,entry) VALUES('pmc','2',paper,'Unresolved');
  ASSERT EXISTS (SELECT FROM citations WHERE cited_id IS NULL);
  INSERT INTO papers(title) VALUES ('Earlier study') RETURNING id INTO cited;
  INSERT INTO citations(source,record_id,citing_id,citing_version,entry,cited_id)
    VALUES ('pmc','2',paper,original,'Earlier study',cited);
  ASSERT EXISTS (SELECT FROM citations WHERE cited_id=cited AND citing_id=paper AND citing_version=original);
  BEGIN
    INSERT INTO citations(source,record_id,citing_id,entry) VALUES ('pmc','2',cited,'Wrong source');
    RAISE EXCEPTION 'Source from another paper accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO source_records(source,record_id,paper_id,source_url,metadata)
      VALUES ('pmc','3',cited,'fixture','{}');
    INSERT INTO citations(source,record_id,citing_id,citing_version,entry)
      VALUES ('pmc','3',cited,original,'Wrong version');
    RAISE EXCEPTION 'Version from another paper accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  ASSERT NOT EXISTS (SELECT FROM relationship_assertions);
END $$;
