"""Seed and clean up temporary records for the R15 browser smoke run.

Usage:
    pajouhnama-backend/.venv/Scripts/python.exe qa/r15/e2e_setup.py seed
    pajouhnama-backend/.venv/Scripts/python.exe qa/r15/e2e_setup.py cleanup
"""

from __future__ import annotations

import json
import os
import sys
from datetime import timedelta
from pathlib import Path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")
os.environ.setdefault("DB_ENGINE", "sqlite")
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pajouhnama-backend"))

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.utils import timezone  # noqa: E402

from audit.models import AuditLog  # noqa: E402
from conferences.models import Conference  # noqa: E402
from workspace.models import Folder, FolderItem, PersonalNote, PlannerTask, UserConferenceState  # noqa: E402

SEED_FILE = Path(__file__).resolve().parent / "seed.json"
CONF_FA = "R15SearchToken همایش آزمون"
NOTE_PREFIX = "R15 Import"
REASON_MARKER = "R15 smoke cleanup"


def cleanup() -> None:
    Conference.objects.filter(title_fa=CONF_FA).delete()
    PersonalNote.objects.filter(title__startswith=NOTE_PREFIX).delete()
    PlannerTask.objects.filter(title__startswith=NOTE_PREFIX).delete()
    Folder.objects.filter(name__startswith=NOTE_PREFIX).delete()
    UserConferenceState.objects.filter(conference__title_fa=CONF_FA).delete()
    FolderItem.objects.filter(conference__title_fa=CONF_FA).delete()
    for log in AuditLog.objects.filter(action="data_deletion_request"):
        metadata = log.metadata if isinstance(log.metadata, dict) else {}
        if REASON_MARKER in str(metadata.get("reason", "")):
            log.delete()
    if SEED_FILE.exists():
        SEED_FILE.unlink()


def seed() -> None:
    cleanup()
    now = timezone.now()
    conference = Conference.objects.create(
        title_fa=CONF_FA,
        title_en="R15SearchToken Conference",
        acronym="R15S",
        scope="national",
        attendance_mode="in_person",
        publication_status="published",
        published_at=now,
        paper_deadline=now + timedelta(days=20),
        start_date=now + timedelta(days=40),
        end_date=now + timedelta(days=42),
    )
    SEED_FILE.write_text(
        json.dumps({"conference_id": str(conference.id), "test_user": "testuser"}, ensure_ascii=False),
        encoding="utf-8",
    )
    print("R15 smoke seed ready")


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else "seed"
    if action == "cleanup":
        cleanup()
        print("R15 smoke cleanup done")
    elif action == "seed":
        seed()
    else:
        raise SystemExit(f"unknown action: {action}")
