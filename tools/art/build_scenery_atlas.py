#!/usr/bin/env python3
"""Builds the scenery atlas from the Ninja Adventure asset pack (CC0, Pixel-boy & AAA).

Only the tiles listed in SPRITES are copied, packed into one PNG:
  public/assets/scenery/ninja_tiles.png
and their rectangles are written to:
  src/scenery/atlas.gen.ts

Usage (the pack is not stored in the repo; unzip it anywhere first):
  python3 -I tools/art/build_scenery_atlas.py "/path/to/Ninja Adventure - Asset Pack"

Coordinates below are in 16 px tiles of the source sheet: (file, col, row, w, h, flags).
flags: 'm' mirrors horizontally.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

TS = 'Backgrounds/Tilesets/'
FLOOR = TS + 'TilesetFloor.png'
DETAIL = TS + 'TilesetFloorDetail.png'
NATURE = TS + 'TilesetNature.png'
HOUSE = TS + 'TilesetHouse.png'
ELEMENT = TS + 'TilesetElement.png'
INTERIOR_FLOOR = TS + 'Interior/TilesetInteriorFloor.png'
WALL = TS + 'Interior/TilesetWallSimple.png'
BED = TS + 'tileset_bed.png'
CAMP = TS + 'tileset_camp.png'

SPRITES: dict[str, tuple] = {
    # Light grass and its plain variants
    'grass0': (FLOOR, 0, 12, 1, 1), 'grass1': (FLOOR, 1, 12, 1, 1), 'grass2': (FLOOR, 2, 12, 1, 1),
    'grass3': (FLOOR, 3, 12, 1, 1), 'grass4': (FLOOR, 4, 12, 1, 1), 'grass5': (FLOOR, 2, 11, 1, 1),
    'grass6': (FLOOR, 3, 11, 1, 1),
    # Dark grass (under trees, alley)
    'dgrass0': (FLOOR, 11, 12, 1, 1), 'dgrass1': (FLOOR, 12, 12, 1, 1), 'dgrass2': (FLOOR, 13, 12, 1, 1),
    # Dirt on light grass: 3x3 block, vertical strip, horizontal strip, single patch
    'dirt_nw': (FLOOR, 0, 7, 1, 1), 'dirt_n': (FLOOR, 1, 7, 1, 1), 'dirt_ne': (FLOOR, 2, 7, 1, 1),
    'dirt_w': (FLOOR, 0, 8, 1, 1), 'dirt_c': (FLOOR, 1, 8, 1, 1), 'dirt_e': (FLOOR, 2, 8, 1, 1),
    'dirt_sw': (FLOOR, 0, 9, 1, 1), 'dirt_s': (FLOOR, 1, 9, 1, 1), 'dirt_se': (FLOOR, 2, 9, 1, 1),
    'dirt_vn': (FLOOR, 3, 7, 1, 1), 'dirt_v': (FLOOR, 3, 8, 1, 1), 'dirt_vs': (FLOOR, 3, 9, 1, 1),
    'dirt_hw': (FLOOR, 0, 10, 1, 1), 'dirt_h': (FLOOR, 1, 10, 1, 1), 'dirt_he': (FLOOR, 2, 10, 1, 1),
    'dirt_o': (FLOOR, 3, 10, 1, 1),
    # Paving
    'pave0': (INTERIOR_FLOOR, 6, 13, 1, 1), 'pave1': (INTERIOR_FLOOR, 7, 13, 1, 1),
    'dpave0': (INTERIOR_FLOOR, 16, 13, 1, 1), 'dpave1': (INTERIOR_FLOOR, 17, 13, 1, 1),
    'dpave2': (INTERIOR_FLOOR, 16, 14, 1, 1), 'dpave3': (INTERIOR_FLOOR, 17, 14, 1, 1),
    'tile0': (INTERIOR_FLOOR, 6, 7, 1, 1),
    'wood0': (INTERIOR_FLOOR, 12, 0, 1, 1),
    # Interior wall frame (3x3 picked from the 5x5 frame)
    'wall_nw': (WALL, 0, 0, 1, 1), 'wall_n': (WALL, 3, 0, 1, 1), 'wall_ne': (WALL, 4, 0, 1, 1),
    'wall_w': (WALL, 0, 1, 1, 1), 'wall_e': (WALL, 4, 1, 1, 1),
    'wall_sw': (WALL, 0, 4, 1, 1), 'wall_s': (WALL, 3, 4, 1, 1), 'wall_se': (WALL, 4, 4, 1, 1),
    # Ground details
    'tuft0': (DETAIL, 0, 2, 1, 1), 'tuft1': (DETAIL, 1, 2, 1, 1), 'tuft2': (DETAIL, 2, 2, 1, 1),
    'tuft3': (DETAIL, 3, 2, 1, 1), 'pebbles': (DETAIL, 4, 0, 1, 1), 'twigs': (DETAIL, 6, 0, 1, 1),
    'flowers_pink': (DETAIL, 3, 0, 1, 1),
    'flowers_red': (DETAIL, 5, 2, 1, 1), 'sprout': (DETAIL, 6, 2, 1, 1), 'sprout_big': (DETAIL, 7, 2, 1, 1),
    'letter': ('Items/Other/Letter.png', 0, 0, 1, 1),
    # Nature
    'tree_round': (NATURE, 0, 0, 2, 2), 'tree_pine': (NATURE, 2, 0, 2, 2), 'tree_dead': (NATURE, 4, 0, 2, 2),
    'bush0': (NATURE, 0, 10, 1, 1), 'bush1': (NATURE, 1, 10, 1, 1), 'bush2': (NATURE, 2, 10, 1, 1),
    'sunflower': (NATURE, 0, 11, 1, 1),
    # Buildings
    'cottage': (HOUSE, 0, 0, 4, 3, 'm'),        # door ends up in column 2
    'cottage_b': (HOUSE, 8, 0, 4, 3, 'm'),      # beige walls, door in column 2
    'hut_thatch': (HOUSE, 3, 7, 3, 3),
    'door_wood': (HOUSE, 2, 3, 1, 1),
    'window_lattice': (HOUSE, 3, 3, 1, 1),     # 老三书房的格子窗
    'roof_red_w': (HOUSE, 12, 1, 1, 1), 'roof_red': (HOUSE, 13, 1, 1, 1), 'roof_red_e': (HOUSE, 15, 1, 1, 1),
    'wall_red_w': (HOUSE, 12, 2, 1, 1), 'wall_red_e': (HOUSE, 15, 2, 1, 1),
    'wall_beige': (HOUSE, 6, 2, 1, 1), 'wall_beige_door': (HOUSE, 9, 3, 1, 1),
    'roof_beige': (HOUSE, 5, 1, 1, 1),
    # Furniture and props
    'bed': (BED, 12, 0, 1, 2),
    'cabinet': (ELEMENT, 1, 5, 1, 2),
    'desk': (ELEMENT, 4, 9, 1, 1),
    'frame': (ELEMENT, 8, 10, 1, 1),
    'plant': (ELEMENT, 0, 7, 1, 2),
    'mat': (ELEMENT, 6, 10, 1, 1),
    'counter': (ELEMENT, 2, 10, 3, 1),
    'crate0': (ELEMENT, 6, 0, 1, 1), 'crate1': (ELEMENT, 0, 0, 1, 1), 'barrel': (ELEMENT, 4, 0, 1, 1),
    'sacks': (ELEMENT, 1, 1, 1, 1),
    'hay_bale': (ELEMENT, 12, 4, 1, 2),
    'lamp_post': (CAMP, 6, 5, 1, 2),
    'logs': (CAMP, 0, 7, 3, 1),
}

PAD = 1  # transparent gutter between sprites (avoids bleeding when the browser scales)
ATLAS_W = 16 * 16


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pack = Path(sys.argv[1])
    repo = Path(__file__).resolve().parents[2]
    sheets: dict[str, Image.Image] = {}
    crops: list[tuple[str, Image.Image]] = []
    for name, spec in SPRITES.items():
        file, col, row, w, h = spec[:5]
        flags = spec[5] if len(spec) > 5 else ''
        if file not in sheets:
            sheets[file] = Image.open(pack / file).convert('RGBA')
        im = sheets[file].crop((col * 16, row * 16, (col + w) * 16, (row + h) * 16))
        if 'm' in flags:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        crops.append((name, im))

    # Shelf packing, tallest first.
    order = sorted(crops, key=lambda c: (-c[1].height, -c[1].width, c[0]))
    rects: dict[str, tuple[int, int, int, int]] = {}
    x = y = shelf = 0
    for name, im in order:
        if x + im.width + PAD > ATLAS_W:
            x, y, shelf = 0, y + shelf + PAD, 0
        rects[name] = (x, y, im.width, im.height)
        x += im.width + PAD
        shelf = max(shelf, im.height)
    atlas = Image.new('RGBA', (ATLAS_W, y + shelf), (0, 0, 0, 0))
    for name, im in crops:
        atlas.paste(im, rects[name][:2])

    out_png = repo / 'public/assets/scenery/ninja_tiles.png'
    out_png.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(out_png, optimize=True)

    lines = [
        '// Generated by tools/art/build_scenery_atlas.py. Do not edit by hand.',
        '// Source: Ninja Adventure Asset Pack by Pixel-boy & AAA (CC0). See docs/ASSET_INDEX.md.',
        '',
        'export const ATLAS_PATH = \'assets/scenery/ninja_tiles.png\';',
        f'export const ATLAS_SIZE = [{atlas.width}, {atlas.height}] as const;',
        '',
        '/** Sprite rectangles in the atlas: [x, y, w, h] in source pixels (16 px per tile). */',
        'export const SPRITES = {',
    ]
    for name in SPRITES:
        lines.append(f'  {name}: [{", ".join(map(str, rects[name]))}],')
    lines += ['} as const;', '', 'export type SpriteName = keyof typeof SPRITES;', '']
    (repo / 'src/scenery/atlas.gen.ts').parent.mkdir(parents=True, exist_ok=True)
    (repo / 'src/scenery/atlas.gen.ts').write_text('\n'.join(lines), encoding='utf-8')
    print(f'atlas {atlas.width}x{atlas.height}, {len(SPRITES)} sprites -> {out_png}')


if __name__ == '__main__':
    main()
