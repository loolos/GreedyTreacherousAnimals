/** JOB_KITE_01「风筝挂树上了」与兔妈妈那边的线索、耳坠。 */
import type { Ch1EventId, Sequence } from './types';
import { boar, duck, mom, nar } from './speakers';
import { EARRING_PRICE, KITE_REWARD } from './balance';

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


/** 风筝与兔妈妈（第 8 节）。 */
export const KITE_SEQUENCES = {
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
} satisfies Partial<Record<Ch1EventId, Sequence>>;
