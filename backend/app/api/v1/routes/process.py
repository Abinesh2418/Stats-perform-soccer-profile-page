"""
Process routes — generic AI / processing endpoint.
Accepts a ProcessRequest, delegates to ai_service, returns ProcessResponse.
"""

import logging
from fastapi import APIRouter

from app.schemas.process_schema import ProcessRequest, ProcessResponse
from app.services import ai_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/process",
    response_model=ProcessResponse,
    summary="Run generic processing / AI insights",
)
async def process_data(request: ProcessRequest) -> ProcessResponse:
    """
    Generic processing endpoint.
    The `type` field selects which handler runs inside ai_service.
    """
    logger.info("POST /process  type=%s", request.type)

    # Pass the full request as a dict so the service can route internally
    result = ai_service.process({
        "type": request.type,
        "payload": request.payload,
    })

    return ProcessResponse(
        type=request.type,
        insights=result.get("insights", {}),
        message=result.get("message", ""),
    )
