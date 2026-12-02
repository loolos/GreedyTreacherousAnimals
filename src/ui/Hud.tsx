import { useState } from 'react';
import { PLACEHOLDER_GLYPH } from '../assets/resolver';
import { t, type TextId } from '../content/text';
import { MusicToggle } from './MusicToggle';

interface Props {
  readonly hint: TextId | null;
  readonly sceneLabel: TextId;
  readonly carrots: number;
  readonly itemId: 'carrot' | 'hallucinogenic_carrot';
  readonly onMenu: () => void;
}

export function Hud({ hint, sceneLabel, carrots, itemId, onMenu }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <header className="hud">
      <div className={`hint${hint ? '' : ' muted'}`} data-testid="hint" aria-live="polite">
        {t(hint ?? sceneLabel)}
      </div>
      <button
        className="basket"
        data-testid="basket"
        aria-expanded={open}
        aria-label={`${t('ui.basket.label')} ${carrots}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="basket-icon">🧺</span>
        <span className="basket-count" data-testid="carrot-count">
          {carrots}
        </span>
      </button>
      <MusicToggle />
      <button className="menu-btn" data-testid="menu-button" aria-label={t('ui.menu.open')} onClick={onMenu}>
        <span aria-hidden="true">☰</span>
      </button>
      {open && (
        <div className="basket-pop" data-testid="basket-pop" onClick={() => setOpen(false)}>
          {carrots === 0 ? (
            <p className="basket-empty">{t('ui.basket.empty')}</p>
          ) : (
            <div className="item-row">
              <span className="item-icon">{PLACEHOLDER_GLYPH[`item.${itemId}`]}</span>
              <div>
                <div className="item-name" data-testid="item-name">
                  {t(`item.${itemId}.name`)} <span className="item-qty">×{carrots}</span>
                </div>
                <p className="item-desc" data-testid="item-desc">
                  {t(`item.${itemId}.desc`)}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
