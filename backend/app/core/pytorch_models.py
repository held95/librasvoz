"""
PyTorch model singletons with lazy loading.

Loaded once at startup via lifespan warmup to avoid per-request cold starts.
All models run in eval() mode with torch.no_grad() during inference.
"""
import logging
from functools import lru_cache
from typing import Any

logger = logging.getLogger("librasvoz.models")

# ─────────────────────────────────────────────
# Whisper (openai-whisper, PyTorch-based)
# ─────────────────────────────────────────────


@lru_cache(maxsize=1)
def get_whisper_model(model_size: str = "base") -> Any:
    """
    Load OpenAI Whisper model (PyTorch).
    Model sizes and VRAM: tiny(~75MB), base(~145MB), small(~466MB).
    On Render free tier (512MB RAM) → use 'base'.
    """
    import torch
    import whisper

    device = "cuda" if torch.cuda.is_available() else "cpu"
    logger.info("Loading Whisper '%s' on %s …", model_size, device)
    model = whisper.load_model(model_size, device=device)
    model.eval()
    logger.info("✓ Whisper '%s' ready", model_size)
    return model


def whisper_loaded() -> bool:
    return get_whisper_model.cache_info().currsize > 0


# ─────────────────────────────────────────────
# Sign Language Translator (PyTorch seq2seq)
# ─────────────────────────────────────────────


@lru_cache(maxsize=1)
def get_slt_model() -> Any:
    """
    Load sign-language-translator PyTorch model for PT-BR → Libras gloss.
    Falls back gracefully if package or model not available.
    """
    try:
        import sign_language_translator as slt  # type: ignore[import]

        logger.info("Loading SLT model for PT-BR → Libras …")
        # Try to load the best available Portuguese-compatible model
        # The package supports multiple sign languages; we use the closest available
        model = slt.models.ConcatenativeSynthesis(
            text_language="pt",
            sign_language="pk-sl",  # update when pt-libras model is released
            sign_format="video",
        )
        logger.info("✓ SLT model ready")
        return model
    except Exception as e:
        logger.warning("SLT model unavailable (%s) — will use VLibras fallback only", e)
        return None


def slt_model_loaded() -> bool:
    """Return True if SLT model is loaded and functional."""
    info = get_slt_model.cache_info()
    if info.currsize == 0:
        return False
    model = get_slt_model()
    return model is not None
