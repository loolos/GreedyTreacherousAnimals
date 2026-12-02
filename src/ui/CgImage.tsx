import { useEffect, useRef, useState } from 'react';
import { t } from '../content/text';
import { AssetImage } from './AssetImage';

const MIN = 1;
const MAX = 4;
const TAP_SLOP = 8;

interface View {
  readonly s: number;
  readonly x: number;
  readonly y: number;
}
const HOME: View = { s: 1, x: 0, y: 0 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * A story illustration shown whole (fit to the frame), which the player can pinch / wheel to zoom
 * and drag to pan. A plain tap (no drag, no pinch) still advances the story.
 */
export function CgImage({ url, onTap }: { url: string | null; onTap: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(HOME);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; pinch: number | null; start: View; cx: number; cy: number } | null>(null);

  useEffect(() => setView(HOME), [url]);

  /** Keep the zoomed image covering the frame (no panning off into the void). */
  const bound = (v: View): View => {
    const el = frame.current;
    if (!el || v.s <= 1) return HOME;
    const mx = (el.clientWidth * (v.s - 1)) / 2;
    const my = (el.clientHeight * (v.s - 1)) / 2;
    return { s: v.s, x: clamp(v.x, -mx, mx), y: clamp(v.y, -my, my) };
  };

  /** Zoom to `s` keeping the frame point (px, py) — relative to the frame centre — still. */
  const zoomAt = (from: View, s: number, px: number, py: number): View => {
    const ns = clamp(s, MIN, MAX);
    const k = ns / from.s;
    return bound({ s: ns, x: px - (px - from.x) * k, y: py - (py - from.y) * k });
  };

  const rel = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };

  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const mid = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a!;
  };

  const onDown = (e: React.PointerEvent) => {
    frame.current?.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = mid();
    const moved = gesture.current?.moved ?? false;
    gesture.current = { moved: moved || pointers.current.size > 1, pinch: pointers.current.size > 1 ? dist() : null, start: view, cx: m.x, cy: m.y };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    const m = mid();
    if (Math.hypot(m.x - g.cx, m.y - g.cy) > TAP_SLOP) g.moved = true;
    if (g.pinch && pointers.current.size > 1) {
      const p = rel({ clientX: g.cx, clientY: g.cy });
      const z = zoomAt(g.start, (g.start.s * dist()) / g.pinch, p.x, p.y);
      setView(bound({ ...z, x: z.x + (m.x - g.cx), y: z.y + (m.y - g.cy) }));
    } else if (g.start.s > 1) {
      setView(bound({ ...g.start, x: g.start.x + (m.x - g.cx), y: g.start.y + (m.y - g.cy) }));
    }
  };

  const onUp = (e: React.PointerEvent) => {
    const had = pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0) {
      // One finger lifted from a pinch: carry on panning from here.
      const m = mid();
      if (g) gesture.current = { ...g, pinch: null, start: view, cx: m.x, cy: m.y };
      return;
    }
    gesture.current = null;
    if (had && g && !g.moved) onTap();
  };

  const onWheel = (e: React.WheelEvent) => {
    const p = rel(e);
    setView((v) => zoomAt(v, v.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), p.x, p.y));
  };

  return (
    <div
      ref={frame}
      className="cg-frame"
      data-testid="cg-frame"
      data-zoom={view.s.toFixed(2)}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={onWheel}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="cg-zoom" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}>
        {/* Missing CG: the dialogue still plays over a plain dark frame (GAME_DESIGN §10A). */}
        <AssetImage urls={url ? [url] : []} alt="" fallback={<div className="cg-missing" />} className="cg-image" />
      </div>
      {view.s === 1 && url && <p className="cg-hint" aria-hidden="true">{t('ui.cg.hint')}</p>}
      {view.s > 1 && (
        <button
          className="menu-btn cg-reset"
          data-testid="cg-reset"
          aria-label={t('ui.cg.reset')}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setView(HOME);
          }}
        >
          ⤢
        </button>
      )}
    </div>
  );
}
