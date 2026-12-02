# 美术素材索引 v0.1

本表为设计阶段的素材需求及制作状态清单。新增角色、地图、剧情时同步登记。正式素材不阻塞功能开发。仓库内实际文件已于 2026-12-01 核验（见下文“核验结果”与“导入记录”）。

状态：Missing 未生成；Placeholder 已在游戏使用占位；Draft 已生成待导入/验收；Ready 已导入并验收。P1 序章实现（2026-12-01）已在游戏中用占位替代下列缺图条目，相应标为 Placeholder；占位做法见“P1 占位记录”。

| 资源ID（组） | 目标路径（相对 public/assets/） | 数量 | 状态 | 优先级 | 用途 |
|---|---|---:|---|---|---|
| rabbit_mother.portraits | characters/rabbit_mother/portraits/ | 13 | Draft（已统一为 512×512，待作者验收） | P0 | 对话 |
| wolf.portraits | characters/wolf/portraits/ | 3 | Draft（已统一为 512×512，待作者验收） | P0 | 对话 |
| rabbit_mother.sprites.idle | `characters/rabbit_mother/sprites/<direction>_idle.png` | 4 | Draft（由 sprite_concept 自动抠图，待作者验收） | P0 | 四方向站立（north/south/west/east） |
| wolf.sprites.idle | `characters/wolf/sprites/<direction>_idle.png` | 4 | Draft（由行走图自动抠图，待作者验收） | P0 | 四方向站立（north/south/west/east） |
| rabbit_mother.sprites.walk | `characters/rabbit_mother/sprites/<direction>_step_left.png`、`<direction>_step_right.png` | 8 | Draft（由 sprite_concept 自动抠图，待作者验收） | P1 | 每方向 step_left、step_right 两帧；与 idle 合计 12 帧 |
| wolf.sprites.walk | `characters/wolf/sprites/<direction>_step_left.png`、`<direction>_step_right.png` | 8 | Draft（由行走图自动抠图，待作者验收） | P1 | 每方向 step_left、step_right 两帧；与 idle 合计 12 帧 |
| prologue.rabbit_wolf_confrontation | story/prologue/rabbit_wolf_confrontation.webp | 1 | Draft（已导入，待作者验收） | P0 | 家门口对峙 |
| cover.fairytale | story/covers/cover_fairytale.webp | 1 | Draft（2026-12-02 导入，待作者验收） | P0 | 开始画面封面（童话水彩，16:9）；标题与按钮由游戏叠字，图内无字 |
| cover.gta_grid | story/covers/cover_gta_grid.webp | 1 | Draft（2026-12-02 换为第二版，待作者验收） | P0 | 序章结尾揭示真名的角色群像海报（3:4）；GTA 标题由游戏叠字，图内无字 |
| prologue.tiles.field | scenery/ninja_tiles.png（共用图集） | — | Draft（2026-12-02 改用 Ninja Adventure 图块，CC0，待作者验收） | P0 | 田地格子图块，傍晚色调：草地、泥土、菜垄（未熟）、小路、篱笆、稻草人、出口标记 |
| prologue.tiles.home | scenery/ninja_tiles.png（共用图集） | — | Draft（2026-12-02 改用 Ninja Adventure 图块，CC0，待作者验收） | P0 | 兔子家门前格子图块，夜晚色调：草地、小路、兔子屋（可拆成多格）、窗户、灯笼、树丛 |
| prologue.obj.carrot_plot | story/prologue/objects/（暂定） | 2 | Placeholder（正式图仍缺） | P0 | 胡萝卜垄两种状态：可收获、已收获（透明图） |
| prologue.obj.door | scenery/ninja_tiles.png（door_wood） | 1 | Draft（2026-12-02 木门图块 + CSS 开门动画，待作者验收） | P0 | 家门两种状态：关、开（透明图） |
| item.carrot | items/carrot.png（暂定） | 1 | Placeholder（正式图仍缺） | P0 | 物品图标；致幻胡萝卜可共用，只改名称 |
| ui.title_logo | ui/title_logo.png（暂定） | 1 | Placeholder（正式图仍缺） | P1 | 结尾标题字；缺图时用文字 |
| ui.dialogue_frame | ui/dialogue_frame.png（暂定） | 1 | Placeholder（正式图仍缺） | P1 | 对话框纸张底纹（头像已去掉纸边）；缺图时用 CSS |
| site.favicon / site.og_image | public/（暂定） | 2 | favicon：Placeholder；og_image：Missing | P1 | Pages 网站图标与分享预览图 |
| rabbit_mother.reference | characters/rabbit_mother/reference/ | 3 | 仅参考（非正式素材） | — | 生成辅助、风格参考 |
| wolf.reference | characters/wolf/reference/ | 1 | 仅参考（非正式素材） | — | 生成辅助、风格参考 |
| reference.sprites.rabbit_walk_concept | reference/sprites/rabbit_walk_concept.webp | 1 | 仅参考（非正式素材） | — | 行走风格参考 |
| duck_detective.portraits | characters/duck_detective/portraits/ | 8 | Draft（2026-12-02 导入，512×512，自 2×4 拼图切出并放大约 1.44 倍，待作者验收） | P0 | 第一章主角对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| duck_detective.sprites | characters/duck_detective/sprites/ | 12 | Draft（2026-12-02 导入，待作者验收） | P0 | 四方向 idle + step；idle 优先（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| duck_roommate.portraits | characters/duck_roommate/portraits/ | 8 | Draft（已统一为 512×512，放大导出，待作者验收）：neutral、happy、confused、surprised、suspicious、crying、nervous、laughing | P1 | 开场对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| duck_roommate.sprites | characters/duck_roommate/sprites/ | 12 | Draft（由行走图自动抠图，待作者验收；已登记解析层，第一章尚未使用） | P1 | 四方向 idle + step（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_eldest.portraits | characters/pig_eldest/portraits/ | 5 | Draft（2026-12-02 导入，512×512，放大约 1.1 倍，待作者验收） | P0 | 委托人对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_eldest.sprites | characters/pig_eldest/sprites/ | 12 | Draft（2026-12-02 导入，待作者验收） | P0 | 四方向 idle + step（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_second.portraits | characters/pig_second/portraits/ | 5 | Draft（2026-12-02 导入，512×512，放大约 1.1 倍，待作者验收；比需求多一张 suspicious） | P0 | 对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_second.sprites | characters/pig_second/sprites/ | 12 | Draft（2026-12-02 导入，待作者验收） | P0 | 四方向 idle + step（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_third.portraits | characters/pig_third/portraits/ | 5 | Draft（2026-12-02 导入，512×512，部分放大约 1.1 倍，待作者验收） | P0 | 对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| pig_third.sprites | characters/pig_third/sprites/ | 12 | Draft（2026-12-02 导入，待作者验收） | P0 | 四方向 idle + step（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| wolf.portraits.ch1 | characters/wolf/portraits/（stunned、gleeful、nervous、furious） | 4 | Draft（2026-12-02 导入，512×512，待作者验收） | P1 | 第一章章末补充表情（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| badger_police.portraits | characters/badger_police/portraits/ | 3 | Draft（2026-12-02 导入，512×512，待作者验收） | P1 | 獾警察对话（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| badger_police.sprites | characters/badger_police/sprites/ | 12 | Draft（2026-12-02 导入，已接入小巷巡逻；提灯未画出，待作者验收） | P0 | 獾警察四方向 idle + step，小巷巡逻用（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)） |
| weasel.portraits | characters/weasel/portraits/ | 3 | Draft（2026-12-02 导入，512×512，待作者验收） | P1 | 黄鼠狼（流浪汉）对话：差事「谁的地盘」「汤要凉了」（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md) §2.8） |
| weasel.sprites | characters/weasel/sprites/ | 12 | Draft（2026-12-02 导入，腰间罐头未画出，待作者验收） | P1 | 黄鼠狼四方向 idle + step（第一章，需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md) §2.8） |
| cat_lady.portraits | characters/cat_lady/portraits/ | 5 | Draft（2026-12-02 导入，512×512，待作者验收） | P2 | 神秘小姐（猫）：第 3 天交首饰露面后对话里使用（需求见 [CH1_ART_DONE.md](CH1_ART_DONE.md) §4.10） |
| cat_lady.sprites | characters/cat_lady/sprites/ | 12 | Draft（2026-12-02 导入，待作者验收） | P2 | 四方向 idle + step；第一章暂不调用 |
| pig_father.portraits | characters/pig_father/portraits/ | 3 | Draft（2026-12-02 导入，512×512，待作者验收） | P2 | 猪老爷子（已故）回忆段对话头像：neutral、smitten、uneasy；无地图小人 |
| ch1.pig_family_photo | story/ch1/pig_family_photo.webp | 1 | Draft（2026-12-02 导入，1086×1448，待作者验收） | P2 | 旧全家福（3:4）：老大站在左边，不像父亲；背面亲笔字用游戏文字显示，不另出图；等砖头屋书房潜入做好后调用 |
| ch1.flashback_will | story/ch1/flashback_will.webp | 1 | Draft（2026-12-02 导入，1672×941，待作者验收） | P2 | 回忆插画（16:9）：拿「药」换遗嘱，父亲抖着手写，老三捧着一大堆油纸包，小姐在阴影里；会透露死因线索，只在隐藏分支单独对质老三时显示 |
| ch1.flashback_jewelry | story/ch1/flashback_jewelry.webp | 1 | Draft（2026-12-02 导入，1672×941，待作者验收） | P2 | 回忆插画（16:9）：大半夜在北街小楼门前，老爷子捧着猪妈妈的首饰盒送给猫小姐（阴影）；第 3 天交首饰时猫小姐回忆起来 |
| ch1.ending_blow | story/ch1/ending_blow.webp | 1 | Draft（2026-12-02 导入，1672×941，待作者验收） | P1 | 章末插画（16:9）：狼一口气吹散茅草屋，纸片飞散，角落灌木挂着带红印的信封；章末吹房子时显示 |
| ch1.ending_smash | story/ch1/ending_smash.webp | 1 | Draft（2026-12-02 导入，1672×941，待作者验收） | P1 | 章末插画（16:9）：狼气急败坏砸烂木头屋，老大老二逃向砖屋，老三在门口招手；章末砸房子时显示 |
| ch1.ending_brick | story/ch1/ending_brick.webp | 1 | Draft（2026-12-02 导入，1672×941，待作者验收） | P1 | 章末插画（16:9）：三只小猪在砖屋窗后大笑，狼瘫坐，老爷子那份借据（红火漆印）被风糊到脸上；章末狼认出借据前显示 |
| mouse_townsfolk_m / _f.portraits | characters/mouse_townsfolk_m/、mouse_townsfolk_f/ portraits/ | 6+6 | Draft（2026-12-02 导入，512×512，每人 6 个表情，待作者验收） | P2 | 群演田鼠居民对话；衣服用换色键平涂（需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md) §2.9） |
| mouse_townsfolk_m / _f.sprites | characters/mouse_townsfolk_m/、mouse_townsfolk_f/ sprites/ | 12+12 | Draft（2026-12-02 导入，待作者验收） | P2 | 群演田鼠居民四方向 idle + step（§2.9） |
| boar_worker.portraits | characters/boar_worker/portraits/ | 6 | Draft（2026-12-02 导入，512×512，待作者验收） | P2 | 群演野猪工人对话（§2.9） |
| boar_worker.sprites | characters/boar_worker/sprites/ | 12 | Draft（2026-12-02 导入；肩上麻袋未画出，待作者验收） | P2 | 群演野猪工人四方向 idle + step（§2.9） |
| pigeon.portraits | characters/pigeon/portraits/ | 6 | Draft（2026-12-02 导入，需求外加做，黑底换成纸色） | P2 | 鸽子头像（原需求没有，作者额外提供） |
| pigeon.sprites | characters/pigeon/sprites/ | 20 | Draft（2026-12-02 导入，待作者验收） | P2 | 群演鸽子：12 张踱步 + 8 张飞走（§2.9） |
| ch1.tiles（鸭子家、小街、茅草屋、小巷） | scenery/ninja_tiles.png（共用图集） | — | Draft（2026-12-02 改用 Ninja Adventure 图块，CC0，待作者验收） | P0 | 第一章地图地面、建筑与家具（床、书桌、柜子、执照相框、柜台、木箱、茅草屋） |

