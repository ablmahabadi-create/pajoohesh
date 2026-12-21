from uuid import uuid4

from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class Conflict(APIException):
    status_code = 409
    default_detail = "The record was modified by another request. Reload and try again."
    default_code = "conflict"


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response
    request = context.get("request")
    request_id = getattr(request, "request_id", None) or str(uuid4())
    details = response.data
    code = "API_ERROR"
    message = "The request could not be completed."
    if response.status_code == 400:
        code = "VALIDATION_ERROR"
        message = "The submitted data is invalid."
    elif response.status_code == 401:
        code = "AUTHENTICATION_REQUIRED"
        message = "Authentication is required."
    elif response.status_code == 403:
        code = "PERMISSION_DENIED"
        message = "You do not have permission to perform this action."
    elif response.status_code == 404:
        code = "NOT_FOUND"
        message = "The requested resource was not found."
    elif response.status_code == 405:
        code = "METHOD_NOT_ALLOWED"
        message = "The request method is not allowed."
    elif response.status_code == 409:
        code = "CONFLICT"
        message = "The record was modified by another request."
    elif response.status_code == 429:
        code = "RATE_LIMITED"
        message = "Too many requests. Try again later."
    if isinstance(details, dict) and "detail" in details:
        message = str(details["detail"])
        details = {key: value for key, value in details.items() if key != "detail"}
    response.data = {
        "error": {
            "code": code,
            "message": message,
            "details": details,
            "request_id": request_id,
        }
    }
    return response
