// Ember Hollow — the HUD: health and hunger bars, the day/night dial,
// the hotbar with gathered counts, toasts, and the title and game-over screens.
import { CONFIG, RECIPES, ITEM_NAMES, ITEM_COLORS } from './config.js';
import { costText, selectedRecipe, canAfford } from './crafting.js';

export function drawBar(ctx, x, y, width, height, fraction, fill, label, icon) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.72)';
  roundRect(ctx, x - 2, y - 2, width + 4, height + 4, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(ctx, x, y, width, height, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (fraction > 0) {
    roundRect(ctx, x, y, Math.max(8, width * fraction), height, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}  ${Math.ceil(fraction * 100)}`, x + 10, y + height / 2 + 0.5);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHud(ctx, game) {
  const { player, clock, toasts } = game;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;

  drawBar(ctx, 18, 16, 250, 22, player.health / CONFIG.playerMaxHealth,
    player.health > 30 ? '#e4574f' : '#ff2e2e', 'Health', '♥');
  drawBar(ctx, 18, 46, 250, 22, player.hunger / CONFIG.playerMaxHunger,
    '#f2a541', 'Hunger', '🍖');

  // Day / night dial, top centre.
  const cycle = clock.cycleLength;
  const t = clock.timeInCycle / cycle;
  const cx = W / 2;
  const cy = 34;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.72)';
  roundRect(ctx, cx - 190, 12, 380, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 236, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 26, Math.PI, 0);
  ctx.stroke();
  const isDay = clock.phase === 'day';
  const angle = Math.PI + t * Math.PI;
  const sx = cx + Math.cos(angle) * 26;
  const sy = cy + 16 + Math.sin(angle) * 26;
  ctx.fillStyle = isDay ? '#ffd95e' : '#e8ecff';
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.fillStyle = 'rgba(20, 16, 12, 0.55)';
    ctx.beginPath();
    ctx.arc(sx + 4, sy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const phaseWord = clock.phase === 'day' ? 'Day' : clock.phase === 'night' ? 'Night' : clock.phase === 'dusk' ? 'Dusk' : 'Dawn';
  ctx.fillText(`Day ${clock.day} — ${phaseWord}`, cx, 24);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.8)';
  const phaseHint = clock.phase === 'day' ? 'Gather while the sun is up'
    : clock.phase === 'dusk' ? 'Night is coming — light a fire'
    : clock.phase === 'night' ? 'Wolves hunt tonight — stay by the fire'
    : 'You survived the night — gather and rebuild';
  ctx.fillText(phaseHint, cx, 46);
  ctx.restore();

  // Score, top right.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.72)';
  roundRect(ctx, W - 238, 12, 220, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🐺 Wolves beaten: ${player.wolvesBeaten}`, W - 224, 30);
  ctx.fillText(`🌲 Gathered: ${player.gathered}`, W - 224, 54);
  ctx.restore();

  drawHotbar(ctx, game);

  // Toasts under the dial.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let ty = 78;
  for (const toast of toasts) {
    ctx.globalAlpha = Math.min(1, toast.life * 2);
    ctx.font = 'bold 16px Georgia, serif';
    const tw = ctx.measureText(toast.text).width + 28;
    ctx.fillStyle = 'rgba(20, 16, 12, 0.72)';
    roundRect(ctx, W / 2 - tw / 2, ty, tw, 30, 8);
    ctx.fill();
    ctx.fillStyle = toast.color || '#ffe9a8';
    ctx.fillText(toast.text, W / 2, ty + 16);
    ty += 38;
  }
  ctx.restore();

  // Controls hint, bottom left.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.55)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
  ctx.fillText('WASD move · E gather · Click swing / place · 1-4 select · Q eat · B craft · M mute', 18, H - 16);
  ctx.restore();
}

export function drawHotbar(ctx, game) {
  const { player } = game;
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  const slots = [
    { label: 'Axe', icon: '🪓', count: null, key: '1' },
    ...RECIPES.map((r) => ({ label: r.name, icon: r.id === 'campfire' ? '🔥' : r.id === 'wall' ? '🧱' : '🕯️', count: null, key: r.key, recipe: r })),
  ];
  const slotW = 86;
  const slotH = 62;
  const totalW = slots.length * slotW + (slots.length - 1) * 8;
  let x = (W - totalW) / 2;
  const y = H - slotH - 12;
  ctx.save();
  slots.forEach((slot, i) => {
    const selected = player.selectedSlot === i;
    ctx.fillStyle = selected ? 'rgba(255, 214, 120, 0.92)' : 'rgba(20, 16, 12, 0.72)';
    roundRect(ctx, x, y, slotW, slotH, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff3c4' : 'rgba(255, 248, 236, 0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, x, y, slotW, slotH, 10);
    ctx.stroke();
    ctx.fillStyle = selected ? '#2b1d0e' : '#fff8ec';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '22px serif';
    ctx.fillText(slot.icon, x + slotW / 2, y + 22);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(slot.label, x + slotW / 2, y + 46);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = selected ? '#6b4d1f' : 'rgba(255, 248, 236, 0.65)';
    ctx.textAlign = 'left';
    ctx.fillText(slot.key, x + 7, y + 12);
    if (slot.recipe && !canAfford(player, slot.recipe)) {
      ctx.fillStyle = 'rgba(120, 30, 30, 0.55)';
      roundRect(ctx, x, y, slotW, slotH, 10);
      ctx.fill();
    }
    x += slotW + 8;
  });

  // Gathered counts strip above the hotbar.
  const counts = ['wood', 'stone', 'berry', 'meat', 'pelt'];
  const strip = counts.map((item) => `${ITEM_NAMES[item]}: ${player.inventory[item] || 0}`).join('   ·   ');
  ctx.font = 'bold 15px Georgia, serif';
  const sw = ctx.measureText(strip).width + 30;
  ctx.fillStyle = 'rgba(20, 16, 12, 0.72)';
  roundRect(ctx, (W - sw) / 2, y - 34, sw, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(strip, W / 2, y - 20);
  ctx.restore();

  // Crafting panel when open.
  if (game.craftOpen) drawCraftPanel(ctx, game);
}

export function drawCraftPanel(ctx, game) {
  const { player } = game;
  const W = CONFIG.viewWidth;
  const panelW = 460;
  const panelH = 30 + RECIPES.length * 64 + 16;
  const x = (W - panelW) / 2;
  const y = 110;
  ctx.save();
  ctx.fillStyle = 'rgba(24, 18, 12, 0.94)';
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd678';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔨  Crafting — press 2 / 3 / 4 to pick a build, click to place', W / 2, y + 22);
  let ry = y + 40;
  for (const recipe of RECIPES) {
    const afford = canAfford(player, recipe);
    ctx.fillStyle = afford ? '#fff8ec' : 'rgba(255, 248, 236, 0.45)';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${recipe.key}  ${recipe.name} — ${costText(recipe)}`, x + 18, ry + 12);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = afford ? 'rgba(255, 248, 236, 0.75)' : 'rgba(255, 248, 236, 0.35)';
    ctx.fillText(recipe.blurb, x + 18, ry + 34);
    ry += 64;
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, game) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(18, 22, 14, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('🔥 Ember Hollow', W / 2, H / 2 - 130);
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A tiny survival game — gather by day, survive the wolves by night.', W / 2, H / 2 - 88);
  ctx.font = '17px Georgia, serif';
  const lines = [
    'WASD / arrows — move      E — gather wood, stone and berries',
    'Click — swing your axe at wolves      1–4 — pick axe, campfire, wall or torch',
    'Click again — place the building you picked      Q — eat berries or meat',
    'B — crafting panel      M — mute      P — pause',
    '',
    'A campfire heals you and keeps wolves away. Walls slow them down.',
    'Hunger falls all day — eat, or you will starve when night comes.',
  ];
  let ly = H / 2 - 44;
  for (const line of lines) {
    ctx.fillText(line, W / 2, ly);
    ly += 28;
  }
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Click anywhere to begin', W / 2, H / 2 + 168);
  ctx.restore();
}

export function drawGameOverScreen(ctx, game) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 8, 8, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8f8f';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('The hollow claims you…', W / 2, H / 2 - 70);
  ctx.fillStyle = '#fff8ec';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`You survived ${game.player.daysSurvived} day${game.player.daysSurvived === 1 ? '' : 's'}, gathered ${game.player.gathered} things and beat ${game.player.wolvesBeaten} wolves.`, W / 2, H / 2 - 16);
  ctx.fillStyle = '#ffd678';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press R to try again', W / 2, H / 2 + 40);
  ctx.restore();
}

export function drawPausedScreen(ctx) {
  const W = CONFIG.viewWidth;
  const H = CONFIG.viewHeight;
  ctx.save();
  ctx.fillStyle = 'rgba(18, 22, 14, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8ec';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', W / 2, H / 2);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P to keep surviving', W / 2, H / 2 + 44);
  ctx.restore();
}
