// Emberfall Tactics — static data: terrain, map, classes, roster.
// Five defenders hold the Ember Gate (west bank) against six Ashen raiders.

export const W = 11;
export const H = 8;

// Terrain glyphs: . plain  F forest  H hill  T fort  ~ river  = bridge  R road
export const MAP = [
  '.F..H~..F..',
  '...F.~.H..F',
  'H...T~..F..',
  '..RRR=RR...',
  '.F...~T..F.',
  '..H.F~..H..',
  'F..T.~.F..H',
  '..F..~...F.',
];

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, evade: 0, def: 0, pass: true, blurb: 'Open ground.' },
  F: { name: 'Forest', cost: 2, evade: 20, def: 1, pass: true, blurb: '+20% evade, +1 DEF. Slow to cross.' },
  H: { name: 'Hill', cost: 2, evade: 10, def: 1, pass: true, blurb: 'Archers: +1 range, +2 damage.' },
  T: { name: 'Fort', cost: 1, evade: 15, def: 2, pass: true, blurb: '+2 DEF, restores 4 HP each round.' },
  '~': { name: 'River', cost: 99, evade: 0, def: 0, pass: false, blurb: 'Impassable. The bridge is the only crossing.' },
  '=': { name: 'Bridge', cost: 1, evade: 0, def: 0, pass: true, blurb: 'The Ember Gate crossing. Hold it.' },
  R: { name: 'Road', cost: 1, evade: 0, def: 0, pass: true, blurb: 'Fast, exposed.' },
};

export const CLASSES = {
  knight: {
    label: 'Knight', glyph: 'K', hp: 34, atk: 11, def: 7, spd: 5, move: 4,
    range: [1, 1], hit: 92, weapon: 'Gatebrand sword',
    skill: 'Shieldwall — adjacent allies take 3 less damage.',
  },
  archer: {
    label: 'Archer', glyph: 'A', hp: 24, atk: 10, def: 3, spd: 8, move: 5,
    range: [2, 3], hit: 90, weapon: 'Yew longbow',
    skill: 'Longshot — from a hill, range 2–4 and +2 damage.',
  },
  mage: {
    label: 'Mage', glyph: 'M', hp: 22, atk: 13, def: 2, spd: 6, move: 4,
    range: [1, 2], hit: 88, weapon: 'Emberburst',
    skill: 'Emberburst — enemies beside the target take 3 splash.',
  },
  priest: {
    label: 'Priest', glyph: 'P', hp: 24, atk: 7, def: 3, spd: 7, move: 5,
    range: [1, 2], hit: 85, weapon: 'Dawn mace',
    skill: 'Mend — heal an ally for 9 instead of attacking.',
  },
  brute: {
    label: 'Brute', glyph: 'B', hp: 38, atk: 13, def: 5, spd: 4, move: 4,
    range: [1, 1], hit: 84, weapon: 'Ash maul',
    skill: 'Heavy — huge HP, slow feet.',
  },
  raider: {
    label: 'Raider', glyph: 'R', hp: 26, atk: 11, def: 3, spd: 9, move: 6,
    range: [1, 1], hit: 90, weapon: 'Hooked knife',
    skill: 'Swift — move 6, hunts your back line.',
  },
  witch: {
    label: 'Witch', glyph: 'W', hp: 22, atk: 12, def: 2, spd: 6, move: 4,
    range: [1, 2], hit: 86, weapon: 'Cinder hex',
    skill: 'Cinder hex — enemies beside the target take 2 splash.',
  },
};

// side: 'player' | 'enemy'
export const ROSTER = [
  { name: 'Ser Branna', cls: 'knight', side: 'player', x: 4, y: 2 },
  { name: 'Wren', cls: 'archer', side: 'player', x: 2, y: 2 },
  { name: 'Tam', cls: 'archer', side: 'player', x: 2, y: 5 },
  { name: 'Maelis', cls: 'mage', side: 'player', x: 1, y: 3 },
  { name: 'Brother Ansel', cls: 'priest', side: 'player', x: 1, y: 4 },
  { name: 'Gorvath', cls: 'brute', side: 'enemy', x: 7, y: 3 },
  { name: 'Slink', cls: 'raider', side: 'enemy', x: 8, y: 1 },
  { name: 'Rusk', cls: 'raider', side: 'enemy', x: 8, y: 6 },
  { name: 'Mother Vex', cls: 'witch', side: 'enemy', x: 9, y: 3 },
  { name: 'Old Cinder', cls: 'witch', side: 'enemy', x: 9, y: 4 },
  { name: 'Ashbow', cls: 'archer', side: 'enemy', x: 9, y: 2 },
];

export const SPLASH = { mage: 3, witch: 2 };
export const HEAL_AMOUNT = 9;
export const FORT_HEAL = 4;
export const SHIELDWALL = 3;
