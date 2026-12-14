# Downfall

A computer version of the 1970s two-sided Milton Bradley board game Downfall (German: Slotter).

Status: the engine (phase 1) and a playable solo game in one HTML file (phase 2, with the build-time geometry of phase 2b and the solo mode of phase 3) are built. The two-player modes and the computer opponent are not built yet, see "Not built yet".

Plan and rules research: [261214v10_downfall-rules-and-plan.md](261214v10_downfall-rules-and-plan.md). Earlier versions are in `_archive/`.

The geometry in `config/geometry.json` (preset `best_estimate`) is a placeholder. Its diameters, centres, start angles, side offsets and slot width are estimates that were not measured on a real copy of the game. The game draws and plays whatever that file says, and says so on its start screen.

## Play

Needs Node 18 or newer for the build. No packages to install, no network access.

```
npm run build
```

This writes `dist/downfall.html` (not kept in git). Open that file in a browser, for example by double click. It is one self-contained page: engine, interface, styles, sound and the default geometry preset are inside, and it loads nothing else, so it runs offline.

You play solo practice: your side of the frame with two chutes of five chips each. The far side carries hidden chips with their own two chutes. They are not drawn and cannot make you lose, but they turn with your wheels and you hear them change wheels. On the start screen you choose the starting order (1-2-3-4-5, 5-4-3-2-1, or 5-5-3-3-1 and 4-4-2-2-1 with alternating colours) and the rules (standard, beginner, random loading order).

### Keys

| Key | Action |
|---|---|
| 1 to 5 | Select a wheel |
| Left, Right | Turn the selected wheel by one step (15 degrees for wheels 1 to 4, 12 degrees for wheel 5, from the geometry file). Right is clockwise as you see the wheel. Keys repeat when held. |
| Enter | End the turn. Needed before another wheel can be chosen. |
| Z, Ctrl+Z, Cmd+Z | Undo one step, as far back as the start of the game |
| Shift+Z, Ctrl+Y, Cmd+Shift+Z | Redo |
| R | Restart with the same settings (asks for a second R while a game is running) |
| N, Esc | Start screen (Esc there returns to the running game) |
| M | Sound on or off. Sound is on by default and starts with the first key press. |
| F | Fast mode: no animation |
| D | Debug: contact points, slot tolerance and wheel angles |

On the start screen: 1, 2, 3 pick the starting order, Tab and the arrow keys move between the options, Enter starts.

### Options in the address

Add them after the file name, for example `downfall.html?order=54321&start=1`.

| Option | Meaning |
|---|---|
| `order` | `12345`, `54321` or `mixed` (also 1, 2, 3) |
| `variant` | `standard`, `beginner` or `random` |
| `chuteA=right` | Third starting order only: the 5-5-3-3-1 chute is the right one |
| `seed` | Whole number for the random variant |
| `start=1` | Skip the start screen |
| `fast=1`, `debug=1`, `mute=1` | Start with fast mode, debug drawing or sound off |
| `speed` | Animation speed factor, 0.01 to 10. `speed=0.1` is slow motion. |
| `dev=two_player` | Developer aid only: both players take turns on one screen, each seeing their own side, nothing hidden and no cover screen. It exists to look at the mirrored side and at the lock on the wheel the other player just turned. It is not the hot-seat mode of the plan. |

### Not built yet

- Two players side by side, two players with a hidden side and a cover screen, and the computer opponent (plan phases 4 to 6).
- The balance script (plan 4.2) and any tuning of the geometry.
- The settings menu: three-in-a-row limit, classic penalty and the choice of chute A are engine options without a control on the page (chute A only through the address).
- Touch and mouse control, a rules page, export of the game log from the page, a text description of the board for screen readers (plan phase 7). The page is keyboard only. Messages are announced through a live region, but the board itself is a picture.

## Interface (phase 2)

Sources are in `src/ui/`. The build (`scripts/build.js`) wraps every module in a function, in dependency order, and puts them with the styles and the geometry into `src/ui/index.template.html`. The geometry is checked at build time: an invalid `config/geometry.json` stops the build. Only the default preset is embedded, as JSON data in the page. To change the geometry of the game, edit the file and build again.

| Module | Content |
|---|---|
| `keymap.js` | Key to action, and the key hints shown on screen (pure) |
| `settings.js` | Start settings, the options in the address, timer text (pure) |
| `transform.js` | Board units to picture coordinates for one side: wheels, slots, chutes, tray, chip places, contact points (pure) |
| `animation.js` | Engine events to animation steps and sound cues, and the animator that plays them against a copy of the board (pure) |
| `sound.js` | WebAudio sounds made in code: click, tick, tray, win, lose |
| `render.js` | SVG drawing of one side |
| `app.js`, `main.js` | Start screen, key handling, status panel, frame loop |

Choices made in the interface, where the plan was open:

