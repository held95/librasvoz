"""
Validates all animation JSON files in the signs directory.
Run before committing to catch malformed files early.

Usage: python scripts/validate_animations.py
"""
import json
import sys
from pathlib import Path

SIGNS_DIR = Path(__file__).parent.parent / "frontend" / "public" / "animations" / "signs"
REQUIRED_FIELDS = {"gloss", "duration_ms", "keyframes"}
REQUIRED_KEYFRAME = {"time_ms", "bones"}


def validate_file(path: Path) -> list[str]:
    errors = []
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        return [f"Invalid JSON: {e}"]

    for field in REQUIRED_FIELDS:
        if field not in data:
            errors.append(f"Missing required field: {field}")

    if "keyframes" in data:
        if not isinstance(data["keyframes"], list):
            errors.append("keyframes must be a list")
        elif len(data["keyframes"]) == 0:
            errors.append("keyframes is empty")
        else:
            for i, kf in enumerate(data["keyframes"]):
                for field in REQUIRED_KEYFRAME:
                    if field not in kf:
                        errors.append(f"keyframe[{i}] missing: {field}")
                if "bones" in kf:
                    if not isinstance(kf["bones"], dict):
                        errors.append(f"keyframe[{i}].bones must be a dict")
                    else:
                        for bone_name, angles in kf["bones"].items():
                            if not isinstance(angles, list) or len(angles) != 3:
                                errors.append(f"keyframe[{i}].bones.{bone_name} must be [x,y,z]")

    return errors


def main():
    if not SIGNS_DIR.exists():
        print(f"❌ Signs directory not found: {SIGNS_DIR}")
        print("   Run: python scripts/generate_sign_animations.py")
        sys.exit(1)

    json_files = list(SIGNS_DIR.glob("*.json")) + list(SIGNS_DIR.glob("fingerspelling/*.json"))
    json_files = [f for f in json_files if f.name != "index.json"]

    if not json_files:
        print("⚠️  No animation files found. Run generate_sign_animations.py first.")
        sys.exit(1)

    total_errors = 0
    for path in sorted(json_files):
        errors = validate_file(path)
        rel = path.relative_to(SIGNS_DIR.parent.parent.parent)
        if errors:
            print(f"❌ {rel}")
            for err in errors:
                print(f"   • {err}")
            total_errors += len(errors)
        else:
            print(f"✓ {rel}")

    print(f"\n{'✅ All valid!' if total_errors == 0 else f'❌ {total_errors} error(s) found'}")
    print(f"   {len(json_files)} files checked")
    sys.exit(0 if total_errors == 0 else 1)


if __name__ == "__main__":
    main()
