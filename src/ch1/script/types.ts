/** 第一章剧本的数据类型：物品、说话人、剧情旗标、剧情步骤、事件 ID。 */
import type { BrawlId, BrawlItem } from '../brawl';
import type { Ch1TextId } from '../text';
import type { CharacterId, Ch1SceneId } from '../world';
import type { Dir, Pos } from '../../domain/types';
import type { StingId } from '../../audio/cues';

export type ItemId = 'goods' | 'payment' | 'medicine' | 'jewelry' | 'ladder' | 'kite' | 'carrot' | 'earring' | BrawlItem;
/** `woman` is the chapter's mystery lady: no art, a silhouette in dialogue. */
export type Speaker = CharacterId | 'woman' | 'narration' | 'sfx';

/** Story flags (all string-valued). */
export type FlagKey =
  | 'ch1.intro_seen'
  | 'ch1.debt_seen'
  | 'ch1.case_accepted'
  | 'ch1.alley_seen'
  | 'ch1.police_talked'
  | 'ch1.met_second'
  | 'ch1.met_third'
  | 'ch1.weasel_stopped'
  /** The weasel has hold of the duck on the errand ('yes' until fought off or slipped). */
  | 'ch1.weasel_cling'
  | 'ch1.weasel_beaten'
  /** 送汤路上拿那根抽出来的货打发了黄鼠狼（作者 2026-12-16）：他从此上了瘾，第 3 天在兔妈妈店门口讨货。 */
  | 'ch1.weasel_carrot'
  /** 鸭子揍过黄鼠狼（送汤路上或桥洞）：他记仇，章末跑去给狼报信（作者 2026-12-16）。 */
  | 'ch1.weasel_grudge'
  /** The first-fight how-to popup has been shown in this save. */
  | 'ch1.brawl_tutorial'
  | 'job.errand_01'
  | 'job.clear_01'
  | 'job.goods_01'
  | 'job.goods_01.collect'
  /** How 谁的地盘 was settled when the badgers reneged: 'favor' (let it go) | 'insist' (pressed and got threatened). */
  | 'job.clear_01.paid'
  // 第 2 天
  | 'ch1.day'
  | 'ch1.d2.wolf_scene'
  | 'ch1.d2.wolf_talked'
  | 'ch1.d2.rumor'
  | 'ch1.d2.lady_house'
  | 'ch1.d2.night'
  | 'ch1.d2.night_seen'
  | 'ch1.d2.yard_seen'
  /** Seed of 老三's nervous walk on the night tail, redrawn on every attempt. */
  | 'ch1.d2.tail_seed'
  | 'ch1.d2.overheard'
  | 'ch1.d2.lady_deal'
  | 'ch1.d2.met_lady'
  | 'ch1.d2.third_confronted'
  | 'ch1.clue.wolf_claim'
  | 'ch1.clue.lady_detail'
  | 'ch1.clue.will_forced'
  | 'ch1.clue.death_mistake'
  /** CH1_SIDE_02「叫老头子回家吃饭」: offered → accepted → fetched → done. */
  | 'side.dinner'
  /** 欠兔妈妈的三十个橡果还清了（之后她才派风筝的活）。 */
  | 'ch1.debt_paid'
  // 第 2 天夜里（可选）与第 3 天
  /** 夜里摸进砖头屋书房看过了。 */
  | 'ch1.d2.study'
  /** Chapter end: the thatched cottage is blown away / the wood house smashed (the yard shows ruins). */
  | 'ch1.end.thatch_down'
  | 'ch1.end.wood_down'
  /** 主线结束后的自由活动（作者 2026-12-03）：上床睡觉才真正「第一章完」。 */
  | 'ch1.epilogue'
  /** The duck has climbed into the study once: 老三 went in after him, so the yard is empty from then on. */
  | 'ch1.d2.study_entered'
  /** 老三进书房时的自言自语播过了。 */
  | 'ch1.d2.study_third_in'
  | 'ch1.clue.will_draft'
  | 'ch1.clue.eldest_origin'
  /** 书房废纸篓里的空油纸（死因第 3 条线索）。 */
  | 'ch1.clue.wrappers'
  /** 夜里摸进过老二的木头屋（之后再进门直接进屋）。 */
  | 'ch1.d2.wood_entered'
  /** 老二说梦话被听见了。 */
  | 'ch1.d2.wood_sleeptalk'
  /** 老二账本里记着要挟老三的账（撞见北街小楼、封口价是木头屋）。 */
  | 'ch1.clue.blackmail'
  /** 首饰怎么拿回来的：'stolen'（第 2 天夜里偷）| 'bought'（第 3 天找老二买）。 */
  | 'ch1.d3.jewelry'
  /** 老二开的价，吓唬过之后是 '15'。 */
  | 'ch1.d3.price'
  /** 猫小姐收下首饰，说了两个秘密（死因第 2 条线索），然后离开。 */
  | 'ch1.clue.brothers_deal'
  | 'ch1.d3.lady_gone'
  /** 拿油纸问过兔妈妈（她让先取风筝）。 */
  | 'ch1.d3.rabbit_asked'
  /** 兔妈妈说老三一口气买了好多（死因第 4 条线索）。 */
  | 'ch1.clue.rabbit_carrots'
  | 'ch1.d3.confronted'
  /** 对质老三之后的选择：'tell' | 'cover' | 'hush'；收了封口费、汇报时照样说出来是 'sold'（作者 2026-12-03）。 */
  | 'ch1.d3.death'
  /** 顺手牵羊（作者 2026-12-03）：木头屋遗物里那只茶壶藏的老爷子跑路钱，拿了是 'taken'。 */
  | 'ch1.loot.teapot'
  /** 顺手牵羊：书房书柜后头老三攒的那袋橡果，拿了是 'taken'。 */
  | 'ch1.loot.purse'
  /** 送货时从兔妈妈那包里抽了一根（作者 2026-12-03）：'yes'（还揣着）| 'sold'（卖掉了）。 */
  | 'job.goods_01.skim'
  /** 田鼠大叔背着老伴押橡果，被鸭子撞见（作者 2026-12-03）：'kept'（收钱替他瞒着）| 'told'（告诉大婶）。 */
  | 'side.dinner.secret'
  /** 尾声里田鼠大叔押猪家保住房子赔光了，找鸭子借钱（作者 2026-12-16）：'lent' | 'refused'。 */
  | 'side.dinner.loan'
  /** 老二塞钱请鸭子汇报时别提木头屋那笔（作者 2026-12-03）：'taken' → 汇报时 'kept' | 'sold'；或 'refused'。 */
  | 'ch1.d3.second_bribe'
  /** 交首饰前扣下一只珍珠耳坠（作者 2026-12-03）：'kept'（揣着）| 'offered'（兔妈妈问过，没卖）| 'sold'（卖给兔妈妈）。 */
  | 'ch1.earring'
  /** 汇报时把身世告诉了老大：'yes' | 'no'。 */
  | 'ch1.d3.origin_told'
  /** JOB_KITE_01「风筝挂树上了」: offered → accepted → delivered（风筝取下来了）→ done. */
  | 'job.kite_01';

