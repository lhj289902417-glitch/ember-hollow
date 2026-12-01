// Ember Hollow — rendering: the hollow itself, the day/night light, the rain,
// the player, the wolves, and the ghost preview when placing a building.
import { CONFIG } from './config.js';
import { selectedRecipe, canAfford } from './crafting.js';

export function createCamera() {
  return { x: 0, y: 0, shake: 0 };
}

export function updateCamera(camera, player, dt) {
  const tx = player.x - CONFIG.viewWidth / 2;
  const ty = player.y - CONFIG.viewHeight / 2;
  camera.x += (tx - camera.x) * Math.min(1, dt * 6);
  camera.y += (ty - camera.y) * Math.min(1, dt * 6);
  camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, camera.x));
  camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, camera.y));
  camera.shake = Math.max(0, camera.shake - dt * 3);
}

export function drawWorld(ctx, game, time) {
  const { world, camera, clock, player } = game;
  const shakeX = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake * 14 : 0;
  const shakeY = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake * 14 : 0;
  ctx.save();
  ctx.translate(-Math.round(camera.x + shakeX), -Math.round(camera.y + shakeY));

  drawGround(ctx, world, clock);
  drawPond(ctx, world, time);
  drawGrassAndFlowers(ctx, world, camera);
  drawDrops(ctx, world);
  drawBuildings(ctx, world, time);
  drawResources(ctx, world, time);
  drawPlayer(ctx, player, time);
  drawWolves(ctx, game.wolves, time);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);

  ctx.restore();

  drawBuildGhost(ctx, game);
  drawLighting(ctx, game);
  if (clock.raining) drawRain(ctx, clock, time);
}

function drawGround(ctx, world, clock) {
  const dayTint = clock.phase === 'day' ? '#7fae5a' : clock.phase === 'night' ? '#4a6b46' : '#6d8a52';
  ctx.fillStyle = dayTint;
  ctx.fillRect(0, 0, CONFIG.worldWidth, CONFIG.worldHeight);
  // Soft mottled patches so the grass is not one flat colour.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 90; i++) {
    const gx = ((i * 397) % CONFIG.worldWidth);
    const gy = ((i * 211) % CONFIG.worldHeight);
    ctx.fillStyle = i % 2 === 0 ? '#5d8a44' : '#93bd68';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 90 + (i % 5) * 22, 60 + (i % 4) * 18, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // World edge: a ring of dark pines hems the hollow in.
  ctx.fillStyle = '#3d5a34';
  ctx.fillRect(0, 0, CONFIG.worldWidth, 26);
  ctx.fillRect(0, CONFIG.worldHeight - 26, CONFIG.worldWidth, 26);
  ctx.fillRect(0, 0, 26, CONFIG.worldHeight);
  ctx.fillRect(CONFIG.worldWidth - 26, 0, 26, CONFIG.worldHeight);
}

