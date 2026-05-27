"""Unit tests for Libras translation service."""
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.responses import LibrasTranslationResponse
from app.services.libras_service import (
    _build_response,
    _can_fingerspell,
    translate_to_libras,
)


class TestCanFingerspell:
    def test_simple_word_can_fingerspell(self):
        assert _can_fingerspell("ABC") is True

    def test_gloss_with_hyphen_cannot(self):
        assert _can_fingerspell("BOA-TARDE") is False

    def test_lowercase_cannot(self):
        assert _can_fingerspell("abc") is False

    def test_empty_cannot(self):
        assert _can_fingerspell("") is False


class TestBuildResponse:
    def test_basic_response(self):
        result = _build_response(
            glosses=["OLA", "TUDO", "BEM"],
            unknown=[],
            provider="test",
            model_version="",
        )
        assert result.glosses == ["OLA", "TUDO", "BEM"]
        assert result.gloss_string == "OLA TUDO BEM"
        assert result.provider == "test"

    def test_fingerspell_unknown_separated(self):
        result = _build_response(
            glosses=["OLA", "PYTHON"],
            unknown=["PYTHON"],
            provider="test",
            model_version="",
        )
        # PYTHON is all caps letters → can fingerspell
        assert "PYTHON" in result.fingerspell_fallback
        assert "PYTHON" not in result.unknown_glosses


class TestTranslateToLibras:
    @pytest.mark.asyncio
    async def test_uses_vlibras_when_slt_unavailable(self):
        """When SLT model is None, falls back to VLibras."""
        with patch("app.services.libras_service.slt_model_loaded", return_value=False), \
             patch("app.services.libras_service.translate_via_vlibras",
                   new_callable=AsyncMock,
                   return_value=["BOA-TARDE", "TUDO-BEM"]):

            result = await translate_to_libras("Boa tarde, tudo bem?")
            assert isinstance(result, LibrasTranslationResponse)
            assert result.glosses == ["BOA-TARDE", "TUDO-BEM"]

    @pytest.mark.asyncio
    async def test_falls_back_to_rule_based_if_vlibras_fails(self):
        """When VLibras also fails, rule-based tokenizer is used."""
        with patch("app.services.libras_service.slt_model_loaded", return_value=False), \
             patch("app.services.libras_service.translate_via_vlibras",
                   new_callable=AsyncMock,
                   side_effect=Exception("VLibras down")):

            result = await translate_to_libras("Boa tarde")
            assert isinstance(result, LibrasTranslationResponse)
            assert len(result.glosses) > 0  # Rule-based always returns something

    @pytest.mark.asyncio
    async def test_slt_fallback_when_too_many_unknown(self):
        """When SLT returns >30% unknown glosses, falls back to VLibras."""
        mock_model = MagicMock()

        with patch("app.services.libras_service.slt_model_loaded", return_value=True), \
             patch("app.services.libras_service.get_slt_model", return_value=mock_model), \
             patch("app.services.libras_service._pytorch_translate",
                   new_callable=AsyncMock,
                   return_value=["XYZABC", "QWERTY", "HELLO"]), \
             patch("app.services.libras_service._find_unknown_glosses",
                   return_value=["XYZABC", "QWERTY"]), \
             patch("app.services.libras_service.translate_via_vlibras",
                   new_callable=AsyncMock,
                   return_value=["BOA-TARDE"]):

            result = await translate_to_libras("Boa tarde")
            # Should have fallen back to VLibras
            assert result.provider in ["vlibras-api", "rule-based"]
