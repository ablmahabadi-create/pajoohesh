from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from uuid import uuid4
from rest_framework.test import APIClient

from opportunities.models import Opportunity
from opportunities.models import OpportunityDiscipline, OpportunityOrganization
from organizations.models import Organization
from disciplines.models import Discipline
from conferences.models import Conference
from .models import (
    AlertRule,
    Folder,
    FolderItem,
    Notification,
    PersonalNote,
    PlannerTask,
    Reminder,
    SavedSearch,
    SearchHistory,
    UserConferenceState,
    UserOpportunityState,
    Watchlist,
)
from .alerts import event_title, run_saved_search_digests
from .notifications import notify_saved_searches_of_event
from .tasks import deliver_due_reminders, scan_upcoming_deadlines
from common.clock import override_now


class SavedSearchNotificationTests(TestCase):
    def test_only_matching_immediate_in_app_alerts_are_sent(self):
        user = get_user_model().objects.create_user(username="reader")
        opportunity = Opportunity.objects.create(slug="alpha", internal_id="alpha", original_title="Alpha research", opportunity_type="open_grant", publication_status="published")
        for query, frequency, channel in [("Alpha", "immediate", "in_app"), ("Beta", "immediate", "in_app"), ("Alpha", "daily", "in_app"), ("Alpha", "immediate", "email")]:
            saved = SavedSearch.objects.create(user=user, name=query, query=query)
            AlertRule.objects.create(user=user, saved_search=saved, event_types=["new_opportunity"], frequency=frequency, channel=channel)
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 1)
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 0)
        self.assertEqual(Notification.objects.count(), 1)


class WorkspaceImportTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="importer")
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.path = "/api/v1/me/import/"
        self.identifier = str(uuid4())
        self.payload = {"version": 1, "notes": [{"id": self.identifier, "title": "Note"}]}

    def test_preview_and_idempotent_import(self):
        response = self.client.post(self.path, self.payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"]["notes"]["would_create"], 1)
        self.assertFalse(PersonalNote.objects.exists())
        self.payload["preview"] = False
        self.assertEqual(self.client.post(self.path, self.payload, format="json").data["results"]["notes"]["created"], 1)
        self.assertEqual(self.client.post(self.path, self.payload, format="json").data["results"]["notes"]["skipped"], 1)
        self.assertEqual(PersonalNote.objects.count(), 1)

    def test_invalid_or_unsupported_data_does_not_create_anything(self):
        self.payload.update({"preview": False, "tasks": [{"id": str(uuid4()), "title": "Task", "unknown": "value"}]})
        self.assertEqual(self.client.post(self.path, self.payload, format="json").status_code, 400)
        self.assertFalse(PersonalNote.objects.exists())

    def test_foreign_identifier_rolls_back_import(self):
        other = get_user_model().objects.create_user(username="other")
        occupied = PersonalNote.objects.create(user=other, title="Private")
        self.payload.update({"preview": False, "notes": [{"id": self.identifier, "title": "New"}, {"id": str(occupied.pk), "title": "Conflict"}]})
        self.assertEqual(self.client.post(self.path, self.payload, format="json").status_code, 400)
        self.assertFalse(PersonalNote.objects.filter(user=self.user).exists())

    def test_only_due_active_uncancelled_reminders_are_delivered_once(self):
        user = get_user_model().objects.create_user(username="reminder-user")
        current = timezone.now()
        due = Reminder.objects.create(user=user, remind_at=current - timedelta(minutes=1))
        Reminder.objects.create(user=user, remind_at=current - timedelta(minutes=1), is_cancelled=True)
        Reminder.objects.create(user=user, remind_at=current - timedelta(minutes=1), is_active=False)
        Reminder.objects.create(user=user, remind_at=current + timedelta(hours=1))
        self.assertEqual(deliver_due_reminders(), 1)
        self.assertEqual(deliver_due_reminders(), 0)
        due.refresh_from_db()
        self.assertIsNotNone(due.last_triggered_at)
        self.assertEqual(Notification.objects.count(), 1)


class ScheduledAlertTests(TestCase):
    def _opportunity(self, **kwargs):
        defaults = {
            "slug": f"opp-{uuid4().hex[:8]}",
            "internal_id": f"opp-{uuid4().hex[:8]}",
            "original_title": "Alpha research grant",
            "opportunity_type": "open_grant",
            "publication_status": "published",
        }
        defaults.update(kwargs)
        return Opportunity.objects.create(**defaults)

    def test_daily_digest_matches_once_and_deduplicates(self):
        user = get_user_model().objects.create_user(username="digest-user")
        saved = SavedSearch.objects.create(user=user, name="Alpha alerts", query="Alpha")
        AlertRule.objects.create(
            user=user,
            saved_search=saved,
            event_types=["new_opportunity"],
            frequency="daily",
            channel="in_app",
            language="fa",
        )
        moment = timezone.now()
        self._opportunity(published_at=moment - timedelta(hours=2))
        with override_now(moment):
            self.assertEqual(run_saved_search_digests("daily"), 1)
            self.assertEqual(run_saved_search_digests("daily"), 0)
        notification = Notification.objects.get()
        self.assertEqual(notification.event_type, "new_opportunity")
        self.assertTrue(notification.title.startswith(event_title("new_opportunity", "fa")))
        self.assertIn(saved.name, notification.title)

    def test_digest_respects_language_selection(self):
        user = get_user_model().objects.create_user(username="english-user")
        saved = SavedSearch.objects.create(user=user, name="Alpha alerts", query="Alpha")
        AlertRule.objects.create(
            user=user,
            saved_search=saved,
            event_types=["new_opportunity"],
            frequency="daily",
            channel="in_app",
            language="en",
        )
        moment = timezone.now()
        self._opportunity(published_at=moment - timedelta(hours=1))
        with override_now(moment):
            run_saved_search_digests("daily")
        self.assertTrue(Notification.objects.get().title.startswith("New research opportunity"))

    def test_digest_frequency_windows(self):
        user = get_user_model().objects.create_user(username="window-user")
        saved = SavedSearch.objects.create(user=user, name="Alpha alerts", query="Alpha")
        AlertRule.objects.create(
            user=user, saved_search=saved, event_types=["new_opportunity"], frequency="daily"
        )
        AlertRule.objects.create(
            user=user, saved_search=saved, event_types=["new_opportunity"], frequency="weekly"
        )
        moment = timezone.now()
        self._opportunity(published_at=moment - timedelta(days=3))
        with override_now(moment):
            self.assertEqual(run_saved_search_digests("daily"), 0)
            self.assertEqual(run_saved_search_digests("weekly"), 1)

    def test_disabled_alert_rule_is_not_notified(self):
        user = get_user_model().objects.create_user(username="paused-user")
        saved = SavedSearch.objects.create(user=user, name="Alpha alerts", query="Alpha")
        AlertRule.objects.create(
            user=user,
            saved_search=saved,
            event_types=["new_opportunity"],
            frequency="immediate",
            is_active=False,
        )
        opportunity = self._opportunity()
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 0)

    def test_watchlist_notified_once_per_event(self):
        user = get_user_model().objects.create_user(username="watcher")
        organization = Organization.objects.create(name="Research Council")
        opportunity = self._opportunity()
        OpportunityOrganization.objects.create(
            opportunity=opportunity, organization=organization, role="funder"
        )
        Watchlist.objects.create(user=user, watch_type="organization", organization=organization)
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 1)
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 0)
        self.assertEqual(Notification.objects.count(), 1)

    def test_watchlist_with_notify_disabled_is_ignored(self):
        user = get_user_model().objects.create_user(username="quiet-watcher")
        discipline = Discipline.objects.create(code="CS", name_fa="علوم رایانه", name_en="Computer Science")
        opportunity = self._opportunity()
        OpportunityDiscipline.objects.create(opportunity=opportunity, discipline=discipline)
        Watchlist.objects.create(
            user=user, watch_type="discipline", discipline=discipline, notify=False
        )
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 0)

    def test_upcoming_deadline_scan_notifies_matching_saved_search_once(self):
        user = get_user_model().objects.create_user(username="deadline-user")
        saved = SavedSearch.objects.create(user=user, name="All deadlines", query="")
        AlertRule.objects.create(
            user=user,
            saved_search=saved,
            event_types=["upcoming_deadline"],
            frequency="immediate",
            channel="in_app",
        )
        moment = timezone.now()
        due = self._opportunity(next_required_deadline=moment + timedelta(days=3))
        self._opportunity(next_required_deadline=moment + timedelta(days=30))
        with override_now(moment):
            self.assertEqual(scan_upcoming_deadlines(7), 1)
            self.assertEqual(scan_upcoming_deadlines(7), 0)
        notification = Notification.objects.get()
        self.assertEqual(notification.opportunity_id, due.pk)
        self.assertEqual(notification.event_type, "upcoming_deadline")


class DataTransferTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="transfer", email="t@example.com")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_json_export_includes_all_personal_sections(self):
        PersonalNote.objects.create(user=self.user, title="My note")
        PlannerTask.objects.create(user=self.user, title="My task")
        Folder.objects.create(user=self.user, name="Favorites")
        SavedSearch.objects.create(user=self.user, name="Search", query="energy")
        response = self.client.get("/api/v1/me/export/")
        self.assertEqual(response.status_code, 200)
        for key in (
            "version", "user", "profile", "preferences", "saved_opportunities", "saved_conferences",
            "folders", "folder_items", "notes", "tasks", "calendar_events", "reminders",
            "saved_searches", "alert_rules", "watchlists", "notifications", "comparison_states",
            "search_history",
        ):
            self.assertIn(key, response.data)
        self.assertEqual(response.data["notes"][0]["title"], "My note")

    def test_export_includes_saved_conferences_and_conference_links(self):
        conference = Conference.objects.create(
            title_fa="همایش آزمون", title_en="Test Conference", publication_status="published"
        )
        UserConferenceState.objects.create(user=self.user, conference=conference, is_saved=True)
        UserConferenceState.objects.create(user=self.user, conference=Conference.objects.create(title_fa="ذخیره‌نشده"), is_saved=False)
        folder = Folder.objects.create(user=self.user, name="Conferences")
        FolderItem.objects.create(folder=folder, conference=conference)
        PersonalNote.objects.create(user=self.user, title="Conference note", conference=conference)
        PlannerTask.objects.create(user=self.user, title="Conference task", conference=conference)
        Reminder.objects.create(
            user=self.user,
            conference=conference,
            remind_at=timezone.now() + timedelta(days=3),
        )
        response = self.client.get("/api/v1/me/export/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["saved_conferences"]), 1)
        self.assertEqual(str(response.data["saved_conferences"][0]["conference"]), str(conference.id))
        self.assertEqual(str(response.data["folder_items"][0]["conference"]), str(conference.id))
        self.assertEqual(str(response.data["notes"][0]["conference"]), str(conference.id))
        self.assertEqual(str(response.data["tasks"][0]["conference"]), str(conference.id))
        self.assertEqual(str(response.data["reminders"][0]["conference"]), str(conference.id))

    def test_import_saved_conferences_and_conference_linked_rows(self):
        conference = Conference.objects.create(
            title_fa="همایش ورودی", title_en="Imported Conference", publication_status="published"
        )
        folder_id = str(uuid4())
        note_id = str(uuid4())
        task_id = str(uuid4())
        payload = {
            "version": 1,
            "preview": True,
            "folders": [{"id": folder_id, "name": "Imported folder"}],
            "notes": [{"id": note_id, "title": "Imported note", "conference": str(conference.id)}],
            "tasks": [{"id": task_id, "title": "Imported task", "conference": str(conference.id)}],
            "saved_conferences": [
                {"conference": str(conference.id), "personal_status": "preparing", "personal_notes": "From export"}
            ],
            "folder_items": [{"folder": folder_id, "conference": str(conference.id)}],
        }
        preview = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.data["results"]["saved_conferences"]["would_create"], 1)
        self.assertEqual(preview.data["results"]["folder_items"]["would_create"], 1)
        self.assertFalse(UserConferenceState.objects.exists())
        self.assertFalse(FolderItem.objects.exists())

        payload["preview"] = False
        applied = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(applied.status_code, 200)
        self.assertEqual(applied.data["results"]["saved_conferences"]["created"], 1)
        self.assertEqual(applied.data["results"]["folder_items"]["created"], 1)
        saved = UserConferenceState.objects.get(user=self.user, conference=conference)
        self.assertTrue(saved.is_saved)
        self.assertEqual(saved.personal_status, "preparing")
        self.assertEqual(PersonalNote.objects.get(user=self.user).conference_id, conference.id)
        self.assertEqual(PlannerTask.objects.get(user=self.user).conference_id, conference.id)
        self.assertEqual(
            FolderItem.objects.get(folder__user=self.user).conference_id, conference.id
        )

        repeated = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(repeated.data["results"]["saved_conferences"]["skipped"], 1)
        self.assertEqual(repeated.data["results"]["folder_items"]["skipped"], 1)

    def test_import_rejects_foreign_folder_and_rolls_back(self):
        other = get_user_model().objects.create_user(username="folder-owner")
        foreign = Folder.objects.create(user=other, name="Private")
        conference = Conference.objects.create(title_fa="همایش", publication_status="published")
        payload = {
            "version": 1,
            "preview": False,
            "notes": [{"id": str(uuid4()), "title": "Should roll back"}],
            "folder_items": [{"folder": str(foreign.id), "conference": str(conference.id)}],
        }
        response = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(PersonalNote.objects.filter(user=self.user).exists())
        self.assertFalse(FolderItem.objects.exists())

    def test_replace_mode_clears_saved_conferences_and_folder_items(self):
        conference = Conference.objects.create(title_fa="همایش", publication_status="published")
        UserConferenceState.objects.create(user=self.user, conference=conference, is_saved=True)
        folder = Folder.objects.create(user=self.user, name="Old folder")
        FolderItem.objects.create(folder=folder, conference=conference)
        payload = {"version": 1, "preview": False, "mode": "replace", "confirm_replace": True}
        response = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(UserConferenceState.objects.exists())
        self.assertFalse(FolderItem.objects.exists())

    def test_csv_export_returns_zip_archive_with_sections(self):
        import io
        import zipfile

        PersonalNote.objects.create(user=self.user, title="CSV note")
        response = self.client.get("/api/v1/me/export/?output=csv")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/zip")
        archive = zipfile.ZipFile(io.BytesIO(response.content))
        self.assertIn("notes.csv", archive.namelist())
        self.assertIn("CSV note", archive.read("notes.csv").decode("utf-8"))

    def test_ics_export_returns_calendar(self):
        response = self.client.get("/api/v1/me/export/?output=ics")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/calendar", response["Content-Type"])

    def test_import_folders_and_reminders_preview_then_apply(self):
        folder_id = str(uuid4())
        reminder_id = str(uuid4())
        payload = {
            "version": 1,
            "preview": True,
            "folders": [{"id": folder_id, "name": "Imported"}],
            "reminders": [{"id": reminder_id, "remind_at": "2027-01-01T09:00:00+03:30"}],
        }
        preview = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.data["results"]["folders"]["would_create"], 1)
        self.assertFalse(Folder.objects.exists())

        payload["preview"] = False
        applied = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(applied.status_code, 200)
        self.assertEqual(applied.data["results"]["folders"]["created"], 1)
        self.assertEqual(applied.data["results"]["reminders"]["created"], 1)

    def test_replace_mode_requires_confirmation_and_replaces_data(self):
        PersonalNote.objects.create(user=self.user, title="Old note")
        payload = {
            "version": 1,
            "preview": False,
            "mode": "replace",
            "notes": [{"id": str(uuid4()), "title": "New note"}],
        }
        self.assertEqual(self.client.post("/api/v1/me/import/", payload, format="json").status_code, 400)
        payload["confirm_replace"] = True
        response = self.client.post("/api/v1/me/import/", payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(list(PersonalNote.objects.filter(user=self.user).values_list("title", flat=True)), ["New note"])

    def test_legacy_atlas_preview_and_apply(self):
        first = Opportunity.objects.create(
            slug="legacy-1", internal_id="PN-1", original_title="Legacy one",
            opportunity_type="open_grant", publication_status="published",
        )
        second = Opportunity.objects.create(
            slug="legacy-2", internal_id="PN-2", original_title="Legacy two",
            opportunity_type="open_grant", publication_status="published",
        )
        legacy = {
            "saved": ["PN-1", "PN-2"],
            "compare": ["PN-2"],
            "viewed": ["PN-1"],
            "folders": {"Priority": ["PN-1"]},
            "reminders": {"PN-1": "2027-02-01"},
            "watches": [{"name": "Energy watch", "query": {"q": "energy"}, "event": "new", "period": "daily"}],
            "recent": ["energy"],
        }
        preview = self.client.post(
            "/api/v1/me/import/legacy/", {"data": legacy, "preview": True}, format="json"
        )
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(preview.data["results"]["saved_opportunities"]["would_create"], 2)
        self.assertFalse(UserOpportunityState.objects.exists())

        applied = self.client.post(
            "/api/v1/me/import/legacy/", {"data": legacy, "preview": False}, format="json"
        )
        self.assertEqual(applied.status_code, 200)
        self.assertEqual(UserOpportunityState.objects.filter(user=self.user, is_saved=True).count(), 2)
        self.assertTrue(UserOpportunityState.objects.get(user=self.user, opportunity=second).is_compared)
        self.assertEqual(FolderItem.objects.filter(folder__user=self.user).count(), 1)
        self.assertEqual(Reminder.objects.filter(user=self.user, is_manual=True).count(), 1)
        self.assertEqual(SavedSearch.objects.filter(user=self.user, name="Energy watch").count(), 1)
        self.assertEqual(AlertRule.objects.filter(user=self.user, saved_search__name="Energy watch").count(), 1)
        self.assertEqual(SearchHistory.objects.filter(user=self.user).count(), 1)

    def test_legacy_import_reports_unknown_opportunity_ids(self):
        response = self.client.post(
            "/api/v1/me/import/legacy/",
            {"data": {"saved": ["PN-UNKNOWN"]}, "preview": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["errors"][0]["id"], "PN-UNKNOWN")
