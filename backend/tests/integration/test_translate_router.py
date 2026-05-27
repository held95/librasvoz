"""Integration tests for /api/translate-libras endpoint."""
from unittest.mock import AsyncMock, patch

import pytest


class TestTranslateLibrasEndpoint:
    def test_translate_returns_glosses(self, client):
        """POST /api/translate-libras returns gloss list."""
        with patch(
            "app.routers.translate.translate_to_libras",
            new_callable=AsyncMock,
        ) as mock_translate:
            from app.models.responses import LibrasTranslationResponse

            mock_translate.return_value = LibrasTranslationResponse(
                glosses=["BOA-TARDE", "TUDO-BEM"],
                gloss_string="BOA-TARDE TUDO-BEM",
                provider="test",
            )

            resp = client.post(
                "/api/translate-libras",
                json={"text": "Boa tarde, tudo bem?"},
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["glosses"] == ["BOA-TARDE", "TUDO-BEM"]
        assert data["provider"] == "test"

    def test_translate_empty_text_returns_422(self, client):
        """Empty text should return 422."""
        resp = client.post("/api/translate-libras", json={"text": ""})
        assert resp.status_code == 422

    def test_translate_missing_body_returns_422(self, client):
        resp = client.post("/api/translate-libras")
        assert resp.status_code == 422

    def test_translate_long_text(self, client):
        """Text at max length (2000 chars) should work."""
        with patch(
            "app.routers.translate.translate_to_libras",
            new_callable=AsyncMock,
        ) as mock:
            from app.models.responses import LibrasTranslationResponse

            mock.return_value = LibrasTranslationResponse(
                glosses=["TEXTO", "LONGO"],
                gloss_string="TEXTO LONGO",
                provider="test",
            )

            resp = client.post(
                "/api/translate-libras",
                json={"text": "a" * 2000},
            )
        assert resp.status_code == 200
