"""Cut a 3-column x 4-row walk sheet drawn on a flat black background into 128x128 transparent PNGs.

Unlike extract_sprites.py (painted background, needs rembg), a pure-black sheet only needs the
background flood-filled from the cell border, so dark outlines inside the figure stay opaque.

Usage:
  python3 tools/art/extract_sprites_black.py art_source/sprites/duck_detective/sprite_sheet.png \
    public/assets/characters/duck_detective/sprites --rows south,north,west,east --preview /tmp/s.png

--rows names each sheet row top to bottom ('_' skips a row). --mirror <dir>=<row index> builds a
direction by mirroring another row (0-based) when the sheet lacks it.
Columns: 0 = idle, 1 = step_left, 2 = step_right. Output follows docs/CHARACTER_ASSET_SPEC.md.

Small figures and extra animations (e.g. the pigeon, CH1_ART_REQUESTS §2.9.3):
  --height-frac 0.4      figure fills only this fraction of the canvas height (feet stay on the anchor)
  --frames fly_1,fly_2   frame names per column (column count follows the list)
  --scale S              force the source->canvas scale (the script prints the scale it used)
  --lift N               raise the figure N px above the anchor (take-off frames)
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageOps

SIZE = 128
BG_MAX = 28      # pixels darker than this (max channel) and connected to the border are background
FADE_LO = 6      # alpha ramps from 0 at FADE_LO to 255 at BG_MAX inside the background region
FRAMES = ['idle', 'step_left', 'step_right']


def runs(mask_1d: np.ndarray) -> list[tuple[int, int]]:
    out, start = [], None
    for i, v in enumerate(mask_1d):
        if v and start is None:
            start = i
        if not v and start is not None:
            out.append((start, i))
            start = None
    if start is not None:
        out.append((start, len(mask_1d)))
    return out


def cutout(rgb: np.ndarray) -> Image.Image:
    mx = rgb.max(axis=2).astype(int)
    dark = mx < BG_MAX
    bg = np.zeros_like(dark)
    bg[0, :] = dark[0, :]; bg[-1, :] = dark[-1, :]; bg[:, 0] = dark[:, 0]; bg[:, -1] = dark[:, -1]
    while True:  # flood fill by repeated 4-neighbour dilation inside `dark`
        grown = bg.copy()
        grown[1:, :] |= bg[:-1, :]; grown[:-1, :] |= bg[1:, :]
        grown[:, 1:] |= bg[:, :-1]; grown[:, :-1] |= bg[:, 1:]
        grown &= dark
        if (grown == bg).all():
            break
        bg = grown
    alpha = np.full(mx.shape, 255, dtype=np.uint8)
    ramp = np.clip((mx - FADE_LO) * 255 // (BG_MAX - FADE_LO), 0, 255).astype(np.uint8)
    alpha[bg] = ramp[bg]
    return Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), 'RGBA')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet')
    ap.add_argument('out_dir')
    ap.add_argument('--rows', default='south,east,west,north', help="direction per row; '_' skips a row")
    ap.add_argument('--mirror', action='append', default=[], help='<dir>=<row index>: mirror that row')
    ap.add_argument('--preview')
    ap.add_argument('--frames', default=','.join(FRAMES), help='frame name per column')
    ap.add_argument('--height-frac', type=float, default=1.0, help='max figure height as a fraction of the canvas')
    ap.add_argument('--scale', type=float, help='force the source->canvas scale')
    ap.add_argument('--lift', type=int, default=0, help='raise the figure this many px above the anchor')
    args = ap.parse_args()
    frames = args.frames.split(',')
    os.makedirs(args.out_dir, exist_ok=True)

    sheet = np.array(Image.open(args.sheet).convert('RGB'))
    fg = sheet.max(axis=2) > 30
    cols = [r for r in runs(fg.any(axis=0)) if r[1] - r[0] > 20]
    rows = [r for r in runs(fg.any(axis=1)) if r[1] - r[0] > 20]
    assert len(cols) == len(frames) and len(rows) == 4, (cols, rows)
    pad = 12
    cells: dict[tuple[int, int], Image.Image] = {}
    for ri, (y0, y1) in enumerate(rows):
        for ci, (x0, x1) in enumerate(cols):
            crop = sheet[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad]
            im = cutout(crop)
            cells[(ri, ci)] = im.crop(im.getbbox())

    plan: dict[str, tuple[int, bool]] = {}
    for ri, d in enumerate(args.rows.split(',')):
        if d != '_':
            plan[d] = (ri, False)
    for m in args.mirror:
        d, ri = m.split('=')
        plan[d] = (int(ri), True)

    h = max(im.height for im in cells.values())
    w = max(im.width for im in cells.values())
    scale = args.scale or min((SIZE - 6) * args.height_frac / h, (SIZE - 4) / w)
    print(f'scale {scale:.4f}')
    order = ['north', 'south', 'west', 'east']
    preview = Image.new('RGBA', (SIZE * len(frames), SIZE * 4), (90, 110, 80, 255))
    for pi, d in enumerate(order):
        ri, mirror = plan[d]
        for ci, name in enumerate(frames):
            im = cells[(ri, ci)]
            if mirror:
                im = ImageOps.mirror(im)
            big = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
            out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            out.paste(big, (round((SIZE - big.width) / 2), SIZE - 2 - args.lift - big.height), big)
            out.save(os.path.join(args.out_dir, f'{d}_{name}.png'), optimize=True)
            preview.paste(out, (ci * SIZE, pi * SIZE), out)
    if args.preview:
        preview.resize((SIZE * 2 * len(frames), SIZE * 8), Image.NEAREST).save(args.preview)


if __name__ == '__main__':
    main()
