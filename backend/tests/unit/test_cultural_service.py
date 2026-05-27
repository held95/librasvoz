"""Unit tests for cultural context service."""
import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.cultural_service import (
    _build_prompt,
    _cache_key,
    _detect_expressions,
    _parse_llm_json,
    stream_cultural_context,
)


class TestDetectExpressions:
    def test_detects_greeting(self):
        results = _detect_expressions("Boa tarde, como vai você?")
        types = [r["type"] for r in results]
        assert "saudação" in types

    def test_detects_ditado(self):
        results = _detect_expressions("Quem não arrisca não petisca!")
        assert any("ditado" == r["type"] for r in results)

    def test_detects_saudade(self):
        results = _detect_expressions("Eu tenho muita saudade de você")
        originals = [r["original"] for r in results]
        assert "saudade" in originals

    def test_no_expressions_in_simple_text(self):
        results = _detect_expressions("O gato está na mesa.")
        assert results == []

    def test_case_insensitive(self):
        results = _detect_expressions("BOA TARDE!")
        assert len(results) >= 1


class TestParseLlmJson:
    def test_parses_valid_json(self):
        raw = '{"expressions": [], "cultural_summary": "ok"}'
        result = _parse_llm_json(raw)
        assert result["cultural_summary"] == "ok"

    def test_handles_markdown_fences(self):
        raw = "```json\n{\"expressions\": []}\n```"
        result = _parse_llm_json(raw)
        assert "expressions" in result

    def test_returns_empty_on_invalid_json(self):
        result = _parse_llm_json("this is not json")
        assert result == {}


class TestCacheKey:
    def test_same_inputs_same_key(self):
        k1 = _cache_key("boa tarde", ["BOA-TARDE"])
        k2 = _cache_key("boa tarde", ["BOA-TARDE"])
        assert k1 == k2

    def test_different_texts_different_key(self):
        k1 = _cache_key("boa tarde", [])
        k2 = _cache_key("bom dia", [])
        assert k1 != k2


class TestStreamCulturalContext:
    @pytest.mark.asyncio
    async def test_streams_done_event(self):
        """At minimum, stream must end with done event."""
        with patch("app.services.cultural_service._call_claude",
                   side_effect=Exception("no API")), \
             patch("app.services.cultural_service._call_groq",
                   side_effect=Exception("no Groq")):

            events = []
            async for chunk in stream_cultural_context("oi", []):
                events.append(chunk)

        done_events = [e for e in events if '"type":"done"' in e]
        assert len(done_events) == 1

    @pytest.mark.asyncio
    async def test_emits_detected_expressions_immediately(self):
        """Known expressions should be emitted before LLM call."""
        with patch("app.services.cultural_service._call_claude",
                   side_effect=Exception("no API")), \
             patch("app.services.cultural_service._call_groq",
                   side_effect=Exception("no Groq")):

            events = []
            async for chunk in stream_cultural_context("Boa tarde, tudo bem?", ["BOA-TARDE"]):
                events.append(chunk)

        # json.dumps adds space after colon, so check with space
        expression_events = [e for e in events if '"type": "expression"' in e]
        assert len(expression_events) >= 1

    @pytest.mark.asyncio
    async def test_cache_prevents_duplicate_llm_calls(self):
        """Second call with same input should use cache."""
        call_count = 0

        async def fake_claude(*args, **kwargs):
            nonlocal call_count
            call_count += 1
            yield {"type": "summary", "text": "test"}

        with patch("app.services.cultural_service._call_claude", fake_claude), \
             patch("app.services.cultural_service._cache", {}):

            # Clear cache and call twice
            from app.services import cultural_service
            cultural_service._cache.clear()

            async for _ in stream_cultural_context("unique text xyz123", ["OLA"]):
                pass
            async for _ in stream_cultural_context("unique text xyz123", ["OLA"]):
                pass

        # Second call should have used cache
        assert call_count <= 1