Placeholder 表示游戏已在用占位，正式图仍待制作；替换后改为 Draft / Ready。优先级 P0/P1 在本表表示美术批次建议，不是功能开发门槛（与 GAME_DESIGN §12 的阶段编号无关）。行走帧命名与播放顺序（idle、step_left、idle、step_right）以 [CHARACTER_ASSET_SPEC.md](CHARACTER_ASSET_SPEC.md) 为准。小兔子不需要任何素材。地图移动参考图已生成，但不是正式透明小人。参考图（reference）不计入正式素材，不得标为 Ready。

## 素材目录
```
public/assets/                 # 随游戏发布
  characters/<id>/             # rabbit_mother、wolf、duck_detective
    character.md               # 角色说明（如有）
    portraits/                 # 表情头像
    sprites/                   # 四方向地图小人
    reference/                 # 参考图，非正式素材
  story/
    prologue/                  # 序章剧情插画（Story CG）
    covers/                    # 封面图
  reference/sprites/           # 行走概念参考图，非正式素材
art_source/                    # 原图（portraits/、sprites/、covers/），不随游戏发布
tools/art/                     # 统一导出脚本（头像归一化、行走图切割）
```
导出流程见 [CHARACTER_ASSET_SPEC.md](CHARACTER_ASSET_SPEC.md)“素材统一化流程”。各素材的状态以上表为准。

