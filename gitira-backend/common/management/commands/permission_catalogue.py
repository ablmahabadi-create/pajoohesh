import json

from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import Permission

from common.permission_policy import OPERATIONS, catalogue


class Command(BaseCommand):
    help = "Print the read-only Gitira role permission catalogue (no writes)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--check",
            action="store_true",
            help="Verify every catalogue codename still exists in auth.permission (read-only).",
        )

    def handle(self, *args, **options):
        items = catalogue()
        if options["check"]:
            expected = {op.permission for op in OPERATIONS.values()}
            existing = set(
                Permission.objects.only("codename").filter(
                    content_type__app_label="auth", codename__in=expected
                ).values_list("codename", flat=True)
            )
            missing = sorted(expected - existing)
            payload = {"checked": len(expected), "missing": missing}
            if missing:
                self.stderr.write(json.dumps(payload, ensure_ascii=False))
                raise CommandError(f"{len(missing)} catalogue codename(s) missing")
            self.stdout.write(json.dumps(payload, ensure_ascii=False))
            return
        self.stdout.write(json.dumps(items, ensure_ascii=False, indent=2))