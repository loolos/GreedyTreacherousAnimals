/** 第 1 天：鸭子家、小街、猪家宅地、东边路、小巷、桥。 */
import type { Ch1TextId } from '../text';
import type { Ch1EventId, Sequence, Step } from './types';
import { cop, duck, mate, mom, nar, pig, second, third, weasel, wolf } from './speakers';
import { CARROT_WEASEL, DEBT, DODGE_CHANCE, WEASEL_DELAY, WEASEL_FIGHT_ALLOWANCE } from './balance';

const TALKED: Step = { k: 'set', flag: 'ch1.police_talked', value: 'yes' };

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
    { k: 'set', flag: 'ch1.weasel_carrot', value: 'yes' },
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
          { k: 'set', flag: 'ch1.weasel_grudge', value: 'yes' },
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


/** 第 1 天的剧情（第 1 至 4 节）。 */
export const DAY1_SEQUENCES = {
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
    { k: 'set', flag: 'ch1.weasel_grudge', value: 'yes' },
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
} satisfies Partial<Record<Ch1EventId, Sequence>>;
