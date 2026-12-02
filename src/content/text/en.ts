import type { TextId } from './zh-CN';

/**
 * English text table (the default language). Same ids as zh-CN.ts; TypeScript fails the build
 * if a line is missing here. The game text must never use the word "drugs" (see content.test.ts):
 * dialogue only says "the goods"; only the item description spells out what the carrots are.
 */
export const en: Record<TextId, string> = {
  // —— Start screen / menu / common ——
  'ui.start.title': 'Little Bunnies, Open the Door',
  'ui.start.new': 'Start',
  'ui.start.continue': 'Continue',
  'ui.start.chapter1': 'Chapter 1 · Who’s Afraid of the Big Bad Wolf?',
  'ui.start.chapter1_continue': 'Continue Chapter 1',
  'ui.start.chapter1_new': 'Chapter 1 from the start',
  'ui.start.corrupt': 'Your save is damaged and cannot be continued. Tap “Start” to begin again.',
  'ui.menu.open': 'Menu',
  'ui.menu.title': 'Menu',
  'ui.menu.resume': 'Resume',
  'ui.menu.restart': 'Restart',
  'ui.menu.restart_confirm': 'Your progress will be erased. Restart anyway?',
  'ui.menu.restart_yes': 'Yes, restart',
  'ui.menu.cancel': 'Cancel',
  'ui.basket.label': 'Basket',
  'ui.basket.empty': 'The basket is still empty.',
  'ui.basket.close': 'Close',
  'ui.dialogue.advance': 'Tap to continue',
  'ui.toast.renamed': 'Carrot renamed to Hallucinogenic Carrot',
  'ui.scene.field': 'The Field · Dusk',
  'ui.scene.home': 'The Rabbits’ Front Door · Night',
  'ui.exit_marker': 'Home',
  'ui.sound_from_inside': 'Voices from inside',
  'ui.scarecrow': 'Scarecrow',
  'ui.menu.restart_ch1': 'Restart chapter',
  'ui.menu.restart_ch1_confirm': 'Your progress will be erased. Restart Chapter 1 anyway?',
  'ui.music.on': 'Turn music on',
  'ui.music.off': 'Turn music off',
  'ui.lang.switch': '中文',
  'ui.lang.switch_label': '切换到中文',
  'ui.update.button': 'New version · tap to update',
  'ui.update.label': 'A new version is available. Tap to update',
  'ui.update.updating': 'Updating…',
  'ui.update.later': 'Later',

  // —— Ending ——
  'ui.ending.title': 'Greedy Treacherous Animals',
  'ui.ending.title_zh': '贪婪而狡诈的动物',
  'ui.ending.subtitle': 'Small animals. Big crimes.',
  'ui.ending.restart': 'Play again',
  'ui.ending.chapter1': 'On to Chapter 1',

  // —— Hints ——
  'hint.move': 'Move with WASD / arrow keys, or tap the ground.',
  'hint.harvest': 'Press E / Space, or tap a carrot to harvest it.',
  'hint.go_home': 'Follow the path home.',
  'hint.go_door': 'Walk up to the front door.',

  // —— Speakers ——
  'speaker.narration': 'Narrator',
  'speaker.rabbit_mother': 'Judy',
  'speaker.wolf': 'Lupo',
  'speaker.maomao': '(Inside) Fuzzy',
  'speaker.tuantuan': '(Inside) Dumpling',
  'speaker.doudou': '(Inside) Bean',
  'speaker.kids': '(Inside) Fuzzy, Dumpling & Bean',

  // —— Items ——
  'item.carrot.name': 'Carrot',
  'item.carrot.desc': 'A fresh, plump carrot. This year’s crop came in especially well.',
  'item.hallucinogenic_carrot.name': 'Hallucinogenic Carrot',
  'item.hallucinogenic_carrot.desc':
    'Looks just like any other carrot. Once processed, it is the raw ingredient of a hallucinogen sold in the forest. Judy never lets the children touch it.',

  // —— Act 1 ——
  'act1.intro.1': 'At the edge of the forest, the sun is about to set.',
  'act1.intro.2': 'It’s getting dark. Three more rows, then home to make the children supper.',
  'act1.harvest.1': 'Lovely.',
  'act1.harvest.2': 'This one’s a good size too.',
  'act1.harvest.3': 'Mm… this year’s batch is top quality.',
  'act1.crop': 'These rows need a little longer.',
  'act1.scarecrow': 'A scarecrow. It has stood here for years and never asks unnecessary questions.',
  'act1.exit_blocked': 'Not finished yet. Going home empty-handed? Unthinkable.',

  // —— Act 2 ——
  'act2.1': 'Meanwhile, at the Rabbits’ front door.',
  'act2.2': 'Knock. Knock. Knock.',
  'act2.3': 'Little bunnies, little bunnies, open the door.',
  'act2.4': 'Is that Mama? I’ll get it—',
  'act2.5': 'Don’t move! Mama said, listen to the voice first.',
  'act2.6': 'Ahem… I’m h-here to see your mother. It’s urgent.',
  'act2.7': 'Won’t open, won’t open, Mama’s not home!',
  'act2.8': 'Mama said wolves at the door are bad guys!',
  'act2.9': 'I’m not a bad guy. I’m… a r-regular customer.',
  'act2.10': 'What’s a regular customer?',
  'act2.11': '…Someone who comes by a lot.',
  'act2.12': 'So what are you here for?',
  'act2.13': 'To pick up some goods.',
  'act2.14': 'What goods?',
  'act2.15': 'Grown-up stuff. Kids don’t ask.',
  'act2.16': '…Who’s at my door?',
  'act2.entrance_blocked': 'The children are still at home.',

  // —— Act 3 ——
  'act3.1': 'W-well, well, Auntie. You’re finally back.',
  'act3.2': 'Oh my, it’s Mr. Lupo, isn’t it? Out so late! Is there anything Auntie can help you with?',
  'act3.3': 'Sp-spare me. The last batch ran out ages ago. My paws won’t stop shaking, I can’t sleep. I’m not l-leaving without it today.',
  'act3.4': 'Oh, so you’re after the goods. No need to sing nursery rhymes to my little ones on the doorstep, dear — you’ll frighten them. Tee-hee.',
  'act3.5': 'What’s wrong with a nursery rhyme? If you’d g-given me the goods sooner, I wouldn’t have had to come.',
  'act3.carrot': 'Judy pulls a carrot from her basket and presses it against Lupo.',
  'act3.cg.knife.1': 'A-Auntie… that carrot… it ain’t… it ain’t THE carrot, is it? The one they wh-whisper about?',
  'act3.cg.knife.2': 'Have a guess, sweetie. Don’t worry if you’re wrong. Auntie will stitch you right back up.',
  'act3.cg.1': 'Listen carefully. This batch of carrots needs a long time to process before trash like you can use it.',
  'act3.cg.2': 'When it’s time, the usual spot. Someone will come find you. Just wait like a good boy, hm? You don’t want Auntie coming to find you.',
  'act3.cg.3': 'Y-yes, Auntie…',
  'act3.6': 'Oh, and sweetie — you do remember your brother, don’t you?',
  'act3.7': '…',
  'act3.8': 'That winter, the snow was so deep. He got so hungry, poor dear, and went out looking for food. And then — he never came home. Such a shame.',
  'act3.9': 'Take one more step toward Auntie’s house, dear, and Auntie will send you to keep him company. Would you like that?',
  'act3.10': 'I’m going! I’ll never come back!',
  'act3.11': '(Clears her throat)',
  'act3.12': 'Sweethearts, Mama’s home. Open the door.',
  'act3.13': 'Mama!',
  'act3.14': 'Mama, there was a wolf outside! He said he was a regular customer!',
  'act3.15': 'Was there? Mama doesn’t know him. Come inside, today’s carrots came out lovely.',
  'act3.16': 'Can I have one?',
  'act3.17': 'Not this batch.',
  'act3.18': 'This batch… is for the customers.',
};
