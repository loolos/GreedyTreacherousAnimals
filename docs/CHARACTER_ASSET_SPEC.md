# 角色设计与美术素材规范 v0.5

0.5 变更（2026-12-01）：更新序章 CG 与头像现状（已导入、512×512，Draft）；补充小兔子不做素材；占位工作流改为引用 GAME_DESIGN §10A。

## 范围
P0 仅设计兔妈妈与狼；本文是设计规范，不要求实现代码。其他角色以后按同一规范加入；第一章角色（鸭子侦探、室友、三只小猪及狼的补充表情）的具体需求见 [CH1_ART_REQUESTS.md](CH1_ART_REQUESTS.md)。序章中的三只小兔子只在屋里出声，不出场，不需要任何头像或地图素材（见 [PROLOGUE_SCRIPT.md](PROLOGUE_SCRIPT.md)）。

## 新角色清单
常规角色美术仅两类：立绘表情包（portraits）与四方向地图移动素材（sprites）。角色设定文档为独立叙事资料，参考图及特殊动作不是必交资源。
- 固定英文 snake_case ID、显示名、物种、身份、性格、背景、关系、剧情作用、是否可操控。可控角色另记录个人主线、个人支线、通用任务参与条件及故事弧；NPC无需独立主线。
- 外貌锚点：毛色、耳朵、眼睛、体型、服装、配饰、色板；记录不可随意改变的特征。
- 全身参考图仅为辅助生成素材，按需制作，不作为角色验收门槛。
- 对话头像至少三张，通常 neutral、happy、angry；可按角色剧情替换后两种。重要角色按需扩充。标准表情不绑定临时道具。
- 地图站立图四张：north（背面）、south（正面）、west（左）、east（右）。
- 可选行走循环：每方向三帧 idle、step_left、step_right，共12帧（包含四张站立图）。播放顺序 idle、step_left、idle、step_right。
- 特殊动作和剧情插画仅按剧情需要制作，不是新角色必备项。

## 美术规范
复古欧洲童话水彩与墨线，统一比例、柔和自然色彩。地图采用轻微俯视视角。正式地图图像为透明 PNG，128×128 px，脚底中心锚点统一，保留耳朵和尾巴完整轮廓；不带文字、边框、地面背景或固定道具。头像采用统一构图和尺寸（512×512 WebP，现有头像已按此统一，见下文“素材统一化流程”），参考原图保留在 `art_source/`。原始生成图可较大，最终导出时统一规格。四方向不得仅旋转正面图；非对称外貌不得随意镜像。

## 建议目录
```
public/assets/characters/<character_id>/
  character.md
  reference/full_body.png
  portraits/neutral.webp
  portraits/happy.webp
  portraits/angry.webp
  sprites/north_idle.png
  sprites/south_idle.png
  sprites/west_idle.png
  sprites/east_idle.png
  sprites/<direction>_step_left.png
  sprites/<direction>_step_right.png
  actions/
```
此为目标结构，不代表文件已经存在；现有素材包暂不改动。

## P0 角色：rabbit_mother
序章可操控角色；表面慈爱的母亲，经营虚构违禁胡萝卜生意，对威胁家庭者严厉。固定奶白毛色、缺口兔耳、酒红衣服、蓝色碎花围裙。已有 512×512 头像（Draft）：neutral, smug, suspicious, surprised, furious, intimidating, sinister, scolding, dismissive, thinking, happy, worried, snarl。待制作四方向透明站立图；目标为每方向三帧，共12帧，首版可先用四张站立图。全身参考按需制作。特殊动作：采摘、持胡萝卜威胁。是否为长期/第一章主角待定。

## P0 角色：wolf
序章 NPC，兔妈妈的顾客；外表凶狠但紧张、疲惫、畏惧兔妈妈。固定灰毛、红眼缘、旧棕外套、锈红围巾、肩带。已有三种 512×512 头像（Draft）：menacing、fearful、wary（基础表情按剧情适配，wary 可暂作默认）。待制作四方向透明站立图；目标为每方向三帧，共12帧，首版可先用四张站立图。全身参考按需制作。特殊动作：敲门、惊恐退缩。名字及进一步背景待定。

## 验收与流程
1. 确认角色设定和外貌锚点，按需使用参考图，再生成两类正式素材。
2. 检查各方向服装、毛色、比例、非对称特征一致。
3. 切割并导出，检查透明度、尺寸、脚底锚点、文件命名。
4. 在角色文档登记实际文件及状态（待制作/参考/已验收），不把参考图当正式素材。
5. 打包并提交素材，更新索引；不因新增角色自动扩大游戏范围。
现有头像与 CG 已导入并核验可解码（Draft，待作者验收），详见 [ASSET_INDEX.md](ASSET_INDEX.md)。小兔子行走示意（`reference/sprites/rabbit_walk_concept.webp`）不是兔妈妈正式素材，且带背景，仅供风格参考。

