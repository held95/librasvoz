"""
Libras translation service.

Pipeline:
  1. Try PyTorch SLT model (sign-language-translator package)
  2. If SLT fails or returns >30% unknown glosses → fallback to VLibras Gov API
  3. If VLibras fails → rule-based tokenizer (always works)

All three tiers are tested independently.
"""
import asyncio
import logging
import re

from app.core.pytorch_models import get_slt_model, slt_model_loaded
from app.models.responses import LibrasTranslationResponse
from app.services.vlibras_service import translate_via_vlibras

logger = logging.getLogger("librasvoz.libras")

# Signs we have animation files for (populated from index.json at runtime)
_KNOWN_GLOSSES: set[str] = set()

# Synonym table: if canonical gloss is unknown, try these
_SYNONYMS: dict[str, list[str]] = {
    "IR": ["ANDAR", "MOVER"],
    "FALAR": ["DIZER", "COMUNICAR"],
    "QUERER": ["DESEJAR"],
    "FAZER": ["REALIZAR", "EXECUTAR"],
    "VER": ["OLHAR", "ASSISTIR"],
    "SABER": ["CONHECER", "ENTENDER"],
}


async def translate_to_libras(text: str) -> LibrasTranslationResponse:
    """
    Translate Portuguese text to Libras gloss sequence.

    Returns glosses ready for avatar animation.
    """
    # Tier 1: PyTorch SLT model
    if slt_model_loaded():
        try:
            glosses = await _pytorch_translate(text)
            unknown = _find_unknown_glosses(glosses)
            unknown_ratio = len(unknown) / max(len(glosses), 1)

            if unknown_ratio <= 0.3:
                logger.info("PyTorch SLT: %d glosses, %d unknown", len(glosses), len(unknown))
                return _build_response(glosses, unknown, "pytorch-slt", "slt-0.3.3")

            logger.info(
                "SLT unknown ratio %.0f%% > 30%% → falling back to VLibras",
                unknown_ratio * 100,
            )
        except Exception as e:
            logger.warning("SLT inference error: %s", e)

    # Tier 2: VLibras Government API
    try:
        glosses = await translate_via_vlibras(text)
        unknown = _find_unknown_glosses(glosses)
        logger.info("VLibras: %d glosses", len(glosses))
        return _build_response(glosses, unknown, "vlibras-api", "")
    except Exception as e:
        logger.warning("VLibras fallback error: %s", e)

    # Tier 3: Emergency rule-based (always succeeds)
    from app.services.vlibras_service import _rule_based_tokenize

    glosses = _rule_based_tokenize(text)
    unknown = _find_unknown_glosses(glosses)
    return _build_response(glosses, unknown, "rule-based", "")


async def _pytorch_translate(text: str) -> list[str]:
    """Run SLT model inference in thread executor (CPU-bound)."""

    def _infer() -> list[str]:
        import torch

        model = get_slt_model()
        if model is None:
            raise RuntimeError("SLT model not available")

        with torch.no_grad():
            # ConcatenativeSynthesis returns Sign objects
            try:
                signs = model(text)
                return [str(s).upper().strip() for s in signs if str(s).strip()]
            except Exception:
                # Some SLT versions use different call signatures
                tokens = model.text_language.tokenize(text)
                signs = [model.sign_language.get_sign(t) for t in tokens]
                return [str(s).upper().strip() for s in signs if s and str(s).strip()]

    return await asyncio.get_event_loop().run_in_executor(None, _infer)


def _find_unknown_glosses(glosses: list[str]) -> list[str]:
    """Find glosses we don't have animation files for."""
    if not _KNOWN_GLOSSES:
        return []  # If index not loaded, assume all are known
    return [g for g in glosses if g not in _KNOWN_GLOSSES and not _can_fingerspell(g)]


def _can_fingerspell(gloss: str) -> bool:
    """Check if gloss can be fingerspelled (only A-Z letters)."""
    return bool(re.match(r"^[A-Z]+$", gloss))


def _build_response(
    glosses: list[str],
    unknown: list[str],
    provider: str,
    model_version: str,
) -> LibrasTranslationResponse:
    fingerspell = [g for g in unknown if _can_fingerspell(g)]
    truly_unknown = [g for g in unknown if g not in fingerspell]

    return LibrasTranslationResponse(
        glosses=glosses,
        gloss_string=" ".join(glosses),
        provider=provider,
        model_version=model_version,
        unknown_glosses=truly_unknown,
        fingerspell_fallback=fingerspell,
    )


def register_known_glosses(glosses: set[str]) -> None:
    """Called at startup after loading animation index."""
    global _KNOWN_GLOSSES
    _KNOWN_GLOSSES = glosses
    logger.info("Registered %d known glosses", len(_KNOWN_GLOSSES))
