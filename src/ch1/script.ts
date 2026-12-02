/**
 * 第一章试玩段的对白与演出，逐句对应 docs/CH1_OPENING_SCRIPT.md。
 * 改台词请改 src/ch1/text.ts；改顺序、说话人、表情、分支请改这里。
 */
import type { BrawlId, BrawlItem } from './brawl';
import type { Ch1TextId } from './text';
import type { CharacterId, Ch1SceneId } from './world';
import type { Dir, Pos } from '../domain/types';
import type { StingId } from '../audio/cues';

export type ItemId = 'goods' | 'payment' | 'medicine' | BrawlItem;
/** `woman` is the chapter's mystery lady: no art, a silhouette in dialogue. */
export type Speaker = CharacterId | 'woman' | 'narration' | 'sfx';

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
  /** The weasel has hold of the duck on the errand ('yes' until fought off or slipped). */
  | 'ch1.weasel_cling'
  | 'ch1.weasel_beaten'
  /** The first-fight how-to popup has been shown in this save. */
  | 'ch1.brawl_tutorial'
  | 'job.errand_01'
  | 'job.clear_01'
  | 'job.goods_01'
  | 'job.goods_01.collect'
  /** How 谁的地盘 was settled when the badgers reneged: 'favor' (let it go) | 'insist' (pressed and got threatened). */
  | 'job.clear_01.paid'
  // 第 2 天
  | 'ch1.day'
  | 'ch1.d2.wolf_scene'
  | 'ch1.d2.wolf_talked'
  | 'ch1.d2.rumor'
  | 'ch1.d2.lady_house'
  | 'ch1.d2.night'
  | 'ch1.d2.night_seen'
  | 'ch1.d2.overheard'
  | 'ch1.d2.lady_deal'
  | 'ch1.d2.met_lady'
  | 'ch1.d2.third_confronted'
  | 'ch1.clue.wolf_claim'
  | 'ch1.clue.lady_detail'
  | 'ch1.clue.will_forced'
  | 'ch1.clue.death_mistake'
  /** CH1_SIDE_02「叫老头子回家吃饭」: offered → accepted → fetched → done. */
  | 'side.dinner';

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
  /** Changes the medicine's remaining warmth (steps left) during 「汤要凉了」. */
  | { readonly k: 'heat'; readonly delta: number }
  /** A coin toss: `then` with probability `p`, otherwise `else`. */
  | { readonly k: 'chance'; readonly p: number; readonly then: Sequence; readonly else: Sequence }
  /** A short one-shot music cue (the scene music steps aside while it plays). */
  | { readonly k: 'sting'; readonly id: StingId }
  /** Moves the duck to another place (behind a fade): a new day starts at home. */
  | { readonly k: 'warp'; readonly scene: Ch1SceneId; readonly pos: Pos; readonly facing: Dir }
  /** Full-screen story illustration behind the dialogue; null takes it down. */
  | { readonly k: 'cg'; readonly asset: string | null }
  /** The chapter's title card on black (shown once, before the opening). */
  | { readonly k: 'title' }
  | { readonly k: 'end' };

export type Sequence = readonly Step[];

