import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

from common.choices import AcademicDegree, ApplicantType, CareerStage, SupportType
from common.models import TimeStampedModel


class RoleMetadata(models.Model):
    group = models.OneToOneField("auth.Group", on_delete=models.CASCADE, related_name="gitira_role_metadata")
    protected = models.BooleanField(default=False)
    version = models.PositiveIntegerField(default=1)
    description = models.CharField(max_length=2000, blank=True, default="")
    display_name = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")


class RoleAssignment(models.Model):
    """Temporal, scoped membership of a user in a role Group.

    Group remains the role definition (permissions, metadata). This table is
    the membership source during cutover: a row is active only between
    ``starts_at`` (inclusive) and ``ends_at`` (exclusive), and only while
    ``revoked_at`` is null.
    """

    class Scope(models.TextChoices):
        GLOBAL = "global", "Global"
        ORGANIZATION = "organization", "Organization"

    source = models.CharField(max_length=20, default="api", db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="role_assignments",
    )
    role = models.ForeignKey(
        "auth.Group",
        on_delete=models.CASCADE,
        related_name="role_assignments",
    )
    scope = models.CharField(max_length=20, choices=Scope.choices, default=Scope.GLOBAL)
    organization = models.ForeignKey(
        "organizations.Organization",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="role_memberships",
    )
    reason = models.CharField(max_length=500, blank=True)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(null=True, blank=True)
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    revoke_reason = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(scope="global", organization__isnull=True)
                    | Q(scope="organization", organization__isnull=False)
                ),
                name="role_assignment_scope_organization_consistency",
            ),
            models.CheckConstraint(
                condition=Q(ends_at__isnull=True) | Q(ends_at__gt=F("starts_at")),
                name="role_assignment_end_after_start",
            ),
            models.UniqueConstraint(
                fields=["user", "role", "scope", "organization"],
                condition=Q(revoked_at__isnull=True),
                name="unique_active_role_assignment",
            ),
        ]

    def __str__(self):
        return f"{self.user_id}:{self.role_id}:{self.scope}"


class UserProfile(TimeStampedModel):
    """Private researcher profile. Kept fully separate from public records."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    display_name = models.CharField(max_length=200, blank=True)
    profile_image = models.URLField(blank=True)
    academic_title = models.CharField(max_length=150, blank=True)
    academic_degree = models.CharField(
        max_length=40, choices=AcademicDegree.choices, default=AcademicDegree.UNKNOWN
    )
    career_stage = models.CharField(max_length=40, choices=CareerStage.choices, default=CareerStage.UNKNOWN)
    applicant_type = models.CharField(max_length=40, choices=ApplicantType.choices, default=ApplicantType.UNKNOWN)
    institution = models.CharField(max_length=250, blank=True)
    department = models.CharField(max_length=250, blank=True)
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.SET_NULL, related_name="profile_holders"
    )
    sub_disciplines = models.ManyToManyField(
        "disciplines.Discipline", blank=True, related_name="profile_subdiscipline_holders"
    )
    research_interests = models.JSONField(default=list, blank=True)
    preferred_keywords = models.JSONField(default=list, blank=True)
    excluded_keywords = models.JSONField(default=list, blank=True)
    publication_titles = models.JSONField(default=list, blank=True)
    research_description = models.TextField(blank=True)
    residence_country = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.SET_NULL, related_name="profiles_residing"
    )
    nationality = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.SET_NULL, related_name="profiles_nationality"
    )
    preferred_countries = models.ManyToManyField(
        "geography.Country", blank=True, related_name="profiles_preferring"
    )
    execution_countries = models.ManyToManyField("geography.Country", blank=True, related_name="profiles_executing")
    languages = models.JSONField(default=list, blank=True)
    preferred_research_roles = models.JSONField(default=list, blank=True)
    preferred_support_types = models.JSONField(default=list, blank=True)
    preferred_opportunity_types = models.JSONField(default=list, blank=True)
    minimum_funding = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    preferred_currency = models.CharField(max_length=20, blank=True)
    international_collaboration = models.BooleanField(null=True, blank=True)
    host_availability = models.BooleanField(null=True, blank=True)
    institutional_application_capacity = models.BooleanField(null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    phone_number = models.CharField(max_length=20, blank=True, db_index=True)
    phone_verified_at = models.DateTimeField(null=True, blank=True)
    token_version = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.display_name or (self.user.get_username() if self.user_id else "profile")


class UserPreferences(TimeStampedModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="preferences")
    language = models.CharField(max_length=10, default="fa")
    notification_language = models.CharField(max_length=10, default="fa")
    calendar_type = models.CharField(max_length=20, default="jalali")
    timezone = models.CharField(max_length=60, default="Asia/Tehran")
    theme = models.CharField(max_length=20, default="system")
    result_display_settings = models.JSONField(default=dict, blank=True)
    notification_preferences = models.JSONField(default=dict, blank=True)
    recommendation_preferences = models.JSONField(default=dict, blank=True)
    history_enabled = models.BooleanField(default=True)
    saved_search_preferences = models.JSONField(default=dict, blank=True)
    privacy_settings = models.JSONField(default=dict, blank=True)

    class Meta:
        verbose_name_plural = "user preferences"

    def __str__(self):
        return f"preferences for {self.user_id}"


class OTPCode(TimeStampedModel):
    """One-time code for email/SMS authentication and verification (spec §22)."""

    CHANNEL_EMAIL = "email"
    CHANNEL_SMS = "sms"
    CHANNEL_CHOICES = [(CHANNEL_EMAIL, "Email"), (CHANNEL_SMS, "SMS")]

    PURPOSE_LOGIN = "login"
    PURPOSE_VERIFY_EMAIL = "verify_email"
    PURPOSE_VERIFY_PHONE = "verify_phone"
    PURPOSE_CHOICES = [
        (PURPOSE_LOGIN, "Login"),
        (PURPOSE_VERIFY_EMAIL, "Verify email"),
        (PURPOSE_VERIFY_PHONE, "Verify phone"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="otp_codes"
    )
    channel = models.CharField(max_length=10, choices=CHANNEL_CHOICES, db_index=True)
    destination = models.CharField(max_length=254, db_index=True)
    purpose = models.CharField(
        max_length=20, choices=PURPOSE_CHOICES, default=PURPOSE_LOGIN, db_index=True
    )
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField(db_index=True)
    attempts = models.PositiveIntegerField(default=0)
    max_attempts = models.PositiveIntegerField(default=5)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "channel", "purpose", "created_at"])]

    def __str__(self):
        return f"OTP {self.channel}/{self.purpose} for {self.user_id}"
