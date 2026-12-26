"""
Centralized Persian error handling for Django REST Framework.

All API errors return in Persian with the unified envelope:

{
    "success": false,
    "error": {
        "title": "...",        # فارسی
        "message": "...",      # فارسی (سطح بالا)
        "fields": {...},       # اختیاری: نام فیلد -> پیام فارسی
        "code": "...",         # کد پایدار (VALIDATION_ERROR, NOT_FOUND, ...)
        "status_code": 400,
        "path": "...",
        "method": "...",
        "request_id": "..."
    }
}

No English message and no internal traceback ever leaves the server.
Wired via REST_FRAMEWORK.EXCEPTION_HANDLER in config/settings/base.py.
The shape (error.code, error.request_id) stays compatible with existing tests.
"""

import logging
import traceback
import uuid
from typing import Any, Dict

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.http import Http404
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    MethodNotAllowed,
    NotAcceptable,
    NotAuthenticated,
    NotFound,
    ParseError,
    PermissionDenied as DRFPermissionDenied,
    Throttled,
    UnsupportedMediaType,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)

# Stable error codes mapped to HTTP status codes.
STATUS_BY_CODE: Dict[str, int] = {
    "VALIDATION_ERROR": status.HTTP_400_BAD_REQUEST,
    "NOT_FOUND": status.HTTP_404_NOT_FOUND,
    "PERMISSION_DENIED": status.HTTP_403_FORBIDDEN,
    "AUTHENTICATION_REQUIRED": status.HTTP_401_UNAUTHORIZED,
    "METHOD_NOT_ALLOWED": status.HTTP_405_METHOD_NOT_ALLOWED,
    "NOT_ACCEPTABLE": status.HTTP_406_NOT_ACCEPTABLE,
    "UNSUPPORTED_MEDIA_TYPE": status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
    "PARSE_ERROR": status.HTTP_400_BAD_REQUEST,
    "RATE_LIMITED": status.HTTP_429_TOO_MANY_REQUESTS,
    "TOKEN_ERROR": status.HTTP_401_UNAUTHORIZED,
    "CONFLICT": status.HTTP_409_CONFLICT,
    "DATABASE_ERROR": status.HTTP_500_INTERNAL_SERVER_ERROR,
    "SERVER_ERROR": status.HTTP_500_INTERNAL_SERVER_ERROR,
}

# Pure Persian messages keyed by exception class name (no English embedded).
PERSIAN_MESSAGES: Dict[str, Dict[str, str]] = {
    "ValidationError": {
        "title": "خطاهای اعتبارسنجی",
        "message": "لطفاً فیلدهای مشخص شده را اصلاح کرده و دوباره تلاش کنید.",
    },
    "Http404": {
        "title": "یافت نشد",
        "message": "منبع درخواستی یافت نشد یا لینک معتبر نیست.",
    },
    "NotFound": {
        "title": "یافت نشد",
        "message": "منبع درخواستی یافت نشد یا لینک معتبر نیست.",
    },
    "PermissionDenied": {
        "title": "دسترسی غیرمجاز",
        "message": "شما دسترسی لازم برای انجام این عملیات را ندارید.",
    },
    "DjangoPermissionDenied": {
        "title": "دسترسی غیرمجاز",
        "message": "شما دسترسی لازم برای انجام این عملیات را ندارید.",
    },
    "AuthenticationFailed": {
        "title": "احراز هویت ناموفق",
        "message": "نام کاربری یا رمز عبور اشتباه است.",
    },
    "NotAuthenticated": {
        "title": "ورود لازم است",
        "message": "برای ادامه باید وارد حساب کاربری شوید.",
    },
    "MethodNotAllowed": {
        "title": "روش مجاز نیست",
        "message": "متد درخواست برای این منبع پشتیبانی نمی‌شود.",
    },
    "NotAcceptable": {
        "title": "پاسخ قابل قبول نیست",
        "message": "سرور نمی‌تواند پاسخ درخواستی در فرمت مورد نظر ارائه دهد.",
    },
    "UnsupportedMediaType": {
        "title": "نوع رسانه پشتیبانی نمی‌شود",
        "message": "فرمت فایل یا بدن ارسالی پشتیبانی نمی‌شود.",
    },
    "ParseError": {
        "title": "خطا در تحلیل درخواست",
        "message": "بدن درخواست قابل تجزیه نیست.",
    },
    "Throttled": {
        "title": "تعداد درخواست‌ها زیاد است",
        "message": "لطفاً کمی صبر کرده و دوباره تلاش کنید.",
    },
    "Conflict": {
        "title": "نزاع به‌روزرسانی",
        "message": "این رکورد توسط درخواست دیگری تغییر کرده است. لطفاً دوباره تلاش کنید.",
    },
    "TokenError": {
        "title": "خطای توکن",
        "message": "توکن معتبر نیست یا منقضی شده است.",
    },
    "DatabaseError": {
        "title": "خطای پایگاه داده",
        "message": "مشکلی در اتصال به پایگاه داده رخ داده است.",
    },
    "ServerError": {
        "title": "خطای سرور",
        "message": "خطایی در سرور رخ داد. لطفاً بعداً دوباره تلاش کنید.",
    },
}