## 地图布景图块（2026-12-02）
来源：[Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack)（Pixel-boy、AAA），**CC0 1.0**，可商用、无需署名（README 已致谢）。下载包不进仓库；`tools/art/build_scenery_atlas.py` 只拷贝实际用到的约 90 个图块，拼成 `public/assets/scenery/ninja_tiles.png`（约 15 KB），并生成 `src/scenery/atlas.gen.ts`（图块坐标表）。换图块或加图块：改脚本里的 `SPRITES` 后重跑脚本。

渲染：`src/scenery/` 把格子地图翻译成绘制指令，画到地图底下的一张画布上（每格 16 px 原图按 4 倍最近邻放大，再由浏览器缩放到格子大小）。为了和水彩角色不冲突，画布统一加了暖色、略降饱和度的滤镜和一层纸纹（`styles.css` 的 `.scenery`、`.paper-grain`）。图集加载失败时自动回退到下方的 CSS 色块占位。胡萝卜、稻草人仍是占位。

## 第一章试玩段占位记录（2026-12-02）
| 资源ID | 游戏中的占位 |
|---|---|
| badger_police（獾警察，正式需求见 CH1_ART_REQUESTS §2.7） | 已换成正式行走图（2026-12-02）；小人加暖色描边以便夜里看清朝向；视线范围仍为黄色半透明格 |
| 第一章地图图块（鸭子家、小街、茅草屋、小巷） | 已换成 Ninja Adventure 图块（见上节）；图集加载失败时回退为 CSS 色块＋Emoji：木地板、墙、店铺条纹雨棚、茅草、石板路、破箱子 📦、旧磨坊 🏚️ |
| 床、书桌（账单）、冰箱、执照、柜台、墙缝 | 已换成 Ninja Adventure 图块（柜台上的 🥕 保留）；图集加载失败时回退为 Emoji：🛏️ 🧾 🧊 🪪 🥕 📰 |
| 物品：货 / 货款 | 🥕 / 💰 |
| 物品：药、胡萝卜糕、浓咖啡、辣椒糖、弹弓（2026-12-02） | 🍵 🥮 ☕ 🌶️ 🪃 |
| 桥洞地图、斗殴特效（红色预告格、晕倒星星、羽毛体力） | 草地＋石板＋木箱图块；CSS 红格、💫、🪶 |

