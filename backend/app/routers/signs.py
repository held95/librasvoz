"""GET /api/signs/{gloss} — Sign animation data endpoint."""
import logging

from fastapi import APIRouter, HTTPException

from app.models.responses import SignAnimationResponse
from app.services.sign_data_service import get_index, get_sign_animation

router = APIRouter()
logger = logging.getLogger("librasvoz.routers.signs")


@router.get("/signs/index")
async def signs_index() -> dict:
    """Retorna índice de todos os sinais disponíveis."""
    return get_index()


@router.get("/signs/{gloss}", response_model=SignAnimationResponse)
async def get_sign(gloss: str) -> SignAnimationResponse:
    """
    Retorna dados de animação para um sinal específico.

    O gloss deve ser em maiúsculas (ex: OLA, OBRIGADO, BOA-TARDE).
    Inclui keyframes de rotação de bones para o avatar Three.js.
    """
    animation = get_sign_animation(gloss)
    if animation is None:
        raise HTTPException(
            status_code=404,
            detail=f"Sinal '{gloss}' não encontrado. Use /api/signs/index para listar disponíveis.",
        )
    return animation
