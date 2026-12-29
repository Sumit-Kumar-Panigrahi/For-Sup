#!/usr/bin/env python3
"""
Offline preprocessor for the cinematic Fireworks Photo Reveal.
================================================================

Loads the original supplied photograph, honours its EXIF orientation (the
supplied file is stored sideways with EXIF orientation 8 and becomes an
upright 1599 x 899 landscape image), keeps the full frame and aspect ratio
(no crop, no stretch, no redraw, no beautification) and samples the real RGB
pixels on a dense uniform grid.

At the default target (~36,000 particles, roughly 253 x 142 cells) each cell
is only ~6 source pixels wide, so eyes, jewellery, the rose and fabric details
stay crisp while every particle still overlaps its neighbours closely enough
to read as one continuous photograph on a phone screen. Colours are resampled
with Lanczos filtering, which is sharper than a box average yet still derives
every colour from the original pixels (no grading, painting or smoothing).

The sampled colours and positions are written to a compact JSON file that the
Three.js scene turns into thousands of GPU particles:

    public/media/fireworks/photo-particles.json

Layout
------
* ``cols`` x ``rows`` jittered grid, ordered row by row (top -> bottom).
* ``positions`` : base64 of little-endian uint16 pairs.  x runs left -> right
  and y runs top -> bottom, both normalised to 0..65535 across the full photo.
* ``colors``    : base64 of RGB bytes (0..255) in sRGB, one triple per particle.
  They are the resampled colours of the original photograph.

Usage
-----
    python scripts/generate-fireworks-photo.py
    python scripts/generate-fireworks-photo.py --input path/to/photo.jpg --output path/to/out.json
    python scripts/generate-fireworks-photo.py --target 36000 --jitter 0.28

Requires Pillow (``pip install pillow``).  No other dependency is needed.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:  # pragma: no cover - friendly message for a missing optional dependency
    print(
        "Pillow is required to decode and sample the photograph.\n"
        "Install it with:  pip install pillow",
        file=sys.stderr,
    )
    raise SystemExit(1)

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = ROOT / "public" / "media" / "photos" / "fireworks" / "photo.jpg"
DEFAULT_OUTPUT = ROOT / "public" / "media" / "fireworks" / "photo-particles.json"
DEFAULT_TARGET = 36000


class Lcg:
    """Tiny deterministic PRNG so regenerating gives identical particle data."""

    def __init__(self, seed: int) -> None:
        self.state = seed & 0xFFFFFFFF

    def random(self) -> float:
        self.state = (1664525 * self.state + 1013904223) & 0xFFFFFFFF
        return self.state / 4294967296.0


def build_particles(image: Image.Image, target: int, jitter: float, seed: int) -> dict:
    """Sample ``image`` (already upright, RGB) into a jittered colour grid."""
    width, height = image.size
    aspect = width / height

    # cols / rows follow the photo aspect ratio so every cell is square in
    # normalised photo space (an isotropic grid on screen as well).
    cols = max(8, int(round(math.sqrt(target * aspect))))
    rows = max(8, int(round(cols / aspect)))
    # Re-balance rows/cols so cols * rows lands as close to target as possible.
    while cols * rows < target * 0.985:
        cols += 1
        rows = max(8, int(round(cols / aspect)))

    # Lanczos down-sampling keeps far more edge detail than a plain box average
    # (eyes, lashes, jewellery, the rose petals) while every colour still comes
    # directly from the original pixels. Nothing is blurred, painted or graded.
    cells = image.resize((cols, rows), Image.Resampling.LANCZOS)
    pixels = cells.load()

    rng = Lcg(seed)
    positions = bytearray(cols * rows * 4)
    colors = bytearray(cols * rows * 3)
    pos = 0
    col = 0
    for row in range(rows):
        for column in range(cols):
            r, g, b = pixels[column, row]
            # Deterministic sub-cell jitter gives the assembled image an
            # organic, sparkling-particle feel. Kept small (±0.1 cell) so it
            # never opens visible gaps or clumps between neighbouring points.
            fx = 0.5 + (rng.random() - 0.5) * 0.72 * jitter
            fy = 0.5 + (rng.random() - 0.5) * 0.72 * jitter
            nx = min(1.0, max(0.0, (column + fx) / cols))
            ny = min(1.0, max(0.0, (row + fy) / rows))
            struct.pack_into("<HH", positions, pos, int(round(nx * 65535)), int(round(ny * 65535)))
            colors[col : col + 3] = bytes((r, g, b))
            pos += 4
            col += 3

    count = cols * rows
    return {
        "source": "photo.jpg",
        "sourceSha256": "",
        "sourceWidth": width,
        "sourceHeight": height,
        "width": width,
        "height": height,
        "aspect": round(aspect, 8),
        "cols": cols,
        "rows": rows,
        "count": count,
        "jitter": jitter,
        "encoding": "base64",
        "layout": {
            "positions": "uint16 little-endian x,y pairs; x left->right, y top->bottom; 0..65535",
            "colors": "uint8 r,g,b triples in sRGB (0..255), same order as positions",
        },
        "positions": base64.b64encode(bytes(positions)).decode("ascii"),
        "colors": base64.b64encode(bytes(colors)).decode("ascii"),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Sample the original photograph into particle positions and RGB colours."
    )
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT, help="source photograph")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="JSON output file")
    parser.add_argument(
        "--target",
        type=int,
        default=DEFAULT_TARGET,
        help="approximate number of particles (default: %(default)s)",
    )
    parser.add_argument(
        "--jitter",
        type=float,
        default=0.28,
        help="sub-cell position jitter, 0 = perfectly regular grid (default: %(default)s)",
    )
    parser.add_argument("--seed", type=int, default=18012007, help="deterministic jitter seed")
    args = parser.parse_args()

    if not args.input.exists():
        print(f"Photograph not found: {args.input}", file=sys.stderr)
        print(
            "Place the original supplied photograph at public/media/photos/fireworks/photo.jpg "
            "or pass --input <path>.",
            file=sys.stderr,
        )
        raise SystemExit(1)

    original_bytes = args.input.read_bytes()
    with Image.open(args.input) as opened:
        exif_orientation = opened.getexif().get(274, 1)
        stored_size = opened.size
        upright = ImageOps.exif_transpose(opened)
        rgb = upright.convert("RGB")
        data = build_particles(rgb, max(400, args.target), max(0.0, min(1.0, args.jitter)), args.seed)

    data["source"] = args.input.name
    data["sourceSha256"] = hashlib.sha256(original_bytes).hexdigest()
    data["exifOrientation"] = int(exif_orientation)
    data["storedWidth"], data["storedHeight"] = stored_size

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")

    payload_kb = args.output.stat().st_size / 1024
    print("Fireworks photo preprocessor")
    print(f"  source      : {args.input}")
    print(f"  sha256      : {data['sourceSha256']}")
    print(
        f"  stored size : {data['storedWidth']} x {data['storedHeight']}  "
        f"(EXIF orientation {exif_orientation} -> upright {data['width']} x {data['height']})"
    )
    print(f"  aspect      : {data['aspect']:.5f} (preserved, no crop)")
    print(f"  grid        : {data['cols']} x {data['rows']} = {data['count']} particles")
    print(f"  output      : {args.output}  ({payload_kb:.1f} KB)")


if __name__ == "__main__":
    main()
