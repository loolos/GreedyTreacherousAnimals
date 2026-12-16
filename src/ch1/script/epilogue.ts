/** 尾声：主线结束后的自由活动。 */
import type { Ch1EventId, Sequence } from './types';
import { boar, duck, eldest, mate, mom, mouseF, mouseM, second, third, weasel, wolf } from './speakers';
import { MOUSE_LOAN } from './balance';
import { wolfCarrot } from './day2';


/** 田鼠大叔押猪家保住房子赔光了，找替他瞒着的鸭子借钱；借过或没借，再找他就只说一句。 */
const MOUSE_LOST: Sequence = [
  {
    k: 'ifFlag',
    flag: 'side.dinner.loan',
    eq: 'lent',
    then: [mouseM('nervous', 'epi.mouse_m.lent')],
    else: [
      {
        k: 'ifFlag',
        flag: 'side.dinner.loan',
        eq: 'refused',
        then: [mouseM('happy', 'epi.mouse_m.refused'), duck('worried', 'epi.mouse_m.refuse.3')],
        else: [
          mouseM('scared', 'epi.mouse_m.lost.1'),
          mouseM('nervous', 'epi.mouse_m.lost.2'),
          {
            k: 'choice',
            options: [
              {
                text: 'epi.mouse_m.lend',
                then: [
                  {
                    k: 'ifAcorns',
                    min: MOUSE_LOAN,
                    then: [
                      { k: 'acorns', delta: -MOUSE_LOAN },
                      { k: 'set', flag: 'side.dinner.loan', value: 'lent' },
                      mouseM('happy', 'epi.mouse_m.lend.1'),
                      duck('thinking', 'epi.mouse_m.lend.2'),
                      { k: 'toast', text: 'epi.mouse_m.lend.toast' },
                    ],
                    else: [duck('worried', 'epi.mouse_m.broke')],
                  },
                ],
              },
              {
                text: 'epi.mouse_m.refuse',
                then: [
                  duck('neutral', 'epi.mouse_m.refuse.1'),
                  mouseM('nervous', 'epi.mouse_m.refuse.2'),
                  duck('worried', 'epi.mouse_m.refuse.3'),
                  { k: 'set', flag: 'side.dinner.loan', value: 'refused' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** 尾声的剧情。 */
export const EPILOGUE_SEQUENCES = {
  // —— 尾声：后续状况（作者 2026-12-03）。老爷子早把家产败光：猪妈妈的首饰送了人，房子押了不知多少回；狼要去告状。 ——
  epi_eldest: [
    eldest('angry', 'epi.eldest.1'),
    eldest('sad', 'epi.eldest.2'),
    { k: 'ifFlag', flag: 'ch1.d3.origin_told', eq: 'yes', then: [eldest('sad', 'epi.eldest.origin')] },
    eldest('neutral', 'epi.eldest.3'),
    // 老大知道了父亲的死因（鸭子说了，或者收了钱照样说了），跟老三睡一间屋。
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'tell', then: [eldest('suspicious', 'epi.eldest.death')] },
    { k: 'ifFlag', flag: 'ch1.d3.death', eq: 'sold', then: [eldest('suspicious', 'epi.eldest.death')] },
    // 老二疑心茶壶里老爷子的跑路钱是他拿的。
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
  epi_wolf: [
    wolf('gleeful', 'epi.wolf.1'),
    wolf('menacing', 'epi.wolf.2'),
    { k: 'ifFlag', flag: 'ch1.weasel_grudge', eq: 'yes', then: [wolf('gleeful', 'epi.wolf.weasel')] },
    duck('thinking', 'epi.wolf.3'),
    // 狼记不记得鸭子（作者 2026-12-16）：揍过他的，他想雇去收债；吓唬过他的，他要请真律师。
    { k: 'ifFlag', flag: 'job.goods_01.collect', eq: 'beat', then: [wolf('nervous', 'epi.wolf.beat.1'), duck('thinking', 'epi.wolf.beat.2')] },
    { k: 'ifFlag', flag: 'job.goods_01.collect', eq: 'threat', then: [wolf('menacing', 'epi.wolf.threat')] },
    ...wolfCarrot([wolf('gleeful', 'wolf.carrot.epi')]),
  ],
  // 黄鼠狼（作者 2026-12-16）：吃过那根货的上了瘾，替兔妈妈跑腿赊货；挨过揍的记仇，是他叫来的狼。
  epi_weasel_hooked: [
    weasel('neutral', 'epi.weasel.hooked.1'),
    weasel('neutral', 'epi.weasel.hooked.2'),
    { k: 'ifFlag', flag: 'ch1.weasel_grudge', eq: 'yes', then: [weasel('neutral', 'epi.weasel.hooked.grudge')] },
    duck('thinking', 'epi.weasel.hooked.3'),
  ],
  epi_weasel_grudge: [weasel('neutral', 'epi.weasel.grudge.1'), weasel('angry', 'epi.weasel.grudge.2'), duck('annoyed', 'epi.weasel.grudge.3')],
  epi_rabbit: [
    mom('surprised', 'epi.rabbit.1'),
    { k: 'ifFlag', flag: 'ch1.earring', eq: 'sold', then: [mom('smug', 'epi.rabbit.earring.1'), mom('sinister', 'epi.rabbit.earring.2')] },
    { k: 'ifFlag', flag: 'job.goods_01.skim', eq: 'yes', then: [mom('sinister', 'epi.rabbit.skim')] },
    { k: 'ifFlag', flag: 'job.goods_01.skim', eq: 'sold', then: [mom('sinister', 'epi.rabbit.skim')] },
    { k: 'ifFlag', flag: 'ch1.weasel_carrot', eq: 'yes', then: [mom('sinister', 'epi.rabbit.weasel')] },
    mom('smug', 'epi.rabbit.2'),
  ],
  epi_mouse_f: [
    mouseF('surprised', 'epi.mouse_f'),
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'told', then: [mouseF('laughing', 'epi.mouse_f.told')] },
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'kept', then: [mouseF('neutral', 'epi.mouse_f.kept')] },
  ],
  epi_mouse_m: [
    mouseM('suspicious', 'epi.mouse_m'),
    // 押在猪家保住房子的那一大把（作者 2026-12-16）：瞒着的赔光了来借钱；告诉了大婶的，钱早被抢了回来。
    { k: 'ifFlag', flag: 'side.dinner.secret', eq: 'kept', then: MOUSE_LOST },
    {
      k: 'ifFlag',
      flag: 'side.dinner.secret',
      eq: 'told',
      then: [mouseM('nervous', 'epi.mouse_m.told'), mouseM('nervous', 'epi.mouse_m.told.2'), mouseM('suspicious', 'epi.mouse_m.told.3')],
    },
  ],
  epi_boar: [boar('laughing', 'epi.boar')],
  epi_pigeon: [{ k: 'say', who: 'pigeon', expr: 'laughing', text: 'epi.pigeon' }],
  epi_roommate: [mate('happy', 'epi.roommate.1'), duck('annoyed', 'epi.roommate.2')],
  // 室友跟鸭哥学了什么（作者 2026-12-16）：这一章灰事干得多，他揣零钱；一件没干，他想当这样的侦探。
  epi_roommate_grey: [
    mate('happy', 'epi.roommate.1'),
    duck('annoyed', 'epi.roommate.2'),
    mate('happy', 'epi.roommate.grey.1'),
    duck('suspicious', 'epi.roommate.grey.2'),
    mate('laughing', 'epi.roommate.grey.3'),
    duck('annoyed', 'epi.roommate.grey.4'),
    mate('confused', 'epi.roommate.grey.5'),
  ],
  epi_roommate_clean: [
    mate('happy', 'epi.roommate.1'),
    duck('annoyed', 'epi.roommate.2'),
    mate('happy', 'epi.roommate.clean.1'),
    mate('happy', 'epi.roommate.clean.2'),
    duck('thinking', 'epi.roommate.clean.3'),
  ],
  epi_bed: [duck('thinking', 'epi.bed'), { k: 'end' }],
} satisfies Partial<Record<Ch1EventId, Sequence>>;