export type JobState = 'offered' | 'accepted' | 'delivered' | 'done';

export type Step =
  | { readonly k: 'say'; readonly who: Speaker; readonly expr?: string; readonly text: Ch1TextId }
  | { readonly k: 'choice'; readonly options: readonly { readonly text: Ch1TextId; readonly then: Sequence }[] }
  | { readonly k: 'set'; readonly flag: FlagKey; readonly value: string }
  | { readonly k: 'acorns'; readonly delta: number }
  | { readonly k: 'give'; readonly item: ItemId }
  | { readonly k: 'take'; readonly item: ItemId }
  | { readonly k: 'toast'; readonly text: Ch1TextId }
  | { readonly k: 'fade'; readonly on: boolean }
  | { readonly k: 'wait'; readonly ms: number }
  /** Branch on a flag value at the moment the step runs. */
  | { readonly k: 'ifFlag'; readonly flag: FlagKey; readonly eq: string; readonly then: Sequence; readonly else?: Sequence }
  /** Hands control to the player for a grid fight; the sequence continues once it is won. */
  | { readonly k: 'brawl'; readonly id: BrawlId }
  /** Changes the medicine's remaining warmth (steps left) during 「汤要凉了」. */
  | { readonly k: 'heat'; readonly delta: number }
  /** Branch on whether the duck has at least `min` acorns right now. */
  | { readonly k: 'ifAcorns'; readonly min: number; readonly then: Sequence; readonly else?: Sequence }
  /** A coin toss: `then` with probability `p`, otherwise `else`. */
  | { readonly k: 'chance'; readonly p: number; readonly then: Sequence; readonly else: Sequence }
  /** A short one-shot music cue (the scene music steps aside while it plays). */
  | { readonly k: 'sting'; readonly id: StingId }
  /** Moves the duck to another place (behind a fade): a new day starts at home. */
  | { readonly k: 'warp'; readonly scene: Ch1SceneId; readonly pos: Pos; readonly facing: Dir }
  /** Full-screen story illustration behind the dialogue; null takes it down. */
  | { readonly k: 'cg'; readonly asset: string | null }
  /**
   * A walker in a cutscene (作者 2026-12-02: 狼得走过来). Appears at path[0] and walks the rest, one tile
   * per beat; `facing` turns him at the end; `hide` sends him indoors. An NPC with the same id gives way
   * to him. `together` starts the walk without waiting, so the next walker can go at the same time.
   */
  | { readonly k: 'actor'; readonly id: string; readonly character: CharacterId; readonly path: readonly Pos[]; readonly facing?: Dir; readonly hide?: true; readonly together?: true }
  /** The chapter's title card on black (shown once, before the opening). */
  | { readonly k: 'title' }
  | { readonly k: 'end' };

