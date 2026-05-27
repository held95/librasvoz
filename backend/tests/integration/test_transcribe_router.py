"""Integration tests for /api/transcribe endpoint."""
from unittest.mock import patch

import pytest


class TestTranscribeEndpoint:
    def test_transcribe_wav_success(self, client, sample_audio_bytes):
        """POST /api/transcribe with valid WAV returns transcript."""
        with patch("app.services.transcription_service.get_whisper_model") as mock_wm:
            mock_wm.return_value.transcribe.return_value = {
                "text": " Boa tarde",
                "language": "pt",
                "segments": [{"start": 0.0, "end": 2.0, "text": " Boa tarde", "avg_logprob": -0.3}],
            }

            resp = client.post(
                "/api/transcribe",
                files={"audio": ("test.wav", sample_audio_bytes, "audio/wav")},
                data={"language": "pt"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["text"] == "Boa tarde"
        assert data["provider"] == "whisper-local"
        assert "confidence" in data

    def test_transcribe_missing_audio_returns_422(self, client):
        """POST without audio file returns 422."""
        resp = client.post("/api/transcribe")
        assert resp.status_code == 422

    def test_transcribe_unsupported_format(self, client):
        """Unsupported format returns error."""
        with patch("app.services.transcription_service.get_whisper_model"):
            resp = client.post(
                "/api/transcribe",
                files={"audio": ("test.exe", b"fake", "application/octet-stream")},
            )
        assert resp.status_code in [422, 500]

    def test_health_endpoint(self, client):
        """GET /api/health returns ok status."""
        resp = client.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
