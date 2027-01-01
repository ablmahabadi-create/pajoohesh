from rest_framework import serializers

from common.validators import validate_public_url

from .models import (
    EXTENDABLE_DEADLINE_FIELDS,
    Conference,
    ConferenceDeadlineExtension,
    ConferenceIndexing,
    ConferenceRevision,
)
from .services import deadline_events


class ConferenceIndexingSerializer(serializers.ModelSerializer):
    is_verified = serializers.BooleanField(read_only=True)
    index_display = serializers.CharField(source="get_index_name_display", read_only=True)
    verification_display = serializers.CharField(source="get_verification_status_display", read_only=True)

    class Meta:
        model = ConferenceIndexing
        fields = [
            "id", "conference", "index_name", "other_index_name", "index_display",
            "verification_status", "verification_display", "is_verified",
            "evidence_url", "verified_at", "verified_by", "notes", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "verified_at", "verified_by", "created_at", "updated_at"]


class ConferenceDeadlineExtensionSerializer(serializers.ModelSerializer):
    field_display = serializers.SerializerMethodField()

    class Meta:
        model = ConferenceDeadlineExtension
        fields = ["id", "conference", "field_name", "field_display", "old_value", "new_value", "reason", "extended_by", "created_at"]
        read_only_fields = fields

    def get_field_display(self, obj):
        return dict(
            (name, name.replace("_", " ").title()) for name in EXTENDABLE_DEADLINE_FIELDS
        ).get(obj.field_name, obj.field_name)


class ConferenceRevisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConferenceRevision
        fields = [
            "id", "conference", "payload", "status", "base_version",
            "created_by", "reviewed_by", "review_notes", "reviewed_at",
            "published_at", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "conference", "status", "base_version", "created_by",
            "reviewed_by", "review_notes", "reviewed_at", "published_at",
            "created_at", "updated_at",
        ]


class ConferenceListSerializer(serializers.ModelSerializer):
    paper_acceptance_status = serializers.SerializerMethodField()
    registration_status = serializers.SerializerMethodField()
    event_status = serializers.SerializerMethodField()
    verified_indexes = serializers.SerializerMethodField()
    claimed_indexes = serializers.SerializerMethodField()
    country_name_fa = serializers.CharField(source="country.name_fa", read_only=True)
    country_name_en = serializers.CharField(source="country.name_en", read_only=True)
    country_iso = serializers.CharField(source="country.iso_code", read_only=True)
    discipline_names = serializers.SerializerMethodField()
    organizer_names = serializers.SerializerMethodField()
    title_localized = serializers.SerializerMethodField()

    class Meta:
        model = Conference
        fields = [
            "id", "slug", "title_fa", "title_en", "title_localized", "acronym", "round",
            "event_type", "scope", "attendance_mode", "poster_url", "website_url",
            "country", "country_name_fa", "country_name_en", "country_iso", "city", "venue",
            "start_date", "end_date", "acceptance_start", "abstract_deadline", "paper_deadline",
            "result_announcement", "final_version_deadline",
            "early_registration_deadline", "registration_deadline",
            "is_extended", "paper_acceptance_status", "registration_status", "event_status",
            "verified_indexes", "claimed_indexes", "discipline_names", "organizer_names",
            "scientific_topics", "languages", "last_validated_at", "published_at", "version",
        ]

    def get_paper_acceptance_status(self, obj) -> str:
        return obj.paper_acceptance_status()

    def get_registration_status(self, obj) -> str:
        return obj.registration_status()

    def get_event_status(self, obj) -> str:
        return obj.event_status()

    def get_verified_indexes(self, obj) -> list[str]:
        return obj.verified_index_names

    def get_claimed_indexes(self, obj) -> list[str]:
        return obj.claimed_index_names

    def get_title_localized(self, obj) -> dict:
        return {"fa": obj.title_fa, "en": obj.title_en}

    def get_discipline_names(self, obj) -> list[dict]:
        return [
            {"id": d.id, "code": d.code, "name_fa": d.name_fa, "name_en": d.name_en}
            for d in obj.disciplines.all()
        ]

    def get_organizer_names(self, obj) -> list[dict]:
        return [
            {"id": o.id, "name": o.name, "name_fa": o.name_fa, "name_en": o.name_en}
            for o in obj.organizers.all()
        ]


