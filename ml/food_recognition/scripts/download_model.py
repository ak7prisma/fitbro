from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import get_settings
from app.services.detector import FoodDetector

REPO_API = "https://huggingface.co/api/models/{repo_id}"
FILE_URL = "https://huggingface.co/{repo_id}/resolve/main/{filename}"
CONFIG_URL = "https://huggingface.co/{repo_id}/resolve/main/config.json"


def fetch_json(url: str) -> dict:
    with urllib.request.urlopen(url, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=120) as resp, target.open("wb") as out:
        while chunk := resp.read(1024 * 1024):
            out.write(chunk)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Redownload weights if already present")
    args = parser.parse_args()

    settings = get_settings()
    repo_api = REPO_API.format(repo_id=settings.model_repo_id)
    repo_info = fetch_json(repo_api)

    print("Repository files:")
    for sibling in repo_info.get("siblings", []):
        print(" -", sibling.get("rfilename"))

    filenames = {s.get("rfilename") for s in repo_info.get("siblings", [])}
    weight_name = "model.pt"
    if weight_name not in filenames:
        candidates = sorted(f for f in filenames if f and f.lower().endswith((".pt", ".pth")))
        if not candidates:
            raise SystemExit("No .pt/.pth weights found in repository")
        weight_name = candidates[0]

    config = fetch_json(CONFIG_URL.format(repo_id=settings.model_repo_id))
    target = settings.resolved_model_path
    if target.exists() and not args.force:
        print(f"Using existing weights: {target}")
    else:
        url = FILE_URL.format(repo_id=settings.model_repo_id, filename=weight_name)
        print(f"Downloading {url} -> {target}")
        download_file(url, target)

    detector = FoodDetector(
        model_path=str(target),
        device=settings.model_device,
        confidence=settings.model_confidence,
        image_size=settings.model_image_size,
    )
    detector.load()
    class_names = detector.class_names

    print(f"Ultralytics load OK: {target}")
    print(f"Classes ({len(class_names)}):")
    for idx, name in sorted(class_names.items()):
        print(f"  {idx}: {name}")

    meta = {
        "source": f"https://huggingface.co/{settings.model_repo_id}",
        "weight_file": weight_name,
        "local_path": target.name,
        "class_count": len(class_names),
        "class_names": {str(k): v for k, v in sorted(class_names.items())},
        "repo_config": config,
        "note": "Pretrained model only. No training or fine-tuning performed.",
    }
    meta_path = target.parent / "model-meta.json"
    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {meta_path}")


if __name__ == "__main__":
    main()
