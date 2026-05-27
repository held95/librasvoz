"""Pydantic request models."""
from pydantic import BaseModel, Field


class TranslateLibrasRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Texto em português")
    source_language: str = Field(default="pt-BR")


class CulturalContextRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    glosses: list[str] = Field(default_factory=list)