- The picture is the view of the player: player 1's side is drawn as the config file gives it, player 2's side as its mirror image.
- The config file has no chip size, chute shape or tray place. Chips are drawn with 26 percent of the radius of the smallest wheel, a chute runs straight outwards from its entry angle on wheel 1, and the tray is a box next to the exit point of wheel 5 that shows the chips in order of arrival. These are drawing choices only: they do not change when a chip falls.
- A drawn slot is as wide as a chip. The slot tolerance of the engine (8 degrees in the placeholder preset) is an angle, shown by the debug drawing, so a chip can fall when its pocket is drawn slightly off the contact point.
- Start marks: each wheel has a white arrow that turns with it, and the frame has an orange outline at 12 o'clock that the arrow fills in the start position. Where the marks sit on the real game is not known.
- The engine applies a key at once. The picture follows by replaying the engine's events (rotation in 1 degree sub-steps, chip moves), and speeds up when keys are held so that it does not fall behind.
- Sounds: one click per key step, a soft tick for every chip that changes wheel on either side (the hidden chips are heard, as on the real game), a low double knock for the tray, and a win and a lose tune.
- Chips: colour is not the only cue. Every chip shows its number, and the second colour of a player has an inner ring (blue solid and yellow ringed for player 1, green solid and white ringed for player 2).
- In solo practice no wheel is ever locked. The lock drawing (hatching and a padlock) exists for the later modes and can be seen with `dev=two_player`.

### Checks

```
npm test
npm run build
npm run screenshot -- /some/output/directory
```

`npm test` also runs tests of the build (the page is self-contained and holds the geometry values), of the pure interface logic, and of the shipped geometry (a greedy planner in `scripts/solver.js` walks chips to the tray with the keys of the game, so the placeholder geometry is known to be playable and winnable).

`npm run screenshot` is a developer check of the built page in a real browser. It needs Playwright with Chromium on the machine (it is not a dependency of this project and is not installed by it). It opens `dist/downfall.html`, plays scripted games by key presses, saves screenshots (default directory: `downfall-screenshots` in the system temp directory) and fails on any browser console error.

## Engine (phase 1)

The engine is pure logic: no graphics, no sound, no file access (except `load-node.js`).

The placeholder geometry is meant to be tuned (plan sections 4.1 and 7).

### Running the tests

Needs Node 18 or newer. No packages to install.

```
npm test
```

This runs `node --test test/*.test.js` with the built-in test runner. The engine tests use small hand-made geometries (`test/helpers.js`), so they do not depend on the placeholder angles. Only `test/solver.test.js` and `test/build.test.js` read `config/geometry.json`, on purpose.

### What the engine exposes

Everything is exported from `src/engine/index.js` (ES modules, no dependencies, no file access). Reading the config file under Node is in `src/engine/load-node.js`.

```js
import { createGame, replay } from './src/engine/index.js';
import { loadPreset } from './src/engine/load-node.js';

const { name, preset } = loadPreset(); // the default preset of config/geometry.json
const game = createGame({ geometry: preset, geometryName: name });

game.selectWheel(1);         // wheels 1 to 5
game.turn('left');           // one key step, as often as wished, 'left' or 'right'
game.endTurn();
game.undo(); game.redo();    // through the whole game, back to the start
const copy = replay(game.exportJSON());
```

| Module | Content |
|---|---|
| `geometry.js` | `validatePreset`, `validateGeometryFile` (errors and warnings), `resolvePreset` (contact angles derived from centres and diameters), `slotAngle` |
| `load-node.js` | `loadGeometryFile`, `loadPreset` (Node only) |
| `setup.js` | Starting orders `1-2-3-4-5`, `5-4-3-2-1`, `5-5-3-3-1/4-4-2-2-1`, random order, check that every colour has 1 to 5 |
| `state.js` | Plain state: one angle per wheel, and per side the two chutes, the slots and the tray |
| `physics.js` | `rotateWheel` (1 degree sub-steps) and `settle` (gravity to a fixed point, lowest wheel first) |
| `rules.js` | Legal wheels, wheel 5 exception, three-in-a-row limit, classic penalty, tray order, win and loss |
| `game.js` | `Game` and `createGame` (turn flow, events, undo, redo, `exportLog`, `exportJSON`), `replay` |

`createGame` options: `geometry` (one preset, required), `geometryName`, `mode` (`two_player` or `solo`), `variant` (`standard`, `beginner`, `random`), `startingOrder`, `chuteA` (`left` or `right`), `seed` or `rng` (random variant), `randomPerPlayer`, `firstPlayer`, `threeInARowLimit` and `classicPenalty` (both off by default).

Every action returns `{ ok, reason, events }`. Events: `wheel_selected`, `wheel_rotated` (one per 1 degree sub-step), `chip_moved` (from, to, side, owner), `chip_in_tray`, `note` (solo: ghost chip out of order), `loss`, `win`, `penalty`, `turn_skipped`, `turn_ended`, `turn_started`, `undo`. `game.on(listener)` delivers them as they happen.

Conventions: players, sides, wheels and colours count from 1 (colours 1 and 2 belong to player 1, colours 3 and 4 to player 2). Angles are degrees clockwise from 12 o'clock. The wheel angle in the state is the view from player 1's side. Player 2 sees the mirror image, so `turn('right')` is clockwise for whoever presses it and turns the shared wheel the opposite way for the other side.

### Choices made where the plan was open

- Two chips of different players falling in the same 1 degree sub-step: the chip of the player who is turning is resolved first.
- A turn must contain at least one key step. Ending a turn without turning is only accepted when no wheel may be turned at all.
- Once a wheel has been turned in a turn, no other wheel can be chosen in that turn.
- Starting order `5-5-3-3-1/4-4-2-2-1`: chute A starts with the first colour and chute B with the second, so that every colour has 1 to 5 exactly once.
- Random variant: both players get the same random order unless `randomPerPlayer` is set.
- The first colour of each player sits in the left chute (plan section 7, point 4 is still open).
- The check "solvable in principle" from plan section 4.3 is not implemented. Only the chip sets are checked.
