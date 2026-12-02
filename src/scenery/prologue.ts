/** 序章两张地图（田地、兔子家门前）的布景。 */
import type { SceneMap } from '../domain/types';
import { HOUSE_RECT } from '../content/maps/world';
import { BUSHES, detail, dirtTile, grass, matcher, pick, sortProps, tree, type DrawOp, type Scenery } from './paint';

export function prologueScenery(map: SceneMap): Scenery {
  const ground: DrawOp[] = [];
  const props: DrawOp[] = [];
  const isPath = matcher(map.tiles, (k) => k === 'path');
  // Soil plots never run off the map.
  const isSoil = (x: number, y: number) => map.tiles[y]?.[x] === 'soil';

  map.tiles.forEach((row, y) =>
    row.forEach((kind, x) => {
      switch (kind) {
        case 'path':
          ground.push({ s: dirtTile(isPath, x, y), x, y });
          break;
        case 'soil':
          ground.push({ s: dirtTile(isSoil, x, y), x, y });
          break;
        case 'flowers':
          grass(ground, x, y, false);
          ground.push(detail(map.id === 'home' ? 'flowers_pink' : pick(['flowers_red', 'flowers_pink', 'sunflower'], x, y), x, y, 0.75));
          break;
        case 'bush':
          grass(ground, x, y, false);
          props.push({ s: pick(BUSHES, x, y), x, y });
          break;
        case 'tree':
          grass(ground, x, y, false);
          props.push(tree(map.id === 'home' ? pick(['tree_pine', 'tree_pine', 'tree_round'], x, y) : pick(['tree_round', 'tree_round', 'tree_pine'], x, y), x, y));
          break;
        default:
          grass(ground, x, y, kind === 'grass');
      }
    }),
  );

  for (const o of map.objects) {
    if (o.kind === 'crop') ground.push({ s: pick(['sprout', 'sprout_big'], o.pos.x, o.pos.y), x: o.pos.x, y: o.pos.y });
    if (o.kind === 'lantern') props.push({ s: 'lamp_post', x: o.pos.x, y: o.pos.y - 1 });
  }
  if (map.id === 'home') props.push({ s: 'cottage', x: HOUSE_RECT.x, y: HOUSE_RECT.y });

  return { width: map.width, height: map.height, ground, props: sortProps(props) };
}
