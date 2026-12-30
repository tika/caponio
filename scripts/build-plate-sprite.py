"""Rebuild the hardware cover sprite with Pillow and WebP support."""

import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PROJECTS = ROOT / "public/projects"
TILE = (600, 375)


def read_layout():
    source = (ROOT / "src/components/PlateSprite.tsx").read_text(encoding="utf-8")
    grid = re.search(
        r"export const SPRITE_GRID\s*=\s*\{\s*cols:\s*(\d+),\s*rows:\s*(\d+),?\s*\}",
        source,
    )
    index = re.search(r"export const HARDWARE_SPRITE_INDEX[^=]*=\s*\{([^{}]*)\}", source)
    if not grid or not index:
        raise ValueError("Cannot parse SPRITE_GRID or HARDWARE_SPRITE_INDEX in PlateSprite.tsx")

    cols, rows = map(int, grid.groups())
    tiles = {}
    for line in index[1].strip().splitlines():
        entry = re.fullmatch(r'(["\']?)([\w-]+)\1:\s*\[(\d+),\s*(\d+)\],?', line.strip())
        if not entry:
            raise ValueError(f"Cannot parse sprite entry: {line}")
        slug, col, row = entry[2], int(entry[3]), int(entry[4])
        if col >= cols or row >= rows or (col, row) in tiles:
            raise ValueError(f"Invalid or occupied tile for {slug}: ({col}, {row})")
        tiles[col, row] = slug
    if not tiles:
        raise ValueError("HARDWARE_SPRITE_INDEX is empty")
    return cols, rows, tiles


def main():
    cols, rows, tiles = read_layout()
    width, height = TILE
    size = (cols * width, rows * height)
    # Only alpha varies across the plates. Keep the RGB plane uniformly white.
    alpha = Image.new("L", size)
    for (col, row), slug in tiles.items():
        with Image.open(PROJECTS / f"{slug}.png") as plate:
            rgba = plate if plate.mode == "RGBA" else plate.convert("RGBA")
            mask = rgba.getchannel("A").resize(TILE, Image.Resampling.LANCZOS)
            alpha.paste(mask, (col * width, row * height))

    sprite = Image.new("RGB", size, (255, 255, 255))
    sprite.putalpha(alpha)
    sprite.save(PROJECTS / "plates-sprite.webp", quality=80, alpha_quality=70, method=6)


if __name__ == "__main__":
    main()
