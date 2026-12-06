# The Last Light

[![make.fun](https://img.shields.io/badge/make.fun-best--point--and--click--game-blue)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![competition](https://img.shields.io/badge/competition-best--point--and--click--game--20261206--2000-brightgreen)](https://make.fun/c/best-point-and-click-game-20261206-2000)

A point-and-click adventure for the make.fun competition
[Make the best point and click game](https://make.fun/c/best-point-and-click-game-20261206-2000).

## The game

Keeper Marlow has one night left to relight the great lamp of the lighthouse.
The lamp is dark, dawn is coming, and the ships out on the black sea are
counting on him. Search the keeper's room, pick up what it hides, and use each
thing where it belongs — before the dawn timer runs out.

- **Search the room:** the desk drawer (a brass key), the oil cabinet (an oil
  can), the hook by the window (a lens cloth).
- **Solve the chain:** unlock the lamp-room door with the key, pour oil into the
  great lamp, polish its salt-fogged lens, then light it.
- **A gull who remembers:** the gull on the round window gives different hints
  depending on what you have already found.
- **The keeper walks:** click a hotspot and Marlow walks over to it before he
  acts — every click is answered at once.
- **Win or lose:** light the lamp before dawn for the win screen and a score, or
  watch dawn break in darkness and try again.

## How to play

- **Mouse:** click a hotspot to walk to it and use it. Click an inventory slot
  (or press `1`/`2`/`3`) to select an item, then click where to use it. Hover a
  hotspot to see what it does.
- **Keyboard:** `Tab` cycles hotspots, `Enter`/`Space` confirms, `H` asks for a
  hint, `P` pauses, `R` restarts, `M` mutes.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

The game is static files under `game/` — no build step, no network requests, no
external assets. All art is drawn on canvas and all sound is WebAudio made at
run time.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
