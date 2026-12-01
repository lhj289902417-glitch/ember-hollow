// Ember Hollow — the threat: grey wolves that prowl the dark. They hunt the
// player at night, shy away from campfire light, and chew through walls.
import { CONFIG } from './config.js';
import { addDrop, addFloater, burstParticles } from './world.js';

export function createWolf(x, y) {
  return {
    x, y, radius: 20,
    health: CONFIG.wolfHealth,
    state: 'hunt',
    attackTimer: 0,
    hurtTimer: 0,
    knockX: 0, knockY: 0,
    runPhase: Math.random() * Math.PI * 2,
    growlTimer: 2 + Math.random() * 4,
    targetWall: null,
  };
}

export function spawnNightWolves(wolves, world, player, nightNumber) {
  const count = Math.min(2 + nightNumber, 6);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 560 + Math.random() * 260;
    const x = Math.max(60, Math.min(CONFIG.worldWidth - 60, player.x + Math.cos(angle) * distance));
    const y = Math.max(60, Math.min(CONFIG.worldHeight - 60, player.y + Math.sin(angle) * distance));
    wolves.push(createWolf(x, y));
  }
}

function nearestFire(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of world.buildings) {
    if (b.kind !== 'campfire' && b.kind !== 'torch') continue;
    const radius = b.kind === 'campfire' ? CONFIG.campfireLightRadius : CONFIG.torchLightRadius;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < radius + 40 && d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

export function updateWolves(wolves, world, player, isNight, dt, sfx, onPlayerBitten) {
  for (const wolf of wolves) {
    wolf.attackTimer = Math.max(0, wolf.attackTimer - dt);
    wolf.hurtTimer = Math.max(0, wolf.hurtTimer - dt);
    wolf.growlTimer -= dt;
    if (wolf.growlTimer <= 0) {
      wolf.growlTimer = 5 + Math.random() * 6;
      if (Math.hypot(wolf.x - player.x, wolf.y - player.y) < 700) sfx.growl();
    }
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const distToPlayer = Math.hypot(dx, dy);
    const fire = nearestFire(world, wolf.x, wolf.y);
    const speed = (isNight ? CONFIG.wolfNightSpeed : CONFIG.wolfSpeed) * (wolf.state === 'flee' ? 1.25 : 1);

    // A wolf that wanders into firelight backs off and circles instead.
    let tx = player.x;
    let ty = player.y;
    if (fire && wolf.state !== 'flee') {
      const awayX = wolf.x - fire.x;
      const awayY = wolf.y - fire.y;
      const awayLen = Math.hypot(awayX, awayY) || 1;
      tx = wolf.x + (awayX / awayLen) * 220;
      ty = wolf.y + (awayY / awayLen) * 220;
    }
    if (wolf.state === 'flee') {
      const awayX = wolf.x - player.x;
      const awayY = wolf.y - player.y;
      const awayLen = Math.hypot(awayX, awayY) || 1;
      tx = wolf.x + (awayX / awayLen) * 300;
      ty = wolf.y + (awayY / awayLen) * 300;
      if (distToPlayer > 520) wolf.state = 'hunt';
    }

    const mx = tx - wolf.x;
    const my = ty - wolf.y;
    const mLen = Math.hypot(mx, my) || 1;
    let vx = (mx / mLen) * speed;
    let vy = (my / mLen) * speed;

    // Walls block wolves: they stop and chew.
    wolf.targetWall = null;
    for (const b of world.buildings) {
      if (b.kind !== 'wall') continue;
      if (Math.abs(wolf.x + vx * dt - b.x) < 36 && Math.abs(wolf.y + vy * dt - b.y) < 36) {
        wolf.targetWall = b;
        vx = 0;
        vy = 0;
        if (wolf.attackTimer <= 0) {
          wolf.attackTimer = CONFIG.wolfAttackSeconds;
          b.health -= 14;
          burstParticles(world, b.x, b.y, '#c98f4e', 6, 100);
          sfx.chew();
          if (b.health <= 0) {
            world.buildings.splice(world.buildings.indexOf(b), 1);
            addFloater(world, b.x, b.y - 30, 'Wall destroyed!', '#ffb08a');
          }
        }
        break;
      }
    }

    wolf.x += (vx + wolf.knockX) * dt;
    wolf.y += (vy + wolf.knockY) * dt;
    wolf.knockX *= Math.max(0, 1 - dt * 8);
    wolf.knockY *= Math.max(0, 1 - dt * 8);
    wolf.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, wolf.x));
    wolf.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, wolf.y));
    wolf.runPhase += dt * 10;

    if (distToPlayer < CONFIG.wolfAttackRange + player.radius && wolf.attackTimer <= 0) {
      wolf.attackTimer = CONFIG.wolfAttackSeconds;
      onPlayerBitten(CONFIG.wolfDamage);
      sfx.bite();
    }
    if (wolf.health <= 0) {
      wolf.dead = true;
    }
  }

  const dead = wolves.filter((w) => w.dead);
  for (const wolf of dead) {
    burstParticles(world, wolf.x, wolf.y, '#8a8f96', 18, 170);
    addDrop(world, wolf.x, wolf.y, 'meat', 1);
    addDrop(world, wolf.x + 14, wolf.y + 10, 'pelt', CONFIG.wolfPeltDrop);
    addFloater(world, wolf.x, wolf.y - 34, 'Wolf beaten!  +1 meat  +1 pelt', '#ffe9a8');
    player.wolvesBeaten += 1;
    sfx.wolfDown();
  }
  return wolves.filter((w) => !w.dead);
}
