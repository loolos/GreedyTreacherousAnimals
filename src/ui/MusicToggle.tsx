import { music } from '../audio/music';
import { useMusicEnabled } from '../audio/useMusic';
import './music.css';

/**
 * 音乐开关。HUD 里和菜单按钮并排；标题画面、片尾这种没有 HUD 的地方用 floating（右上角浮动）。
 */
export function MusicToggle({ floating = false }: { floating?: boolean }) {
  const on = useMusicEnabled();
  return (
    <button
      type="button"
      className={`music-btn${floating ? ' music-btn-floating' : ''}${on ? '' : ' off'}`}
      data-testid="music-toggle"
      data-music-toggle=""
      data-on={on}
      aria-pressed={on}
      aria-label={on ? '关闭音乐' : '打开音乐'}
      title={on ? '关闭音乐' : '打开音乐'}
      onClick={(e) => {
        e.stopPropagation();
        music.toggle();
      }}
    >
      <span aria-hidden="true">♪</span>
    </button>
  );
}
