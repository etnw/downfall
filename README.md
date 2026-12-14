# Downfall

A computer version of the 1970s two-sided Milton Bradley board game Downfall (German: Slotter).

Status: the engine (phase 1) and a playable solo game in one HTML file (phase 2, with the build-time geometry of phase 2b and the solo mode of phase 3) are built. The two-player modes and the computer opponent are not built yet, see "Not built yet".

Plan and rules research: [261214v12_downfall-rules-and-plan.md](261214v12_downfall-rules-and-plan.md). Earlier versions are in `_archive/`.

The geometry lives in `config/geometry.json`, which holds two presets. The game draws and plays whatever that file says, and says on its start screen which preset is in use and what is known about it. See "Geometry presets" below.

## Play

Needs Node 18 or newer for the build. No packages to install, no network access.

```
npm run build
```

This writes `dist/downfall.html` (not kept in git). Open that file in a browser, for example by double click. It is one self-contained page: engine, interface, styles, sound and both geometry presets are inside, and it loads nothing else, so it runs offline.

You play solo practice: your side of the frame with two chutes of five chips each. The far side carries hidden chips with their own two chutes. They are not drawn and cannot make you lose, but they turn with your wheels and, with the sound switched on, you hear them change wheels. On the start screen you choose the starting order (1-2-3-4-5, 5-4-3-2-1, or 5-5-3-3-1 and 4-4-2-2-1 with alternating colours) and the rules (standard, beginner, random loading order).

### Keys

| Key | Action |
|---|---|
| 1 to 5 | Select a wheel |
| Left, Right | Turn the selected wheel by one step (10 degrees for wheels 1 to 4, 9 degrees for wheel 5, from the geometry file). Right is clockwise as you see the wheel. Keys repeat when held. |
| Enter | End the turn. Needed before another wheel can be chosen. |
| Z, Ctrl+Z, Cmd+Z | Undo the last wheel move: the selection of the wheel, all its turn steps and the end of the turn if it follows. A wheel that was only selected and not turned yet is unselected by one undo. Works move by move back to the start of the game. |
| Shift+Z | Undo one single action: one turn step, one selection or one end of turn |
| Y, Ctrl+Y, Ctrl+Shift+Z, Cmd+Shift+Z | Redo one wheel move |
| Shift+Y | Redo one single action |
| R | Restart with the same settings (asks for a second R while a game is running) |
| N, Esc | Start screen (Esc there returns to the running game) |
| M | Sound on or off. Sound is off by default. The key list on the page shows "sound off" or "sound on". |
| F | Fast mode: no animation |
| D | Debug: contact points, slot tolerance and wheel angles |

On the start screen: 1, 2, 3 pick the starting order, G picks the next geometry preset, M ticks or unticks the "Sound" checkbox (unticked by default), Tab and the arrow keys move between the options, Enter starts.

### Options in the address

Add them after the file name, for example `downfall.html?order=54321&start=1`.

| Option | Meaning |
|---|---|
| `order` | `12345`, `54321` or `mixed` (also 1, 2, 3) |
| `variant` | `standard`, `beginner` or `random` |
| `chuteA=right` | Third starting order only: the 5-5-3-3-1 chute is the right one |
| `seed` | Whole number for the random variant |
| `geometry` | Name of a geometry preset: `diagram_3` or `best_estimate`. Without it, or with an unknown name, the default preset of the build is used. |
| `start=1` | Skip the start screen |
| `fast=1`, `debug=1` | Start with fast mode or debug drawing |
| `sound=on` | Start with sound. It is heard from the first key press or click on, because browsers do not allow sound earlier. Without the option sound is off. The earlier `mute` option was removed. |
| `speed` | Animation speed factor, 0.01 to 10. `speed=0.1` is slow motion. |
| `dev=two_player` | Developer aid only: both players take turns on one screen, each seeing their own side, nothing hidden and no cover screen. It exists to look at the mirrored side and at the greyed-out, locked wheel the other player just turned. It is not the hot-seat mode of the plan. |

### Geometry presets

| Preset | What it is |
|---|---|
| `diagram_3` (default) | Wheel sizes, wheel positions, slot layout, start angles, start arrows, slot width, slot depth and hub size measured on Diagram 3 of the official rule sheet (Golden 1994 instructions). |
| `best_estimate` | The earlier placeholder: invented sizes and positions with touching wheels, start angles 0, one slot tolerance of 8 degrees. Not measured. |

