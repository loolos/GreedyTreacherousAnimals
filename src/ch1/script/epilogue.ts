/** 尾声：主线结束后的自由活动。 */
import type { Ch1EventId, Sequence } from './types';
import { boar, duck, eldest, mate, mom, mouseF, mouseM, second, third, wolf } from './speakers';
import { wolfCarrot } from './day2';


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
  epi_wolf: [wolf('gleeful', 'epi.wolf.1'), wolf('menacing', 'epi.wolf.2'), duck('thinking', 'epi.wolf.3'), ...wolfCarrot([wolf('gleeful', 'wolf.carrot.epi')])],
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
} satisfies Partial<Record<Ch1EventId, Sequence>>;
