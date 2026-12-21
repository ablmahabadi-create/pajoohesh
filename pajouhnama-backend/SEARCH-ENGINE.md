# Search engine

Search normalizes Persian and English text, uses glossary equivalents and separates related concepts from direct results. On PostgreSQL it selects candidates using normalized substring predicates against `search_text`; `pg_trgm` GIN indexes support those predicates. Candidates are then pre-ordered in the database with a `Case/When` tier annotation (official/internal id, title, short title, summary, other) and `publication_date` descending, so limited slices keep the best matches. Final exact tier verification (token modes, exclusions, glossary expansion) and related-concept classification run in Python on the selected candidates. SQLite uses the same tier pre-ordering plus the in-process filter path.

The migration `search.0002_trigram_search_indexes` requires a PostgreSQL role allowed to install `pg_trgm`. The extension is not removed on migration rollback because it may be shared by other indexes.

Search text refreshes when records are saved, related keyword/link records are saved or removed, many-to-many relations change, and linked countries, disciplines or organizations are saved. Operations bypassing Django signals, including bulk writes and direct SQL, must be followed by:

```powershell
python manage.py rebuild_search_index
```

Run the command after importing existing data and before enabling PostgreSQL search. It rewrites derived search text for every opportunity and research need; schedule large rebuilds during an appropriate maintenance window.

## Benchmarking

```powershell
python manage.py search_benchmark --rows 500 --queries 5
```

The command seeds synthetic published opportunities under a unique per-run
prefix, runs a Persian/English query mix through the real engine, prints JSON
latency percentiles (avg/p50/p95/max and average hit count), and removes only
the rows it created (pass `--keep` to retain them). Measured on the local
PostgreSQL 17 dev database (500 rows, 50 runs): avg 40.388 ms, p50 33.149 ms,
p95 145.941 ms, max 150.036 ms. These are single-machine development numbers.
