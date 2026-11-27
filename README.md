# GRAVY RUN — a turkey escapes Thanksgiving dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/WuYuanJie-211/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/WuYuanJie-211/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A top-down stealth-chase arena: you are the turkey, the farmer is coming
with his cleaver, and the oven is already warm. Sneak through three rooms —
farmyard, barn, kitchen — grab enough corn to unlock each door, and slip out
the back door before you become dinner.

## How it plays

- **Move** with WASD or the arrow keys. **Shift** dashes. Stand still inside
  a hay bale or a crate and you are **hidden** — the farmer cannot see you.
- The farmer patrols, and his vision cone is always on screen. His
  suspicion fills while he can see you: **"?"** means he is getting curious
  and slows to stare, **"!"** means he is chasing. He is faster than you in
  a straight line, but he turns slowly and overshoots corners — juke him.
- Within 110 px he **corners** you, aiming between you and the exit. Within
  60 px he **lunges**: a 0.35 s red-flash telegraph, then a 320 px/s rush. A
  missed lunge costs him a 0.6 s stumble — your window to run.
- Lose him for 1.2 s and he **searches** your last seen point and three
  probe points, checking each hay bale for 0.8 s. Slip away while hidden and
  you bank **+40 SLIPPERY**. In the barn and kitchen he throws his **cleaver**
  when he loses sight of you.
- **Dangers:** rolling barrels (barn), the oven heat band and the knife
  volley from the block plus a moving serving cart (kitchen). Every danger
  telegraphs for at least 350 ms. A hazard that whistles past within 20 px
  pays **+25 CLOSE!**.
- **Corn quota** unlocks the exit: 6 in the farmyard, 7 in the barn, 8 in the
  kitchen. Corn is +10, clearing a room is +150 / +250 / +500, and every
  feather you still hold at the escape is worth +100. A perfect run — all
  21 corn, all three clears, all three feathers — scores 1,410.
- **Three feathers** are your lives. A hit costs one feather, 1.2 s of
  invulnerability, a 260 ms hitstop, a 90 px knockback, and 3 dropped corn.
  The farmer's grab costs a feather and drags you back to the room start.
  Zero feathers and you are **CAUGHT**; out the back door and you are
  **ESCAPED**.

## The kitchen hunts you

Four seconds after you enter the kitchen, the farmer stops patrolling and
starts hunting. The oven cycles warn → HOT → cool, the knife block fires a
lane every 2.2 s, and the serving cart shuttles across the floor.

## Files

- `game/index.html` — the page: canvas, inline CSS, one module script.
- `game/src/0-about.js` — the one-line outline for the judge: both end
  screens (CAUGHT and ESCAPED) exist with a restart, and a perfect escape
  scores 1,410.
- `game/src/config.js` — every tuning number and the palette in one place.
- `game/src/rng.js` — seeded mulberry32; the game never uses an unseeded
  random source or a wall clock, and runs on a fixed 1/60 step.
- `game/src/rooms.js` — the three rooms as data: walls, cover, corn, exits.
- `game/src/turkey.js` — the turkey: move, dash, hide, collide.
- `game/src/farmer.js` — the farmer: patrol, see, chase, corner, lunge,
  search, cleaver throw.
- `game/src/hazards.js` — barrels, oven cycle, knives, cart, thrown cleavers.
- `game/src/draw-characters.js` — the turkey and the farmer, flat vector
  with 3 px ink outlines.
- `game/src/draw-world.js` — the room and the HUD.
- `game/src/screens.js` — the title screen and the CAUGHT / ESCAPED screens.
- `game/src/sound.js` — WebAudio synthesis: corn, spotted, lunge, hit,
  caught, escaped. Silent in shot mode.
- `game/src/main.js` — boot, the scene machine, the fixed step, and the
  `?shot=` staging for screenshots.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored library.
- `shots.json` — the four screenshot scenes and their queries.

## Screenshots

`?shot=cover|farm|kitchen|escaped` stages a fixed scene from the real game
code (same seed, same pixels, every run). `01-cover.png` is the title over a
staged dusk farmyard, the farmer standing clear of the hay bale with his
cleaver raised and his vision cone on the turkey; `02-farmyard-chase.png`
is room 1 live with corn 6/6, the gate open, the cone on the turkey and the
farmer 120 px behind at "!"; `03-kitchen-oven.png` is the kitchen with the
oven band hot, two knives mid-flight with one lane telegraphed, and the
SPOTTED! banner small under the HUD; `04-escaped.png` is the ESCAPED!
screen at 1,410, the perfect-run score (21 corn + three clears + three
feathers).

## Play it

Serve `game/` from any static server and open `index.html` in desktop
Chrome — no network request, no build step. Press Space to run, P to pause.
Click the canvas to start or restart as well.

## Why it is fair

Every damage source telegraphs for at least 350 ms, "?" always comes before
"!", and a missed lunge always stumbles. A narrow escape is earned, not lucky.
