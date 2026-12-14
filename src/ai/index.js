// The computer opponent. Pure, no DOM access, no random numbers of its own:
// the same view and the same seed always give the same turn.
//
//   const policy = createPolicy('easy', { seed: 7 });
//   const turn = policy.chooseTurn(viewFor('easy', game, player));
//   // turn: { wheel: 1 to 5, steps: [{ direction: 'left' or 'right', count }] }
//
// A turn is one whole turn of the player to move. The page plays it through
// the engine one key at a time, like a human: select, turn, turn, ..., end
// (turnActions). So the log, undo and replay stay exact.
//
// Levels:
//   easy    "sequential"  one chip at a time (easy.js). Knows the own side only.
//   medium  "pipeline"    the progress of all own chips, two own turns deep
//                         (search.js). Knows the own side only.
//   hard    "hunter"      like medium, and it scores the damage to the other
//                         player (search.js). It tracks the other side
//                         exactly: that side follows from the visible history
//                         (see view.js). The only level that is given it.
// medium and hard are the policies pipeline and hunter of the measurement
// lab, moved here (see search.js). easy was written here.
// To add a level: a function that returns { level, chooseTurn(view) }, an
// entry in MAKERS and an entry in LEVELS with built true.

import { createEasy } from './easy.js';
import { createMedium, createHard } from './search.js';
import { ownSideView, fullView } from './view.js';

export const LEVELS = [
  { id: 'easy', label: 'Easy: one chip at a time, knows its own side only', built: true, knows: 'own' },
  { id: 'medium', label: 'Medium: several chips per turn, knows its own side only', built: true, knows: 'own' },
  { id: 'hard', label: 'Hard: also tracks your side from the wheel turns and hunts your chips', built: true, knows: 'both' },
];

const MAKERS = { easy: createEasy, medium: createMedium, hard: createHard };

export function levelInfo(level) {
  return LEVELS.find((l) => l.id === level) || null;
}

export function isBuilt(level) {
  const info = levelInfo(level);
  return Boolean(info && info.built && MAKERS[level]);
}

// A policy: { level, chooseTurn(view) }. Throws for a level that is not built.
// params replaces numbers of medium and hard (search.js), for tests.
export function createPolicy(level, { seed = 0, params } = {}) {
  if (!isBuilt(level)) throw new Error('computer level "' + level + '" is not built');
  return MAKERS[level]({ seed, params });
}

// The view a level may be given: the own side for easy and medium, both
// sides for hard.
export function viewFor(level, game, player) {
  const info = levelInfo(level);
  if (!info) throw new Error('unknown computer level "' + level + '"');
  return info.knows === 'both' ? fullView(game, player) : ownSideView(game, player);
}

// The engine actions of a turn, one per key press.
export function turnActions(turn) {
  const actions = [{ type: 'select', wheel: turn.wheel }];
  for (const step of turn.steps) {
    for (let i = 0; i < step.count; i++) actions.push({ type: 'turn', direction: step.direction });
  }
  actions.push({ type: 'end' });
  return actions;
}

// Play a whole turn at once (tests and headless games). Stops when the game
// ends in the middle of the turn. Returns { ok, reason, events }.
export function applyTurn(game, turn) {
  const events = [];
  for (const action of turnActions(turn)) {
    if (game.isOver) break;
    const r = game.apply(action);
    if (!r.ok) return { ok: false, reason: r.reason, events };
    events.push(...r.events);
  }
  return { ok: true, reason: null, events };
}