## P1 占位记录（2026-12-01）
序章实现中，缺图资源统一经资源解析层（`src/assets/resolver.ts`）处理：只有登记在其中、且实际存在于 `public/` 的文件（头像 16 张、CG 1 张）才按路径加载；其他逻辑 ID 一律视为缺图，渲染占位，不出现破图。图片加载失败时依次回退到默认表情（兔妈妈 neutral、狼 wary），再回退到 Emoji。正式图到位后，在解析层登记路径即可替换，无需改剧情或规则代码。

| 资源ID | 游戏中的占位 |
|---|---|
| prologue.tiles.field / prologue.tiles.home | CSS 色块＋Emoji：草地、小路、树（🌳/🌲）、花（🌼/🌸）、灌木（🌿）、菜垄（🌱）、CSS 稻草人、灯笼 🏮、CSS 绘制的兔子屋；田地叠加傍晚色调，家门前叠加夜晚色调与灯笼光 |
| prologue.obj.carrot_plot | 可收获：泥土垄＋🥕；已收获：泥土垄上的小坑 |
| prologue.obj.door | CSS 绘制的木门，关 / 开两种状态 |
| item.carrot | 🥕（致幻胡萝卜共用，只改名称与说明） |
| ui.title_logo | 纯文字 |
| ui.dialogue_frame | CSS 纸张底纹与双线边框 |
| site.favicon | 🥕 SVG（内嵌于 index.html） |

## 核验结果（2026-12-01）
使用 Python PIL 逐一打开 `public/assets/` 下全部 WebP 文件，均可正常解码；全部为 RGB 模式（无 Alpha 通道）。

### rabbit_mother.portraits（13 张，Draft）
2026-12-01 已按规范统一为 512×512 WebP（见“导入记录”）；原图移至 `art_source/portraits/rabbit_mother/`，不随 `public/` 发布。

| 文件 | 当前尺寸 | 原图尺寸 | 模式 |
|---|---|---|---|
| portraits/neutral.webp | 512×512 | 384×341 | RGB |
| portraits/happy.webp | 512×512 | 384×341 | RGB |
| portraits/smug.webp | 512×512 | 384×341 | RGB |
| portraits/suspicious.webp | 512×512 | 384×341 | RGB |
| portraits/surprised.webp | 512×512 | 384×341 | RGB |
| portraits/thinking.webp | 512×512 | 384×341 | RGB |
| portraits/worried.webp | 512×512 | 384×341 | RGB |
| portraits/dismissive.webp | 512×512 | 384×341 | RGB |
| portraits/snarl.webp | 512×512 | 384×341 | RGB |
| portraits/furious.webp | 512×512 | 384×342 | RGB |
| portraits/intimidating.webp | 512×512 | 384×342 | RGB |
| portraits/scolding.webp | 512×512 | 384×342 | RGB |
| portraits/sinister.webp | 512×512 | 384×342 | RGB |

