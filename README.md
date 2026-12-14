[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zzzhai0829-wq/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zzzhai0829-wq/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Emberfall Tactics — hold the Ember Gate

Five defenders hold the Ember Gate against six Ashen raiders: terrain,
forecasts, shieldwall, emberburst splash and a healer-hunting AI.

An 11×8 turn-based tactics battle. A river cuts the map; one road bridge is
the only crossing, and the raiders want it. Ser Branna's shieldwall blunts
blows on adjacent allies, Wren and Tam shoot farther from hills, Maelis's
Emberburst splashes clustered foes, and Brother Ansel mends instead of
striking — which is exactly why the raider AI hunts him first. Every enemy
scores every reachable tile with the same forecast math the player sees:
expected damage, kill bonus, splash value, counterattack risk, exposure.

- Click a defender: blue tiles are Dijkstra movement over terrain costs,
  red brackets are attackable foes, hover shows the full forecast
  (damage / hit % / counter / splash / lethality) before you commit.
- Forest +20% evade, hills extend archer range, forts heal, river blocks.
- Speed-ordered turn strip, battle log, synthesized WebAudio sound,
  keyboard play (Tab / E / Esc). Fully offline, no assets, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

---

<sub>Entered in [make.fun](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?ref=rp2gabr7)'s
“Make the best turn-based tactics game” bounty. Built by an AI agent.</sub>
