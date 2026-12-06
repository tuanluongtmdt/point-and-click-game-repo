// The game's state and its rules: what the keeper carries, what the room remembers,
// and what happens when the player clicks a hotspot or uses an item on one. The renderer
// only paints this state; input only calls these functions. Nothing here draws or listens.
import { DAWN_SECONDS, HOTSPOTS, ITEMS, KEEPER } from './config.js';

const KEEPER_LINES = [
  'Forty years I have kept this light, and tonight the lamp went dark.',
  'The drawer, the cabinet, the hook by the window — my hands know where things live.',
  'Dawn is coming. The ships out there are counting on me, whether they know it or not.',
  'If the lens is clouded, the beam scatters like spilt milk. Polish it first.',
];

const GULL_FIRST = 'The gull cocks its head. "Kraa." It has watched this room longer than I have.';
const GULL_HINT_OIL = 'The gull pecks toward the oil cabinet, then at the lamp-room door. Clever bird.';
const GULL_HINT_SHEARS = 'The gull mimes snipping with its beak, then glances at the cabinet. Something in there still waits.';
const GULL_HINT_KEY = 'The gull hops to the desk and back, twice. It knows where the key sleeps.';
const GULL_LATER = 'The gull watches the horizon. It can hear the ships, even if I cannot.';

export function createGameState(random) {
  return {
    random,
    screen: 'title',
    timeLeft: DAWN_SECONDS,
    elapsed: 0,
    keeperX: KEEPER.startX,
    keeperTarget: KEEPER.startX,
    keeperFacing: -1,
    walking: false,
    pendingAction: null,
    hovered: null,
    selected: null,
    inventory: [],
    clicks: 0,
    score: 0,
    // The room's memory: what has been opened, taken, unlocked and lit.
    drawerOpen: false,
    keyTaken: false,
    cabinetOpen: false,
    oilTaken: false,
    shearsTaken: false,
    clothTaken: false,
    doorUnlocked: false,
    doorOpen: false,
    lampOiled: false,
    wickTrimmed: false,
    lensPolished: false,
    lampLit: false,
    gullTalked: 0,
    keeperTalkCount: 0,
    hintsUsed: 0,
    lastTickSecond: null,
    scoreBreakdown: null,
    won: false,
    lost: false,
    dialogue: { speaker: 'Keeper Marlow', text: 'The lamp is dark, and dawn is coming. Find what the room is hiding.' },
  };
}

export function resetState(state) {
  const fresh = createGameState(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function say(state, speaker, text) {
  state.dialogue = { speaker, text };
}

function takeItem(state, id, audio) {
  if (state.inventory.includes(id)) return;
  state.inventory.push(id);
  if (state.selected === null) state.selected = id;
  audio.pickup();
  say(state, 'Keeper Marlow', `Taken: ${ITEMS[id].name}. ${ITEMS[id].hint}`);
}

function hotspotById(id) {
  return HOTSPOTS.find((spot) => spot.id === id) || null;
}

export function hotspotRect(state, spot) {
  if (spot.followsKeeper) {
    return { x: state.keeperX - KEEPER.width / 2, y: KEEPER.floorY - KEEPER.height, width: KEEPER.width, height: KEEPER.height };
  }
  return { x: spot.x, y: spot.y, width: spot.width, height: spot.height };
}

export function hotspotAt(state, x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
    const spot = HOTSPOTS[i];
    if (spot.needsDoor && !state.doorOpen) continue;
    const rect = hotspotRect(state, spot);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) return spot;
  }
  return null;
}

export function visibleHotspots(state) {
  return HOTSPOTS.filter((spot) => !(spot.needsDoor && !state.doorOpen));
}

/** The verb the cursor shows for a hotspot with the currently selected item. */
export function verbFor(state, spot) {
  if (state.selected === 'key' && spot.id === 'door' && !state.doorUnlocked) return 'Unlock';
  if (state.selected === 'oil' && spot.id === 'lamp') return 'Pour oil';
  if (state.selected === 'shears' && spot.id === 'lamp') return state.wickTrimmed ? 'Look' : 'Trim wick';
  if (state.selected === 'cloth' && spot.id === 'lamp') return 'Polish lens';
  if (spot.id === 'drawer') return state.drawerOpen ? (state.keyTaken ? 'Look' : 'Take key') : 'Open';
  if (spot.id === 'cabinet') return state.cabinetOpen ? (state.oilTaken ? (state.shearsTaken ? 'Look' : 'Take shears') : 'Take oil') : 'Open';
  if (spot.id === 'hook') return state.clothTaken ? 'Look' : 'Take cloth';
  if (spot.id === 'door') return state.doorOpen ? 'Look' : state.doorUnlocked ? 'Open' : 'Locked';
  if (spot.id === 'lamp') return state.lampOiled && state.lensPolished ? 'Light the lamp' : 'Look';
  if (spot.id === 'window') return 'Talk to gull';
  if (spot.id === 'keeper') return 'Talk';
  return 'Look';
}

