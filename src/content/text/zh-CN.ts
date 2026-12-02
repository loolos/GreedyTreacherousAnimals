/**
 * 简体中文文本表。所有显示文本都在这里，以稳定 ID 引用，便于以后增加其他语言。
 * 注意：游戏文本中不得出现「毒品」一词（见 docs/PROLOGUE_SCRIPT.md），tests/unit/content.test.ts 会检查。
 */
export const zhCN = {
  // —— 开始画面 / 菜单 / 通用 ——
  'ui.start.title': '小兔子乖乖',
  'ui.start.new': '开始',
  'ui.start.continue': '继续',
  'ui.start.chapter1': '第一章',
  'ui.start.corrupt': '存档已损坏，无法继续。请点「开始」重新开始。',
  'ui.menu.open': '菜单',
  'ui.menu.title': '菜单',
  'ui.menu.resume': '继续游戏',
  'ui.menu.restart': '重新开始',
  'ui.menu.restart_confirm': '进度会被清除，确定重新开始吗？',
  'ui.menu.restart_yes': '确定重新开始',
  'ui.menu.cancel': '取消',
  'ui.basket.label': '篮子',
  'ui.basket.empty': '篮子还是空的。',
  'ui.basket.close': '收起',
  'ui.dialogue.advance': '点击继续',
  'ui.toast.renamed': '胡萝卜 已更名为 致幻胡萝卜',
  'ui.scene.field': '田地 · 傍晚',
  'ui.scene.home': '兔子家门前 · 夜',
  'ui.exit_marker': '回家',
  'ui.sound_from_inside': '屋里传来声音',

  // —— 结尾 ——
  'ui.ending.title': 'Greedy Treacherous Animals',
  'ui.ending.title_zh': '贪婪而狡诈的动物',
  'ui.ending.subtitle': 'Small animals. Big crimes.',
  'ui.ending.tbc': '未完待续',
  'ui.ending.restart': '重新开始',
  'ui.ending.chapter1': '进入第一章',

  // —— 提示条 ——
  'hint.move': '用 WASD / 方向键移动，或点击地面。',
  'hint.harvest': '按 E / 空格，或点击胡萝卜收获。',
  'hint.go_home': '沿着小路回家。',
  'hint.go_door': '走到家门口。',

  // —— 说话人 ——
  'speaker.narration': '旁白',
  'speaker.rabbit_mother': '兔妈妈',
  'speaker.wolf': '狼',
  'speaker.maomao': '（屋内）毛毛',
  'speaker.tuantuan': '（屋内）团团',
  'speaker.doudou': '（屋内）豆豆',
  'speaker.kids': '（屋内）毛毛、团团、豆豆',

  // —— 物品 ——
  'item.carrot.name': '胡萝卜',
  'item.carrot.desc': '新鲜的胡萝卜，个头饱满，今年长得格外好。',
  'item.hallucinogenic_carrot.name': '致幻胡萝卜',
  'item.hallucinogenic_carrot.desc':
    '看起来和普通胡萝卜没什么两样。经过加工，是森林里一种致幻剂的原料。兔妈妈从不让孩子们碰它。',

  // —— 第一幕 ——
  'act1.intro.1': '森林边上，太阳快落山了。',
  'act1.intro.2': '天快黑了。收完这三垄，就回家给孩子们做饭。',
  'act1.harvest.1': '长得真好。',
  'act1.harvest.2': '这个头也不小。',
  'act1.harvest.3': '嗯……今年这批，成色真不错。',
  'act1.crop': '这几垄还得再等等。',
  'act1.scarecrow': '一个稻草人。它在这儿站了很多年，从来不问多余的问题。',
  'act1.exit_blocked': '还没收完呢，空着手回去像什么话。',

  // —— 第二幕 ——
  'act2.1': '与此同时，兔子家门口。',
  'act2.2': '咚、咚、咚。',
  'act2.3': '小兔儿乖乖，把门开开。',
  'act2.4': '是妈妈吗？我去开——',
  'act2.5': '别动！妈妈说过，先听声音。',
  'act2.6': '咳……我是来找你们妈妈的，有急事。',
  'act2.7': '不开不开，我不开，妈妈没回来！',
  'act2.8': '妈妈说了，门外的狼都是坏人！',
  'act2.9': '我不是坏人。我是……老主顾。',
  'act2.10': '什么是老主顾？',
  'act2.11': '……就是常来的。',
  'act2.12': '那你来干什么？',
  'act2.13': '拿点货。',
  'act2.14': '什么货？',
  'act2.15': '大人的事，小孩别问。',
  'act2.16': '……谁在我家门口？',
  'act2.entrance_blocked': '孩子们还在家。',

  // —— 第三幕 ——
  'act3.1': '哟，大姐，您可算回来了。',
  'act3.2': '我说过多少次，不许到这儿来。',
  'act3.3': '少来这套。上回的货早没了，我这两天手抖得厉害，晚上也睡不着。今天说什么也得拿到。',
  'act3.4': '所以你就跑到我家门口，对着我的孩子唱儿歌？',
  'act3.5': '唱儿歌怎么了？您要是早点把货给我，我用得着跑这一趟？',
  'act3.carrot': '兔妈妈从篮子里抽出一根胡萝卜，抵住了狼。',
  'act3.cg.knife.1': '大、大姐……您顶着我的这根胡萝卜……里头该、该不会藏着刀吧？',
  'act3.cg.knife.2': '你可以猜猜看。',
  'act3.cg.1': '听好了。这批胡萝卜我还要加工很久，才能给你们这些垃圾用上。',
  'act3.cg.2': '到了时候，老地方，自然有人去找你。',
  'act3.cg.3': '是、是……',
  'act3.6': '还有。你哥哥的事，你还记得吧？',
  'act3.7': '……',
  'act3.8': '那年冬天，下大雪。他也是饿得受不了，出门找吃的。后来——再也没回来。',
  'act3.9': '你要是再敢靠近我家一步，就跟他一样。',
  'act3.10': '我这就走！再也不来了！',
  'act3.11': '（清了清嗓子）',
  'act3.12': '宝贝们，妈妈回来啦。开门吧。',
  'act3.13': '妈妈！',
  'act3.14': '妈妈，刚才门外有只狼！他说他是老主顾！',
  'act3.15': '是吗？妈妈不认识他。快进屋，今天的胡萝卜长得可好了。',
  'act3.16': '我能吃一根吗？',
  'act3.17': '这批不行。',
  'act3.18': '这批……是给客人的。',
} as const;

export type TextId = keyof typeof zhCN;
