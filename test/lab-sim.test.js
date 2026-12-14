// The lab's fast simulator must agree with the real engine: lab games are
// written as engine logs, replayed with the engine's replay(), and every
// wheel, chute, slot, tray and the result are compared.

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { STARTING_ORDERS } from '../src/engine/setup.js';
import { replay } from '../src/engine/game.js';
import { buildSim, newState, legalWheels, playTurn, blindCopy } from '../tools/lab/sim.js';
import { playGame } from '../tools/lab/play.js';
import { engineLog, simResult, engineDifferences } from '../tools/lab/enginelog.js';
import { withValues } from '../tools/lab/grid.js';

const { file } = loadGeometryFile();

function check(B, name, config) {
  const g = playGame(B, { turnCap: 150, sampleRate: 0, keepMoves: true, ...config });
  const log = engineLog(B, name, g.row.first, g.moves, simResult(B, g.state));
  assert.deepEqual(engineDifferences(B, g.state, log), []);
  return { g, log };
}

for (const name of Object.keys(file.presets)) {
  for (const order of STARTING_ORDERS) {
    test('lab simulator agrees with the engine: ' + name + ', order ' + order, () => {
      const B = buildSim(file.presets[name], { startingOrder: order, name });
      const pairs = [['random', 'random'], ['sequential', 'random'], ['random', 'sequential'], ['sequential', 'sequential']];
      let ended = 0;
      pairs.forEach((policies, k) => {
        for (let i = 0; i < 4; i++) {
          const { g } = check(B, name, { policies, first: i % 2, seed: 100 * k + i });
          if (g.row.winner !== 0) ended += 1;
        }
      });
      assert.ok(order !== '1-2-3-4-5' || ended > 0, 'some games reach an end');
    });
  }
}

test('lab simulator agrees with the engine for pipeline and hunter, and with other side offsets', () => {
  const preset = withValues(file.presets.diagram_3, [45, 15, 30, 75, 12], null);
  const B = buildSim(preset, { name: 'changed' });
  check(B, 'changed', { policies: ['pipeline', 'hunter'], first: 0, seed: 5, turnCap: 60 });
  check(B, 'changed', { policies: ['hunter', 'pipeline'], first: 1, seed: 6, turnCap: 60 });
});

test('a lab log is a complete engine log: the engine reaches the same result', () => {
  const B = buildSim(file.presets.diagram_3, { name: 'diagram_3' });
  const { g, log } = check(B, 'diagram_3', { policies: ['sequential', 'sequential'], first: 1, seed: 3, turnCap: 400 });
  const game = replay(JSON.parse(JSON.stringify(log)));
  assert.equal(game.isOver, true);
  assert.equal(game.result.winner, g.row.winner);
  assert.equal(game.setup.firstPlayer, 2);
});

test('the wheel the opponent just turned is not legal, and a blind copy holds no opponent chips', () => {
  const B = buildSim(file.presets.diagram_3, {});
  const d = newState(B, 0);
  assert.deepEqual(legalWheels(B, d), [0, 1, 2, 3, 4]);
  playTurn(B, d, 2, 1, 3);
  assert.deepEqual(legalWheels(B, d), [0, 1, 3, 4]);
  const blind = blindCopy(B, d, 0);
  const O = B.O;
  assert.ok(Array.from(blind.subarray(O.SLOT + B.totalSlots, O.SLOT + 2 * B.totalSlots)).every((c) => c === -1));
  assert.equal(blind[O.HEAD + 2], 5);
  assert.deepEqual(Array.from(blind.subarray(O.SLOT, O.SLOT + B.totalSlots)), Array.from(d.subarray(O.SLOT, O.SLOT + B.totalSlots)));
});
