// Ember Hollow — the game itself: state machine, day/night clock, the main
// loop, and the staged scenes screenshots are taken from (?shot=...).
import { CONFIG, RECIPES } from './config.js';
import { createWorld, updateWorldFx } from './world.js';
import { createPlayer, updatePlayer, playerGather, playerSwingAxe, playerEat, playerHurt } from './player.js';
import { spawnNightWolves, updateWolves } from './enemies.js';
import { placeBuilding, updateBuildings, selectedRecipe } from './crafting.js';
import { createSoundBank } from './audio.js';
import { createInput, wasPressed } from './input.js';
import { drawWorld, createCamera, updateCamera } from './render.js';
import { drawHud, drawTitleScreen, drawGameOverScreen, drawPausedScreen } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const input = createInput(canvas);
const sfx = createSoundBank();

const game = {
  state: 'title',
  world: createWorld(seed),
  player: createPlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2),
  wolves: [],
  camera: createCamera(),
  clock: createClock(),
  toasts: [],
  craftOpen: false,
  input,
  lightCanvas: null,
  time: 0,
  nightSpawned: false,
  gameOverPlayed: false,
};

function createClock() {
  const day = CONFIG.dayLengthSeconds;
  const dusk = CONFIG.duskLengthSeconds;
  const night = CONFIG.nightLengthSeconds;
  return {
    day: 1,
    phase: 'day',
    timeInCycle: 0,
    cycleLength: day + dusk + night + dusk,
    dayLength: day,
    duskLength: dusk,
    nightLength: night,
    raining: false,
    rainTimer: 0,
  };
}

function addToast(text, color) {
  game.toasts.push({ text, color: color || '#ffe9a8', life: 3.2 });
  if (game.toasts.length > 3) game.toasts.shift();
}

function updateClock(dt) {
  const clock = game.clock;
  const { dayLength, duskLength, nightLength } = clock;
  clock.timeInCycle += dt;
  if (clock.timeInCycle >= clock.cycleLength) {
    clock.timeInCycle -= clock.cycleLength;
    clock.day += 1;
    game.player.daysSurvived = clock.day - 1;
    game.nightSpawned = false;
    addToast(`☀️ Day ${clock.day} dawns — the hollow is yours again`, '#ffe9a8');
    sfx.dawn();
  }
  const t = clock.timeInCycle;
  const nextPhase = t < dayLength ? 'day'
    : t < dayLength + duskLength ? 'dusk'
    : t < dayLength + duskLength + nightLength ? 'night' : 'dawn';
  if (nextPhase !== clock.phase) {
    clock.phase = nextPhase;
    if (nextPhase === 'dusk') {
      addToast('🌆 Dusk falls — wolves will come. Light a fire!', '#ffb08a');
      sfx.dusk();
    }
    if (nextPhase === 'night' && !game.nightSpawned) {
      game.nightSpawned = true;
      spawnNightWolves(game.wolves, game.world, game.player, clock.day);
      addToast('🐺 Wolves howl in the dark…', '#ff8f8f');
    }
  }
  // Weather: rare rain that comes and goes.
  if (clock.rainTimer > 0) {
    clock.rainTimer -= dt;
    if (clock.rainTimer <= 0) clock.raining = false;
  } else if (!clock.raining && Math.random() < CONFIG.rainChancePerSecond * dt) {
    clock.raining = true;
    clock.rainTimer = CONFIG.rainMinSeconds + Math.random() * (CONFIG.rainMaxSeconds - CONFIG.rainMinSeconds);
    addToast('🌧️ Rain sweeps over the hollow', '#bcd6f5');
  }
}

