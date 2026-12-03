/**
 * 第一章试玩段的对白与演出，逐句对应 docs/CH1_OPENING_SCRIPT.md。
 * 改台词请改 src/ch1/text.ts；改顺序、说话人、表情、分支请改这里。
 */
import type { BrawlId, BrawlItem } from './brawl';
import type { Ch1TextId } from './text';
import type { CharacterId, Ch1SceneId } from './world';
import type { Dir, Pos } from '../domain/types';
import type { StingId } from '../audio/cues';

export type ItemId = 'goods' | 'payment' | 'medicine' | 'jewelry' | 'ladder' | 'kite' | 'carrot' | 'earring' | BrawlItem;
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
  | 'ch1.d2.yard_seen'
  /** Seed of 老三's nervous walk on the night tail, redrawn on every attempt. */
  | 'ch1.d2.tail_seed'
  | 'ch1.d2.overheard'
  | 'ch1.d2.lady_deal'
  | 'ch1.d2.met_lady'
  | 'ch1.d2.third_confronted'
  | 'ch1.clue.wolf_claim'
  | 'ch1.clue.lady_detail'
  | 'ch1.clue.will_forced'
  | 'ch1.clue.death_mistake'
  /** CH1_SIDE_02「叫老头子回家吃饭」: offered → accepted → fetched → done. */
  | 'side.dinner'
  /** 欠兔妈妈的三十个橡果还清了（之后她才派风筝的活）。 */
  | 'ch1.debt_paid'
  // 第 2 天夜里（可选）与第 3 天
  /** 夜里摸进砖头屋书房看过了。 */
  | 'ch1.d2.study'
  /** Chapter end: the thatched cottage is blown away / the wood house smashed (the yard shows ruins). */
  | 'ch1.end.thatch_down'
  | 'ch1.end.wood_down'
  /** 主线结束后的自由活动（作者 2026-12-03）：上床睡觉才真正「未完待续」。 */
  | 'ch1.epilogue'
  /** The duck has climbed into the study once: 老三 went in after him, so the yard is empty from then on. */
  | 'ch1.d2.study_entered'
  /** 老三进书房时的自言自语播过了。 */
  | 'ch1.d2.study_third_in'
  | 'ch1.clue.will_draft'
  | 'ch1.clue.eldest_origin'
  /** 书房废纸篓里的空油纸（死因第 3 条线索）。 */
  | 'ch1.clue.wrappers'
  /** 夜里摸进过老二的木头屋（之后再进门直接进屋）。 */
  | 'ch1.d2.wood_entered'
  /** 老二说梦话被听见了。 */
  | 'ch1.d2.wood_sleeptalk'
  /** 老二账本里记着要挟老三的账（撞见北街小楼、封口价是木头屋）。 */
  | 'ch1.clue.blackmail'
  /** 首饰怎么拿回来的：'stolen'（第 2 天夜里偷）| 'bought'（第 3 天找老二买）。 */
  | 'ch1.d3.jewelry'
  /** 老二开的价，吓唬过之后是 '15'。 */
  | 'ch1.d3.price'
  /** 猫小姐收下首饰，说了两个秘密（死因第 2 条线索），然后离开。 */
  | 'ch1.clue.brothers_deal'
  | 'ch1.d3.lady_gone'
  /** 拿油纸问过兔妈妈（她让先取风筝）。 */
  | 'ch1.d3.rabbit_asked'
  /** 兔妈妈说老三一口气买了好多（死因第 4 条线索）。 */
  | 'ch1.clue.rabbit_carrots'
  | 'ch1.d3.confronted'
  /** 对质老三之后的选择：'tell' | 'cover' | 'hush'；收了封口费、汇报时照样说出来是 'sold'（作者 2026-12-03）。 */
  | 'ch1.d3.death'
  /** 顺手牵羊（作者 2026-12-03）：木头屋遗物里那只茶壶藏的老爷子体己，拿了是 'taken'。 */
  | 'ch1.loot.teapot'
  /** 顺手牵羊：书房书柜后头老三攒的那袋橡果，拿了是 'taken'。 */
  | 'ch1.loot.purse'
  /** 送货时从兔妈妈那包里抽了一根（作者 2026-12-03）：'yes'（还揣着）| 'sold'（卖掉了）。 */
  | 'job.goods_01.skim'
  /** 田鼠大叔背着老伴押橡果，被鸭子撞见（作者 2026-12-03）：'kept'（收钱替他瞒着）| 'told'（告诉大婶）。 */
  | 'side.dinner.secret'
  /** 老二塞钱请鸭子汇报时别提木头屋那笔（作者 2026-12-03）：'taken' → 汇报时 'kept' | 'sold'；或 'refused'。 */
  | 'ch1.d3.second_bribe'
  /** 交首饰前扣下一只珍珠耳坠（作者 2026-12-03）：'kept'（揣着）| 'offered'（兔妈妈问过，没卖）| 'sold'（卖给兔妈妈）。 */
  | 'ch1.earring'
  /** 汇报时把身世告诉了老大：'yes' | 'no'。 */
  | 'ch1.d3.origin_told'
  /** JOB_KITE_01「风筝挂树上了」: offered → accepted → delivered（风筝取下来了）→ done. */
  | 'job.kite_01';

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
  /** Branch on whether the duck has at least `min` acorns right now. */
  | { readonly k: 'ifAcorns'; readonly min: number; readonly then: Sequence; readonly else?: Sequence }
  /** A coin toss: `then` with probability `p`, otherwise `else`. */
  | { readonly k: 'chance'; readonly p: number; readonly then: Sequence; readonly else: Sequence }
  /** A short one-shot music cue (the scene music steps aside while it plays). */
  | { readonly k: 'sting'; readonly id: StingId }
  /** Moves the duck to another place (behind a fade): a new day starts at home. */
  | { readonly k: 'warp'; readonly scene: Ch1SceneId; readonly pos: Pos; readonly facing: Dir }
  /** Full-screen story illustration behind the dialogue; null takes it down. */
  | { readonly k: 'cg'; readonly asset: string | null }
  /**
   * A walker in a cutscene (作者 2026-12-02: 狼得走过来). Appears at path[0] and walks the rest, one tile
   * per beat; `facing` turns him at the end; `hide` sends him indoors. An NPC with the same id gives way
   * to him. `together` starts the walk without waiting, so the next walker can go at the same time.
   */
  | { readonly k: 'actor'; readonly id: string; readonly character: CharacterId; readonly path: readonly Pos[]; readonly facing?: Dir; readonly hide?: true; readonly together?: true }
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
  | 'd2_night_street' | 'd2_night_yard' | 'd2_night_window' | 'd2_window' | 'd2_window_wait' | 'd2_olddoor_night' | 'shop_closed'
  | 'd2_pigeon' | 'd2_pigeon_again' | 'd2_boar_idle' | 'd2_boar' | 'd2_boar_after' | 'd2_boar_lady' | 'd2_mouse_m' | 'd2_mouse_m_fetch' | 'd2_mouse_m_home'
  | 'side_dinner_offer' | 'side_dinner_waiting' | 'side_dinner_done' | 'side_dinner_again'
  | 'wooddoor_day' | 'studywindow_day' | 'd2_steal' | 'd2_wood_again' | 'd2_wooddoor_done'
  | 'wood_bed' | 'wood_bed_again' | 'wood_box' | 'wood_box_again' | 'wood_ledger' | 'wood_ledger_again' | 'wood_relics' | 'wood_relics_again'
  | 'd2_study_enter' | 'd2_study_again'
  | 'study_draft' | 'study_photo' | 'study_basket' | 'study_draft_again' | 'study_photo_again' | 'study_basket_again' | 'study_shelf' | 'study_shelf_again' | 'study_door' | 'study_third_in' | 'house_day' | 'house_night'
  | 'kite_offer' | 'kite_look' | 'kite_no_ladder' | 'kite_get' | 'kite_return' | 'boar_ladder'
  | 'rabbit_debt_pay' | 'rabbit_debt_short' | 'rabbit_wrappers_ask' | 'rabbit_wrappers_wait' | 'rabbit_wrappers_tell'
  | 'd3_bed' | 'd3_roommate' | 'd3_lady_wait' | 'd3_lady_give' | 'd3_olddoor_gone'
  | 'd3_second_buy' | 'd3_second_pay' | 'd3_second_stolen' | 'd3_second_after'
  | 'd3_third' | 'd3_third_confront' | 'd3_eldest_wait' | 'd3_report'
  | 'd3_second_bribe' | 'rabbit_earring'
  | 'epi_eldest' | 'epi_second' | 'epi_third' | 'epi_wolf' | 'epi_rabbit' | 'epi_mouse_f' | 'epi_mouse_m'
  | 'epi_boar' | 'epi_pigeon' | 'epi_roommate' | 'epi_bed';

const duck = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_detective', expr, text });
const mate = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_roommate', expr, text });
const mom = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'rabbit_mother', expr, text });
const pig = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_eldest', expr, text });
const wolf = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'wolf', expr, text });
const nar = (text: Ch1TextId): Step => ({ k: 'say', who: 'narration', text });

