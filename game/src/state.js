// Embergarden — state: one plain object holds the whole garden, and every
// rule (plant, water, grow overnight, harvest, buy, weeds, pests) is a small
// function that takes that object and returns what happened.

import {
  CAN_CAPACITY, CROP_ORDER, CROPS, GARDEN, GOAL_COINS, MOISTURE_DECAY_PER_DAY,
  MOISTURE_PER_WATER, SEASON_DAYS, START_COINS, TOTAL_DAYS, WATER_PER_BED,
  salePrice, seasonForDay, starCropForSeason,
} from './config.js';

export const TOOL_SEED = 'seed';
export const TOOL_CAN = 'can';

/** A fresh garden: 12 empty beds, a few starter seeds, a full watering can. */
export function createState(rng) {
  const beds = [];
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      beds.push({
        row, col, crop: null, progress: 0, moisture: 0,
        weed: false, pest: false, justPlanted: false,
      });
    }
  }
  return {
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    sold: 0,
    seeds: { lettuce: 2, pepper: 2, melon: 1, pumpkin: 1 },
    basket: { lettuce: 0, pepper: 0, melon: 0, pumpkin: 0 },
    canWater: CAN_CAPACITY,
    tool: TOOL_CAN,
    selectedCrop: 'lettuce',
    beds,
    over: false,
    message: 'Welcome to Embergarden! Pick a seed, plant it, and water it.',
    log: [],
    dayReport: '',
  };
}

/** Growth stage 0..4 for a bed, from how far through its crop's days it is. */
export function stageOf(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop];
  const stage = Math.floor((bed.progress / crop.days) * 5);
  return Math.min(4, Math.max(0, stage));
}

export function isRipe(bed) {
  return bed.crop !== null && stageOf(bed) >= 4;
}

export function seasonOf(state) {
  return seasonForDay(state.day);
}

export function starCrop(state) {
  return starCropForSeason(seasonOf(state));
}

function say(state, text) {
  state.message = text;
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

/** Plant the selected seed in an empty bed. Returns true when it worked. */
export function plantSeed(state, bed) {
  if (bed.crop || bed.weed) return false;
  const cropId = state.selectedCrop;
  if (state.seeds[cropId] <= 0) {
    say(state, `No ${CROPS[cropId].name} seeds left — buy more from the seed pouch.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.progress = 0;
  bed.pest = false;
  bed.justPlanted = true;
  say(state, `Planted ${CROPS[cropId].name}. Water it so it can grow overnight.`);
  return true;
}

/** Water a bed from the can. Returns true when water flowed. */
export function waterBed(state, bed) {
  if (state.canWater < WATER_PER_BED) {
    say(state, 'The can is empty — refill it at the well on the right.');
    return false;
  }
  if (bed.weed) {
    say(state, 'Clear the weed first — it drinks the water instead.');
    return false;
  }
  state.canWater -= WATER_PER_BED;
  bed.moisture = Math.min(100, bed.moisture + MOISTURE_PER_WATER);
  if (bed.crop) say(state, `Watered the ${CROPS[bed.crop].name}. It will grow tonight.`);
  else say(state, 'Watered the soil. Plant a seed here while it is damp.');
  return true;
}

/** Pick a ripe crop into the harvest basket. Returns the coins' worth or 0. */
export function harvestBed(state, bed) {
  if (!isRipe(bed)) return 0;
  const cropId = bed.crop;
  const price = salePrice(cropId, state.day);
  state.basket[cropId] += 1;
  state.harvested += 1;
  state.coins += price;
  state.earned += price;
  state.sold += price;
  bed.crop = null;
  bed.progress = 0;
  bed.moisture = Math.max(0, bed.moisture - 20);
  const star = cropId === starCrop(state) ? ' — star crop of the season, double pay!' : '';
  say(state, `Harvested ${CROPS[cropId].name} for ${price} coins${star}`);
  return price;
}

/** Buy one seed of a crop. Returns true when the purse covered it. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedPrice) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice} coins).`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** Pull a weed out of a bed. */
export function clearWeed(state, bed) {
  if (!bed.weed) return false;
  bed.weed = false;
  say(state, 'Weed pulled. The bed is clear again.');
  return true;
}

/** Shoo the aphids off a crop. */
export function shooPest(state, bed) {
  if (!bed.pest) return false;
  bed.pest = false;
  say(state, 'Aphids shooed off. The plant can breathe again.');
  return true;
}

/** Refill the watering can at the well. */
export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) {
    say(state, 'The can is already full.');
    return false;
  }
  state.canWater = CAN_CAPACITY;
  say(state, 'Can refilled at the well. Back to watering!');
  return true;
}

/**
 * End the day: watered crops grow, dry ones stall, moisture fades, weeds and
 * aphids may appear, and the calendar moves on. The season ends after day 28.
 */
export function endDay(state) {
  if (state.over) return;
  let grew = 0;
  let stalled = 0;
  let weeds = 0;
  let pests = 0;
  for (const bed of state.beds) {
    bed.justPlanted = false;
    if (bed.crop) {
      if (bed.pest) {
        stalled += 1;
      } else if (bed.moisture > 0) {
        bed.progress = Math.min(CROPS[bed.crop].days, bed.progress + 1);
        grew += 1;
      } else {
        stalled += 1;
      }
      bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY_PER_DAY);
      if (!bed.pest && state.rng() < 0.06) {
        bed.pest = true;
        pests += 1;
      }
    } else if (!bed.weed && state.rng() < 0.12) {
      bed.weed = true;
      weeds += 1;
    }
  }
  state.day += 1;
  const bits = [];
  if (grew) bits.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (stalled) bits.push(`${stalled} stalled (dry or aphids)`);
  if (weeds) bits.push(`${weeds} weed${weeds > 1 ? 's' : ''} sprouted`);
  if (pests) bits.push(`aphids on ${pests} plant${pests > 1 ? 's' : ''}`);
  state.dayReport = bits.length ? bits.join(' · ') : 'A quiet night in the garden.';
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    const won = state.earned >= GOAL_COINS;
    say(state, won
      ? `Season complete! You earned ${state.earned} coins — the garden thrives!`
      : `Season complete! You earned ${state.earned} coins of the ${GOAL_COINS} goal.`);
  } else {
    say(state, `Day ${state.day} — ${state.dayReport}`);
  }
}

/** Grade for the season-end screen. */
export function gradeFor(state) {
  if (state.earned >= 2500) return 'S';
  if (state.earned >= GOAL_COINS) return 'A';
  if (state.earned >= 1000) return 'B';
  if (state.earned >= 500) return 'C';
  return 'D';
}

/** The cheapest seed the player can still afford, for the autopilot. */
export function affordableCrop(state) {
  for (const id of CROP_ORDER) {
    if (state.coins >= CROPS[id].seedPrice) return id;
  }
  return null;
}
