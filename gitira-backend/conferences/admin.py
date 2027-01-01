from django.contrib import admin

from .models import Conference, ConferenceDeadlineExtension, ConferenceIndexing, ConferenceRevision


@admin.register(Conference)
class ConferenceAdmin(admin.ModelAdmin):
    list_display = ("title_fa", "title_en", "acronym", "scope", "attendance_mode", "start_date", "publication_status", "version")
    list_filter = ("scope", "attendance_mode", "event_type", "publication_status")
    search_fields = ("title_fa", "title_en", "acronym")


@admin.register(ConferenceIndexing)
class ConferenceIndexingAdmin(admin.ModelAdmin):
    list_display = ("conference", "index_name", "verification_status", "verified_at")
    list_filter = ("index_name", "verification_status")


@admin.register(ConferenceDeadlineExtension)
class ConferenceDeadlineExtensionAdmin(admin.ModelAdmin):
    list_display = ("conference", "field_name", "old_value", "new_value", "extended_by", "created_at")


@admin.register(ConferenceRevision)
class ConferenceRevisionAdmin(admin.ModelAdmin):
    list_display = ("conference", "status", "base_version", "created_at")
    list_filter = ("status",)
