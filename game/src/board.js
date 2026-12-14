// Board rules: terrain lookup, Dijkstra movement, ranges, combat forecast.
// Pure functions over a unit list — the AI and the UI share this exact math,
// so the forecast panel never lies about what the enemy is planning.
import { W, H, MAP, TERRAIN, CLASSES, SPLASH, SHIELDWALL } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const glyphAt = (x, y) => MAP[y][x];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs. Enemies block passage; allies can be passed
// through but not stopped on. Returns Map key -> {x, y, cost, prev}.
export function moveRange(units, unit) {
  const budget = CLASSES[unit.cls].move;
  const seen = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  seen.set(key(unit.x, unit.y), start);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const terr = terrainAt(nx, ny);
      if (!terr.pass) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terr.cost;
      if (cost > budget) continue;
      const old = seen.get(key(nx, ny));
      if (old && old.cost <= cost) continue;
      const node = { x: nx, y: ny, cost, prev: cur };
      seen.set(key(nx, ny), node);
      frontier.push(node);
    }
  }
  // Drop tiles occupied by allies (other than the unit's own start tile).
  for (const [k, node] of seen) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) seen.delete(k);
  }
  return seen;
}

export function pathTo(range, x, y) {
  const path = [];
  let node = range.get(key(x, y));
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.prev;
  }
  return path;
}

// Effective attack range, honoring the archer-on-a-hill Longshot rule.
export function rangeOf(unit, fromX = unit.x, fromY = unit.y) {
  const [lo, hi] = CLASSES[unit.cls].range;
  if (unit.cls === 'archer' && glyphAt(fromX, fromY) === 'H') return [lo, hi + 1];
  return [lo, hi];
}

export function inRange(attacker, target, fromX = attacker.x, fromY = attacker.y) {
  const [lo, hi] = rangeOf(attacker, fromX, fromY);
  const d = Math.abs(fromX - target.x) + Math.abs(fromY - target.y);
  return d >= lo && d <= hi;
}

// Shieldwall: a living knight beside the defender (not the defender itself).
export function shieldedBy(units, defender) {
  return units.some((u) => u.hp > 0 && u.cls === 'knight' && u !== defender
    && u.side === defender.side && dist(u, defender) === 1);
}

function strike(units, attacker, defender, fromX, fromY) {
  const atk = CLASSES[attacker.cls];
  const def = CLASSES[defender.cls];
  const hillBonus = attacker.cls === 'archer' && glyphAt(fromX, fromY) === 'H' ? 2 : 0;
  const wall = shieldedBy(units, defender) ? SHIELDWALL : 0;
  const damage = Math.max(1, atk.atk + hillBonus - def.def - terrainAt(defender.x, defender.y).def - wall);
  const hit = Math.max(30, Math.min(99,
    atk.hit + (atk.spd - def.spd) * 2 - terrainAt(defender.x, defender.y).evade));
  return { damage, hit, lethal: damage >= defender.hp, shieldwall: wall > 0, hillBonus };
}

// Full forecast for attacker (standing at fromX/fromY) hitting defender:
// the strike, splash victims, and the counterattack if one is coming.
export function forecast(units, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const main = strike(units, attacker, defender, fromX, fromY);
  const splashAmt = SPLASH[attacker.cls] || 0;
  const splash = splashAmt
    ? units.filter((u) => u.hp > 0 && u.side === defender.side && u !== defender
      && dist(u, defender) === 1)
      .map((u) => ({ unit: u, damage: splashAmt, lethal: splashAmt >= u.hp }))
    : [];
  let counter = null;
  if (!main.lethal && inRange(defender, attacker, defender.x, defender.y)
    && Math.abs(defender.x - fromX) + Math.abs(defender.y - fromY) >= rangeOf(defender)[0]) {
    // Counter strikes the attacker's (possibly hypothetical) tile: model it
    // by temporarily reading terrain from that tile via a shallow clone.
    const ghost = { ...attacker, x: fromX, y: fromY };
    const units2 = units.map((u) => (u === attacker ? ghost : u));
    counter = strike(units2, defender, ghost, defender.x, defender.y);
  }
  return { ...main, splash, counter };
}

// Every enemy the unit could attack after moving (or from where it stands),
// each with the best tile to strike from. Used for red target markers.
export function attackOptions(units, unit, range) {
  const options = new Map();
  for (const node of range.values()) {
    for (const foe of units) {
      if (foe.hp <= 0 || foe.side === unit.side) continue;
      if (!inRange(unit, foe, node.x, node.y)) continue;
      const fc = forecast(units, unit, foe, node.x, node.y);
      const score = fc.damage * fc.hit / 100 + (fc.lethal ? 20 : 0);
      const old = options.get(foe.id);
      if (!old || score > old.score) options.set(foe.id, { foe, from: node, fc, score });
    }
  }
  return [...options.values()];
}
