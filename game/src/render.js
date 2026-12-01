// Embergarden — render: everything on the canvas, drawn with plain shapes.
// One draw(state) call paints the whole screen: top bar, season calendar,
// seed pouch, tools, the beds with their crops, basket, well, goal, messages,
// and the title / season-end screens over the top.

import {
  CROP_ORDER, CROPS, END_DAY_BUTTON, GARDEN, GOAL_COINS, PANELS, SEASON_DAYS, SEASONS,
  STAGE_NAMES, TOTAL_DAYS, VIEW, seasonForDay, starCropForSeason,
} from './config.js';
import { gradeFor, isRipe, stageOf } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = '#fff8e7') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/** Where a bed sits on the canvas. */
export function bedRect(bed) {
  return {
    x: GARDEN.x + bed.col * (GARDEN.bedW + GARDEN.gapX),
    y: GARDEN.y + bed.row * (GARDEN.bedH + GARDEN.gapY),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

/** Seed-card rectangles, in CROP_ORDER, for hit-testing and drawing. */
export function seedCardRects() {
  const p = PANELS.seeds;
  return CROP_ORDER.map((id, i) => ({
    id,
    x: p.x + 10, y: p.y + 52 + i * 92, w: p.w - 20, h: 84,
    buy: { x: p.x + p.w - 76, y: p.y + 52 + i * 92 + 46, w: 64, h: 26 },
  }));
}

export function toolRects() {
  const p = PANELS.tools;
  return {
    can: { x: p.x + 10, y: p.y + 34, w: 120, h: 62 },
    seeds: { x: p.x + 140, y: p.y + 34, w: 120, h: 62 },
  };
}

export function wellRect() {
  const p = PANELS.well;
  return { x: p.x + 10, y: p.y + 40, w: p.w - 20, h: 74 };
}

export function startButtonRect() {
  return { x: VIEW.width / 2 - 130, y: 560, w: 260, h: 56 };
}

export function restartButtonRect() {
  return { x: VIEW.width / 2 - 130, y: 636, w: 260, h: 56 };
}

/**
 * What sits under a point: a bed, a seed card (or its buy button), a tool,
 * the well, the end-day button, or the title/restart button.
 */
export function hitTest(state, x, y, screen) {
  if (screen === SCREEN_TITLE) {
    const b = startButtonRect();
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { kind: 'start' };
    return { kind: 'none' };
  }
  if (screen === SCREEN_OVER) {
    const b = restartButtonRect();
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { kind: 'restart' };
    return { kind: 'none' };
  }
  const e = END_DAY_BUTTON;
  if (x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h) return { kind: 'endday' };
  for (const card of seedCardRects()) {
    if (x >= card.buy.x && x <= card.buy.x + card.buy.w && y >= card.buy.y && y <= card.buy.y + card.buy.h) {
      return { kind: 'buy', crop: card.id };
    }
    if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
      return { kind: 'seed', crop: card.id };
    }
  }
  const tools = toolRects();
  if (x >= tools.can.x && x <= tools.can.x + tools.can.w && y >= tools.can.y && y <= tools.can.y + tools.can.h) {
    return { kind: 'tool', tool: 'can' };
  }
  if (x >= tools.seeds.x && x <= tools.seeds.x + tools.seeds.w && y >= tools.seeds.y && y <= tools.seeds.y + tools.seeds.h) {
    return { kind: 'tool', tool: 'seed' };
  }
  const w = wellRect();
  if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return { kind: 'well' };
  for (const bed of state.beds) {
    const r = bedRect(bed);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'bed', bed };
  }
  return { kind: 'none' };
}

// ---- the plants -----------------------------------------------------------

function drawLeaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, bed, r) {
  const crop = CROPS[bed.crop];
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 42;
  const stage = stageOf(bed);
  if (stage === 0) {
    // Just-sown seeds: three little dots in a row on the soil.
    ctx.fillStyle = '#d8c49a';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 22, base - 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'sown', cx, base - 26, 12, '#e8d5b0', 'bold', 'center');
    return;
  }
  if (stage === 1) {
    // Sprout: a pair of tiny leaves on a stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 26);
    ctx.stroke();
    drawLeaf(ctx, cx - 8, base - 28, 11, crop.leaf, -0.5);
    drawLeaf(ctx, cx + 8, base - 28, 11, crop.leaf, 0.5);
    return;
  }
  if (stage === 2) {
    // Leafy: a bush of leaves.
    for (const [dx, dy, s, a] of [[-26, -16, 18, -0.7], [0, -30, 20, 0], [26, -16, 18, 0.7], [-12, -8, 16, -0.3], [12, -8, 16, 0.3]]) {
      drawLeaf(ctx, cx + dx, base + dy, s, crop.leaf, a);
    }
    return;
  }
  // Flowering and ripe share the bush, then add flowers or fruit.
  for (const [dx, dy, s, a] of [[-30, -18, 20, -0.7], [0, -34, 22, 0], [30, -18, 20, 0.7], [-14, -10, 18, -0.3], [14, -10, 18, 0.3]]) {
    drawLeaf(ctx, cx + dx, base + dy, s, crop.leaf, a);
  }
  if (stage === 3) {
    ctx.fillStyle = crop.flower;
    for (const [dx, dy] of [[-18, -30], [14, -38], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.flower;
    }
    return;
  }
  // Ripe: the crop itself, big and unmistakable.
  if (bed.crop === 'lettuce') {
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(cx, base - 22, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(cx - 12, base - 30, 12, 0, Math.PI * 2);
    ctx.arc(cx + 12, base - 30, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (bed.crop === 'pepper') {
    for (const dx of [-20, 0, 20]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.ellipse(cx + dx, base - 24, 9, 15, dx * 0.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f7d32';
      ctx.fillRect(cx + dx - 2, base - 42, 4, 6);
    }
  } else if (bed.crop === 'melon') {
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.ellipse(cx, base - 22, 32, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4f7d3a';
    ctx.lineWidth = 2;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base - 42);
      ctx.quadraticCurveTo(cx + dx + 6, base - 22, cx + dx, base - 2);
      ctx.stroke();
    }
  } else {
    // Pumpkin: ribbed and round, with a curly stem.
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.ellipse(cx, base - 20, 34, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a10';
    ctx.lineWidth = 2;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base - 44);
      ctx.quadraticCurveTo(cx + dx + 5, base - 20, cx + dx, base + 4);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base - 44);
    ctx.quadraticCurveTo(cx + 6, base - 56, cx + 14, base - 52);
    ctx.stroke();
  }
  // A ripe crop sparkles so the player can spot it at a glance.
  ctx.fillStyle = '#fff8c9';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', cx - 34, base - 52);
  ctx.fillText('✦', cx + 34, base - 44);
}

function drawWeed(ctx, r) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 42;
  ctx.strokeStyle = '#3a7d2c';
  ctx.lineWidth = 3;
  for (const a of [-0.6, -0.25, 0, 0.25, 0.6]) {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + a * 40, base - 30, cx + a * 55, base - 52);
    ctx.stroke();
  }
  text(ctx, 'weed — click to pull', cx, r.y + 30, 12, '#3a5a1e', 'bold', 'center');
}