## 素材统一化流程（头像）
新一批头像尺寸、边框或构图不一致时，用脚本统一导出，不手工逐张修改。需要 Python 3 与 Pillow（`pip install Pillow`）。
1. 原图放入 `art_source/portraits/<character_id>/`，文件名即最终表情名（如 `neutral.webp`）。该目录在 `public/` 之外，原图保留但不随游戏发布；替换原图前先确认不覆盖已验收素材。
2. 在 `tools/art/portrait_config.json` 的 `characters` 下为新角色添加条目（不加则用默认：去边框后居中裁成最大正方形）。可调 `focus`（裁切中心，0–1）、`scale`（正方形占短边比例）、`inset`（去边框后再内缩，去掉圆角）；个别图片可在 `files.<文件名>` 下单独覆盖。
3. 先预览：`python3 tools/art/normalize_portraits.py --character <character_id> --dry-run --contact-sheet /tmp/portraits.png`，查看前后对照图，确认眼睛、嘴部及缺口兔耳等外貌锚点未被裁掉，且与已有角色头部比例接近。
4. 正式导出：去掉 `--dry-run` 再运行。脚本自动去除外圈纯色/纸张边框，裁成正方形，LANCZOS 缩放为 512×512，导出 WebP（quality 90）到 `public/assets/characters/<character_id>/portraits/`，文件名不变。报告中标注 `UPSCALE` 的图片为放大导出，清晰度有限，应在索引中注明，并优先向作者索取更大原图。
5. 在 [ASSET_INDEX.md](ASSET_INDEX.md) 更新尺寸、原图尺寸及导入记录；状态仍为 Draft，待作者验收后再标 Ready。

## 特殊剧情插画（Story CG）
独立于角色素材，按剧情事件组织，用于关键情节和多个角色互动。普通对话仍使用立绘，地图仍使用四方向小人。CG保持角色外貌、服装及水彩墨线风格一致；建议16:9横图，无内嵌对白文字，可在同一张图上播放多轮对白。建议路径 public/assets/story/<chapter_id>/<scene_id>.webp。剧情触发时显示，结束后返回地图。首版建议1–3张，非每角色必备资源。序章兔妈妈威胁狼的 CG 已导入：`story/prologue/rabbit_wolf_confrontation.webp`（1672×941，Draft，待作者验收）。

## 占位素材与独立美术工作流
见 [GAME_DESIGN.md §10A](GAME_DESIGN.md#10a-占位素材与独立美术工作流)。


## 生成原图与批量交付补充规范（2026-12-01）
- 每个新角色原则上只生成两组正式素材原图：一张表情包（包含该角色全部所需表情，浅色纸张背景），一张行走素材组合图（四方向 × 三帧，纯黑背景）。同类素材在规则网格中排列，留足切割间距，不混排头像和小人，不重复生成已有表情。仅当质量不合格时针对缺陷补图；已有角色只补缺失素材。全身三视图仅按需生成，不是必交项。
- 行走素材组合图固定为 4 行 × 3 列，行序 south（正面）、north（背面）、west（朝画面左）、east（朝画面右），列序 idle、step_left、step_right。验收时逐行检查朝向，禁止两行同向或用不对称角色的镜像代替另一方向。地图小人生成原图统一使用纯黑背景（#000000），无纹理、地面、投影、光晕或文字；完整保留帽子、耳朵、尾巴及脚，轮廓清晰，避免深色服饰与背景融合。轻微俯视，四方向和各帧比例、脚底锚点一致。
- 表情包采用等尺寸规则网格，记录每格对应的表情文件名；优先使用能保证最终头像清晰度的原图尺寸。后处理按格切割，头像导出 512×512 WebP。行走图按格切割后抠除黑色背景，保留角色内部深色细节与抗锯齿边缘，检查透明度，再导出 128×128 透明 PNG；纯黑背景仅为生成原图要求，并非最终游戏素材要求。
- 保留高分辨率原图（地图小人存于 `art_source/sprites/<character_id>/`，头像沿用 `art_source/portraits/<character_id>/`），正式文件按既有命名与目录交付。按批次打包 ZIP，包含原图、正式素材、参考图和角色说明，保留仓库相对路径，便于上传与导入。
