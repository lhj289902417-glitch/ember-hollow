# Ember Hollow — verification log

Game: **Ember Hollow**, an original Canvas 2D top-down survival game.
Built 2026-12-01 in a fresh session started after the competition opened
(2026-11-30 22:00 SGT). Entry: `best-survival-game-20261130-2200`.

## What the game is

Wren, a hooded wanderer, survives in a seeded forest hollow:

- **Day (75 s):** chop trees, mine rocks and pick berry bushes (E or click,
  3 hits fells a tree/rock) to gather wood, stone and berries.
- **Dusk (8 s) / Night (45 s):** grey wolves spawn at the map edge and hunt
  the player. Campfire light pushes them back; wood walls block them and they
  chew through; the axe swing (click) drives them off. Beaten wolves drop
  meat and pelts.
- **Crafting (B, or hotbar 2/3/4):** Campfire (5 wood + 3 stone, heals nearby
  and repels wolves), Wood Wall (4 wood), Torch (2 wood). Placement follows
  the mouse with a ghost preview.
- **Hunger** drains constantly; eat berries/meat with Q. Starving drains
  health. Campfire heals. Rain comes and goes. WebAudio-synthesized sound
  effects only (chop, mine, pickup, growl, bite, build, dawn/dusk chimes),
  M to mute. Title, pause (P) and game-over (R to retry) screens.

## Files

- `main.ts` — hand-in program (Node 22 stdlib only, written for this entry)
- `vendor/makefun-game.ts` — kit copy, unchanged
- `game/index.html` + `game/src/` — `config.js`, `random.js`, `world.js`,
  `player.js`, `enemies.js`, `crafting.js`, `audio.js`, `input.js`,
  `render.js`, `hud.js`, `main.js` (11 modules, one job each)
- `screenshots/` — 4 JPEGs, all real headless-Chromium renders of the game
  (`shots.json` at the repo root records each shot's URL)
- `serve.ts` — local dev server only, not part of the entry

## Screenshots (1280×720, cover first)

| File | Size | Scene |
| --- | --- | --- |
| `1-day.jpg` | 70,270 B | Day: chopping a tree, full HUD, inventory counts |
| `2-night.jpg` | 77,881 B | Night: campfire + torch light pools, wall, 3 wolves with red eyes, moon |
| `3-build.jpg` | 95,649 B | Crafting panel open, wall/torch/campfire built, ghost wall preview |
| `4-dawn.jpg` | 80,342 B | Dawn day 2 in the rain: campfire, 3 walls, fleeing wolf, low health/hunger |

## Verification (all run 2026-12-01, before the 2026-12-02 06:00 SGT deadline)

- **Syntax:** `node --check` passes for all 11 game modules.
- **Play test:** served with `node serve.ts`, loaded in headless Chromium
  (`chrome-headless-shell`); title screen, all four staged scenes and the HUD
  render correctly (screenshots inspected visually).
- **Console:** headless run with `--enable-logging=stderr` shows no console
  errors, no failed requests (only unrelated dbus noise).
- **Network:** no `http(s):` URLs, `fetch`, `XMLHttpRequest`, `WebSocket`,
  `eval` or `new Function` anywhere in `game/`; all assets are local files
  or synthesized at runtime.
- **main.ts, two runs:** `MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and
  `.../out2 ...` produce byte-identical trees (`diff -r` clean).
- **Gate self-checks on `/tmp/out1`:**
  - `game_files`: 13 entries, 71,132 bytes (caps 993 / 48 MiB) — pass
  - `references`: no external references — pass
  - `screenshots`: 4 JPEGs, 1280×720, each ≤ 256 KiB — pass
  - `dossier_matches`: `buildDossier` rebuilt from `/tmp/out1` is byte for
    byte identical to the written `dossier.json` (506,947 bytes, cap 1.5 MiB)
    — pass

## Known limitations

- Sound effects need a user gesture to start the AudioContext (browser
  policy); the game starts silent in a headless screenshot and enables sound
  on the first click/keypress.
- Screenshots are staged scenes (`?shot=...&seed=7`): the game is fully
  playable without any query parameters; the staging only sets the opening
  state so each shot shows the game at its most complete.
- Not done here (by design, for the main agent): no GitHub repository was
  created, nothing was uploaded, and nothing was submitted.
