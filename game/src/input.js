// Input only: mouse position and clicks mapped into the playfield's logical
// coordinates, and the keyboard. It never changes the game itself — it hands the
// main loop small action flags, and the loop decides what they mean.
import { INVENTORY } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_HINT = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas, view) {
  let actions = 0;
  let mouse = { x: -100, y: -100, inside: false };
  let clicked = null;
  let keySelect = null;
  let cycle = 0;

  // The canvas fills the window while the 1280x720 playfield is centred inside it,
  // so a pointer maps through the same fit-and-centre the renderer uses.
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse = { x: point.x, y: point.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -100, y: -100, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicked = toLogical(event);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    else if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    else if (key === 'r') actions |= ACTION_RESTART;
    else if (key === 'h') actions |= ACTION_HINT;
    else if (key === 'm') actions |= ACTION_MUTE;
    else if (key === 'tab') {
      cycle += 1;
      event.preventDefault();
    } else if (key === '1' || key === '2' || key === '3' || key === '4') keySelect = Number(key);
  });

  return {
    get mouse() {
      return mouse;
    },
    takeClick() {
      const point = clicked;
      clicked = null;
      return point;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeKeySelect() {
      const taken = keySelect;
      keySelect = null;
      return taken;
    },
    takeCycle() {
      const taken = cycle;
      cycle = 0;
      return taken;
    },
  };
}

/** Which inventory slot, if any, a logical point falls in. */
export function inventorySlotAt(state, x, y) {
  const slotX0 = INVENTORY.x + 150;
  for (let i = 0; i < INVENTORY.slots; i += 1) {
    const sx = slotX0 + i * (INVENTORY.slot + INVENTORY.gap);
    const sy = INVENTORY.y + 4;
    if (x >= sx && x <= sx + INVENTORY.slot && y >= sy && y <= sy + INVENTORY.slot) return i;
  }
  return -1;
}
