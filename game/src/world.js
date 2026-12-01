// Ember Hollow — the world: a seeded forest hollow with trees, rocks,
// berry bushes, flowers, grass and a pond. Resources remember their hits
// so chopping, mining and picking all feel different.
import { CONFIG } from './config.js';
import { mulberry32, rangeRandom, intRandom } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    grass: [],
    pond: { x: CONFIG.worldWidth * 0.78, y: CONFIG.worldHeight * 0.24, radius: 190 },
    buildings: [],
    drops: [],
    particles: [],
    floaters: [],
  };

  const placed = [];
  function farEnough(x, y, minGap) {
    if (Math.hypot(x - CONFIG.worldWidth / 2, y - CONFIG.worldHeight / 2) < 190) return false;
    if (Math.hypot(x - world.pond.x, y - world.pond.y) < world.pond.radius + 70) return false;
    for (const p of placed) {
      if (Math.hypot(x - p.x, y - p.y) < minGap) return false;
    }
    return true;
  }
  function scatter(count, minGap, make) {
    let made = 0;
    let tries = 0;
    while (made < count && tries < count * 40) {
      tries++;
      const x = rangeRandom(rng, 90, CONFIG.worldWidth - 90);
      const y = rangeRandom(rng, 90, CONFIG.worldHeight - 90);
      if (!farEnough(x, y, minGap)) continue;
      placed.push({ x, y });
      make(x, y, rng);
      made++;
    }
  }

  scatter(CONFIG.treeCount, 95, (x, y, r) => {
    world.trees.push({
      kind: 'tree', x, y, radius: 26,
      hitsLeft: CONFIG.gatherHitsTree, maxHits: CONFIG.gatherHitsTree,
      hue: intRandom(r, 0, 2), sway: r() * Math.PI * 2, size: rangeRandom(r, 0.9, 1.25),
    });
  });
  scatter(CONFIG.rockCount, 120, (x, y, r) => {
    world.rocks.push({
      kind: 'rock', x, y, radius: 24,
      hitsLeft: CONFIG.gatherHitsRock, maxHits: CONFIG.gatherHitsRock,
      size: rangeRandom(r, 0.8, 1.3), shade: intRandom(r, 0, 2),
    });
  });
  scatter(CONFIG.bushCount, 110, (x, y, r) => {
    world.bushes.push({
      kind: 'bush', x, y, radius: 22,
      hitsLeft: CONFIG.gatherHitsBush, maxHits: CONFIG.gatherHitsBush,
      berries: intRandom(r, 2, 3), sway: r() * Math.PI * 2,
    });
  });
  scatter(CONFIG.flowerCount, 40, (x, y, r) => {
    world.flowers.push({ x, y, color: ['#e8a0b4', '#f2d06b', '#b7a6e8', '#f6f0e4'][intRandom(r, 0, 3)] });
  });
  for (let i = 0; i < CONFIG.grassTuftCount; i++) {
    world.grass.push({
      x: rangeRandom(rng, 40, CONFIG.worldWidth - 40),
      y: rangeRandom(rng, 40, CONFIG.worldHeight - 40),
      lean: rangeRandom(rng, -0.35, 0.35),
      tall: rangeRandom(rng, 7, 13),
    });
  }
  return world;
}

export function nearestResource(world, x, y, maxRange) {
  let best = null;
  let bestDistance = maxRange;
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const node of list) {
      const d = Math.hypot(node.x - x, node.y - y) - node.radius;
      if (d < bestDistance) {
        bestDistance = d;
        best = node;
      }
    }
  }
  return best;
}

export function removeResource(world, node) {
  const list = node.kind === 'tree' ? world.trees : node.kind === 'rock' ? world.rocks : world.bushes;
  const index = list.indexOf(node);
  if (index >= 0) list.splice(index, 1);
}

export function addDrop(world, x, y, item, amount) {
  world.drops.push({ x, y, item, amount, bob: Math.random() * Math.PI * 2, life: 45 });
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
}

export function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 30,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3,
    });
  }
}

export function updateWorldFx(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const d of world.drops) {
    d.bob += dt * 3;
    d.life -= dt;
  }
  world.drops = world.drops.filter((d) => d.life > 0);
}
