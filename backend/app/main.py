"""
LibrasVoz FastAPI application.

Startup sequence:
  1. Load config
  2. Register exception handlers
  3. Add CORS + logging middleware
  4. Mount routers
  5. Warm up PyTorch models in lifespan (runs in thread executor to not block)
"""
import asyncio
import logging
import logging.config

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.core.exceptions import LibrasVozError, generic_exception_handler, librasvoz_exception_handler
from app.core.middleware import RequestLoggingMiddleware
from app.core.pytorch_models import get_slt_model, get_whisper_model, slt_model_loaded, whisper_loaded
from app.models.responses import HealthResponse
from app.routers import cultural, signs, transcribe, translate
from app.services.sign_data_service import get_known_glosses
from app.services.libras_service import register_known_glosses
from app.services.vlibras_service import check_vlibras_reachable

# ─── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("librasvoz")


# ─── Lifespan ─────────────────────────────────────────────────────────────────


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Startup: warm up PyTorch models in background threads.
    This prevents cold-start latency on first request.
    """
    settings = get_settings()
    logger.info("🚀 LibrasVoz starting up (env=%s)", settings.app_env)

    loop = asyncio.get_event_loop()

    # Load Whisper model (PyTorch) — ~145MB for base
    logger.info("Loading Whisper model '%s'…", settings.whisper_model_size)
    try:
        await loop.run_in_executor(None, lambda: get_whisper_model(settings.whisper_model_size))
    except Exception as e:
        logger.error("Whisper load failed: %s", e)

    # Load SLT model (PyTorch seq2seq)
    logger.info("Loading SLT translation model…")
    try:
        await loop.run_in_executor(None, get_slt_model)
    except Exception as e:
        logger.warning("SLT model unavailable: %s (VLibras fallback will be used)", e)

    # Register known glosses for animation lookup
    known = get_known_glosses()
    register_known_glosses(known)

    logger.info("✅ LibrasVoz ready! Whisper=%s, SLT=%s, Glosses=%d",
                whisper_loaded(), slt_model_loaded(), len(known))
    yield
    logger.info("👋 LibrasVoz shutting down")


# ─── App ──────────────────────────────────────────────────────────────────────

settings = get_settings()

app = FastAPI(
    title="LibrasVoz API",
    description="Áudio → Transcrição → Libras → Avatar 3D com contexto cultural",
    version="1.0.0",
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    lifespan=lifespan,
)

# ─── Middleware ───────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestLoggingMiddleware)

# ─── Exception handlers ───────────────────────────────────────────────────────

app.add_exception_handler(LibrasVozError, librasvoz_exception_handler)
app.add_exception_handler(Exception, generic_exception_handler)

# ─── Routers ──────────────────────────────────────────────────────────────────

app.include_router(transcribe.router, prefix="/api", tags=["transcription"])
app.include_router(translate.router, prefix="/api", tags=["translation"])
app.include_router(cultural.router, prefix="/api", tags=["cultural"])
app.include_router(signs.router, prefix="/api", tags=["signs"])


# ─── Health ───────────────────────────────────────────────────────────────────


@app.get("/api/health", response_model=HealthResponse, tags=["health"])
async def health() -> HealthResponse:
    """Health check com status detalhado de todos os serviços."""
    import torch

    vlibras_ok = await check_vlibras_reachable()
    settings = get_settings()

    return HealthResponse(
        status="ok",
        pytorch_loaded=True,  # if we got here, torch imported fine
        whisper_loaded=whisper_loaded(),
        slt_model_loaded=slt_model_loaded(),
        vlibras_reachable=vlibras_ok,
        anthropic_configured=bool(settings.anthropic_api_key),
        groq_configured=bool(settings.groq_api_key),
    )


@app.get("/", tags=["root"])
async def root():
    return {"message": "LibrasVoz API 🤟", "docs": "/docs", "health": "/api/health"}
