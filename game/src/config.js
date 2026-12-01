// Embergarden — configuration: the crops, the seasons, the garden layout.
// Everything the rules need lives here so the rest of the game can stay small.

export const VIEW = { width: 1280, height: 800 };

// One season lasts SEASON_DAYS days; the four seasons make one 28-day season.
export const SEASON_DAYS = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 1500;
export const START_COINS = 30;
export const CAN_CAPACITY = 100;
export const WATER_PER_BED = 25;
export const MOISTURE_PER_WATER = 55;
export const MOISTURE_DECAY_PER_DAY = 30;

export const SEASONS = [
  { name: 'Spring', color: '#8fce6e', dark: '#5da244', star: 'lettuce' },
  { name: 'Summer', color: '#f2c14e', dark: '#d99a1f', star: 'pepper' },
  { name: 'Autumn', color: '#e08a4c', dark: '#b25f24', star: 'melon' },
  { name: 'Winter', color: '#8ec6e8', dark: '#5a93bd', star: 'pumpkin' },
];

// Each crop: how many watered days it needs to ripen, what a seed costs,
// what one harvest sells for, and its colours at each growth stage.
export const CROPS = {
  lettuce: {
    id: 'lettuce', name: 'Dew Lettuce', short: 'Lettuce',
    days: 2, seedPrice: 5, sellPrice: 7,
    leaf: '#7ec850', ripe: '#a8e063', flower: '#e8f7c9',
    blurb: 'Quick and thirsty. Ready in 2 days.',
  },
  pepper: {
    id: 'pepper', name: 'Ember Pepper', short: 'Pepper',
    days: 3, seedPrice: 9, sellPrice: 14,
    leaf: '#4f9e3f', ripe: '#e8492f', flower: '#ffd23e',
    blurb: 'Warm and bright. Ready in 3 days.',
  },
  melon: {
    id: 'melon', name: 'Moon Melon', short: 'Melon',
    days: 4, seedPrice: 15, sellPrice: 25,
    leaf: '#3f8f4f', ripe: '#7fbf5a', flower: '#fdf6c9',
    blurb: 'Big and slow. Ready in 4 days.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Golden Pumpkin', short: 'Pumpkin',
    days: 6, seedPrice: 28, sellPrice: 50,
    leaf: '#2f7d32', ripe: '#f08c1e', flower: '#ffcf4d',
    blurb: 'The season prize. Ready in 6 days.',
  },
};
export const CROP_ORDER = ['lettuce', 'pepper', 'melon', 'pumpkin'];

// The garden: 4 columns by 3 rows of beds.
export const GARDEN = {
  x: 312, y: 132, cols: 4, rows: 3,
  bedW: 168, bedH: 186, gapX: 14, gapY: 16,
};

export const PANELS = {
  seeds: { x: 16, y: 116, w: 272, h: 430 },
  tools: { x: 16, y: 556, w: 272, h: 110 },
  basket: { x: 1028, y: 116, w: 236, h: 250 },
  well: { x: 1028, y: 376, w: 236, h: 130 },
  goal: { x: 1028, y: 516, w: 236, h: 150 },
  calendar: { x: 16, y: 60, w: 1248, h: 44 },
  topbar: { x: 0, y: 0, w: 1280, h: 56 },
};

export const END_DAY_BUTTON = { x: 1090, y: 8, w: 174, h: 40 };

// Growth stages, shown as 0..4: seed, sprout, leafy, flowering, ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Flowering', 'Ripe'];

/** The season index (0..3) for a 1-based day number. */
export function seasonForDay(day) {
  return Math.min(3, Math.floor((day - 1) / SEASON_DAYS));
}

/** The crop that earns double in the given season. */
export function starCropForSeason(seasonIndex) {
  return SEASONS[seasonIndex].star;
}

/** Sale price of one crop on the given day (doubled for the season's star crop). */
export function salePrice(cropId, day) {
  const crop = CROPS[cropId];
  return cropId === starCropForSeason(seasonForDay(day)) ? crop.sellPrice * 2 : crop.sellPrice;
}

/** A tiny seeded random generator, so screenshot scenes always look the same. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
