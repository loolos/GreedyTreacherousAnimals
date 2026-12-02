import { resolveAsset } from '../assets/resolver';
import { t } from '../content/text';
import { useMusicCue } from '../audio/useMusic';
import { MusicToggle } from './MusicToggle';
import { LangToggle } from './LangToggle';

interface Props {
  readonly canContinue: boolean;
  readonly notice: boolean;
  readonly onNew: () => void;
  readonly onContinue: () => void;
  /** Shown once the prologue has been finished (or a chapter-1 save exists). */
  readonly onChapter1?: (() => void) | undefined;
}

/**
 * Only 「小兔子乖乖」 and the buttons — the real title is revealed at the end of the prologue.
 * Storybook cover full-bleed behind; title sits in the empty sky (desktop) or above the cottage (portrait).
 */
export function StartScreen({ canContinue, notice, onNew, onContinue, onChapter1 }: Props) {
  const cover = resolveAsset('cover.fairytale');
  useMusicCue('01');
  return (
    <main className={`start${cover ? ' start-cover' : ''}`} data-testid="start-screen">
      {cover && <img className="start-art" src={cover} alt="" aria-hidden="true" draggable={false} />}
      <MusicToggle floating />
      <LangToggle floating />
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
              {t('ui.start.chapter1')}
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