function drawPest(ctx, r) {
  const cx = r.x + r.w / 2;
  const cy = r.y + 62;
  ctx.fillStyle = '#222';
  for (const [dx, dy] of [[-14, -6], [0, 4], [14, -4]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- the watering can and the gardener ------------------------------------

export function drawCan(ctx, x, y, scale, waterFrac) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Spout with droplets.
  ctx.strokeStyle = '#7a7f8a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-34, -20);
  ctx.stroke();
  ctx.fillStyle = '#8ec6e8';
  for (const [dx, dy] of [[-40, -12], [-46, -4], [-38, 2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body, filled to the water level.
  ctx.fillStyle = '#5a93bd';
  roundRect(ctx, -16, -18, 34, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#8ec6e8';
  const fillH = 24 * waterFrac;
  ctx.fillRect(-13, -18 + 27 - fillH, 28, fillH);
  // Handle.
  ctx.strokeStyle = '#7a7f8a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.quadraticCurveTo(30, -4, 18, 8);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, x, y, tool, waterFrac, selectedCrop) {
  // A small gardener standing by the beds: straw hat, apron, and the tool
  // they are holding — the watering can when it is in hand.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(x, y - 58, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a93c';
  ctx.fillRect(x - 13, y - 78, 26, 20);
  ctx.fillStyle = '#f7c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 44, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5da244';
  roundRect(ctx, x - 16, y - 30, 32, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#3f6d2e';
  ctx.fillRect(x - 16, y - 30, 32, 10);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 12, y + 4, 8, 22);
  ctx.fillRect(x + 4, y + 4, 8, 22);
  if (tool === 'can') {
    drawCan(ctx, x + 26, y - 12, 0.9, waterFrac);
    text(ctx, 'can in hand', x, y + 40, 12, '#3f6d2e', 'bold', 'center');
  } else {
    const crop = CROPS[selectedCrop];
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(x + 26, y - 12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(x + 26, y - 12, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.short} seeds`, x, y + 40, 12, '#3f6d2e', 'bold', 'center');
  }
}

// ---- the whole screen ------------------------------------------------------

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonForDay(state.day)];
  ctx.fillStyle = '#3f6d2e';
  ctx.fillRect(0, 0, VIEW.width, 56);
  text(ctx, '🌻 EMBERGARDEN', 20, 28, 26, '#fff8e7', 'bold');
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS}  ·  ${season.name}`, 330, 28, 20, '#ffe9a8', 'bold');
  text(ctx, `🪙 ${state.coins} coins`, 640, 28, 20, '#fff8e7', 'bold');
  text(ctx, `Earned ${state.earned} / ${GOAL_COINS} goal`, 830, 28, 16, '#cfe8b0');
  const e = END_DAY_BUTTON;
  ctx.fillStyle = state.over ? '#8a8f98' : '#f2c14e';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, state.over ? 'Season over' : 'End Day  ⏎', e.x + e.w / 2, e.y + e.h / 2 + 1, 17, '#3a2c10', 'bold', 'center');
}

function drawCalendar(ctx, state) {
  const p = PANELS.calendar;
  panel(ctx, p.x, p.y, p.w, p.h, '#fdf6e3');
  text(ctx, 'SEASON', p.x + 8, p.y + 13, 11, '#6b4a2a', 'bold');
  // Day cells stop short of the right edge, leaving room for the star-crop note.
  const cellW = (p.w - 86 - 300) / TOTAL_DAYS;
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const s = seasonForDay(day);
    const x = p.x + 86 + (day - 1) * cellW;
    ctx.fillStyle = SEASONS[s].color;
    roundRect(ctx, x + 1, p.y + 6, cellW - 2, 24, 4);
    ctx.fill();
    if (day === state.day) {
      ctx.strokeStyle = '#3a2c10';
      ctx.lineWidth = 2;
      roundRect(ctx, x + 1, p.y + 6, cellW - 2, 24, 4);
      ctx.stroke();
    }
    if (day % SEASON_DAYS === 1) {
      text(ctx, SEASONS[s].name.slice(0, 3), x + cellW / 2, p.y + 38, 10, SEASONS[s].dark, 'bold', 'center');
    }
    if (day === state.day) text(ctx, '▼', x + cellW / 2, p.y + 38, 10, '#3a2c10', 'bold', 'center');
  }
  text(ctx, `★ ${CROPS[starCropForSeason(seasonForDay(state.day))].name} pays double`, p.x + p.w - 8, p.y + 13, 12, '#8a5a10', 'bold', 'right');
  text(ctx, 'this season', p.x + p.w - 8, p.y + 32, 11, '#8a5a10', 'normal', 'right');
}

function drawSeedPanel(ctx, state) {
  const p = PANELS.seeds;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '🌱 SEED POUCH', p.x + 14, p.y + 22, 17, '#3f6d2e', 'bold');
  text(ctx, 'click a seed, then a bed', p.x + 14, p.y + 40, 12, '#8a6a3a');
  for (const card of seedCardRects()) {
    const crop = CROPS[card.id];
    const selected = state.tool === 'seed' && state.selectedCrop === card.id;
    const isStar = starCropForSeason(seasonForDay(state.day)) === card.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d99a1f' : '#d8c49a';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    text(ctx, `${crop.name}${isStar ? '  ★ 2×' : ''}`, card.x + 10, card.y + 16, 15, '#3a2c10', 'bold');
    text(ctx, crop.blurb, card.x + 10, card.y + 36, 11, '#6b5a3a');
    text(ctx, `own ${state.seeds[card.id]}  ·  sells ${crop.sellPrice}${isStar ? '×2' : ''}`, card.x + 10, card.y + 58, 12, '#3f6d2e');
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#5da244' : '#a8a294';
    roundRect(ctx, card.buy.x, card.buy.y, card.buy.w, card.buy.h, 6);
    ctx.fill();
    text(ctx, `Buy ${crop.seedPrice}🪙`, card.buy.x + card.buy.w / 2, card.buy.y + 14, 12, '#fff', 'bold', 'center');
  }
}

function drawToolPanel(ctx, state) {
  const p = PANELS.tools;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '🧰 TOOLS  (1–4 seeds · W can)', p.x + 14, p.y + 20, 14, '#3f6d2e', 'bold');
  const tools = toolRects();
  const canOn = state.tool === 'can';
  ctx.fillStyle = canOn ? '#cfe8ff' : '#f3ead2';
  roundRect(ctx, tools.can.x, tools.can.y, tools.can.w, tools.can.h, 10);
  ctx.fill();
  ctx.strokeStyle = canOn ? '#5a93bd' : '#d8c49a';
  ctx.lineWidth = canOn ? 3 : 1;
  ctx.stroke();
  drawCan(ctx, tools.can.x + 40, tools.can.y + 36, 0.8, state.canWater / 100);
  text(ctx, `Can ${state.canWater}%`, tools.can.x + 74, tools.can.y + 30, 13, '#3a2c10', 'bold');
  ctx.fillStyle = '#8ec6e8';
  ctx.fillRect(tools.can.x + 74, tools.can.y + 42, 36 * (state.canWater / 100), 8);
  ctx.strokeStyle = '#5a93bd';
  ctx.strokeRect(tools.can.x + 74, tools.can.y + 42, 36, 8);
  const seedOn = state.tool === 'seed';
  ctx.fillStyle = seedOn ? '#ffe9a8' : '#f3ead2';
  roundRect(ctx, tools.seeds.x, tools.seeds.y, tools.seeds.w, tools.seeds.h, 10);
  ctx.fill();
  ctx.strokeStyle = seedOn ? '#d99a1f' : '#d8c49a';
  ctx.lineWidth = seedOn ? 3 : 1;
  ctx.stroke();
  text(ctx, '🌱 Seeds', tools.seeds.x + 60, tools.seeds.y + 22, 14, '#3a2c10', 'bold', 'center');
  text(ctx, CROPS[state.selectedCrop].name, tools.seeds.x + 60, tools.seeds.y + 44, 12, '#6b5a3a', 'bold', 'center');
}

function drawBed(ctx, state, bed) {
  const r = bedRect(bed);
  const ripe = isRipe(bed);
  // Soil: darker and richer the wetter it is.
  const wet = bed.moisture / 100;
  ctx.fillStyle = wet > 0.4 ? '#5b3a1e' : wet > 0 ? '#6e4525' : '#8a5a30';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = ripe ? '#f2c14e' : '#6b4a2a';
  ctx.lineWidth = ripe ? 3 : 2;
  ctx.stroke();
  // Soil rows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 12, r.y + 40 + i * 34);
    ctx.lineTo(r.x + r.w - 12, r.y + 40 + i * 34);
    ctx.stroke();
  }
  // Moisture bar. The "damp" label hides when a ripe crop claims the line.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(r.x + 10, r.y + r.h - 16, r.w - 20, 7);
  ctx.fillStyle = '#4aa3df';
  ctx.fillRect(r.x + 10, r.y + r.h - 16, (r.w - 20) * wet, 7);
  if (bed.crop) {
    text(ctx, CROPS[bed.crop].name, r.x + r.w / 2, r.y + 18, 13, '#ffe9c9', 'bold', 'center');
    drawCrop(ctx, bed, r);
    if (ripe) text(ctx, 'RIPE — click to harvest!', r.x + r.w / 2, r.y + r.h - 30, 12, '#ffe14d', 'bold', 'center');
    else if (bed.pest) text(ctx, 'aphids! click to shoo', r.x + r.w / 2, r.y + r.h - 30, 12, '#ffb0a0', 'bold', 'center');
    else {
      text(ctx, wet > 0 ? '💧 damp' : 'dry soil', r.x + 10, r.y + r.h - 26, 11, '#ffe9c9', 'bold');
      text(ctx, STAGE_NAMES[stageOf(bed)], r.x + r.w - 10, r.y + r.h - 26, 11, '#ffe9c9', 'bold', 'right');
    }
  } else if (bed.weed) {
    drawWeed(ctx, r);
  } else {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + 26, 13, '#e8d5b0', 'bold', 'center');
    text(ctx, 'plant a seed here', r.x + r.w / 2, r.y + r.h / 2, 12, '#d8c49a', 'normal', 'center');
  }
  if (bed.pest) drawPest(ctx, r);
}

function drawBasket(ctx, state) {
  const p = PANELS.basket;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '🧺 HARVEST BASKET', p.x + 14, p.y + 22, 16, '#3f6d2e', 'bold');
  let y = p.y + 52;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    text(ctx, `${crop.name}`, p.x + 14, y, 14, '#3a2c10');
    text(ctx, `× ${state.basket[id]}`, p.x + p.w - 14, y, 14, '#3f6d2e', 'bold', 'right');
    y += 30;
  }
  ctx.strokeStyle = '#d8c49a';
  ctx.beginPath();
  ctx.moveTo(p.x + 14, y + 4);
  ctx.lineTo(p.x + p.w - 14, y + 4);
  ctx.stroke();
  text(ctx, `Harvested: ${state.harvested} crops`, p.x + 14, y + 24, 13, '#6b5a3a');
  text(ctx, `Sold for: ${state.sold} coins`, p.x + 14, y + 46, 13, '#6b5a3a');
}

