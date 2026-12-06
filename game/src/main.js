// Boot and the one loop: clicks and keys are read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// five screens: title, play, paused, win and lose.
//
// ?seed=N fixes the night's details. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { clickHotspot, createGameState, hintFor, hotspotAt, resetState, updateGame, visibleHotspots } from './state.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput, inventorySlotAt } from './input.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGameState(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas, renderer.view);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, { x: 795, y: 300, inside: true }, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hoverIndex = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetState(state);
    state.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
    accumulator = 0;
    announce('Playing. The lamp is dark, and dawn is coming.');
  }

  function finishGame() {
    screen = state.screen;
    if (state.won && state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(state.won ? `The light is lit. Score ${state.score}.` : 'Dawn broke in darkness.');
  }

  function handleClick(point) {
    if (!point) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_WIN || screen === SCREEN_LOSE) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const slot = inventorySlotAt(state, point.x, point.y);
    if (slot >= 0) {
      const item = state.inventory[slot];
      if (item) {
        state.selected = state.selected === item ? null : item;
        audio.click();
      }
      return;
    }
    const spot = hotspotAt(state, point.x, point.y);
    if (spot) clickHotspot(state, spot, audio);
  }

  function handleActions() {
    const actions = input.takeActions();
    const keySelect = input.takeKeySelect();
    const cycles = input.takeCycle();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (keySelect !== null && screen === SCREEN_PLAY) {
      const item = state.inventory[keySelect - 1];
      if (item) {
        state.selected = state.selected === item ? null : item;
        audio.click();
      }
    }
    if (cycles > 0 && screen === SCREEN_PLAY) {
      const spots = visibleHotspots(state);
      hoverIndex = (hoverIndex + cycles) % spots.length;
      state.hovered = spots[hoverIndex].id;
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_WIN || screen === SCREEN_LOSE || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) {
      state.hintsUsed += 1;
      state.dialogue = { speaker: 'Keeper Marlow', text: hintFor(state) };
      audio.talk();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick(input.takeClick());
    if (screen === SCREEN_PLAY) {
      const mouse = input.mouse;
      state.hovered = mouse.inside ? (hotspotAt(state, mouse.x, mouse.y) || {}).id || null : null;
      while (accumulator >= STEP) {
        updateGame(state, STEP, audio);
        accumulator -= STEP;
        if (state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE) {
          finishGame();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    canvas.style.cursor = state.hovered ? 'pointer' : 'default';
    renderer.draw(state, screen, best, input.mouse, now);
  }

  // Leaving the tab pauses a running game rather than letting dawn break unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Last Light. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
