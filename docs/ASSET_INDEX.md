# 美术素材索引 v0.1

本表为设计阶段的素材需求及制作状态清单，不代表仓库实际文件已经核验。新增角色、地图、剧情时同步登记。正式素材不阻塞功能开发。

状态：Missing 未生成；Placeholder 已在游戏使用占位；Draft 已生成待导入/验收；Ready 已导入并验收。P0 尚未实现游戏，故不将计划使用的占位标为 Placeholder。

| 资源ID（组） | 目标路径（相对 public/assets/） | 数量 | 状态 | 优先级 | 用途 |
|---|---|---:|---|---|---|
| rabbit_mother.portraits | characters/rabbit_mother/portraits/ | 13 | Draft | P0 | 对话 |
| wolf.portraits | characters/wolf/portraits/ | 3 | Draft | P0 | 对话 |
| rabbit_mother.sprites.idle | characters/rabbit_mother/sprites/ | 4 | Missing | P0 | 四方向站立 |
| wolf.sprites.idle | characters/wolf/sprites/ | 4 | Missing | P0 | 四方向站立 |
| rabbit_mother.sprites.walk | characters/rabbit_mother/sprites/ | 8 | Missing | P1 | 每方向两张迈步帧 |
| wolf.sprites.walk | characters/wolf/sprites/ | 8 | Missing | P1 | 每方向两张迈步帧 |
| prologue.rabbit_wolf_confrontation | story/prologue/rabbit_wolf_confrontation.webp | 1 | Draft | P0 | 家门口对峙 |
| prologue.map | 待地图设计确定 | 待定 | Missing | P0 | 地形、房屋、田地及道路 |

优先级 P0/P1 在本表表示美术批次建议，不是功能开发门槛。地图移动参考图已生成，但不是正式透明小人。头像与CG已生成，压缩包实际上传、解压及导入状态尚未核验。

## 下一批建议
先制作兔妈妈与狼的四方向站立图，共8张；如能保持一致性，再一次补齐16张迈步图。地图资源待地图设计明确后拆分登记。缺失表情及CG随剧本新增。

## 占位与批量交付
每个实际资源使用稳定ID（组条目在具体文件确定后拆分），记录预期路径、用途及状态。缺图使用通用头像、Emoji、色块、默认表情或文字场景描述。正式图按同一ID替换，不改剧情逻辑。批量生成后按角色与场景归档，统一导出并打包上传；核验解压路径、文件尺寸、透明度及一致性后更新状态。每次交付记录新增/替换清单，避免误覆盖已验收素材。
