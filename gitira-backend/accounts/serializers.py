from django.contrib.auth import get_user_model
from drf_spectacular.utils import extend_schema_field
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

from .models import OTPCode, UserPreferences, UserProfile

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    sub_disciplines = serializers.PrimaryKeyRelatedField(many=True, read_only=True)

    class Meta:
        model = UserProfile
        fields = "__all__"
        read_only_fields = ["user", "email_verified_at", "phone_verified_at", "token_version"]


class UserPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserPreferences
        exclude = ["user"]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    preferences = UserPreferencesSerializer(read_only=True)
    roles = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "date_joined",
            "profile", "preferences", "roles", "is_superuser",
        ]
        read_only_fields = ["roles", "is_superuser"]

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_roles(self, obj):
        return sorted(obj.groups.values_list("name", flat=True))


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=10)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email is already registered.")
        return value

    def create(self, validated_data):
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError
        from django.db import transaction

        password = validated_data.pop("password")
        phone_number = validated_data.pop("phone_number", "")
        candidate = User(**validated_data)
        try:
            validate_password(password, user=candidate)
        except ValidationError as exc:
            raise serializers.ValidationError({"password": exc.messages}) from exc
        with transaction.atomic():
            user = User.objects.create_user(password=password, **validated_data)
            UserProfile.objects.create(user=user, phone_number=phone_number)
            UserPreferences.objects.create(user=user)
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.get_username()
        token["user_id"] = user.id
        profile, _ = UserProfile.objects.get_or_create(user=user)
        token["tv"] = profile.token_version
        return token

    def validate(self, attrs):
        payload = dict(attrs)
        identifier = payload.get("username") or payload.get("email")
        if identifier and "username" not in payload:
            payload["username"] = identifier
        if "@" in str(payload.get("username", "")):
            user = User.objects.filter(email__iexact=payload["username"]).first()
            if user is not None:
                payload["username"] = user.username
        data = super().validate(payload)
        data["user"] = UserSerializer(self.user).data
        return data


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=10)


class VerifyEmailSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()


class OTPRequestSerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=OTPCode.CHANNEL_CHOICES)
    purpose = serializers.ChoiceField(choices=OTPCode.PURPOSE_CHOICES, default=OTPCode.PURPOSE_LOGIN)
    identifier = serializers.CharField(required=False, allow_blank=True)


class OTPVerifySerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=OTPCode.CHANNEL_CHOICES)
    purpose = serializers.ChoiceField(choices=OTPCode.PURPOSE_CHOICES, default=OTPCode.PURPOSE_LOGIN)
    code = serializers.CharField(max_length=12)
    identifier = serializers.CharField(required=False, allow_blank=True)


class VersionedTokenRefreshSerializer(TokenRefreshSerializer):
    """Refresh serializer that also enforces the user's token version."""

    def validate(self, attrs):
        refresh = RefreshToken(attrs["refresh"])
        user_id = refresh.get(api_settings.USER_ID_CLAIM)
        claim = refresh.get("tv")
        profile = UserProfile.objects.filter(user_id=user_id).first()
        if profile is not None and claim is not None:
            try:
                if int(claim) != profile.token_version:
                    raise InvalidToken("Token has been revoked.")
            except (TypeError, ValueError):
                raise InvalidToken("Token has been revoked.")
        return super().validate(attrs)


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=10)


class DeleteAccountSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True)
    confirm = serializers.BooleanField()


class AdminUserSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()
    email_verified = serializers.SerializerMethodField()
    is_active = serializers.BooleanField(required=False)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "is_active",
            "is_staff", "is_superuser", "date_joined", "last_login", "roles",
            "email_verified",
        ]
        read_only_fields = [
            "id", "username", "is_staff", "is_superuser", "date_joined",
            "last_login", "roles", "email_verified",
        ]

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_roles(self, obj):
        return sorted(obj.groups.values_list("name", flat=True))

    @extend_schema_field(serializers.BooleanField())
    def get_email_verified(self, obj):
        profile = getattr(obj, "profile", None)
        return bool(profile and profile.email_verified_at)


class AdminUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, trim_whitespace=False)
    roles = serializers.ListField(child=serializers.CharField(), required=False, write_only=True, default=list)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'first_name', 'last_name', 'is_active', 'roles')
        read_only_fields = ('id',)

    def validate(self, attrs):
        candidate = User(username=attrs.get('username', ''), email=attrs.get('email', ''),
                         first_name=attrs.get('first_name', ''), last_name=attrs.get('last_name', ''))
        try:
            validate_password(attrs['password'], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)}) from exc
        if User.objects.filter(username__iexact=attrs.get('username', '')).exists():
            raise serializers.ValidationError({'username': 'This username is already taken.'})
        email = attrs.get('email', '')
        if email and User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError({'email': 'This email is already registered.'})
        return attrs


    def create(self, validated_data):
        roles = validated_data.pop('roles', [])
        password = validated_data.pop('password')
        if not isinstance(roles, list) or any(not isinstance(role, str) for role in roles):
            raise serializers.ValidationError({'roles': 'Provide a list of role names.'})
        groups = {group.name: group for group in Group.objects.filter(name__in=roles)}
        unknown = sorted(set(roles) - set(groups))
        if unknown:
            raise serializers.ValidationError({'roles': f'Unknown roles: {", ".join(unknown)}'})
        from common.role_policy import MANAGEMENT
        request = self.context.get('request')
        if request is not None and not request.user.is_superuser:
            privileged = [
                name for name in roles
                if (groups[name].gitira_role_metadata.protected if hasattr(groups[name], 'gitira_role_metadata') and groups[name].gitira_role_metadata else False)
                or groups[name].permissions.filter(codename__in=MANAGEMENT).exists()
            ]
            if privileged:
                raise serializers.ValidationError({'roles': 'Only a Super Admin can grant privileged roles.'})
        with transaction.atomic():
            user = User(**validated_data)
            user.set_password(password)
            user.save()
            user.groups.set([groups[name] for name in roles])
            UserProfile.objects.get_or_create(user=user)
        return user
