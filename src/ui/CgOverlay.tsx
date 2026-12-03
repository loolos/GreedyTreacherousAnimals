import { resolveAsset } from '../assets/resolver';
import { CgImage } from './CgImage';
import type { DialogueView } from './controller';
import { DialogueBox } from './DialogueBox';

/** Full-screen story CG; the regular dialogue box (with portraits) overlays its bottom. */
export function CgOverlay({ asset, dialogue, onAdvance, onSkip }: { asset: string; dialogue: DialogueView | null; onAdvance: () => void; onSkip?: () => void }) {
  const url = resolveAsset(asset);
  return (
    <div className="cg" data-testid="cg" data-asset={asset} onClick={onAdvance}>
      {url && <div className="cg-backdrop" style={{ backgroundImage: `url("${url}")` }} />}
      <CgImage url={url} onTap={onAdvance} />
      {dialogue && (
        <div className="cg-dialogue">
          <DialogueBox d={dialogue} overCg onAdvance={onAdvance} onSkip={onSkip} />
        </div>
      )}
    </div>
  );
}
