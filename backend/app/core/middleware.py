"""Request logging and rate limiting middleware."""
import time
import uuid
import logging

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger("librasvoz")


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = str(uuid.uuid4())[:8]
        start = time.perf_counter()

        logger.info(
            "→ %s %s [%s]",
            request.method,
            request.url.path,
            request_id,
        )

        response = await call_next(request)
        elapsed = (time.perf_counter() - start) * 1000

        logger.info(
            "← %s %s [%s] %.1fms",
            response.status_code,
            request.url.path,
            request_id,
            elapsed,
        )
        response.headers["X-Request-ID"] = request_id
        return response
