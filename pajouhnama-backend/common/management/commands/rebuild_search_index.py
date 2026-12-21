from django.core.management.base import BaseCommand

from opportunities.models import Opportunity
from research_needs.models import ResearchNeed


class Command(BaseCommand):
    help = "Rebuild normalized search text after bulk imports or direct database updates."

    def handle(self, *args, **options):
        for model in (Opportunity, ResearchNeed):
            count = 0
            for record in model.objects.iterator(chunk_size=200):
                record.refresh_search_text()
                count += 1
            self.stdout.write(f"{model.__name__}: {count}")