class ConferenceDetailSerializer(ConferenceListSerializer):
    indexings = ConferenceIndexingSerializer(many=True, read_only=True)
    deadline_extensions = ConferenceDeadlineExtensionSerializer(many=True, read_only=True)
    organizers_detail = serializers.SerializerMethodField()
    sponsors_detail = serializers.SerializerMethodField()
    sources_detail = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()
    primary_source_name = serializers.CharField(source="primary_source.name", read_only=True)

    class Meta(ConferenceListSerializer.Meta):
        fields = ConferenceListSerializer.Meta.fields + [
            "introduction_fa", "introduction_en",
            "submission_conditions_fa", "submission_conditions_en",
            "scientific_topics", "languages", "fees", "contact_information", "files",
            "website_url", "registration_url", "paper_submission_url",
            "organizers", "sponsors", "disciplines", "sources", "primary_source",
            "primary_source_name", "indexings", "deadline_extensions",
            "organizers_detail", "sponsors_detail", "sources_detail", "timeline",
            "review_status", "last_reviewed_at", "publication_status", "created_at", "updated_at",
        ]

    def get_organizers_detail(self, obj) -> list[dict]:
        return [
            {"id": o.id, "name": o.name, "name_fa": o.name_fa, "name_en": o.name_en,
             "official_website": o.official_website, "country_name_fa": o.country.name_fa if o.country_id else "",
             "country_name_en": o.country.name_en if o.country_id else ""}
            for o in obj.organizers.select_related("country")
        ]

    def get_sponsors_detail(self, obj) -> list[dict]:
        return [
            {"id": o.id, "name": o.name, "name_fa": o.name_fa, "name_en": o.name_en,
             "official_website": o.official_website}
            for o in obj.sponsors.all()
        ]

    def get_sources_detail(self, obj) -> list[dict]:
        return [
            {"id": s.id, "name": s.name, "base_url": s.base_url}
            for s in obj.sources.all()
        ]

    def get_timeline(self, obj) -> list[dict]:
        return [
            {"field": entry["field"], "label": entry["label"], "date": entry["date"].isoformat()}
            for entry in deadline_events(obj)
        ]


class ConferenceWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conference
        exclude = ["search_text"]
        read_only_fields = [
            "id", "slug", "created_at", "updated_at", "published_at",
            "publication_status", "review_status", "review_notes", "reviewer_reference",
            "last_reviewed_at", "version", "is_extended",
        ]

    def _validate_url(self, value):
        return validate_public_url(value) if value else value

    validate_poster_url = _validate_url
    validate_website_url = _validate_url
    validate_registration_url = _validate_url
    validate_paper_submission_url = _validate_url

    def validate(self, attrs):
        def current(name):
            return attrs.get(name, getattr(self.instance, name, None))

        start, end = current("start_date"), current("end_date")
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": "The conference cannot end before it starts."})
        start_accept, paper = current("acceptance_start"), current("paper_deadline")
        if start_accept and paper and paper < start_accept:
            raise serializers.ValidationError({"paper_deadline": "The paper deadline cannot be before acceptance opens."})
        early, regular = current("early_registration_deadline"), current("registration_deadline")
        if early and regular and regular < early:
            raise serializers.ValidationError({"registration_deadline": "The registration deadline cannot be before early registration."})
        if not (current("title_fa") or current("title_en")):
            raise serializers.ValidationError({"title_fa": "At least one title (Persian or English) is required."})
        return attrs
