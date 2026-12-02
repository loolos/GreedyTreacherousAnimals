import { resolvePortrait } from '../assets/resolver';
import { AssetImage } from './AssetImage';

export function Portrait({ character, expr, alt }: { character: string; expr?: string | undefined; alt: string }) {
  const p = resolvePortrait(character, expr);
  return (
    <AssetImage
      urls={p.urls}
      alt={alt}
      fallback={
        <span className="glyph-fallback" role="img" aria-label={alt}>
          {p.glyph}
        </span>
      }
    />
  );
}
