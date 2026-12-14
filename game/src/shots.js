// Screenshot scenes (?shot=cover|start|forecast|victory) — deterministic
// staged positions so the four entry screenshots render the real game code.
export function applyShot(state, ui) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot || shot === 'start') return;
  const byName = (name) => state.units.find((u) => u.name === name);

  if (shot === 'cover') {
    // Round 3 at the bridge: Branna holds the fort, Gorvath is bracketed.
    state.round = 3;
    const branna = byName('Ser Branna');
    const gorvath = byName('Gorvath');
    branna.x = 4; branna.y = 2; branna.hp = 27;
    gorvath.x = 5; gorvath.y = 3; gorvath.hp = 31;
    byName('Wren').x = 3; byName('Wren').y = 1;
    byName('Maelis').x = 3; byName('Maelis').y = 4;
    byName('Slink').x = 6; byName('Slink').y = 2; byName('Slink').hp = 19;
    ui.log('Ser Branna holds the fort above the bridge.');
    ui.log('Gorvath crosses into bowshot.');
    ui.select(branna);
    ui.showForecast(branna, gorvath);
  } else if (shot === 'forecast') {
    // Maelis lines up an Emberburst with two raiders in the splash.
    state.round = 2;
    const maelis = byName('Maelis');
    const vex = byName('Mother Vex');
    maelis.x = 4; maelis.y = 3;
    vex.x = 6; vex.y = 3; vex.hp = 18;
    byName('Old Cinder').x = 6; byName('Old Cinder').y = 4;
    byName('Gorvath').x = 6; byName('Gorvath').y = 2;
    ui.log('Maelis gathers embers — two witches stand too close.');
    ui.select(maelis);
    ui.showForecast(maelis, vex);
  } else if (shot === 'victory') {
    state.round = 7;
    for (const u of state.units) if (u.side === 'enemy') u.hp = 0;
    byName('Ser Branna').hp = 14;
    byName('Wren').hp = 17;
    byName('Brother Ansel').hp = 21;
    ui.refreshStrip();
    ui.endGame(true);
  }
}