Pick one on the start screen (key G) or with `geometry=diagram_3` or `geometry=best_estimate` in the address. The default is the preset named by `"default"` in `config/geometry.json`. `diagram_3` is the default because the planner in `scripts/solver.js` wins a standard solo game with it for the orders 1-2-3-4-5 and 5-4-3-2-1 (`test/solver.test.js` checks this for both presets).

What `diagram_3` knows and does not know:

- Measured on the drawing, by circle fitting on a 300 dpi render of the scan: precision about plus or minus 1.5 percent on radii and plus or minus 2 degrees on angles. Method, raw numbers and helper scripts are in `analysis/diagram3/`. It is a drawing in a rule sheet, not a physical copy of the game.
- The wheels do not touch. The rim gaps between linked wheels are 5 to 7.5 units (wheel 5 has diameter 100), 12 to 25 percent of the smaller radius. The slots bridge the gap.
- The slots have the same linear width on every wheel (15.5 units) and are open to the rim.
- Estimated by eye, not measured: the two chute entry angles on wheel 1 (about 300 and 65 degrees) and the tray exit on wheel 5 (about 119 degrees).
- Unknown: the side offsets, that is how the slots of player 2's side are shifted against player 1's side. The rule sheet shows one side only. The preset uses half a slot pitch per wheel, the same placeholder as `best_estimate`.
- The key steps (10, 10, 10, 10, 9 degrees) are a choice of this program, not taken from the rule sheet. 10 divides the slot pitch of wheels 1 to 4 (360, 120, 180 and 90 degrees). Wheel 5 has a pitch of 72 degrees, so it uses 9 (8 steps per slot). Both presets use these steps. The plan file still names the earlier 15 and 12.
- When exactly a chip changes place is a model, not a measurement, see "Slot width, tolerance and rim gaps" below.

### Not built yet

- Two players side by side, two players with a hidden side and a cover screen, and the computer opponent (plan phases 4 to 6).
- The balance script (plan 4.2) and any tuning of the geometry.
- The settings menu: three-in-a-row limit, classic penalty and the choice of chute A are engine options without a control on the page (chute A only through the address).
- Touch and mouse control, a rules page, export of the game log from the page, a text description of the board for screen readers (plan phase 7). The page is keyboard only. Messages are announced through a live region, but the board itself is a picture.

## Interface (phase 2)

Sources are in `src/ui/`. The build (`scripts/build.js`) wraps every module in a function, in dependency order, and puts them with the styles and the geometry into `src/ui/index.template.html`. The geometry is checked at build time: an invalid `config/geometry.json` stops the build. Every preset of the file is embedded, as JSON data in the page, together with the name of the default preset. To change the geometry of the game, edit the file and build again.

| Module | Content |
|---|---|
| `keymap.js` | Key to action, and the key hints shown on screen (pure) |
| `settings.js` | Start settings, the options in the address, timer text (pure) |
| `transform.js` | Board units to picture coordinates for one side: wheels, slots, chutes, tray, chip places, contact points (pure) |
| `animation.js` | Engine events to animation steps and sound cues, and the animator that plays them against a copy of the board (pure) |
| `sound.js` | WebAudio sounds made in code: click, tick, tray, win, lose. Off until switched on. |
| `render.js` | SVG drawing of one side |
| `app.js`, `main.js` | Start screen, key handling, status panel, frame loop |

Choices made in the interface, where the plan was open:

