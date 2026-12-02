/**
 * 第一章试玩段的对白与演出，逐句对应 docs/CH1_OPENING_SCRIPT.md。
 * 改台词请改 src/ch1/text.ts；改顺序、说话人、表情、分支请改这里。
 */
import type { BrawlId, BrawlItem } from './brawl';
import type { Ch1TextId } from './text';
import type { CharacterId } from './world';
import type { StingId } from '../audio/cues';

export type ItemId = 'goods' | 'payment' | 'medicine' | BrawlItem;
export type Speaker = CharacterId | 'narration' | 'sfx';

/** Story flags (all string-valued). */
export type FlagKey =
  | 'ch1.intro_seen'
  | 'ch1.debt_seen'
  | 'ch1.case_accepted'
  | 'ch1.alley_seen'
  | 'ch1.police_talked'
  | 'ch1.met_second'
  | 'ch1.met_third'
  | 'ch1.weasel_stopped'
  | 'job.errand_01'
  | 'job.clear_01'
  | 'job.goods_01'
  | 'job.goods_01.collect';

export type JobState = 'offered' | 'accepted' | 'delivered' | 'done';

export type Step =
  | { readonly k: 'say'; readonly who: Speaker; readonly expr?: string; readonly text: Ch1TextId }
  | { readonly k: 'choice'; readonly options: readonly { readonly text: Ch1TextId; readonly then: Sequence }[] }
  | { readonly k: 'set'; readonly flag: FlagKey; readonly value: string }
  | { readonly k: 'acorns'; readonly delta: number }
  | { readonly k: 'give'; readonly item: ItemId }
  | { readonly k: 'take'; readonly item: ItemId }
  | { readonly k: 'toast'; readonly text: Ch1TextId }
  | { readonly k: 'fade'; readonly on: boolean }
  | { readonly k: 'wait'; readonly ms: number }
  /** Branch on a flag value at the moment the step runs. */
  | { readonly k: 'ifFlag'; readonly flag: FlagKey; readonly eq: string; readonly then: Sequence; readonly else?: Sequence }
  /** Hands control to the player for a grid fight; the sequence continues once it is won. */
  | { readonly k: 'brawl'; readonly id: BrawlId }
  /** Changes the medicine's remaining warmth (steps left) during 「药要凉了」. */
  | { readonly k: 'heat'; readonly delta: number }
  /** A short one-shot music cue (the scene music steps aside while it plays). */
  | { readonly k: 'sting'; readonly id: StingId }
  | { readonly k: 'end' };

export type Sequence = readonly Step[];

export type Ch1EventId =
  | 'home_intro' | 'home_bills' | 'home_fridge' | 'home_license' | 'home_bed' | 'home_roommate'
  | 'street_debt' | 'street_offer' | 'street_carrying' | 'street_pay' | 'street_done' | 'street_alley_blocked'
  | 'home_bed_case' | 'home_sleep'
  | 'thatched_brief' | 'thatched_pig' | 'thatched_cracks' | 'thatched_medicine'
  | 'east_second' | 'east_second_again' | 'east_third' | 'east_third_again' | 'east_third_waiting'
  | 'east_third_pay' | 'east_third_done' | 'east_weasel' | 'east_weasel_again'
  | 'alley_enter' | 'alley_deliver' | 'alley_wolf_threat' | 'alley_wolf_beat'
  | 'alley_police' | 'alley_police_beat' | 'alley_police_again'
  | 'alley_police_offer' | 'alley_police_go' | 'alley_police_pay'
  | 'street_bridge_blocked' | 'bridge_fight';

const duck = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_detective', expr, text });
const mate = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_roommate', expr, text });
const mom = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'rabbit_mother', expr, text });
const pig = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_eldest', expr, text });
const wolf = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'wolf', expr, text });
const nar = (text: Ch1TextId): Step => ({ k: 'say', who: 'narration', text });
const cop = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'badger_police', expr, text });
const second = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_second', expr, text });
const third = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_third', expr, text });
const weasel = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'weasel', expr, text });
const TALKED: Step = { k: 'set', flag: 'ch1.police_talked', value: 'yes' };

/** Steps of warmth the weasel costs when he catches the duck carrying the medicine. */
export const WEASEL_DELAY = 4;

/** Going to bed at the end of day 1: the playable part of chapter 1 ends here for now. */
const ENDING: Sequence = [nar('end.1'), { k: 'fade', on: true }, { k: 'end' }];

