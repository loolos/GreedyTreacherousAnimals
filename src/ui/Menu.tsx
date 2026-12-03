import { useState } from 'react';
import { t } from '../content/text';
import { LangToggle } from './LangToggle';
import { OfflineButton } from '../offline/OfflineButton';

export function Menu({ onClose, onRestart }: { onClose: () => void; onRestart: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" data-testid="menu" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{t('ui.menu.title')}</h2>
        {!confirming ? (
          <>
            <button className="btn" onClick={onClose} data-testid="menu-resume">
              {t('ui.menu.resume')}
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirming(true)} data-testid="menu-restart">
              {t('ui.menu.restart')}
            </button>
            <LangToggle />
            <OfflineButton />
          </>
        ) : (
          <>
            <p className="modal-text">{t('ui.menu.restart_confirm')}</p>
            <button className="btn btn-danger" onClick={onRestart} data-testid="menu-restart-confirm">
              {t('ui.menu.restart_yes')}
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>
              {t('ui.menu.cancel')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
