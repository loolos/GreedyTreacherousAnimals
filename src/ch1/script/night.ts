/** 第 2 天夜里（可选）：老二的木头屋、老三的书房。 */
import type { Ch1EventId, Sequence, Step } from './types';
import { duck, nar, third } from './speakers';
import { PURSE_LOOT, TEAPOT_LOOT } from './balance';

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


/** 第 2 天夜里的剧情（第 7 节）。 */
export const NIGHT_SEQUENCES = {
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
  // 顺手牵羊（作者 2026-12-03）：缺口茶壶里藏着老爷子给自己攒的跑路钱，老二自己都不知道，标价一个橡果。
  wood_relics: [
    nar('wood.relics.1'),
    duck('neutral', 'wood.relics.2'),
    // 老二还没对完的旧账：满页「押」字，给尾声老二对完账埋伏笔（作者 2026-12-03）。
    nar('wood.relics.3'),
    nar('wood.relics.4'),
    duck('thinking', 'wood.relics.5'),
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
    // 动物农场彩蛋（作者 2026-12-04）：风车图纸。
    nar('study.shelf.mill'),
    duck('thinking', 'study.shelf.mill.2'),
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
} satisfies Partial<Record<Ch1EventId, Sequence>>;
