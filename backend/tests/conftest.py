"""Shared pytest fixtures."""
import os
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient


# ─── Environment ─────────────────────────────────────────────────────────────

@pytest.fixture(autouse=True)
def set_test_env(monkeypatch):
    """Set test environment variables."""
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key-anthropic")
    monkeypatch.setenv("GROQ_API_KEY", "test-key-groq")
    monkeypatch.setenv("WHISPER_MODEL_SIZE", "tiny")


# ─── App client ───────────────────────────────────────────────────────────────

@pytest.fixture
def client():
    """FastAPI test client with mocked heavy dependencies."""
    # Patch PyTorch model loading so tests don't need GPU/heavy weights
    with patch("app.core.pytorch_models.get_whisper_model") as mock_whisper, \
         patch("app.core.pytorch_models.get_slt_model") as mock_slt, \
         patch("app.core.pytorch_models.whisper_loaded", return_value=True), \
         patch("app.core.pytorch_models.slt_model_loaded", return_value=True):

        mock_whisper.return_value = _make_whisper_mock()
        mock_slt.return_value = None  # Use VLibras fallback in tests

        from app.main import app
        with TestClient(app, raise_server_exceptions=False) as c:
            yield c


# ─── Mock model factories ─────────────────────────────────────────────────────

def _make_whisper_mock():
    """Mock Whisper model that returns a fixed transcription."""
    mock = MagicMock()
    mock.transcribe.return_value = {
        "text": " Boa tarde, tudo bem?",
        "language": "pt",
        "segments": [
            {"start": 0.0, "end": 2.5, "text": " Boa tarde, tudo bem?", "avg_logprob": -0.3}
        ],
    }
    return mock


# ─── Audio fixtures ──────────────────────────────────────────────────────────

@pytest.fixture
def sample_audio_bytes():
    """Minimal valid WAV file bytes (silence, 1s)."""
    # 44-byte WAV header for 1 second of silence at 16kHz mono
    import struct
    sample_rate = 16000
    num_samples = sample_rate
    data_size = num_samples * 2  # 16-bit

    header = struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF",
        36 + data_size,
        b"WAVE",
        b"fmt ",
        16,
        1,           # PCM
        1,           # mono
        sample_rate,
        sample_rate * 2,
        2,           # block align
        16,          # bits per sample
        b"data",
        data_size,
    )
    audio_data = b"\x00" * data_size
    return header + audio_data


@pytest.fixture
def sample_audio_file(tmp_path, sample_audio_bytes):
    """Writes sample audio to a temp WAV file."""
    path = tmp_path / "test.wav"
    path.write_bytes(sample_audio_bytes)
    return path
