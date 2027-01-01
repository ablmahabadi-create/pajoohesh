from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from common.choices import PublicationStatus
from geography.models import Country
from organizations.models import Organization
from workspace.models import CalendarEvent, Folder, FolderItem, PersonalNote, PlannerTask, Reminder, UserConferenceState

from .models import Conference, ConferenceDeadlineExtension, ConferenceIndexing
from .services import extend_deadline

User = get_user_model()


def make_conf(**overrides):
    now = timezone.now()
    defaults = {
        "title_fa": "همایش ملی پژوهش",
        "title_en": "National Research Conference",
        "acronym": "NRC",
        "scope": "national",
        "attendance_mode": "in_person",
        "publication_status": "published",
        "published_at": now,
        "acceptance_start": now - timedelta(days=10),
        "paper_deadline": now + timedelta(days=20),
        "registration_deadline": now + timedelta(days=30),
        "start_date": now + timedelta(days=40),
        "end_date": now + timedelta(days=42),
    }
    defaults.update(overrides)
    return Conference.objects.create(**defaults)


class ConferencePublicAPITests(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.country = Country.objects.create(iso_code="IR", iso3_code="IRN", name_fa="ایران", name_en="Iran")
        self.org = Organization.objects.create(name="Tehran University", name_fa="دانشگاه تهران", name_en="Tehran University")
        self.national = make_conf(poster_url="https://example.org/poster.jpg")
        self.national.country = self.country
        self.national.organizers.add(self.org)
        self.national.save()
        self.international = make_conf(
            title_fa="کنفرانس بین‌المللی داده",
            title_en="International Data Conference",
            acronym="IDC",
            scope="international",
            attendance_mode="online",
            acceptance_start=self.now - timedelta(days=2),
            paper_deadline=self.now + timedelta(days=5),
            start_date=self.now + timedelta(days=60),
            end_date=self.now + timedelta(days=61),
        )
        self.expired = make_conf(
            title_fa="همایش گذشته",
            title_en="Past Conference",
            acronym="PST",
            scope="international",
            acceptance_start=self.now - timedelta(days=90),
            paper_deadline=self.now - timedelta(days=60),
            registration_deadline=self.now - timedelta(days=50),
            start_date=self.now - timedelta(days=30),
            end_date=self.now - timedelta(days=28),
        )
        self.draft = make_conf(title_fa="پیش‌نویس", title_en="Draft Conference", publication_status="draft", published_at=None)
        self.client = APIClient()

    def test_only_published_conferences_are_public(self):
        response = self.client.get("/api/v1/conferences/")
        self.assertEqual(response.status_code, 200)
        ids = {row["id"] for row in response.data["results"]}
        self.assertIn(str(self.national.id), ids)
        self.assertNotIn(str(self.draft.id), ids)
        self.assertEqual(response.data["count"], 3)

    def test_draft_detail_is_404(self):
        response = self.client.get(f"/api/v1/conferences/{self.draft.id}/")
        self.assertEqual(response.status_code, 404)
        published = self.client.get(f"/api/v1/conferences/{self.national.id}/")
        self.assertEqual(published.status_code, 200)
        self.assertEqual(published.data["acronym"], "NRC")

    def test_filters_by_scope_mode_country_organization(self):
        national = self.client.get("/api/v1/conferences/?scope=national").data["results"]
        self.assertEqual([row["id"] for row in national], [str(self.national.id)])
        online = self.client.get("/api/v1/conferences/?attendance_mode=online").data["results"]
        self.assertEqual([row["id"] for row in online], [str(self.international.id)])
        by_country = self.client.get("/api/v1/conferences/?country=IR").data["results"]
        self.assertEqual([row["id"] for row in by_country], [str(self.national.id)])
        by_org = self.client.get(f"/api/v1/conferences/?organization={self.org.id}").data["results"]
        self.assertEqual([row["id"] for row in by_org], [str(self.national.id)])

    def test_collections_open_closing_upcoming_archive(self):
        open_paper = self.client.get("/api/v1/conferences/?collection=open_paper").data["results"]
        self.assertEqual({row["acronym"] for row in open_paper}, {"NRC", "IDC"})
        closing = self.client.get("/api/v1/conferences/?collection=closing_soon").data["results"]
        self.assertEqual([row["acronym"] for row in closing], ["IDC"])
        upcoming = self.client.get("/api/v1/conferences/?collection=upcoming").data["results"]
        self.assertEqual({row["acronym"] for row in upcoming}, {"NRC", "IDC"})
        archive = self.client.get("/api/v1/conferences/?collection=archive").data["results"]
        self.assertEqual([row["acronym"] for row in archive], ["PST"])
        accepting = self.client.get("/api/v1/conferences/?accepting=papers").data["results"]
        self.assertEqual({row["acronym"] for row in accepting}, {"NRC", "IDC"})

    def test_paper_registration_and_event_status_are_independent(self):
        # Paper acceptance is open, registration deadline is in the future, event is upcoming.
        self.assertEqual(self.national.paper_acceptance_status(), "open")
        self.assertEqual(self.national.registration_status(), "open")
        self.assertEqual(self.national.event_status(), "upcoming")
        # Expired paper but event is still going: paper and registration are closed, event ongoing.
        ongoing = make_conf(
            acceptance_start=self.now - timedelta(days=40),
            paper_deadline=self.now - timedelta(days=5),
            registration_deadline=self.now - timedelta(days=2),
            start_date=self.now - timedelta(days=1),
            end_date=self.now + timedelta(days=1),
        )
        self.assertEqual(ongoing.paper_acceptance_status(), "closed")
        self.assertEqual(ongoing.registration_status(), "closed")
        self.assertEqual(ongoing.event_status(), "ongoing")
        # Future acceptance and future event.
        upcoming = make_conf(
            acceptance_start=self.now + timedelta(days=3),
            paper_deadline=self.now + timedelta(days=10),
            start_date=self.now + timedelta(days=30),
            end_date=self.now + timedelta(days=32),
        )
        self.assertEqual(upcoming.paper_acceptance_status(), "upcoming")
        self.assertEqual(upcoming.event_status(), "upcoming")

    def test_ordering_and_search(self):
        search = self.client.get("/api/v1/conferences/?search=International").data["results"]
        self.assertEqual([row["acronym"] for row in search], ["IDC"])
        ordered = self.client.get("/api/v1/conferences/?ordering=-start_date").data["results"]
        self.assertEqual(ordered[0]["acronym"], "IDC")

    def test_facets_endpoint(self):
        response = self.client.get("/api/v1/conferences/facets/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 3)
        self.assertIn("scope", response.data["facets"])

    def test_calendar_endpoint_lists_deadlines_in_month(self):
        start = (self.now - timedelta(days=1)).date().isoformat()
        end = (self.now + timedelta(days=65)).date().isoformat()
        response = self.client.get(f"/api/v1/conferences/calendar/?start={start}T00:00:00&end={end}T00:00:00")
        self.assertEqual(response.status_code, 200)
        kinds = {(row["acronym"], row["kind"]) for row in response.data["results"]}
        self.assertIn(("NRC", "start_date"), kinds)
        self.assertIn(("NRC", "paper_deadline"), kinds)
        self.assertTrue(all(row["conference_id"] != str(self.draft.id) for row in response.data["results"]))
        bad = self.client.get("/api/v1/conferences/calendar/?month=bad")
        self.assertEqual(bad.status_code, 400)

    def test_ics_export_is_valid_calendar(self):
        response = self.client.get(f"/api/v1/conferences/{self.national.id}/ics/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/calendar", response["Content-Type"])
        body = response.content.decode()
        self.assertTrue(body.startswith("BEGIN:VCALENDAR"))
        self.assertIn("NRC: Paper deadline", body)
        self.assertIn("END:VCALENDAR", body)

    def test_search_endpoint_includes_published_conferences_only(self):
        response = self.client.get("/api/v1/search/?q=International")
        self.assertEqual(response.status_code, 200)
        hits = response.data["results"]
        types = {hit["record_type"] for hit in hits}
        self.assertIn("conference", types)
        ids = {hit["id"] for hit in hits if hit["record_type"] == "conference"}
        self.assertIn(str(self.international.id), ids)
        self.assertNotIn(str(self.draft.id), ids)
        only_conf = self.client.get("/api/v1/search/?q=Conference&collection_type=conferences").data["results"]
        self.assertTrue(all(hit["record_type"] == "conference" for hit in only_conf))

    def test_correction_report_can_target_conference(self):
        response = self.client.post(
            "/api/v1/corrections/",
            {
                "conference": str(self.national.id),
                "report_type": "wrong_deadline",
                "description": "The deadline changed.",
                "consent": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(str(response.data["conference"]), str(self.national.id))


class ConferenceEditorialWorkflowTests(TestCase):
    def setUp(self):
        self.editor = User.objects.create_user(username="editor")
        self.editor.groups.add(Group.objects.get_or_create(name="Editor")[0])
        self.reviewer = User.objects.create_user(username="reviewer")
        self.reviewer.groups.add(Group.objects.get_or_create(name="Reviewer")[0])
        self.plain = User.objects.create_user(username="plain")
        self.client = APIClient()
        self.base = "/api/v1/editorial/conferences/"

    def _payload(self, **extra):
        data = {
            "title_fa": "همایش آزمایشی",
            "title_en": "Test Conference",
            "acronym": "TC",
            "scope": "international",
            "attendance_mode": "hybrid",
        }
        data.update(extra)
        return data

    def test_anonymous_and_plain_user_cannot_access_editorial(self):
        self.assertEqual(self.client.get(self.base).status_code, 401)
        self.client.force_authenticate(self.plain)
        self.assertEqual(self.client.get(self.base).status_code, 403)
        self.assertEqual(self.client.post(self.base, self._payload(), format="json").status_code, 403)

    def test_draft_review_publish_workflow(self):
        self.client.force_authenticate(self.editor)
        created = self.client.post(self.base, self._payload(), format="json")
        self.assertEqual(created.status_code, 201)
        conference_id = created.data["id"]
        # Publish requires a completed review.
        self.assertEqual(self.client.post(f"{self.base}{conference_id}/publish/", {}, format="json").status_code, 400)
        # A plain user cannot review.
        self.client.force_authenticate(self.plain)
        self.assertEqual(self.client.post(f"{self.base}{conference_id}/review/", {"review_status": "approved"}, format="json").status_code, 403)
        self.client.force_authenticate(self.reviewer)
        reviewed = self.client.post(f"{self.base}{conference_id}/review/", {"review_status": "approved"}, format="json")
        self.assertEqual(reviewed.status_code, 200)
        self.client.force_authenticate(self.editor)
        published = self.client.post(f"{self.base}{conference_id}/publish/", {}, format="json")
        self.assertEqual(published.status_code, 200)
        self.assertEqual(published.data["version"], 3)
        self.assertEqual(Conference.objects.get(pk=conference_id).publication_status, PublicationStatus.PUBLISHED)
        self.assertEqual(self.client.get("/api/v1/conferences/").data["count"], 1)

    def test_published_cannot_be_edited_directly_but_revision_can(self):
        conference = make_conf(publication_status="published")
        self.client.force_authenticate(self.editor)
        url = f"{self.base}{conference.id}/"
        blocked = self.client.patch(url, {"title_en": "Changed"}, format="json")
        self.assertEqual(blocked.status_code, 400)
        revision = self.client.post(url + "revisions/", {"payload": {"title_en": "Changed via revision"}}, format="json")
        self.assertEqual(revision.status_code, 201)
        rev_id = revision.data["id"]
        self.client.force_authenticate(self.reviewer)
        self.client.post(url + f"revisions/{rev_id}/review/", {"review_status": "approved"}, format="json")
        self.client.force_authenticate(self.editor)
        published = self.client.post(url + f"revisions/{rev_id}/publish/", {}, format="json")
        self.assertEqual(published.status_code, 200)
        conference.refresh_from_db()
        self.assertEqual(conference.title_en, "Changed via revision")

    def test_archive_hides_conference_from_public(self):
        conference = make_conf()
        self.client.force_authenticate(self.editor)
        response = self.client.post(f"{self.base}{conference.id}/archive/", {}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/v1/conferences/").data["count"], 0)

    def test_extend_deadline_logs_history_and_marks_extended(self):
        conference = make_conf(paper_deadline=timezone.now() + timedelta(days=5))
        self.client.force_authenticate(self.editor)
        new_value = (timezone.now() + timedelta(days=15)).isoformat()
        response = self.client.post(
            f"{self.base}{conference.id}/extend-deadline/",
            {"field_name": "paper_deadline", "new_value": new_value, "reason": "Organizer request"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["field_name"], "paper_deadline")
        conference.refresh_from_db()
        self.assertTrue(conference.is_extended)
        self.assertEqual(ConferenceDeadlineExtension.objects.filter(conference=conference).count(), 1)
        history = self.client.get(f"{self.base}{conference.id}/").data["deadline_extensions"]
        self.assertEqual(len(history), 1)

    def test_extend_deadline_rejects_earlier_or_invalid_field(self):
        conference = make_conf(paper_deadline=timezone.now() + timedelta(days=5))
        earlier = timezone.now() + timedelta(days=1)
        with self.assertRaises(Exception):
            extend_deadline(conference, "paper_deadline", earlier, actor=self.editor)
        with self.assertRaises(Exception):
            extend_deadline(conference, "title_en", timezone.now() + timedelta(days=10), actor=self.editor)
        self.assertEqual(ConferenceDeadlineExtension.objects.count(), 0)

    def test_read_only_publication_status_rejected_in_write(self):
        self.client.force_authenticate(self.editor)
        response = self.client.post(self.base, self._payload(publication_status="published"), format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["publication_status"], "draft")


class ConferenceIndexingTests(TestCase):
    def setUp(self):
        self.editor = User.objects.create_user(username="editor")
        self.editor.groups.add(Group.objects.get_or_create(name="Editor")[0])
        self.reviewer = User.objects.create_user(username="reviewer")
        self.reviewer.groups.add(Group.objects.get_or_create(name="Reviewer")[0])
        self.client = APIClient()

    def test_claim_is_separate_from_verified_and_requires_evidence(self):
        conference = make_conf()
        self.client.force_authenticate(self.editor)
        claim = self.client.post(
            "/api/v1/editorial/conference-indexings/",
            {"conference": str(conference.id), "index_name": "scopus", "verification_status": "organizer_claim"},
            format="json",
        )
        self.assertEqual(claim.status_code, 201)
        self.assertFalse(claim.data["is_verified"])
        self.assertEqual(claim.data["verification_status"], "organizer_claim")
        # Public list exposes claim and verified buckets separately.
        public = self.client.get(f"/api/v1/conferences/{conference.id}/").data
        self.assertEqual(public["claimed_indexes"], ["scopus"])
        self.assertEqual(public["verified_indexes"], [])
        # Independent verification without evidence is rejected.
        bad = self.client.post(
            f"/api/v1/editorial/conference-indexings/{claim.data['id']}/verify/",
            {"verification_status": "independently_verified"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        # Reviewer verifies with evidence.
        self.client.force_authenticate(self.reviewer)
        verified = self.client.post(
            f"/api/v1/editorial/conference-indexings/{claim.data['id']}/verify/",
            {"verification_status": "independently_verified", "evidence_url": "https://example.org/evidence"},
            format="json",
        )
        self.assertEqual(verified.status_code, 200)
        self.assertTrue(verified.data["is_verified"])
        self.client.force_authenticate(self.editor)
        filtered = self.client.get("/api/v1/conferences/?verified_index=true").data["results"]
        self.assertEqual([row["id"] for row in filtered], [str(conference.id)])


class ConferenceWorkspaceIntegrationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="researcher", password="StrongPass12345")
        self.other = User.objects.create_user(username="other", password="StrongPass12345")
        self.conference = make_conf()
        self.client = APIClient()

    def test_requires_authentication(self):
        self.assertEqual(self.client.get("/api/v1/me/saved-conferences/").status_code, 401)

    def test_save_conference_and_workspace_links(self):
        self.client.force_authenticate(self.user)
        saved = self.client.post(
            "/api/v1/me/saved-conferences/",
            {"conference": str(self.conference.id), "personal_status": "saved"},
            format="json",
        )
        self.assertEqual(saved.status_code, 201)
        self.assertTrue(saved.data["is_saved"])
        self.assertEqual(UserConferenceState.objects.filter(user=self.user, is_saved=True).count(), 1)
        # Saving the same conference again does not duplicate the row.
        self.client.post("/api/v1/me/saved-conferences/", {"conference": str(self.conference.id)}, format="json")
        self.assertEqual(UserConferenceState.objects.filter(user=self.user, conference=self.conference).count(), 1)
        # Another user does not see it.
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get("/api/v1/me/saved-conferences/").data["count"], 0)

        self.client.force_authenticate(self.user)
        folder = Folder.objects.create(user=self.user, name="Conferences")
        item = self.client.post(
            "/api/v1/me/folder-items/",
            {"folder": str(folder.id), "conference": str(self.conference.id)},
            format="json",
        )
        self.assertEqual(item.status_code, 201)
        self.assertEqual(FolderItem.objects.get(pk=item.data["id"]).conference_id, self.conference.id)
        bad_item = self.client.post(
            "/api/v1/me/folder-items/", {"folder": str(folder.id)}, format="json"
        )
        self.assertEqual(bad_item.status_code, 400)

        task = self.client.post(
            "/api/v1/me/tasks/",
            {"title": "Prepare abstract", "conference": str(self.conference.id)},
            format="json",
        )
        self.assertEqual(task.status_code, 201)
        self.assertEqual(PlannerTask.objects.get(pk=task.data["id"]).conference_id, self.conference.id)

        note = self.client.post(
            "/api/v1/me/notes/",
            {"title": "Conference note", "conference": str(self.conference.id)},
            format="json",
        )
        self.assertEqual(note.status_code, 201)
        self.assertEqual(PersonalNote.objects.get(pk=note.data["id"]).conference_id, self.conference.id)

        event = self.client.post(
            "/api/v1/me/calendar/",
            {
                "event_kind": "conference_deadline",
                "title": "Paper deadline",
                "start": (timezone.now() + timedelta(days=3)).isoformat(),
                "conference": str(self.conference.id),
            },
            format="json",
        )
        self.assertEqual(event.status_code, 201)
        self.assertEqual(CalendarEvent.objects.get(pk=event.data["id"]).conference_id, self.conference.id)

        reminder = self.client.post(
            "/api/v1/me/reminders/",
            {
                "remind_at": (timezone.now() + timedelta(days=2)).isoformat(),
                "reminder_type": "one_week_before",
                "conference": str(self.conference.id),
            },
            format="json",
        )
        self.assertEqual(reminder.status_code, 201)
        self.assertEqual(Reminder.objects.get(pk=reminder.data["id"]).conference_id, self.conference.id)

        ics = self.client.get("/api/v1/me/calendar/export/")
        self.assertEqual(ics.status_code, 200)
        self.assertIn("Paper deadline", ics.content.decode())
