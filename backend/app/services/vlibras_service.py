"""
VLibras Government API client (fallback for Libras translation).

Official Brazilian government service for Portuguese → Libras.
Used as fallback when PyTorch SLT model is unavailable or returns too many unknowns.
"""
import logging
import re

import httpx

logger = logging.getLogger("librasvoz.vlibras")

VLIBRAS_BASE_URL = "https://vlibras.gov.br/api"
REQUEST_TIMEOUT = 10.0

# Known VLibras gloss patterns for common Portuguese words
_GREETING_MAP = {
    "bom dia": "BOM-DIA",
    "boa tarde": "BOA-TARDE",
    "boa noite": "BOA-NOITE",
    "olá": "OLA",
    "oi": "OI",
    "tchau": "TCHAU",
    "obrigado": "OBRIGADO",
    "obrigada": "OBRIGADO",
    "por favor": "POR-FAVOR",
    "desculpa": "DESCULPA",
    "sim": "SIM",
    "não": "NAO",
    "tudo bem": "TUDO-BEM",
    "como vai": "COMO-VAI",
}


async def translate_via_vlibras(text: str) -> list[str]:
    """
    Translate Portuguese text to Libras glosses via VLibras API.

    Returns list of gloss strings, e.g. ["BOA-TARDE", "COMO", "VAI", "VOCE"]
    Falls back to rule-based tokenization if API is unavailable.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            resp = await client.get(
                f"{VLIBRAS_BASE_URL}/translate",
                params={"text": text},
            )
            resp.raise_for_status()
            data = resp.json()
            glosses = _parse_vlibras_response(data)
            if glosses:
                logger.info("VLibras returned %d glosses", len(glosses))
                return glosses
    except Exception as e:
        logger.warning("VLibras API error: %s — using rule-based fallback", e)

    return _rule_based_tokenize(text)


def _parse_vlibras_response(data: dict | list) -> list[str]:
    """Parse VLibras API response into gloss list."""
    if isinstance(data, list):
        return [str(g).upper().replace(" ", "-") for g in data if g]
    if isinstance(data, dict):
        # VLibras may return {"gloss": "BOA-TARDE COMO VOCE", ...}
        gloss_str = data.get("gloss", data.get("translation", ""))
        if gloss_str:
            return [g.strip().upper() for g in gloss_str.split() if g.strip()]
    return []


def _rule_based_tokenize(text: str) -> list[str]:
    """
    Simple rule-based PT-BR → Libras gloss tokenizer.

    Libras grammar differs from Portuguese (SOV order, no articles/prepositions).
    This is a minimal fallback — the PyTorch model does much better.
    """
    text_lower = text.lower().strip()

    # Check known multi-word phrases first
    for phrase, gloss in _GREETING_MAP.items():
        text_lower = text_lower.replace(phrase, gloss)

    # Remove articles and common prepositions (Libras omits them)
    stop_words = {"o", "a", "os", "as", "um", "uma", "de", "do", "da", "em", "no", "na",
                  "para", "com", "que", "se", "por", "mais", "como", "mas", "ou"}

    tokens = re.findall(r"[A-Za-zÀ-ú\-]+", text_lower)
    glosses = []
    for token in tokens:
        if token.upper() in _GREETING_MAP.values():
            # Already a gloss from phrase replacement
            glosses.append(token.upper())
        elif token.lower() not in stop_words and len(token) > 1:
            glosses.append(token.upper())

    return glosses if glosses else ["VOCE", "DIZER", "O-QUE"]


async def check_vlibras_reachable() -> bool:
    """Health check for VLibras API."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(VLIBRAS_BASE_URL, follow_redirects=True)
            return resp.status_code < 500
    except Exception:
        return False
