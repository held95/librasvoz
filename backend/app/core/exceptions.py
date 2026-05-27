"""Custom exceptions and FastAPI exception handlers."""
import uuid

from fastapi import Request
from fastapi.responses import JSONResponse


class LibrasVozError(Exception):
    """Base application error."""

    def __init__(self, error_code: str, detail: str, status_code: int = 500):
        self.error_code = error_code
        self.detail = detail
        self.status_code = status_code
        super().__init__(detail)


class TranscriptionError(LibrasVozError):
    def __init__(self, detail: str):
        super().__init__("TRANSCRIPTION_FAILED", detail, 422)


class TranslationError(LibrasVozError):
    def __init__(self, detail: str):
        super().__init__("TRANSLATION_FAILED", detail, 422)


class AudioTooShortError(LibrasVozError):
    def __init__(self):
        super().__init__("AUDIO_TOO_SHORT", "Áudio muito curto (mínimo 0.5s)", 422)


class ModelNotReadyError(LibrasVozError):
    def __init__(self, model_name: str):
        super().__init__("MODEL_NOT_READY", f"Modelo {model_name} ainda carregando", 503)


async def librasvoz_exception_handler(request: Request, exc: LibrasVozError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.error_code,
            "detail": exc.detail,
            "request_id": str(uuid.uuid4())[:8],
        },
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "error": "INTERNAL_ERROR",
            "detail": str(exc) if not isinstance(exc, Exception) else "Erro interno",
            "request_id": str(uuid.uuid4())[:8],
        },
    )
