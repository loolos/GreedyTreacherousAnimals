# 怎么加内容（写给以后的自己和协作者）

这份说明讲第一章的代码是怎么分的、加一句台词 / 一个事件 / 一条分支 / 一个角色 / 一张地图分别要动哪几个文件，以及测试会替你拦住哪些错。序章是另一套已完成的代码（`src/domain`、`src/content`、`src/ui`），一般不用再动。

## 共用部分

```
src/engine/       章节通用的纯规则（不认识任何具体章节）
  grid.ts         字符画地图解析、可走判断、寻路
  patrols.ts      巡逻路线（来回、走一趟、延迟出场、紧张乱走）和视线
  storage.ts      不会抛错的存档读写
src/characters.ts 角色登记表（头像表情、行走图、占位 emoji）
src/chapters.ts   章节表：开始画面列哪些章、解锁条件、进行中的存档、怎么进入
src/ch1/chapter.tsx  第一章在章节表里的那一项
```

**加一章**：
1. 新建 `src/ch2/`（照第一章的结构：地图、规则、剧本、台词、界面），地图用 `engine/grid.ts` 解析，巡逻用 `engine/patrols.ts`。
2. 写 `src/ch2/chapter.tsx`：章号、开始画面按钮的文字、解锁条件、怎么读存档进入（照 `src/ch1/chapter.tsx`）。
3. 加进 `src/chapters.ts` 的 `CHAPTERS`。开始画面的按钮、`?chapter=2` 直达就都有了。
4. 存档用自己的 key（如 `gta.ch2.save`）。

第一章的运行时（`controller.ts`）和界面（`Ch1Screen.tsx`、`Ch1Map.tsx`）里还混着第一章特有的东西（汤的温度、商店、侦探笔记）。第二章的玩法定下来以后，再把两章共用的部分抽成通用的运行时和界面，比现在凭空猜接口更稳。

## 第一章的文件

```
src/ch1/
  world.ts        地图（字符画 + LEGEND）、出口、NPC 站位、巡逻路线、角色 ID
  rules.ts        纯规则：移动、出口、跟谁说话触发哪个事件、自动触发、潜行、提示、侦探笔记
  brawl.ts        格子打架
  controller.ts   运行时：把规则、剧本和 React 连起来（打字机、选项、失败重来、自动存档）
  save.ts         第一章存档（schema 版本、校验）
  Ch1Screen.tsx   界面（HUD、口袋、商店、笔记、对话框）
  Ch1Map.tsx      地图绘制、角色小人、打击特效
  script/         剧本（演出数据）
    types.ts      物品 ItemId、说话人、剧情旗标 FlagKey、剧本步骤 Step、事件 ID Ch1EventId
    speakers.ts   台词简写：duck('smug', 'id') = 鸭子用 smug 表情说 id 这句
    balance.ts    价钱、报酬、时间余量等数值
    day1.ts  day2.ts  night.ts  kite.ts  day3.ts  epilogue.ts   各段剧情
    index.ts      把各段合成 CH1_SEQUENCES
  text/           台词表
    zh/*.ts       中文，按段分文件（ui、day1、day2、day3、grey）
    en/*.ts       英文，和 zh/ 同名文件一一对应
    index.ts      合成 ch1ZhCN / ch1En，t1() 按当前语言取句子
```

改台词改 `text/`；改顺序、说话人、表情、分支改 `script/`；改「什么时候触发」改 `rules.ts`。

## 常见改动

**改一句台词**：在 `text/zh/<段>.ts` 和 `text/en/<段>.ts` 里各改一处。

**加一句台词**：中英文两边都加同一个 id。只加中文，类型检查（`npm run typecheck`）会报英文缺句。

