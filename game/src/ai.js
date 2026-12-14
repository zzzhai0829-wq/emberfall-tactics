// Enemy AI. Every raider scores every tile it can reach with the same
// forecast math the player sees: expected damage, kill bonus, splash value,
// minus counterattack risk and exposure to the whole defending line.
// Priests are worth extra — the raiders hunt the healer first.
import { moveRange, forecast, inRange, dist, glyphAt, terrainAt } from './board.js';
import { CLASSES } from './data.js';

function targetValue(foe) {
  let value = 0;
  if (foe.cls === 'priest') value += 14; // kill the healer, win the war
  if (foe.cls === 'mage') value += 7;
  if (foe.cls === 'archer') value += 5;
  value += (1 - foe.hp / foe.maxHp) * 8; // finish the wounded
  return value;
}

// How dangerous is standing on (x, y)? Sum of expected incoming damage from
// every defender who could reach that tile next round, roughly.
function exposure(units, unit, x, y) {
  let danger = 0;
  for (const foe of units) {
    if (foe.hp <= 0 || foe.side === unit.side) continue;
    const reach = CLASSES[foe.cls].move + CLASSES[foe.cls].range[1];
    const d = Math.abs(foe.x - x) + Math.abs(foe.y - y);
    if (d <= reach) danger += Math.max(1, CLASSES[foe.cls].atk - CLASSES[unit.cls].def) * 0.55;
  }
  // Good ground is its own armor.
  danger -= terrainAt(x, y).def * 1.6 + terrainAt(x, y).evade * 0.05;
  if (glyphAt(x, y) === 'T') danger -= 3;
  return danger;
}

// Returns { moveTo:{x,y}, target:unit|null } for one enemy unit.
export function planMove(units, unit) {
  const range = moveRange(units, unit);
  const foes = units.filter((u) => u.hp > 0 && u.side !== unit.side);
  let best = null;

  for (const node of range.values()) {
    const danger = exposure(units, unit, node.x, node.y);
    // Option A: strike someone from this tile.
    for (const foe of foes) {
      if (!inRange(unit, foe, node.x, node.y)) continue;
      const fc = forecast(units, unit, foe, node.x, node.y);
      let score = fc.damage * fc.hit / 100 * 2.2 + targetValue(foe);
      if (fc.lethal) score += 26;
      for (const s of fc.splash) score += s.damage * 1.4 + (s.lethal ? 18 : 0);
      if (fc.counter) score -= fc.counter.damage * fc.counter.hit / 100 * 1.5;
      score -= danger * 0.8;
      if (!best || score > best.score) best = { score, moveTo: node, target: foe };
    }
    // Option B: advance toward the juiciest target (priest-weighted),
    // preferring cover on the way. Only wins when no good strike exists.
    let nearest = Infinity;
    for (const foe of foes) {
      const weighted = Math.abs(foe.x - node.x) + Math.abs(foe.y - node.y)
        - (foe.cls === 'priest' ? 2.5 : 0);
      nearest = Math.min(nearest, weighted);
    }
    const advance = -nearest * 3.4 - danger * 0.3
      + (glyphAt(node.x, node.y) === 'F' ? 1.2 : 0)
      + (glyphAt(node.x, node.y) === '=' ? 1.5 : 0); // seize the bridge
    if (!best || advance > best.score) best = { score: advance, moveTo: node, target: null };
  }
  return { moveTo: { x: best.moveTo.x, y: best.moveTo.y }, target: best.target };
}

export { dist };
