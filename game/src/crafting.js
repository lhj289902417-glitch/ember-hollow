// Ember Hollow — crafting and building: campfires, wood walls and torches.
// Recipes cost gathered wood and stone; placement previews follow the mouse.
import { CONFIG, RECIPES, ITEM_NAMES } from './config.js';
import { addFloater, burstParticles } from './world.js';

export function canAfford(player, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    if ((player.inventory[item] || 0) < amount) return false;
  }
  return true;
}

export function payCost(player, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    player.inventory[item] -= amount;
  }
}

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function selectedRecipe(player) {
  const slots = [null, ...RECIPES];
  return slots[player.selectedSlot] ?? null;
}

export function slotLabel(index) {
  if (index === 0) return 'Axe';
  return RECIPES[index - 1].name;
}

export function placeBuilding(player, world, mouseWorldX, mouseWorldY, sfx) {
  const recipe = selectedRecipe(player);
  if (!recipe) return false;
  if (!canAfford(player, recipe)) {
    addFloater(world, player.x, player.y - 34, `Need ${costText(recipe)}`, '#ffffff');
    sfx.deny();
    return false;
  }
  const dx = mouseWorldX - player.x;
  const dy = mouseWorldY - player.y;
  if (Math.hypot(dx, dy) > 170) {
    addFloater(world, player.x, player.y - 34, 'Too far to build', '#ffffff');
    return false;
  }
  if (Math.hypot(mouseWorldX - world.pond.x, mouseWorldY - world.pond.y) < world.pond.radius) {
    addFloater(world, player.x, player.y - 34, 'Cannot build in the pond', '#ffffff');
    return false;
  }
  for (const node of [...world.trees, ...world.rocks, ...world.bushes]) {
    if (Math.hypot(node.x - mouseWorldX, node.y - mouseWorldY) < node.radius + 20) {
      addFloater(world, player.x, player.y - 34, 'Something is in the way', '#ffffff');
      return false;
    }
  }
  for (const b of world.buildings) {
    if (Math.hypot(b.x - mouseWorldX, b.y - mouseWorldY) < 52) {
      addFloater(world, player.x, player.y - 34, 'Too close to another build', '#ffffff');
      return false;
    }
  }
  payCost(player, recipe);
  const building = {
    kind: recipe.id,
    x: mouseWorldX,
    y: mouseWorldY,
    health: recipe.id === 'wall' ? CONFIG.wallHealth : 9999,
    flame: Math.random() * Math.PI * 2,
  };
  world.buildings.push(building);
  burstParticles(world, mouseWorldX, mouseWorldY, '#ffd28a', 14, 130);
  addFloater(world, mouseWorldX, mouseWorldY - 30, `${recipe.name} built!`, '#ffe9a8');
  sfx.build();
  return true;
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([item, amount]) => `${amount} ${ITEM_NAMES[item]}`)
    .join(' + ');
}

export function updateBuildings(world, player, dt) {
  for (const b of world.buildings) {
    b.flame += dt * 7;
    if (b.kind === 'campfire' && Math.hypot(player.x - b.x, player.y - b.y) < CONFIG.campfireLightRadius * 0.8) {
      player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.campfireHealPerSecond * dt);
    }
  }
}
