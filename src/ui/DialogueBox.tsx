import { t, type TextId } from '../content/text';
import type { DialogueView } from './controller';
import { Portrait } from './Portrait';

/** The protagonist (currently controllable character) sits left, everyone else right. */
const PROTAGONIST = 'rabbit_mother';
const HAS_PORTRAIT = new Set(['rabbit_mother', 'wolf']);

interface Props {
  readonly d: DialogueView;
  /** CG mode: the box overlays the bottom of the CG; portraits still show. */
  readonly overCg?: boolean;
  readonly onAdvance: () => void;
  /** Skip the rest of the talk, up to the next picture or cutscene. */
  readonly onSkip?: () => void;
}

export function DialogueBox({ d, overCg = false, onAdvance, onSkip }: Props) {
  const plain = d.who === 'narration' || d.who === 'sfx';
  const showPortrait = HAS_PORTRAIT.has(d.who);
  const side = !showPortrait ? 'none' : d.who === PROTAGONIST ? 'left' : 'right';
  const name = plain ? null : t(`speaker.${d.who}` as TextId);
  const done = d.shown >= d.text.length;
  return (
    <div
      className={`dialogue side-${side} speaker-${d.who}${plain ? ' plain' : ''}${overCg ? ' over-cg' : ''}`}
      data-testid="dialogue"
      data-speaker={d.who}
      data-portrait={showPortrait ? side : 'none'}
      data-done={done}
      onClick={(e) => {
        e.stopPropagation();
        onAdvance();
      }}
      role="dialog"
      aria-live="polite"
    >
      {onSkip && (
        <button
          className="dialogue-skip"
          data-testid="dialogue-skip"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
        >
          {t('ui.dialogue.skip')} ⏭
        </button>
      )}
      {showPortrait && (
        <div className="portrait" data-testid="portrait" data-expr={d.expr}>
          <Portrait character={d.who} expr={d.expr} alt={name ?? ''} />
        </div>
      )}
      <div className="dialogue-body">
        {name && (
          <div className="speaker-name" data-testid="speaker-name">
            {name}
          </div>
        )}
        <p className="dialogue-text" data-testid="dialogue-text">
          <span>{d.text.slice(0, d.shown)}</span>
          <span className="ghost" aria-hidden="true">
            {d.text.slice(d.shown)}
          </span>
        </p>
        <span className={`advance-mark${done ? ' on' : ''}`} aria-label={t('ui.dialogue.advance')}>
          ▼
        </span>
      </div>
    </div>
  );
}
