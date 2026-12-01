// Ember Hollow — tuning constants for the whole game.
// One place for every number a designer would want to tweak.
export const CONFIG = {
  viewWidth: 1280,
  viewHeight: 720,
  worldWidth: 3200,
  worldHeight: 2400,
  tileSize: 64,

  dayLengthSeconds: 75,
  nightLengthSeconds: 45,
  duskLengthSeconds: 8,

  playerSpeed: 230,
  playerRadius: 18,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSecond: 0.55,
  starveDamagePerSecond: 3,
  gatherRange: 78,
  gatherHitsTree: 3,
  gatherHitsRock: 3,
  gatherHitsBush: 1,
  axeDamage: 34,
  axeSwingSeconds: 0.32,
  axeRange: 62,

  berryHunger: 26,
  berryHeal: 4,
  meatHunger: 34,
  meatHeal: 8,

  wolfHealth: 60,
  wolfSpeed: 150,
  wolfNightSpeed: 185,
  wolfDamage: 9,
  wolfAttackSeconds: 0.9,
  wolfAttackRange: 46,
  wolfFireFearRadius: 150,
  wolvesPerNight: 3,
  wolfPeltDrop: 1,

  campfireWood: 5,
  campfireStone: 3,
  campfireHealPerSecond: 2.5,
  campfireLightRadius: 230,
  wallWood: 4,
  wallHealth: 120,
  torchWood: 2,
  torchLightRadius: 130,

  treeCount: 90,
  rockCount: 46,
  bushCount: 42,
  flowerCount: 130,
  grassTuftCount: 500,

  rainChancePerSecond: 0.004,
  rainMinSeconds: 12,
  rainMaxSeconds: 26,
};

export const RECIPES = [
  {
    id: 'campfire',
    name: 'Campfire',
    key: '2',
    cost: { wood: 5, stone: 3 },
    blurb: 'Warm light. Heals you nearby and keeps wolves at bay.',
  },
  {
    id: 'wall',
    name: 'Wood Wall',
    key: '3',
    cost: { wood: 4 },
    blurb: 'A sturdy plank wall. Wolves must chew through it.',
  },
  {
    id: 'torch',
    name: 'Torch',
    key: '4',
    cost: { wood: 2 },
    blurb: 'A small flame on a post. Pushes the dark back a little.',
  },
];

export const ITEM_NAMES = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berries',
  meat: 'Wolf Meat',
  pelt: 'Wolf Pelt',
};

export const ITEM_COLORS = {
  wood: '#a9713d',
  stone: '#9aa0a8',
  berry: '#d94f6a',
  meat: '#c96a4a',
  pelt: '#8a7a5c',
};
