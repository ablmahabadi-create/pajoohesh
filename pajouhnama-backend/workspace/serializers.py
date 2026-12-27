from rest_framework import serializers

from conferences.models import Conference
from opportunities.models import Opportunity

from .models import (
    AlertRule,
    CalendarEvent,
    ComparisonState,
    Folder,
    FolderItem,
    Notification,
    PersonalNote,
    PlannerTask,
    RecommendationFeedback,
    Reminder,
    SavedSearch,
    SearchHistory,
    UserConferenceState,
    UserOpportunityState,
    Watchlist,
)


class UserOpportunityStateSerializer(serializers.ModelSerializer):
    opportunity_title = serializers.CharField(source="opportunity.original_title", read_only=True)

    class Meta:
        model = UserOpportunityState
        fields = "__all__"
        read_only_fields = ["user", "viewed_at", "last_viewed_at", "saved_at"]


class UserConferenceStateSerializer(serializers.ModelSerializer):
    conference_title = serializers.CharField(source="conference.title_fa", read_only=True)
    conference_title_fa = serializers.CharField(source="conference.title_fa", read_only=True)
    conference_title_en = serializers.CharField(source="conference.title_en", read_only=True)
    conference_slug = serializers.CharField(source="conference.slug", read_only=True)

    class Meta:
        model = UserConferenceState
        fields = "__all__"
        read_only_fields = ["user", "saved_at"]


class FolderSerializer(serializers.ModelSerializer):
    item_count = serializers.IntegerField(source="items.count", read_only=True)

    class Meta:
        model = Folder
        fields = ["id", "name", "description", "color", "icon", "created_at", "updated_at", "item_count"]
        read_only_fields = ["created_at", "updated_at"]


class FolderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FolderItem
        fields = ["id", "folder", "opportunity", "conference", "created_at"]
        read_only_fields = ["created_at"]

    def validate_folder(self, value):
        if value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid folder.")
        return value

    def validate(self, attrs):
        opportunity = attrs.get("opportunity", getattr(self.instance, "opportunity", None))
        conference = attrs.get("conference", getattr(self.instance, "conference", None))
        if not opportunity and not conference:
            raise serializers.ValidationError("Provide either an opportunity or a conference.")
        if opportunity and conference:
            raise serializers.ValidationError("Provide only one of opportunity or conference.")
        return attrs


class PersonalNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PersonalNote
        fields = "__all__"
        read_only_fields = ["user"]


class PlannerTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlannerTask
        fields = "__all__"
        read_only_fields = ["user", "completed_at"]


class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = "__all__"
        read_only_fields = ["user"]

    def validate_task(self, value):
        if value and value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid task.")
        return value


class ReminderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reminder
        fields = "__all__"
        read_only_fields = ["user", "last_triggered_at"]

    def validate(self, attrs):
        opportunity = attrs.get("opportunity", getattr(self.instance, "opportunity", None))
        conference = attrs.get("conference", getattr(self.instance, "conference", None))
        if opportunity and conference:
            raise serializers.ValidationError("Link a reminder to either an opportunity or a conference, not both.")
        return attrs

    def validate_calendar_event(self, value):
        if value and value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid calendar event.")
        return value


class SavedSearchSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedSearch
        fields = "__all__"
        read_only_fields = ["user", "last_executed_at", "last_result_count", "public_share_token"]


class AlertRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertRule
        fields = "__all__"
        read_only_fields = ["user", "last_run_at"]

    def validate_saved_search(self, value):
        if value and value.user_id != self.context["request"].user.id:
            raise serializers.ValidationError("Invalid saved search.")
        return value


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"
        read_only_fields = ["user", "title", "description", "event_type", "opportunity", "saved_search", "occurred_at", "importance", "previous_value", "new_value", "action_url", "deduplication_key"]


class WatchlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Watchlist
        fields = "__all__"
        read_only_fields = ["user"]

    def validate(self, attrs):
        watch_type = attrs.get("watch_type") or getattr(self.instance, "watch_type", None)
        field_for_type = {
            "organization": "organization",
            "discipline": "discipline",
            "country": "country",
            "program": "program",
        }
        field_name = field_for_type.get(watch_type)
        if field_name and not attrs.get(field_name):
            raise serializers.ValidationError({field_name: "This target is required for the selected watch type."})
        return attrs


class SearchHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SearchHistory
        fields = "__all__"
        read_only_fields = ["user"]


class ComparisonStateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComparisonState
        fields = "__all__"
        read_only_fields = ["user"]

    def validate_opportunities(self, value):
        if len(value) > 3:
            raise serializers.ValidationError("A comparison supports at most three opportunities.")
        return value


class RecommendationFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecommendationFeedback
        fields = "__all__"
        read_only_fields = ["user", "created_at"]


class StrictImportSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, dict):
            unknown = set(data) - set(self.fields)
            if unknown:
                raise serializers.ValidationError({"unsupported_fields": sorted(unknown)})
        return super().to_internal_value(data)


class ImportNoteSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    title = serializers.CharField(max_length=250)
    body = serializers.CharField(required=False, allow_blank=True)
    tag = serializers.CharField(max_length=120, required=False, allow_blank=True)
    importance = serializers.CharField(required=False, allow_blank=True)
    next_action = serializers.CharField(required=False, allow_blank=True, max_length=300)
    conference = serializers.PrimaryKeyRelatedField(
        queryset=Conference.objects.all(),
        required=False,
        allow_null=True,
    )


class ImportTaskSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    title = serializers.CharField(max_length=300)
    description = serializers.CharField(required=False, allow_blank=True)
    due_date = serializers.DateTimeField(required=False, allow_null=True)
    priority = serializers.CharField(required=False, allow_blank=True)
    status = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    reminder_date = serializers.DateTimeField(required=False, allow_null=True)
    conference = serializers.PrimaryKeyRelatedField(
        queryset=Conference.objects.all(),
        required=False,
        allow_null=True,
    )


class ImportSavedSearchSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    name = serializers.CharField(max_length=250)
    query = serializers.CharField(max_length=500, required=False, allow_blank=True)
    filters = serializers.DictField(required=False)
    description = serializers.CharField(required=False, allow_blank=True)
    collection_type = serializers.CharField(required=False, allow_blank=True)
    sorting = serializers.CharField(required=False, allow_blank=True)
    language = serializers.CharField(required=False, allow_blank=True)


class ImportFolderSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    name = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True)
    color = serializers.CharField(required=False, allow_blank=True)
    icon = serializers.CharField(required=False, allow_blank=True)


class ImportReminderSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    remind_at = serializers.DateTimeField()
    notes = serializers.CharField(required=False, allow_blank=True)
    reminder_type = serializers.CharField(required=False, allow_blank=True)
    is_manual = serializers.BooleanField(required=False)
    is_active = serializers.BooleanField(required=False)
    opportunity = serializers.PrimaryKeyRelatedField(
        queryset=Opportunity.objects.all(),
        required=False,
        allow_null=True,
    )
    conference = serializers.PrimaryKeyRelatedField(
        queryset=Conference.objects.all(),
        required=False,
        allow_null=True,
    )


class ImportCalendarEventSerializer(StrictImportSerializer):
    id = serializers.UUIDField()
    event_kind = serializers.CharField(max_length=40)
    title = serializers.CharField(max_length=300)
    start = serializers.DateTimeField()
    end = serializers.DateTimeField(required=False, allow_null=True)
    all_day = serializers.BooleanField(required=False)
    timezone = serializers.CharField(required=False, allow_blank=True)
    description = serializers.CharField(required=False, allow_blank=True)
    opportunity = serializers.PrimaryKeyRelatedField(
        queryset=Opportunity.objects.all(),
        required=False,
        allow_null=True,
    )
    conference = serializers.PrimaryKeyRelatedField(
        queryset=Conference.objects.all(),
        required=False,
        allow_null=True,
    )


class ImportSavedConferenceSerializer(StrictImportSerializer):
    conference = serializers.PrimaryKeyRelatedField(queryset=Conference.objects.all())
    personal_status = serializers.CharField(required=False, allow_blank=True)
    personal_notes = serializers.CharField(required=False, allow_blank=True)
    next_action = serializers.CharField(required=False, allow_blank=True, max_length=300)
    internal_deadline = serializers.DateTimeField(required=False, allow_null=True)
    personal_tags = serializers.ListField(child=serializers.CharField(), required=False)


class ImportFolderItemSerializer(StrictImportSerializer):
    folder = serializers.UUIDField()
    opportunity = serializers.PrimaryKeyRelatedField(
        queryset=Opportunity.objects.all(),
        required=False,
        allow_null=True,
    )
    conference = serializers.PrimaryKeyRelatedField(
        queryset=Conference.objects.all(),
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        opportunity = attrs.get("opportunity")
        conference = attrs.get("conference")
        if not opportunity and not conference:
            raise serializers.ValidationError("Provide either an opportunity or a conference.")
        if opportunity and conference:
            raise serializers.ValidationError("Provide only one of opportunity or conference.")
        return attrs


class WorkspaceImportSerializer(serializers.Serializer):
    version = serializers.ChoiceField(choices=[1])
    preview = serializers.BooleanField(default=True)
    mode = serializers.ChoiceField(choices=["merge", "replace"], default="merge")
    confirm_replace = serializers.BooleanField(default=False)
    notes = ImportNoteSerializer(many=True, required=False, max_length=1000)
    tasks = ImportTaskSerializer(many=True, required=False, max_length=1000)
    saved_searches = ImportSavedSearchSerializer(many=True, required=False, max_length=1000)
    folders = ImportFolderSerializer(many=True, required=False, max_length=1000)
    reminders = ImportReminderSerializer(many=True, required=False, max_length=1000)
    calendar_events = ImportCalendarEventSerializer(many=True, required=False, max_length=1000)
    saved_conferences = ImportSavedConferenceSerializer(many=True, required=False, max_length=1000)
    folder_items = ImportFolderItemSerializer(many=True, required=False, max_length=1000)

    def validate(self, attrs):
        unknown = set(self.initial_data) - set(self.fields)
        if unknown:
            raise serializers.ValidationError({"unsupported_fields": sorted(unknown)})
        for section in (
            "notes", "tasks", "saved_searches", "folders", "reminders", "calendar_events",
        ):
            identifiers = [item["id"] for item in attrs.get(section, [])]
            if len(identifiers) != len(set(identifiers)):
                raise serializers.ValidationError({section: "Duplicate IDs in import."})
        return attrs
