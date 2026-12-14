# Downfall

A computer version of the 1970s two-sided Milton Bradley board game Downfall (German: Slotter).

Status: phase 1 (engine and tests) is built, see "Engine (phase 1)" below. No interface yet.

Plan and rules research: [261214v10_downfall-rules-and-plan.md](261214v10_downfall-rules-and-plan.md). Earlier versions are in `_archive/`.

Planned modes: solo practice; two players side by side; two players with one side hidden; one player against the computer (hidden or both sides visible).

## Engine (phase 1)

Status: phase 1 of the plan is built. It is a pure-logic engine with tests. There is no interface, sound or computer opponent yet.

The geometry in `config/geometry.json` (preset `best_estimate`) is a placeholder. Its diameters, centres, start angles, side offsets and slot width are estimates that were not measured on a real copy of the game. They are meant to be tuned (plan sections 4.1 and 7).

### Running the tests

Needs Node 18 or newer. No packages to install.

```
npm test
```

This runs `node --test test/*.test.js` with the built-in test runner. The tests use small hand-made geometries (`test/helpers.js`), so they do not depend on the placeholder angles.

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
