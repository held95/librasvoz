"""Pydantic response models."""
from typing import Optional

from pydantic import BaseModel, Field


class TranscriptionResponse(BaseModel):
    text: str
    language: str = "pt-BR"
    confidence: float = Field(ge=0.0, le=1.0)
    duration_seconds: float
    provider: str = "whisper-local"


class LibrasTranslationResponse(BaseModel):
    glosses: list[str]
    gloss_string: str
    provider: str
    model_version: str = ""
    unknown_glosses: list[str] = Field(default_factory=list)
    fingerspell_fallback: list[str] = Field(default_factory=list)


class BoneRotation(BaseModel):
    """Euler angles [x, y, z] in radians."""
    x: float
    y: float
    z: float


class Keyframe(BaseModel):
    time_ms: int
    bones: dict[str, list[float]]  # bone_name → [x, y, z]


class SignAnimationResponse(BaseModel):
    gloss: str
    display_name: str
    duration_ms: int
    keyframes: list[Keyframe]
    hand_shape: str = ""
    movement: str = ""
    available: bool = True


class HealthResponse(BaseModel):
    status: str = "ok"
    pytorch_loaded: bool = False
    whisper_loaded: bool = False
    slt_model_loaded: bool = False
    vlibras_reachable: bool = False
    anthropic_configured: bool = False
    groq_configured: bool = False


class ErrorResponse(BaseModel):
    error: str
    detail: str
    request_id: Optional[str] = None
