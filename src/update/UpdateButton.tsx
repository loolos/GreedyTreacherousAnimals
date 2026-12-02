import { useEffect, useState } from 'react';
import { APP_VERSION, fetchRemoteVersion, hasNewVersion, stripVersionParam, updateUrl } from './version';
import { t } from '../content/text';
import { useLang } from '../i18n/lang';
import './update.css';

const POLL_MS = 5 * 60 * 1000;

/**
 * 网站上有新版本时，屏幕顶部中间出现「有新版本」按钮，点一下就载入新版本。
 * 存档每一步都已写进 localStorage，所以刷新不会丢进度。
 */
export function UpdateButton() {
  useLang();
  const [remote, setRemote] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    // 上次点了更新留下的 ?v=…，清掉，免得被分享/收藏。
    try {
      const clean = stripVersionParam(location.href);
      if (clean) history.replaceState(history.state, '', clean);
    } catch {
      /* ignore */
    }

    let alive = true;
    const check = async () => {
      if (document.visibilityState === 'hidden') return;
      const v = await fetchRemoteVersion(import.meta.env.BASE_URL);
      if (alive && hasNewVersion(APP_VERSION, v)) setRemote(v);
    };
    void check();
    const timer = setInterval(check, POLL_MS);
    // 手机切回游戏时马上再查一次。
    const onVisible = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  const visible = remote !== null && dismissed !== remote;
  const top = useBelowHud(visible);

  if (!visible) return null;

  const update = () => {
    if (updating) return;
    setUpdating(true);
    location.replace(updateUrl(location.href, remote));
  };

  return (
    <div className="update-bar" data-testid="update-bar" style={top === null ? undefined : { top }}>
      <button
        type="button"
        className="update-btn"
        data-testid="update-btn"
        onClick={update}
        disabled={updating}
        aria-label={t('ui.update.label')}
      >
        <span className="update-dot" aria-hidden="true" />
        {updating ? t('ui.update.updating') : t('ui.update.button')}
      </button>
      {!updating && (
        <button
          type="button"
          className="update-close"
          data-testid="update-close"
          aria-label={t('ui.update.later')}
          onClick={() => setDismissed(remote)}
        >
          ×
        </button>
      )}
    </div>
  );
}

/** 顶栏（header.hud）下边缘往下 8px；没有顶栏（开始画面）时返回 null，用 CSS 里的默认位置。 */
function useBelowHud(active: boolean): number | null {
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const measure = () => {
      const hud = document.querySelector('header.hud');
      const next = hud ? Math.round(hud.getBoundingClientRect().bottom) + 8 : null;
      setTop((prev) => (prev === next ? prev : next));
    };
    measure();
    // 换画面、顶栏变高（第一章两行）时跟着挪。
    const timer = setInterval(measure, 400);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', measure);
    };
  }, [active]);
  return top;
}