**加一个剧情事件**（一段对话 / 演出）：
1. 在 `script/types.ts` 的 `Ch1EventId` 里加 id。
2. 在对应那天的文件（如 `script/day2.ts`）的表里写这段 `Sequence`。漏写会被类型检查拦下；同一个 id 写进两个文件会被单元测试拦下。
3. 在 `rules.ts` 里决定什么时候触发它（跟谁说话 `baseNpcEvent`、点哪个物件 `objectEvent`、走到哪里 `autoTrigger`）。只写了剧本、没人触发，单元测试会报出来。
4. 如果要换背景音乐（对峙、兔妈妈），在 `src/audio/cues.ts` 里登记。

**加一条分支 / 一个选择**：
1. 需要记住选了什么，就在 `script/types.ts` 的 `FlagKey` 里加一个旗标（值一律是字符串）。
2. 剧本里用 `{ k: 'choice', options: [...] }` 给玩家选，用 `{ k: 'set', flag, value }` 记下来，之后用 `{ k: 'ifFlag', flag, eq, then, else }` 分岔。
3. 别的人物要对这个选择有反应，就在 `rules.ts` 里按旗标选不同事件。
4. 涉及橡果用 `{ k: 'acorns', delta }`，钱不够时用 `ifAcorns`；物品用 `give` / `take`（新物品先加进 `ItemId`、`save.ts` 的 `ITEMS`、台词表的 `item.<id>.name` / `.desc`）。
5. 在 `tests/unit/ch1.test.ts` 里加一个走这条分支的测试（照着已有的 `play()` / `act()` / `walk()` 写）。

**加一个 NPC（已有角色站到新地方）**：`world.ts` 的 `NpcPlacement['id']` 和 `NPCS` 各加一项；`rules.ts` 的 `npcVisible` 决定他哪天出现，`baseNpcEvent` 决定跟他说话触发什么。

**加一个新角色**：
1. 在 `src/characters.ts` 登记一次：占位 emoji、有哪些头像表情、默认表情、有没有地图行走图。资源路径、地图占位、对话头像都从这里读。
2. 把图放进 `public/assets/characters/<id>/portraits/<表情>.webp`（行走图在 `sprites/` 下，命名见 `src/characters.ts` 顶部）。头像原图放 `art_source/portraits/<id>/`，用 `tools/art/normalize_portraits.py` 处理（配置在 `tools/art/portrait_config.json`）。
3. 台词表加 `speaker.<id>`（中英文），`script/speakers.ts` 加一个台词简写。

单元测试会检查：登记的每个文件都真的存在、每个角色都有名字、每句台词用到的表情都有图。

**加一张地图 / 场景**：
1. `world.ts`：`Ch1SceneId` 加 id，写字符画（字符含义见 `LEGEND`），在 `CH1_MAPS` 里登记出口；新的地块或物件加进 `Ch1Tile` / `Ch1ObjectKind` 和 `LEGEND`。
2. 台词表 `ui.scene.<id>`（场景名）。
3. `src/scenery/ch1.ts` 决定新地块怎么画；`src/audio/cues.ts` 的 `ch1Cue` / `ch1Ambient` 决定音乐和环境音。
4. 新物件在 `Ch1Map.tsx` 的 `OBJECT_GLYPH` 里给个占位图标。

**改了存档里的结构**（地图大改、旗标含义变了）：把 `save.ts` 的 `VERSION` 加一，旧存档会被当作无效、从头开始。

## 测试替你拦住的事

- 类型检查：中文加句没加英文、事件 id 拼错、剧本里引用了不存在的台词 / 旗标 / 物品。
- `tests/unit/ch1-structure.test.ts`：同一事件或同一句台词写进两个文件；写了剧本却没人触发；写了台词却没用到。
- `tests/unit/ch1.test.ts`：整章各条路线能走通，台词表情有图，巡逻不走出地图，存档能读回。
- `tests/e2e/`：真浏览器里手机和桌面都能玩。

提交前跑 `npm run typecheck && npm test`；大改动再跑 `npm run test:e2e`。
