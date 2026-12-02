import { resolveAsset } from '../assets/resolver';
import { t } from '../content/text';
import { useMusicCue } from '../audio/useMusic';
import { MusicToggle } from './MusicToggle';
import { LangToggle } from './LangToggle';
import { useState } from 'react';
import { ImageViewer } from './ImageViewer';

interface Props {
  readonly canContinue: boolean;
  readonly notice: boolean;
  readonly onNew: () => void;
  readonly onContinue: () => void;
  /** Shown once the prologue has been finished (or a chapter-1 save exists). */
  readonly onChapter1?: (() => void) | undefined;
  /** A chapter-1 save is mid-way: the button continues it, and a second one starts over. */
  readonly ch1InProgress?: boolean;
  readonly onChapter1Fresh?: (() => void) | undefined;
}

/**
 * Only 「小兔子乖乖」 and the buttons — the real title is revealed at the end of the prologue.
 * Storybook cover full-bleed behind; title sits in the empty sky (desktop) or above the cottage (portrait).
 */
export function StartScreen({ canContinue, notice, onNew, onContinue, onChapter1, ch1InProgress, onChapter1Fresh }: Props) {
  const cover = resolveAsset('cover.fairytale');
  useMusicCue('01');
  const [viewing, setViewing] = useState(false);
  return (
    <main className={`start${cover ? ' start-cover' : ''}`} data-testid="start-screen">
      {cover && <img className="start-art" src={cover} alt="" aria-hidden="true" draggable={false} />}
      <MusicToggle floating />
      <LangToggle floating />
      {cover && (
        <button className="menu-btn start-view-art" data-testid="view-cover" aria-label={t('ui.viewer.open')} onClick={() => setViewing(true)}>
          🔍
        </button>
      )}
      {viewing && cover && <ImageViewer url={cover} onClose={() => setViewing(false)} />}
      <div className="start-card">
        <h1 className="start-title">{t('ui.start.title')}</h1>
        <div className="start-rule" aria-hidden="true" />
        <div className="start-buttons">
          {canContinue && (
            <button className="btn" data-testid="btn-continue" onClick={onContinue}>
              {t('ui.start.continue')}
            </button>
          )}
          <button className={`btn${canContinue ? ' btn-ghost' : ''}`} data-testid="btn-new" onClick={onNew}>
            {t('ui.start.new')}
          </button>
          {onChapter1 && (
            <button className="btn btn-ghost" data-testid="btn-chapter1" onClick={onChapter1}>
              {t(ch1InProgress ? 'ui.start.chapter1_continue' : 'ui.start.chapter1')}
            </button>
          )}
          {onChapter1Fresh && (
            <button className="btn btn-ghost" data-testid="btn-chapter1-fresh" onClick={onChapter1Fresh}>
              {t('ui.start.chapter1_new')}
            </button>
          )}
        </div>
        {notice && (
          <p className="start-notice" role="status" data-testid="corrupt-notice">
            {t('ui.start.corrupt')}
          </p>
        )}
      </div>
    </main>
  );
}
