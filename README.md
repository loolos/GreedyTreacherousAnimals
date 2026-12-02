# GreedyTreacherousAnimals（GTA：贪婪而狡诈的动物）

> Small animals. Big crimes.

### ▶ [在线试玩序章「小兔子乖乖」](https://loolos.github.io/GreedyTreacherousAnimals/)

一款单人、俯视角、走格子的森林动物叙事 RPG：外表是温馨的水彩童话，内里是贪婪、背叛与黑色幽默。序章里，表面慈爱的兔妈妈收完胡萝卜回家，发现一只狼正堵在自家门口……

**当前状态**：序章可玩（手机、电脑浏览器均可，进度自动保存）；第一章「三只小猪的遗产」在设计中。

## 本地运行
需要 Node.js 22.12 或更高版本。
```bash
npm install
npm run dev        # http://localhost:5173/GreedyTreacherousAnimals/
npm test           # 单元测试
npm run test:e2e   # 浏览器测试（Playwright）
npm run build      # 构建到 dist/
```
推送到 `main` 后自动部署到 GitHub Pages。代码结构、测试与部署细节见 [GAME_DESIGN.md §11](docs/GAME_DESIGN.md#11-技术设计)。

## 文档
- [游戏设计（GAME_DESIGN.md）](docs/GAME_DESIGN.md)：范围、各章剧情、技术设计
- [序章剧本（PROLOGUE_SCRIPT.md）](docs/PROLOGUE_SCRIPT.md)：逐句对白、操作与界面
- [任务与差事（QUESTS_AND_JOBS.md）](docs/QUESTS_AND_JOBS.md)
- [角色与美术规范（CHARACTER_ASSET_SPEC.md）](docs/CHARACTER_ASSET_SPEC.md)
- [美术素材索引（ASSET_INDEX.md）](docs/ASSET_INDEX.md)：素材状态与目录
- [第一章美术需求（CH1_ART_REQUESTS.md）](docs/CH1_ART_REQUESTS.md)

## 素材署名
- 地图布景图块：[Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack)，作者 [Pixel-boy](https://pixel-boy.itch.io/) 与 AAA，CC0 1.0 许可（无需署名，在此致谢）。仓库只收录实际用到的图块，打包为 `public/assets/scenery/ninja_tiles.png`，由 `tools/art/build_scenery_atlas.py` 生成。