兔妈妈原图仅 384×341/342，去边框后有效画面约 314–318 px，统一时放大约 1.6 倍（LANCZOS，无 AI 超分），细节较原生 512 图偏软；如需更清晰，可待作者提供更高分辨率原图后重新导出。

文件名与 [CHARACTER_ASSET_SPEC.md](CHARACTER_ASSET_SPEC.md) 所列 13 种表情一致。

### wolf.portraits（3 张，Draft）
2026-12-01 已按规范统一为 512×512 WebP；原图移至 `art_source/portraits/wolf/`。

| 文件 | 当前尺寸 | 原图尺寸 | 模式 |
|---|---|---|---|
| portraits/menacing.webp | 512×512 | 724×724 | RGB |
| portraits/fearful.webp | 512×512 | 724×724 | RGB |
| portraits/wary.webp | 512×512 | 724×724 | RGB |

文件名与规范一致（v2 素材包已将旧名 afraid→fearful、nervous→wary）。

### prologue.rabbit_wolf_confrontation（Story CG，Draft）
| 文件 | 尺寸 | 模式 |
|---|---|---|
| story/prologue/rabbit_wolf_confrontation.webp | 1672×941 | RGB |

约 16:9 横图，符合 CG 建议比例。

### 参考图（仅参考，非正式素材）
| 文件 | 尺寸 | 模式 | 说明 |
|---|---|---|---|
| characters/rabbit_mother/reference/a_detailed_illustration_sheet_a_3x4_grid_of_12_cl.webp | 1536×1024 | RGB | 表情设定稿 |
| characters/rabbit_mother/reference/alternate_expressions.webp | 1536×1024 | RGB | 备选表情 |
| characters/rabbit_mother/reference/sprite_concept.webp | 1536×1024 | RGB | 小人概念图；带绘制背景、不透明，不可作为 sprite 使用 |
| characters/wolf/reference/a_horizontal_triptych_illustration_in_the_same_det.webp | 2172×724 | RGB | 三联表情原图 |
| reference/sprites/rabbit_walk_concept.webp | 1536×1024 | RGB | 小兔子行走示意；背景不透明、服装与兔妈妈不同，不可作为 sprite 使用 |

### 已知问题
- 头像尺寸（已解决）：已于 2026-12-01 统一为 512×512 WebP（见“导入记录”）。原兔妈妈头像为 384×341/342、狼头像为 724×724；兔妈妈一组为放大导出，清晰度略低于狼。
- 所有文件均为 RGB，无透明通道；对头像与 CG 不构成问题，但说明目前仓库中没有任何可用的透明地图小人。
- 两张小人/行走概念图均为不透明背景，行走示意的服装与兔妈妈设定不同，仅供风格参考。
- 参考图文件名为生成工具的截断描述（如 `a_detailed_illustration_sheet_a_3x4_grid_of_12_cl.webp`），可待作者决定是否重命名。
- 兔妈妈、狼、鸭子室友的 12 帧行走图均为自动抠图（Draft，见导入记录）；兔妈妈个别帧脚下残留少量阴影。

## 下一批建议
先制作兔妈妈与狼的四方向站立图（`<direction>_idle.png`），共8张；如能保持一致性，再一次补齐8张迈步图（`<direction>_step_left.png`、`<direction>_step_right.png`）。序章地图采用格子拼图块（作者 2026-12-01 确认，`prologue.tiles.*`），会变化的物件（胡萝卜垄、门）单独做透明图；正式图块到位前实现用占位色块。狼的站立图至少需要背面（朝门）和侧面（离开），完整四方向更好。小兔子无需素材。序章之外的地图资源待首版地图设计后登记。缺失表情及CG随剧本新增。

## 占位与批量交付
每个实际资源使用稳定ID（组条目在具体文件确定后拆分），记录预期路径、用途及状态。缺图使用通用头像、Emoji、色块、默认表情或文字场景描述。正式图按同一ID替换，不改剧情逻辑。批量生成后按角色与场景归档，统一导出并打包上传；核验解压路径、文件尺寸、透明度及一致性后更新状态。每次交付记录新增/替换清单，避免误覆盖已验收素材。

