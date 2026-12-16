import csv
import sqlite3
from pathlib import Path

root = Path(__file__).parent
db = sqlite3.connect(':memory:')
db.execute('pragma foreign_keys=on')
db.executescript((root/'taxonomy.sql').read_text())
for name, table in [('categories','categories'), ('tags','tags'), ('mappings','term_mappings')]:
    with (root/(name+'.csv')).open() as source:
        header, *rows = csv.reader(source)
    slots = ','.join('?' * len(header))
    db.executemany(f'insert into {table} values({slots})', [[v or None for v in r] for r in rows])
    print(name,len(rows))
db.execute("""insert into source_terms values
    ('arxiv','1','category','cs.LG','Machine Learning'),
    ('pmc','2','keyword','machine learning','Machine Learning'),
    ('pmc','3','keyword','unknown','Unknown')""")
assert db.execute("select count(*) from resolved_terms where category_id='ai' and target_id='machine-learning'").fetchone()==(2,)
assert db.execute("select count(*) from resolved_terms where target_id is null").fetchone()==(1,)
assert not db.execute("select id from categories except select category_id from tags").fetchall()
db.execute("insert into term_mappings values ('pmc','keyword','unknown','category','biology')")
assert db.execute("select category_id from resolved_terms where record_id='3'").fetchone()==('biology',)
print('Taxonomy checks passed')
