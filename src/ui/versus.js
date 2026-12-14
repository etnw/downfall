// One player against the computer: who moves when, how the computer's turn
// is played out key by key, how far undo goes, and the texts that name "you"
// and "the computer". Pure, no DOM access.
//
// The computer never gets a shortcut: its turn goes through the engine as
// the same single actions a human makes (select, turn, ..., end), one at a
// time, so the log, undo and replay cannot tell the two apart.

import { turnActions } from '../ai/index.js';

export const COMPUTER_VIEWS = ['hidden', 'both'];
export const COMPUTER_VIEW_LABELS = {
  hidden: 'Hidden: only your side is shown',
  both: 'Both sides visible',
};

// Pauses in milliseconds: before the computer starts, after it selects a
// wheel, and between two key steps. Fast mode keeps a short pause only.
export const VERSUS_TIMING = { thinkMs: 600, fastThinkMs: 120, selectMs: 350, stepMs: 45 };

export function computerSeat(humanSeat) {
  return humanSeat === 1 ? 2 : 1;
}

// 'human', 'computer' or 'nobody' (the game is over).
export function whoMoves({ current, over, humanSeat }) {
  if (over) return 'nobody';
  return current === humanSeat ? 'human' : 'computer';
}

// ---- the computer's turn ----

// Plays the computer's turns. policy is from ai/index.js, viewOf(game, player)
// builds the view the level may know.
//   advance({ game, now, idle, fast })
// is called again and again (every frame). It does at most one thing: start
// to think, or apply one action. Returns null, or { action, result } for an
// action that was applied to the game. idle says that the picture has caught
// up, so a step is only made when the last one was shown.
// After an undo by the human the reply is in the engine's redo stack. It is
// then taken from there, which keeps the rest of the redo stack. The policy
// is deterministic, so it is the same turn it would choose again.
export function createComputerPlayer({ humanSeat, policy, viewOf, timing = VERSUS_TIMING }) {
  const seat = computerSeat(humanSeat);
  let phase = 'idle'; // 'idle', 'thinking' or 'moving'
  let queue = [];
  let fromRedo = false;
  let readyAt = 0;
  let lastTurn = null;

  function reset() {
    phase = 'idle';
    queue = [];
    fromRedo = false;
  }

  function nextRedoIsMine(game) {
    const next = game.redoStack[game.redoStack.length - 1];
    return Boolean(next && next.player === seat);
  }

  function advance({ game, now, idle = true, fast = false }) {
    if (game.isOver || game.currentPlayer !== seat) {
      reset();
      return null;
    }
    if (phase === 'idle') {
      phase = 'thinking';
      readyAt = now + (fast ? timing.fastThinkMs : timing.thinkMs);
      return null;
    }
    if (!idle || now < readyAt) return null;
    if (phase === 'thinking') {
      fromRedo = nextRedoIsMine(game);
      if (!fromRedo) {
        lastTurn = policy.chooseTurn(viewOf(game, seat));
        queue = turnActions(lastTurn);
      }
      phase = 'moving';
    }
    let action;
    let result;
    if (fromRedo && nextRedoIsMine(game)) {
      const next = game.redoStack[game.redoStack.length - 1];
      action = { type: next.type };
      if (next.type === 'select') action.wheel = next.wheel;
      if (next.type === 'turn') action.direction = next.direction;
      result = game.redo();
    } else {
      action = queue.shift();
      // Cannot happen with a redo stack that ends with a whole turn.
      if (!action) action = { type: 'end' };
      result = game.apply(action);
    }
    if (!result.ok) {
      reset();
      throw new Error('the computer made a move the engine refused: ' + action.type + ' (' + result.reason + ')');
    }
    if (action.type === 'end' || game.isOver) reset();
    else readyAt = now + (fast ? 0 : action.type === 'select' ? timing.selectMs : timing.stepMs);
    return { action, result };
  }

  return {
    seat,
    humanSeat,
    get phase() {
      return phase;
    },
    // The turn the policy chose last (tests).
    get lastTurn() {
      return lastTurn;
    },
    // True while the human has to wait: the computer is to move.
    busy(game) {
      return !game.isOver && game.currentPlayer === seat;
    },
    reset,
    advance,
  };
}

// ---- undo ----

