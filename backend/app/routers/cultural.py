"""POST /api/cultural-context — SSE stream of cultural context explanations."""
import logging

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.models.requests import CulturalContextRequest
from app.services.cultural_service import stream_cultural_context

router = APIRouter()
logger = logging.getLogger("librasvoz.routers.cultural")


@router.post("/cultural-context")
async def cultural_context(body: CulturalContextRequest) -> StreamingResponse:
    """
    Explica expressões idiomáticas e contexto cultural via SSE.

    Retorna stream de eventos:
      data: {"type":"expression","original":"...","meaning":"...","libras_note":"..."}
      data: {"type":"summary","text":"..."}
      data: {"type":"done"}

    Usa Claude API (Anthropic) com fallback para Groq (Llama 3.3).
    """
    logger.info("Cultural context request: '%s...'", body.text[:60])

    return StreamingResponse(
        stream_cultural_context(body.text, body.glosses),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
        },
    )