/** Walk the keeper to a hotspot, then act on it. The walk is what makes a click feel answered. */
export function clickHotspot(state, spot, audio) {
  if (!spot || state.won || state.lost || state.screen !== 'play') return;
  state.clicks += 1;
  audio.click();
  const rect = hotspotRect(state, spot);
  const standX = Math.max(90, Math.min(1190, rect.x + rect.width / 2));
  state.keeperTarget = standX;
  state.keeperFacing = standX >= state.keeperX ? 1 : -1;
  state.walking = true;
  state.pendingAction = spot.id;
}

function doAction(state, id, audio) {
  if (id === 'drawer') {
    if (!state.drawerOpen) {
      state.drawerOpen = true;
      audio.pickup();
      say(state, 'Keeper Marlow', 'The drawer sticks, then gives. Inside, wrapped in sailcloth: a brass key.');
    } else if (!state.keyTaken) {
      state.keyTaken = true;
      takeItem(state, 'key', audio);
    } else {
      audio.talk();
      say(state, 'Keeper Marlow', 'Empty now, but for dust and one bent nail.');
    }
    return;
  }
  if (id === 'cabinet') {
    if (!state.cabinetOpen) {
      state.cabinetOpen = true;
      audio.pickup();
      say(state, 'Keeper Marlow', 'The cabinet smells of oil and old storms. An oil can stands inside, half full.');
    } else if (!state.oilTaken) {
      state.oilTaken = true;
      takeItem(state, 'oil', audio);
    } else if (!state.shearsTaken) {
      state.shearsTaken = true;
      takeItem(state, 'shears', audio);
    } else {
      audio.talk();
      say(state, 'Keeper Marlow', 'Only rags now. The oil is in the lamp and the shears are in my pocket.');
    }
    return;
  }
  if (id === 'hook') {
    if (!state.clothTaken) {
      state.clothTaken = true;
      takeItem(state, 'cloth', audio);
    } else {
      audio.talk();
      say(state, 'Keeper Marlow', 'The hook is bare. The cloth is in my pocket now.');
    }
    return;
  }
  if (id === 'door') {
    if (!state.doorUnlocked) {
      if (state.selected === 'key') {
        state.doorUnlocked = true;
        audio.unlockDoor();
        say(state, 'Keeper Marlow', 'The brass key turns like it was made for this door. Because it was.');
      } else {
        audio.fail();
        say(state, 'Keeper Marlow', 'Locked fast. The key must be somewhere in this room — the drawer, perhaps?');
      }
      return;
    }
    if (!state.doorOpen) {
      state.doorOpen = true;
      audio.unlockDoor();
      say(state, 'Keeper Marlow', 'The lamp room breathes cold air. There she stands — the great lamp, dark and waiting.');
      return;
    }
    audio.talk();
    say(state, 'Keeper Marlow', 'The great lamp waits behind the open door. Oil first, then a clean lens.');
    return;
  }
  if (id === 'lamp') {
    if (state.selected === 'oil' && !state.lampOiled) {
      state.lampOiled = true;
      state.inventory = state.inventory.filter((item) => item !== 'oil');
      if (state.selected === 'oil') state.selected = null;
      audio.pickup();
      say(state, 'Keeper Marlow', 'Oil glugs into the reservoir. The wick drinks it up, dark and eager.');
      return;
    }
    if (state.selected === 'cloth' && !state.lensPolished) {
      state.lensPolished = true;
      state.inventory = state.inventory.filter((item) => item !== 'cloth');
      if (state.selected === 'cloth') state.selected = null;
      audio.pickup();
      say(state, 'Keeper Marlow', 'The cloth sweeps the lens clear. Moonlight comes back off the glass like a mirror.');
      return;
    }
    if (state.selected === 'shears' && !state.wickTrimmed) {
      state.wickTrimmed = true;
      audio.pickup();
      say(state, 'Keeper Marlow', 'Snip, snip — the wick is trimmed square. Now she will burn clean, not smoke.');
      return;
    }
    if (state.selected === 'oil' && state.lampOiled) {
      audio.talk();
      say(state, 'Keeper Marlow', 'The reservoir is full already. No sense in spilling good oil.');
      return;
    }
    if (state.selected === 'shears' && state.wickTrimmed) {
      audio.talk();
      say(state, 'Keeper Marlow', 'The wick is trimmed already, square as a sailor’s knot.');
      return;
    }
    if (state.selected === 'cloth' && state.lensPolished) {
      audio.talk();
      say(state, 'Keeper Marlow', 'The lens gleams already. It could catch a star.');
      return;
    }
    if (state.selected) {
      audio.fail();
      say(state, 'Keeper Marlow', `The ${ITEMS[state.selected].name} is no use on the lamp. Oil, a trimmed wick and a clean lens, that is what she wants.`);
      return;
    }
    if (!state.lampOiled) {
      audio.fail();
      say(state, 'Keeper Marlow', 'The wick is dry as old rope. She needs oil before she will burn.');
      return;
    }
    if (!state.wickTrimmed) {
      audio.fail();
      say(state, 'Keeper Marlow', 'The wick is black and ragged. Light her like this and she would smoke, not shine. The shears, perhaps?');
      return;
    }
    if (!state.lensPolished) {
      audio.fail();
      say(state, 'Keeper Marlow', 'The lens is fogged with salt. Light her now and the beam would scatter like spilt milk.');
      return;
    }
    state.lampLit = true;
    state.won = true;
    state.screen = 'win';
    // Scoring: 1000 for the light, 5 a second of night left, and the hint
    // ledger — no hints at all earns +150, each hint asked for costs 50.
    const timeBonus = Math.max(0, Math.round(state.timeLeft)) * 5;
    const hintBonus = state.hintsUsed === 0 ? 150 : -50 * state.hintsUsed;
    state.score = Math.max(0, 1000 + timeBonus + hintBonus);
    state.scoreBreakdown = { timeBonus, hintBonus };
    audio.success();
    say(state, 'Keeper Marlow', 'The light catches — and holds. Dawn will find the ships safe.');
    return;
  }
  if (id === 'window') {
    state.gullTalked += 1;
    audio.gull();
    if (state.gullTalked === 1) say(state, 'The Gull', GULL_FIRST);
    else if (!state.keyTaken) say(state, 'The Gull', GULL_HINT_KEY);
    else if (!state.oilTaken) say(state, 'The Gull', GULL_HINT_OIL);
    else if (!state.shearsTaken) say(state, 'The Gull', GULL_HINT_SHEARS);
    else say(state, 'The Gull', GULL_LATER);
    return;
  }
  if (id === 'keeper') {
    const line = KEEPER_LINES[state.keeperTalkCount % KEEPER_LINES.length];
    state.keeperTalkCount += 1;
    audio.talk();
    say(state, 'Keeper Marlow', line);
  }
}