# Translation of common field names to Persian for field-level errors.
FIELD_NAMES_FA: Dict[str, str] = {
    "username": "نام کاربری",
    "email": "پست الکترونیک",
    "password": "رمز عبور",
    "current_password": "رمز عبور فعلی",
    "new_password": "رمز عبور جدید",
    "phone_number": "شماره تلفن",
    "first_name": "نام",
    "last_name": "نام خانوادگی",
    "role": "نقش",
    "roles": "نقش‌ها",
    "folder": "پوشه",
    "opportunity": "فرصت",
    "conference": "کنفرانس",
    "task": "وظیفه",
    "non_field_errors": "خطاهای عمومی",
}

# Translation of common DRF/validation messages to Persian.
COMMON_ERRORS_FA: Dict[str, str] = {
    "This field is required.": "این فیلد الزامی است.",
    "This field may not be blank.": "این فیلد نمی‌تواند خالی باشد.",
    "Enter a valid email address.": "آدرس ایمیل معتبر وارد کنید.",
    "This username is already taken.": "این نام کاربری قبلاً ثبت شده است.",
    "This email is already registered.": "این پست الکترونیک قبلاً ثبت شده است.",
    "User with this username already exists.": "کاربر با این نام کاربری قبلاً موجود است.",
    "User with this email already exists.": "کاربر با این پست الکترونیک قبلاً موجود است.",
    "Invalid token.": "توکن نامعتبر است.",
    "Token is invalid or expired.": "توکن نامعتبر یا منقضی شده است.",
    "Invalid folder.": "پوشه نامعتبر است.",
    "Invalid task.": "وظیفه نامعتبر است.",
    "Only read_at can be updated.": "فقط زمان خواندن قابل به‌روزرسانی است.",
    "A comparison supports at most three opportunities.": "حداکثر سه فرصت در مقایسه مجاز است.",
    "Provide either an opportunity or a conference.": "یکی از فرصت یا کنفرانس را ارائه دهید.",
    "Provide only one of opportunity or conference.": "تنها یکی از فرصت یا کنفرانس را انتخاب کنید.",
    "This target is required for the selected watch type.": "برای نوع نمایش انتخاب شده هدف الزامی است.",
    "A list of role names is required.": "یک لیست از نام‌های نقش الزامی است.",
    "Unknown roles:": "نقش‌های نامشخص:",
    "Only a Super Admin can grant privileged roles.": "فقط سوپر ادمین می‌تواند نقش‌های ویژه اعطا کند.",
    "A valid user is required.": "یک کاربر معتبر ضروری است.",
}


def _request_id(request: Any) -> str:
    return getattr(request, "request_id", None) or uuid.uuid4().hex


