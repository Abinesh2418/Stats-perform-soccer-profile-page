"""
Pydantic schemas for the generic /process endpoint.
Kept deliberately generic so any AI provider or processing
scenario can be plugged in without changing the API contract.
"""

from typing import Any
from pydantic import BaseModel, Field


class ProcessRequest(BaseModel):
    """
    Generic request body for the /process endpoint.
    - type: identifies what kind of processing to run (e.g. "player_insights")
    - payload: arbitrary JSON — validated further inside the service layer
    """
    type: str = Field(..., description="Processing type identifier")
    payload: dict[str, Any] = Field(default_factory=dict, description="Arbitrary input data")


class ProcessResponse(BaseModel):
    """
    Generic response from the /process endpoint.
    - type: echoes back the request type
    - insights: structured result dictionary
    - message: human-readable summary (optional)
    """
    type: str
    insights: dict[str, Any] = Field(default_factory=dict)
    message: str = Field("", description="Human-readable summary")
