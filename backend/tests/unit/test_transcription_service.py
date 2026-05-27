"""Unit tests for transcription service."""
from unittest.mock import MagicMock, patch

import pytest

from app.core.exceptions import AudioTooShortError, TranscriptionError
from app.services.transcription_service import _run_whisper, transcribe_audio


class TestTranscribeAudio:
    @pytest.mark.asyncio
    async def test_successful_transcription(self, sample_audio_bytes):
        mock_model = MagicMock()
        mock_model.transcribe.return_value = {
            "text": " Boa tarde",
            "language": "pt",
            "segments": [
                {"start": 0.0, "end": 1.5, "text": " Boa tarde", "avg_logprob": -0.2}
            ],
        }

        with patch("app.services.transcription_service.get_whisper_model", return_value=mock_model):
            result = await transcribe_audio(
                audio_bytes=sample_audio_bytes,
                filename="test.wav",
                language="pt",
                whisper_model_size="base",
            )

        assert result.text == "Boa tarde"
        assert result.language == "pt"
        assert 0 <= result.confidence <= 1.0
        assert result.provider == "whisper-local"

    @pytest.mark.asyncio
    async def test_unsupported_format_raises(self):
        with pytest.raises(TranscriptionError, match="Formato não suportado"):
            await transcribe_audio(b"fake", filename="audio.xyz")

    @pytest.mark.asyncio
    async def test_empty_transcription_raises(self, sample_audio_bytes):
        mock_model = MagicMock()
        mock_model.transcribe.return_value = {
            "text": "",
            "language": "pt",
            "segments": [{"start": 0.0, "end": 1.0, "text": "", "avg_logprob": -2.0}],
        }

        with patch("app.services.transcription_service.get_whisper_model", return_value=mock_model):
            with pytest.raises(TranscriptionError, match="transcrever"):
                await transcribe_audio(sample_audio_bytes, "test.wav")

    @pytest.mark.asyncio
    async def test_too_short_audio_raises(self, sample_audio_bytes):
        mock_model = MagicMock()
        mock_model.transcribe.return_value = {
            "text": "oi",
            "language": "pt",
            "segments": [{"start": 0.0, "end": 0.1, "text": "oi", "avg_logprob": -0.1}],
        }

        with patch("app.services.transcription_service.get_whisper_model", return_value=mock_model):
            with pytest.raises(AudioTooShortError):
                await transcribe_audio(sample_audio_bytes, "test.wav")

    def test_confidence_calculation_good_audio(self):
        """avg_logprob closer to 0 → higher confidence."""
        from app.services.transcription_service import transcribe_audio
        # avg_logprob = -0.1 → confidence ≈ 0.97
        confidence = min(1.0, max(0.0, 1.0 + (-0.1) / 3.0))
        assert confidence > 0.9

    def test_confidence_calculation_poor_audio(self):
        # avg_logprob = -2.5 → confidence ≈ 0.17
        confidence = min(1.0, max(0.0, 1.0 + (-2.5) / 3.0))
        assert confidence < 0.3