const CLEAR_CHOICE: Sequence = [
  { k: 'set', flag: 'job.clear_01', value: 'offered' },
  {
    k: 'choice',
    options: [
      {
        text: 'alley.police.job.accept',
        then: [
          duck('smug', 'alley.police.job.accept.1'),
          { k: 'set', flag: 'job.clear_01', value: 'accepted' },
          { k: 'toast', text: 'ui.toast.clear' },
        ],
      },
      { text: 'alley.police.job.decline', then: [cop('neutral', 'alley.police.job.decline.1')] },
    ],
  },
];

/** 獾警察 posts 「谁的地盘」 at the end of the first chat after the delivery. */
const CLEAR_OFFER: Sequence = [
  cop('neutral', 'alley.police.job.1'),
  cop('neutral', 'alley.police.job.2'),
  duck('suspicious', 'alley.police.job.3'),
  cop('neutral', 'alley.police.job.4'),
  cop('suspicious', 'alley.police.job.5'),
  cop('neutral', 'alley.police.job.6'),
  ...CLEAR_CHOICE,
];

const ERRAND_OFFER: Sequence = [
  third('neutral', 'east.third.offer.2'),
  { k: 'set', flag: 'job.errand_01', value: 'offered' },
  {
    k: 'choice',
    options: [
      {
        text: 'east.third.offer.accept',
        then: [
          duck('smug', 'east.third.offer.accept.1'),
          third('neutral', 'east.third.offer.accept.2'),
          { k: 'set', flag: 'job.errand_01', value: 'accepted' },
          { k: 'give', item: 'medicine' },
          { k: 'toast', text: 'ui.toast.medicine' },
        ],
      },
      { text: 'east.third.offer.decline', then: [third('neutral', 'east.third.offer.decline.1')] },
    ],
  },
];

