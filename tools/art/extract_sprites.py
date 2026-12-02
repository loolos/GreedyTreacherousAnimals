"""Cut 4-direction walk frames out of a walking sprite sheet and export transparent 128x128 PNGs.

Rows are always south/down, north/up, west/left, east/right. Cell boxes and which columns
become idle / step_left / step_right come from a preset (--layout). The background (painted
or plain) is removed with rembg (isnet-general-use).

Presets:
  rabbit_mother  public/assets/characters/rabbit_mother/reference/sprite_concept.webp
                 4 columns: stand, step, stand, step (column 2 unused)
  duck_roommate  art_source/sheets/duck_roommate.png (right half; black background)
                 3 columns: idle, step_left, step_right
  wolf           art_source/sheets/wolf.png (black background)
                 3 columns: idle, step_left, step_right

Usage (needs `pip install "rembg[cpu]" Pillow`; first run downloads the model):
  python3 tools/art/extract_sprites.py \
    public/assets/characters/rabbit_mother/reference/sprite_concept.webp \
    public/assets/characters/rabbit_mother/sprites --preview /tmp/sprites.png
  python3 tools/art/extract_sprites.py --layout duck_roommate \
    art_source/sheets/duck_roommate.png \
    public/assets/characters/duck_roommate/sprites --preview /tmp/duck.png

Output follows docs/CHARACTER_ASSET_SPEC.md: <direction>_idle / _step_left / _step_right.png,
128x128, transparent, shared scale, feet anchored near the bottom centre.
"""
import argparse
import os

from PIL import Image, ImageChops, ImageFilter
from rembg import new_session, remove

LAYOUTS = {
    'rabbit_mother': {
        'cols': [(290, 520), (530, 760), (765, 990), (995, 1230)],
        'rows': [(5, 240), (250, 475), (480, 705), (710, 945)],
        'frames': {0: 'idle', 1: 'step_left', 3: 'step_right'},  # column 2 is a second stand pose
    },
    'duck_roommate': {
        'cols': [(1044, 1199), (1209, 1364), (1374, 1526)],
        'rows': [(16, 254), (252, 490), (498, 726), (733, 961)],
        'frames': {0: 'idle', 1: 'step_left', 2: 'step_right'},
        'black_bg': True,
    },
    'wolf': {
        'cols': [(85, 291), (416, 650), (774, 1002)],
        'rows': [(2, 339), (358, 705), (718, 1046), (1058, 1385)],
        'frames': {0: 'idle', 1: 'step_left', 2: 'step_right'},
        'black_bg': True,
    },
}
DIRS = ['south', 'north', 'west', 'east']
SIZE = 128
ALPHA_CUTOFF = 45  # drops the soft ground shadow, keeps dark dress/feet


BLACK_MAX = 8  # on pure-black sheets, pixels this dark may be background (e.g. gaps between legs)
BLOB_SIZE = 9  # ...but only in blobs wider than ink lines


def clean(im: Image.Image, black_bg: bool = False) -> Image.Image:
    r, g, b, a = im.split()
    a = a.point(lambda v: 255 if v >= ALPHA_CUTOFF else 0)
    if black_bg:
        # Pure-black blobs (opening removes thin ink lines, which are also black) are background.
        black = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v <= BLACK_MAX else 0)
        blobs = black.filter(ImageFilter.MinFilter(BLOB_SIZE)).filter(ImageFilter.MaxFilter(BLOB_SIZE))
        a = ImageChops.subtract(a, blobs)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    return Image.merge('RGBA', (r, g, b, a))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet')
    ap.add_argument('out_dir')
    ap.add_argument('--preview')
    ap.add_argument('--layout', choices=sorted(LAYOUTS), default='rabbit_mother')
    args = ap.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    layout = LAYOUTS[args.layout]
    cols, rows, frames = layout['cols'], layout['rows'], layout['frames']

    sheet = Image.open(args.sheet).convert('RGB')
    session = new_session('isnet-general-use')
    cells = {}
    for r, (y0, y1) in enumerate(rows):
        for c, (x0, x1) in enumerate(cols):
            cells[(DIRS[r], c)] = clean(
                remove(sheet.crop((x0, y0, x1, y1)), session=session), layout.get('black_bg', False)
            )

    boxes = {k: im.getbbox() for k, im in cells.items()}
    h = max(b[3] - b[1] for b in boxes.values())
    w = max(b[2] - b[0] for b in boxes.values())
    scale = min((SIZE - 6) / h, (SIZE - 4) / w)

    preview = Image.new('RGBA', (SIZE * 3, SIZE * 4), (60, 80, 60, 255))  # 3 frames x 4 directions
    for r, d in enumerate(DIRS):
        bbs = [boxes[(d, c)] for c in range(len(cols))]
        bottom = max(b[3] for b in bbs)
        cx = (min(b[0] for b in bbs) + max(b[2] for b in bbs)) / 2
        for i, (c, name) in enumerate(frames.items()):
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
