"""POST /api/transcribe — Whisper local transcription endpoint."""
import logging

from fastapi import APIRouter, File, Form, UploadFile
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.core.exceptions import TranscriptionError
from app.models.responses import TranscriptionResponse
from app.services.transcription_service import transcribe_audio

router = APIRouter()
logger = logging.getLogger("librasvoz.routers.transcribe")


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe(
    audio: UploadFile = File(..., description="Arquivo de áudio WebM/OGG/WAV/MP3"),
    language: str = Form(default="pt", description="Código do idioma (pt, en, es)"),
) -> TranscriptionResponse:
    """
    Transcreve áudio usando Whisper local (PyTorch).

    - Aceita WebM, OGG, WAV, MP3, M4A (até 25MB)
    - Retorna texto transcrito, idioma detectado e confiança
    - Sem custo de API — modelo roda no servidor
    """
    if audio.size and audio.size > 25 * 1024 * 1024:
        raise TranscriptionError("Arquivo muito grande (máximo 25MB)")

    settings = get_settings()
    audio_bytes = await audio.read()

    result = await transcribe_audio(
        audio_bytes=audio_bytes,
        filename=audio.filename or "audio.webm",
        language=language,
        whisper_model_size=settings.whisper_model_size,
    )

    logger.info(
        "Transcribed %ds audio → %d chars (confidence: %.2f)",
        result.duration_seconds,
        len(result.text),
        result.confidence,
    )
    return result