export const CH1_SEQUENCES: Readonly<Record<Ch1EventId, Sequence>> = {
  // —— 1. 鸭子家 ——
  home_intro: [
    nar('home.intro.1'),
    duck('annoyed', 'home.intro.2'),
    mate('happy', 'home.intro.3'),
    duck('annoyed', 'home.intro.4'),
    mate('neutral', 'home.intro.5'),
    duck('surprised', 'home.intro.6'),
    mate('confused', 'home.intro.7'),
    duck('smug', 'home.intro.8'),
    mate('happy', 'home.intro.9'),
  ],
  home_bills: [duck('worried', 'home.bills')],
  home_fridge: [nar('home.fridge')],
  home_license: [duck('neutral', 'home.license')],
  home_bed: [duck('annoyed', 'home.bed')],
  home_bed_case: [duck('thinking', 'home.bed.case')],
  home_sleep: [
    duck('neutral', 'home.sleep.1'),
    duck('thinking', 'home.sleep.2'),
    {
      k: 'choice',
      options: [
        { text: 'home.sleep.yes', then: ENDING },
        { text: 'home.sleep.no', then: [duck('neutral', 'home.sleep.no.1')] },
      ],
    },
  ],
  home_roommate: [mate('happy', 'home.roommate')],

  // —— 2. 小街 ——
  street_debt: [
    mom('smug', 'street.debt.1'),
    duck('worried', 'street.debt.2'),
    mom('scolding', 'street.debt.3'),
    mom('scolding', 'street.debt.3b'),
    duck('worried', 'street.debt.4'),
    mom('sinister', 'street.debt.5'),
    duck('annoyed', 'street.debt.6'),
  ],
  street_offer: [
    mom('thinking', 'street.offer.1'),
    duck('suspicious', 'street.offer.2'),
    mom('smug', 'street.offer.3'),
    mom('intimidating', 'street.offer.4'),
    mom('happy', 'street.offer.5'),
    { k: 'set', flag: 'job.goods_01', value: 'offered' },
    {
      k: 'choice',
      options: [
        {
          text: 'street.offer.accept',
          then: [
            duck('smug', 'street.offer.accept.1'),
            { k: 'set', flag: 'job.goods_01', value: 'accepted' },
            { k: 'give', item: 'goods' },
            { k: 'toast', text: 'ui.toast.goods' },
            mom('sinister', 'street.offer.accept.2'),
          ],
        },
        { text: 'street.offer.decline', then: [mom('dismissive', 'street.offer.decline.1')] },
      ],
    },
  ],
  street_carrying: [mom('scolding', 'street.carrying')],
  street_pay: [
    duck('smug', 'street.pay.1'),
    mom('suspicious', 'street.pay.2'),
    {
      k: 'ifFlag',
      flag: 'job.goods_01.collect',
      eq: 'threat',
      then: [duck('smug', 'street.pay.threat.1'), mom('happy', 'street.pay.threat.2')],
      else: [duck('neutral', 'street.pay.beat.1'), mom('smug', 'street.pay.beat.2')],
    },
    mom('neutral', 'street.pay.3'),
    { k: 'take', item: 'payment' },
    { k: 'acorns', delta: 20 },
    { k: 'set', flag: 'job.goods_01', value: 'done' },
    { k: 'sting', id: '10' },
    { k: 'toast', text: 'ui.toast.paid' },
  ],
  street_done: [mom('neutral', 'street.done')],
  street_alley_blocked: [duck('neutral', 'street.alley_blocked')],

  // —— 3. 茅草屋 ——
  thatched_brief: [
    nar('thatched.1'),
    pig('suspicious', 'thatched.2'),
    duck('smug', 'thatched.3'),
    pig('angry', 'thatched.4'),
    pig('angry', 'thatched.5'),
    pig('angry', 'thatched.6'),
    nar('thatched.7'),
    { k: 'sting', id: '11' },
    duck('thinking', 'thatched.8'),
    pig('neutral', 'thatched.9'),
    duck('neutral', 'thatched.10'),
    pig('suspicious', 'thatched.11'),
    pig('sad', 'thatched.12'),
    duck('suspicious', 'thatched.13'),
    pig('angry', 'thatched.14'),
    pig('suspicious', 'thatched.15'),
    duck('smug', 'thatched.16'),
    pig('neutral', 'thatched.17'),
    duck('annoyed', 'thatched.18'),
    duck('thinking', 'thatched.19'),
    { k: 'set', flag: 'ch1.case_accepted', value: 'yes' },
    { k: 'toast', text: 'ui.toast.case' },
  ],
  thatched_pig: [pig('angry', 'thatched.pig')],
  thatched_cracks: [duck('neutral', 'thatched.cracks')],
  thatched_medicine: [
    duck('neutral', 'thatched.medicine.1'),
    pig('suspicious', 'thatched.medicine.2'),
    nar('thatched.medicine.3'),
    { k: 'take', item: 'medicine' },
    { k: 'set', flag: 'job.errand_01', value: 'delivered' },
    pig('angry', 'thatched.medicine.4'),
    { k: 'toast', text: 'ui.toast.medicine_done' },
  ],

  // —— 3A. 东边路 ——
  east_second: [
    nar('east.second.1'),
    second('sly', 'east.second.2'),
    duck('neutral', 'east.second.3'),
    second('suspicious', 'east.second.4'),
    second('sly', 'east.second.5'),
    duck('suspicious', 'east.second.6'),
    second('neutral', 'east.second.7'),
    second('sly', 'east.second.8'),
    duck('thinking', 'east.second.9'),
    second('nervous', 'east.second.10'),
    duck('suspicious', 'east.second.11'),
    second('sly', 'east.second.12'),
    { k: 'set', flag: 'ch1.met_second', value: 'yes' },
  ],
  east_second_again: [second('sly', 'east.second.again')],
  east_third: [
    nar('east.third.1'),
    third('neutral', 'east.third.2'),
    duck('neutral', 'east.third.3'),
    third('panicked', 'east.third.4'),
    third('neutral', 'east.third.5'),
    duck('suspicious', 'east.third.6'),
    third('neutral', 'east.third.7'),
    duck('thinking', 'east.third.8'),
    third('neutral', 'east.third.9'),
    duck('suspicious', 'east.third.10'),
    third('neutral', 'east.third.11'),
    { k: 'set', flag: 'ch1.met_third', value: 'yes' },
    third('neutral', 'east.third.offer.1'),
    duck('suspicious', 'east.third.offer.why'),
    third('panicked', 'east.third.offer.why.1'),
    third('neutral', 'east.third.offer.why.2'),
    ...ERRAND_OFFER,
  ],
  east_third_again: [third('neutral', 'east.third.again'), ...ERRAND_OFFER],
  east_third_waiting: [third('panicked', 'east.third.waiting')],
  east_third_pay: [
    duck('neutral', 'east.third.pay.1'),
    third('panicked', 'east.third.pay.2'),
    duck('neutral', 'east.third.pay.3'),
    third('neutral', 'east.third.pay.4'),
    third('neutral', 'east.third.pay.5'),
    { k: 'acorns', delta: 15 },
    { k: 'set', flag: 'job.errand_01', value: 'done' },
    { k: 'sting', id: '10' },
    { k: 'toast', text: 'ui.toast.paid15' },
  ],
  east_third_done: [third('neutral', 'east.third.done')],
  east_weasel: [
    weasel('neutral', 'east.weasel.1'),
    duck('annoyed', 'east.weasel.2'),
    weasel('neutral', 'east.weasel.3'),
    duck('annoyed', 'east.weasel.4'),
    weasel('angry', 'east.weasel.5'),
    nar('east.weasel.6'),
    { k: 'heat', delta: -WEASEL_DELAY },
    { k: 'toast', text: 'ui.toast.heat_lost' },
  ],
  east_weasel_again: [weasel('angry', 'east.weasel.again')],

  // —— 4. 小巷 ——
  alley_enter: [nar('alley.enter.1'), duck('worried', 'alley.enter.2')],
  alley_deliver: [
    wolf('wary', 'alley.deliver.1'),
    duck('neutral', 'alley.deliver.2'),
    wolf('stunned', 'alley.deliver.3'),
    nar('alley.deliver.4'),
    { k: 'take', item: 'goods' },
    duck('neutral', 'alley.deliver.5'),
    wolf('nervous', 'alley.deliver.6'),
    duck('annoyed', 'alley.deliver.7'),
    wolf('menacing', 'alley.deliver.8'),
    {
      k: 'choice',
      options: [
        {
          text: 'alley.choice.threat',
          then: [
            duck('smug', 'alley.threat.1'),
            duck('suspicious', 'alley.threat.2'),
            wolf('fearful', 'alley.threat.3'),
            wolf('wary', 'alley.threat.4'),
            { k: 'set', flag: 'job.goods_01.collect', value: 'threat' },
          ],
        },
        {
          text: 'alley.choice.beat',
          then: [
            duck('annoyed', 'alley.beat.1'),
            nar('alley.beat.2'),
            { k: 'brawl', id: 'wolf_alley' },
            wolf('fearful', 'alley.beat.4'),
            duck('smug', 'alley.beat.5'),
            { k: 'set', flag: 'job.goods_01.collect', value: 'beat' },
          ],
        },
      ],
    },
    { k: 'give', item: 'payment' },
    { k: 'set', flag: 'job.goods_01', value: 'delivered' },
    { k: 'toast', text: 'ui.toast.payment' },
    duck('neutral', 'alley.after'),
  ],
  alley_wolf_threat: [wolf('wary', 'alley.wolf.threat')],
  alley_wolf_beat: [wolf('fearful', 'alley.wolf.beat')],
  alley_police: [
    cop('suspicious', 'alley.police.1'),
    duck('smug', 'alley.police.2'),
    cop('neutral', 'alley.police.3'),
    cop('neutral', 'alley.police.4'),
    duck('annoyed', 'alley.police.5'),
    cop('neutral', 'alley.police.6'),
    TALKED,
    ...CLEAR_OFFER,
  ],
  alley_police_beat: [
    cop('alert', 'alley.police.beat.1'),
    duck('worried', 'alley.police.beat.2'),
    cop('suspicious', 'alley.police.beat.3'),
    cop('neutral', 'alley.police.beat.4'),
    TALKED,
    ...CLEAR_OFFER,
  ],
  alley_police_offer: [cop('neutral', 'alley.police.job.again'), ...CLEAR_CHOICE],
  alley_police_go: [cop('neutral', 'alley.police.job.go')],
  alley_police_pay: [
    cop('suspicious', 'alley.police.pay.1'),
    duck('smug', 'alley.police.pay.2'),
    cop('neutral', 'alley.police.pay.3'),
    { k: 'acorns', delta: 25 },
    { k: 'set', flag: 'job.clear_01', value: 'done' },
    { k: 'sting', id: '10' },
    { k: 'toast', text: 'ui.toast.paid25' },
  ],
  street_bridge_blocked: [duck('neutral', 'street.bridge_blocked')],
  bridge_fight: [
    nar('bridge.1'),
    weasel('neutral', 'bridge.2'),
    {
      k: 'ifFlag',
      flag: 'job.goods_01.collect',
      eq: 'beat',
      then: [wolf('nervous', 'bridge.wolf.beat')],
      else: [wolf('menacing', 'bridge.wolf.threat')],
    },
    duck('smug', 'bridge.3'),
    weasel('angry', 'bridge.4'),
    { k: 'brawl', id: 'bridge' },
    weasel('fearful', 'bridge.weasel.flee'),
    {
      k: 'ifFlag',
      flag: 'job.goods_01.collect',
      eq: 'beat',
      then: [wolf('fearful', 'bridge.wolf.flee.beat')],
      else: [wolf('menacing', 'bridge.wolf.flee')],
    },
    nar('bridge.5'),
    { k: 'set', flag: 'job.clear_01', value: 'cleared' },
    { k: 'toast', text: 'ui.toast.cleared' },
  ],
  alley_police_again: [cop('neutral', 'alley.police.again')],
};

export { ENDING };
