from django.conf import settings
from django.db import models
from django.utils import timezone

from common.choices import (
    AlertEvent,
    AlertFrequency,
    FeedbackType,
    Importance,
    NotificationChannel,
    PersonalStatus,
    ReminderType,
    TaskPriority,
    TaskStatus,
    WatchlistType,
)
from common.models import TimeStampedModel, UUIDModel


class UserOpportunityState(TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="opportunity_states")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", on_delete=models.CASCADE, related_name="user_states"
    )
    is_saved = models.BooleanField(default=False, db_index=True)
    is_compared = models.BooleanField(default=False)
    personal_status = models.CharField(
        max_length=40, choices=PersonalStatus.choices, default=PersonalStatus.SAVED, db_index=True
    )
    personal_notes = models.TextField(blank=True)
    next_action = models.CharField(max_length=300, blank=True)
    internal_deadline = models.DateTimeField(null=True, blank=True)
    user_reported_submission_date = models.DateTimeField(null=True, blank=True)
    user_reported_outcome = models.CharField(max_length=250, blank=True)
    viewed_at = models.DateTimeField(null=True, blank=True)
    last_viewed_at = models.DateTimeField(null=True, blank=True)
    saved_at = models.DateTimeField(null=True, blank=True)
    personal_tags = models.JSONField(default=list, blank=True)

    class Meta:
        unique_together = [("user", "opportunity")]
        ordering = ["-updated_at"]
        indexes = [models.Index(fields=["user", "is_saved"])]

    def __str__(self):
        return f"{self.user_id} -> {self.opportunity_id}"

    def mark_viewed(self, at=None):
        at = at or timezone.now()
        self.viewed_at = self.viewed_at or at
        self.last_viewed_at = at