## 导入记录
### 2026-12-01 — 导入 GTA_assets_v2.zip
- 来源：仓库根目录 `GTA_assets_v2.zip`（取代旧包 `GTA_character_assets.zip`）。按原路径解压至 `public/assets/`，两个压缩包已从仓库删除。
- 新增：兔妈妈头像 13 张、狼头像 3 张、序章 CG 1 张、兔妈妈参考图 3 张、狼参考图 1 张、行走概念参考图 1 张、两个角色的 `character.md`。
- 与旧包差异：狼头像 afraid→fearful、nervous→wary（与规范命名一致）；新增 `story/prologue/rabbit_wolf_confrontation.webp` 与 `reference/sprites/rabbit_walk_concept.webp`。
- 素材包附带说明要点（原 ASSET_IMPORT_README.md，未保留在仓库根目录）：解压至仓库根目录并保留 `public/assets` 路径；覆盖前先检查现有文件；行走概念仅为参考，不是正式 sprite sheet（服装不同、背景不透明）；两角色最终透明四方向小人仍待制作；本包不含应用代码或部署改动。
- 核验：见上文“核验结果”。状态均为 Draft 或仅参考，待作者验收；未标记任何 Ready。

### 2026-12-01 — 头像统一化（512×512）
- 原图：`public/assets/characters/{rabbit_mother,wolf}/portraits/*.webp` 原样移至 `art_source/portraits/<character_id>/`（不在 `public/` 下，不随游戏发布），文件名不变。
- 处理：运行 `python3 tools/art/normalize_portraits.py`（参数见 `tools/art/portrait_config.json`）。自动去除外圈暖色纸张边框并略微内缩以去掉圆角，按角色焦点裁成正方形，LANCZOS 缩放至 512×512，导出 WebP（quality 90），写回原路径、原文件名，资源ID不变。
- 裁切：兔妈妈取去边框后整幅高度、水平居中（focus 0.5/0.5，scale 1.0）；狼取去边框后短边的 90%、焦点略偏上（focus 0.5/0.45，scale 0.9），使两角色头部在画面中的比例接近。兔耳尖可能被略裁，缺口兔耳、眼睛、嘴部均保留。
- 质量：兔妈妈 13 张由约 314–318 px 有效画面放大约 1.6 倍，细节偏软；狼 3 张由 608 px 缩小。未使用任何 AI/联网超分。
- 输出已不含纸张边框；对话框边框由游戏界面统一绘制（待实现时决定）。
- 状态：仍为 Draft，待作者验收；未标记任何 Ready。

### 2026-12-02 — 兔妈妈四方向行走帧（12 张）
- 来源：`characters/rabbit_mother/reference/sprite_concept.webp`（4 行：下/上/左/右；4 列：站、迈步、站、迈步）。
- 处理：`tools/art/extract_sprites.py` 切格 → rembg（isnet-general-use）去背景 → 统一缩放 → 128×128 透明 PNG，脚底居中锚点。取第 1 列为 idle、第 2 列为 step_left、第 4 列为 step_right（第 3 列为重复站姿，未用）。
- 输出：`characters/rabbit_mother/sprites/{north,south,west,east}_{idle,step_left,step_right}.png`，已在解析层登记，地图上按朝向显示并按 idle、step_left、idle、step_right 播放。
- 状态：Draft。自动抠图，边缘略硬、个别帧脚下有残影；作者若有无背景的原图，可直接替换同名文件。


## 导入记录：封面图（2026-12-02）
- 作者提供的两张封面原图（PNG）存于 `art_source/covers/`，不随 `public/` 发布；游戏用 WebP（quality 84，原尺寸）：`cover_fairytale.webp` 1672×941（约 270 KB），`cover_gta_grid.webp` 1086×1448（约 400 KB）。
- 2026-12-02 群像海报换为第二版（三只猪按新设定重画），尺寸与构图不变，结尾版式无需调整；第一版原图改名为 `art_source/covers/cover_gta_grid_v1.png` 保留。
- 开始画面：全屏铺满（cover）。横屏时标题与按钮放在右上方空白天空；竖屏时裁切偏左（object-position 22%），保留小屋与兔妈妈，标题在上、按钮在下。
- 序章结尾：黑底渐显海报，再出现「GTA → Greedy Treacherous Animals」。竖屏为上图下字；横屏为左图右字，背后铺一层模糊放大的同图作衬底，避免左右黑边。

