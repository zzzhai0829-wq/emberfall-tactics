// Emberfall Tactics — game state, input, combat resolution, turn flow.
// Click a defender: blue tiles are where they can go (terrain costs),
// red brackets are who they can hit. Hover a foe for the full forecast —
// damage, hit %, counterattack, splash, lethality — then click to commit.
import { ROSTER, CLASSES, TERRAIN, MAP, HEAL_AMOUNT, FORT_HEAL } from './data.js';
import { moveRange, attackOptions, forecast, unitAt, key, glyphAt, dist } from './board.js';
import { planMove } from './ai.js';
import { draw, TILE } from './render.js';
import { makeRng, seedFromUrl } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const els = {
  strip: document.getElementById('strip'),
  card: document.getElementById('card'),
  forecast: document.getElementById('forecast'),
  log: document.getElementById('log'),
  banner: document.getElementById('banner'),
  round: document.getElementById('round'),
  endTurn: document.getElementById('end-turn'),
  wait: document.getElementById('wait'),
  restart: document.getElementById('restart'),
  sound: document.getElementById('sound'),
};

let rng = makeRng(seedFromUrl());
const state = {
  units: [], round: 1, phase: 'player', selected: null, range: null,
  targets: [], healTargets: [], hover: null, floaters: [], over: false,
  moved: false, busy: false,
};

function freshUnits() {
  return ROSTER.map((r, i) => ({
    id: i, name: r.name, cls: r.cls, side: r.side, x: r.x, y: r.y,
    hp: CLASSES[r.cls].hp, maxHp: CLASSES[r.cls].hp, acted: false,
  }));
}

function log(text, cls = '') {
  const line = document.createElement('div');
  line.className = 'log-line ' + cls;
  line.textContent = text;
  els.log.prepend(line);
  while (els.log.children.length > 40) els.log.lastChild.remove();
}

function floater(unit, text, color) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, born: performance.now() });
}

function alive(side) { return state.units.filter((u) => u.hp > 0 && u.side === side); }

function refreshStrip() {
  const order = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => CLASSES[b.cls].spd - CLASSES[a.cls].spd || a.id - b.id);
  els.strip.innerHTML = '';
  for (const u of order) {
    const chip = document.createElement('span');
    chip.className = 'chip ' + u.side + (u.acted && u.side === 'player' ? ' done' : '')
      + (state.selected === u ? ' sel' : '');
    chip.textContent = `${CLASSES[u.cls].glyph} ${u.name.split(' ').pop()} ${u.hp}`;
    chip.title = `${u.name} — ${CLASSES[u.cls].label}, SPD ${CLASSES[u.cls].spd}`;
    els.strip.appendChild(chip);
  }
  els.round.textContent = state.over ? 'Battle over'
    : `Round ${state.round} — ${state.phase === 'player' ? 'your move' : 'raiders move'}`;
}

function showCard(unit) {
  if (!unit) {
    els.card.innerHTML = '<p class="hint">Click a blue defender to move and strike. '
      + 'Hold the bridge, keep Brother Ansel alive, rout the Ashen raiders.</p>';
    return;
  }
  const c = CLASSES[unit.cls];
  const terr = TERRAIN[MAP[unit.y][unit.x]];
  els.card.innerHTML = `
    <h2>${unit.name} <span class="cls">${c.label}</span></h2>
    <div class="hpbar"><div style="width:${unit.hp / unit.maxHp * 100}%"></div></div>
    <p class="stats">HP ${unit.hp}/${unit.maxHp} · ATK ${c.atk} · DEF ${c.def} · SPD ${c.spd} · MOV ${c.move}</p>
    <p class="stats">${c.weapon} · range ${c.range[0]}–${c.range[1]} · hit ${c.hit}%</p>
    <p class="skill">${c.skill}</p>
    <p class="terr">Standing on ${terr.name}: ${terr.blurb}</p>`;
}

function showForecast(attacker, defender) {
  const opt = state.targets.find((t) => t.foe === defender);
  const fc = opt ? opt.fc : forecast(state.units, attacker, defender);
  const counter = fc.counter
    ? `<p class="counter">Counter: ${fc.counter.damage} dmg · ${fc.counter.hit}% hit`
      + `${fc.counter.lethal ? ' · <b>would kill ' + attacker.name + '</b>' : ''}</p>`
    : '<p class="counter">No counterattack.</p>';
  const splash = fc.splash.length
    ? `<p class="splash">Splash: ${fc.splash.map((s) => `${s.unit.name} −${s.damage}`).join(', ')}</p>`
    : '';
  els.forecast.innerHTML = `
    <h3>Forecast</h3>
    <p class="vs">${attacker.name} → ${defender.name}</p>
    <p class="big">${fc.damage} damage · ${fc.hit}% hit${fc.lethal ? ' · <b class="lethal">LETHAL</b>' : ''}</p>
    ${fc.shieldwall ? '<p>Shieldwall blunts the blow (−3).</p>' : ''}
    ${fc.hillBonus ? '<p>Longshot from the hill (+2).</p>' : ''}
    ${splash}${counter}
    <p class="hint">${opt ? 'Click the foe to strike.' : ''}</p>`;
}

