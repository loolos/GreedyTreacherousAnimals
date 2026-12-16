/** 第 3 天：交首饰、对质老三、汇报、章末。 */
import type { Ch1EventId, Sequence } from './types';
import { cat, duck, eldest, father, mate, nar, second, third, weasel, wolf, woman } from './speakers';
import { HUSH_MONEY, JEWELRY_PRICE, SECOND_BRIBE } from './balance';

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
  // 狼记不记得鸭子（作者 2026-12-16）：被揍过的自己让开，被吓唬过的故意撞他一下。
  {
    k: 'ifFlag',
    flag: 'job.goods_01.collect',
    eq: 'beat',
    then: [
      nar('end3.0b.beat'),
      { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 8 }, { x: 9, y: 7 }], facing: 'left' },
      wolf('nervous', 'end3.0c.beat'),
    ],
    else: [
      {
        k: 'ifFlag',
        flag: 'job.goods_01.collect',
        eq: 'threat',
        then: [
          nar('end3.0b.threat'),
          { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 8 }, { x: 9, y: 7 }], facing: 'left' },
          wolf('menacing', 'end3.0c.threat'),
        ],
        else: [
          nar('end3.0b'),
          { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 8 }, { x: 9, y: 7 }], facing: 'left' },
          wolf('menacing', 'end3.0c'),
        ],
      },
    ],
  },
  { k: 'actor', id: 'wolf', character: 'wolf', path: [{ x: 9, y: 7 }, { x: 9, y: 6 }, { x: 9, y: 5 }, { x: 9, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }], facing: 'down' },
  nar('end3.1'),
  // 揍过黄鼠狼的话，是他跑去叫的狼（作者 2026-12-16）。
  { k: 'ifFlag', flag: 'ch1.weasel_grudge', eq: 'yes', then: [nar('end3.weasel')] },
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
  // 主线到此结束，但鸭子还能四处走走，看看各家后来怎么样（作者 2026-12-03）。回家上床才是「第一章完」。
  { k: 'set', flag: 'ch1.epilogue', value: 'yes' },
  { k: 'warp', scene: 'thatched', pos: { x: 9, y: 7 }, facing: 'up' },
  { k: 'fade', on: false },
  duck('thinking', 'epi.start'),
];


/** 第 3 天的剧情（第 9 节）。 */
export const DAY3_SEQUENCES = {
  // —— 9. 第 3 天 ——
  d3_bed: [duck('annoyed', 'd3.bed')],
  // 吃过那根货的黄鼠狼上了瘾，蹲在兔妈妈店门口（作者 2026-12-16）。
  d3_weasel_hooked: [weasel('neutral', 'd3.weasel.hooked.1'), duck('neutral', 'd3.weasel.hooked.2'), weasel('angry', 'd3.weasel.hooked.3'), duck('thinking', 'd3.weasel.hooked.4')],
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
    third('panicked', 'conf.2'),
    duck('suspicious', 'conf.3'),
    duck('suspicious', 'conf.4'),
    third('panicked', 'conf.5'),
    duck('neutral', 'conf.6'),
    third('shocked', 'conf.7'),
    // 来龙去脉（作者 2026-12-02）：先由老三讲清楚为什么、怎么请来猫小姐、怎么拿货逼遗嘱，
    // 再放回忆插画，插画里是那晚老三和老爷子的对话；老三也是那一刻才知道大哥不是亲生的。
    third('smug', 'conf.7a'),
    third('smug', 'conf.7b'),
    third('angry', 'conf.7c'),
    third('angry', 'conf.7d'),
    duck('suspicious', 'conf.7e'),
    third('smug', 'conf.7f'),
    third('smug', 'conf.7g'),
    third('smug', 'conf.7h'),
    duck('thinking', 'conf.7i'),
    third('smug', 'conf.7j'),
    { k: 'cg', asset: 'ch1.flashback_will' },
    nar('conf.fb.0'),
    third('smug', 'conf.fb.1'),
    father('uneasy', 'conf.fb.2'),
    third('neutral', 'conf.fb.3'),
    father('neutral', 'conf.fb.4'),
    // 动物农场彩蛋（作者 2026-12-04）：老爷子当年是被赶出动物农场的管事猪。
    father('neutral', 'conf.fb.4b'),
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
} satisfies Partial<Record<Ch1EventId, Sequence>>;