## 导入记录：鸭子侦探（2026-12-02）
- **头像**：作者提供 2×4 拼图（1536×1024），按格切成 8 张，原图存 `art_source/portraits/duck_detective/<表情>.webp`（无损）。对应关系：上排 neutral、smug、thinking、suspicious；下排 surprised、annoyed、worried、happy。用 `tools/art/normalize_portraits.py`（配置 focus 0.5/0.42）导出 512×512 WebP。每格约 357 px，导出时放大约 1.44 倍（UPSCALE），清晰度略低；如有更大原图可直接替换。
- **行走图**：作者提供 3 列 × 4 行纯黑底拼图（1086×1448，第二版，四方向齐全；第一版缺朝左的一行，已弃用），原图存 `art_source/sprites/duck_detective/sprite_sheet.png`。用新脚本 `tools/art/extract_sprites_black.py` 从格子边缘泛洪去黑底（内部深色描边保留），统一缩放为 128×128 透明 PNG，脚底居中。列：idle、step_left、step_right；行：south、north、west、east。
- 已在解析层登记（头像 + 12 帧），第一章实现时直接可用；序章不受影响。
### 2026-12-02 — 狼行走图、鸭子室友头像与行走图
- 原图：作者上传的 `art_source/sheets/wolf.png`（狼行走图，黑底，4 方向 × 3 帧）与 `art_source/sheets/duck_roommate.png`（左：8 格表情包；右：黑底行走图 4 方向 × 3 帧）。
- 行走图：`tools/art/extract_sprites.py --layout wolf|duck_roommate` 切格、rembg 去背景，并去掉腿间等纯黑大块；导出 128×128 透明 PNG 到 `characters/<id>/sprites/`。狼已接入序章地图（替换原头像棋子）。鸭子室友头像与行走图已在解析层登记，第一章实现时可直接用。
- 鸭子室友头像：8 格切出放在 `art_source/portraits/duck_roommate/`，按 `portrait_config.json` 取上部头像裁成正方形，统一为 512×512 WebP。原格子约 235px 宽，为放大导出。表情命名：neutral（默认）、happy、confused（需求要求的 3 张），另有 surprised、suspicious、crying、nervous、laughing。
- 状态：Draft，待作者验收。
- 狼第一章补充表情：作者上传 `art_source/sheets/wolf_expressions_ch1.png`（三格），切出放 `art_source/portraits/wolf/`：左 gleeful（坏笑得意）、中 stunned（愣住）、右 nervous（冒汗心虚，需求外新增）。按 `portrait_config.json` 中 wolf 的单张覆盖参数导出 512×512 WebP，并登记解析层。需求中的 furious（暴怒）这批没有，仍缺。
- 狼 furious（暴怒）：作者 2026-12-02 单独上传 1254×1254 原图，存为 `art_source/portraits/wolf/furious.png`，导出 512×512 WebP 并登记解析层；章末狼讨债被拒（end3.4）时使用。

### 2026-12-02 — 猪老大头像与行走图
- 头像：作者上传 `art_source/sheets/pig_eldest_expressions.png`（上 3 下 2 共 5 格），按需求顺序切为 neutral（无精打采）、angry（愤愤不平）、sad（委屈垂头）、suspicious（狐疑）、shocked（震惊），存 `art_source/portraits/pig_eldest/`，用 `normalize_portraits.py` 导出 512×512 WebP（每格约 440–480 px，放大约 1.1 倍）。
- 行走图：原图存 `art_source/sprites/pig_eldest/sprite_sheet.png`（3 列 × 4 行纯黑底，行：south、north、west、east），用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 已在解析层登记，第一章实现时直接可用；状态 Draft，待作者验收。

### 2026-12-02 — 猪老二头像与行走图
- 头像：作者上传 `art_source/sheets/pig_second_expressions.png`（上 3 下 2 共 5 格），切为 neutral（生意人假笑）、sly（狡黠搓手）、nervous（冒汗）、shocked（震惊）、suspicious（托腮怀疑，需求外新增），存 `art_source/portraits/pig_second/`，用 `normalize_portraits.py` 导出 512×512 WebP（下排两格较宽，按脸的位置取正方形；放大约 1.1 倍）。
- 行走图：原图存 `art_source/sprites/pig_second/sprite_sheet.png`（3 列 × 4 行纯黑底，行：south、north、west、east），用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 已在解析层登记，第一章实现时直接可用；状态 Draft，待作者验收。

### 2026-12-02 — 猪老三头像与行走图
- 头像：作者上传 `art_source/sheets/pig_third_expressions.png`（上 2 下 3 共 5 格），切为 neutral（温和微笑）、smug（得意斜眼）、angry（恼怒）、panicked（慌张冒汗）、shocked（震惊），存 `art_source/portraits/pig_third/`，用 `normalize_portraits.py` 导出 512×512 WebP（上排两格较宽，按脸的位置取正方形）。
- 行走图：原图存 `art_source/sprites/pig_third/sprite_sheet.png`（3 列 × 4 行纯黑底，行：south、north、west、east），用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 已在解析层登记，第一章实现时直接可用；状态 Draft，待作者验收。
- 2026-12-02 更新：作者提供水彩版表情图 `art_source/sheets/pig_second_expressions_v2.png`（同样 5 个表情、同顺序），已替换 `art_source/portraits/pig_second/` 与 `characters/pig_second/portraits/` 中的同名文件；旧版 `pig_second_expressions.png` 保留在 `art_source/sheets/` 备查。
- 2026-12-02 更新：作者提供新版猪老二行走图，替换 `art_source/sprites/pig_second/sprite_sheet.png` 并重新导出 12 帧（同名文件）；旧版改名为 `sprite_sheet_v1.png` 保留备查。

