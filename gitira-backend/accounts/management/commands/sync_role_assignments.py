from django.core.management.base import BaseCommand

from accounts.membership import reconcile_legacy_assignments


class Command(BaseCommand):
    help = "Reconcile legacy Group membership with RoleAssignment rows (idempotent; never reactivates revoked rows)."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="Backfill missing legacy assignments (default is a dry run).")

    def handle(self, *args, **options):
        if not options["apply"]:
            self.stdout.write("Dry run. Use --apply to backfill missing legacy assignments.")
            return
        result = reconcile_legacy_assignments()
        self.stdout.write(f"created={result['created']} skipped={result['skipped']}")