// Canvas renderer: painted terrain, class silhouettes, overlays, floaters.
// Everything is drawn with paths — no image assets, fully offline.
import { W, H, MAP, CLASSES } from './data.js';
import { key } from './board.js';

export const TILE = 64;

const GROUND = {
  '.': ['#7d9b52', '#74934c'], F: ['#5d8145', '#557a3f'], H: ['#9a8a5e', '#918154'],
  T: ['#8d8578', '#847c6f'], '~': ['#2e6f8e', '#2a6582'], '=': ['#a07a4a', '#96703f'],
  R: ['#b09a6b', '#a69161'],
};

// Deterministic speckle so tiles look hand-painted but never flicker.
function speckle(x, y, n) {
  let s = (x * 73856093) ^ (y * 19349663) ^ (n * 83492791);
  s = (s ^ (s >> 13)) * 1274126177;
  return ((s ^ (s >> 16)) >>> 0) / 4294967296;
}

function drawTile(ctx, x, y, time) {
  const g = MAP[y][x];
  const px = x * TILE;
  const py = y * TILE;
  const [base, alt] = GROUND[g];
  ctx.fillStyle = (x + y) % 2 ? base : alt;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(px + speckle(x, y, i) * 58, py + speckle(y, x, i + 9) * 58, 3, 2);
  }
  if (g === '~') {
    ctx.strokeStyle = 'rgba(190,230,245,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(time / 600 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, wy);
      ctx.quadraticCurveTo(px + 20, wy - 5, px + 34, wy);
      ctx.quadraticCurveTo(px + 46, wy + 5, px + 58, wy);
      ctx.stroke();
    }
  } else if (g === 'F') {
    for (const [ox, oy, s] of [[18, 30, 15], [40, 24, 18], [30, 44, 13]]) {
      ctx.fillStyle = '#5a4230';
      ctx.fillRect(px + ox - 2, py + oy + s - 4, 4, 8);
      ctx.fillStyle = '#2f5d33';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s);
      ctx.lineTo(px + ox - s * 0.75, py + oy + s * 0.7);
      ctx.lineTo(px + ox + s * 0.75, py + oy + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a7040';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s);
      ctx.lineTo(px + ox - s * 0.4, py + oy + s * 0.25);
      ctx.lineTo(px + ox + s * 0.4, py + oy + s * 0.25);
      ctx.closePath();
      ctx.fill();
    }
  } else if (g === 'H') {
    ctx.fillStyle = '#7c6c48';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 50);
    ctx.lineTo(px + 32, py + 14);
    ctx.lineTo(px + 56, py + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.moveTo(px + 25, py + 25);
    ctx.lineTo(px + 32, py + 14);
    ctx.lineTo(px + 39, py + 25);
    ctx.lineTo(px + 32, py + 30);
    ctx.closePath();
    ctx.fill();
  } else if (g === 'T') {
    ctx.fillStyle = '#6f675c';
    ctx.fillRect(px + 8, py + 14, 48, 40);
    ctx.fillStyle = '#7e766a';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 13, py + 6, 8, 10);
    ctx.fillStyle = '#4c463f';
    ctx.fillRect(px + 26, py + 34, 12, 20);
    ctx.fillStyle = '#d8a03c';
    ctx.fillRect(px + 30, py + 18, 4, 7);
  } else if (g === '=') {
    ctx.fillStyle = '#8a6538';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 2, py + 4 + i * 12, 60, 8);
    ctx.fillStyle = '#6e4f2a';
    ctx.fillRect(px + 2, py + 2, 60, 4);
    ctx.fillRect(px + 2, py + 58, 60, 4);
  } else if (g === 'R') {
    ctx.fillStyle = 'rgba(90,70,40,0.35)';
    ctx.fillRect(px, py + 24, TILE, 3);
    ctx.fillRect(px, py + 38, TILE, 3);
  }
  ctx.strokeStyle = 'rgba(30,40,20,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

const SIDE = {
  player: { body: '#2b5ea7', trim: '#bcd6f5', ring: '#ffd75e' },
  enemy: { body: '#9c3324', trim: '#f2c4b8', ring: '#ff8a5e' },
};

function drawUnit(ctx, unit, state, time) {
  const cx = unit.x * TILE + TILE / 2;
  const cy = unit.y * TILE + TILE / 2 + Math.sin(time / 500 + unit.id * 1.7) * 1.5;
  const c = SIDE[unit.side];
  const acted = unit.side === 'player' && unit.acted && state.phase === 'player';
  ctx.save();
  if (acted) ctx.globalAlpha = 0.45;
  // shadow + body shield
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.body;
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 21);
  ctx.quadraticCurveTo(cx + 17, cy - 16, cx + 15, cy + 4);
  ctx.quadraticCurveTo(cx + 13, cy + 17, cx, cy + 23);
  ctx.quadraticCurveTo(cx - 13, cy + 17, cx - 15, cy + 4);
  ctx.quadraticCurveTo(cx - 17, cy - 16, cx, cy - 21);
  ctx.fill(); ctx.stroke();
  // helm crest + class glyph
  ctx.fillStyle = c.trim;
  ctx.beginPath(); ctx.arc(cx, cy - 13, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = unit.side === 'player' ? '#ffd75e' : '#ffb03a';
  ctx.fillRect(cx - 1.5, cy - 25, 3, 7);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(CLASSES[unit.cls].glyph, cx, cy + 7);
  ctx.restore();
  // HP bar + number
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(cx - 20, cy - 33, 40, 7);
  ctx.fillStyle = frac > 0.5 ? '#5ec95e' : frac > 0.25 ? '#e8b93c' : '#e04a3a';
  ctx.fillRect(cx - 19, cy - 32, 38 * frac, 5);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText(String(unit.hp), cx, cy - 29.5);
  if (state.selected === unit) {
    ctx.strokeStyle = '#ffd75e';
    ctx.lineWidth = 3;
    const r = 26 + Math.sin(time / 220) * 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
}

export function draw(ctx, state, time) {
  ctx.clearRect(0, 0, W * TILE, H * TILE);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTile(ctx, x, y, time);

  // Movement range overlay
  if (state.range && state.phase === 'player') {
    for (const node of state.range.values()) {
      ctx.fillStyle = 'rgba(70,150,255,0.34)';
      ctx.fillRect(node.x * TILE + 2, node.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(node.x * TILE + TILE / 2, node.y * TILE + TILE / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Heal targets glow green, attack targets get red corner brackets.
  for (const t of state.healTargets || []) {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.strokeRect(t.x * TILE + 4, t.y * TILE + 4, TILE - 8, TILE - 8);
  }
  for (const opt of state.targets || []) {
    const px = opt.foe.x * TILE;
    const py = opt.foe.y * TILE;
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 3.5;
    for (const [ox, oy, sx, sy] of [[4, 4, 1, 1], [60, 4, -1, 1], [4, 60, 1, -1], [60, 60, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + 14 * sx, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + 14 * sy);
      ctx.stroke();
    }
  }
  if (state.hover && state.phase === 'player') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(state.hover.x * TILE + 1.5, state.hover.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
  for (const unit of state.units) if (unit.hp > 0) drawUnit(ctx, unit, state, time);

  // Floating combat text
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const age = (time - f.born) / 1100;
    if (age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const fy = f.y * TILE + 18 - age * 34;
    ctx.strokeText(f.text, f.x * TILE + TILE / 2, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * TILE + TILE / 2, fy);
    ctx.restore();
  }
  void key;
}
