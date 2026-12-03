import { useEffect } from 'react';
import { t, type TextId } from '../content/text';
import { useLang } from '../i18n/lang';
import { formatMB } from './manifest';
import { downloadOffline, loadOfflineSize, removeOffline, useOffline } from './offline';
import './offline.css';

const fill = (id: TextId, vars: Record<string, string>): string =>
  t(id).replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');

/**
 * 菜单里的「离线下载」：点一下把整个游戏存到本机；下载时显示进度，好了显示「已可离线游玩」。
 * 下载在后台进行，关掉菜单、继续玩都不影响。
 */
export function OfflineButton() {
  useLang();
  const s = useOffline();

  useEffect(() => {
    void loadOfflineSize();
  }, [s.kind]);

  const start = (e: React.MouseEvent) => {
    e.stopPropagation();
    void downloadOffline();
  };

  if (s.kind === 'unsupported') {
    return (
      <div className="offline" data-testid="offline" data-state={s.kind}>
        <button type="button" className="btn btn-ghost" disabled data-testid="offline-btn">
          {t('ui.offline.unsupported')}
        </button>
      </div>
    );
  }

  if (s.kind === 'downloading') {
    const pct = s.total > 0 ? Math.floor((s.done / s.total) * 100) : 0;
    const label = s.update
      ? fill('ui.offline.updating', { pct: String(pct) })
      : fill('ui.offline.downloading', { pct: String(pct), done: formatMB(s.done), total: formatMB(s.total) });
    return (
      <div className="offline" data-testid="offline" data-state={s.kind}>
        <div
          className="offline-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={label}
          data-testid="offline-progress"
        >
          <div className="offline-progress-fill" style={{ width: `${pct}%` }} />
          <span className="offline-progress-text">{label}</span>
        </div>
        <p className="offline-hint">{t('ui.offline.keep_playing')}</p>
      </div>
    );
  }

  if (s.kind === 'ready') {
    return (
      <div className="offline" data-testid="offline" data-state={s.kind}>
        <p className="offline-ready" role="status" data-testid="offline-ready">
          {t('ui.offline.ready')}
        </p>
        <p className="offline-hint">{t('ui.offline.ready_hint')}</p>
        <button
          type="button"
          className="offline-remove"
          data-testid="offline-remove"
          onClick={(e) => {
            e.stopPropagation();
            void removeOffline();
          }}
        >
          {t('ui.offline.remove')}
        </button>
      </div>
    );
  }

  const label =
    s.kind === 'error'
      ? t(s.reason === 'quota' ? 'ui.offline.error_quota' : 'ui.offline.error_network')
      : s.kind === 'checking'
          ? t('ui.offline.checking')
          : t('ui.offline.download');
  return (
    <div className="offline" data-testid="offline" data-state={s.kind}>
      <button
        type="button"
        className="btn btn-ghost offline-btn"
        data-testid="offline-btn"
        disabled={s.kind === 'checking'}
        title={t('ui.offline.label')}
        onClick={start}
      >
        <span aria-hidden="true">⬇&nbsp;</span>
        {label}
      </button>
      {s.kind === 'none' && s.total !== null && (
        <p className="offline-hint" data-testid="offline-size">
          {fill('ui.offline.download_size', { size: formatMB(s.total) })}
        </p>
      )}
      {s.kind === 'error' && s.hasPack && <p className="offline-hint">{t('ui.offline.error_old_pack')}</p>}
    </div>
  );
}