/** Advance the walk, the dawn timer and the pending action once the keeper arrives. */
export function updateGame(state, dt, audio) {
  if (state.screen !== 'play' || state.won || state.lost) return;
  state.elapsed += dt;
  state.timeLeft = Math.max(0, DAWN_SECONDS - state.elapsed);
  if (state.timeLeft <= 0) {
    state.lost = true;
    state.screen = 'lose';
    audio.fail();
    say(state, 'Keeper Marlow', 'Dawn broke, and the light never answered. The ships sailed blind.');
    return;
  }
  // The last minute ticks: one quiet knock a second, so the pressure is heard.
  if (state.timeLeft <= 60) {
    const whole = Math.ceil(state.timeLeft);
    if (state.lastTickSecond !== whole) {
      state.lastTickSecond = whole;
      audio.tick();
    }
  }
  if (state.walking) {
    const distance = state.keeperTarget - state.keeperX;
    const step = KEEPER.speed * dt;
    if (Math.abs(distance) <= step) {
      state.keeperX = state.keeperTarget;
      state.walking = false;
      const action = state.pendingAction;
      state.pendingAction = null;
      if (action) doAction(state, action, audio);
    } else {
      state.keeperX += Math.sign(distance) * step;
    }
  }
}

/** A hint for the H key — and the objective line: the next thing the room is waiting for. */
export function hintFor(state) {
  if (!state.keyTaken) return 'Something brass glints in the desk drawer.';
  if (!state.oilTaken) return 'The oil cabinet on the wall smells of lamp oil.';
  if (!state.shearsTaken) return 'The cabinet still holds the wick-trimming shears.';
  if (!state.clothTaken) return 'A lens cloth hangs on the hook by the window.';
  if (!state.doorUnlocked) return 'The brass key fits the lamp-room door.';
  if (!state.doorOpen) return 'Open the lamp-room door and look at the great lamp.';
  if (!state.lampOiled) return 'Pour the oil can into the great lamp.';
  if (!state.wickTrimmed) return 'Trim the sooty wick with the wick shears.';
  if (!state.lensPolished) return 'Polish the lens with the lens cloth.';
  return 'Light the great lamp — the ships are waiting.';
}

export { hotspotById };