### 2026-12-02 — 獾警察头像与行走图
- 头像：作者上传 `art_source/sheets/badger_police_portraits.png`（三格），切为 neutral（公事公办）、suspicious（眯眼怀疑）、alert（瞪眼喝止「站住！」），存 `art_source/portraits/badger_police/`，用 `normalize_portraits.py` 导出 512×512 WebP（原格约 670px，缩小导出）。
- 行走图：原图存 `art_source/sprites/badger_police/sprite_sheet.png`（3 列 × 4 行纯黑底）。注意此图第 3 行朝右、第 4 行朝左，导出时用 `--rows south,north,east,west`。用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 已登记解析层，第一章小巷巡逻的两名獾警察直接显示为行走小人（替换原「獾」字棋子）。需求中的腰间提灯这版没有画出，如需要可补图。

### 2026-12-02 — 黄鼠狼头像与行走图
- 头像：作者上传 `art_source/sheets/weasel_portraits.png`（三格），按 §2.8 切为 neutral（贼兮兮的讨好笑）、angry（龇牙炸毛）、fearful（抱头、眼泪汪汪），存 `art_source/portraits/weasel/`，用 `normalize_portraits.py` 导出 512×512 WebP。左耳缺口已画出。
- 行走图：原图存 `art_source/sprites/weasel/sprite_sheet.png`（3 列 × 4 行纯黑底）。与獾警察一样，第 3 行朝右、第 4 行朝左，导出时用 `--rows south,north,east,west`，左右两向是分别画的，不是镜像。用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 已在解析层登记，第一章实现黄鼠狼差事时直接可用。需求中右胯的铁皮罐头这版没有画出，如需要可补图。

### 2026-12-02 — 群演：田鼠居民（男、女）、野猪工人、鸽子
- 头像：四张 3 × 2 表情图存 `art_source/sheets/<id>_portraits.png`，等分切格后存 `art_source/portraits/<id>/`，用 `normalize_portraits.py` 导出 512×512 WebP（原格约 440–470px，放大约 1.1–1.4 倍）。每人 6 个表情，§2.9 只要求 2 个，多出的一并保留：
  - `mouse_townsfolk_m`：neutral、happy、surprised、nervous、suspicious、scared
  - `mouse_townsfolk_f`：neutral、laughing、surprised、nervous、angry、scared
  - `boar_worker`：neutral、laughing、surprised、nervous、angry、thinking
  - `pigeon`：neutral、laughing、surprised、nervous、angry、thinking（需求里鸽子没有头像，作者额外提供；原图是黑底，导入时把黑底换成纸色，和其他头像一致）
- 行走图：原图存 `art_source/sprites/<id>/sprite_sheet.png`（3 列 × 4 行纯黑底），用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。左右两行的顺序各张不同，按实际朝向导出：男田鼠、鸽子为 `--rows south,north,west,east`；女田鼠、野猪工人为 `--rows south,north,east,west`。
- 鸽子：踱步图用 `--height-frac 0.4`，只占画布下部约 40% 高度。飞走图存 `art_source/sprites/pigeon/fly_sheet.png`（2 列 × 4 行：正、背、右、左），导出为 `<方向>_fly_1.png`、`<方向>_fly_2.png` 共 8 张，用 `--frames fly_1,fly_2 --scale 0.22 --lift 32`（与踱步同比例，身体抬高 1/4 格）。为此给脚本加了 `--frames`、`--height-frac`、`--scale`、`--lift` 四个参数。
- 已在解析层登记头像和四方向行走图，还没接进地图；飞走帧只有文件，等做鸽子飞走时再接。
- 与需求的出入：野猪工人肩上的麻袋没有画出（只有毛巾）；女田鼠和野猪工人的衣服带水彩纹理，不是纯平涂换色键，以后做换色遮罩时可能要按色相范围抠。

### 2026-12-02 — 神秘小姐（猫）头像与行走图
- 头像：作者上传 `art_source/sheets/cat_lady_portraits.png`（上 3 格下 2 格），按格切为 neutral、sad（攥手帕含泪）、smug、wary（侧身眯眼）、cold，切成正方形存 `art_source/portraits/cat_lady/`，用 `normalize_portraits.py` 导出 512×512 WebP（配置 trim=false）。手套下的戒指已画出。
- 行走图：原图存 `art_source/sprites/cat_lady/sprite_sheet.png`（3 列 × 4 行纯黑底），第 3 行朝左、第 4 行朝右，导出时用 `--rows south,north,west,east`，用 `tools/art/extract_sprites_black.py` 导出 12 帧 128×128 透明 PNG。
- 作者要求第一章里她继续用黑影表示，真身留到后面的情节，所以这次只入库、没有在解析层登记。
