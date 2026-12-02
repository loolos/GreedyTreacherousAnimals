import { resolveAsset } from '../assets/resolver';
import { t } from '../content/text';
import { MusicToggle } from './MusicToggle';

/**
 * Black screen → the cast poster fades in → "GTA" → each letter unfolds into Greedy Treacherous Animals
 * → 中文名 → subtitle → 未完待续 → 重新开始, one by one (CSS delays).
 * Portrait: poster on top, text below. Landscape: poster left, text right, blurred poster behind.
 */
export function Ending({ onRestart, onChapter1 }: { onRestart: () => void; onChapter1?: () => void }) {
  const full = t('ui.ending.title');
  const words = full.split(' ');
  const poster = resolveAsset('cover.gta_grid');
  return (
    <div className={`ending${poster ? ' ending-has-poster' : ''}`} data-testid="ending">
      {poster && (
        <>
          <div className="ending-backdrop" aria-hidden="true" style={{ backgroundImage: `url("${poster}")` }} />
          <div className="ending-poster-wrap">
            <img className="ending-poster" src={poster} alt="" aria-hidden="true" draggable={false} />
          </div>
        </>
      )}
      <MusicToggle floating />
      <div className="ending-text">
        <h1 className="ending-title fade-step s1" data-testid="ending-title" aria-label={full}>
          {words.map((w) => (
            <span key={w} className="gta-word" aria-hidden="true">
              <span className="gta-cap">{w[0]}</span>
              <span className="gta-rest">{w.slice(1)}</span>
            </span>
          ))}
        </h1>
        <p className="ending-title-zh fade-step s2">{t('ui.ending.title_zh')}</p>
        <p className="ending-subtitle fade-step s3">{t('ui.ending.subtitle')}</p>
        <p className="ending-tbc fade-step s4" data-testid="ending-tbc">
          {t('ui.ending.tbc')}
        </p>
        {onChapter1 && (
          <button className="btn fade-step s5" data-testid="ending-chapter1" onClick={onChapter1}>
            {t('ui.ending.chapter1')}
          </button>
        )}
        <button className="btn btn-ghost fade-step s5" data-testid="ending-restart" onClick={onRestart}>
          {t('ui.ending.restart')}
        </button>
      </div>
    </div>
  );
}
