"""
Transcription service using OpenAI Whisper (PyTorch local).

No API cost — model runs entirely on the Render.com server.
Supports WebM, OGG, WAV, MP3, M4A audio files.
"""
import asyncio
import logging
import os
import tempfile
from pathlib import Path

from app.core.exceptions import AudioTooShortError, TranscriptionError
from app.core.pytorch_models import get_whisper_model
from app.models.responses import TranscriptionResponse

logger = logging.getLogger("librasvoz.transcription")

MIN_DURATION_SECONDS = 0.5
SUPPORTED_FORMATS = {".webm", ".ogg", ".wav", ".mp3", ".m4a", ".flac"}


async def transcribe_audio(
    audio_bytes: bytes,
    filename: str = "audio.webm",
    language: str = "pt",
    whisper_model_size: str = "base",
) -> TranscriptionResponse:
    """
    Transcribe audio bytes using local Whisper model (PyTorch).

    Steps:
    1. Write bytes to a temp file (Whisper needs a file path)
    2. Run Whisper inference in a thread executor (CPU-bound)
    3. Parse result and return structured response
    """
    suffix = Path(filename).suffix.lower() or ".webm"
    if suffix not in SUPPORTED_FORMATS:
        raise TranscriptionError(f"Formato não suportado: {suffix}")

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        result = await asyncio.get_event_loop().run_in_executor(
            None,
            lambda: _run_whisper(tmp_path, language, whisper_model_size),
        )
    finally:
        os.unlink(tmp_path)

    if result["duration"] < MIN_DURATION_SECONDS:
        raise AudioTooShortError()

    # Whisper returns avg_logprob as a proxy for confidence
    avg_logprob = result.get("avg_logprob", -0.5)
    # Convert log prob to 0-1 confidence (rough approximation)
    confidence = min(1.0, max(0.0, 1.0 + avg_logprob / 3.0))

    text = result["text"].strip()
    if not text:
        raise TranscriptionError("Não foi possível transcrever o áudio")

    return TranscriptionResponse(
        text=text,
        language=result.get("language", language),
        confidence=round(confidence, 3),
        duration_seconds=round(result["duration"], 2),
        provider="whisper-local",
    )


def _run_whisper(audio_path: str, language: str, model_size: str) -> dict:
    """Synchronous Whisper call — runs in thread executor."""
    import torch

    model = get_whisper_model(model_size)
    with torch.no_grad():
        result = model.transcribe(
            audio_path,
            language=language,
            fp16=False,  # fp16 causes issues on CPU
            verbose=False,
        )

    # Aggregate segment-level stats
    segments = result.get("segments", [])
    avg_logprob = (
        sum(s.get("avg_logprob", -1.0) for s in segments) / len(segments)
        if segments
        else -1.0
    )
    duration = segments[-1]["end"] if segments else 0.0

    return {
        "text": result["text"],
        "language": result.get("language", language),
        "avg_logprob": avg_logprob,
        "duration": duration,
    }
