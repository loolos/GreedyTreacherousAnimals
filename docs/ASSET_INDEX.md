# 美术素材索引 v0.1

本表为设计阶段的素材需求及制作状态清单。新增角色、地图、剧情时同步登记。正式素材不阻塞功能开发。仓库内实际文件已于 2026-12-01 核验（见下文“核验结果”与“导入记录”）。

状态：Missing 未生成；Placeholder 已在游戏使用占位；Draft 已生成待导入/验收；Ready 已导入并验收。P0 尚未实现游戏，故不将计划使用的占位标为 Placeholder。

| 资源ID（组） | 目标路径（相对 public/assets/） | 数量 | 状态 | 优先级 | 用途 |
|---|---|---:|---|---|---|
| rabbit_mother.portraits | characters/rabbit_mother/portraits/ | 13 | Draft（已导入，待作者验收） | P0 | 对话 |
| wolf.portraits | characters/wolf/portraits/ | 3 | Draft（已导入，待作者验收） | P0 | 对话 |
| rabbit_mother.sprites.idle | characters/rabbit_mother/sprites/ | 4 | Missing | P0 | 四方向站立 |
| wolf.sprites.idle | characters/wolf/sprites/ | 4 | Missing | P0 | 四方向站立 |
| rabbit_mother.sprites.walk | characters/rabbit_mother/sprites/ | 8 | Missing | P1 | 每方向两张迈步帧 |
| wolf.sprites.walk | characters/wolf/sprites/ | 8 | Missing | P1 | 每方向两张迈步帧 |
| prologue.rabbit_wolf_confrontation | story/prologue/rabbit_wolf_confrontation.webp | 1 | Draft（已导入，待作者验收） | P0 | 家门口对峙 |
| prologue.map | 待地图设计确定 | 待定 | Missing | P0 | 地形、房屋、田地及道路 |
| rabbit_mother.reference | characters/rabbit_mother/reference/ | 3 | 仅参考（非正式素材） | — | 生成辅助、风格参考 |
| wolf.reference | characters/wolf/reference/ | 1 | 仅参考（非正式素材） | — | 生成辅助、风格参考 |
| reference.sprites.rabbit_walk_concept | reference/sprites/rabbit_walk_concept.webp | 1 | 仅参考（非正式素材） | — | 行走风格参考 |

优先级 P0/P1 在本表表示美术批次建议，不是功能开发门槛。地图移动参考图已生成，但不是正式透明小人。参考图（reference）不计入正式素材，不得标为 Ready。

## 核验结果（2026-12-01）
使用 Python PIL 逐一打开 `public/assets/` 下全部 WebP 文件，均可正常解码；全部为 RGB 模式（无 Alpha 通道）。

### rabbit_mother.portraits（13 张，Draft）
| 文件 | 尺寸 | 模式 |
|---|---|---|
| portraits/neutral.webp | 384×341 | RGB |
| portraits/happy.webp | 384×341 | RGB |
| portraits/smug.webp | 384×341 | RGB |
| portraits/suspicious.webp | 384×341 | RGB |
| portraits/surprised.webp | 384×341 | RGB |
| portraits/thinking.webp | 384×341 | RGB |
| portraits/worried.webp | 384×341 | RGB |
| portraits/dismissive.webp | 384×341 | RGB |
| portraits/snarl.webp | 384×341 | RGB |
| portraits/furious.webp | 384×342 | RGB |
| portraits/intimidating.webp | 384×342 | RGB |
| portraits/scolding.webp | 384×342 | RGB |
| portraits/sinister.webp | 384×342 | RGB |

文件名与 [CHARACTER_ASSET_SPEC.md](CHARACTER_ASSET_SPEC.md) 所列 13 种表情一致。

### wolf.portraits（3 张，Draft）
| 文件 | 尺寸 | 模式 |
|---|---|---|
| portraits/menacing.webp | 724×724 | RGB |
| portraits/fearful.webp | 724×724 | RGB |
| portraits/wary.webp | 724×724 | RGB |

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

### 已知问题（未修改图片）
- 头像尺寸与规范不一致：规范建议统一 512×512 WebP；兔妈妈头像为 384×341/342（非正方形，且高度存在 1px 差异），狼头像为 724×724。两角色头像尺寸互不统一，最终导出时需按规范统一，本次未缩放或修改任何图片。
- 所有文件均为 RGB，无透明通道；对头像与 CG 不构成问题，但说明目前仓库中没有任何可用的透明地图小人。
- 两张小人/行走概念图均为不透明背景，行走示意的服装与兔妈妈设定不同，仅供风格参考。
- 参考图文件名为生成工具的截断描述（如 `a_detailed_illustration_sheet_a_3x4_grid_of_12_cl.webp`），可待作者决定是否重命名。
- 兔妈妈与狼的四方向透明站立图（共 8 张）及行走帧仍为 Missing。

## 下一批建议
先制作兔妈妈与狼的四方向站立图，共8张；如能保持一致性，再一次补齐16张迈步图。地图资源待地图设计明确后拆分登记。缺失表情及CG随剧本新增。

## 占位与批量交付
每个实际资源使用稳定ID（组条目在具体文件确定后拆分），记录预期路径、用途及状态。缺图使用通用头像、Emoji、色块、默认表情或文字场景描述。正式图按同一ID替换，不改剧情逻辑。批量生成后按角色与场景归档，统一导出并打包上传；核验解压路径、文件尺寸、透明度及一致性后更新状态。每次交付记录新增/替换清单，避免误覆盖已验收素材。

## 导入记录
### 2026-12-01 — 导入 GTA_assets_v2.zip
- 来源：仓库根目录 `GTA_assets_v2.zip`（取代旧包 `GTA_character_assets.zip`）。按原路径解压至 `public/assets/`，两个压缩包已从仓库删除。
- 新增：兔妈妈头像 13 张、狼头像 3 张、序章 CG 1 张、兔妈妈参考图 3 张、狼参考图 1 张、行走概念参考图 1 张、两个角色的 `character.md`。
- 与旧包差异：狼头像 afraid→fearful、nervous→wary（与规范命名一致）；新增 `story/prologue/rabbit_wolf_confrontation.webp` 与 `reference/sprites/rabbit_walk_concept.webp`。
- 素材包附带说明要点（原 ASSET_IMPORT_README.md，未保留在仓库根目录）：解压至仓库根目录并保留 `public/assets` 路径；覆盖前先检查现有文件；行走概念仅为参考，不是正式 sprite sheet（服装不同、背景不透明）；两角色最终透明四方向小人仍待制作；本包不含应用代码或部署改动。
- 核验：见上文“核验结果”。状态均为 Draft 或仅参考，待作者验收；未标记任何 Ready。