class UserConferenceState(TimeStampedModel):
    """R08: per-user saved state for a scientific conference."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="conference_states")
    conference = models.ForeignKey(
        "conferences.Conference", on_delete=models.CASCADE, related_name="user_states"
    )
    is_saved = models.BooleanField(default=False, db_index=True)
    personal_status = models.CharField(
        max_length=40, choices=PersonalStatus.choices, default=PersonalStatus.SAVED, db_index=True
    )
    personal_notes = models.TextField(blank=True)
    next_action = models.CharField(max_length=300, blank=True)
    internal_deadline = models.DateTimeField(null=True, blank=True)
    saved_at = models.DateTimeField(null=True, blank=True)
    personal_tags = models.JSONField(default=list, blank=True)

    class Meta:
        unique_together = [("user", "conference")]
        ordering = ["-updated_at"]
        indexes = [models.Index(fields=["user", "is_saved"])]

    def __str__(self):
        return f"{self.user_id} -> conference {self.conference_id}"


class Folder(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="folders")
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    color = models.CharField(max_length=20, blank=True)
    icon = models.CharField(max_length=60, blank=True)

    class Meta:
        unique_together = [("user", "name")]
        ordering = ["name"]

    def __str__(self):
        return self.name


class FolderItem(TimeStampedModel):
    folder = models.ForeignKey(Folder, on_delete=models.CASCADE, related_name="items")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.CASCADE, related_name="folder_items"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.CASCADE, related_name="folder_items"
    )

    class Meta:
        unique_together = [("folder", "opportunity"), ("folder", "conference")]
        ordering = ["-created_at"]


class PersonalNote(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notes")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.CASCADE, related_name="notes"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.CASCADE, related_name="notes"
    )
    title = models.CharField(max_length=250)
    body = models.TextField(blank=True)
    tag = models.CharField(max_length=120, blank=True)
    importance = models.CharField(max_length=20, choices=Importance.choices, default=Importance.NORMAL)
    next_action = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title


class PlannerTask(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tasks")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.SET_NULL, related_name="tasks"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.SET_NULL, related_name="tasks"
    )
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    priority = models.CharField(max_length=20, choices=TaskPriority.choices, default=TaskPriority.NORMAL)
    status = models.CharField(max_length=20, choices=TaskStatus.choices, default=TaskStatus.PENDING, db_index=True)
    due_date = models.DateTimeField(null=True, blank=True, db_index=True)
    reminder_date = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["due_date", "-created_at"]
        indexes = [models.Index(fields=["user", "status"])]

    def __str__(self):
        return self.title


class CalendarEvent(UUIDModel, TimeStampedModel):
    EVENT_KIND_CHOICES = [
        ("official_deadline", "Official Call Deadline"),
        ("personal_deadline", "Personal Deadline"),
        ("research_task", "Research Task"),
        ("personal_reminder", "Personal Reminder"),
        ("internal_university_deadline", "Internal University Deadline"),
        ("conference_deadline", "Conference Deadline"),
        ("conference_event", "Conference Event"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="calendar_events")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.SET_NULL, related_name="calendar_events"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.SET_NULL, related_name="calendar_events"
    )
    task = models.ForeignKey(
        PlannerTask, null=True, blank=True, on_delete=models.SET_NULL, related_name="calendar_events"
    )
    event_kind = models.CharField(max_length=40, choices=EVENT_KIND_CHOICES, db_index=True)
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    start = models.DateTimeField(db_index=True)
    end = models.DateTimeField(null=True, blank=True)
    all_day = models.BooleanField(default=False)
    timezone = models.CharField(max_length=60, default="Asia/Tehran")
    source_event_key = models.CharField(max_length=200, blank=True, db_index=True)

    class Meta:
        ordering = ["start"]
        indexes = [models.Index(fields=["user", "start"])]

    def __str__(self):
        return self.title


class Reminder(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reminders")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.CASCADE, related_name="reminders"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.CASCADE, related_name="reminders"
    )
    calendar_event = models.ForeignKey(
        CalendarEvent, null=True, blank=True, on_delete=models.CASCADE, related_name="reminders"
    )
    reminder_type = models.CharField(max_length=40, choices=ReminderType.choices, default=ReminderType.ONE_WEEK_BEFORE)
    custom_offset_minutes = models.IntegerField(null=True, blank=True)
    remind_at = models.DateTimeField(db_index=True)
    reference_deadline = models.DateTimeField(null=True, blank=True)
    is_manual = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True, db_index=True)
    is_cancelled = models.BooleanField(default=False)
    deduplication_key = models.CharField(max_length=250, blank=True, db_index=True)
    notes = models.TextField(blank=True)
    last_triggered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["remind_at"]
        indexes = [models.Index(fields=["user", "is_active", "remind_at"])]

    def __str__(self):
        return f"reminder {self.id} at {self.remind_at}"


class SavedSearch(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_searches")
    name = models.CharField(max_length=250)
    description = models.TextField(blank=True)
    query = models.CharField(max_length=500, blank=True)
    filters = models.JSONField(default=dict, blank=True)
    collection_type = models.CharField(max_length=60, blank=True)
    sorting = models.CharField(max_length=120, blank=True)
    language = models.CharField(max_length=10, default="fa")
    geographic_scope = models.JSONField(default=dict, blank=True)
    last_executed_at = models.DateTimeField(null=True, blank=True)
    last_result_count = models.PositiveIntegerField(null=True, blank=True)
    alert_settings = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    public_share_token = models.CharField(max_length=64, blank=True, db_index=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.name


class AlertRule(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alert_rules")
    saved_search = models.ForeignKey(
        SavedSearch, null=True, blank=True, on_delete=models.CASCADE, related_name="alert_rules"
    )
    event_types = models.JSONField(default=list, blank=True)
    frequency = models.CharField(max_length=30, choices=AlertFrequency.choices, default=AlertFrequency.DAILY)
    channel = models.CharField(max_length=30, choices=NotificationChannel.choices, default=NotificationChannel.IN_APP)
    language = models.CharField(max_length=10, default="fa")
    is_active = models.BooleanField(default=True, db_index=True)
    last_run_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"alert rule {self.id} ({self.frequency})"


class Notification(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    event_type = models.CharField(max_length=40, choices=AlertEvent.choices, db_index=True)
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.SET_NULL, related_name="notifications"
    )
    saved_search = models.ForeignKey(
        SavedSearch, null=True, blank=True, on_delete=models.SET_NULL, related_name="notifications"
    )
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)
    read_at = models.DateTimeField(null=True, blank=True, db_index=True)
    importance = models.CharField(max_length=20, choices=Importance.choices, default=Importance.NORMAL)
    previous_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)
    action_url = models.CharField(max_length=500, blank=True)
    deduplication_key = models.CharField(max_length=300, db_index=True)

    class Meta:
        ordering = ["-occurred_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "deduplication_key"], name="unique_notification_dedup_per_user"
            )
        ]
        indexes = [models.Index(fields=["user", "read_at"])]

    def __str__(self):
        return self.title


class Watchlist(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="watchlist")
    watch_type = models.CharField(max_length=30, choices=WatchlistType.choices, db_index=True)
    organization = models.ForeignKey(
        "organizations.Organization", null=True, blank=True, on_delete=models.CASCADE, related_name="watchers"
    )
    discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.CASCADE, related_name="watchers"
    )
    country = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.CASCADE, related_name="watchers"
    )
    program = models.ForeignKey(
        "programs.ResearchProgram", null=True, blank=True, on_delete=models.CASCADE, related_name="watchers"
    )
    notify = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user_id} watches {self.watch_type}"


class SearchHistory(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="search_history")
    query = models.CharField(max_length=500)
    filters = models.JSONField(default=dict, blank=True)
    collection_type = models.CharField(max_length=60, blank=True)
    searched_at = models.DateTimeField(default=timezone.now, db_index=True)
    result_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-searched_at"]
        indexes = [models.Index(fields=["user", "-searched_at"])]

    def __str__(self):
        return self.query


class ComparisonState(UUIDModel, TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comparisons")
    opportunities = models.ManyToManyField("opportunities.Opportunity", related_name="comparisons")
    name = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ["-updated_at"]

    def clean(self):
        from django.core.exceptions import ValidationError

        count = self.opportunities.count() if self.pk else 0
        if count > 3:
            raise ValidationError("Comparison supports at most three opportunities.")

    def __str__(self):
        return self.name or f"comparison {self.id}"


class RecommendationFeedback(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="recommendation_feedback")
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", on_delete=models.CASCADE, related_name="recommendation_feedback"
    )
    feedback_type = models.CharField(max_length=30, choices=FeedbackType.choices)
    reason = models.TextField(blank=True)
    excluded_keyword = models.CharField(max_length=200, blank=True)
    excluded_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.SET_NULL, related_name="feedback_exclusions"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "feedback_type"])]

    def __str__(self):
        return f"{self.user_id} - {self.feedback_type}"