def _translate_field_message(message: str) -> str:
    message = message.strip()
    if message in COMMON_ERRORS_FA:
        return COMMON_ERRORS_FA[message]
    return "مقدار این فیلد معتبر نیست. لطفاً اصلاح کنید."


def _build_fields(details: Dict[str, Any]) -> Dict[str, str]:
    fields: Dict[str, str] = {}
    for field, errors in details.items():
        field_fa = FIELD_NAMES_FA.get(field, field)
        if isinstance(errors, list):
            fields[field_fa] = " · ".join(_translate_field_message(str(e)) for e in errors)
        else:
            fields[field_fa] = _translate_field_message(str(errors))
    return fields


def _code_for(exc_name: str, default: str = "SERVER_ERROR") -> str:
    mapping: Dict[str, str] = {
        "ValidationError": "VALIDATION_ERROR",
        "Http404": "NOT_FOUND",
        "NotFound": "NOT_FOUND",
        "PermissionDenied": "PERMISSION_DENIED",
        "DjangoPermissionDenied": "PERMISSION_DENIED",
        "AuthenticationFailed": "AUTHENTICATION_REQUIRED",
        "NotAuthenticated": "AUTHENTICATION_REQUIRED",
        "MethodNotAllowed": "METHOD_NOT_ALLOWED",
        "NotAcceptable": "NOT_ACCEPTABLE",
        "UnsupportedMediaType": "UNSUPPORTED_MEDIA_TYPE",
        "ParseError": "PARSE_ERROR",
        "Throttled": "RATE_LIMITED",
        "Conflict": "CONFLICT",
        "TokenError": "TOKEN_ERROR",
        "DatabaseError": "DATABASE_ERROR",
    }
    return mapping.get(exc_name, default)


def custom_exception_handler(exc: Any, context: Dict[str, Any]) -> Response:
    """
    Custom exception handler that returns all errors in Persian.

    Delegates to DRF's default handler first (to keep the HTTP status code and
    to convert Django exceptions such as Http404 / PermissionDenied), then
    rebuilds the response body as a unified Persian envelope.
    """
    request = context.get("request")
    response = exception_handler(exc, context)

    exc_name = exc.__class__.__name__
    if response is None:
        # Unhandled exception (500): never leak internals to the client.
        logger.error(
            "Unhandled API error: %s at %s",
            exc_name,
            getattr(request, "path", "unknown") if request else "unknown",
        )
        if logger.isEnabledFor(logging.DEBUG):
            logger.debug(traceback.format_exc())
        return Response(
            {
                "success": False,
                "error": {
                    "title": PERSIAN_MESSAGES["ServerError"]["title"],
                    "message": PERSIAN_MESSAGES["ServerError"]["message"],
                    "code": "SERVER_ERROR",
                    "status_code": status.HTTP_500_INTERNAL_SERVER_ERROR,
                    "path": getattr(request, "path", None) if request else None,
                    "method": getattr(request, "method", None) if request else None,
                    "request_id": _request_id(request) if request else uuid.uuid4().hex,
                },
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    base = PERSIAN_MESSAGES.get(exc_name, PERSIAN_MESSAGES["ServerError"])
    code = _code_for(exc_name)

    error_body: Dict[str, Any] = {
        "title": base["title"],
        "message": base["message"],
        "code": code,
        "status_code": response.status_code,
        "path": getattr(request, "path", None) if request else None,
        "method": getattr(request, "method", None) if request else None,
        "request_id": _request_id(request) if request else uuid.uuid4().hex,
    }

    # Field-level validation errors translated to Persian.
    details = getattr(response, "data", None) or {}
    if isinstance(details, dict):
        plain_detail = details.get("detail")
        field_errors = {
            k: v
            for k, v in details.items()
            if k not in ("detail", "code", "error", "success")
        }
        if field_errors:
            error_body["fields"] = _build_fields(field_errors)
        elif isinstance(plain_detail, str):
            error_body["message"] = _translate_field_message(plain_detail)

    response.data = {"success": False, "error": error_body}
    # Preserve the HTTP status code DRF determined; never override it.
    return response