function drawWell(ctx, state) {
  const p = PANELS.well;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '💧 THE WELL', p.x + 14, p.y + 22, 16, '#3f6d2e', 'bold');
  const w = wellRect();
  ctx.fillStyle = '#cfe8ff';
  roundRect(ctx, w.x, w.y, w.w, w.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5a93bd';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5a93bd';
  ctx.beginPath();
  ctx.ellipse(w.x + w.w / 2, w.y + 44, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6d9e';
  ctx.beginPath();
  ctx.ellipse(w.x + w.w / 2, w.y + 44, 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, state.canWater >= 100 ? 'Can is full' : 'Click to refill the can', w.x + w.w / 2, w.y + 64, 12, '#2f6d9e', 'bold', 'center');
}

function drawGoal(ctx, state) {
  const p = PANELS.goal;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '🎯 SEASON GOAL', p.x + 14, p.y + 22, 16, '#3f6d2e', 'bold');
  text(ctx, `Earn ${GOAL_COINS} coins by Day ${TOTAL_DAYS}.`, p.x + 14, p.y + 50, 13, '#3a2c10');
  const frac = Math.min(1, state.earned / GOAL_COINS);
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, p.x + 14, p.y + 66, p.w - 28, 16, 8);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#5da244' : '#f2c14e';
  roundRect(ctx, p.x + 14, p.y + 66, (p.w - 28) * frac, 16, 8);
  ctx.fill();
  text(ctx, `${state.earned} / ${GOAL_COINS} coins`, p.x + 14, p.y + 102, 13, '#3f6d2e', 'bold');
  text(ctx, `Days left: ${Math.max(0, TOTAL_DAYS - state.day + 1)}`, p.x + 14, p.y + 124, 13, '#6b5a3a');
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = '#3f6d2e';
  roundRect(ctx, 312, 734, 952, 52, 12);
  ctx.fill();
  text(ctx, `💬 ${state.message}`, 328, 752, 15, '#fff8e7', 'bold');
  if (state.dayReport) text(ctx, state.dayReport, 328, 774, 12, '#cfe8b0');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '🌻 EMBERGARDEN 🌻', VIEW.width / 2, 150, 54, '#ffe9a8', 'bold', 'center');
  text(ctx, 'A little garden, one season, and a watering can.', VIEW.width / 2, 210, 22, '#fff8e7', 'normal', 'center');
  const lines = [
    'Plant seeds from your pouch, water them with the can,',
    'and harvest them ripe for coins. Water carries over —',
    'a damp bed grows overnight, a dry one stalls.',
    'Each season has a star crop that pays DOUBLE.',
    'Weeds steal beds, aphids stall plants. Earn 1500 coins',
    'before Day 28 ends and the season is yours.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 280 + i * 30, 18, '#e8f7c9', 'normal', 'center'));
  text(ctx, 'Click a seed, then a bed · W for the watering can · Enter ends the day', VIEW.width / 2, 500, 16, '#ffe9a8', 'normal', 'center');
  const b = startButtonRect();
  ctx.fillStyle = '#f2c14e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, '▶  Start planting', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#3a2c10', 'bold', 'center');
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const won = state.earned >= GOAL_COINS;
  text(ctx, won ? '🌻 Season complete!' : '🍂 Season over', VIEW.width / 2, 140, 48, '#ffe9a8', 'bold', 'center');
  text(ctx, `Grade ${gradeFor(state)}  ·  ${state.earned} coins earned  ·  ${state.harvested} crops harvested`, VIEW.width / 2, 200, 22, '#fff8e7', 'bold', 'center');
  const rows = [
    ['Coins earned', `${state.earned}`],
    ['Crops harvested', `${state.harvested}`],
    ['Coins from sales', `${state.sold}`],
    ['Seeds left in pouch', `${CROP_ORDER.reduce((n, id) => n + state.seeds[id], 0)}`],
    ['Goal', won ? `${GOAL_COINS} coins — REACHED!` : `${GOAL_COINS} coins — not quite`],
  ];
  let y = 270;
  for (const [label, value] of rows) {
    text(ctx, label, VIEW.width / 2 - 180, y, 18, '#e8f7c9');
    text(ctx, value, VIEW.width / 2 + 180, y, 18, '#fff8e7', 'bold', 'right');
    y += 36;
  }
  text(ctx, won ? 'The garden thrives. Come back next season!' : 'The beds rest. Try a new planting plan next season!', VIEW.width / 2, 480, 18, '#ffe9a8', 'normal', 'center');
  const b = restartButtonRect();
  ctx.fillStyle = '#f2c14e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, '↻  Play again', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#3a2c10', 'bold', 'center');
}

/** Paint the whole screen for the given screen (title / play / over). */
export function draw(ctx, state, screen, mouse) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  // Grass background with a soft path through the beds.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#9ed67a');
  g.addColorStop(1, '#7cbf5e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#e8d5a8';
  ctx.fillRect(296, 116, 716, 612);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSeedPanel(ctx, state);
  drawToolPanel(ctx, state);
  for (const bed of state.beds) drawBed(ctx, state, bed);
  drawBasket(ctx, state);
  drawWell(ctx, state);
  drawGoal(ctx, state);
  drawMessageBar(ctx, state);
  // The gardener stands in the bottom-left corner, can in hand when watering.
  drawGardener(ctx, 150, 742, state.tool, state.canWater / 100, state.selectedCrop);
  // The watering can follows the mouse while the can tool is in hand.
  if (screen === SCREEN_PLAY && state.tool === 'can' && mouse) {
    drawCan(ctx, mouse.x, mouse.y - 6, 1, state.canWater / 100);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER) drawOver(ctx, state);
}
