import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { baseUrl } from '../assets/resolver';
import { ATLAS_PATH, ATLAS_SIZE, SPRITES, type SpriteName } from './atlas.gen';
import type { Scenery } from './paint';

/** Canvas pixels per source pixel. Drawn crisp at an integer factor, then scaled to the tile size by the browser. */
const SCALE = 4;

let atlasPromise: Promise<HTMLImageElement | null> | null = null;
let atlasLoaded: HTMLImageElement | null = null;

export function atlasUrl(): string {
  return `${baseUrl()}${ATLAS_PATH}`;
}

function loadAtlas(): Promise<HTMLImageElement | null> {
  if (!atlasPromise) {
    atlasPromise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        atlasLoaded = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = atlasUrl();
    });
  }
  return atlasPromise;
}

/** The scenery atlas once loaded; null while loading or when it failed (maps then keep the CSS placeholder look). */
export function useAtlas(): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(atlasLoaded);
  useEffect(() => {
    if (img) return;
    let live = true;
    void loadAtlas().then((i) => live && setImg(i));
    return () => {
      live = false;
    };
  }, [img]);
  return img;
}

/** CSS background that shows one atlas sprite stretched over a box of `w`×`h` px. */
export function spriteBackground(name: SpriteName, w: number, h: number): CSSProperties {
  const [x, y, sw, sh] = SPRITES[name];
  const kx = w / sw;
  const ky = h / sh;
  return {
    backgroundImage: `url("${atlasUrl()}")`,
    backgroundRepeat: 'no-repeat',
    backgroundSize: `${ATLAS_SIZE[0] * kx}px ${ATLAS_SIZE[1] * ky}px`,
    backgroundPosition: `${-x * kx}px ${-y * ky}px`,
    imageRendering: 'pixelated',
  };
}

interface Props {
  readonly scenery: Scenery;
  readonly atlas: HTMLImageElement;
  readonly tile: number;
}

export function SceneryCanvas({ scenery, atlas, tile }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const px = 16 * SCALE;
  const { width, height } = scenery;
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const op of [...scenery.ground, ...scenery.props]) {
      const [sx, sy, sw, sh] = SPRITES[op.s];
      const k = SCALE * (op.scale ?? 1);
      ctx.drawImage(atlas, sx, sy, sw, sh, Math.round(op.x * px), Math.round(op.y * px), Math.round(sw * k), Math.round(sh * k));
    }
  }, [scenery, atlas, px]);
  const style = useMemo<CSSProperties>(() => ({ width: width * tile, height: height * tile }), [width, height, tile]);
  return (
    <canvas
      ref={ref}
      className="scenery"
      data-testid="scenery"
      width={width * px}
      height={height * px}
      style={style}
      aria-hidden="true"
    />
  );
}

