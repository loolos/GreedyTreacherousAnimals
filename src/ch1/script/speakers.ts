/** 一句台词的简写：`duck('smug', id)` = 鸭子用得意的表情说 id 那句。 */
import type { Ch1TextId } from '../text';
import type { Step } from './types';
export const duck = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_detective', expr, text });
export const mate = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'duck_roommate', expr, text });
export const mom = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'rabbit_mother', expr, text });
export const pig = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_eldest', expr, text });
export const wolf = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'wolf', expr, text });
export const nar = (text: Ch1TextId): Step => ({ k: 'say', who: 'narration', text });
export const cop = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'badger_police', expr, text });
export const second = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_second', expr, text });
export const third = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_third', expr, text });
export const weasel = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'weasel', expr, text });
export const woman = (text: Ch1TextId): Step => ({ k: 'say', who: 'woman', text });
/** 猫小姐露面以后（第 3 天交首饰时开门），对话里才用她的头像。 */
export const cat = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'cat_lady', expr, text });
/** 猪老爷子：只在回忆里。 */
export const father = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'pig_father', expr, text });
export const eldest = pig;
export const mouseF = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_f', expr, text });
export const mouseM = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'mouse_townsfolk_m', expr, text });
export const boar = (expr: string, text: Ch1TextId): Step => ({ k: 'say', who: 'boar_worker', expr, text });
