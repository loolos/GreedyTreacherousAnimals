#!/usr/bin/env python3
"""Normalize dialogue portraits to a unified square WebP format.

Reads original images from art_source/portraits/<character_id>/ (kept out of
public/ so they are not shipped), optionally trims a uniform outer border /
paper frame, crops a square around a configurable focus point, resizes with
LANCZOS and writes WebP files with the SAME file names to
public/assets/characters/<character_id>/portraits/.

Requires: Python 3.8+, Pillow (pip install Pillow).

Usage (from repository root):
    python3 tools/art/normalize_portraits.py                  # all characters in config
    python3 tools/art/normalize_portraits.py --character wolf # one character
    python3 tools/art/normalize_portraits.py --dry-run        # report only, write nothing
    python3 tools/art/normalize_portraits.py --contact-sheet /tmp/before_after.png

Config: tools/art/portrait_config.json (see that file; every key is optional).
    defaults / characters.<id> / characters.<id>.files.<file name>
Later levels override earlier ones. Crop parameters:
    trim            bool   detect and remove a uniform outer border/frame
    trim_threshold  int    sum of |RGB diff| to border colour counted as "content"
    trim_coverage   float  fraction of a row/column that must be content to stop trimming
    inset           float  extra margin removed after trimming, as a fraction of the
                           trimmed short side (hides rounded frame corners)
    focus           [x, y] crop centre, normalized (0..1) in the trimmed image
    scale           float  crop side as a fraction of the trimmed short side (<=1)
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageStat
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: pip install Pillow")

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CONFIG = Path(__file__).with_name("portrait_config.json")
IMAGE_EXTS = {".webp", ".png", ".jpg", ".jpeg"}

BUILTIN_DEFAULTS = {
    "output_size": 512,
    "quality": 90,
    "trim": True,
    "trim_threshold": 60,
    "trim_coverage": 0.5,
    "inset": 0.0,
    "focus": [0.5, 0.5],
    "scale": 1.0,
}


def merged(*layers: dict) -> dict:
    out: dict = {}
    for layer in layers:
        out.update({k: v for k, v in (layer or {}).items() if k not in ("files", "_comment")})
    return out


def detect_border_box(im: Image.Image, threshold: int, coverage: float) -> tuple[int, int, int, int]:
    """Return (left, top, right, bottom) of the content inside a uniform outer border.

    The border colour is the median of the 2px outer ring. A row/column counts
    as content once more than `coverage` of its pixels differ from that colour
    by more than `threshold` (sum of absolute RGB differences).
    """
    rgb = im.convert("RGB")
    w, h = rgb.size
    ring = Image.new("RGB", (w * 2 + h * 2, 2))
    ring.paste(rgb.crop((0, 0, w, 2)), (0, 0))
    ring.paste(rgb.crop((0, h - 2, w, h)), (w, 0))
    ring.paste(rgb.crop((0, 0, 2, h)).rotate(90, expand=True), (2 * w, 0))
    ring.paste(rgb.crop((w - 2, 0, w, h)).rotate(90, expand=True), (2 * w + h, 0))
    border = tuple(int(v) for v in ImageStat.Stat(ring).median)

    px = rgb.load()

    def is_content(x: int, y: int) -> bool:
        p = px[x, y]
        return abs(p[0] - border[0]) + abs(p[1] - border[1]) + abs(p[2] - border[2]) > threshold

    def row_ok(y: int) -> bool:
        return sum(is_content(x, y) for x in range(0, w, 2)) / ((w + 1) // 2) > coverage

    def col_ok(x: int) -> bool:
        return sum(is_content(x, y) for y in range(0, h, 2)) / ((h + 1) // 2) > coverage

    limit_y, limit_x = h // 4, w // 4  # never trim more than a quarter per side
    top = next((y for y in range(limit_y) if row_ok(y)), 0)
    bottom = next((h - y for y in range(limit_y) if row_ok(h - 1 - y)), h)
    left = next((x for x in range(limit_x) if col_ok(x)), 0)
    right = next((w - x for x in range(limit_x) if col_ok(w - 1 - x)), w)
    return left, top, right, bottom


def compute_crop(im: Image.Image, p: dict) -> tuple[tuple[int, int, int, int], tuple[int, int, int, int]]:
    """Return (trim_box, square_crop_box) in source-image pixel coordinates."""
    w, h = im.size
    if p["trim"]:
        l, t, r, b = detect_border_box(im, int(p["trim_threshold"]), float(p["trim_coverage"]))
    else:
        l, t, r, b = 0, 0, w, h
    ins = round(min(r - l, b - t) * float(p["inset"]))
    l, t, r, b = l + ins, t + ins, r - ins, b - ins
    tw, th = r - l, b - t

    side = round(min(tw, th) * min(float(p["scale"]), 1.0))
    fx, fy = p["focus"]
    cx, cy = l + fx * tw, t + fy * th
    x0 = min(max(round(cx - side / 2), l), r - side)  # clamp inside the trimmed area
    y0 = min(max(round(cy - side / 2), t), b - side)
    return (l, t, r, b), (x0, y0, x0 + side, y0 + side)


def process(config: dict, source_root: Path, out_root: Path, only: str | None, dry_run: bool):
    defaults = merged(BUILTIN_DEFAULTS, config.get("defaults", {}))
    characters = config.get("characters", {})
    ids = [only] if only else sorted(characters)
    results = []
    for cid in ids:
        cconf = characters.get(cid, {})
        src_dir = source_root / cid
        if not src_dir.is_dir():
            print(f"[skip] {cid}: no source folder {src_dir}")
            continue
        out_dir = out_root / cid / "portraits"
        files = sorted(f for f in src_dir.iterdir() if f.suffix.lower() in IMAGE_EXTS)
        print(f"\n== {cid}: {len(files)} file(s)  {src_dir} -> {out_dir}")
        for f in files:
            p = merged(defaults, cconf, cconf.get("files", {}).get(f.name, {}))
            size = int(p["output_size"])
            with Image.open(f) as im:
                im.load()
                src = im.convert("RGB")
            trim_box, crop_box = compute_crop(src, p)
            side = crop_box[2] - crop_box[0]
            out = src.crop(crop_box).resize((size, size), Image.LANCZOS)
            out_path = out_dir / (f.stem + ".webp")
            note = f"UPSCALE x{size / side:.2f}" if side < size else f"downscale x{size / side:.2f}"
            print(
                f"  {f.name:<20} {src.width}x{src.height} trim={trim_box} "
                f"crop={crop_box} ({side}px) -> {size}x{size}  {note}"
            )
            if not dry_run:
                out_dir.mkdir(parents=True, exist_ok=True)
                out.save(out_path, "WEBP", quality=int(p["quality"]), method=6)
            results.append((cid, f, out_path, src, out, crop_box))
    upscaled = [r for r in results if r[5][2] - r[5][0] < int(defaults["output_size"])]
    print(f"\nDone: {len(results)} portrait(s){' (dry run, nothing written)' if dry_run else ''}.")
    if upscaled:
        print(f"Note: {len(upscaled)} portrait(s) were upscaled; source art is smaller than the target size.")
    return results


def contact_sheet(results, path: Path, thumb: int = 256):
    """Before (with crop box drawn) / after pairs, 2 pairs per row."""
    pad, label = 8, 16
    cell_w, cell_h = thumb * 2 + pad * 3, thumb + label + pad
    cols = 2
    rows = (len(results) + cols - 1) // cols
    sheet = Image.new("RGB", (cell_w * cols, cell_h * rows + pad), "white")
    d = ImageDraw.Draw(sheet)
    for i, (cid, f, _out_path, src, out, box) in enumerate(results):
        x, y = (i % cols) * cell_w + pad, (i // cols) * cell_h + pad
        s = thumb / max(src.size)
        before = src.resize((round(src.width * s), round(src.height * s)), Image.LANCZOS)
        bd = ImageDraw.Draw(before)
        bd.rectangle([round(v * s) for v in box], outline=(255, 0, 255), width=2)
        sheet.paste(before, (x, y + label))
        sheet.paste(out.resize((thumb, thumb), Image.LANCZOS), (x + thumb + pad, y + label))
        d.text((x, y + 2), f"{cid}/{f.name}  before -> after", fill="black")
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)
    print(f"Contact sheet: {path}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    ap.add_argument("--source-root", type=Path, default=REPO_ROOT / "art_source" / "portraits")
    ap.add_argument("--out-root", type=Path, default=REPO_ROOT / "public" / "assets" / "characters")
    ap.add_argument("--character", help="only process this character_id")
    ap.add_argument("--dry-run", action="store_true", help="print the report without writing files")
    ap.add_argument("--contact-sheet", type=Path, help="write a before/after PNG preview here")
    args = ap.parse_args()

    config = json.loads(args.config.read_text(encoding="utf-8")) if args.config.exists() else {}
    if args.character and args.character not in config.get("characters", {}):
        config.setdefault("characters", {})[args.character] = {}
    results = process(config, args.source_root, args.out_root, args.character, args.dry_run)
    if args.contact_sheet and results:
        contact_sheet(results, args.contact_sheet)


if __name__ == "__main__":
    main()
