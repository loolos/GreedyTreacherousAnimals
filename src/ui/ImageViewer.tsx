import { t } from '../content/text';
import { CgImage } from './CgImage';

/** Full-screen look at a big picture (cover, poster): whole picture first, pinch / wheel to zoom, drag, tap or ✕ to close. */
export function ImageViewer({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div className="cg image-viewer" data-testid="image-viewer" role="dialog" aria-modal="true">
      <div className="cg-backdrop" style={{ backgroundImage: `url("${url}")` }} />
      <CgImage url={url} onTap={onClose} />
      <button className="menu-btn image-viewer-close" data-testid="image-viewer-close" aria-label={t('ui.viewer.close')} onClick={onClose}>
        ✕
      </button>
    </div>
  );
}
