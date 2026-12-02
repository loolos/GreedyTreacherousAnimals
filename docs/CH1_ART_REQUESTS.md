# 第一章美术需求：还没做的

版本：0.1（2026-12-01）
状态：只列**还没做的**素材；已经交付的见 [CH1_ART_DONE.md](CH1_ART_DONE.md)（2026-12-02 拆分）。本文供美术生成方（人或 AI）直接阅读并生成素材；生成后由作者上传，再按「交付与验收」导入。外貌锚点为建议值，作者可直接改本文后再交给生成方。

剧情背景见 [GAME_DESIGN.md §17](GAME_DESIGN.md#17-第一章三只小猪的遗产剧情方案)。通用规格以 [CHARACTER_ASSET_SPEC.md](CHARACTER_ASSET_SPEC.md) 为准，本文只列出本章各角色的具体需求。

## 1. 通用规格（所有角色相同）

**画风**：复古欧洲童话水彩与墨线，柔和自然色彩，与已有兔妈妈、狼的头像保持同一风格和头身比例。风格参考：`public/assets/characters/rabbit_mother/portraits/`、`public/assets/characters/wolf/portraits/`、`public/assets/story/prologue/rabbit_wolf_confrontation.webp`。

**每个角色交付两类素材：**

| 类别 | 规格 | 每角色数量 |
|---|---|---|
| 对话头像 portraits | 512×512 WebP，胸像，正面或微侧，构图与已有头像一致（头部大小、留白相近）；纯色或浅纸色背景，不带文字和边框 | 见各角色表 |
| 地图小人 sprites | 128×128 透明 PNG；轻微俯视视角；全身，脚底中心对齐画布底部中央的同一锚点；耳朵、尾巴、帽子轮廓完整不出框；不带地面、阴影以外的背景、文字或道具 | 12 张 |

**地图小人 12 张**：四个方向 × 三帧。

| 方向 | 含义 | 文件 |
|---|---|---|
| south | 正面（朝向镜头） | `south_idle.png`、`south_step_left.png`、`south_step_right.png` |
| north | 背面 | `north_idle.png`、`north_step_left.png`、`north_step_right.png` |
| west | 面朝画面左侧 | `west_idle.png`、`west_step_left.png`、`west_step_right.png` |
| east | 面朝画面右侧 | `east_idle.png`、`east_step_left.png`、`east_step_right.png` |

- idle 为站立；step_left 为迈左脚，step_right 为迈右脚。游戏按 idle → step_left → idle → step_right 循环播放，所以三帧的身高、位置、比例必须一致，只有腿脚和少量身体摆动不同。
- 四个方向必须分别绘制，不得只旋转正面图。外貌不对称的角色（如本文中的缺口、补丁、斜戴的帽子）不得把 west 直接镜像成 east。
- 优先级：先交 4 张 idle（游戏可先用站立图平滑移动），再补 8 张 step。

**建议做法**：每个角色直接生成一张完整表情包和一张行走素材组合图；全身三视图（正、侧、背）仅在需要确定外貌时生成，放 `reference/full_body.png`，不算正式素材。

**目录**（`<id>` 为下文的角色 ID）：
```
public/assets/characters/<id>/
  character.md          角色外貌锚点 + 实际文件清单（参照 wolf/character.md）
  reference/full_body.png
  portraits/<表情>.webp
  sprites/<方向>_<帧>.png
```
头像原图（未统一尺寸前）放 `art_source/portraits/<id>/`，用 `tools/art/normalize_portraits.py` 统一导出为 512×512，流程见 CHARACTER_ASSET_SPEC「素材统一化流程」。

## 2. 待做的角色素材


### 2.6 狼 `wolf`（补充表情，可选）
已有头像 menacing、fearful、wary、nervous、stunned、gleeful。还缺下面这张（stunned、gleeful 已交付，见 [CH1_ART_DONE.md](CH1_ART_DONE.md)），外貌须与现有头像一致（灰毛、红眼缘、旧棕外套、锈红围巾）：

| 文件 | 表情 | 用途 |
|---|---|---|
| furious.webp | 暴怒 | 吹房子、被嘲笑 |

狼的地图小人沿用序章需求（ASSET_INDEX 中 `wolf.sprites.*`），本章不另提。

## 3. 待做汇总

| 角色 ID | 头像 | 地图小人 | 合计 |
|---|---:|---:|---:|
| wolf（补充，可选） | 1（furious） | 0 | 1 |
| **合计** | **1** | **0** | **1** |

地图图块、更多剧情插画待编剧和地图设计后再补需求。素材交付后，把对应条目从本文移到 [CH1_ART_DONE.md](CH1_ART_DONE.md)。

## 4. 交付与验收
1. 生成方按第 1 节目录和文件名交付；可先交头像和 4 张 idle，step 帧后补。
2. 每个角色附 `character.md`：外貌锚点（若与本文不同，写明实际采用的）、实际文件清单。
3. 作者上传后，导入方核验：尺寸、透明度、脚底锚点一致、四方向外貌一致、文件名正确，并跑头像统一化脚本。
4. 在 [ASSET_INDEX.md](ASSET_INDEX.md) 更新状态：导入后为 Draft，作者验收后改为 Ready。
5. 检查三兄弟并排时：老大与两个弟弟的差异一眼可见；老二、老三之间靠服装区分清楚。室友与鸭子侦探并排时：像两只鸭子，但室友明显「哪里不太对」。

## 生成原图与批量交付补充规范（2026-12-01）
- 每个新角色原则上只生成两组正式素材原图：一张表情包（包含该角色全部所需表情，浅色纸张背景），一张行走素材组合图（四方向 × 三帧，纯黑背景）。同类素材在规则网格中排列，留足切割间距，不混排头像和小人，不重复生成已有表情。仅当质量不合格时针对缺陷补图；已有角色只补缺失素材。全身三视图仅按需生成，不是必交项。
- 行走素材组合图固定为 4 行 × 3 列，行序 south（正面）、north（背面）、west（朝画面左）、east（朝画面右），列序 idle、step_left、step_right。验收时逐行检查朝向，禁止两行同向或用不对称角色的镜像代替另一方向。地图小人生成原图统一使用纯黑背景（#000000），无纹理、地面、投影、光晕或文字；完整保留帽子、耳朵、尾巴及脚，轮廓清晰，避免深色服饰与背景融合。轻微俯视，四方向和各帧比例、脚底锚点一致。
- 表情包采用等尺寸规则网格，记录每格对应的表情文件名；优先使用能保证最终头像清晰度的原图尺寸。后处理按格切割，头像导出 512×512 WebP。行走图按格切割后抠除黑色背景，保留角色内部深色细节与抗锯齿边缘，检查透明度，再导出 128×128 透明 PNG；纯黑背景仅为生成原图要求，并非最终游戏素材要求。
- 保留高分辨率原图（地图小人存于 `art_source/sprites/<character_id>/`，头像沿用 `art_source/portraits/<character_id>/`），正式文件按既有命名与目录交付。按批次打包 ZIP，包含原图、正式素材、参考图和角色说明，保留仓库相对路径，便于上传与导入。
