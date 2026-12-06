// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The scene is one room: the keeper's quarters under the lamp room.
export const FIELD = { width: 1280, height: 720 };

// The dialogue bar sits above the inventory strip; the painted scene fills the rest.
export const DIALOGUE = { x: 24, y: 566, width: 1232, height: 66 };
export const INVENTORY = { x: 24, y: 644, width: 1232, height: 64, slots: 4, slot: 56, gap: 12 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// Seconds of night left before dawn breaks and the ships lose the light.
export const DAWN_SECONDS = 240;

export const KEEPER = {
  startX: 600,
  speed: 300,
  floorY: 540,
  width: 64,
  height: 150,
};

// Hotspots, in the order Tab cycles them. Each rect is in logical coordinates.
export const HOTSPOTS = [
  { id: 'drawer', label: 'Desk Drawer', x: 150, y: 428, width: 210, height: 74 },
  { id: 'cabinet', label: 'Oil Cabinet', x: 470, y: 196, width: 170, height: 210 },
  { id: 'hook', label: 'Cloth Hook', x: 948, y: 296, width: 90, height: 80 },
  { id: 'door', label: 'Lamp-Room Door', x: 700, y: 150, width: 190, height: 392 },
  { id: 'lamp', label: 'Great Lamp', x: 726, y: 210, width: 138, height: 250, needsDoor: true },
  { id: 'window', label: 'Round Window', x: 962, y: 60, width: 190, height: 190 },
  { id: 'keeper', label: 'Keeper Marlow', x: 0, y: 0, width: 0, height: 0, followsKeeper: true },
];

export const ITEMS = {
  key: { name: 'Brass Key', key: '1', hint: 'It fits the lamp-room door, I would wager.' },
  oil: { name: 'Oil Can', key: '2', hint: 'Lamp oil, still half full. Smells of the sea.' },
  cloth: { name: 'Lens Cloth', key: '3', hint: 'Soft cotton, for polishing the great lens.' },
  shears: { name: 'Wick Shears', key: '4', hint: 'For trimming a sooty wick, so the flame burns clean.' },
};

export const PALETTE = {
  backdrop: '#0b0e1a',
  wall: '#3a3348',
  wallDark: '#2c2638',
  stone: '#4a4260',
  floor: '#5a4632',
  floorDark: '#46371f',
  wood: '#6b4a2f',
  woodDark: '#4e3421',
  brass: '#d9a441',
  brassBright: '#f2c94c',
  glass: '#9fd8e8',
  night: '#101a33',
  moon: '#f4ead2',
  sea: '#1d3a5c',
  seaLight: '#2e5a86',
  coat: '#d8b13c',
  coatDark: '#a8842a',
  skin: '#e8b98a',
  beard: '#d8d2c4',
  panel: '#1c1626',
  panelEdge: '#6b5a3a',
  parchment: '#efe3c2',
  ink: '#2a2118',
  text: '#f2ead8',
  muted: '#a99f8a',
  glow: '#ffd977',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'last-light.best';
