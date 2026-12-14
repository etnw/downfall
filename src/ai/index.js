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
// Levels. Only the built ones can be chosen:
//   easy    "sequential"  one chip at a time. Knows the own side only.
//   medium  "pipeline"    not built yet. Will know the own side only.
//   hard    "hunter"      not built yet. Will track the other side exactly:
//                         it follows from the visible history (see view.js).
// To add a level: write createMedium or createHard with chooseTurn(view),
// put it into MAKERS below and set built to true.

import { createEasy } from './easy.js';
import { ownSideView, fullView } from './view.js';

export const LEVELS = [
  { id: 'easy', label: 'Easy: one chip at a time, knows its own side only', built: true, knows: 'own' },
  { id: 'medium', label: 'Medium: several chips per turn, own side only', built: false, knows: 'own' },
  { id: 'hard', label: 'Hard: also tracks and hunts your chips', built: false, knows: 'both' },
];

const MAKERS = { easy: createEasy };

export function levelInfo(level) {
  return LEVELS.find((l) => l.id === level) || null;
}

export function isBuilt(level) {
  const info = levelInfo(level);
  return Boolean(info && info.built && MAKERS[level]);
}

// A policy: { level, chooseTurn(view) }. Throws for a level that is not built.
export function createPolicy(level, { seed = 0 } = {}) {
  if (!isBuilt(level)) throw new Error('computer level "' + level + '" is not built');
  return MAKERS[level]({ seed });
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
