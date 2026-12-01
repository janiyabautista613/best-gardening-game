// Embergarden — main: boot the canvas, run the frame loop, and wire the
// mouse and keyboard to the game. A ?shot=cover|harvest|end URL stages a
// screenshot scene instead of the title screen; a ?seed= number fixes the
// random garden events. window.__shotReady tells the screenshot tool the
// frame is painted, and window.__game exposes the state for playtests.

import { VIEW, mulberry32 } from './config.js';
import { createState } from './state.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import { handleClick, handleKey } from './input.js';
import { sounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const rng = mulberry32(Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647));

let state;
let screen = SCREEN_TITLE;
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName);
  state = staged.state;
  screen = staged.screen;
} else {
  state = createState(rng);
}

// The test hook: the live state, the screen, and a way to read the message.
window.__game = {
  state: () => state,
  screen: () => screen,
  newGame() {
    state = createState(mulberry32(20261202));
    screen = SCREEN_TITLE;
  },
};

let mouse = null;
let lastMessage = '';

function setScreen(next) {
  screen = next;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  mouse = toGameCoords(event);
});
canvas.addEventListener('pointerleave', () => {
  mouse = null;
});
canvas.addEventListener('pointerdown', (event) => {
  const point = toGameCoords(event);
  mouse = point;
  handleClick(state, screen, setScreen, sounds, point.x, point.y);
  if (state.over && screen !== SCREEN_OVER) setScreen(SCREEN_OVER);
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
  handleKey(state, screen, setScreen, sounds, event.key);
  if (state.over && screen !== SCREEN_OVER) setScreen(SCREEN_OVER);
});

function frame() {
  draw(ctx, state, screen, mouse);
  if (state.message !== lastMessage) {
    lastMessage = state.message;
    status.textContent = state.message;
  }
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
