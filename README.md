# GreedyTreacherousAnimals（GTA：贪婪而狡诈的动物）

> Small animals. Big crimes.

一款单人、俯视角、走格子、回合制的森林动物叙事 RPG。世界外表是温馨的水彩童话，内里却充满贪婪、背叛与黑色幽默。玩家扮演拥有固定身份、动机与秘密的动物，沿其个人故事探索森林；首版是一个只有一张地图、一位主角的微型故事，以序章“小兔子乖乖”开场——表面慈爱的兔妈妈，其实另有一门见不得光的生意。

## 当前状态
**P0 设计阶段**：仅有设计文档与美术素材草稿，尚无任何应用代码、依赖或部署配置。后续里程碑需经作者确认后以独立 PR 推进。

## 文档
- [游戏设计文档（GAME_DESIGN.md）](docs/GAME_DESIGN.md)：首版范围（§0/§0A 为准）及远期愿景
- [角色设计与美术素材规范（CHARACTER_ASSET_SPEC.md）](docs/CHARACTER_ASSET_SPEC.md)
- [美术素材索引（ASSET_INDEX.md）](docs/ASSET_INDEX.md)：素材状态、核验结果与导入记录

## 素材目录
```
public/assets/
  characters/
    rabbit_mother/
      character.md
      portraits/      # 13 张表情头像（Draft）
      reference/      # 参考图，非正式素材
    wolf/
      character.md
      portraits/      # 3 张表情头像（Draft）
      reference/      # 参考图，非正式素材
  story/
    prologue/         # 序章剧情插画（Story CG，Draft）
  reference/
    sprites/          # 行走概念参考图，非正式素材
```
头像原图保存在 `art_source/portraits/<id>/`（不随游戏发布），统一导出脚本见 `tools/art/`（流程见 CHARACTER_ASSET_SPEC.md“素材统一化流程”）。
四方向地图小人（`characters/<id>/sprites/`）尚未制作。素材状态以 [ASSET_INDEX.md](docs/ASSET_INDEX.md) 为准。
