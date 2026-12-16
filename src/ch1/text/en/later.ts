import type { ZH_LATER } from '../zh/later';

/** English for ../zh/later.ts (same ids; a missing or extra line fails the type check). */
export const EN_LATER: Record<keyof typeof ZH_LATER, string> = {
  // —— Wesley: beaten, he holds a grudge and tips off the wolf; fed the goods, he gets hooked ——
  'end3.weasel': 'Over the yard wall a pointed head pops up, snickers, and ducks back down.',
  'd3.weasel.hooked.1': 'Boss duck! Heh heh… that thing from last time, got any more? I’ll give you six acorns… seven!',
  'd3.weasel.hooked.2': 'All gone.',
  'd3.weasel.hooked.3': 'Judy won’t put me on her tab… cheapskate! Just one, I only want a taste of one…',
  'd3.weasel.hooked.4': '(Last time it was just one sip, too.)',
  'epi.weasel.hooked.1': 'Heh heh, boss duck. Judy says if I run her errands every day, she’ll let me buy on credit.',
  'epi.weasel.hooked.2': '…I’m into her for twenty-odd acorns now. Not much. It’s only ever just one.',
  'epi.weasel.hooked.grudge': 'Oh, and when Hector was hollering about selling the land, I was the one who ran to fetch Lupo. Heh heh. That beating under the bridge? We’re square.',
  'epi.weasel.hooked.3': '(I gave him one. Judy gave him a ledger.)',
  'epi.weasel.grudge.1': 'Heh heh, crazy duck. When Hector was hollering about selling the land, I was the one who ran to fetch Lupo.',
  'epi.weasel.grudge.2': 'I remember every one of those punches. And look at that: the Hoggs’ houses are down, so that hundred-acorn IOU in your pocket is scrap paper now, right? Heh heh heh…',
  'epi.weasel.grudge.3': '(…That one landed better than any of mine.)',
  'epi.wolf.weasel': 'G-good thing Wesley came running to t-tell me. Otherwise that land… Hector would’ve s-sold it already.',
  'epi.rabbit.weasel': 'Oh, and sweetie, that weasel is one of Auntie’s regulars now. Comes every day, such a sweet talker. Wonder where he ever got a taste for it?',

  // —— Lupo: if the duck beat him he steps around; if the duck threatened him he bears a grudge ——
  'end3.0b.beat': 'The duck pockets the acorns and the IOU and heads for the gate, straight into a gray shape. The shape flinches and steps aside on its own.',
  'end3.0c.beat': 'D-duck… y-you just stay there. I’m n-not here for you. This time… it’s none of your business.',
  'end3.0b.threat': 'The duck pockets the acorns and the IOU and heads for the gate. A gray shape shoulders past him, and makes sure to slam him hard on the way.',
  'end3.0c.threat': 'D-did that hurt? You w-weren’t so delicate when you were threatening me. Move. This time… it’s none of your business.',
  'epi.wolf.beat.1': 'D-duck… you hit hard. All those b-bad debts of my family’s, would you collect them for me? Whatever comes back… t-twenty percent is yours.',
  'epi.wolf.beat.2': '(Collecting debts for the wolf. …Let’s see if his lawsuit even gets filed first.)',
  'epi.wolf.threat': 'I’ll get a r-real lawyer to write the suit. Don’t need some two-bit detective who t-takes money for scaring folks.',

  // —— Ollie: what he learned from Drake ——
  'epi.roommate.grey.1': 'Drake, I went to buy bread today, and I’m keeping the change for now!',
  'epi.roommate.grey.2': '…Who taught you that?',
  'epi.roommate.grey.3': 'You did! You said it in your sleep last night: “If nobody saw, it doesn’t count.”',
  'epi.roommate.grey.4': '…Hand over the change.',
  'epi.roommate.grey.5': 'No way, that’s my… consulting fee!',
  'epi.roommate.clean.1': 'Drake, the whole town says you closed this case clean, didn’t take a single extra acorn!',
  'epi.roommate.clean.2': 'When I grow up, I’m going to be a detective just like you!',
  'epi.roommate.clean.3': '…Grow up first.',

  // —— Walter: the big bet was on the Hoggs keeping their houses ——
  'mouse.secret.3b': 'So I lost this game… doesn’t matter! I’ve got a big bet down on the Hoggs: that the three boys keep their houses. The old gentleman was so respectable, he must have plenty put by. Can’t lose!',
  'epi.mouse_m.lost.1': 'D-detective… two of the Hoggs’ three houses are down, and the last one’s pledged to somebody else. That big bet of mine… the stake and the winter savings, all gone.',
  'epi.mouse_m.lost.2': 'You kept quiet before, so help me once more: lend me five acorns to plug the hole before the missus finds out. Next time I win, I’ll pay you back with interest!',
  'epi.mouse_m.lend': 'Lend it',
  'epi.mouse_m.refuse': 'Don’t',
  'epi.mouse_m.lend.1': 'Bless you! Bless you! Next time I know who to back, you’ll be the first to hear.',
  'epi.mouse_m.lend.2': '(Five acorns, for one “next time”.)',
  'epi.mouse_m.lend.toast': 'Lent Walter five acorns (-5 acorns)',
  'epi.mouse_m.broke': 'My pockets are nearly empty too.',
  'epi.mouse_m.refuse.1': 'My acorns have rent to pay too.',
  'epi.mouse_m.refuse.2': 'Th-then I’ll just have to ask Judy for credit… she says the interest is negotiable.',
  'epi.mouse_m.refuse.3': '(Judy’s interest is always negotiable.)',
  'epi.mouse_m.lent': 'About the acorns, shh… next time, I’ll pay you back next time for sure.',
  'epi.mouse_m.refused': 'Judy’s so nice. Lent me the money without a word… just had me press my thumbprint on a paper.',
  'epi.mouse_f.kept': 'My old man’s been odd these last two days. Won’t go out to watch chess, just stays home polishing the cupboard. What’s there to polish on a cupboard?',
  'epi.mouse_m.told.2': '…Mind you, that big bet was on the Hoggs keeping their houses. If the missus hadn’t marched down to the chess table and snatched the money back…',
  'epi.mouse_m.told.3': 'Don’t you dare tell her I said that. I’m still mad at you.',
} as const;
