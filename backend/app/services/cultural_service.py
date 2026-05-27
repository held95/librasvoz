"""
Cultural context service — explains idioms, expressions, and Libras cultural notes.

Pipeline:
  1. Pre-process text with spaCy + regex to detect expressions (fast, offline)
  2. Call Claude API (Anthropic) with streaming → SSE to frontend
  3. Fallback to Groq (Llama 3.3) if Claude unavailable
  4. Cache results in memory (LRU, 24h TTL)
"""
import hashlib
import json
import logging
import time
from collections.abc import AsyncGenerator
from typing import Any

import spacy

from app.config import get_settings

logger = logging.getLogger("librasvoz.cultural")

# ─── In-memory cache ─────────────────────────────────────────────────────────
_cache: dict[str, tuple[float, list[dict]]] = {}
CACHE_TTL = 86_400  # 24 hours

# ─── Known Brazilian expressions ─────────────────────────────────────────────
_KNOWN_IDIOMS = {
    "quem não arrisca não petisca": {
        "type": "ditado",
        "meaning": "Para conseguir algo, é preciso correr riscos",
        "libras_note": "Em Libras, ditados são sinalizados com ênfase facial marcada e ritmo lento para enfatizar o ensinamento.",
    },
    "cada macaco no seu galho": {
        "type": "ditado",
        "meaning": "Cada pessoa deve se ocupar do que é seu",
        "libras_note": "Expressão facial de assertividade acompanha este sinal em Libras.",
    },
    "bater papo": {
        "type": "expressão",
        "meaning": "Conversar de forma descontraída",
        "libras_note": "Em Libras usa-se CONVERSAR-INFORMAL com expressão facial relaxada.",
    },
    "dar um jeito": {
        "type": "expressão",
        "meaning": "Resolver um problema de forma criativa, jeitinho brasileiro",
        "libras_note": "Conceito culturalmente forte no Brasil. Em Libras: RESOLVER-CRIATIVO com expressão de esperteza.",
    },
    "saudade": {
        "type": "conceito cultural",
        "meaning": "Sentimento de nostalgia e amor por algo/alguém ausente, único da língua portuguesa",
        "libras_note": "Em Libras, SAUDADE é sinalizado com a mão aberta no peito movendo-se levemente — expressa emoção profunda.",
    },
    "bom dia": {
        "type": "saudação",
        "meaning": "Cumprimento da manhã",
        "libras_note": "Em Libras, BOM-DIA é um sinal composto único, diferente de sinalizar BOM + DIA separadamente.",
    },
    "boa tarde": {
        "type": "saudação",
        "meaning": "Cumprimento da tarde",
        "libras_note": "BOA-TARDE em Libras usa um sinal específico para o período do dia.",
    },
    "boa noite": {
        "type": "saudação",
        "meaning": "Cumprimento da noite / despedida noturna",
        "libras_note": "Sinal composto BOA-NOITE. A expressão facial pode variar entre saudação e despedida.",
    },
}

SYSTEM_PROMPT = """Você é um educador especialista em Libras (Língua Brasileira de Sinais) e cultura surda brasileira.

Sua tarefa: Dado um texto em português e seus glosses em Libras, explique em PT-BR de forma clara e educativa:
1. Expressões idiomáticas, ditados e conceitos culturais presentes no texto
2. Como a Libras representa esse conceito (diferenças gramaticais, sinais específicos)
3. Contexto cultural da comunidade surda brasileira quando relevante

FORMATO DE RESPOSTA (JSON obrigatório):
{
  "expressions": [
    {
      "original": "texto da expressão",
      "type": "ditado|expressão|saudação|conceito cultural|gíria",
      "meaning": "o que significa em português claro",
      "libras_note": "como Libras trata este conceito (max 60 palavras)",
      "formality": "formal|neutral|informal",
      "usage_context": "quando se usa (max 40 palavras)"
    }
  ],
  "cultural_summary": "resumo geral do contexto cultural (max 80 palavras)",
  "complexity_level": "iniciante|intermediário|avançado"
}

Seja conciso. Se não há expressões especiais, retorne expressions=[].
Responda APENAS com JSON válido, sem markdown."""

# ─── NLP setup ───────────────────────────────────────────────────────────────
_nlp = None


def _get_nlp():
    global _nlp
    if _nlp is None:
        try:
            _nlp = spacy.load("pt_core_news_sm")
            logger.info("✓ spaCy pt_core_news_sm loaded")
        except OSError:
            logger.warning("spaCy model not found — using basic detection only")
            _nlp = None
    return _nlp


# ─── Main entry point ─────────────────────────────────────────────────────────