- The picture is the view of the player: player 1's side is drawn as the config file gives it, player 2's side as its mirror image.
- The config file has no chip size, chute shape or tray place. A chute runs straight outwards from its entry angle on wheel 1, and the tray is a box next to the exit point of wheel 5 that shows the chips in order of arrival. Both follow the wheel centres of the preset. These are drawing choices only: they do not change when a chip falls.
- Chips and slots. With a linear slot width in the preset (`diagram_3`), a slot is drawn as a channel of that width from the rim to its inner end (`slotInner`), open to the rim, the hub has the preset's radius, and a chip is drawn at 90 percent of the slot width, at the rim end of its slot. Without it (`best_estimate`), chips are drawn with 26 percent of the radius of the smallest wheel and a slot is a round pocket at the rim, as wide as a chip.
- Linked wheels with a rim gap are joined by a short drawn channel along the line between their centres. It only shows the way of the chip.
- The slot tolerance of the engine is an angle per wheel, shown by the debug drawing, so a chip can fall when its slot is drawn slightly off the contact point.
- Start marks: each wheel has a white arrow that turns with it, and the frame has an orange outline that the arrow fills in the start position. With `arrowAngle` in the preset (`diagram_3`) both sit at the measured angle of the arrow on the wheel, otherwise at 12 o'clock. They are drawn next to the hub. For player 2's side the angle is mirrored, which is a guess: the rule sheet shows one side only.
- The engine applies a key at once. The picture follows by replaying the engine's events (rotation in 1 degree sub-steps, chip moves), and speeds up when keys are held so that it does not fall behind.
- Sound is off by default. While it is off the page creates no audio context and plays nothing. Switching it on (M, the checkbox on the start screen) creates the context in that key press or click.
- Sounds: one click per key step, a soft tick for every chip that changes wheel on either side (the hidden chips are heard, as on the real game), a low double knock for the tray, and a win and a lose tune.
- Chips: colour is not the only cue. Every chip shows its number, and the second colour of a player has an inner ring (blue solid and yellow ringed for player 1, green solid and white ringed for player 2).
- Locked wheel. The wheel the other player has just turned cannot be selected by the next player. It is drawn greyed out: a plain grey wheel with a grey outline and reduced contrast, and a small padlock under the hub so that it can be read without colour. Pressing its number key gives a message that says why it cannot be selected. The exception of the rule sheet holds: when your last chip is in wheel 5, wheel 5 is not locked. In solo practice no wheel is ever locked. The lock exists for the later modes and can be seen with `dev=two_player`.

### Checks

```
npm test
npm run build
npm run screenshot -- /some/output/directory [preset]
```

`npm test` also runs tests of the build (the page is self-contained and holds the geometry values), of the pure interface logic, and of the shipped geometry (a greedy planner in `scripts/solver.js` walks chips to the tray with the keys of the game, so both presets are known to be playable and winnable).

`npm run screenshot` is a developer check of the built page in a real browser. It needs Playwright with Chromium on the machine (it is not a dependency of this project and is not installed by it). It opens `dist/downfall.html`, plays scripted games by key presses, saves screenshots (default directory: `downfall-screenshots` in the system temp directory) and fails on any browser console error. It checks the default preset, or the preset named as second argument, for example `npm run screenshot -- /some/output/directory best_estimate`.

## Engine (phase 1)

The engine is pure logic: no graphics, no sound, no file access (except `load-node.js`).

The geometry is meant to be tuned (plan sections 4.1 and 7).

### Slot width, tolerance and rim gaps

A preset gives the window in which a chip changes place in one of three ways, per wheel in this order:

1. `slotTolerance` on the wheel: an angle in degrees to either side of the gate.
2. `slotWidth` on the preset: a linear slot width in the units of the file. The tolerance of a wheel of radius R is then `asin(slotWidth / (2 R))` degrees, the half angle that the slot mouth covers at the rim as seen from the wheel centre. A chip changes place while the gate lies inside the mouth. The same width gives a wider window on a smaller wheel: about 14.6, 12.2, 14.7, 10.5 and 8.9 degrees for wheels 1 to 5 of `diagram_3`.
3. `slotTolerance` on the preset: one angle for all wheels (`best_estimate`: 8 degrees).

A gate is a chute entry, the tray exit, or an end of the line between the centres of two linked wheels. Linked wheels must touch unless the preset sets `maxRimGap`, the largest allowed rim gap as a fraction of the smaller radius (`diagram_3`: 0.3, a validation limit, not a measurement). Overlapping wheels, an unreachable wheel and no route to the tray stay errors.

Transfer across a gap: a chip moves from the upper to the lower wheel in the 1 degree sub-step in which the centre line runs through the mouth of the occupied slot above and through the mouth of a free slot below, each within its own wheel's tolerance. It crosses at once and never rests in the gap. The loader warns when a gap is not smaller than half the slot width, because then a chip (about as wide as a slot) could leave the upper wheel without reaching the lower one, which the engine does not model.

