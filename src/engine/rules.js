// Rules: which wheel may be turned, tray order, win and loss.
// Pure functions over the state. Players, wheels and colours count from 1.

import { CHIPS_PER_PLAYER } from './setup.js';

export const DEFAULT_RULES = {
  mode: 'two_player', // or 'solo'
  variant: 'standard', // or 'beginner', 'random'
  threeInARowLimit: false, // optional rule from English Wikipedia, off by default
  classicPenalty: false, // rule sheet penalty: mistaken turn allowed, next turn missed
};

export const THREE_IN_A_ROW = 3;

export function otherPlayer(player) {
  return player === 1 ? 2 : 1;
}

// True when all but one of the player's chips are in the tray and the last
// one sits in the bottom wheel (the wheel that feeds the tray).
export function lastChipOnTrayWheel(board, state, player) {
  const side = state.sides[player - 1];
  if (side.tray.length !== CHIPS_PER_PLAYER - 1) return false;
  return side.slots[board.trayWheel].some((id) => id !== null);
}

// May the player turn this wheel now?
// Returns { legal, reason, penalty }.
//  legal: the move is accepted.
//  reason: null, 'opponent_just_turned' or 'three_in_a_row'.
//  penalty: true when the move is only accepted under the classic penalty
//           (the player then misses their next turn).
export function wheelStatus(board, state, rules, player, wheelId) {
  if (rules.threeInARowLimit) {
    const streak = state.streak[player - 1];
    if (streak.wheel === wheelId && streak.count >= THREE_IN_A_ROW) {
      return { legal: false, reason: 'three_in_a_row', penalty: false };
    }
  }
  const last = state.lastTurn;
  const opponentJustTurned = rules.mode !== 'solo' && last !== null && last.player !== player && last.wheel === wheelId;
  if (opponentJustTurned) {
    // Exception of the rule sheet: your very last chip is in the bottom wheel.
    if (wheelId === board.trayWheel + 1 && lastChipOnTrayWheel(board, state, player)) {
      return { legal: true, reason: null, penalty: false };
    }
    if (rules.classicPenalty) return { legal: true, reason: 'opponent_just_turned', penalty: true };
    return { legal: false, reason: 'opponent_just_turned', penalty: false };
  }
  return { legal: true, reason: null, penalty: false };
}

// Status of every wheel for the player: [{ wheel, legal, reason, penalty }].
export function wheelStatuses(board, state, rules, player) {
  return board.wheels.map((w) => ({ wheel: w.id, ...wheelStatus(board, state, rules, player, w.id) }));
}

// Ids of the wheels the player may turn without a penalty.
export function legalWheels(board, state, rules, player) {
  return wheelStatuses(board, state, rules, player)
    .filter((s) => s.legal && !s.penalty)
    .map((s) => s.wheel);
}

// Is the chip that just entered the tray in the right order for its colour?
// Call after the chip was added to the tray. Each colour must come out 1, 2, 3, 4, 5.
export function chipInOrder(state, chips, chip) {
  const tray = state.sides[chip.owner - 1].tray;
  const sameColour = tray.filter((id) => chips[id].colour === chip.colour).length;
  return chip.number === sameColour;
}

// Judge a chip that just fell into the tray.
// Returns { inOrder, note, result } where result is null or the end of the game.
export function judgeTrayChip(state, chips, rules, chip) {
  const inOrder = chipInOrder(state, chips, chip);
  const solo = rules.mode === 'solo';
  const ghost = solo && chip.owner === 2;
  const orderMatters = rules.variant !== 'beginner';

  if (ghost) {
    // Ghost chips never decide the game. A wrong order is only written down.
    return { inOrder, note: orderMatters && !inOrder, result: null };
  }
  if (orderMatters && !inOrder) {
    return {
      inOrder,
      note: false,
      result: { winner: solo ? null : otherPlayer(chip.owner), loser: chip.owner, reason: 'wrong_order' },
    };
  }
  if (state.sides[chip.owner - 1].tray.length === CHIPS_PER_PLAYER) {
    return {
      inOrder,
      note: false,
      result: { winner: chip.owner, loser: solo ? null : otherPlayer(chip.owner), reason: 'finished' },
    };
  }
  return { inOrder, note: false, result: null };
}
