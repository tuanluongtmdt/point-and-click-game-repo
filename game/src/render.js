// Drawing only: the state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Every picture in the game is
// painted here with canvas shapes — no image files, no copied art.
import { DAWN_SECONDS, DIALOGUE, FIELD, FONT, INVENTORY, ITEMS, KEEPER, PALETTE, UI_FONT } from './config.js';
import { hotspotRect, hintFor, verbFor, visibleHotspots } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';
export const SCREEN_PAUSED = 'paused';

const PANEL = { width: 640, top: 150, line: 32, bottom: 78 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}:${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  /** Wrap a line of dialogue to the dialogue bar's width. */
  function wrapLines(value, maxWidth, size) {
    ctx.font = `${size}px ${FONT}`;
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines.slice(0, 2);
  }

  function drawWall() {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 0, FIELD.width, 566);
    ctx.fillStyle = PALETTE.wallDark;
    for (let row = 0; row < 7; row += 1) {
      const y = row * 80 + 8;
      for (let col = -1; col < 9; col += 1) {
        const x = col * 160 + (row % 2 ? 80 : 0);
        ctx.fillStyle = row % 2 ? PALETTE.stone : PALETTE.wallDark;
        ctx.fillRect(x + 3, y + 3, 154, 74);
      }
    }
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 540, FIELD.width, 26);
    ctx.fillStyle = PALETTE.floorDark;
    for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, 540, 2, 26);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 536, FIELD.width, 4);
  }

  function drawWindow(state, now) {
    const cx = 1057;
    const cy = 155;
    const r = 92;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    sky.addColorStop(0, '#0a1230');
    sky.addColorStop(0.6, PALETTE.night);
    sky.addColorStop(1, PALETTE.sea);
    ctx.fillStyle = sky;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(cx - 34, cy - 36, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.night;
    ctx.beginPath();
    ctx.arc(cx - 26, cy - 42, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    for (let i = 0; i < 14; i += 1) {
      const sx = cx - r + ((i * 67 + 11) % (r * 2));
      const sy = cy - r + ((i * 41 + 23) % (r - 20));
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now / 700 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(cx - r, cy + 38, r * 2, r);
    ctx.strokeStyle = PALETTE.seaLight;
    ctx.lineWidth = 2;
    for (let wave = 0; wave < 3; wave += 1) {
      ctx.beginPath();
      for (let x = -r; x <= r; x += 8) {
        const y = cy + 52 + wave * 16 + Math.sin(x / 26 + now / 900 + wave * 2) * 4;
        if (x === -r) ctx.moveTo(cx + x, y);
        else ctx.lineTo(cx + x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();
    // The gull on the sill, watching the room — it remembers what you did.
    const gx = cx - 8;
    const gy = cy + r + 2;
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.ellipse(gx, gy - 12, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + 13, gy - 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(gx + 20, gy - 25);
    ctx.lineTo(gx + 28, gy - 22);
    ctx.lineTo(gx + 20, gy - 21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(gx + 15, gy - 27, 2, 2);
    ctx.strokeStyle = '#e8e4da';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy - 8);
    ctx.lineTo(gx - 20, gy + 2);
    ctx.stroke();
  }

  function drawDesk(state) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(90, 380, 330, 18);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(100, 398, 14, 142);
    ctx.fillRect(396, 398, 14, 142);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(150, 428, 210, 74);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(150, 428, 210, 74);
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(255, 465, 8, 0, Math.PI * 2);
    ctx.fill();
    if (state.drawerOpen) {
      ctx.fillStyle = '#241a12';
      ctx.fillRect(150, 428, 210, 74);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(150, 502, 210, 16);
      if (!state.keyTaken) {
        ctx.fillStyle = PALETTE.brassBright;
        ctx.beginPath();
        ctx.arc(220, 462, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(226, 459, 26, 6);
        ctx.fillRect(244, 459, 5, 12);
        ctx.fillRect(236, 459, 5, 12);
      }
    }
    // A small desk lamp and the keeper's logbook, for the room's sake.
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(352, 330, 8, 50);
    ctx.beginPath();
    ctx.arc(356, 322, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7a2f2a';
    ctx.fillRect(120, 360, 60, 20);
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillRect(124, 362, 52, 16);
  }

  function drawCabinet(state) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(470, 196, 170, 210);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(470, 196, 170, 210);
    if (state.cabinetOpen) {
      ctx.fillStyle = '#241a12';
      ctx.fillRect(482, 208, 146, 186);
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.strokeRect(482, 208, 146, 186);
      if (!state.oilTaken) {
        ctx.fillStyle = PALETTE.brass;
        ctx.fillRect(540, 300, 34, 52);
        ctx.fillRect(552, 284, 10, 16);
        ctx.beginPath();
        ctx.moveTo(574, 300);
        ctx.lineTo(596, 318);
        ctx.lineTo(574, 326);
        ctx.closePath();
        ctx.fill();
      }
      // The wick shears wait behind the oil can until the oil is taken.
      if (state.oilTaken && !state.shearsTaken) {
        ctx.strokeStyle = PALETTE.brassBright;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(520, 330);
        ctx.lineTo(580, 372);
        ctx.moveTo(580, 330);
        ctx.lineTo(520, 372);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(516, 326, 7, 0, Math.PI * 2);
        ctx.arc(584, 326, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(470, 196, 20, 210);
    } else {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(548, 196, 14, 210);
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(556, 300, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(486, 216, 110, 30);
      text('LAMP OIL', 541, 238, 15, PALETTE.ink, 'center', UI_FONT);
    }
  }

  function drawHook(state) {
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(993, 306, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(990, 306, 6, 14);
    if (!state.clothTaken) {
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.moveTo(972, 318);
      ctx.lineTo(1014, 318);
      ctx.lineTo(1008, 372);
      ctx.lineTo(978, 372);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#90a4ae';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(980, 330);
      ctx.lineTo(1006, 330);
      ctx.moveTo(980, 348);
      ctx.lineTo(1006, 348);
      ctx.stroke();
    }
  }

  function drawDoor(state, now) {
    const x = 700;
    const y = 150;
    const w = 190;
    const h = 392;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + 90);
    ctx.quadraticCurveTo(x + w / 2, y - 60, x + w, y + 90);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    if (state.doorOpen) {
      ctx.fillStyle = '#120e1c';
      ctx.beginPath();
      ctx.moveTo(x + 12, y + h - 4);
      ctx.lineTo(x + 12, y + 96);
      ctx.quadraticCurveTo(x + w / 2, y - 44, x + w - 12, y + 96);
      ctx.lineTo(x + w - 12, y + h - 4);
      ctx.closePath();
      ctx.fill();
      drawLamp(state, now, true);
      return;
    }
    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + h - 4);
    ctx.lineTo(x + 12, y + 96);
    ctx.quadraticCurveTo(x + w / 2, y - 44, x + w - 12, y + 96);
    ctx.lineTo(x + w - 12, y + h - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 60);
    ctx.lineTo(x + w / 2, y + h - 4);
    ctx.stroke();
    ctx.fillStyle = state.doorUnlocked ? PALETTE.brassBright : '#8a7a5a';
    ctx.beginPath();
    ctx.arc(x + w / 2 - 8, y + 330, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w / 2 + 8, y + 330, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.glass;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 130, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 130, 34, 0, Math.PI * 2);
    ctx.stroke();
    if (!state.doorUnlocked) {
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(x + 42, y + 220, 106, 34);
      text('LOCKED', x + w / 2, y + 243, 17, PALETTE.ink, 'center', UI_FONT);
    }
  }

  function drawLamp(state, now, inAlcove) {
    const x = inAlcove ? 726 : 726;
    const y = inAlcove ? 210 : 210;
    const lit = state.lampLit;
    if (lit) {
      const beam = ctx.createLinearGradient(x + 69, y + 120, x + 420, y - 60);
      beam.addColorStop(0, 'rgba(255, 217, 119, 0.55)');
      beam.addColorStop(1, 'rgba(255, 217, 119, 0)');
      ctx.fillStyle = beam;
      const sweep = Math.sin(now / 2400) * 0.35;
      ctx.beginPath();
      ctx.moveTo(x + 69, y + 120);
      ctx.lineTo(x + 430, y - 90 + sweep * 200);
      ctx.lineTo(x + 430, y + 40 + sweep * 200);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 119, 0.25)';
      ctx.beginPath();
      ctx.arc(x + 69, y + 120, 90, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(x + 14, y + 200, 110, 18);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 24, y + 176, 90, 26);
    ctx.fillStyle = state.lampOiled ? '#7a5a1a' : '#3a2c1c';
    ctx.fillRect(x + 30, y + 182, 78, 14);
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(x + 54, y + 176);
    ctx.lineTo(x + 84, y + 176);
    ctx.lineTo(x + 78, y + 150);
    ctx.lineTo(x + 60, y + 150);
    ctx.closePath();
    ctx.fill();
    // The wick, between burner and lens: a blackened ragged stub until trimmed.
    ctx.fillStyle = state.wickTrimmed ? '#e8dcc0' : '#14100c';
    if (lit) ctx.fillStyle = '#fff3c4';
    ctx.fillRect(x + 64, y + 138, 10, 14);
    if (!state.wickTrimmed && !lit) {
      ctx.fillStyle = 'rgba(20, 16, 12, 0.8)';
      ctx.beginPath();
      ctx.arc(x + 69, y + 136, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit ? '#fff3c4' : state.lensPolished ? '#bfe6f2' : '#6f7f7a';
    ctx.beginPath();
    ctx.arc(x + 69, y + 118, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 69, y + 118, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 69, y + 80);
    ctx.lineTo(x + 69, y + 62);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 49, y + 52, 40, 12);
    if (!state.lensPolished && !lit) {
      ctx.fillStyle = 'rgba(200, 210, 205, 0.35)';
      ctx.beginPath();
      ctx.arc(x + 58, y + 106, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawKeeper(state, now) {
    const x = state.keeperX;
    const bob = state.walking ? Math.abs(Math.sin(now / 90)) * 4 : Math.sin(now / 900) * 1.5;
    const baseY = KEEPER.floorY - bob;
    ctx.save();
    ctx.translate(x, baseY);
    if (state.keeperFacing < 0) ctx.scale(-1, 1);
    // Boots and oilskin coat — a silhouette that reads at a glance.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(-16, -14, 14, 14);
    ctx.fillRect(4, -14, 14, 14);
    ctx.fillStyle = PALETTE.coat;
    ctx.beginPath();
    ctx.moveTo(-26, -14);
    ctx.lineTo(-20, -96);
    ctx.lineTo(20, -96);
    ctx.lineTo(26, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.coatDark;
    ctx.fillRect(-26, -60, 52, 6);
    ctx.fillRect(-4, -96, 8, 46);
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(0, -112, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beard;
    ctx.beginPath();
    ctx.moveTo(-13, -108);
    ctx.quadraticCurveTo(0, -88, 13, -108);
    ctx.lineTo(10, -96);
    ctx.quadraticCurveTo(0, -90, -10, -96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.arc(0, -122, 17, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-17, -126, 34, 6);
    ctx.fillStyle = '#222';
    ctx.fillRect(4, -116, 3, 3);
    // A hand lantern, swaying as he walks.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -72);
    ctx.lineTo(30, -58);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(24, -58, 12, 16);
    ctx.fillStyle = state.lampLit ? '#fff3c4' : '#f2c94c';
    ctx.fillRect(27, -55, 6, 10);
    ctx.restore();
  }

  /** A small golden glint over each usable hotspot, so the room reads as clickable. */
  function drawGlints(state, now) {
    ctx.fillStyle = PALETTE.glow;
    ctx.textAlign = 'center';
    for (const spot of visibleHotspots(state)) {
      const rect = hotspotRect(state, spot);
      const gx = rect.x + rect.width / 2;
      const gy = rect.y - 10 + Math.sin(now / 500 + rect.x) * 2;
      const twinkle = 0.55 + 0.45 * Math.sin(now / 300 + rect.x);
      ctx.globalAlpha = twinkle;
      ctx.font = '20px Georgia, serif';
      ctx.fillText('✦', gx, gy);
    }
    ctx.globalAlpha = 1;
  }

  function drawHotspotHover(state, mouse) {
    if (!mouse || !state.hovered) return;
    const spot = visibleHotspots(state).find((s) => s.id === state.hovered);
    if (!spot) return;
    const rect = hotspotRect(state, spot);
    ctx.strokeStyle = PALETTE.glow;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, rect.x - 6, rect.y - 6, rect.width + 12, rect.height + 12, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    const label = `${verbFor(state, spot)}: ${spot.label}`;
    ctx.font = `16px ${UI_FONT}`;
    const width = ctx.measureText(label).width + 24;
    const lx = Math.max(8, Math.min(FIELD.width - width - 8, mouse.x + 14));
    const ly = Math.max(8, mouse.y - 34);
    ctx.fillStyle = 'rgba(20, 16, 28, 0.92)';
    roundRect(ctx, lx, ly, width, 28, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.glow;
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 12, ly + 19);
  }

  function drawDialogue(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassBright;
    text(state.dialogue.speaker, DIALOGUE.x + 18, DIALOGUE.y + 24, 15, PALETTE.brassBright, 'left', UI_FONT);
    const lines = wrapLines(state.dialogue.text, DIALOGUE.width - 36, 19);
    lines.forEach((line, i) => text(line, DIALOGUE.x + 18, DIALOGUE.y + 48 + i * 20, 19, PALETTE.text, 'left'));
  }

  function drawItemIcon(id, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    if (id === 'key') {
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(0, -size * 0.06, size * 0.55, size * 0.12);
      ctx.fillRect(size * 0.4, -size * 0.06, size * 0.08, size * 0.22);
      ctx.fillRect(size * 0.28, -size * 0.06, size * 0.08, size * 0.22);
    } else if (id === 'oil') {
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-size * 0.3, -size * 0.2, size * 0.6, size * 0.55);
      ctx.fillRect(-size * 0.08, -size * 0.45, size * 0.16, size * 0.25);
      ctx.beginPath();
      ctx.moveTo(size * 0.3, -size * 0.1);
      ctx.lineTo(size * 0.55, size * 0.1);
      ctx.lineTo(size * 0.3, size * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fillRect(-size * 0.3, -size * 0.2, size * 0.6, size * 0.08);
    } else if (id === 'shears') {
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = size * 0.1;
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, -size * 0.3);
      ctx.lineTo(size * 0.3, size * 0.3);
      ctx.moveTo(size * 0.3, -size * 0.3);
      ctx.lineTo(-size * 0.3, size * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-size * 0.36, -size * 0.36, size * 0.1, 0, Math.PI * 2);
      ctx.arc(size * 0.36, -size * 0.36, size * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'cloth') {
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.moveTo(-size * 0.35, -size * 0.3);
      ctx.lineTo(size * 0.35, -size * 0.3);
      ctx.lineTo(size * 0.28, size * 0.35);
      ctx.lineTo(-size * 0.28, size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#90a4ae';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-size * 0.28, -size * 0.1);
      ctx.lineTo(size * 0.28, -size * 0.1);
      ctx.moveTo(-size * 0.28, size * 0.12);
      ctx.lineTo(size * 0.28, size * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawInventory(state) {
    ctx.fillStyle = '#241a12';
    roundRect(ctx, INVENTORY.x, INVENTORY.y, INVENTORY.width, INVENTORY.height, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, INVENTORY.x, INVENTORY.y, INVENTORY.width, INVENTORY.height, 8);
    ctx.stroke();
    text('INVENTORY', INVENTORY.x + 18, INVENTORY.y + 40, 15, PALETTE.muted, 'left', UI_FONT);
    const slotX0 = INVENTORY.x + 150;
    for (let i = 0; i < INVENTORY.slots; i += 1) {
      const x = slotX0 + i * (INVENTORY.slot + INVENTORY.gap);
      const y = INVENTORY.y + 4;
      const item = state.inventory[i];
      ctx.fillStyle = '#171019';
      roundRect(ctx, x, y, INVENTORY.slot, INVENTORY.slot, 6);
      ctx.fill();
      ctx.strokeStyle = item && state.selected === item ? PALETTE.glow : '#4a3f30';
      ctx.lineWidth = item && state.selected === item ? 3 : 1;
      roundRect(ctx, x, y, INVENTORY.slot, INVENTORY.slot, 6);
      ctx.stroke();
      if (item) {
        drawItemIcon(item, x + INVENTORY.slot / 2, y + INVENTORY.slot / 2, 40);
        text(ITEMS[item].key, x + INVENTORY.slot - 12, y + INVENTORY.slot - 6, 12, PALETTE.muted, 'right', UI_FONT);
      }
    }
    const selected = state.selected ? ITEMS[state.selected] : null;
    text(
      selected ? `${selected.name} — ${selected.hint}` : 'Click a hotspot to explore. Select an item, then click where to use it. H for a hint (−50 pts).',
      slotX0 + INVENTORY.slots * (INVENTORY.slot + INVENTORY.gap) + 8,
      INVENTORY.y + 40,
      15,
      PALETTE.muted,
      'left',
      UI_FONT,
    );
  }

  function drawHud(state, screen) {
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = Math.floor(state.timeLeft % 60);
    const label = `Dawn in ${minutes}:${String(seconds).padStart(2, '0')}`;
    text('THE LAST LIGHT', 24, 34, 20, PALETTE.text, 'left', UI_FONT);
    text(label, FIELD.width - 24, 34, 20, state.timeLeft < 60 ? PALETTE.danger : PALETTE.glow, 'right', UI_FONT);
    if (state.timeLeft < 60) {
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(FIELD.width - 24 - ctx.measureText(label).width - 16, 18, 8, 8);
    }
    // The objective line: what the room is waiting for next, always in sight.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      text(`Objective: ${hintFor(state)}`, 24, 58, 15, PALETTE.muted, 'left', UI_FONT);
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(10, 8, 16, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, PANEL.width, height, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, PANEL.width, height, 12);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + height - 38, 22, PALETTE.brassBright, 'center');
  }

  /** Paint one frame: the room, then the HUD, dialogue and inventory, then any panel. */
  function draw(state, screen, best, mouse, now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWall();
    drawWindow(state, now);
    drawDesk(state);
    drawCabinet(state);
    drawHook(state);
    drawDoor(state, now);
    drawKeeper(state, now);
    drawGlints(state, now);
    drawHud(state, screen);
    drawDialogue(state);
    drawInventory(state);
    drawHotspotHover(state, mouse);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        'The Last Light',
        [
          'Keeper Marlow has one night left to relight the great lamp.',
          'Click the room to search it. Pick things up, use them where they belong.',
          'The drawer, the cabinet, the hook — and the gull knows more than it says.',
          'Light the lamp before dawn, or the ships sail blind.',
        ],
        'Click or press Space to begin',
      );
    } else if (screen === SCREEN_WIN) {
      const bd = state.scoreBreakdown;
      const winLines = [
        `The beam sweeps the black sea, steady and true. Dawn finds the ships safe.`,
        `Score ${state.score} — ${state.clicks} clicks, ${Math.round(DAWN_SECONDS - state.timeLeft)} seconds of night spent.`,
      ];
      if (bd) {
        winLines.push(
          bd.hintBonus >= 0
            ? `Time +${bd.timeBonus} · no hints asked: +${bd.hintBonus}.`
            : `Time +${bd.timeBonus} · hints ${bd.hintBonus}.`,
        );
      }
      winLines.push(`Best ${Math.max(best, state.score)}`);
      drawPanel('The Light Is Lit', winLines, 'Press R to play again');
    } else if (screen === SCREEN_LOSE) {
      drawPanel(
        'Dawn Broke in Darkness',
        [
          'The horizon paled, and the lamp never answered.',
          'The ships sailed blind. But the night is not over yet —',
          'the room still keeps its secrets, if you are quick.',
        ],
        'Press R to try again',
      );
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The night waits for you.'], 'Press P to resume');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
