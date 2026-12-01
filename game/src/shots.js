// Embergarden — screenshot scenes behind ?shot=cover|harvest|end.
// Each scene plays the real rules forward from a fresh garden with a fixed
// seed and a simple autopilot (plant a rotating mix, keep everything watered,
// pull weeds, shoo aphids, harvest what ripens), so every frame is what a
// real game looks like and the same seed always gives the same frame.

import { CROP_ORDER } from './config.js';
import {
  TOOL_CAN, TOOL_SEED, buySeed, clearWeed, createState, endDay, harvestBed,
  isRipe, plantSeed, refillCan, shooPest, waterBed,
} from './state.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { mulberry32 } from './config.js';

/** One day of sensible gardening: harvest, tend, plant, water, end the day. */
function playDay(state, plantMix) {
  // Harvest anything ripe first, so beds free up.
  for (const bed of state.beds) {
    if (isRipe(bed)) harvestBed(state, bed);
  }
  // Tend: weeds out, aphids off.
  for (const bed of state.beds) {
    if (bed.weed) clearWeed(state, bed);
    if (bed.pest) shooPest(state, bed);
  }
  // Plant the day's mix into empty beds, buying seeds when the purse allows.
  let mixIndex = 0;
  for (const bed of state.beds) {
    if (bed.crop || bed.weed) continue;
    const cropId = plantMix[mixIndex % plantMix.length];
    mixIndex += 1;
    if (state.seeds[cropId] <= 0) buySeed(state, cropId);
    if (state.seeds[cropId] > 0) {
      state.tool = TOOL_SEED;
      state.selectedCrop = cropId;
      plantSeed(state, bed);
    }
  }
  // Water every planted bed that is thirsty, refilling at the well as needed.
  state.tool = TOOL_CAN;
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (state.canWater < 25) refillCan(state);
    if (bed.moisture < 60) waterBed(state, bed);
  }
  endDay(state);
}

const COVER_MIX = ['lettuce', 'pepper', 'melon', 'lettuce', 'pumpkin', 'pepper', 'melon', 'lettuce'];
const HARVEST_MIX = ['lettuce', 'lettuce', 'pepper', 'pepper', 'melon', 'pumpkin'];

/**
 * Set the world to the named scene and return the screen to draw over it.
 * cover: day 9, beds at every stage of growth. harvest: a morning full of
 * ripe crops. end: the season played out to the final screen.
 */
export function stageShot(name) {
  const state = createState(mulberry32(20261202));
  if (name === 'end') {
    while (!state.over) playDay(state, HARVEST_MIX);
    return { state, screen: SCREEN_OVER };
  }
  if (name === 'harvest') {
    for (let day = 0; day < 6; day += 1) playDay(state, HARVEST_MIX);
    // Leave the ripe morning unharvested, so the frame shows the payoff.
    return { state, screen: SCREEN_PLAY };
  }
  // Cover: nine days in, with crops planted on different days at every stage.
  for (let day = 0; day < 8; day += 1) playDay(state, COVER_MIX);
  // One more morning's planting, so fresh sprouts sit beside ripe pumpkins.
  for (const bed of state.beds) {
    if (isRipe(bed)) harvestBed(state, bed);
  }
  state.tool = TOOL_CAN;
  return { state, screen: SCREEN_PLAY };
}

export { CROP_ORDER };