function clearSelection() {
  state.selected = null;
  state.range = null;
  state.targets = [];
  state.healTargets = [];
  state.moved = false;
  els.forecast.innerHTML = '';
  els.wait.disabled = true;
}

function select(unit) {
  state.selected = unit;
  state.moved = false;
  state.range = moveRange(state.units, unit);
  state.targets = attackOptions(state.units, unit, state.range);
  state.healTargets = unit.cls === 'priest'
    ? alive('player').filter((u) => u !== unit && u.hp < u.maxHp
      && [...state.range.values()].some((n) => dist(n, u) <= 2 && dist(n, u) >= 1))
    : [];
  els.wait.disabled = false;
  showCard(unit);
  els.forecast.innerHTML = state.targets.length
    ? '<p class="hint">Hover a red-bracketed foe for the forecast.</p>'
    : '<p class="hint">No foe in reach — move, or Wait.</p>';
  sfx.select();
  refreshStrip();
}

function finishUnit(unit) {
  unit.acted = true;
  clearSelection();
  showCard(null);
  refreshStrip();
  if (!state.over && alive('player').every((u) => u.acted)) endPlayerPhase();
}

function checkEnd() {
  if (state.over) return true;
  if (!alive('enemy').length) return endGame(true);
  if (!alive('player').length) return endGame(false);
  return false;
}

function endGame(won) {
  state.over = true;
  els.banner.textContent = won ? 'THE GATE HOLDS' : 'THE GATE FALLS';
  els.banner.className = 'show ' + (won ? 'win' : 'lose');
  log(won ? 'The Ashen raiders break. The Ember Gate holds!' : 'The defenders fall. The gate is lost.', won ? 'good' : 'bad');
  if (won) sfx.win(); else sfx.lose();
  refreshStrip();
  return true;
}

function strike(attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const fc = forecast(state.units, attacker, defender, fromX, fromY);
  attacker.x = fromX;
  attacker.y = fromY;
  if (rng() * 100 < fc.hit) {
    defender.hp -= fc.damage;
    floater(defender, `-${fc.damage}`, '#ffd75e');
    log(`${attacker.name} hits ${defender.name} for ${fc.damage}.`, attacker.side === 'player' ? 'good' : 'bad');
    sfx.hit();
    for (const s of fc.splash) {
      s.unit.hp -= s.damage;
      floater(s.unit, `-${s.damage}`, '#ff9a3c');
      log(`Splash burns ${s.unit.name} for ${s.damage}.`);
      if (s.unit.hp <= 0) { log(`${s.unit.name} falls!`); sfx.death(); }
    }
    if (defender.hp <= 0) { log(`${defender.name} falls!`); sfx.death(); }
  } else {
    floater(defender, 'MISS', '#cfe3ff');
    log(`${attacker.name} misses ${defender.name}.`);
    sfx.miss();
  }
  if (checkEnd()) return;
  if (defender.hp > 0 && fc.counter) {
    const c = fc.counter;
    if (rng() * 100 < c.hit) {
      attacker.hp -= c.damage;
      floater(attacker, `-${c.damage}`, '#ff8a7a');
      log(`${defender.name} counters for ${c.damage}.`);
      if (attacker.hp <= 0) { log(`${attacker.name} falls!`); sfx.death(); }
    } else {
      floater(attacker, 'MISS', '#cfe3ff');
      log(`${defender.name}'s counter misses.`);
    }
    checkEnd();
  }
  refreshStrip();
}

function healAlly(priest, ally) {
  // Step to the reachable tile closest to the ally, then mend.
  let bestTile = { x: priest.x, y: priest.y };
  for (const node of state.range.values()) {
    if (dist(node, ally) >= 1 && dist(node, ally) <= 2
      && dist(node, ally) < dist(bestTile, ally)) bestTile = node;
  }
  priest.x = bestTile.x;
  priest.y = bestTile.y;
  const amount = Math.min(HEAL_AMOUNT, ally.maxHp - ally.hp);
  ally.hp += amount;
  floater(ally, `+${amount}`, '#4ade80');
  log(`${priest.name} mends ${ally.name} for ${amount}.`, 'good');
  sfx.heal();
  finishUnit(priest);
}

