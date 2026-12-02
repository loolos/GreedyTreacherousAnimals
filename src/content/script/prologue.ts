import type { StoryEventId } from '../../domain/state';
import type { Sequence, Step } from './types';

/*
 * 序章对白与演出，逐句对应 docs/PROLOGUE_SCRIPT.md。
 * 改台词请改 src/content/text/zh-CN.ts；改顺序、说话人、表情请改这里。
 */

const mom = (expr: string, text: Extract<Step, { k: 'say' }>['text']): Step => ({ k: 'say', who: 'rabbit_mother', expr, text });
const wolf = (expr: string, text: Extract<Step, { k: 'say' }>['text']): Step => ({ k: 'say', who: 'wolf', expr, text });

export const PROLOGUE_SEQUENCES: Readonly<Record<StoryEventId, Sequence>> = {
  // —— 第一幕 ——
  intro: [
    { k: 'say', who: 'narration', text: 'act1.intro.1' },
    mom('neutral', 'act1.intro.2'),
    { k: 'command', cmd: { type: 'markIntroSeen' } },
  ],
  harvest_1: [mom('happy', 'act1.harvest.1')],
  harvest_2: [mom('thinking', 'act1.harvest.2')],
  harvest_3: [mom('smug', 'act1.harvest.3')],
  examine_crop: [mom('neutral', 'act1.crop')],
  examine_scarecrow: [{ k: 'say', who: 'narration', text: 'act1.scarecrow' }],
  exit_blocked: [mom('scolding', 'act1.exit_blocked')],

  // —— 第二幕：门外的狼（进入 home 时自动触发）——
  act2: [
    { k: 'wait', ms: 300 },
    { k: 'camera', to: 'wolf' },
    { k: 'say', who: 'narration', text: 'act2.1' },
    { k: 'say', who: 'sfx', text: 'act2.2' },
    wolf('menacing', 'act2.3'),
    { k: 'say', who: 'doudou', text: 'act2.4' },
    { k: 'say', who: 'maomao', text: 'act2.5' },
    wolf('menacing', 'act2.6'),
    { k: 'say', who: 'kids', text: 'act2.7' },
    { k: 'say', who: 'tuantuan', text: 'act2.8' },
    wolf('menacing', 'act2.9'),
    { k: 'say', who: 'doudou', text: 'act2.10' },
    wolf('menacing', 'act2.11'),
    { k: 'say', who: 'tuantuan', text: 'act2.12' },
    wolf('menacing', 'act2.13'),
    { k: 'say', who: 'doudou', text: 'act2.14' },
    wolf('menacing', 'act2.15'),
    { k: 'camera', to: 'player' },
    mom('suspicious', 'act2.16'),
    { k: 'command', cmd: { type: 'completeAct2' } },
  ],
  entrance_blocked: [mom('worried', 'act2.entrance_blocked')],

  // —— 第三幕：老主顾（距狼 2 格以内触发）——
  act3: [
    { k: 'faceOff' },
    wolf('menacing', 'act3.1'),
    mom('furious', 'act3.2'),
    wolf('menacing', 'act3.3'),
    mom('scolding', 'act3.4'),
    wolf('menacing', 'act3.5'),
    // 兔妈妈抽出胡萝卜抵住狼：从这里开始狼才害怕。
    { k: 'say', who: 'narration', text: 'act3.carrot' },
    { k: 'cg', asset: 'prologue.rabbit_wolf_confrontation' },
    { k: 'say', who: 'wolf', text: 'act3.cg.knife.1' },
    { k: 'say', who: 'rabbit_mother', text: 'act3.cg.knife.2' },
    { k: 'say', who: 'rabbit_mother', text: 'act3.cg.1' },
    { k: 'say', who: 'rabbit_mother', text: 'act3.cg.2' },
    { k: 'say', who: 'wolf', text: 'act3.cg.3' },
    { k: 'cg', asset: null },
    mom('sinister', 'act3.6'),
    wolf('fearful', 'act3.7'),
    mom('sinister', 'act3.8'),
    mom('intimidating', 'act3.9'),
    wolf('fearful', 'act3.10'),
    { k: 'wolfRunsOff' },
    { k: 'wait', ms: 700 },
    mom('neutral', 'act3.11'),
    mom('happy', 'act3.12'),
    { k: 'say', who: 'kids', text: 'act3.13' },
    { k: 'say', who: 'tuantuan', text: 'act3.14' },
    mom('happy', 'act3.15'),
    { k: 'say', who: 'doudou', text: 'act3.16' },
    mom('dismissive', 'act3.17'),
    mom('smug', 'act3.18'),
    { k: 'command', cmd: { type: 'renameCarrot' } },
    { k: 'toast', text: 'ui.toast.renamed' },
    { k: 'wait', ms: 1600 },
    { k: 'openDoor' },
    { k: 'playerEntersHouse' },
    { k: 'fadeToBlack' },
    { k: 'command', cmd: { type: 'finishPrologue' } },
  ],
};

/** Speakers that talk from inside the house (no portrait; a sound icon shows on the door). */
export const INSIDE_SPEAKERS = new Set(['maomao', 'tuantuan', 'doudou', 'kids']);
