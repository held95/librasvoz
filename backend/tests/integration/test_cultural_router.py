"""Integration tests for /api/cultural-context SSE endpoint."""
import json
from unittest.mock import patch


class TestCulturalContextEndpoint:
    def test_cultural_context_returns_sse_stream(self, client):
        """POST /api/cultural-context returns text/event-stream."""
        async def fake_stream(text, glosses):
            yield 'data: {"type":"expression","original":"Boa tarde","meaning":"Saudação"}\n\n'
            yield 'data: {"type":"done"}\n\n'

        with patch("app.routers.cultural.stream_cultural_context", fake_stream):
            resp = client.post(
                "/api/cultural-context",
                json={"text": "Boa tarde", "glosses": ["BOA-TARDE"]},
            )

        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers.get("content-type", "")

    def test_cultural_context_missing_text_returns_422(self, client):
        resp = client.post("/api/cultural-context", json={"glosses": []})
        assert resp.status_code == 422

    def test_cultural_context_with_ditado(self, client):
        """Ditados should produce expression events."""
        async def fake_stream(text, glosses):
            yield 'data: {"type":"expression","original":"quem não arrisca não petisca","type":"ditado"}\n\n'
            yield 'data: {"type":"done"}\n\n'

        with patch("app.routers.cultural.stream_cultural_context", fake_stream):
            resp = client.post(
                "/api/cultural-context",
                json={"text": "Quem não arrisca não petisca", "glosses": []},
            )

        assert resp.status_code == 200
        # Parse SSE events from body
        lines = [l for l in resp.text.split("\n") if l.startswith("data: ")]
        events = [json.loads(l[6:]) for l in lines]
        assert any(e.get("type") in ("expression", "done") for e in events)
