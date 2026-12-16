/** 第 2 天白天：狼闹事、打听猫小姐、叫老头子回家吃饭。 */
import type { Ch1EventId, Sequence } from './types';
import { duck, eldest, mate, mouseF, mouseM, nar, second, third, wolf, woman } from './speakers';
import { CARROT_WOLF, MOUSE_TIP } from './balance';

/**
 * 兜里那根货卖给狼（第 2 天镇上、尾声）。狼不知道这根是从他那包里抽出来的，
 * 嫌贵犹豫了一下还是要了（作者 2026-12-03）；尾声里他拿着借据正高兴，当场就来一根。
 */
export const wolfCarrot = (after: Sequence = []): Sequence => [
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
              wolf('wary', 'wolf.carrot.2'),
              duck('smug', 'wolf.carrot.3'),
              wolf('nervous', 'wolf.carrot.4'),
              { k: 'take', item: 'carrot' },
              { k: 'acorns', delta: CARROT_WOLF },
              { k: 'set', flag: 'job.goods_01.skim', value: 'sold' },
              { k: 'toast', text: 'wolf.carrot.toast' },
              ...after,
            ],
          },
          { text: 'wolf.carrot.keep', then: [] },
        ],
      },
    ],
  },
];

export const WOLF_CARROT: Sequence = wolfCarrot();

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

const RUMOR: Sequence = [{ k: 'set', flag: 'ch1.d2.rumor', value: 'yes' }, { k: 'toast', text: 'd2.rumor.toast' }];


/** 第 2 天的剧情（第 6 节）。 */
export const DAY2_SEQUENCES = {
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
    // 她知道老二正在搬遗物、对老爷子的旧账（呼应尾声老二对完账才知道老爷子欠了一屁股债，作者 2026-12-03）。
    woman('d2.night.win.16d'),
    woman('d2.night.win.16e'),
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
    // 那一大把押的是猪家保住房子（作者 2026-12-16），尾声见分晓。
    mouseM('nervous', 'mouse.secret.3b'),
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
    // 动物农场彩蛋（作者 2026-12-04）：老爷子当年是被狗撵出农场的。
    mouseF('neutral', 'side.dinner.done.3b'),
    mouseF('neutral', 'side.dinner.done.4'),
    { k: 'set', flag: 'side.dinner', value: 'done' },
    { k: 'set', flag: 'ch1.clue.lady_detail', value: 'yes' },
    { k: 'toast', text: 'side.dinner.toast' },
    // 田鼠大婶只说北街小楼是老爷子租的、他有时晚上过去；看见小姐出入的是野猪（作者 2026-12-02）。
    { k: 'toast', text: 'side.dinner.house.toast' },
  ],
  side_dinner_again: [mouseF('nervous', 'side.dinner.again')],
} satisfies Partial<Record<Ch1EventId, Sequence>>;