function handleKeys() {
  if (wasPressed(input, 'KeyM')) {
    const muted = sfx.toggleMute();
    addToast(muted ? '🔇 Sound off' : '🔊 Sound on');
  }
  if (game.state === 'title') return;
  if (wasPressed(input, 'KeyP')) {
    game.state = game.state === 'paused' ? 'playing' : 'paused';
    return;
  }
  if (game.state === 'gameover') {
    if (wasPressed(input, 'KeyR')) restartGame();
    return;
  }
  if (game.state !== 'playing') return;
  if (wasPressed(input, 'KeyB')) game.craftOpen = !game.craftOpen;
  if (wasPressed(input, 'KeyQ')) playerEat(game.player, game.world, sfx);
  if (wasPressed(input, 'KeyE')) playerGather(game.player, game.world, sfx);
  for (let i = 0; i <= RECIPES.length; i++) {
    if (wasPressed(input, `Digit${i + 1}`)) {
      game.player.selectedSlot = i;
      game.craftOpen = i > 0 ? game.craftOpen : false;
    }
  }
  if (input.consumeClick()) {
    const wx = input.mouseX + game.camera.x;
    const wy = input.mouseY + game.camera.y;
    if (selectedRecipe(game.player)) {
      placeBuilding(game.player, game.world, wx, wy, sfx);
    } else {
      const nodeNear = game.world.trees.concat(game.world.rocks, game.world.bushes)
        .some((n) => Math.hypot(n.x - game.player.x, n.y - game.player.y) < CONFIG.gatherRange + n.radius);
      if (nodeNear) playerGather(game.player, game.world, sfx);
      else playerSwingAxe(game.player, game.world, game.wolves, sfx);
    }
  }
}

function restartGame() {
  const fresh = createWorld(seed);
  game.world = fresh;
  game.player = createPlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);
  game.wolves = [];
  game.clock = createClock();
  game.toasts = [];
  game.craftOpen = false;
  game.nightSpawned = false;
  game.gameOverPlayed = false;
  game.state = 'playing';
  addToast('🌲 A new dawn in Ember Hollow — gather, build, survive', '#ffe9a8');
}

function update(dt) {
  handleKeys();
  if (game.state === 'title') {
    if (input.consumeClick() || wasPressed(input, 'Enter') || wasPressed(input, 'Space')) {
      game.state = 'playing';
      sfx.ensure();
      addToast('🌲 Gather wood, stone and berries before dark', '#ffe9a8');
    }
    return;
  }
  if (game.state !== 'playing') return;
  updateClock(dt);
  updatePlayer(game.player, input, game.world, game.clock, dt, sfx);
  game.wolves = updateWolves(game.wolves, game.world, game.player, game.clock.phase === 'night', dt, sfx, (amount) => {
    playerHurt(game.player, amount, game.world);
    game.camera.shake = 1;
  });
  updateBuildings(game.world, game.player, dt);
  updateWorldFx(game.world, dt);
  updateCamera(game.camera, game.player, dt);
  for (const toast of game.toasts) toast.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
  if (game.player.health <= 0) {
    game.state = 'gameover';
    if (!game.gameOverPlayed) {
      game.gameOverPlayed = true;
      sfx.gameOver();
    }
  }
}

