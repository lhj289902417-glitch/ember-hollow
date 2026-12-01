// Ember Hollow — the player: Wren, a wanderer with an axe, a satchel and
// a growling stomach. Movement, gathering, eating and the axe swing live here.
import { CONFIG, ITEM_NAMES } from './config.js';
import { nearestResource, removeResource, addDrop, addFloater, burstParticles } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    radius: CONFIG.playerRadius,
    facing: 1,
    moving: false,
    walkPhase: 0,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    inventory: { wood: 0, stone: 0, berry: 0, meat: 0, pelt: 0 },
    selectedSlot: 0,
    swingTimer: 0,
    swingCooldown: 0,
    hurtTimer: 0,
    eatCooldown: 0,
    gathered: 0,
    wolvesBeaten: 0,
    daysSurvived: 0,
  };
}

export function updatePlayer(player, input, world, clock, dt, sfx) {
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (player.moving) {
    mx /= len;
    my /= len;
    const speed = CONFIG.playerSpeed * (clock.raining ? 0.94 : 1);
    const nx = player.x + mx * speed * dt;
    const ny = player.y + my * speed * dt;
    if (!hitsObstacle(world, nx, player.y, player.radius)) player.x = nx;
    if (!hitsObstacle(world, player.x, ny, player.radius)) player.y = ny;
    player.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, player.x));
    player.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, player.y));
    player.facing = mx !== 0 ? Math.sign(mx) : player.facing;
    player.walkPhase += dt * 11;
  }

  player.hunger = Math.max(0, player.hunger - CONFIG.hungerDrainPerSecond * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - CONFIG.starveDamagePerSecond * dt);
  }
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  player.eatCooldown = Math.max(0, player.eatCooldown - dt);

  // Pick up drops by walking over them.
  for (const drop of [...world.drops]) {
    if (Math.hypot(drop.x - player.x, drop.y - player.y) < player.radius + 18) {
      player.inventory[drop.item] = (player.inventory[drop.item] || 0) + drop.amount;
      addFloater(world, player.x, player.y - 30, `+${drop.amount} ${ITEM_NAMES[drop.item]}`, '#ffe9a8');
      sfx.pickup();
      world.drops.splice(world.drops.indexOf(drop), 1);
    }
  }
}

function hitsObstacle(world, x, y, radius) {
  for (const node of [...world.trees, ...world.rocks]) {
    if (Math.hypot(node.x - x, node.y - y) < node.radius * 0.8 + radius * 0.7) return true;
  }
  for (const b of world.buildings) {
    if (b.kind === 'wall' && Math.abs(x - b.x) < 34 && Math.abs(y - b.y) < 34) return true;
    if (b.kind === 'campfire' && Math.hypot(x - b.x, y - b.y) < 30) return true;
  }
  if (Math.hypot(x - world.pond.x, y - world.pond.y) < world.pond.radius - 6) return true;
  return false;
}

export function playerGather(player, world, sfx) {
  const node = nearestResource(world, player.x, player.y, CONFIG.gatherRange);
  if (!node || player.swingCooldown > 0) return false;
  player.swingTimer = CONFIG.axeSwingSeconds;
  player.swingCooldown = CONFIG.axeSwingSeconds + 0.08;
  node.hitsLeft -= 1;
  const colors = { tree: '#c98f4e', rock: '#b9bec6', bush: '#d94f6a' };
  burstParticles(world, node.x, node.y - 10, colors[node.kind], 8, 120);
  if (node.kind === 'tree') sfx.chop();
  if (node.kind === 'rock') sfx.mine();
  if (node.kind === 'bush') sfx.pickup();
  if (node.hitsLeft <= 0) {
    if (node.kind === 'tree') {
      addDrop(world, node.x, node.y + 14, 'wood', 3);
      addFloater(world, node.x, node.y - 34, '+3 Wood', '#ffd28a');
      burstParticles(world, node.x, node.y, '#8a5a2e', 16, 160);
      sfx.treeFall();
    } else if (node.kind === 'rock') {
      addDrop(world, node.x, node.y + 14, 'stone', 3);
      addFloater(world, node.x, node.y - 34, '+3 Stone', '#dfe3e8');
      burstParticles(world, node.x, node.y, '#9aa0a8', 16, 160);
      sfx.treeFall();
    } else {
      player.inventory.berry += node.berries;
      player.gathered += node.berries;
      addFloater(world, node.x, node.y - 34, `+${node.berries} Berries`, '#ff9db1');
      burstParticles(world, node.x, node.y, '#d94f6a', 10, 110);
    }
    removeResource(world, node);
    player.gathered += 1;
  }
  return true;
}

export function playerSwingAxe(player, world, wolves, sfx) {
  if (player.swingCooldown > 0) return false;
  player.swingTimer = CONFIG.axeSwingSeconds;
  player.swingCooldown = CONFIG.axeSwingSeconds + 0.1;
  sfx.swing();
  const reach = CONFIG.axeRange + player.radius;
  let hitAnything = false;
  for (const wolf of wolves) {
    const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (d < reach + wolf.radius) {
      wolf.health -= CONFIG.axeDamage;
      wolf.hurtTimer = 0.25;
      wolf.knockX = ((wolf.x - player.x) / (d || 1)) * 260;
      wolf.knockY = ((wolf.y - player.y) / (d || 1)) * 260;
      burstParticles(world, wolf.x, wolf.y - 8, '#e8b4b4', 10, 150);
      addFloater(world, wolf.x, wolf.y - 30, `-${CONFIG.axeDamage}`, '#ff8f8f');
      hitAnything = true;
    }
  }
  if (hitAnything) sfx.hit();
  return hitAnything;
}

export function playerEat(player, world, sfx) {
  if (player.eatCooldown > 0) return null;
  if (player.inventory.berry > 0) {
    player.inventory.berry -= 1;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.berryHunger);
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.berryHeal);
    player.eatCooldown = 0.6;
    addFloater(world, player.x, player.y - 34, 'Ate berries  +26', '#ff9db1');
    sfx.eat();
    return 'berry';
  }
  if (player.inventory.meat > 0) {
    player.inventory.meat -= 1;
    player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.meatHunger);
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.meatHeal);
    player.eatCooldown = 0.6;
    addFloater(world, player.x, player.y - 34, 'Ate wolf meat  +34', '#ffb08a');
    sfx.eat();
    return 'meat';
  }
  addFloater(world, player.x, player.y - 34, 'Nothing to eat!', '#ffffff');
  return null;
}

export function playerHurt(player, amount, world) {
  if (player.hurtTimer > 0) return;
  player.health = Math.max(0, player.health - amount);
  player.hurtTimer = 0.5;
  addFloater(world, player.x, player.y - 34, `-${amount}`, '#ff6b6b');
}
