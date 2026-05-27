"""
Sign animation data service.

Serves JSON keyframe files for Libras signs.
Files are stored in backend/app/data/sign_animations/
and mirrored in frontend/public/animations/signs/
"""
import json
import logging
from functools import lru_cache
from pathlib import Path

from app.models.responses import Keyframe, SignAnimationResponse

logger = logging.getLogger("librasvoz.signs")

DATA_DIR = Path(__file__).parent.parent / "data" / "sign_animations"


@lru_cache(maxsize=300)
def get_sign_animation(gloss: str) -> SignAnimationResponse | None:
    """Load sign animation data from JSON file. Cached per gloss."""
    gloss_upper = gloss.upper().strip()
    filepath = DATA_DIR / f"{gloss_upper}.json"

    if not filepath.exists():
        # Try fingerspelling directory
        fs_path = DATA_DIR / "fingerspelling" / f"{gloss_upper}.json"
        if not fs_path.exists():
            logger.debug("No animation for gloss: %s", gloss_upper)
            return None
        filepath = fs_path

    try:
        with open(filepath, encoding="utf-8") as f:
            data = json.load(f)
        return _parse_animation(data)
    except Exception as e:
        logger.error("Failed to load animation for %s: %s", gloss_upper, e)
        return None


def get_known_glosses() -> set[str]:
    """Return set of all glosses we have animation files for."""
    if not DATA_DIR.exists():
        return set()

    glosses = set()
    for path in DATA_DIR.glob("*.json"):
        if path.name != "index.json":
            glosses.add(path.stem.upper())
    return glosses


def get_index() -> dict:
    """Return the master animation index."""
    index_path = DATA_DIR / "index.json"
    if not index_path.exists():
        return _build_index()
    with open(index_path, encoding="utf-8") as f:
        return json.load(f)


def _build_index() -> dict:
    """Build index from available files."""
    if not DATA_DIR.exists():
        return {"signs": [], "total": 0}

    signs = []
    for path in sorted(DATA_DIR.glob("*.json")):
        if path.name == "index.json":
            continue
        signs.append({
            "gloss": path.stem.upper(),
            "file": path.name,
        })

    return {"signs": signs, "total": len(signs)}


def _parse_animation(data: dict) -> SignAnimationResponse:
    keyframes = [
        Keyframe(time_ms=kf["time_ms"], bones=kf["bones"])
        for kf in data.get("keyframes", [])
    ]
    return SignAnimationResponse(
        gloss=data.get("gloss", "").upper(),
        display_name=data.get("display_name", data.get("gloss", "")),
        duration_ms=data.get("duration_ms", 1000),
        keyframes=keyframes,
        hand_shape=data.get("hand_shape", ""),
        movement=data.get("movement", ""),
        available=True,
    )