/** After the wood house's two finds: both in hand, the duck heads for the door. */
const WOOD_DONE: Step = {
  k: 'ifFlag',
  flag: 'ch1.clue.blackmail',
  eq: 'yes',
  then: [{ k: 'ifFlag', flag: 'ch1.d3.jewelry', eq: 'stolen', then: [duck('neutral', 'wood.done')] }],
};

/** After each of the study's three finds: once all three are seen, the study is done. */
const STUDY_DONE: Step = {
  k: 'ifFlag',
  flag: 'ch1.clue.will_draft',
  eq: 'yes',
  then: [
    {
      k: 'ifFlag',
      flag: 'ch1.clue.eldest_origin',
      eq: 'yes',
      then: [
        {
          k: 'ifFlag',
          flag: 'ch1.clue.wrappers',
          eq: 'yes',
          then: [{ k: 'set', flag: 'ch1.d2.study', value: 'yes' }, { k: 'toast', text: 'study.toast' }, duck('thinking', 'study.12')],
        },
      ],
    },
  ],
};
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
/** 抽出来的那根货：卖给黄鼠狼、卖回给狼（作者 2026-12-03）。 */
export const CARROT_WEASEL = 5;
export const CARROT_WOLF = 6;

/** 兜里有那根抽出来的货：塞给黄鼠狼，换他松手（作者 2026-12-03）。 */
type ChoiceOption = { readonly text: Ch1TextId; readonly then: Sequence };
const WEASEL_CARROT: ChoiceOption = {
  text: 'east.weasel.choice.carrot',
  then: [
    duck('smug', 'east.weasel.carrot.1'),
    weasel('neutral', 'east.weasel.carrot.2'),
    { k: 'take', item: 'carrot' },
    { k: 'acorns', delta: CARROT_WEASEL },
    { k: 'set', flag: 'job.goods_01.skim', value: 'sold' },
    { k: 'set', flag: 'ch1.weasel_cling', value: 'no' },
    weasel('neutral', 'east.weasel.carrot.3'),
    { k: 'toast', text: 'east.weasel.carrot.toast' },
  ],
};

/** The weasel has the duck by the sleeve: fight him off, or try to slip away (or buy him off with the skimmed carrot). */
const WEASEL_OPTIONS: readonly ChoiceOption[] = [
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
];

const WEASEL_CHOICE: Sequence = [
  {
    k: 'ifFlag',
    flag: 'job.goods_01.skim',
    eq: 'yes',
    then: [{ k: 'choice', options: [...WEASEL_OPTIONS, WEASEL_CARROT] }],
    else: [{ k: 'choice', options: WEASEL_OPTIONS }],
  },
];

/** 兜里那根货卖回给狼（第 2 天镇上、尾声）。 */
const WOLF_CARROT: Sequence = [
  {
    k: 'ifFlag',
    flag: 'job.goods_01.skim',
    eq: 'yes',
    then: [
      duck('thinking', 'wolf.carrot.ask'),
      {
        k: 'choice',
        options: [
          {
            text: 'wolf.carrot.sell',
            then: [
              duck('smug', 'wolf.carrot.1'),
              wolf('stunned', 'wolf.carrot.2'),
              duck('smug', 'wolf.carrot.3'),
              wolf('nervous', 'wolf.carrot.4'),
              { k: 'take', item: 'carrot' },
              { k: 'acorns', delta: CARROT_WOLF },
              { k: 'set', flag: 'job.goods_01.skim', value: 'sold' },
              { k: 'toast', text: 'wolf.carrot.toast' },
            ],
          },
          { text: 'wolf.carrot.keep', then: [] },
        ],
      },
    ],
  },
];

/** Going to bed at the end of day 2: day 3 starts at home. */
const DAY3_MORNING: Sequence = [
  nar('d2.end'),
  { k: 'fade', on: true },
  { k: 'set', flag: 'ch1.day', value: '3' },
  { k: 'warp', scene: 'duck_home', pos: { x: 2, y: 2 }, facing: 'down' },
  { k: 'fade', on: false },
  nar('d3.wake.1'),
  mate('happy', 'd3.wake.2'),
  duck('smug', 'd3.wake.3'),
  {
    k: 'ifFlag',
    flag: 'ch1.d3.jewelry',
    eq: 'stolen',
    then: [duck('thinking', 'd3.wake.4a')],
    else: [duck('thinking', 'd3.wake.4b')],
  },
];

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
/** 猫小姐露面以后（第 3 天交首饰时开门），对话里才用她的头像。 */
const cat = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'cat_lady', expr, text });
/** 猪老爷子：只在回忆里。 */
const father = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_father', expr, text });
const eldest = pig;
const mouseF = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_f', expr, text });
const mouseM = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_m', expr, text });
const RUMOR: Sequence = [{ k: 'set', flag: 'ch1.d2.rumor', value: 'yes' }, { k: 'toast', text: 'd2.rumor.toast' }];

/** JOB_KITE_01 的报酬（橡果）。 */
export const KITE_REWARD = 10;
/** 开场欠兔妈妈的橡果。 */
export const DEBT = 30;
/** 老二被吓唬之后的首饰价（作者 2026-12-02：先开 100，吓唬后降到 15）。 */
export const JEWELRY_PRICE = 15;
/** 老三的封口费（作者 2026-12-02 定 50）。 */
export const HUSH_MONEY = 50;
/** 顺手牵羊（作者 2026-12-03）：老二茶壶里老爷子的体己、老三书柜后头那袋橡果。 */
export const TEAPOT_LOOT = 12;
export const PURSE_LOOT = 20;
/** 老二的「咨询费」。 */
export const SECOND_BRIBE = 20;
/** 兔妈妈收那只珍珠耳坠的价。 */
export const EARRING_PRICE = 10;
/** 田鼠大叔的「茶钱」，大婶的谢礼也是这个数。 */
export const MOUSE_TIP = 5;

const boar = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'boar_worker', expr, text });

/** 兔妈妈说出老三买「货」的事（死因第 4 条线索）。 */
const RABBIT_TELL: Sequence = [
  mom('thinking', 'rt.1'),
  mom('surprised', 'rt.2'),
  mom('smug', 'rt.3'),
  mom('suspicious', 'rt.3b'),
  mom('smug', 'rt.3c'),
  duck('thinking', 'rt.4'),
  { k: 'set', flag: 'ch1.clue.rabbit_carrots', value: 'yes' },
  { k: 'toast', text: 'rt.toast' },
];

/** 付钱拿首饰；橡果不够就先去挣。 */
/** Paying 老二 the 15 acorns (or not yet). */
const JEWELRY_BUY: Sequence = [
  {
    k: 'ifAcorns',
    min: JEWELRY_PRICE,
    then: [
      {
        k: 'choice',
        options: [
          {
            text: 'd3.buy.pay',
            then: [
              { k: 'acorns', delta: -JEWELRY_PRICE },
              { k: 'give', item: 'jewelry' },
              { k: 'set', flag: 'ch1.d3.jewelry', value: 'bought' },
              second('nervous', 'd3.buy.paid'),
              { k: 'toast', text: 'd3.buy.toast' },
            ],
          },
          { text: 'd3.buy.later', then: [second('sly', 'd3.buy.later.1')] },
        ],
      },
    ],
    else: [duck('worried', 'd3.buy.poor')],
  },
];

/**
 * 獾警察欠的人情（「谁的地盘」选了「卖个人情」）在这里还（作者 2026-12-02）：叫上他，老二怕查销赃，白交出首饰。
 * Used once; without the favor it is the plain purchase.
 */
const JEWELRY_FAVOR: Sequence = [
  duck('smug', 'd3.favor.1'),
  nar('d3.favor.2'),
  { k: 'say', who: 'badger_police', expr: 'suspicious', text: 'd3.favor.3' },
  second('shocked', 'd3.favor.4'),
  { k: 'say', who: 'badger_police', expr: 'alert', text: 'd3.favor.5' },
  second('nervous', 'd3.favor.6'),
  { k: 'give', item: 'jewelry' },
  { k: 'set', flag: 'ch1.d3.jewelry', value: 'favor' },
  { k: 'set', flag: 'job.clear_01.paid', value: 'used' },
  { k: 'say', who: 'badger_police', expr: 'neutral', text: 'd3.favor.7' },
  { k: 'toast', text: 'd3.favor.toast' },
];

const JEWELRY_PAY: Sequence = [
  {
    k: 'ifFlag',
    flag: 'job.clear_01.paid',
    eq: 'favor',
    then: [
      {
        k: 'choice',
        options: [
          { text: 'd3.buy.favor', then: JEWELRY_FAVOR },
          { text: 'd3.buy.money', then: JEWELRY_BUY },
        ],
      },
    ],
    else: JEWELRY_BUY,
  },
];

/** 汇报里老二要挟老三的那一段。 */
const REPORT_SECOND: Sequence = [
  duck('neutral', 'rep.5'),
  { k: 'ifFlag', flag: 'ch1.clue.blackmail', eq: 'yes', then: [duck('neutral', 'rep.5c')] },
  eldest('angry', 'rep.5b'),
];

