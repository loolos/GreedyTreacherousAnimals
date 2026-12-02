# GreedyTreacherousAnimals（GTA：贪婪而狡诈的动物）

> Small animals. Big crimes.

### ▶ [在线试玩序章「小兔子乖乖」](https://loolos.github.io/GreedyTreacherousAnimals/)

https://loolos.github.io/GreedyTreacherousAnimals/ ，手机和电脑浏览器都能玩，无需安装，进度自动保存在本机浏览器里。

## 这是什么游戏
一款单人、俯视角、走格子的森林动物叙事 RPG。世界外表是温馨的水彩童话，内里却充满贪婪、背叛与黑色幽默。玩家扮演拥有固定身份、动机与秘密的动物，沿着各自的故事探索森林。

游戏以序章「小兔子乖乖」开场：表面慈爱的兔妈妈在傍晚收完胡萝卜回家，却发现一只狼正堵在自家门口……她其实另有一门见不得光的生意。

## 当前状态
- **序章已可玩**（待作者验收）：田地与兔子家门前两个场景，三幕剧情，从开场一直玩到「未完待续」，几分钟就能通关。
- 地图图块和物品图标暂用占位，对话头像与剧情插画使用现有 Draft 素材。
- 第一章「三只小猪的遗产」（鸭子私家侦探主角）还在剧情和美术设计阶段，尚未开始实现，见 [GAME_DESIGN.md](docs/GAME_DESIGN.md) §17。

## 怎么玩
- **手机（竖屏优先）**：点击地面，兔妈妈会自动走过去；点击胡萝卜、稻草人等，她会走到旁边并交互。对话时点任意处继续。
- **电脑**：WASD / 方向键移动；E、空格或回车交互、继续对话；也可以用鼠标点击。Esc 打开菜单。
- 顶部是一条提示、篮子（点开看物品名称与说明）和菜单（菜单里有「重新开始」）。
- 每次收获、换场景、剧情推进时自动存档。开始画面的「继续」从存档恢复；「开始」或「重新开始」会清除存档。

## 本地运行
需要 Node.js 22.12 或更高版本（CI 使用 22）。
```bash
npm install
npm run dev        # 本地开发：http://localhost:5173/GreedyTreacherousAnimals/
npm test           # Vitest 单元测试（寻路、碰撞、剧情标记、物品改名、存档）
npm run test:e2e   # Playwright 端到端测试（Chromium）
npm run build      # 类型检查并构建到 dist/
```
首次运行端到端测试前执行 `npx playwright install chromium`。若无法下载浏览器，可用本机 Chrome / Chromium：
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome npm run test:e2e`。

## 代码结构
```
src/domain/       纯规则：格子、BFS 寻路、命令与剧情状态机（不依赖 React / DOM）
src/content/      地图（maps/）、序章剧本数据（script/）、文本表（text/zh-CN.ts）
src/ui/           React 界面与 GameController（输入、移动、过场、自动存档）
src/persistence/  版本化存档（schemaVersion、坏档检测）
src/assets/       资源解析：逻辑资源 ID → 文件路径，缺图回退为占位
tests/unit/       Vitest
tests/e2e/        Playwright
```
所有显示文本都在 `src/content/text/zh-CN.ts`，以稳定 ID 引用；改台词改这里，改顺序、说话人、表情改 `src/content/script/prologue.ts`。

## 部署
推送到 `main` 时，`.github/workflows/deploy.yml` 会先跑单元测试，再构建并通过 GitHub Actions 发布到 GitHub Pages：<https://loolos.github.io/GreedyTreacherousAnimals/>（Vite base 为 `/GreedyTreacherousAnimals/`）。仓库 **Settings → Pages → Source** 需保持为 **GitHub Actions**。

## 文档
- [游戏设计文档（GAME_DESIGN.md）](docs/GAME_DESIGN.md)：首版范围（当前里程碑以 §0A 序章为准，首版以 §0 为准）及远期愿景
- [角色设计与美术素材规范（CHARACTER_ASSET_SPEC.md）](docs/CHARACTER_ASSET_SPEC.md)
- [美术素材索引（ASSET_INDEX.md）](docs/ASSET_INDEX.md)：素材状态、核验结果与导入记录
- [序章剧本（PROLOGUE_SCRIPT.md）](docs/PROLOGUE_SCRIPT.md)：逐句对白、场景流程与实现范围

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
四方向地图小人（`characters/<id>/sprites/`）尚未制作，游戏中暂用占位。素材状态以 [ASSET_INDEX.md](docs/ASSET_INDEX.md) 为准。
