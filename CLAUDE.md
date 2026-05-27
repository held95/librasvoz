# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**LibrasVoz** converts spoken Portuguese audio into Libras (Brazilian Sign Language) animations via a 3D avatar. The pipeline is: audio recording → Whisper transcription → PT→Libras gloss translation → keyframe-driven Three.js avatar.

## Repository Structure

```
librasvoz/
├── backend/          # FastAPI + PyTorch API (deployed on Render.com)
└── frontend/         # Next.js 15 + Three.js R3F (deployed on Vercel)
```

## Backend

### Dev Setup

```bash
cd backend
python -m venv .venv && .venv\Scripts\activate   # Windows
pip install -r requirements.txt
python -m spacy download pt_core_news_sm
cp .env.example .env   # fill in ANTHROPIC_API_KEY and GROQ_API_KEY
uvicorn app.main:app --reload
```

API docs at `http://localhost:8000/docs` (only in non-production).

### Running Tests

```bash
cd backend
pytest                                        # all tests
pytest tests/unit/                            # unit only
pytest tests/integration/                     # integration only
pytest tests/unit/test_libras_service.py      # single file
pytest -k "test_transcribe_wav"               # single test by name
pytest --cov=app --cov-report=term-missing    # with coverage
```

Tests mock all PyTorch model loading (no GPU/weights needed). The `conftest.py` fixture `client` patches `get_whisper_model` and `get_slt_model` automatically.

### Linting & Type Checking

```bash
cd backend
ruff check app tests          # lint (line-length=100, rules: E F I B UP)
ruff check --fix app tests    # auto-fix
mypy app                      # type check (non-strict, ignore_missing_imports=true)
```

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/transcribe` | Audio file → transcribed text (Whisper local) |
| `POST` | `/api/translate-libras` | Portuguese text → Libras gloss list |
| `POST` | `/api/cultural-context` | SSE stream of idiom/cultural explanations (Claude API) |
| `GET` | `/api/signs/{gloss}` | Keyframe animation JSON for a specific gloss |
| `GET` | `/api/signs/index` | All available sign animations |
| `GET` | `/api/health` | Status of all subsystems |

### Architecture

**Model loading** — PyTorch models are singletons (`lru_cache`) loaded at startup in `app/core/pytorch_models.py`. Never instantiate models inside request handlers; always use `get_whisper_model()` and `get_slt_model()`. CPU-bound inference must run via `asyncio.get_event_loop().run_in_executor(None, ...)`.

**Translation pipeline** (3-tier fallback in `app/services/libras_service.py`):
1. PyTorch SLT seq2seq model (`sign-language-translator` package) — used unless >30% glosses are unknown
2. VLibras Government API (`vlibras.gov.br/api`)
3. Rule-based PT→Libras tokenizer (always succeeds)

**Sign animation data** — JSON keyframe files live in `backend/app/data/sign_animations/` (mirrored to `frontend/public/animations/signs/`). Fingerspelling files go in the `fingerspelling/` subdirectory. The `sign_data_service` caches up to 300 glosses via `lru_cache`.

**Cultural context** — The `cultural_service.py` (referenced by `app/routers/cultural.py`) streams SSE events using Claude API with Groq as LLM fallback. Events: `{"type":"expression",...}`, `{"type":"summary",...}`, `{"type":"done"}`.

**Settings** — `app/config.py` uses `pydantic-settings` with `lru_cache`. In tests, `monkeypatch.setenv` overrides env vars (note: `get_settings()` cache must be cleared or patched if settings need to differ between tests).

**Errors** — All domain errors extend `LibrasVozError` from `app/core/exceptions.py`. Use the subclasses (`TranscriptionError`, `TranslationError`, `AudioTooShortError`, `ModelNotReadyError`) which set appropriate HTTP status codes automatically.

### Key Dependencies

| Package | Purpose |
|---------|---------|
| `openai-whisper` | Local PyTorch ASR (no API cost) — `base` model (~145MB) on Render free tier |
| `sign-language-translator==0.3.3` | PT→Libras seq2seq via `ConcatenativeSynthesis` |
| `anthropic` | Claude API for cultural context streaming |
| `groq` | Fallback LLM for cultural context |
| `spacy` (pt_core_news_sm) | NLP for idiom/expression detection |
| `httpx` | Async HTTP client for VLibras API |

## Frontend

### Dev Setup

```bash
cd frontend
npm install
# cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev
```

Next.js 15 app with React Three Fiber (R3F) for the 3D avatar. The avatar uses skinned GLTF meshes driven by bone rotation keyframes served from `/api/signs/{gloss}`.

### Tests

```bash
cd frontend
npm run test        # vitest unit + integration
npm run test:e2e    # playwright
```

## Deploy

- **Backend**: Render.com via `backend/render.yaml` (Docker, free plan, single worker). Health check: `GET /api/health`.
- **Frontend**: Vercel via `vercel.json` (`rootDirectory: frontend`).
- **Whisper model** is downloaded at first use, not bundled in the Docker image — the `--start-period=120s` in the Dockerfile healthcheck accounts for this cold-start.