This rule is a model. The rule sheet does not say how far a slot may be off for a chip to fall, and the real chip size is not known.

### Running the tests

Needs Node 18 or newer. No packages to install.

```
npm test
```

This runs `node --test test/*.test.js` with the built-in test runner. The engine tests use small hand-made geometries with exact angles (`test/helpers.js`), one of them with a rim gap and a linear slot width, so they do not depend on the values of the config file. Tests that read `config/geometry.json` do so on purpose: `test/solver.test.js` and `test/build.test.js` (both presets are playable and embedded), and some tests in `test/geometry.test.js`, `test/rules.test.js`, `test/history.test.js` and `test/ui.test.js` that check the shipped presets themselves.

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
game.undo(); game.redo();    // one single action, through the whole game, back to the start
game.undoMove(); game.redoMove(); // one wheel move: selection, all its turn steps, end of the turn
const copy = replay(game.exportJSON());
```

| Module | Content |
|---|---|
| `geometry.js` | `validatePreset`, `validateGeometryFile` (errors and warnings), `resolvePreset` (contact angles derived from centres and diameters, rim gaps, one tolerance per wheel), `slotAngle`, `slotWidthTolerance` |
| `load-node.js` | `loadGeometryFile`, `loadPreset` (Node only) |
| `setup.js` | Starting orders `1-2-3-4-5`, `5-4-3-2-1`, `5-5-3-3-1/4-4-2-2-1`, random order, check that every colour has 1 to 5 |
| `state.js` | Plain state: one angle per wheel, and per side the two chutes, the slots and the tray |
| `physics.js` | `rotateWheel` (1 degree sub-steps) and `settle` (gravity to a fixed point, lowest wheel first) |
| `rules.js` | Legal wheels, wheel 5 exception, three-in-a-row limit, classic penalty, tray order, win and loss |
| `game.js` | `Game` and `createGame` (turn flow, events, `undo`, `redo`, `undoMove`, `redoMove`, `exportLog`, `exportJSON`), `replay` |

`createGame` options: `geometry` (one preset, required), `geometryName`, `mode` (`two_player` or `solo`), `variant` (`standard`, `beginner`, `random`), `startingOrder`, `chuteA` (`left` or `right`), `seed` or `rng` (random variant), `randomPerPlayer`, `firstPlayer`, `threeInARowLimit` and `classicPenalty` (both off by default).

Every action returns `{ ok, reason, events }`. Events: `wheel_selected`, `wheel_rotated` (one per 1 degree sub-step), `chip_moved` (from, to, side, owner), `chip_in_tray`, `note` (solo: ghost chip out of order), `loss`, `win`, `penalty`, `turn_skipped`, `turn_ended`, `turn_started`, `undo`. `game.on(listener)` delivers them as they happen.

Conventions: players, sides, wheels and colours count from 1 (colours 1 and 2 belong to player 1, colours 3 and 4 to player 2). Angles are degrees clockwise from 12 o'clock. The wheel angle in the state is the view from player 1's side. Player 2 sees the mirror image, so `turn('right')` is clockwise for whoever presses it and turns the shared wheel the opposite way for the other side.

### Choices made where the plan was open

- Two chips of different players falling in the same 1 degree sub-step: the chip of the player who is turning is resolved first.
- A turn must contain at least one key step. Ending a turn without turning is only accepted when no wheel may be turned at all.
- Once a wheel has been turned in a turn, no other wheel can be chosen in that turn.
- Undo by wheel move (`undoMove`, the Z key): when the history ends with a turn step or the end of a turn, the whole turn is undone, back to the end of the turn before it. This includes selections that were dropped for another wheel, and a second selection of the same wheel in the middle of the move. When the history ends with selections only, just those are undone. `redoMove` restores the same units. The log stays a list of single actions, so export and replay are not affected.
- Starting order `5-5-3-3-1/4-4-2-2-1`: chute A starts with the first colour and chute B with the second, so that every colour has 1 to 5 exactly once.
- Random variant: both players get the same random order unless `randomPerPlayer` is set.
- The first colour of each player sits in the left chute (plan section 7, point 4 is still open).
- The check "solvable in principle" from plan section 4.3 is not implemented. Only the chip sets are checked.
