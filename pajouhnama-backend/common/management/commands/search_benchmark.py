"""Benchmark the bilingual search engine against a synthetic dataset.

Usage:
    python manage.py search_benchmark --rows 500 --queries 30

This seeds temporary published opportunities under a unique per-run prefix,
runs a representative query mix, and reports real latency percentiles. It only
ever removes the rows it created itself (unless --keep is given).
"""

import json
import statistics
import time
import uuid

from django.core.management.base import BaseCommand
from django.db import connection, transaction

from common.normalization import normalize_for_search
from opportunities.models import Opportunity
from search.engine import SearchEngine, parse_query, published_needs, published_opportunities
from search.glossary import build_maps


SAMPLE_QUERIES = [
    "artificial intelligence",
    "هوش مصنوعی",
    "climate change",
    "تغییر اقلیم",
    "research grant",
    "گرنت پژوهشی",
    "quantum",
    "کوانتوم",
    "open call",
    "فراخوان",
]


class Command(BaseCommand):
    help = "Benchmark search latency on a synthetic dataset (spec §15 / §31 performance)."

    def add_arguments(self, parser):
        parser.add_argument("--rows", type=int, default=300, help="Number of synthetic records to create.")
        parser.add_argument("--queries", type=int, default=20, help="Queries per sample term.")
        parser.add_argument("--keep", action="store_true", help="Keep synthetic records after the run.")

    def handle(self, *args, **options):
        rows = max(1, options["rows"])
        repeats = max(1, options["queries"])
        prefix = f"bench-{uuid.uuid4().hex[:12]}-"

        topics = [
            ("Artificial Intelligence", "هوش مصنوعی"),
            ("Climate Change", "تغییر اقلیم"),
            ("Quantum Computing", "رایانش کوانتومی"),
            ("Biomedical Research", "پژوهش زیست‌پزشکی"),
            ("Renewable Energy", "انرژی تجدیدپذیر"),
        ]
        objects = []
        for index in range(rows):
            en, fa = topics[index % len(topics)]
            title = f"{en} research grant {index}"
            summary = f"Funding for {en} projects. Ø­Ù…Ø§ÛŒØª Ø§Ø² {fa}."
            objects.append(
                Opportunity(
                    slug=f"{prefix}{index}",
                    internal_id=f"{prefix}{index}",
                    original_title=title,
                    summary=summary,
                    opportunity_type="open_grant",
                    publication_status="published",
                    search_text=normalize_for_search(f"{title} {summary} {fa}"),
                )
            )
        with transaction.atomic():
            Opportunity.objects.bulk_create(objects, batch_size=500)

        expansion, related = build_maps()
        engine = SearchEngine(expansion, related)
        latencies_ms: list[float] = []
        hit_counts: list[int] = []
        try:
            for _ in range(repeats):
                for term in SAMPLE_QUERIES:
                    query = parse_query(term)
                    started = time.perf_counter()
                    outcome = engine.search(query, published_opportunities(), published_needs())
                    elapsed = (time.perf_counter() - started) * 1000
                    latencies_ms.append(elapsed)
                    hit_counts.append(len(outcome["hits"]))
        finally:
            if not options["keep"]:
                Opportunity.objects.filter(internal_id__startswith=prefix).delete()

        latencies_ms.sort()

        def percentile(values, pct):
            if not values:
                return 0.0
            rank = min(len(values) - 1, int(round((pct / 100) * (len(values) - 1))))
            return values[rank]

        report = {
            "database": connection.vendor,
            "synthetic_rows": rows,
            "runs": len(latencies_ms),
            "avg_ms": round(statistics.mean(latencies_ms), 3),
            "p50_ms": round(percentile(latencies_ms, 50), 3),
            "p95_ms": round(percentile(latencies_ms, 95), 3),
            "max_ms": round(max(latencies_ms), 3),
            "avg_hits": round(statistics.mean(hit_counts), 2) if hit_counts else 0,
        }
        self.stdout.write(json.dumps(report, indent=2))
