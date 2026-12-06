// The screenshot scenes behind ?shot=start|play|end. Each one sets the real game
// state directly — the same flags, inventory and dialogue a player would have at that
// point — so the frame is what a short game really looks like, and the same seed
// always gives the same frame. No autoplay, no shortcuts: the play scene is a state
// a player reaches by opening the drawer, taking the key and the oil, and unlocking
// the door; the end scene is the state of a finished game.
import { DAWN_SECONDS } from './config.js';
import { resetState } from './state.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  resetState(state);
  if (name !== 'play' && name !== 'end') {
    state.screen = SCREEN_TITLE;
    state.dialogue = {
      speaker: 'Keeper Marlow',
      text: 'The lamp is dark, and dawn is coming. Find what the room is hiding.',
    };
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // Mid-play: the key and the oil can are already in the inventory, the door stands
  // open, the keeper stands by the great lamp with the oil can in hand.
  state.drawerOpen = true;
  state.keyTaken = true;
  state.cabinetOpen = true;
  state.oilTaken = true;
  state.doorUnlocked = true;
  state.doorOpen = true;
  state.inventory = ['key', 'oil'];
  state.selected = 'oil';
  state.keeperX = 640;
  state.keeperTarget = 640;
  state.keeperFacing = 1;
  state.timeLeft = 150;
  state.elapsed = DAWN_SECONDS - 150;
  state.hovered = 'lamp';
  state.dialogue = {
    speaker: 'Keeper Marlow',
    text: 'The door stands open. The great lamp waits — oil first, then the wick, then a clean lens.',
  };
  if (name === 'end') {
    state.lampOiled = true;
    state.lensPolished = true;
    state.lampLit = true;
    state.won = true;
    state.screen = SCREEN_WIN;
    state.inventory = ['key'];
    state.selected = null;
    state.hovered = null;
    state.timeLeft = 96;
    state.elapsed = DAWN_SECONDS - 96;
    state.clicks = 14;
    state.score = 1000 + 96 * 5 + 150;
    state.scoreBreakdown = { timeBonus: 96 * 5, hintBonus: 150 };
    state.dialogue = {
      speaker: 'Keeper Marlow',
      text: 'The light catches — and holds. Dawn will find the ships safe.',
    };
    return { screen: SCREEN_WIN, best: state.score };
  }
  state.screen = SCREEN_PLAY;
  return { screen: SCREEN_PLAY, best: 0 };
}
