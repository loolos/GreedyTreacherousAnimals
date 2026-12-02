# 角色设计与美术素材规范 v0.2

## 范围
P0 仅设计兔妈妈与狼；本文是设计规范，不要求实现代码。其他角色以后按同一规范加入。

## 新角色清单
正式游戏美术仅两类：立绘表情包（portraits）与四方向地图移动素材（sprites）。角色设定文档为独立叙事资料，参考图及特殊动作不是必交资源。
- 固定英文 snake_case ID、显示名、物种、身份、性格、背景、关系、剧情作用、是否可操控。可控角色另记录个人主线、个人支线、通用任务参与条件及故事弧；NPC无需独立主线。
- 外貌锚点：毛色、耳朵、眼睛、体型、服装、配饰、色板；记录不可随意改变的特征。
- 全身参考图仅为辅助生成素材，按需制作，不作为角色验收门槛。
- 对话头像至少三张，通常 neutral、happy、angry；可按角色剧情替换后两种。重要角色按需扩充。标准表情不绑定临时道具。
- 地图站立图四张：north（背面）、south（正面）、west（左）、east（右）。
- 可选行走循环：每方向三帧 idle、step_left、step_right，共12帧（包含四张站立图）。播放顺序 idle、step_left、idle、step_right。
- 特殊动作和剧情插画仅按剧情需要制作，不是新角色必备项。

## 美术规范
复古欧洲童话水彩与墨线，统一比例、柔和自然色彩。地图采用轻微俯视视角。正式地图图像为透明 PNG，128×128 px，脚底中心锚点统一，保留耳朵和尾巴完整轮廓；不带文字、边框、地面背景或固定道具。头像采用统一构图和尺寸（建议512×512 WebP），参考原图保留。原始生成图可较大，最终导出时统一规格。四方向不得仅旋转正面图；非对称外貌不得随意镜像。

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
序章可操控角色；表面慈爱的母亲，经营虚构违禁胡萝卜生意，对威胁家庭者严厉。固定奶白毛色、缺口兔耳、酒红衣服、蓝色碎花围裙。已设计头像：neutral, smug, suspicious, surprised, furious, intimidating, sinister, scolding, dismissive, thinking, happy, worried, snarl。待制作四方向透明站立图；目标为每方向三帧，共12帧，首版可先用四张站立图。全身参考按需制作。特殊动作：采摘、持胡萝卜威胁。长期主角身份待定。

## P0 角色：wolf
序章 NPC，兔妈妈的顾客；外表凶狠但紧张、疲惫、畏惧兔妈妈。固定灰毛、红眼缘、旧棕外套、锈红围巾、肩带。已设计三种头像：menacing、fearful、wary（基础表情按剧情适配，wary 可暂作默认）。待制作四方向透明站立图；目标为每方向三帧，共12帧，首版可先用四张站立图。全身参考按需制作。特殊动作：敲门、惊恐退缩。名字及进一步背景待定。

## 验收与流程
1. 确认角色设定和外貌锚点，按需使用参考图，再生成两类正式素材。
2. 检查各方向服装、毛色、比例、非对称特征一致。
3. 切割并导出，检查透明度、尺寸、脚底锚点、文件命名。
4. 在角色文档登记实际文件及状态（待制作/参考/已验收），不把参考图当正式素材。
5. 打包并提交素材，更新索引；不因新增角色自动扩大游戏范围。
目前已设计头像的上传和解压状态未独立核验。最近的小兔子行走示意不是兔妈妈正式素材，且带背景，仅供风格参考。
