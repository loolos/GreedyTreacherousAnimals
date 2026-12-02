import { t } from '../content/text';

/** Black screen → title → subtitle → 未完待续 → 重新开始, fading in one by one (CSS delays). */
export function Ending({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="ending" data-testid="ending">
      <h1 className="ending-title fade-step s1" data-testid="ending-title">
        {t('ui.ending.title')}
      </h1>
      <p className="ending-subtitle fade-step s2">{t('ui.ending.subtitle')}</p>
      <p className="ending-tbc fade-step s3" data-testid="ending-tbc">
        {t('ui.ending.tbc')}
      </p>
      <button className="btn btn-ghost fade-step s4" data-testid="ending-restart" onClick={onRestart}>
        {t('ui.ending.restart')}
      </button>
    </div>
  );
}
