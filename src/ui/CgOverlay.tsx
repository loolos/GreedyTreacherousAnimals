import { resolveAsset } from '../assets/resolver';
import { AssetImage } from './AssetImage';
import type { DialogueView } from './controller';
import { DialogueBox } from './DialogueBox';

/** Full-screen story CG; the regular dialogue box overlays its bottom, without portraits. */
export function CgOverlay({ asset, dialogue, onAdvance }: { asset: string; dialogue: DialogueView | null; onAdvance: () => void }) {
  const url = resolveAsset(asset);
  const urls = url ? [url] : [];
  return (
    <div className="cg" data-testid="cg" data-asset={asset} onClick={onAdvance}>
      {url && <div className="cg-backdrop" style={{ backgroundImage: `url("${url}")` }} />}
      <div className="cg-frame">
        {/* Missing CG: the dialogue still plays over a plain dark frame (GAME_DESIGN §10A). */}
        <AssetImage urls={urls} alt="" fallback={<div className="cg-missing" />} className="cg-image" />
      </div>
      {dialogue && (
        <div className="cg-dialogue">
          <DialogueBox d={dialogue} overCg onAdvance={onAdvance} />
        </div>
      )}
    </div>
  );
}