async def stream_cultural_context(
    text: str, glosses: list[str]
) -> AsyncGenerator[str, None]:
    """
    Stream cultural context as SSE events.

    Each yielded string is a raw SSE line: "data: {...}\n\n"
    """
    cache_key = _cache_key(text, glosses)

    # Check cache
    if cache_key in _cache:
        ts, events = _cache[cache_key]
        if time.time() - ts < CACHE_TTL:
            logger.info("Cache hit for cultural context")
            for event in events:
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
            yield 'data: {"type":"done"}\n\n'
            return

    # Pre-process with local detection (fast)
    detected = _detect_expressions(text)
    all_events: list[dict] = []

    # Always emit detected expressions immediately
    for expr in detected:
        # Rename expression's "type" field to "expression_type" to avoid key collision
        event = {
            "type": "expression",
            "original": expr["original"],
            "expression_type": expr["type"],
            "meaning": expr["meaning"],
            "libras_note": expr["libras_note"],
            "formality": expr.get("formality", "neutral"),
            "usage_context": expr.get("usage_context", ""),
        }
        all_events.append(event)
        yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"

    # Call LLM for full analysis
    try:
        async for event in _call_claude(text, glosses, detected):
            all_events.append(event)
            yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
    except Exception as e:
        logger.warning("Claude API error: %s — trying Groq", e)
        try:
            async for event in _call_groq(text, glosses):
                all_events.append(event)
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        except Exception as e2:
            logger.error("Groq fallback also failed: %s", e2)
            # Emit fallback summary if both LLMs fail
            fallback = {
                "type": "summary",
                "text": "Análise cultural indisponível no momento.",
            }
            all_events.append(fallback)
            yield f"data: {json.dumps(fallback, ensure_ascii=False)}\n\n"

    # Cache successful results
    _cache[cache_key] = (time.time(), all_events)
    yield 'data: {"type":"done"}\n\n'


async def _call_claude(
    text: str, glosses: list[str], already_detected: list[dict]
) -> AsyncGenerator[dict, None]:
    """Stream from Claude API and parse JSON response."""
    import anthropic

    settings = get_settings()
    if not settings.anthropic_api_key:
        raise RuntimeError("ANTHROPIC_API_KEY not configured")

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    prompt = _build_prompt(text, glosses)
    collected = ""

    with client.messages.stream(
        model="claude-haiku-4-5-20251001",  # Fast + cheap for cultural context
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        for delta in stream.text_stream:
            collected += delta

    # Parse the complete JSON response
    parsed = _parse_llm_json(collected)
    for expr in parsed.get("expressions", []):
        # Don't re-emit already detected ones
        if not any(d["original"].lower() == expr.get("original", "").lower() for d in already_detected):
            yield {"type": "expression", **expr}

    summary = parsed.get("cultural_summary", "")
    if summary:
        yield {"type": "summary", "text": summary, "complexity": parsed.get("complexity_level", "iniciante")}


async def _call_groq(text: str, glosses: list[str]) -> AsyncGenerator[dict, None]:
    """Groq LLM fallback (Llama 3.3 70B — fast and free tier)."""
    from groq import Groq  # type: ignore[import]

    settings = get_settings()
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY not configured")

    client = Groq(api_key=settings.groq_api_key)
    prompt = _build_prompt(text, glosses)

    completion = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        max_tokens=1024,
        temperature=0.3,
    )

    collected = completion.choices[0].message.content or ""
    parsed = _parse_llm_json(collected)

    for expr in parsed.get("expressions", []):
        yield {"type": "expression", **expr}

    summary = parsed.get("cultural_summary", "")
    if summary:
        yield {"type": "summary", "text": summary, "complexity": parsed.get("complexity_level", "iniciante")}


# ─── Helpers ──────────────────────────────────────────────────────────────────


def _detect_expressions(text: str) -> list[dict]:
    """Fast local detection of known Brazilian expressions."""
    text_lower = text.lower()
    found = []
    for phrase, info in _KNOWN_IDIOMS.items():
        if phrase in text_lower:
            found.append({
                "original": phrase,
                "type": info["type"],
                "meaning": info["meaning"],
                "libras_note": info["libras_note"],
                "formality": "neutral",
                "usage_context": "",
            })
    return found


def _build_prompt(text: str, glosses: list[str]) -> str:
    gloss_str = " ".join(glosses) if glosses else "N/A"
    return f'Texto: "{text}"\nGlosses Libras: {gloss_str}'


def _parse_llm_json(raw: str) -> dict[str, Any]:
    """Extract JSON from LLM response, handling markdown fences."""
    raw = raw.strip()
    # Remove markdown fences if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip().rstrip("`").strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        logger.warning("Failed to parse LLM JSON response")
        return {}


def _cache_key(text: str, glosses: list[str]) -> str:
    content = f"{text}|{'|'.join(sorted(glosses))}"
    return hashlib.md5(content.encode()).hexdigest()
