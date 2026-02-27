"""
Centralized custom exceptions used across the application.
Each exception carries an HTTP status code so the global handler
can translate it into the correct API response.
"""


class AppException(Exception):
    """Base exception for the application."""

    def __init__(self, message: str = "An unexpected error occurred", status_code: int = 500):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class NotFoundException(AppException):
    """Resource not found (404)."""

    def __init__(self, message: str = "Resource not found"):
        super().__init__(message=message, status_code=404)


class BadRequestException(AppException):
    """Client sent invalid data (400)."""

    def __init__(self, message: str = "Bad request"):
        super().__init__(message=message, status_code=400)


class AIServiceException(AppException):
    """Error originating from the AI service layer (502)."""

    def __init__(self, message: str = "AI service error"):
        super().__init__(message=message, status_code=502)
