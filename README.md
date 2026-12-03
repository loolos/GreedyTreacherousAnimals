# Greedy Treacherous Animals (GTA)

> Small animals. Big crimes.

### ▶ [Play it in your browser](https://loolos.github.io/GreedyTreacherousAnimals/)

A single-player, top-down, grid-based story RPG about forest animals: a cozy watercolor fairy tale on the outside, greed, betrayal and dark comedy on the inside. In the prologue, the seemingly loving Judy (Mama Rabbit) comes home from the carrot harvest to find a wolf at her front door…

**Status:** the prologue “Little Bunnies, Open the Door” and all of Chapter 1, “Who’s Afraid of the Big Bad Wolf?”, are playable on phones and desktop browsers. Progress saves automatically.

**Languages:** English (default), Simplified Chinese and Traditional Chinese. The 🌐 button on the title screen or in the in-game menu cycles through them; the choice is remembered.

## Running locally
Requires Node.js 22.12 or newer.
```bash
npm install
npm run dev        # http://localhost:5173/GreedyTreacherousAnimals/
npm test           # unit tests
npm run test:e2e   # browser tests (Playwright)
npm run build      # build to dist/
```
Pushing to `main` deploys to GitHub Pages automatically. For code layout, tests and deployment details, see [GAME_DESIGN.md §11](docs/GAME_DESIGN.md#11-技术设计).

## Text and translations
All on-screen text lives in text tables keyed by stable ids; nothing is hard-coded in components.
- Prologue and shared UI: `src/content/text/zh-CN.ts` and `src/content/text/en.ts`
- Chapter 1: `src/ch1/text/zh/` (Chinese) and `src/ch1/text/en/` (English), one file per part of the chapter with the same name in both folders
- Language state: `src/i18n/lang.ts` (`t()` / `t1()` look lines up in the current language)

The English tables are typed against the Chinese ones, so adding a Chinese line without its English counterpart fails the type check. The Traditional Chinese tables (`src/content/text/zh-TW.ts`, `src/ch1/text/zh-TW.ts`) are generated from the Simplified ones with OpenCC (Taiwan wording): after changing Chinese text run `npm run i18n:tw`; the unit tests fail if they are out of date. Hand fixes for the conversion go in `src/i18n/zhTW.overrides.ts`. Characters have English names in the English version: Judy (兔妈妈), Lupo the wolf (狼), Drake the duck detective (鸭子), Hector, Barnaby and Percy Hogg (猪老大, 猪老二, 猪老三), and so on; the full list is at the top of `src/ch1/text/index.ts`.

## Documents
The design documents are written in Chinese.
- [How to add content (EXTENDING.md)](docs/EXTENDING.md): where to put a new line, event, branch, character or map, and what the tests check
- [Game design (GAME_DESIGN.md)](docs/GAME_DESIGN.md): scope, story of each chapter, technical design
- [Prologue script (PROLOGUE_SCRIPT.md)](docs/PROLOGUE_SCRIPT.md): every line, controls and UI
- [Quests and jobs (QUESTS_AND_JOBS.md)](docs/QUESTS_AND_JOBS.md)
- [Character and art spec (CHARACTER_ASSET_SPEC.md)](docs/CHARACTER_ASSET_SPEC.md)
- [Asset index (ASSET_INDEX.md)](docs/ASSET_INDEX.md): asset status and folders
- [Character voices (CHARACTER_VOICES.md)](docs/CHARACTER_VOICES.md)
- [Chapter 1 art still needed (CH1_ART_REQUESTS.md)](docs/CH1_ART_REQUESTS.md)
- [Chapter 1 art already done (CH1_ART_DONE.md)](docs/CH1_ART_DONE.md)

## Credits
- Map scenery tiles: [Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by [Pixel-boy](https://pixel-boy.itch.io/) and AAA, licensed CC0 1.0 (no attribution required; thanks anyway). The repo only includes the tiles actually used, packed into `public/assets/scenery/ninja_tiles.png` by `tools/art/build_scenery_atlas.py`.
- Extra background tracks (`public/assets/music/na-*.mp3`) and ambience (`public/assets/ambient/`): also from the Ninja Adventure Asset Pack, CC0 1.0. Sources listed in `public/assets/music/CREDITS.txt`.