function render() {
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  drawWorld(ctx, game, game.time);
  if (game.state !== 'title') drawHud(ctx, game);
  if (game.state === 'title') drawTitleScreen(ctx, game);
  if (game.state === 'paused') drawPausedScreen(ctx);
  if (game.state === 'gameover') drawGameOverScreen(ctx, game);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  game.time += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---- Screenshot staging: ?shot=day|night|build|dawn&seed=N -------------
// The game is fully playable without these; a shot only stages the opening
// scene so a screenshot shows the game at its most complete.
function stageShot() {
  if (!shot) return;
  game.state = 'playing';
  const p = game.player;
  if (shot === 'day') {
    game.clock.phase = 'day';
    game.clock.timeInCycle = CONFIG.dayLengthSeconds * 0.35;
    p.inventory = { wood: 6, stone: 4, berry: 5, meat: 0, pelt: 0 };
    p.selectedSlot = 0;
    p.gathered = 9;
    // Chop the tree nearest the middle of the hollow so it is on screen.
    const tree = game.world.trees.reduce((best, t) => {
      const d = Math.hypot(t.x - CONFIG.worldWidth / 2, t.y - CONFIG.worldHeight / 2);
      const bd = Math.hypot(best.x - CONFIG.worldWidth / 2, best.y - CONFIG.worldHeight / 2);
      return d < bd ? t : best;
    });
    p.x = tree.x - 62;
    p.y = tree.y + 44;
    p.swingTimer = 0.2;
    addToast('🌲 Chopping wood — 3 hits fells a tree', '#ffe9a8');
  } else if (shot === 'night') {
    game.clock.phase = 'night';
    game.clock.timeInCycle = CONFIG.dayLengthSeconds + CONFIG.duskLengthSeconds + 6;
    game.clock.day = 1;
    p.inventory = { wood: 12, stone: 8, berry: 4, meat: 1, pelt: 2 };
    p.health = 82;
    p.hunger = 64;
    p.wolvesBeaten = 2;
    p.gathered = 18;
    game.world.buildings.push({ kind: 'campfire', x: p.x + 130, y: p.y - 40, health: 9999, flame: 0.5 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 90, y: p.y - 110, health: 92, flame: 0 });
    game.world.buildings.push({ kind: 'torch', x: p.x - 150, y: p.y + 60, health: 9999, flame: 1.2 });
    for (let i = 0; i < 3; i++) {
      const angle = -0.6 + i * 0.7;
      game.wolves.push({
        x: p.x + Math.cos(angle) * (300 + i * 60), y: p.y + Math.sin(angle) * (260 + i * 40),
        radius: 20, health: CONFIG.wolfHealth - i * 12, state: 'hunt',
        attackTimer: 0, hurtTimer: i === 1 ? 0.2 : 0, knockX: 0, knockY: 0,
        runPhase: i * 2, growlTimer: 3, targetWall: null,
      });
    }
    addToast('🐺 Wolves hunt tonight — stay by the fire!', '#ff8f8f');
  } else if (shot === 'build') {
    game.clock.phase = 'day';
    game.clock.timeInCycle = CONFIG.dayLengthSeconds * 0.55;
    game.clock.day = 2;
    p.inventory = { wood: 18, stone: 12, berry: 7, meat: 2, pelt: 3 };
    p.selectedSlot = 2;
    p.gathered = 24;
    game.craftOpen = true;
    game.world.buildings.push({ kind: 'campfire', x: p.x + 280, y: p.y + 60, health: 9999, flame: 0.8 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 120, y: p.y - 40, health: 120, flame: 0 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 120, y: p.y + 40, health: 120, flame: 0 });
    game.world.buildings.push({ kind: 'torch', x: p.x + 160, y: p.y + 80, health: 9999, flame: 2.0 });
    input.mouseX = CONFIG.viewWidth / 2 + 340;
    input.mouseY = CONFIG.viewHeight / 2 + 130;
    addToast('🔨 Pick a build with 2 / 3 / 4, then click to place it', '#ffe9a8');
  } else if (shot === 'dawn') {
    game.clock.phase = 'dawn';
    game.clock.timeInCycle = CONFIG.dayLengthSeconds + CONFIG.duskLengthSeconds + CONFIG.nightLengthSeconds + 2;
    game.clock.day = 2;
    game.clock.raining = true;
    game.clock.rainTimer = 20;
    p.inventory = { wood: 9, stone: 6, berry: 3, meat: 2, pelt: 4 };
    p.health = 68;
    p.hunger = 41;
    p.wolvesBeaten = 5;
    p.gathered = 31;
    game.world.buildings.push({ kind: 'campfire', x: p.x + 120, y: p.y - 60, health: 9999, flame: 1.5 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 110, y: p.y - 90, health: 64, flame: 0 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 110, y: p.y + 10, health: 120, flame: 0 });
    game.world.buildings.push({ kind: 'wall', x: p.x - 110, y: p.y + 110, health: 120, flame: 0 });
    game.wolves.push({
      x: p.x + 260, y: p.y + 150, radius: 20, health: 26, state: 'flee',
      attackTimer: 0, hurtTimer: 0.2, knockX: 0, knockY: 0,
      runPhase: 1, growlTimer: 4, targetWall: null,
    });
    addToast('☀️ Day 2 dawns — you survived the night!', '#ffe9a8');
  }
  updateCamera(game.camera, p, 1);
}

stageShot();
requestAnimationFrame(frame);
