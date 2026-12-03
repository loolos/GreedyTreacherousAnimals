import { t } from '../content/text';
import { toggleLang, useLang } from '../i18n/lang';

/**
 * Cycles English → 简体中文 → 繁體中文; the label names the language it switches to.
 * The choice is remembered (src/i18n/lang.ts).
 * In menus it is a regular button; on the title screen it floats in the top-left corner.
 */
export function LangToggle({ floating = false }: { floating?: boolean }) {
  const lang = useLang();
  return (
    <button
      type="button"
      className={floating ? 'music-btn lang-btn-floating' : 'btn btn-ghost'}
      data-testid="lang-toggle"
      data-lang={lang}
      aria-label={t('ui.lang.switch_label')}
      title={t('ui.lang.switch_label')}
      onClick={(e) => {
        e.stopPropagation();
        toggleLang();
      }}
    >
      <span aria-hidden="true">🌐&nbsp;</span>
      {t('ui.lang.switch')}
    </button>
  );
}