function onTileClick(x, y) {
  if (state.over || state.busy || state.phase !== 'player') return;
  const clicked = unitAt(state.units, x, y);
  const sel = state.selected;
  if (sel) {
    // Attack a bracketed foe (moving to the best strike tile first).
    const opt = state.targets.find((t) => t.foe === clicked);
    if (opt) { strike(sel, opt.foe, opt.from.x, opt.from.y); finishUnit(sel); return; }
    if (sel.cls === 'priest' && clicked && state.healTargets.includes(clicked)) {
      healAlly(sel, clicked);
      return;
    }
    // Move to a blue tile, then re-offer attacks from there.
    if (!state.moved && state.range.has(key(x, y)) && !(x === sel.x && y === sel.y)) {
      sel.x = x;
      sel.y = y;
      state.moved = true;
      sfx.move();
      const here = new Map([[key(x, y), { x, y, cost: 0 }]]);
      state.range = here;
      state.targets = attackOptions(state.units, sel, here);
      state.healTargets = sel.cls === 'priest'
        ? alive('player').filter((u) => u !== sel && u.hp < u.maxHp && dist(sel, u) >= 1 && dist(sel, u) <= 2)
        : [];
      log(`${sel.name} moves to the ${TERRAIN[MAP[y][x]].name.toLowerCase()}.`);
      showCard(sel);
      els.forecast.innerHTML = state.targets.length
        ? '<p class="hint">Strike a bracketed foe, or Wait.</p>'
        : '<p class="hint">Nothing in reach. Wait to end this unit.</p>';
      refreshStrip();
      return;
    }
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) select(clicked);
  else if (clicked) { showCard(clicked); if (sel && clicked.side === 'enemy') showForecast(sel, clicked); }
  else { clearSelection(); showCard(null); refreshStrip(); }
}

function fortHeal(side) {
  for (const u of alive(side)) {
    if (glyphAt(u.x, u.y) === 'T' && u.hp < u.maxHp) {
      const amount = Math.min(FORT_HEAL, u.maxHp - u.hp);
      u.hp += amount;
      floater(u, `+${amount}`, '#4ade80');
      log(`${u.name} rests in the fort (+${amount}).`);
    }
  }
}

async function enemyPhase() {
  state.phase = 'enemy';
  clearSelection();
  refreshStrip();
  log('— The Ashen raiders advance —', 'bad');
  await wait(450);
  const order = alive('enemy').sort((a, b) => CLASSES[b.cls].spd - CLASSES[a.cls].spd);
  for (const unit of order) {
    if (state.over || unit.hp <= 0) continue;
    const plan = planMove(state.units, unit);
    unit.x = plan.moveTo.x;
    unit.y = plan.moveTo.y;
    showCard(unit);
    refreshStrip();
    await wait(380);
    if (plan.target && plan.target.hp > 0) {
      strike(unit, plan.target);
      await wait(520);
    }
    if (checkEnd()) return;
  }
  state.round += 1;
  fortHeal('player');
  for (const u of state.units) u.acted = false;
  state.phase = 'player';
  log(`— Round ${state.round}: hold the gate —`, 'good');
  sfx.turn();
  showCard(null);
  refreshStrip();
}

function endPlayerPhase() {
  if (state.over || state.phase !== 'player') return;
  fortHeal('enemy');
  state.busy = true;
  enemyPhase().finally(() => { state.busy = false; });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * canvas.width / TILE);
  const y = Math.floor((event.clientY - rect.top) / rect.height * canvas.height / TILE);
  return { x, y };
}

canvas.addEventListener('click', (event) => {
  const { x, y } = tileFromEvent(event);
  onTileClick(x, y);
});
canvas.addEventListener('mousemove', (event) => {
  const { x, y } = tileFromEvent(event);
  state.hover = { x, y };
  const unit = unitAt(state.units, x, y);
  if (state.selected && unit && unit.side === 'enemy'
    && state.targets.some((t) => t.foe === unit)) showForecast(state.selected, unit);
  else if (unit && !state.selected) showCard(unit);
});

document.addEventListener('keydown', (event) => {
  if (state.phase !== 'player' || state.over) return;
  if (event.key === 'Tab') {
    event.preventDefault();
    const ready = alive('player').filter((u) => !u.acted);
    if (ready.length) select(ready[(ready.indexOf(state.selected) + 1) % ready.length]);
  } else if (event.key === 'e' || event.key === 'E') endPlayerPhase();
  else if (event.key === 'Escape') { clearSelection(); showCard(null); refreshStrip(); }
});

els.endTurn.addEventListener('click', endPlayerPhase);
els.wait.addEventListener('click', () => { if (state.selected) finishUnit(state.selected); });
els.sound.addEventListener('click', () => {
  setMuted(!isMuted());
  els.sound.textContent = isMuted() ? 'Sound: off' : 'Sound: on';
});
els.restart.addEventListener('click', () => start());

function start() {
  rng = makeRng(seedFromUrl());
  state.units = freshUnits();
  state.round = 1;
  state.phase = 'player';
  state.over = false;
  state.busy = false;
  state.floaters = [];
  clearSelection();
  els.banner.className = '';
  els.banner.textContent = '';
  els.log.innerHTML = '';
  log('Six Ashen raiders come for the Ember Gate. Five of you, one bridge — hold it.');
  showCard(null);
  refreshStrip();
  applyShot(state, { select, showForecast, log, refreshStrip, showCard, endGame });
}

function frame(time) {
  state.floaters = state.floaters.filter((f) => time - f.born < 1200);
  draw(ctx, state, time);
  requestAnimationFrame(frame);
}

start();
requestAnimationFrame(frame);