function drawPond(ctx, world, time) {
  const { pond } = world;
  ctx.save();
  ctx.fillStyle = '#5f8fa8';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.radius, pond.radius * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140, 190, 215, 0.5)';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.radius - 26, (pond.radius - 26) * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 240, 250, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wobble = Math.sin(time * 0.9 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.radius * (0.35 + i * 0.2), (pond.radius * (0.35 + i * 0.2)) * 0.7, 0, 0.4 + wobble * 0.01, Math.PI * 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrassAndFlowers(ctx, world, camera) {
  const view = {
    x0: camera.x - 40, y0: camera.y - 40,
    x1: camera.x + CONFIG.viewWidth + 40, y1: camera.y + CONFIG.viewHeight + 40,
  };
  ctx.save();
  ctx.strokeStyle = '#6d9c4c';
  ctx.lineWidth = 2;
  for (const g of world.grass) {
    if (g.x < view.x0 || g.x > view.x1 || g.y < view.y0 || g.y > view.y1) continue;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.quadraticCurveTo(g.x + g.lean * 8, g.y - g.tall * 0.6, g.x + g.lean * 10, g.y - g.tall);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < view.x0 || f.x > view.x1 || f.y < view.y0 || f.y > view.y1) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7d774';
    ctx.beginPath();
    ctx.arc(f.x, f.y - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDrops(ctx, world) {
  for (const d of world.drops) {
    const bob = Math.sin(d.bob) * 3;
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 8 - bob, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (d.item === 'wood') {
      ctx.fillStyle = '#a9713d';
      ctx.fillRect(-11, -6, 22, 7);
      ctx.fillStyle = '#7a4e24';
      ctx.fillRect(-11, -6, 22, 2);
    } else if (d.item === 'stone') {
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c6ccd3';
      ctx.beginPath();
      ctx.arc(-2, -3, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.item === 'berry') {
      ctx.fillStyle = '#d94f6a';
      for (const [ox, oy] of [[-6, 0], [5, -2], [0, 5]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.item === 'meat') {
      ctx.fillStyle = '#c96a4a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f6e8dc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(9, -4);
      ctx.lineTo(15, -9);
      ctx.stroke();
    } else if (d.item === 'pelt') {
      ctx.fillStyle = '#8a7a5c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8946e';
      ctx.beginPath();
      ctx.ellipse(-2, -2, 8, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBuildings(ctx, world, time) {
  for (const b of world.buildings) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.kind === 'campfire') {
      const flicker = 1 + Math.sin(b.flame) * 0.12 + Math.sin(b.flame * 2.7) * 0.06;
      ctx.fillStyle = 'rgba(255, 190, 90, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 92 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e6e6e';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 20, Math.sin(a) * 15, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a2e';
      ctx.save();
      ctx.rotate(0.6);
      ctx.fillRect(-22, -4, 44, 8);
      ctx.restore();
      ctx.save();
      ctx.rotate(-0.6);
      ctx.fillRect(-22, -4, 44, 8);
      ctx.restore();
      ctx.fillStyle = '#ffb13d';
      ctx.beginPath();
      ctx.moveTo(0, -26 * flicker);
      ctx.quadraticCurveTo(14, -8, 6, 6);
      ctx.quadraticCurveTo(0, 12, -6, 6);
      ctx.quadraticCurveTo(-14, -8, 0, -26 * flicker);
      ctx.fill();
      ctx.fillStyle = '#ff7a2e';
      ctx.beginPath();
      ctx.moveTo(0, -16 * flicker);
      ctx.quadraticCurveTo(8, -4, 3, 5);
      ctx.quadraticCurveTo(0, 9, -3, 5);
      ctx.quadraticCurveTo(-8, -4, 0, -16 * flicker);
      ctx.fill();
    } else if (b.kind === 'wall') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a9713d';
      ctx.fillRect(-30, -26, 60, 46);
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(-30, -26, 60, 7);
      ctx.fillRect(-30, -3, 60, 4);
      ctx.fillRect(-30, 14, 60, 6);
      ctx.fillStyle = '#c98f4e';
      ctx.fillRect(-30, -19, 60, 3);
      ctx.fillRect(-30, 1, 60, 3);
      if (b.health < CONFIG.wallHealth) {
        ctx.fillStyle = 'rgba(30, 20, 10, 0.5)';
        ctx.fillRect(-30, -26, 60, 46 * (1 - b.health / CONFIG.wallHealth));
      }
    } else if (b.kind === 'torch') {
      const flicker = 1 + Math.sin(b.flame * 1.3) * 0.15;
      ctx.fillStyle = 'rgba(255, 190, 90, 0.18)';
      ctx.beginPath();
      ctx.arc(0, -18, 52 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-3, -18, 6, 34);
      ctx.fillStyle = '#ffb13d';
      ctx.beginPath();
      ctx.moveTo(0, -34 * flicker);
      ctx.quadraticCurveTo(8, -22, 3, -14);
      ctx.quadraticCurveTo(0, -10, -3, -14);
      ctx.quadraticCurveTo(-8, -22, 0, -34 * flicker);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawResources(ctx, world, time) {
  const drawList = [
    ...world.bushes.map((n) => ({ ...n, sortY: n.y })),
    ...world.rocks.map((n) => ({ ...n, sortY: n.y })),
    ...world.trees.map((n) => ({ ...n, sortY: n.y })),
  ];
  drawList.sort((a, b) => a.sortY - b.sortY);
  for (const node of drawList) {
    ctx.save();
    ctx.translate(node.x, node.y);
    if (node.kind === 'tree') {
      const sway = Math.sin(time * 0.8 + node.sway) * 3;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-6, -8, 12, 22);
      const greens = ['#3f7031', '#4a7d38', '#356028'];
      ctx.fillStyle = greens[node.hue];
      ctx.beginPath();
      ctx.moveTo(sway - 34, -6);
      ctx.quadraticCurveTo(sway - 26, -52 * node.size, sway, -66 * node.size);
      ctx.quadraticCurveTo(sway + 26, -52 * node.size, sway + 34, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(sway - 22, -14);
      ctx.quadraticCurveTo(sway - 16, -44 * node.size, sway - 2, -56 * node.size);
      ctx.quadraticCurveTo(sway - 6, -30, sway - 22, -14);
      ctx.closePath();
      ctx.fill();
      if (node.hitsLeft < node.maxHits) {
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${node.hitsLeft}/${node.maxHits}`, 0, -74 * node.size);
      }
    } else if (node.kind === 'rock') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const shades = ['#9aa0a8', '#8b939c', '#a8adb5'];
      ctx.fillStyle = shades[node.shade];
      ctx.beginPath();
      ctx.moveTo(-24, 8);
      ctx.quadraticCurveTo(-28, -18, -6, -22 * node.size);
      ctx.quadraticCurveTo(16, -26 * node.size, 24, -6);
      ctx.quadraticCurveTo(26, 8, -24, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.quadraticCurveTo(-4, -20, 8, -16);
      ctx.quadraticCurveTo(-2, -10, -14, -14);
      ctx.closePath();
      ctx.fill();
      if (node.hitsLeft < node.maxHits) {
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${node.hitsLeft}/${node.maxHits}`, 0, -34);
      }
    } else if (node.kind === 'bush') {
      const sway = Math.sin(time * 1.1 + node.sway) * 2;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a7d38';
      ctx.beginPath();
      ctx.arc(sway - 12, -4, 14, 0, Math.PI * 2);
      ctx.arc(sway + 10, -8, 16, 0, Math.PI * 2);
      ctx.arc(sway, -16, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94f6a';
      for (const [ox, oy] of [[-14, -10], [4, -20], [14, -6], [-2, -4]]) {
        ctx.beginPath();
        ctx.arc(sway + ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 3 : Math.sin(time * 2) * 1.2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, -bob);

  // Axe swing arc.
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / CONFIG.axeSwingSeconds;
    const angle = -Math.PI * 0.7 + progress * Math.PI * 1.1;
    ctx.save();
    ctx.rotate(player.facing < 0 ? Math.PI - angle : angle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 52, -0.5, 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Body: a hooded wanderer in a rust-red cloak.
  ctx.fillStyle = '#b0492f';
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.quadraticCurveTo(-15, -8, 0, -12);
  ctx.quadraticCurveTo(15, -8, 13, 12);
  ctx.quadraticCurveTo(0, 18, -13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f3a24';
  ctx.fillRect(-13, 6, 26, 5);
  // Head and hood.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b0492f';
  ctx.beginPath();
  ctx.arc(0, -22, 11, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -22);
  ctx.quadraticCurveTo(0, -38, 11, -22);
  ctx.quadraticCurveTo(0, -28, -11, -22);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#2b1d0e';
  ctx.beginPath();
  ctx.arc(player.facing * 2 - 3.5, -19, 1.6, 0, Math.PI * 2);
  ctx.arc(player.facing * 2 + 3.5, -19, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Little satchel.
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(player.facing > 0 ? 8 : -16, -2, 8, 10);
  // Axe in hand.
  const axeAngle = player.swingTimer > 0 ? -0.9 + (1 - player.swingTimer / CONFIG.axeSwingSeconds) * 1.8 : 0.35;
  ctx.save();
  ctx.translate(player.facing * 14, 2);
  ctx.rotate(axeAngle * player.facing);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -20);
  ctx.stroke();
  ctx.fillStyle = '#c6ccd3';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(11, -14);
  ctx.lineTo(0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (player.hurtTimer > 0) {
    ctx.globalAlpha = Math.min(0.5, player.hurtTimer);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(0, -8, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawWolves(ctx, wolves, time) {
  for (const wolf of wolves) {
    ctx.save();
    ctx.translate(wolf.x, wolf.y);
    const bob = Math.abs(Math.sin(wolf.runPhase)) * 2.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    // Tail.
    ctx.strokeStyle = '#6f7378';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.quadraticCurveTo(-30, -12 - Math.sin(time * 3 + wolf.runPhase) * 4, -26, -2);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#7d8187';
    ctx.beginPath();
    ctx.ellipse(0, -4, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8f9399';
    ctx.beginPath();
    ctx.ellipse(2, -10, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#7d8187';
    ctx.beginPath();
    ctx.arc(20, -12, 10, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(14, -20);
    ctx.lineTo(16, -28);
    ctx.lineTo(21, -20);
    ctx.closePath();
    ctx.moveTo(22, -21);
    ctx.lineTo(26, -28);
    ctx.lineTo(28, -19);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = '#6f7378';
    ctx.beginPath();
    ctx.ellipse(29, -9, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing eyes.
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(20, -14, 2, 0, Math.PI * 2);
    ctx.arc(25, -14, 2, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#6f7378';
    ctx.lineWidth = 4;
    const legSwing = Math.sin(wolf.runPhase) * 6;
    for (const [lx, phase] of [[-14, 0], [-5, 1], [6, 0], [14, 1]]) {
      ctx.beginPath();
      ctx.moveTo(lx, 2);
      ctx.lineTo(lx + (phase === 0 ? legSwing : -legSwing), 13);
      ctx.stroke();
    }
    // Health bar when hurt.
    if (wolf.health < CONFIG.wolfHealth) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(-20, -36, 40, 5);
      ctx.fillStyle = '#e4574f';
      ctx.fillRect(-19, -35, 38 * (wolf.health / CONFIG.wolfHealth), 3);
    }
    if (wolf.hurtTimer > 0) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -8, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 0.5);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawBuildGhost(ctx, game) {
  const recipe = selectedRecipe(game.player);
  if (!recipe || game.state !== 'playing') return;
  // Drawn in screen space, after the camera transform was restored, so the
  // ghost sits exactly under the mouse cursor.
  const sx = game.input.mouseX;
  const sy = game.input.mouseY;
  const ok = canAfford(game.player, recipe);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.globalAlpha = 0.6;
  if (recipe.id === 'campfire') {
    ctx.fillStyle = ok ? '#ffb13d' : '#ff5a3c';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-16, -3, 32, 6);
  } else if (recipe.id === 'wall') {
    ctx.fillStyle = ok ? '#a9713d' : '#ff5a3c';
    ctx.fillRect(-30, -26, 60, 46);
  } else if (recipe.id === 'torch') {
    ctx.fillStyle = ok ? '#ffb13d' : '#ff5a3c';
    ctx.beginPath();
    ctx.arc(0, -22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-3, -18, 6, 34);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ok ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 90, 60, 0.9)';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawLighting(ctx, game) {
  const { clock, player, world, camera } = game;
  const darkness = clock.phase === 'night' ? 0.62 : clock.phase === 'dusk' ? 0.34 : clock.phase === 'dawn' ? 0.14 : 0;
  if (darkness <= 0) return;
  // The dark is painted on an offscreen layer so the light holes only cut
  // the dark, never the game underneath.
  if (!game.lightCanvas) {
    game.lightCanvas = document.createElement('canvas');
    game.lightCanvas.width = CONFIG.viewWidth;
    game.lightCanvas.height = CONFIG.viewHeight;
  }
  const light = game.lightCanvas.getContext('2d');
  light.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  light.fillStyle = `rgba(8, 10, 34, ${darkness})`;
  light.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  light.globalCompositeOperation = 'destination-out';
  const lights = [{ x: player.x - camera.x, y: player.y - camera.y, r: 130 }];
  for (const b of world.buildings) {
    if (b.kind === 'campfire') lights.push({ x: b.x - camera.x, y: b.y - camera.y, r: CONFIG.campfireLightRadius });
    if (b.kind === 'torch') lights.push({ x: b.x - camera.x, y: b.y - camera.y, r: CONFIG.torchLightRadius });
  }
  for (const hole of lights) {
    const grad = light.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.75)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    light.fillStyle = grad;
    light.beginPath();
    light.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    light.fill();
  }
  ctx.save();
  ctx.drawImage(game.lightCanvas, 0, 0);
  ctx.restore();
  // Moon glow at night.
  if (clock.phase === 'night') {
    ctx.save();
    ctx.fillStyle = 'rgba(232, 236, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(CONFIG.viewWidth - 110, 84, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 190, 220, 0.6)';
    ctx.beginPath();
    ctx.arc(CONFIG.viewWidth - 118, 78, 6, 0, Math.PI * 2);
    ctx.arc(CONFIG.viewWidth - 102, 92, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRain(ctx, clock, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.45)';
  ctx.lineWidth = 1.5;
  const drops = 90;
  for (let i = 0; i < drops; i++) {
    const seed = i * 97.13;
    const x = ((seed * 1.7 + time * 340) % (CONFIG.viewWidth + 40)) - 20;
    const y = ((seed * 2.3 + time * 720) % (CONFIG.viewHeight + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 16);
    ctx.stroke();
  }
  ctx.restore();
}
