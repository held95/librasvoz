"""POST /api/translate-libras — Portuguese → Libras gloss translation."""
import logging

from fastapi import APIRouter

from app.models.requests import TranslateLibrasRequest
from app.models.responses import LibrasTranslationResponse
from app.services.libras_service import translate_to_libras

router = APIRouter()
logger = logging.getLogger("librasvoz.routers.translate")


@router.post("/translate-libras", response_model=LibrasTranslationResponse)
async def translate_libras(body: TranslateLibrasRequest) -> LibrasTranslationResponse:
    """
    Traduz texto em português para glosses de Libras.

    Pipeline: PyTorch SLT → VLibras API → regras heurísticas
    Retorna lista de glosses para animar no avatar.
    """
    result = await translate_to_libras(body.text)

    logger.info(
        "Translated '%s...' → %d glosses via %s",
        body.text[:40],
        len(result.glosses),
        result.provider,
    )
    return result