export type Sequence = readonly Step[];

export type Ch1EventId =
  | 'home_intro' | 'home_bills' | 'home_fridge' | 'home_license' | 'home_bed' | 'home_roommate'
  | 'street_debt' | 'street_offer' | 'street_carrying' | 'street_pay' | 'street_done' | 'street_alley_blocked'
  | 'home_bed_case' | 'home_sleep'
  | 'thatched_brief' | 'thatched_pig' | 'thatched_cracks' | 'thatched_medicine'
  | 'east_second' | 'east_second_again' | 'east_third' | 'east_third_again' | 'east_third_waiting'
  | 'east_third_pay' | 'east_third_done' | 'east_weasel' | 'east_weasel_again' | 'east_weasel_cling'
  | 'east_second_before' | 'east_third_before'
  | 'alley_enter' | 'alley_deliver' | 'alley_wolf_threat' | 'alley_wolf_beat'
  | 'alley_police' | 'alley_police_beat' | 'alley_police_again'
  | 'alley_police_offer' | 'alley_police_go' | 'alley_police_pay'
  | 'street_bridge_blocked' | 'bridge_fight'
  | 'd2_bed' | 'd2_sleep' | 'd2_roommate' | 'd2_wolf_scene' | 'd2_wolf_talk' | 'd2_wolf_again'
  | 'd2_eldest' | 'd2_second' | 'd2_third_early' | 'd2_third' | 'd2_third_again'
  | 'd2_olddoor_locked' | 'd2_lady' | 'd2_olddoor_after'
  | 'd2_night_street' | 'd2_night_yard' | 'd2_night_window' | 'd2_window' | 'd2_window_wait' | 'd2_olddoor_night' | 'shop_closed'
  | 'd2_pigeon' | 'd2_pigeon_again' | 'd2_boar_idle' | 'd2_boar' | 'd2_boar_after' | 'd2_boar_lady' | 'd2_mouse_m' | 'd2_mouse_m_fetch' | 'd2_mouse_m_home'
  | 'side_dinner_offer' | 'side_dinner_waiting' | 'side_dinner_done' | 'side_dinner_again'
  | 'wooddoor_day' | 'studywindow_day' | 'd2_steal' | 'd2_wood_again' | 'd2_wooddoor_done'
  | 'wood_bed' | 'wood_bed_again' | 'wood_box' | 'wood_box_again' | 'wood_ledger' | 'wood_ledger_again' | 'wood_relics' | 'wood_relics_again'
  | 'd2_study_enter' | 'd2_study_again'
  | 'study_draft' | 'study_photo' | 'study_basket' | 'study_draft_again' | 'study_photo_again' | 'study_basket_again' | 'study_shelf' | 'study_shelf_again' | 'study_door' | 'study_third_in' | 'house_day' | 'house_night'
  | 'kite_offer' | 'kite_look' | 'kite_no_ladder' | 'kite_get' | 'kite_return' | 'boar_ladder'
  | 'rabbit_debt_pay' | 'rabbit_debt_short' | 'rabbit_wrappers_ask' | 'rabbit_wrappers_wait' | 'rabbit_wrappers_tell'
  | 'd3_bed' | 'd3_roommate' | 'd3_lady_wait' | 'd3_lady_give' | 'd3_olddoor_gone'
  | 'd3_second_buy' | 'd3_second_pay' | 'd3_second_stolen' | 'd3_second_after'
  | 'd3_third' | 'd3_third_confront' | 'd3_eldest_wait' | 'd3_report'
  | 'd3_second_bribe' | 'rabbit_earring'
  | 'epi_eldest' | 'epi_second' | 'epi_third' | 'epi_wolf' | 'epi_rabbit' | 'epi_mouse_f' | 'epi_mouse_m'
  | 'epi_boar' | 'epi_pigeon' | 'epi_roommate' | 'epi_bed'
  // 前面的选择改变后面的人（作者 2026-12-16）：黄鼠狼、室友。
  | 'd3_weasel_hooked' | 'epi_weasel_hooked' | 'epi_weasel_grudge' | 'epi_roommate_grey' | 'epi_roommate_clean';
