#!/usr/bin/env python3
"""
Plate Callout Calibrator (1200x750 coordinate space)
Usage:
  python3 scripts/calibrate-plate.py public/projects/agent-harness-y2k.png [--out /tmp/plate-grid.png]

Prints exact 1200x750 bounding boxes of dense ink clusters in a plate image and
renders a labeled 100px coordinate-grid overlay PNG so agents can position
InteractivePlate callouts with 1px accuracy instead of guessing.
"""
import argparse
import sys
from collections import deque
from PIL import Image, ImageDraw

TARGET_W, TARGET_H = 1200, 750


def detect_clusters(im: Image.Image, thresh: int = 160, cell: int = 6):
    """Find dense ink components on a coarse grid to ignore sparse toner dust."""
    rgba = im.convert("RGBA").resize((TARGET_W, TARGET_H), Image.Resampling.BILINEAR)
    px = rgba.load()
    gw, gh = TARGET_W // cell, TARGET_H // cell
    grid = [[False] * gw for _ in range(gh)]

    for gy in range(gh):
        for gx in range(gw):
            lit = 0
            for dy in range(cell):
                for dx in range(cell):
                    r, g, b, a = px[gx * cell + dx, gy * cell + dy]
                    lum = max(r, g, b) * (a / 255.0)
                    if lum >= thresh:
                        lit += 1
            if lit >= (cell * cell) * 0.28:
                grid[gy][gx] = True

    seen = [[False] * gw for _ in range(gh)]
    boxes = []
    for y in range(gh):
        for x in range(gw):
            if not grid[y][x] or seen[y][x]:
                continue
            q = deque([(x, y)])
            seen[y][x] = True
            min_x = max_x = x
            min_y = max_y = y
            count = 0
            while q:
                cx, cy = q.popleft()
                count += 1
                min_x = min(min_x, cx)
                max_x = max(max_x, cx)
                min_y = min(min_y, cy)
                max_y = max(max_y, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < gw and 0 <= ny < gh and grid[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx] = True
                        q.append((nx, ny))
            if count >= 6:
                bx = min_x * cell
                by = min_y * cell
                bw = (max_x - min_x + 1) * cell
                bh = (max_y - min_y + 1) * cell
                boxes.append((bx, by, bw, bh, count))
    boxes.sort(key=lambda b: (b[0], b[1]))
    return rgba, boxes


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("image", help="Path to plate PNG/WebP")
    parser.add_argument("--out", default="/tmp/plate-grid.png", help="Debug overlay output path")
    args = parser.parse_args()

    im = Image.open(args.image)
    rgba, boxes = detect_clusters(im)

    # Composite on dark ground with 100px ruler grid + detected boxes
    canvas = Image.new("RGB", (TARGET_W, TARGET_H), (0, 24, 140))
    canvas.paste(rgba, (0, 0), rgba)
    draw = ImageDraw.Draw(canvas)

    for x in range(0, TARGET_W, 100):
        draw.line([(x, 0), (x, TARGET_H)], fill=(80, 140, 255), width=1)
        draw.text((x + 3, 4), str(x), fill=(255, 255, 0))
    for y in range(0, TARGET_H, 100):
        draw.line([(0, y), (TARGET_W, y)], fill=(80, 140, 255), width=1)
        draw.text((4, y + 3), str(y), fill=(255, 255, 0))

    print(f"Detected {len(boxes)} ink regions in {args.image} (1200x750 space):")
    for idx, (x, y, w, h, cells) in enumerate(boxes):
        draw.rectangle([x, y, x + w, y + h], outline=(0, 255, 140), width=2)
        draw.text((x + 3, max(0, y - 12)), f"#{idx}", fill=(0, 255, 140))
        print(f"  #{idx}: rect: [{x}, {y}, {w}, {h}]  (right={x+w}, bottom={y+h}, cells={cells})")

    canvas.save(args.out)
    print(f"Saved debug overlay -> {args.out}")


if __name__ == "__main__":
    main()
