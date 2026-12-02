"""Response compression limited to JSON bodies."""

from starlette.datastructures import Headers
from starlette.middleware.gzip import GZipMiddleware, GZipResponder
from starlette.types import ASGIApp, Message, Receive, Scope, Send


class _JsonGZipResponder(GZipResponder):
    """Compress only `application/json`; images, ZIP and streams pass through."""

    async def send_with_compression(self, message: Message) -> None:
        await super().send_with_compression(message)
        if message["type"] == "http.response.start":
            content_type = Headers(raw=message["headers"]).get("content-type", "")
            if not content_type.startswith("application/json"):
                self.content_type_is_excluded = True


class JsonGZipMiddleware(GZipMiddleware):
    """GZip for large JSON responses only (token auth in headers, no cookies)."""

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        accepts_gzip = scope["type"] == "http" and "gzip" in Headers(scope=scope).get(
            "Accept-Encoding", ""
        )
        if not accepts_gzip:
            await self.app(scope, receive, send)
            return
        responder: ASGIApp = _JsonGZipResponder(
            self.app, self.minimum_size, compresslevel=self.compresslevel
        )
        await responder(scope, receive, send)