// How many single actions an undo takes back, and whether it may.
//   kind      'move' (the Z key) or 'step' (Shift+Z)
//   history   the engine's history (entries with .action, which names the player)
//   hidden    the hidden view, analysis the full undo option, over the game is over
// Z: inside the running turn of the human it takes back the wheel move so
// far (or just the selections when no step was made yet), as in the other
// modes. At the start of the human's turn it takes back the computer's reply
// and the human's turn before it, so the human is never left in the middle
// of a turn of the computer.
// Shift+Z: one single action, inside the human's running turn only.
// Hidden view: once the game is over both sides were shown, and nothing can
// be taken back unless the analysis option is on (the rule of the hot seat).
// Returns { ok, reason, count, reply }: reason is null, 'nothing_to_undo',
// 'computer_first' (only the computer has moved), 'own_turn_only' or
// 'revealed'. reply is true when a turn of the computer is taken back.
export function undoPlan({ kind, history, humanSeat, hidden = false, analysis = false, over = false }) {
  const no = (reason) => ({ ok: false, reason, count: 0, reply: false });
  const n = history.length;
  if (n === 0) return no('nothing_to_undo');
  if (hidden && over && !analysis) return no('revealed');
  const at = (i) => history[i].action;
  const last = at(n - 1);
  if (kind === 'step') {
    if (last.player !== humanSeat || last.type === 'end') return no('own_turn_only');
    return { ok: true, reason: null, count: 1, reply: false };
  }
  if (last.type === 'select' && last.player === humanSeat) {
    // Only selections so far: they are a unit of their own.
    let i = n;
    while (i > 0 && at(i - 1).type === 'select') i -= 1;
    return { ok: true, reason: null, count: n - i, reply: false };
  }
  // Back to the nearest start of a turn of the human, with at least one
  // action of the human taken back.
  let i = n;
  let human = false;
  let reply = false;
  while (i > 0) {
    i -= 1;
    if (at(i).player === humanSeat) human = true;
    else reply = true;
    const boundary = i === 0 || at(i - 1).type === 'end';
    if (boundary && human && at(i).player === humanSeat) return { ok: true, reason: null, count: n - i, reply };
  }
  return no(human ? 'nothing_to_undo' : 'computer_first');
}

// ---- words ----

// "you" and "the computer" instead of player numbers.
export function versusNames(humanSeat) {
  const human = (player) => player === humanSeat;
  return {
    // Start of a sentence: "You", "The computer".
    subject: (player) => (human(player) ? 'You' : 'The computer'),
    // Inside a sentence: "you", "the computer".
    object: (player) => (human(player) ? 'you' : 'the computer'),
    possessive: (player) => (human(player) ? 'your' : "the computer's"),
    // Title of a board. Short: the strip also holds the colours, the tray
    // count and the badge.
    board: (player) => (human(player) ? 'You' : 'Computer'),
  };
}

// The banner while the game runs.
export function versusBanner({ current, over, humanSeat }) {
  const who = whoMoves({ current, over, humanSeat });
  if (who === 'human') return 'Your move';
  if (who === 'computer') return 'Computer is moving';
  return 'Game over';
}

// The end of the game in words: { winner, title, reason }, for example
// "The computer wins" and "your blue chip 3 reached the tray before blue chip 2".
// detail comes from wrongOrderDetail (duo.js).
export function versusResultText(result, { humanSeat, detail = null, colourName = '', chipCount = 10, ordered = true }) {
  const names = versusNames(humanSeat);
  const title = result.winner === humanSeat ? 'You win' : 'The computer wins';
  if (result.reason === 'wrong_order' && detail) {
    const chip = colourName ? colourName + ' chip ' : 'chip ';
    return { winner: result.winner, title, reason: names.possessive(result.loser) + ' ' + chip + detail.number + ' reached the tray before ' + chip + detail.expected };
  }
  const whose = result.winner === humanSeat ? 'all ' + chipCount + ' of your chips' : 'all ' + chipCount + ' chips of the computer';
  return { winner: result.winner, title, reason: whose + ' are in the tray' + (ordered ? ', in order' : '') };
}

// Classic penalty in words. event is the engine's 'penalty' or 'turn_skipped'.
export function versusPenaltyText(event, humanSeat) {
  const names = versusNames(humanSeat);
  const other = event.player === 1 ? 2 : 1;
  if (event.type === 'penalty') {
    const miss = event.player === humanSeat ? 'you miss your next turn' : 'the computer misses its next turn';
    return names.subject(event.player) + ' turned wheel ' + event.wheel + ', which ' + names.object(other) + ' had just turned. Classic penalty: ' + miss + '.';
  }
  const again = other === humanSeat ? 'You move again.' : 'The computer moves again.';
  return (event.player === humanSeat ? 'You miss this turn' : 'The computer misses this turn') + ' (classic penalty). ' + again;
}
