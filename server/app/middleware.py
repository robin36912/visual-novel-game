import uuid
from fastapi import Request, Response
from typing import Callable


async def add_correlation_id(request: Request, call_next: Callable):
    cid = request.headers.get("x-correlation-id") or str(uuid.uuid4())
    request.state.correlation_id = cid
    response: Response = await call_next(request)
    response.headers["x-correlation-id"] = cid
    return response