export type Ch1EventId =
  | 'home_intro' | 'home_bills' | 'home_fridge' | 'home_license' | 'home_bed' | 'home_roommate'
  | 'street_debt' | 'street_offer' | 'street_carrying' | 'street_pay' | 'street_done' | 'street_alley_blocked'
  | 'home_bed_case' | 'home_sleep'
  | 'thatched_brief' | 'thatched_pig' | 'thatched_cracks' | 'thatched_medicine'
  | 'east_second' | 'east_second_again' | 'east_third' | 'east_third_again' | 'east_third_waiting'
  | 'east_third_pay' | 'east_third_done' | 'east_weasel' | 'east_weasel_again' | 'east_weasel_cling'
  | 'east_second_before' | 'east_third_before'
  | 'alley_enter' | 'alley_deliver' | 'alley_wolf_threat' | 'alley_wolf_beat'
  | 'alley_police' | 'alley_police_beat' | 'alley_police_again'
  | 'alley_police_offer' | 'alley_police_go' | 'alley_police_pay'
  | 'street_bridge_blocked' | 'bridge_fight'
  | 'd2_bed' | 'd2_sleep' | 'd2_roommate' | 'd2_wolf_scene' | 'd2_wolf_talk' | 'd2_wolf_again'
  | 'd2_eldest' | 'd2_second' | 'd2_third_early' | 'd2_third' | 'd2_third_again'
  | 'd2_olddoor_locked' | 'd2_lady' | 'd2_olddoor_after'
  | 'd2_night_street' | 'd2_night_window' | 'd2_window' | 'd2_olddoor_night'
  | 'd2_pigeon' | 'd2_pigeon_again' | 'd2_boar' | 'd2_boar_lady' | 'd2_mouse_m' | 'd2_mouse_m_fetch'
  | 'side_dinner_offer' | 'side_dinner_waiting' | 'side_dinner_done' | 'side_dinner_again';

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

/** Steps of warmth lost each time the duck fails to slip away from the weasel, and for fighting him. */
export const WEASEL_DELAY = 2;
/** Extra warmth when the weasel fight starts; every fight turn then costs one. The quickest win takes 6 turns. */
export const WEASEL_FIGHT_ALLOWANCE = 8;
/** Chance that trying to slip past the weasel works (作者 2026-12-02：躲开有 60% 会失败). */
export const DODGE_CHANCE = 0.4;

/** The weasel has the duck by the sleeve: fight him off, or try to slip away. */
const WEASEL_CHOICE: Sequence = [
  {
    k: 'choice',
    options: [
      {
        text: 'east.weasel.choice.fight',
        then: [
          duck('annoyed', 'east.weasel.fight.1'),
          // 打架时每一回合汤都凉一点（作者 2026-12-02：缠斗太久也会失败）；开打先给一点余量。
          { k: 'heat', delta: WEASEL_FIGHT_ALLOWANCE },
          { k: 'brawl', id: 'weasel_yard' },
          weasel('fearful', 'east.weasel.fight.2'),
          nar('east.weasel.fight.3'),
          { k: 'set', flag: 'ch1.weasel_cling', value: 'no' },
          { k: 'set', flag: 'ch1.weasel_beaten', value: 'yes' },
        ],
      },
      {
        text: 'east.weasel.choice.dodge',
        then: [
          nar('east.weasel.dodge.try'),
          {
            k: 'chance',
            p: DODGE_CHANCE,
            then: [nar('east.weasel.dodge.ok'), weasel('angry', 'east.weasel.5'), { k: 'set', flag: 'ch1.weasel_cling', value: 'no' }],
            // Still caught: the trigger fires again right after, with the same choice.
            else: [
              weasel('angry', 'east.weasel.dodge.fail'),
              nar('east.weasel.dodge.fail.2'),
              { k: 'heat', delta: -WEASEL_DELAY },
              { k: 'toast', text: 'ui.toast.heat_lost' },
            ],
          },
        ],
      },
    ],
  },
];

/** Going to bed at the end of day 2: the playable part of chapter 1 ends here for now. */
const ENDING: Sequence = [nar('d2.end'), { k: 'fade', on: true }, { k: 'end' }];

/** Going to bed at the end of day 1: the next morning starts at home, with noise from the 猪家. */
const DAY2_MORNING: Sequence = [
  nar('d2.night'),
  { k: 'fade', on: true },
  nar('end.1'),
  { k: 'set', flag: 'ch1.day', value: '2' },
  { k: 'warp', scene: 'duck_home', pos: { x: 2, y: 2 }, facing: 'down' },
  { k: 'fade', on: false },
  nar('d2.wake.1'),
  mate('nervous', 'd2.wake.2'),
  duck('annoyed', 'd2.wake.3'),
];

