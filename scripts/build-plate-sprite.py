"""Rebuild the hardware cover sprite and its layout with Pillow and WebP support."""

import hashlib
import json
import math
from io import BytesIO

from PIL import Image

from catalogue import ROOT, read_projects

TILE = (600, 375)
SPRITE = ROOT / "public/projects/plates-sprite.webp"
MANIFEST = ROOT / "src/data/plates.json"


def main():
    hardware = [p for p in read_projects() if p["category"] == "hardware"]
    columns = math.ceil(math.sqrt(len(hardware)))
    rows = math.ceil(len(hardware) / columns)
    width, height = TILE
    # Only alpha varies across the plates. Keep the RGB plane uniformly white.
    alpha = Image.new("L", (columns * width, rows * height))
    sources = hashlib.sha256()
    for index, project in enumerate(hardware):
        data = (ROOT / "public" / project["coverImage"].lstrip("/")).read_bytes()
        sources.update(data)
        with Image.open(BytesIO(data)) as plate:
            mask = plate.getchannel("A").resize(TILE, Image.Resampling.LANCZOS)
            row, col = divmod(index, columns)
            alpha.paste(mask, (col * width, row * height))

    sprite = Image.new("RGB", alpha.size, "white")
    sprite.putalpha(alpha)
    sprite.save(SPRITE, quality=80, alpha_quality=70, method=6)
    manifest = {
        "columns": columns,
        "slugs": [p["slug"] for p in hardware],
        "revision": hashlib.sha256(SPRITE.read_bytes()).hexdigest()[:12],
        "sources": sources.hexdigest(),
    }
    MANIFEST.write_text(json.dumps(manifest, indent="\t") + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
