import { resolveAsset } from '../assets/resolver';
import { t, type TextId } from '../content/text';
import { useMusicCue } from '../audio/useMusic';
import { MusicToggle } from './MusicToggle';
import { LangToggle } from './LangToggle';
import { Fragment, useState } from 'react';
import { ImageViewer } from './ImageViewer';

interface Props {
  readonly canContinue: boolean;
  readonly notice: boolean;
  readonly onNew: () => void;
  readonly onContinue: () => void;
  /** Unlocked chapters, in order (see src/chapters.ts). */
  readonly chapters?: readonly ChapterButton[];
}

export interface ChapterButton {
  readonly number: number;
  /** 「第一章 · …」, or 「继续第一章」 when a save is mid-way. */
  readonly label: TextId;
  readonly onEnter: () => void;
  /** A save is mid-way: a second button starts the chapter over. */
  readonly fresh?: { readonly label: TextId; readonly onFresh: () => void } | undefined;
}

/**
 * Only 「小兔子乖乖」 and the buttons — the real title is revealed at the end of the prologue.
 * Storybook cover full-bleed behind; title sits in the empty sky (desktop) or above the cottage (portrait).
 */
export function StartScreen({ canContinue, notice, onNew, onContinue, chapters = [] }: Props) {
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
          {chapters.map((c) => (
            <Fragment key={c.number}>
              <button className="btn btn-ghost" data-testid={`btn-chapter${c.number}`} onClick={c.onEnter}>
                {t(c.label)}
              </button>
              {c.fresh && (
                <button className="btn btn-ghost" data-testid={`btn-chapter${c.number}-fresh`} onClick={c.fresh.onFresh}>
                  {t(c.fresh.label)}
                </button>
              )}
            </Fragment>
          ))}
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