/** 章末：狼吹散茅草屋、砸烂木头屋，三兄弟躲进砖屋；借条落到狼脸上；鸭子的旁白揭晓（GAME_DESIGN §17.4）。 */
const CHAPTER_END: Sequence = [
  // 契机：老大赌气要卖地，狼在院门外听见。那块地是抵给狼家的，一卖就永远讨不回了（作者 2026-12-02 采纳）。
  eldest('angry', 'end3.0a'),
  // 知道了自己不是亲生的，老大多一句（作者 2026-12-02）。
  { k: 'ifFlag', flag: 'ch1.d3.origin_told', eq: 'yes', then: [eldest('angry', 'end3.0a2')] },
  // 鸭子拿了报酬走到院门口，被狼挤开，靠在门柱上看完全程。狼在地图上走过来、毁房子，房子毁了院子跟着变（作者 2026-12-02）。
  { k: 'fade', on: true },
  { k: 'warp', scene: 'thatched', pos: { x: 8, y: 7 }, facing: 'right' },
  { k: 'fade', on: false },
  nar('end3.0b'),
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 8 }, { x: 9, y: 7 }], facing: 'left' },
  wolf('menacing', 'end3.0c'),
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 7 }, { x: 9, y: 6 }, { x: 9, y: 5 }, { x: 9, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }], facing: 'down' },
  nar('end3.1'),
  wolf('menacing', 'end3.2'),
  eldest('angry', 'end3.3'),
  wolf('furious', 'end3.4'),
  nar('end3.4b'),
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 4, y: 4 }], facing: 'up' },
  nar('end3.4c'),
  { k: 'cg', asset: 'ch1.ending_blow' },
  nar('end3.5'),
  { k: 'cg', asset: null },
  { k: 'set', flag: 'ch1.end.thatch_down', value: 'yes' },
  // 老大逃进老二的木头屋，老二也缩了进去；狼追过去。
  { k: 'actor', id: 'pig_eldest', character: 'pig_eldest', path: [{ x: 4, y: 5 }, { x: 4, y: 6 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 7, y: 6 }, { x: 8, y: 6 }, { x: 8, y: 5 }, { x: 9, y: 5 }, { x: 10, y: 5 }, { x: 11, y: 5 }, { x: 11, y: 4 }, { x: 11, y: 3 }], facing: 'up', hide: true },
  { k: 'actor', id: 'pig_second', character: 'pig_second', path: [{ x: 10, y: 3 }, { x: 11, y: 3 }], facing: 'up', hide: true },
  nar('end3.5b'),
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 4, y: 4 }, { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 7, y: 4 }, { x: 8, y: 4 }, { x: 9, y: 4 }, { x: 10, y: 4 }, { x: 11, y: 4 }], facing: 'up' },
  wolf('furious', 'end3.5c'),
  { k: 'cg', asset: 'ch1.ending_smash' },
  nar('end3.6'),
  second('shocked', 'end3.7'),
  third('panicked', 'end3.8'),
  { k: 'cg', asset: null },
  { k: 'set', flag: 'ch1.end.wood_down', value: 'yes' },
  // 老大、老二一起逃向砖头屋，老三在门口招手，三个都进了屋。
  { k: 'actor', id: 'pig_third', character: 'pig_third', path: [{ x: 17, y: 3 }], facing: 'left' },
  { k: 'actor', id: 'pig_eldest', character: 'pig_eldest', path: [{ x: 11, y: 3 }, { x: 12, y: 3 }, { x: 13, y: 3 }, { x: 14, y: 3 }, { x: 15, y: 3 }, { x: 16, y: 3 }], facing: 'up', hide: true, together: true },
  { k: 'actor', id: 'pig_second', character: 'pig_second', path: [{ x: 11, y: 4 }, { x: 12, y: 4 }, { x: 13, y: 4 }, { x: 14, y: 4 }, { x: 15, y: 4 }, { x: 16, y: 4 }, { x: 16, y: 3 }], facing: 'up', hide: true },
  { k: 'actor', id: 'pig_third', character: 'pig_third', path: [{ x: 17, y: 3 }], facing: 'up', hide: true },
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 11, y: 4 }, { x: 12, y: 4 }, { x: 13, y: 4 }, { x: 14, y: 4 }, { x: 15, y: 4 }, { x: 16, y: 4 }], facing: 'up' },
  nar('end3.9'),
  // 呼应原版童话：狼从烟囱进来就掉进开水锅（作者 2026-12-02）。
  third('smug', 'end3.9b'),
  third('smug', 'end3.10'),
  second('sly', 'end3.11'),
  {
    k: 'ifFlag',
    flag: 'ch1.d3.origin_told',
    eq: 'yes',
    then: [eldest('angry', 'end3.12b')],
    else: [eldest('angry', 'end3.12')],
  },
  { k: 'cg', asset: 'ch1.ending_brick' },
  nar('end3.13'),
  wolf('nervous', 'end3.14'),
  { k: 'cg', asset: null },
  wolf('stunned', 'end3.15'),
  wolf('gleeful', 'end3.16'),
  // 借据一式两份：狼家那份早丢了；老爷子那份夹在旧纸堆里，被老大当废纸塞进了茅草屋墙缝挡风（作者 2026-12-02）。
  wolf('gleeful', 'end3.16b'),
  wolf('gleeful', 'end3.17'),
  nar('end3.18'),
  { k: 'fade', on: true },
  // 三幕之后，鸭子的旁白交代来龙去脉（作者 2026-12-02）。
  duck('thinking', 'end3.19'),
  duck('thinking', 'end3.19b'),
  duck('thinking', 'end3.19c'),
  duck('thinking', 'end3.20'),
  duck('neutral', 'end3.21'),
  duck('thinking', 'end3.21b'),
  duck('thinking', 'end3.21c'),
  duck('annoyed', 'end3.22'),
  // 主线到此结束，但鸭子还能四处走走，看看各家后来怎么样（作者 2026-12-03）。回家上床才是「未完待续」。
  { k: 'set', flag: 'ch1.epilogue', value: 'yes' },
  { k: 'warp', scene: 'thatched', pos: { x: 9, y: 7 }, facing: 'up' },
  { k: 'fade', on: false },
  duck('thinking', 'epi.start'),
];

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
    // 少了一根，兔妈妈当天就知道了（作者 2026-12-03）。
    {
      k: 'ifFlag',
      flag: 'job.goods_01.skim',
      eq: 'yes',
      then: [mom('suspicious', 'street.pay.skim.1'), mom('sinister', 'street.pay.skim.2'), mom('sinister', 'street.pay.skim.3'), duck('worried', 'street.pay.skim.4')],
    },
    mom('happy', 'street.pay.3'),
    { k: 'take', item: 'payment' },
    { k: 'acorns', delta: 20 },
    { k: 'set', flag: 'job.goods_01', value: 'done' },
    { k: 'sting', id: '10' },
    { k: 'toast', text: 'ui.toast.paid' },
  ],
  street_done: [mom('happy', 'street.done')],
  // 还兔妈妈的三十个橡果（作者 2026-12-02）：第几天还都行，不还她不派风筝的活。
  rabbit_debt_pay: [
    { k: 'ifFlag', flag: 'ch1.clue.wrappers', eq: 'yes', then: [mom('smug', 'debt.wrappers')] },
    mom('smug', 'debt.ask'),
    {
      k: 'choice',
      options: [
        {
          text: 'debt.choice.pay',
          then: [
            duck('annoyed', 'debt.pay.1'),
            { k: 'acorns', delta: -DEBT },
            { k: 'set', flag: 'ch1.debt_paid', value: 'yes' },
            mom('happy', 'debt.pay.2'),
            mom('happy', 'debt.pay.3'),
            duck('neutral', 'debt.pay.4'),
            { k: 'toast', text: 'debt.toast' },
          ],
        },
        { text: 'debt.choice.later', then: [duck('neutral', 'debt.later.1'), mom('scolding', 'debt.later.2')] },
      ],
    },
  ],
  rabbit_debt_short: [
    { k: 'ifFlag', flag: 'ch1.clue.wrappers', eq: 'yes', then: [mom('smug', 'debt.wrappers')] },
    mom('suspicious', 'debt.short.1'),
    duck('neutral', 'debt.short.2'),
    mom('scolding', 'debt.short.3'),
  ],
  street_alley_blocked: [duck('neutral', 'street.alley_blocked')],

  // —— 3. 茅草屋 ——
  thatched_brief: [
    nar('thatched.1'),
    pig('suspicious', 'thatched.2'),
    duck('smug', 'thatched.3'),
    pig('angry', 'thatched.4'),
    pig('angry', 'thatched.5'),
    pig('angry', 'thatched.6'),
    pig('angry', 'thatched.6b'),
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
    duck('neutral', 'east.second.11b'),
    second('sly', 'east.second.11c'),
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
    duck('neutral', 'east.third.7b'),
    third('neutral', 'east.third.7c'),
    duck('thinking', 'east.third.8'),
    third('neutral', 'east.third.9'),
    duck('suspicious', 'east.third.10'),
    third('neutral', 'east.third.11'),
    { k: 'set', flag: 'ch1.met_third', value: 'yes' },
    third('neutral', 'east.third.offer.1'),
    duck('suspicious', 'east.third.offer.why'),
    third('neutral', 'east.third.offer.why.1'),
    third('neutral', 'east.third.offer.why.2'),
    // 口误伏笔：他亲手送给父亲的「药」害死了父亲，第 3 天对质时鸭子会点破（作者 2026-12-02）。
    duck('thinking', 'east.third.offer.why.3'),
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
    // 克扣（作者 2026-12-03）：趁狼还没回过神，拆个角抽一根。
    duck('thinking', 'alley.skim.ask'),
    {
      k: 'choice',
      options: [
        { text: 'alley.skim.leave', then: [] },
        {
          text: 'alley.skim.take',
          then: [nar('alley.skim.took'), { k: 'give', item: 'carrot' }, { k: 'set', flag: 'job.goods_01.skim', value: 'yes' }],
        },
      ],
    },
    wolf('wary', 'alley.deliver.1'),
    duck('neutral', 'alley.deliver.2'),
    wolf('stunned', 'alley.deliver.3'),
    nar('alley.deliver.4'),
    { k: 'take', item: 'goods' },
    {
      k: 'ifFlag',
      flag: 'job.goods_01.skim',
      eq: 'yes',
      then: [wolf('wary', 'alley.skim.1'), duck('neutral', 'alley.skim.2'), wolf('nervous', 'alley.skim.3')],
    },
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
        { text: 'home.sleep.yes', then: DAY3_MORNING },
        { text: 'home.sleep.no', then: [duck('neutral', 'home.sleep.no.1')] },
      ],
    },
  ],
  d2_roommate: [mate('confused', 'd2.roommate.1'), duck('smug', 'd2.roommate.2'), mate('confused', 'd2.roommate.3'), duck('neutral', 'd2.roommate.4'), mate('happy', 'd2.roommate.5'), duck('annoyed', 'd2.roommate.6')],
  d2_wolf_scene: [
    nar('d2.wolf.1'),
    // 作者 2026-12-03：三兄弟都出来站到老大这边一起赶狼，狼走了才各自回屋。鸭子先让开门口。
    { k: 'warp', scene: 'thatched', pos: { x: 10, y: 7 }, facing: 'left' },
    { k: 'actor', id: 'pig_second', character: 'pig_second', path: [{ x: 10, y: 3 }, { x: 10, y: 4 }, { x: 9, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }], facing: 'left', together: true },
    { k: 'actor', id: 'pig_third', character: 'pig_third', path: [{ x: 17, y: 3 }, { x: 17, y: 4 }, { x: 16, y: 4 }, { x: 15, y: 4 }, { x: 14, y: 4 }, { x: 13, y: 4 }, { x: 12, y: 4 }, { x: 11, y: 4 }, { x: 10, y: 4 }, { x: 9, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 4 }, { x: 7, y: 5 }], facing: 'left' },
    wolf('menacing', 'd2.wolf.2'),
    eldest('angry', 'd2.wolf.3'),
    second('sly', 'd2.wolf.4'),
    wolf('nervous', 'd2.wolf.5'),
    third('neutral', 'd2.wolf.6'),
    eldest('angry', 'd2.wolf.7'),
    nar('d2.wolf.8'),
    { k: 'actor', id: 'wolf_yard', character: 'wolf', path: [{ x: 5, y: 4 }, { x: 6, y: 4 }, { x: 7, y: 4 }, { x: 8, y: 4 }, { x: 8, y: 5 }, { x: 8, y: 6 }, { x: 8, y: 7 }, { x: 9, y: 7 }], facing: 'up' },
    { k: 'set', flag: 'ch1.d2.wolf_scene', value: 'yes' },
    wolf('menacing', 'd2.wolf.9'),
    { k: 'actor', id: 'wolf_yard', character: 'wolf', path: [{ x: 9, y: 7 }, { x: 9, y: 8 }], hide: true },
    // 狼一走，三兄弟谁也不理谁，各回各屋。
    { k: 'actor', id: 'pig_second', character: 'pig_second', path: [{ x: 6, y: 5 }, { x: 6, y: 4 }, { x: 7, y: 4 }, { x: 8, y: 4 }, { x: 9, y: 4 }, { x: 10, y: 4 }, { x: 10, y: 3 }], facing: 'down', together: true },
    { k: 'actor', id: 'pig_third', character: 'pig_third', path: [{ x: 7, y: 5 }, { x: 7, y: 4 }, { x: 8, y: 4 }, { x: 9, y: 4 }, { x: 10, y: 4 }, { x: 11, y: 4 }, { x: 12, y: 4 }, { x: 13, y: 4 }, { x: 14, y: 4 }, { x: 15, y: 4 }, { x: 16, y: 4 }, { x: 17, y: 4 }, { x: 17, y: 3 }], facing: 'down' },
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
    wolf('menacing', 'd2.wolftalk.3b'),
    wolf('nervous', 'd2.wolftalk.3c'),
    duck('thinking', 'd2.wolftalk.4'),
    { k: 'set', flag: 'ch1.d2.wolf_talked', value: 'yes' },
  ],
  d2_wolf_again: [wolf('wary', 'd2.wolftalk.again'), ...WOLF_CARROT],
  d2_eldest: [eldest('angry', 'd2.eldest'), eldest('suspicious', 'd2.eldest.2')],
  d2_second: [second('sly', 'd2.second'), second('sly', 'd2.second.2')],
  d2_third_early: [third('neutral', 'd2.third.early'), third('neutral', 'd2.third.early.2')],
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
    duck('suspicious', 'd2.third.9b'),
    third('panicked', 'd2.third.9c'),
    third('panicked', 'd2.third.10'),
    duck('thinking', 'd2.third.11'),
    { k: 'set', flag: 'ch1.d2.third_confronted', value: 'yes' },
    { k: 'set', flag: 'ch1.clue.will_forced', value: 'yes' },
    { k: 'set', flag: 'ch1.clue.death_mistake', value: 'yes' },
    { k: 'toast', text: 'd2.third.toast' },
    // 天黑：老三慌成那样，今晚准有动作；鸭子想起猫小姐那句「晚上来拿干净」，找个地方藏起来等天黑（作者 2026-12-02）。
    duck('thinking', 'd2.dusk.1'),
    duck('thinking', 'd2.dusk.2'),
    duck('neutral', 'd2.dusk.hide'),
    { k: 'fade', on: true },
    { k: 'warp', scene: 'thatched', pos: { x: 13, y: 6 }, facing: 'up' },
    { k: 'set', flag: 'ch1.d2.night', value: 'yes' },
    { k: 'fade', on: false },
    nar('d2.dusk.wait'),
    // 过场：老三从砖头屋出来，四下张望，溜出院门。
    nar('d2.dusk.4'),
    { k: 'actor', id: 'pig_third', character: 'pig_third', path: [{ x: 17, y: 3 }, { x: 17, y: 4 }, { x: 16, y: 4 }, { x: 15, y: 4 }, { x: 14, y: 4 }, { x: 13, y: 4 }, { x: 12, y: 4 }, { x: 11, y: 4 }, { x: 10, y: 4 }, { x: 10, y: 5 }, { x: 10, y: 6 }, { x: 10, y: 7 }, { x: 9, y: 7 }, { x: 9, y: 8 }], facing: 'down', hide: true },
    duck('suspicious', 'd2.dusk.3'),
  ],
  d2_third_again: [third('panicked', 'd2.third.again')],
  d2_olddoor_locked: [duck('neutral', 'd2.olddoor.locked')],
  d2_olddoor_after: [duck('thinking', 'd2.olddoor.after')],
  d2_olddoor_night: [duck('thinking', 'd2.night.door')],
  d2_window: [duck('neutral', 'd2.window')],
  d2_window_wait: [duck('thinking', 'd2.window.wait')],
  shop_closed: [nar('shop.closed')],
  d2_night_street: [nar('d2.night.street.1'), duck('thinking', 'd2.night.street.2')],
  // 偷听完回院子：老三结完账睡不着，在院子里踱步（作者 2026-12-02）。
  d2_night_yard: [nar('d2.night.yard.1'), duck('thinking', 'd2.night.yard.2')],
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
    // 小楼是老爷子为了和她私会租的，不是猪家产业，所以不在遗嘱里。白天隔着门她什么都不透露：不说自己是谁、
    // 不提首饰，问遗嘱只说不知道、该问老三去。鸭子还没帮她办过事，她不会多说（作者 2026-12-02）；
    // 鸭子自己推断出她知情，拿这个去追问老三。
    duck('suspicious', 'd2.lady.5a'),
    woman('d2.lady.5b'),
    duck('thinking', 'd2.lady.5c'),
    woman('d2.lady.5d'),
    duck('suspicious', 'd2.lady.6'),
    woman('d2.lady.7'),
    duck('thinking', 'd2.lady.8'),
    woman('d2.lady.9'),
    duck('suspicious', 'd2.lady.10'),
    woman('d2.lady.11'),
    nar('d2.lady.12'),
    duck('thinking', 'd2.lady.13'),
    duck('thinking', 'd2.lady.13b'),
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
  d2_boar_idle: [{ k: 'say', who: 'boar_worker', expr: 'neutral', text: 'd2.boar.idle.1' }, duck('neutral', 'd2.boar.idle.2')],
  d2_boar: [duck('neutral', 'd2.boar.0'), { k: 'say', who: 'boar_worker', expr: 'neutral', text: 'd2.boar.1' }, { k: 'say', who: 'boar_worker', expr: 'thinking', text: 'd2.boar.2' }, { k: 'say', who: 'boar_worker', expr: 'neutral', text: 'd2.boar.3' }],
  d2_boar_after: [{ k: 'say', who: 'boar_worker', expr: 'laughing', text: 'd2.boar.after' }],
  d2_boar_lady: [
    {
      k: 'ifFlag',
      flag: 'ch1.d2.rumor',
      eq: 'yes',
      // 鸽子那条路：先听说有位小姐；田鼠大婶那条路：先听说小楼是老爷子租的。
      then: [
        duck('neutral', 'd2.boar.lady.1'),
        { k: 'say', who: 'boar_worker', expr: 'surprised', text: 'd2.boar.lady.2' },
        { k: 'say', who: 'boar_worker', expr: 'thinking', text: 'd2.boar.lady.3' },
      ],
      else: [
        duck('neutral', 'd2.boar.house.1'),
        { k: 'say', who: 'boar_worker', expr: 'surprised', text: 'd2.boar.house.2' },
        { k: 'say', who: 'boar_worker', expr: 'thinking', text: 'd2.boar.house.3' },
      ],
    },
    { k: 'set', flag: 'ch1.d2.lady_house', value: 'yes' },
    { k: 'toast', text: 'd2.lady_house.toast' },
  ],
  d2_mouse_m: [mouseM('suspicious', 'd2.mouse_m.1'), duck('neutral', 'd2.mouse_m.2'), mouseM('nervous', 'd2.mouse_m.3')],
  d2_mouse_m_fetch: [
    mouseM('surprised', 'd2.mouse_m.fetch.1'),
    // 他根本不是在看棋（作者 2026-12-03）：背着老伴押橡果。
    nar('mouse.secret.1'),
    duck('suspicious', 'mouse.secret.2'),
    mouseM('scared', 'mouse.secret.3'),
    mouseM('nervous', 'mouse.secret.4'),
    mouseM('nervous', 'mouse.secret.5'),
    {
      k: 'choice',
      options: [
        {
          text: 'mouse.secret.keep',
          then: [
            { k: 'acorns', delta: MOUSE_TIP },
            { k: 'set', flag: 'side.dinner.secret', value: 'kept' },
            duck('smug', 'mouse.secret.keep.1'),
            { k: 'toast', text: 'mouse.secret.keep.toast' },
          ],
        },
        {
          text: 'mouse.secret.tell',
          then: [duck('neutral', 'mouse.secret.tell.1'), mouseM('scared', 'mouse.secret.tell.2'), { k: 'set', flag: 'side.dinner.secret', value: 'told' }],
        },
      ],
    },
    mouseM('nervous', 'd2.mouse_m.fetch.2'),
    // 过场：田鼠大叔一路小跑回家，站到老伴身边（作者 2026-12-02）。
    { k: 'actor', id: 'mouse_m', character: 'mouse_townsfolk_m', path: [{ x: 24, y: 7 }, { x: 23, y: 7 }, { x: 22, y: 7 }, { x: 21, y: 7 }, { x: 20, y: 7 }, { x: 19, y: 7 }, { x: 18, y: 7 }, { x: 17, y: 7 }, { x: 16, y: 7 }, { x: 15, y: 7 }, { x: 14, y: 7 }, { x: 13, y: 7 }, { x: 12, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 7 }, { x: 9, y: 7 }, { x: 8, y: 7 }, { x: 7, y: 7 }], facing: 'left' },
    { k: 'set', flag: 'side.dinner', value: 'fetched' },
  ],
  d2_mouse_m_home: [mouseM('nervous', 'd2.mouse_m.home')],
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
    {
      k: 'ifFlag',
      flag: 'side.dinner.secret',
      eq: 'told',
      then: [
        duck('neutral', 'mouse.told.1'),
        mouseF('angry', 'mouse.told.2'),
        mouseF('angry', 'mouse.told.3'),
        { k: 'acorns', delta: MOUSE_TIP },
        { k: 'toast', text: 'mouse.told.toast' },
      ],
      else: [duck('neutral', 'mouse.kept.1')],
    },
    mouseF('neutral', 'side.dinner.done.2'),
    mouseF('nervous', 'side.dinner.done.3'),
    mouseF('neutral', 'side.dinner.done.4'),
    { k: 'set', flag: 'side.dinner', value: 'done' },
    { k: 'set', flag: 'ch1.clue.lady_detail', value: 'yes' },
    { k: 'toast', text: 'side.dinner.toast' },
    // 田鼠大婶只说北街小楼是老爷子租的、他有时晚上过去；看见小姐出入的是野猪（作者 2026-12-02）。
    { k: 'toast', text: 'side.dinner.house.toast' },
  ],
  side_dinner_again: [mouseF('nervous', 'side.dinner.again')],
  // —— 7. 第 2 天夜里（可选）：老二的木头屋、老三的书房 ——
  wooddoor_day: [duck('neutral', 'wooddoor.day')],
  studywindow_day: [duck('neutral', 'studywindow.day')],
  // 老二的木头屋（作者 2026-12-02）：没人巡逻，老二睡死了，进屋随便翻。床脚鞋盒里是首饰，
  // 抽屉里的账本记着他撞见老三和北街那位小姐、拿木头屋当封口价——老二要挟老三的证据。
  d2_steal: [
    duck('thinking', 'steal.0'),
    nar('steal.1'),
    { k: 'set', flag: 'ch1.d2.wood_entered', value: 'yes' },
    { k: 'warp', scene: 'woodroom', pos: { x: 4, y: 5 }, facing: 'up' },
    nar('steal.2'),
    duck('thinking', 'wood.enter.1'),
    duck('neutral', 'wood.enter.2'),
  ],
  d2_wood_again: [
    nar('wood.again'),
    { k: 'warp', scene: 'woodroom', pos: { x: 4, y: 5 }, facing: 'up' },
  ],
  wood_bed: [
    nar('wood.bed.1'),
    nar('wood.bed.2'),
    nar('wood.bed.3'),
    duck('smug', 'wood.bed.4'),
    nar('wood.bed.5'),
    { k: 'set', flag: 'ch1.d2.wood_sleeptalk', value: 'yes' },
  ],
  wood_bed_again: [nar('wood.bed.again')],
  wood_box: [
    nar('wood.box.0'),
    nar('steal.box'),
    { k: 'give', item: 'jewelry' },
    { k: 'set', flag: 'ch1.d3.jewelry', value: 'stolen' },
    duck('smug', 'steal.box.2'),
    { k: 'toast', text: 'steal.toast' },
    WOOD_DONE,
  ],
  wood_box_again: [duck('neutral', 'wood.box.again')],
  wood_ledger: [
    nar('steal.drawer'),
    nar('wood.ledger.0'),
    nar('wood.ledger.1'),
    nar('wood.ledger.2'),
    nar('wood.ledger.3'),
    nar('wood.ledger.4'),
    duck('surprised', 'wood.ledger.5'),
    duck('thinking', 'wood.ledger.6'),
    { k: 'set', flag: 'ch1.clue.blackmail', value: 'yes' },
    { k: 'toast', text: 'wood.ledger.toast' },
    WOOD_DONE,
  ],
  wood_ledger_again: [duck('neutral', 'wood.ledger.again')],
  // 顺手牵羊（作者 2026-12-03）：缺口茶壶里藏着老爷子的体己，老二自己都不知道，标价一个橡果。
  wood_relics: [
    nar('wood.relics.1'),
    duck('neutral', 'wood.relics.2'),
    nar('loot.teapot.1'),
    nar('loot.teapot.2'),
    duck('thinking', 'loot.teapot.3'),
    {
      k: 'choice',
      options: [
        {
          text: 'loot.teapot.take',
          then: [
            { k: 'acorns', delta: TEAPOT_LOOT },
            { k: 'set', flag: 'ch1.loot.teapot', value: 'taken' },
            duck('smug', 'loot.teapot.take.1'),
            { k: 'toast', text: 'loot.teapot.toast' },
          ],
        },
        { text: 'loot.teapot.leave', then: [duck('neutral', 'loot.teapot.leave.1')] },
      ],
    },
  ],
  wood_relics_again: [duck('neutral', 'loot.teapot.again')],
  d2_wooddoor_done: [duck('neutral', 'steal.done')],
  // 砖头屋书房（作者 2026-12-02）：翻窗进去是一张小地图，老三随后也进屋走动，鸭子要一边躲一边翻三处：
  // 书桌上的遗嘱草稿、墙上的旧全家福（背面有老爷子的亲笔字）、墙角废纸篓里的空油纸。三处都翻过才算查完。
  d2_study_enter: [
    duck('thinking', 'study.0'),
    nar('study.1'),
    { k: 'set', flag: 'ch1.d2.study_entered', value: 'yes' },
    { k: 'warp', scene: 'study', pos: { x: 1, y: 3 }, facing: 'right' },
    nar('study.enter.1'),
    duck('thinking', 'study.enter.2'),
  ],
  study_draft: [
    nar('study.2'),
    duck('suspicious', 'study.3'),
    nar('study.3b'),
    { k: 'set', flag: 'ch1.clue.will_draft', value: 'yes' },
    STUDY_DONE,
  ],
  study_photo: [
    nar('study.4'),
    { k: 'cg', asset: 'ch1.pig_family_photo' },
    nar('study.5'),
    duck('thinking', 'study.6'),
    nar('study.7'),
    nar('study.8'),
    { k: 'cg', asset: null },
    duck('surprised', 'study.9'),
    { k: 'set', flag: 'ch1.clue.eldest_origin', value: 'yes' },
    STUDY_DONE,
  ],
  study_basket: [
    nar('study.10'),
    duck('thinking', 'study.11'),
    { k: 'set', flag: 'ch1.clue.wrappers', value: 'yes' },
    STUDY_DONE,
  ],
  study_draft_again: [duck('neutral', 'study.seen')],
  study_photo_again: [duck('neutral', 'study.seen')],
  study_basket_again: [duck('neutral', 'study.seen')],
  // 老三进书房：摸黑进来，自言自语；鸭子缩在暗处（作者 2026-12-02）。
  study_third_in: [
    nar('study.third.1'),
    third('panicked', 'study.third.2'),
    third('neutral', 'study.third.3'),
    third('panicked', 'study.third.4'),
    third('panicked', 'study.third.5'),
    duck('thinking', 'study.third.6'),
    duck('suspicious', 'study.third.7'),
  ],
  house_day: [duck('neutral', 'house.day')],
  house_night: [duck('annoyed', 'house.night')],
  // 顺手牵羊（作者 2026-12-03）：书柜后头老三攒的一袋橡果，缝着「给妈妈修坟」。
  study_shelf: [
    nar('loot.purse.1'),
    duck('thinking', 'loot.purse.2'),
    {
      k: 'choice',
      options: [
        {
          text: 'loot.purse.take',
          then: [
            { k: 'acorns', delta: PURSE_LOOT },
            { k: 'set', flag: 'ch1.loot.purse', value: 'taken' },
            duck('smug', 'loot.purse.take.1'),
            { k: 'toast', text: 'loot.purse.toast' },
          ],
        },
        { text: 'loot.purse.leave', then: [duck('thinking', 'loot.purse.leave.1')] },
      ],
    },
  ],
  study_shelf_again: [duck('neutral', 'study.shelf')],
  study_door: [duck('thinking', 'study.door')],
  d2_study_again: [duck('neutral', 'study.again')],
  // —— 8. JOB_KITE_01「风筝挂树上了」（第 2 天起，兔妈妈） ——
  kite_offer: [
    mom('worried', 'kite.offer.1'),
    mom('neutral', 'kite.offer.2'),
    { k: 'set', flag: 'job.kite_01', value: 'offered' },
    {
      k: 'choice',
      options: [
        { text: 'kite.accept', then: [duck('neutral', 'kite.accept.1'), { k: 'set', flag: 'job.kite_01', value: 'accepted' }, { k: 'toast', text: 'kite.toast.accept' }] },
        { text: 'kite.decline', then: [mom('dismissive', 'kite.decline.1')] },
      ],
    },
  ],
  kite_look: [duck('neutral', 'kite.look')],
  kite_no_ladder: [duck('thinking', 'kite.noladder')],
  boar_ladder: [
    duck('neutral', 'kite.boar.1'),
    boar('laughing', 'kite.boar.2'),
    { k: 'give', item: 'ladder' },
    { k: 'toast', text: 'kite.toast.ladder' },
  ],
  kite_get: [
    nar('kite.get.1'),
    { k: 'take', item: 'ladder' },
    { k: 'give', item: 'kite' },
    { k: 'set', flag: 'job.kite_01', value: 'delivered' },
    nar('kite.get.2'),
  ],
  kite_return: [
    mom('happy', 'kite.ret.1'),
    nar('kite.ret.2'),
    { k: 'take', item: 'kite' },
    { k: 'acorns', delta: KITE_REWARD },
    { k: 'set', flag: 'job.kite_01', value: 'done' },
    { k: 'toast', text: 'kite.toast.done' },
    { k: 'ifFlag', flag: 'ch1.d3.rabbit_asked', eq: 'yes', then: [mom('smug', 'kite.ret.3'), ...RABBIT_TELL] },
  ],
  // 拿书房的空油纸问兔妈妈：先取风筝才说（之前做过就直接说）。
  rabbit_wrappers_ask: [
    duck('neutral', 'rw.1'),
    mom('suspicious', 'rw.2'),
    duck('neutral', 'rw.3'),
    mom('smug', 'rw.4'),
    { k: 'set', flag: 'ch1.d3.rabbit_asked', value: 'yes' },
    {
      k: 'ifFlag',
      flag: 'job.kite_01',
      eq: 'accepted',
      then: [mom('scolding', 'rw.5b')],
      else: [mom('thinking', 'rw.5'), { k: 'set', flag: 'job.kite_01', value: 'accepted' }, { k: 'toast', text: 'kite.toast.accept' }],
    },
  ],
  rabbit_wrappers_wait: [mom('scolding', 'rw.wait')],
  // 珍珠耳坠卖给兔妈妈（作者 2026-12-03）：她不问来路。
  rabbit_earring: [
    mom('surprised', 'earring.rabbit.1'),
    mom('smug', 'earring.rabbit.2'),
    mom('sinister', 'earring.rabbit.3'),
    {
      k: 'choice',
      options: [
        {
          text: 'earring.rabbit.sell',
          then: [
            { k: 'take', item: 'earring' },
            { k: 'acorns', delta: EARRING_PRICE },
            { k: 'set', flag: 'ch1.earring', value: 'sold' },
            mom('happy', 'earring.rabbit.sold'),
            { k: 'toast', text: 'earring.rabbit.toast' },
          ],
        },
        { text: 'earring.rabbit.keep', then: [{ k: 'set', flag: 'ch1.earring', value: 'offered' }, mom('smug', 'earring.rabbit.kept')] },
      ],
    },
  ],
  rabbit_wrappers_tell: [duck('neutral', 'rw.1'), mom('happy', 'rw.done'), ...RABBIT_TELL],
  // —— 9. 第 3 天 ——
  d3_bed: [duck('annoyed', 'd3.bed')],
  // —— 尾声：后续状况（作者 2026-12-03）。老爷子早把家产败光：猪妈妈的首饰送了人，房子押了不知多少回；狼要去告状。 ——
  epi_eldest: [
    eldest('angry', 'epi.eldest.1'),
    eldest('sad', 'epi.eldest.2'),
    { k: 'ifFlag', flag: 'ch1.d3.origin_told', eq: 'yes', then: [eldest('sad', 'epi.eldest.origin')] },
    eldest('neutral', 'epi.eldest.3'),
    // 老大知道了父亲的死因（鸭子说了，或者收了钱照样说了），跟老三睡一间屋。
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'tell', then: [eldest('suspicious', 'epi.eldest.death')] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'sold', then: [eldest('suspicious', 'epi.eldest.death')] },
    // 老二疑心茶壶里的体己是他拿的。
    { k: 'ifFlag', flag: 'ch1.loot.teapot', eq: 'taken', then: [eldest('angry', 'epi.eldest.teapot')] },
    // 兔妈妈把那只耳坠转手卖给了他。
    { k: 'ifFlag', flag: 'ch1.earring', eq: 'sold', then: [eldest('sad', 'epi.eldest.earring'), duck('thinking', 'epi.eldest.earring.2')] },
    duck('smug', 'epi.eldest.4'),
    eldest('angry', 'epi.eldest.5'),
  ],
  epi_second: [
    second('nervous', 'epi.second.1'),
    second('sly', 'epi.second.2'),
    // 顺手牵羊的后果：老二对账翻出老爷子的字条，茶壶是空的，他疑心老大老三。
    {
      k: 'ifFlag',
      flag: 'ch1.loot.teapot',
      eq: 'taken',
      then: [second('shocked', 'epi.second.teapot.1'), second('suspicious', 'epi.second.teapot.2'), duck('smug', 'epi.second.teapot.3')],
    },
    second('nervous', 'epi.second.3'),
    duck('smug', 'epi.second.4'),
    { k: 'ifFlag', flag: 'ch1.d3.second_bribe', eq: 'kept', then: [second('sly', 'epi.second.bribe.kept')] },
    { k: 'ifFlag', flag: 'ch1.d3.second_bribe', eq: 'sold', then: [second('nervous', 'epi.second.bribe.sold.1'), second('sly', 'epi.second.bribe.sold.2')] },
    { k: 'ifFlag', flag: 'ch1.d3.second_bribe', eq: 'refused', then: [second('nervous', 'epi.second.bribe.refused')] },
  ],
  epi_third: [
    third('neutral', 'epi.third.1'),
    third('shocked', 'epi.third.2'),
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'tell', then: [third('panicked', 'epi.third.tell')] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'cover', then: [third('neutral', 'epi.third.cover')] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'hush', then: [third('neutral', 'epi.third.hush')] },
    // 收了封口费照样出卖（作者 2026-12-03）：老三客客气气，汤还是那碗汤。
    {
      k: 'ifFlag',
      flag: 'ch1.d3.death',
      eq: 'sold',
      then: [third('panicked', 'epi.third.tell'), third('neutral', 'epi.third.sold.1'), third('smug', 'epi.third.sold.2')],
    },
    { k: 'ifFlag', flag: 'ch1.loot.purse', eq: 'taken', then: [third('neutral', 'epi.third.purse'), duck('thinking', 'epi.third.purse.2')] },
    third('neutral', 'epi.third.3'),
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'sold', then: [third('neutral', 'epi.third.sold.3'), duck('worried', 'epi.third.sold.4')] },
  ],
  epi_wolf: [wolf('gleeful', 'epi.wolf.1'), wolf('menacing', 'epi.wolf.2'), duck('thinking', 'epi.wolf.3'), ...WOLF_CARROT],
  epi_rabbit: [
    mom('surprised', 'epi.rabbit.1'),
    { k: 'ifFlag', flag: 'ch1.earring', eq: 'sold', then: [mom('smug', 'epi.rabbit.earring.1'), mom('sinister', 'epi.rabbit.earring.2')] },
    { k: 'ifFlag', flag: 'job.goods_01.skim', eq: 'yes', then: [mom('sinister', 'epi.rabbit.skim')] },
    { k: 'ifFlag', flag: 'job.goods_01.skim', eq: 'sold', then: [mom('sinister', 'epi.rabbit.skim')] },
    mom('smug', 'epi.rabbit.2'),
  ],
  epi_mouse_f: [
    mouseF('surprised', 'epi.mouse_f'),
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'told', then: [mouseF('laughing', 'epi.mouse_f.told')] },
  ],
  epi_mouse_m: [
    mouseM('suspicious', 'epi.mouse_m'),
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'kept', then: [mouseM('happy', 'epi.mouse_m.kept')] },
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'told', then: [mouseM('nervous', 'epi.mouse_m.told')] },
  ],
  epi_boar: [boar('laughing', 'epi.boar')],
  epi_pigeon: [{ k: 'say', who: 'pigeon', expr: 'laughing', text: 'epi.pigeon' }],
  epi_roommate: [mate('happy', 'epi.roommate.1'), duck('annoyed', 'epi.roommate.2')],
  epi_bed: [duck('thinking', 'epi.bed'), { k: 'end' }],
  d3_roommate: [mate('confused', 'd3.roommate.1'), duck('neutral', 'd3.roommate.2'), mate('happy', 'd3.roommate.3'), duck('neutral', 'd3.roommate.4')],
  d3_lady_wait: [woman('d3.lady.wait')],
  d3_olddoor_gone: [duck('thinking', 'd3.olddoor.gone')],
  // 交首饰：猫小姐说出老二、老三各一个秘密，然后离开（作者 2026-12-02）。
  d3_lady_give: [
    // 私扣一只耳坠（作者 2026-12-03）。
    duck('thinking', 'earring.ask'),
    {
      k: 'choice',
      options: [
        { text: 'earring.give', then: [] },
        { text: 'earring.keep', then: [nar('earring.took'), { k: 'give', item: 'earring' }, { k: 'set', flag: 'ch1.earring', value: 'kept' }] },
      ],
    },
    woman('d3.lady.1'),
    nar('d3.lady.2'),
    { k: 'take', item: 'jewelry' },
    // 拿到首饰，她终于开门露面：从这里起对话显示她的头像（作者 2026-12-02）。
    nar('d3.lady.reveal'),
    cat('wary', 'd3.lady.reveal2'),
    // 露面之后先自我介绍，把她和老三、北街小楼的关系交代清楚（作者 2026-12-02）。
    duck('suspicious', 'd3.lady.who'),
    cat('neutral', 'd3.lady.intro.1'),
    cat('neutral', 'd3.lady.intro.2'),
    cat('wary', 'd3.lady.intro.3'),
    duck('thinking', 'd3.lady.intro.4'),
    cat('smug', 'd3.lady.intro.5'),
    cat('cold', 'd3.lady.intro.6'),
    // 按始末讲（作者 2026-12-02）：怎么认识的、老爷子怎么被迷住，最后才是送首饰盒那一夜。
    duck('neutral', 'd3.lady.story.0'),
    cat('neutral', 'd3.lady.story.1'),
    cat('smug', 'd3.lady.story.2'),
    cat('neutral', 'd3.lady.story.3'),
    cat('wary', 'd3.lady.story.4'),
    cat('sad', 'd3.lady.story.5'),
    // 交首饰时她才回忆老爷子送首饰盒的那一夜（作者 2026-12-02：回忆图放在这里，不放第 2 天夜里）。
    { k: 'cg', asset: 'ch1.flashback_jewelry' },
    cat('sad', 'd2.night.win.16b'),
    cat('sad', 'd2.night.win.16c'),
    { k: 'cg', asset: null },
    // 伏笔：老爷子其实欠了一屁股债（章末借条揭晓，作者 2026-12-02）。
    cat('cold', 'd3.lady.broke'),
    cat('neutral', 'd3.lady.3'),
    cat('smug', 'd3.lady.4'),
    cat('smug', 'd3.lady.5'),
    // 老二爱勒索（作者 2026-12-02）：先拿「告诉爸爸」要挟换木头屋，老爷子走后又拿「告诉大哥」接着要。
    cat('cold', 'd3.lady.5x'),
    cat('smug', 'd3.lady.5y'),
    cat('cold', 'd3.lady.5z'),
    // 夜里翻过老二的账本，这个秘密鸭子已经知道了。
    { k: 'ifFlag', flag: 'ch1.clue.blackmail', eq: 'yes', then: [duck('smug', 'd3.lady.5b'), cat('wary', 'd3.lady.5c')] },
    duck('surprised', 'd3.lady.6'),
    { k: 'set', flag: 'ch1.clue.brothers_deal', value: 'yes' },
    cat('smug', 'd3.lady.7'),
    duck('suspicious', 'd3.lady.8'),
    cat('cold', 'd3.lady.9'),
    // 作者 2026-12-03：猫小姐隐晦地说说老家伙的「雄风」。
    cat('smug', 'd3.lady.9b'),
    duck('annoyed', 'd3.lady.9c'),
    cat('cold', 'd3.lady.10'),
    duck('suspicious', 'd3.lady.10b'),
    cat('smug', 'd3.lady.10c'),
    // 她早数过了。
    {
      k: 'ifFlag',
      flag: 'ch1.earring',
      eq: 'kept',
      then: [cat('cold', 'earring.lady.1'), duck('neutral', 'earring.lady.2'), cat('smug', 'earring.lady.3'), cat('cold', 'earring.lady.4')],
    },
    nar('d3.lady.11'),
    cat('smug', 'd3.lady.12'),
    { k: 'set', flag: 'ch1.d3.lady_gone', value: 'yes' },
    { k: 'toast', text: 'd3.lady.toast' },
    duck('thinking', 'd3.lady.13'),
  ],
  // 买首饰：老二先开 100，鸭子说要告诉老大，他降到 15。吓唬只能压价，钱还得付（作者 2026-12-02）。
  d3_second_buy: [
    second('sly', 'd3.buy.1'),
    duck('neutral', 'd3.buy.2'),
    second('nervous', 'd3.buy.3'),
    second('sly', 'd3.buy.4'),
    duck('annoyed', 'd3.buy.5'),
    second('shocked', 'd3.buy.6'),
    second('nervous', 'd3.buy.7'),
    second('sly', 'd3.buy.7b'),
    { k: 'set', flag: 'ch1.d3.price', value: String(JEWELRY_PRICE) },
    ...JEWELRY_PAY,
  ],
  d3_second_pay: [second('sly', 'd3.buy.again'), ...JEWELRY_PAY],
  d3_second_stolen: [second('suspicious', 'd3.second.stolen')],
  // 老二的「咨询费」（作者 2026-12-03）：猫小姐一走，他就猜到鸭子知道了木头屋那笔。
  d3_second_bribe: [
    second('sly', 'bribe2.1'),
    duck('neutral', 'bribe2.2'),
    second('nervous', 'bribe2.3'),
    second('sly', 'bribe2.4'),
    {
      k: 'choice',
      options: [
        {
          text: 'bribe2.take',
          then: [
            { k: 'acorns', delta: SECOND_BRIBE },
            { k: 'set', flag: 'ch1.d3.second_bribe', value: 'taken' },
            second('sly', 'bribe2.take.1'),
            { k: 'toast', text: 'bribe2.toast' },
          ],
        },
        {
          text: 'bribe2.refuse',
          then: [duck('annoyed', 'bribe2.refuse.1'), second('nervous', 'bribe2.refuse.2'), { k: 'set', flag: 'ch1.d3.second_bribe', value: 'refused' }],
        },
      ],
    },
  ],
  d3_second_after: [second('nervous', 'd3.second.after')],
  d3_third: [
    third('neutral', 'd3.third'),
    // 书柜后头那袋橡果没了（顺手牵羊，作者 2026-12-03）：老三疑心到二哥头上。
    {
      k: 'ifFlag',
      flag: 'ch1.loot.purse',
      eq: 'taken',
      then: [third('panicked', 'd3.third.purse.1'), third('panicked', 'd3.third.purse.2'), duck('thinking', 'd3.third.purse.3')],
    },
    third('neutral', 'd3.third.2'),
  ],
  // 隐藏分支：四条线索齐了，单独找老三（作者 2026-12-02）。
  d3_third_confront: [
    duck('suspicious', 'conf.1'),
    third('neutral', 'conf.2'),
    duck('suspicious', 'conf.3'),
    duck('suspicious', 'conf.4'),
    third('panicked', 'conf.5'),
    duck('neutral', 'conf.6'),
    third('shocked', 'conf.7'),
    // 来龙去脉（作者 2026-12-02）：先由老三讲清楚为什么、怎么请来猫小姐、怎么拿货逼遗嘱，
    // 再放回忆插画，插画里是那晚老三和老爷子的对话；老三也是那一刻才知道大哥不是亲生的。
    third('neutral', 'conf.7a'),
    third('neutral', 'conf.7b'),
    third('angry', 'conf.7c'),
    third('angry', 'conf.7d'),
    duck('suspicious', 'conf.7e'),
    third('neutral', 'conf.7f'),
    third('neutral', 'conf.7g'),
    third('smug', 'conf.7h'),
    duck('thinking', 'conf.7i'),
    third('neutral', 'conf.7j'),
    { k: 'cg', asset: 'ch1.flashback_will' },
    nar('conf.fb.0'),
    third('smug', 'conf.fb.1'),
    father('uneasy', 'conf.fb.2'),
    third('neutral', 'conf.fb.3'),
    father('neutral', 'conf.fb.4'),
    father('uneasy', 'conf.fb.5'),
    third('shocked', 'conf.fb.6'),
    nar('conf.fb.7'),
    { k: 'cg', asset: null },
    third('panicked', 'conf.8'),
    third('panicked', 'conf.9'),
    third('panicked', 'conf.10'),
    duck('suspicious', 'conf.10b'),
    third('panicked', 'conf.10c'),
    // 老二账本上的那笔：老三自己交代被二哥拿住的经过。
    {
      k: 'ifFlag',
      flag: 'ch1.clue.blackmail',
      eq: 'yes',
      then: [duck('neutral', 'conf.bm.1'), third('shocked', 'conf.bm.2'), third('panicked', 'conf.bm.3'), third('panicked', 'conf.bm.4'), duck('neutral', 'conf.bm.5')],
    },
    { k: 'set', flag: 'ch1.d3.confronted', value: 'yes' },
    third('panicked', 'conf.11'),
    {
      k: 'choice',
      options: [
        { text: 'conf.choice.tell', then: [duck('neutral', 'conf.tell.1'), third('angry', 'conf.tell.2'), { k: 'set', flag: 'ch1.d3.death', value: 'tell' }] },
        { text: 'conf.choice.cover', then: [duck('thinking', 'conf.cover.1'), third('shocked', 'conf.cover.2'), { k: 'set', flag: 'ch1.d3.death', value: 'cover' }] },
        {
          text: 'conf.choice.hush',
          then: [
            third('panicked', 'conf.hush.1'),
            duck('smug', 'conf.hush.2'),
            { k: 'acorns', delta: HUSH_MONEY },
            { k: 'set', flag: 'ch1.d3.death', value: 'hush' },
            { k: 'toast', text: 'conf.hush.toast' },
          ],
        },
      ],
    },
    { k: 'toast', text: 'conf.toast' },
  ],
  d3_eldest_wait: [eldest('suspicious', 'd3.eldest.wait'), eldest('angry', 'd3.eldest.wait.2')],
  // 汇报（作者 2026-12-02 改定）→ 章末（狼、借条、旁白揭晓）。
  d3_report: [
    eldest('angry', 'rep.1'),
    duck('neutral', 'rep.2'),
    duck('neutral', 'rep.2b'),
    eldest('shocked', 'rep.3'),
    duck('neutral', 'rep.4'),
    duck('neutral', 'rep.4b'),
    eldest('suspicious', 'rep.4c'),
    {
      k: 'ifFlag',
      flag: 'ch1.d3.second_bribe',
      eq: 'taken',
      // 收了老二的钱：木头屋那笔，提还是不提（作者 2026-12-03）。
      then: [
        duck('thinking', 'rep.bribe.ask'),
        {
          k: 'choice',
          options: [
            { text: 'rep.bribe.keep', then: [duck('thinking', 'rep.bribe.kept'), { k: 'set', flag: 'ch1.d3.second_bribe', value: 'kept' }] },
            {
              text: 'rep.bribe.sell',
              then: [
                ...REPORT_SECOND,
                duck('smug', 'rep.bribe.sold.1'),
                eldest('angry', 'rep.bribe.sold.2'),
                { k: 'set', flag: 'ch1.d3.second_bribe', value: 'sold' },
              ],
            },
          ],
        },
      ],
      else: REPORT_SECOND,
    },
    eldest('angry', 'rep.6'),
    {
      k: 'ifFlag',
      flag: 'ch1.clue.eldest_origin',
      eq: 'yes',
      then: [
        duck('thinking', 'rep.origin.ask'),
        {
          k: 'choice',
          options: [
            {
              text: 'rep.origin.tell',
              then: [
                duck('neutral', 'rep.origin.1'),
                eldest('angry', 'rep.origin.2'),
                nar('rep.origin.3'),
                eldest('sad', 'rep.origin.4'),
                eldest('sad', 'rep.origin.5'),
                eldest('shocked', 'rep.origin.6'),
                { k: 'set', flag: 'ch1.d3.origin_told', value: 'yes' },
              ],
            },
            { text: 'rep.origin.keep', then: [{ k: 'set', flag: 'ch1.d3.origin_told', value: 'no' }] },
          ],
        },
      ],
    },
    {
      k: 'ifFlag',
      flag: 'ch1.d3.death',
      eq: 'tell',
      then: [duck('neutral', 'rep.death.1'), eldest('shocked', 'rep.death.2'), eldest('sad', 'rep.death.3')],
      else: [
        { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'cover', then: [duck('thinking', 'rep.cover')] },
        // 收了封口费，汇报时还能反悔：钱照收，话照说（作者 2026-12-03）。
        {
          k: 'ifFlag',
          flag: 'ch1.d3.death',
          eq: 'hush',
          then: [
            duck('thinking', 'rep.hush.ask'),
            {
              k: 'choice',
              options: [
                { text: 'rep.hush.keep', then: [duck('thinking', 'rep.hush')] },
                {
                  text: 'rep.hush.sell',
                  then: [
                    duck('smug', 'rep.sold.1'),
                    duck('neutral', 'rep.death.1'),
                    eldest('shocked', 'rep.death.2'),
                    eldest('sad', 'rep.death.3'),
                    duck('neutral', 'rep.sold.2'),
                    eldest('angry', 'rep.sold.3'),
                    duck('smug', 'rep.sold.4'),
                    eldest('angry', 'rep.sold.5'),
                    duck('annoyed', 'rep.sold.6'),
                    { k: 'set', flag: 'ch1.d3.death', value: 'sold' },
                    { k: 'toast', text: 'rep.sold.toast' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    { k: 'ifFlag', flag: 'ch1.d3.origin_told', eq: 'yes', else: [eldest('angry', 'rep.grumble')], then: [] },
    // 报酬：基础 10，老二要挟这条秘密 +5，身世、死因各 +5，最多 25（CH1_FLOW §7A）。
    eldest('neutral', 'rep.pay.1'),
    { k: 'acorns', delta: 10 },
    // 老二要挟老三这条 +5；收了老二的钱没提，就没有这 5 个。
    { k: 'ifFlag', flag: 'ch1.d3.second_bribe', eq: 'kept', else: [{ k: 'acorns', delta: 5 }], then: [] },
    { k: 'ifFlag', flag: 'ch1.d3.origin_told', eq: 'yes', then: [{ k: 'acorns', delta: 5 }] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'tell', then: [{ k: 'acorns', delta: 5 }] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'sold', then: [{ k: 'acorns', delta: 5 }] },
    { k: 'toast', text: 'rep.pay.toast' },
    eldest('neutral', 'rep.pay.2'),
    duck('annoyed', 'rep.pay.3'),
    ...CHAPTER_END,
  ],
};

export { DAY3_MORNING };
