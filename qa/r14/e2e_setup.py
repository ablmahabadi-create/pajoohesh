"""Seed and clean up temporary accounts/records for the R14 browser E2E run.

Usage (from the project root):
    pajouhnama-backend/.venv/Scripts/python.exe qa/r14/e2e_setup.py seed
    pajouhnama-backend/.venv/Scripts/python.exe qa/r14/e2e_setup.py cleanup
"""
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "pajouhnama-backend"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")
os.environ.setdefault("DB_ENGINE", "sqlite")

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.contrib.auth.models import Group  # noqa: E402

from audit.models import ImportBatch  # noqa: E402
from conferences.models import Conference  # noqa: E402
from opportunities.models import Opportunity  # noqa: E402
from submissions.models import CorrectionRequest  # noqa: E402

User = get_user_model()
HERE = Path(__file__).resolve().parent
CREATED = HERE / "created.json"
SEED = HERE / "seed.json"
PASSWORD = "E2e-Test-Passw0rd!9"
ROLE_USERS = {
    "e2e_editor": "Editor",
    "e2e_reviewer": "Reviewer",
    "e2e_source": "Source Manager",
    "e2e_support": "Support",
    "e2e_plain": None,
}


def cleanup():
    created = json.loads(CREATED.read_text()) if CREATED.exists() else {}
    User.objects.filter(username__startswith="e2e_").delete()
    Conference.objects.filter(title_fa__startswith="E2E-").delete()
    Opportunity.objects.filter(slug__startswith="e2e-import-").delete()
    if created.get("batches"):
        ImportBatch.objects.filter(id__in=created["batches"]).delete()
    if created.get("corrections"):
        CorrectionRequest.objects.filter(tracking_id__in=created["corrections"]).delete()
    for path in (CREATED, SEED):
        if path.exists():
            path.unlink()


if len(sys.argv) < 2 or sys.argv[1] not in {"seed", "cleanup"}:
    raise SystemExit("pass seed or cleanup")
if sys.argv[1] == "cleanup":
    cleanup()
    print("R14 E2E cleanup done")
    raise SystemExit(0)

cleanup()
for username, role in ROLE_USERS.items():
    user = User.objects.create_user(username=username, email=f"{username}@example.org", password=PASSWORD)
    if role:
        user.groups.add(Group.objects.get_or_create(name=role)[0])
reviewer_draft = Conference.objects.create(
    slug="e2e-reviewer-draft",
    title_fa="E2E-Reviewer Draft",
    title_en="E2E Reviewer Draft",
    scope="international",
    attendance_mode="hybrid",
)
SEED.write_text(json.dumps({"password": PASSWORD, "reviewer_conference_id": str(reviewer_draft.pk)}))
print("R14 E2E seed ready")