const woman = (text: Ch1TextId): Step => ({ k: 'say', who: 'woman', text });
const eldest = pig;
const mouseF = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_f', expr, text });
const mouseM = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_m', expr, text });
const RUMOR: Sequence = [{ k: 'set', flag: 'ch1.d2.rumor', value: 'yes' }, { k: 'toast', text: 'd2.rumor.toast' }];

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
    { k: 'title' },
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
        { text: 'home.sleep.yes', then: DAY2_MORNING },
        { text: 'home.sleep.no', then: [duck('neutral', 'home.sleep.no.1')] },
      ],
    },
  ],
  home_roommate: [mate('happy', 'home.roommate')],

  // —— 2. 小街 ——
  street_debt: [
    mom('happy', 'street.debt.1'),
    duck('worried', 'street.debt.2'),
    mom('neutral', 'street.debt.3'),
    mom('scolding', 'street.debt.3b'),
    duck('worried', 'street.debt.4'),
    mom('sinister', 'street.debt.5'),
    duck('annoyed', 'street.debt.6'),
  ],
  street_offer: [
    mom('thinking', 'street.offer.1'),
    duck('suspicious', 'street.offer.2'),
    mom('happy', 'street.offer.3'),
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
        { text: 'street.offer.decline', then: [mom('neutral', 'street.offer.decline.1')] },
      ],
    },
  ],
  street_carrying: [mom('neutral', 'street.carrying')],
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
    mom('happy', 'street.pay.3'),
    { k: 'take', item: 'payment' },
    { k: 'acorns', delta: 20 },
    { k: 'set', flag: 'job.goods_01', value: 'done' },
    { k: 'sting', id: '10' },
    { k: 'toast', text: 'ui.toast.paid' },
  ],
  street_done: [mom('happy', 'street.done')],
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
    third('neutral', 'east.third.4'),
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
    third('neutral', 'east.third.offer.why.1'),
    third('neutral', 'east.third.offer.why.2'),
    ...ERRAND_OFFER,
  ],
  east_third_again: [third('neutral', 'east.third.again'), ...ERRAND_OFFER],
  east_third_waiting: [third('panicked', 'east.third.waiting')],
  east_third_pay: [
    duck('neutral', 'east.third.pay.1'),
    third('neutral', 'east.third.pay.2'),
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
    { k: 'set', flag: 'ch1.weasel_cling', value: 'yes' },
    ...WEASEL_CHOICE,
  ],
  east_weasel_cling: [weasel('neutral', 'east.weasel.cling'), ...WEASEL_CHOICE],
  east_weasel_again: [weasel('angry', 'east.weasel.again')],
  east_second_before: [second('sly', 'east.second.before')],
  east_third_before: [third('neutral', 'east.third.before')],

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
    // 交了钱，狼就揣着货去桥洞找黄鼠狼了（所以之后小巷里没有他）。
    wolf('nervous', 'alley.wolf.leave'),
    nar('alley.wolf.leave.nar'),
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
    // 作者 2026-12-02：獾警察赖账。鸭子可以卖个人情，或者执意要钱、被反咬「故意伤害」。
    cop('neutral', 'alley.police.pay.3'),
    duck('annoyed', 'alley.police.pay.4'),
    cop('suspicious', 'alley.police.pay.5'),
    {
      k: 'choice',
      options: [
        {
          text: 'alley.police.pay.choice.favor',
          then: [
            duck('neutral', 'alley.police.favor.1'),
            cop('neutral', 'alley.police.favor.2'),
            { k: 'set', flag: 'job.clear_01.paid', value: 'favor' },
            { k: 'toast', text: 'ui.toast.favor' },
          ],
        },
        {
          text: 'alley.police.pay.choice.insist',
          then: [
            duck('annoyed', 'alley.police.insist.1'),
            cop('alert', 'alley.police.insist.2'),
            cop('suspicious', 'alley.police.insist.3'),
            duck('worried', 'alley.police.insist.4'),
            nar('alley.police.insist.5'),
            cop('neutral', 'alley.police.insist.6'),
            { k: 'acorns', delta: 1 },
            { k: 'set', flag: 'job.clear_01.paid', value: 'insist' },
            { k: 'toast', text: 'ui.toast.paid1' },
          ],
        },
      ],
    },
    { k: 'set', flag: 'job.clear_01', value: 'done' },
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
    duck('neutral', 'bridge.3'),
    weasel('neutral', 'bridge.3a'),
    duck('smug', 'bridge.3b'),
    weasel('angry', 'bridge.4'),
    { k: 'brawl', id: 'bridge' },
    { k: 'cg', asset: 'ch1.bridge_beatdown' },
    weasel('fearful', 'bridge.weasel.flee'),
    {
      k: 'ifFlag',
      flag: 'job.goods_01.collect',
      eq: 'beat',
      then: [wolf('fearful', 'bridge.wolf.flee.beat')],
      else: [wolf('menacing', 'bridge.wolf.flee')],
    },
    { k: 'cg', asset: null },
    nar('bridge.5'),
    duck('smug', 'bridge.6'),
    { k: 'set', flag: 'job.clear_01', value: 'cleared' },
    { k: 'toast', text: 'ui.toast.cleared' },
  ],
  alley_police_again: [cop('neutral', 'alley.police.again')],
  // —— 6. 第 2 天 ——
  d2_bed: [duck('thinking', 'd2.bed')],
  d2_sleep: [
    duck('thinking', 'd2.sleep.1'),
    duck('neutral', 'd2.sleep.2'),
    {
      k: 'choice',
      options: [
        { text: 'home.sleep.yes', then: ENDING },
        { text: 'home.sleep.no', then: [duck('neutral', 'home.sleep.no.1')] },
      ],
    },
  ],
  d2_roommate: [mate('confused', 'd2.roommate.1'), duck('smug', 'd2.roommate.2')],
  d2_wolf_scene: [
    nar('d2.wolf.1'),
    wolf('menacing', 'd2.wolf.2'),
    eldest('angry', 'd2.wolf.3'),
    second('sly', 'd2.wolf.4'),
    wolf('nervous', 'd2.wolf.5'),
    third('neutral', 'd2.wolf.6'),
    eldest('angry', 'd2.wolf.7'),
    nar('d2.wolf.8'),
    { k: 'set', flag: 'ch1.d2.wolf_scene', value: 'yes' },
    wolf('menacing', 'd2.wolf.9'),
    duck('thinking', 'd2.wolf.10'),
    { k: 'set', flag: 'ch1.clue.wolf_claim', value: 'yes' },
    { k: 'toast', text: 'd2.wolf.toast' },
  ],
  d2_wolf_talk: [
    duck('suspicious', 'd2.wolftalk.1'),
    {
      k: 'ifFlag',
      flag: 'job.goods_01.collect',
      eq: 'beat',
      then: [wolf('fearful', 'd2.wolftalk.beat.1'), wolf('nervous', 'd2.wolftalk.beat.2')],
      else: [
        {
          k: 'ifFlag',
          flag: 'job.goods_01.collect',
          eq: 'threat',
          then: [wolf('wary', 'd2.wolftalk.threat.1'), wolf('menacing', 'd2.wolftalk.threat.2')],
          else: [wolf('wary', 'd2.wolftalk.none.1'), wolf('menacing', 'd2.wolftalk.none.2')],
        },
      ],
    },
    // 狼的来历：借钱的是「狼家」，账是他哥管的；哥哥没回来以后账就乱了。
    wolf('wary', 'd2.wolftalk.story.1'),
    wolf('menacing', 'd2.wolftalk.story.2'),
    wolf('nervous', 'd2.wolftalk.story.3'),
    wolf('nervous', 'd2.wolftalk.story.4'),
    wolf('menacing', 'd2.wolftalk.story.5'),
    duck('neutral', 'd2.wolftalk.2'),
    wolf('nervous', 'd2.wolftalk.3'),
    duck('thinking', 'd2.wolftalk.4'),
    { k: 'set', flag: 'ch1.d2.wolf_talked', value: 'yes' },
  ],
  d2_wolf_again: [wolf('wary', 'd2.wolftalk.again')],
  d2_eldest: [eldest('angry', 'd2.eldest')],
  d2_second: [second('sly', 'd2.second')],
  d2_third_early: [third('neutral', 'd2.third.early')],
  d2_third: [
    duck('suspicious', 'd2.third.1'),
    third('neutral', 'd2.third.2'),
    duck('suspicious', 'd2.third.3'),
    third('panicked', 'd2.third.4'),
    third('panicked', 'd2.third.5'),
    duck('neutral', 'd2.third.6'),
    third('shocked', 'd2.third.7'),
    duck('suspicious', 'd2.third.8'),
    third('angry', 'd2.third.9'),
    third('panicked', 'd2.third.10'),
    duck('thinking', 'd2.third.11'),
    { k: 'set', flag: 'ch1.d2.third_confronted', value: 'yes' },
    { k: 'set', flag: 'ch1.clue.will_forced', value: 'yes' },
    { k: 'set', flag: 'ch1.clue.death_mistake', value: 'yes' },
    { k: 'toast', text: 'd2.third.toast' },
    // 天黑：鸭子决定晚上再去北街小楼（作者 2026-12-02：白天闯空门不像话 + 猫小姐那句「晚上来拿干净」）。
    duck('thinking', 'd2.dusk.1'),
    duck('thinking', 'd2.dusk.2'),
    duck('neutral', 'd2.dusk.3'),
    nar('d2.dusk.4'),
    { k: 'set', flag: 'ch1.d2.night', value: 'yes' },
  ],
  d2_third_again: [third('panicked', 'd2.third.again')],
  d2_olddoor_locked: [duck('neutral', 'd2.olddoor.locked')],
  d2_olddoor_after: [duck('thinking', 'd2.olddoor.after')],
  d2_olddoor_night: [duck('thinking', 'd2.night.door')],
  d2_window: [duck('neutral', 'd2.window')],
  d2_night_street: [nar('d2.night.street.1'), duck('worried', 'd2.night.street.2')],
  // 窗下偷听：老三来结账（她要的是橡果）；老三走后，猫小姐把鸭子喊出来，提出交换（作者 2026-12-02）。
  d2_night_window: [
    nar('d2.night.win.1'),
    nar('d2.night.win.2'),
    third('neutral', 'd2.night.win.3'),
    woman('d2.night.win.4'),
    third('panicked', 'd2.night.win.5'),
    woman('d2.night.win.6'),
    third('angry', 'd2.night.win.7'),
    woman('d2.night.win.8'),
    woman('d2.night.win.9'),
    third('panicked', 'd2.night.win.10'),
    nar('d2.night.win.11'),
    { k: 'set', flag: 'ch1.d2.overheard', value: 'yes' },
    { k: 'toast', text: 'd2.night.toast' },
    woman('d2.night.win.12'),
    duck('surprised', 'd2.night.win.13'),
    woman('d2.night.win.14'),
    woman('d2.night.win.15'),
    woman('d2.night.win.16'),
    { k: 'cg', asset: 'ch1.flashback_jewelry' },
    woman('d2.night.win.16b'),
    woman('d2.night.win.16c'),
    { k: 'cg', asset: null },
    duck('suspicious', 'd2.night.win.17'),
    woman('d2.night.win.18'),
    woman('d2.night.win.19'),
    nar('d2.night.win.20'),
    { k: 'set', flag: 'ch1.d2.lady_deal', value: 'offered' },
  ],
  d2_lady: [
    nar('d2.lady.1'),
    // 她本想装作屋里没人，鸭子要砸门了才出声。
    duck('smug', 'd2.lady.1a'),
    nar('d2.lady.1b'),
    nar('d2.lady.2'),
    woman('d2.lady.3'),
    duck('neutral', 'd2.lady.4'),
    woman('d2.lady.5'),
    // 小楼是老爷子为了和她私会租的（出手阔绰），不是猪家产业，所以不在遗嘱里。老爷子死后没人续租，
    // 她趁房东收房前来收走他送的东西（含猪妈妈的首饰盒）。她同时在等老三结账（本章不点破，之后加一段让鸭子偷听到）。
    duck('suspicious', 'd2.lady.5a'),
    woman('d2.lady.5b'),
    duck('thinking', 'd2.lady.5c'),
    woman('d2.lady.5d'),
    woman('d2.lady.5e'),
    duck('suspicious', 'd2.lady.6'),
    woman('d2.lady.7'),
    duck('thinking', 'd2.lady.8'),
    woman('d2.lady.9'),
    duck('suspicious', 'd2.lady.10'),
    woman('d2.lady.11'),
    nar('d2.lady.12'),
    duck('thinking', 'd2.lady.13'),
    { k: 'set', flag: 'ch1.d2.met_lady', value: 'yes' },
    { k: 'toast', text: 'd2.lady.toast' },
  ],
  d2_pigeon: [
    { k: 'say', who: 'pigeon', expr: 'surprised', text: 'd2.pigeon.1' },
    { k: 'say', who: 'pigeon', expr: 'neutral', text: 'd2.pigeon.2' },
    { k: 'say', who: 'pigeon', expr: 'laughing', text: 'd2.pigeon.3' },
    ...RUMOR,
  ],
  d2_pigeon_again: [{ k: 'say', who: 'pigeon', expr: 'thinking', text: 'd2.pigeon.again' }],
  d2_boar: [{ k: 'say', who: 'boar_worker', expr: 'neutral', text: 'd2.boar.1' }, { k: 'say', who: 'boar_worker', expr: 'thinking', text: 'd2.boar.2' }, { k: 'say', who: 'boar_worker', expr: 'neutral', text: 'd2.boar.3' }],
  d2_boar_lady: [
    duck('neutral', 'd2.boar.lady.1'),
    { k: 'say', who: 'boar_worker', expr: 'surprised', text: 'd2.boar.lady.2' },
    { k: 'say', who: 'boar_worker', expr: 'thinking', text: 'd2.boar.lady.3' },
    { k: 'set', flag: 'ch1.d2.lady_house', value: 'yes' },
    { k: 'toast', text: 'd2.lady_house.toast' },
  ],
  d2_mouse_m: [mouseM('suspicious', 'd2.mouse_m.1'), duck('neutral', 'd2.mouse_m.2'), mouseM('nervous', 'd2.mouse_m.3')],
  d2_mouse_m_fetch: [
    mouseM('surprised', 'd2.mouse_m.fetch.1'),
    mouseM('nervous', 'd2.mouse_m.fetch.2'),
    { k: 'set', flag: 'side.dinner', value: 'fetched' },
  ],
  side_dinner_offer: [
    mouseF('neutral', 'side.dinner.offer.1'),
    mouseF('laughing', 'side.dinner.offer.2'),
    { k: 'set', flag: 'side.dinner', value: 'offered' },
    {
      k: 'choice',
      options: [
        {
          text: 'side.dinner.accept',
          then: [duck('neutral', 'side.dinner.accept.1'), { k: 'set', flag: 'side.dinner', value: 'accepted' }],
        },
        { text: 'side.dinner.decline', then: [mouseF('neutral', 'side.dinner.decline.1')] },
      ],
    },
  ],
  side_dinner_waiting: [mouseF('angry', 'side.dinner.waiting')],
  side_dinner_done: [
    mouseF('laughing', 'side.dinner.done.1'),
    mouseF('neutral', 'side.dinner.done.2'),
    mouseF('nervous', 'side.dinner.done.3'),
    mouseF('neutral', 'side.dinner.done.4'),
    { k: 'set', flag: 'side.dinner', value: 'done' },
    { k: 'set', flag: 'ch1.clue.lady_detail', value: 'yes' },
    { k: 'toast', text: 'side.dinner.toast' },
    ...RUMOR,
  ],
  side_dinner_again: [mouseF('nervous', 'side.dinner.again')],
};

export { ENDING };
