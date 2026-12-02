"""Cut 4-direction walk frames out of a sprite concept sheet and export transparent 128x128 PNGs.

Source: public/assets/characters/rabbit_mother/reference/sprite_concept.webp
(4 rows: south/down, north/up, west/left, east/right; 4 columns: stand, step, stand, step).
The sheet has a painted background, so it is removed with rembg (isnet-general-use).

Usage (needs `pip install "rembg[cpu]" Pillow`; first run downloads the model):
  python3 tools/art/extract_sprites.py \
    public/assets/characters/rabbit_mother/reference/sprite_concept.webp \
    public/assets/characters/rabbit_mother/sprites --preview /tmp/sprites.png

Output follows docs/CHARACTER_ASSET_SPEC.md: <direction>_idle / _step_left / _step_right.png,
128x128, transparent, shared scale, feet anchored near the bottom centre.
"""
import argparse
import os

from PIL import Image, ImageFilter
from rembg import new_session, remove

COLS = [(290, 520), (530, 760), (765, 990), (995, 1230)]
ROWS = [(5, 240), (250, 475), (480, 705), (710, 945)]
DIRS = ['south', 'north', 'west', 'east']
FRAMES = {0: 'idle', 1: 'step_left', 3: 'step_right'}  # column 2 is a second stand pose; unused
SIZE = 128
ALPHA_CUTOFF = 45  # drops the soft ground shadow, keeps dark dress/feet


def clean(im: Image.Image) -> Image.Image:
    r, g, b, a = im.split()
    a = a.point(lambda v: 255 if v >= ALPHA_CUTOFF else 0)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    return Image.merge('RGBA', (r, g, b, a))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet')
    ap.add_argument('out_dir')
    ap.add_argument('--preview')
    args = ap.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)

    sheet = Image.open(args.sheet).convert('RGB')
    session = new_session('isnet-general-use')
    cells = {}
    for r, (y0, y1) in enumerate(ROWS):
        for c, (x0, x1) in enumerate(COLS):
            cells[(DIRS[r], c)] = clean(remove(sheet.crop((x0, y0, x1, y1)), session=session))

    boxes = {k: im.getbbox() for k, im in cells.items()}
    h = max(b[3] - b[1] for b in boxes.values())
    w = max(b[2] - b[0] for b in boxes.values())
    scale = min((SIZE - 6) / h, (SIZE - 4) / w)

    preview = Image.new('RGBA', (SIZE * 3, SIZE * 4), (60, 80, 60, 255))
    for r, d in enumerate(DIRS):
        bbs = [boxes[(d, c)] for c in range(4)]
        bottom = max(b[3] for b in bbs)
        cx = (min(b[0] for b in bbs) + max(b[2] for b in bbs)) / 2
        for i, (c, name) in enumerate(FRAMES.items()):
            im = cells[(d, c)]
            big = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
            out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            out.paste(big, (round(SIZE / 2 - cx * scale), round(SIZE - 2 - bottom * scale)), big)
            out.save(os.path.join(args.out_dir, f'{d}_{name}.png'), optimize=True)
            preview.paste(out, (i * SIZE, r * SIZE), out)
    if args.preview:
        preview.save(args.preview)


if __name__ == '__main__':
    main()
