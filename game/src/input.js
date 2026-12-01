// Embergarden — input: mouse clicks and keys, translated into game actions.
// Hit-testing lives in render.js; this file only decides what a hit means.

import { CROP_ORDER } from './config.js';
import {
  TOOL_CAN, TOOL_SEED, buySeed, clearWeed, endDay, harvestBed, isRipe,
  plantSeed, refillCan, shooPest, waterBed,
} from './state.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, hitTest } from './render.js';

/**
 * Handle one click at canvas coordinates (x, y). `screen` is the current
 * screen; `setScreen` moves between title / play / over; `sounds` plays the
 * matching blip. Returns nothing; the state is mutated in place.
 */
export function handleClick(state, screen, setScreen, sounds, x, y) {
  const hit = hitTest(state, x, y, screen);
  if (screen === SCREEN_TITLE) {
    if (hit.kind === 'start') {
      setScreen(SCREEN_PLAY);
      sounds.start();
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (hit.kind === 'restart') {
      setScreen(SCREEN_TITLE);
      sounds.start();
    }
    return;
  }
  if (screen !== SCREEN_PLAY || state.over) return;
  switch (hit.kind) {
    case 'endday':
      endDay(state);
      sounds.day();
      if (state.over) setScreen(SCREEN_OVER);
      break;
    case 'seed':
      state.tool = TOOL_SEED;
      state.selectedCrop = hit.crop;
      sounds.select();
      break;
    case 'buy':
      if (buySeed(state, hit.crop)) sounds.coin();
      break;
    case 'tool':
      state.tool = hit.tool === 'can' ? TOOL_CAN : TOOL_SEED;
      sounds.select();
      break;
    case 'well':
      if (refillCan(state)) sounds.water();
      break;
    case 'bed': {
      const bed = hit.bed;
      if (bed.weed) {
        if (clearWeed(state, bed)) sounds.pull();
      } else if (bed.pest) {
        if (shooPest(state, bed)) sounds.pull();
      } else if (isRipe(bed)) {
        if (harvestBed(state, bed)) sounds.coin();
      } else if (state.tool === TOOL_CAN) {
        if (waterBed(state, bed)) sounds.water();
      } else if (bed.crop) {
        state.message = `That ${bed.crop} is still growing — water it and wait for tonight.`;
      } else if (plantSeed(state, bed)) {
        sounds.plant();
      }
      break;
    }
    default:
      break;
  }
}

/** Keys: 1–4 pick a seed, W takes the can, Enter/Space ends the day. */
export function handleKey(state, screen, setScreen, sounds, key) {
  if (screen === SCREEN_TITLE && (key === 'Enter' || key === ' ')) {
    setScreen(SCREEN_PLAY);
    sounds.start();
    return;
  }
  if (screen === SCREEN_OVER && (key === 'Enter' || key === ' ')) {
    setScreen(SCREEN_TITLE);
    return;
  }
  if (screen !== SCREEN_PLAY || state.over) return;
  if (key >= '1' && key <= '4') {
    state.tool = TOOL_SEED;
    state.selectedCrop = CROP_ORDER[Number(key) - 1];
    sounds.select();
  } else if (key === 'w' || key === 'W') {
    state.tool = TOOL_CAN;
    sounds.select();
  } else if (key === 'Enter' || key === ' ') {
    endDay(state);
    sounds.day();
    if (state.over) setScreen(SCREEN_OVER);
  }
}
