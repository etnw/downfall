// Game state: plain data that can be cloned and compared.
//
// Numbering: players, sides, wheels and colours count from 1 in every value.
// Lists are indexed from 0, so sides[0] is player 1's side and wheels[0] is wheel 1.
// Colours 1 and 2 belong to player 1, colours 3 and 4 to player 2.

import { COLOURS_PER_PLAYER } from './setup.js';

export function chipId(owner, colour, number) {
  return 'p' + owner + 'c' + colour + 'n' + number;
}

// Fixed table of all chips: id to { id, owner, colour, number }.
export function buildChips(layouts) {
  const chips = {};
  layouts.forEach((layout, i) => {
    const owner = i + 1;
    for (const chute of ['left', 'right']) {
      for (const entry of layout[chute]) {
        const colour = i * COLOURS_PER_PLAYER + entry.colour;
        const id = chipId(owner, colour, entry.number);
        chips[id] = { id, owner, colour, number: entry.number };
      }
    }
  });
  return chips;
}

export function createState(board, layouts, firstPlayer = 1) {
  const sides = layouts.map((layout, i) => ({
    chutes: {
      left: layout.left.map((e) => chipId(i + 1, i * COLOURS_PER_PLAYER + e.colour, e.number)),
      right: layout.right.map((e) => chipId(i + 1, i * COLOURS_PER_PLAYER + e.colour, e.number)),
    },
    // slots[wheel index][slot index] is a chip id or null.
    slots: board.wheels.map((w) => new Array(w.slotCount).fill(null)),
    // Chip ids in the order they fell into the tray.
    tray: [],
  }));
  return {
    // One rotation angle per wheel, shared by both sides, in player 1's view
    // (clockwise positive), kept in the range 0 to 360.
    wheels: board.wheels.map(() => 0),
    sides,
    current: firstPlayer,
    turnNumber: 1,
    // Wheel chosen in the running turn, and key steps made with it so far.
    selected: null,
    steps: 0,
    penaltyPending: false,
    // Who turned which wheel in the previous turn.
    lastTurn: null,
    // Per player: the wheel of their latest turns and how many turns in a row.
    streak: [{ wheel: null, count: 0 }, { wheel: null, count: 0 }],
    skipNext: [false, false],
    // null while the game runs, then { winner, loser, reason }.
    result: null,
    // Solo mode: remarks about ghost chips.
    notes: [],
  };
}

export function cloneState(state) {
  return structuredClone(state);
}

// Where a chip is: { type: 'chute', chute, index }, { type: 'wheel', wheel, slot }
// or { type: 'tray', index }.
export function locateChip(state, chip) {
  const side = state.sides[chip.owner - 1];
  for (const chute of ['left', 'right']) {
    const index = side.chutes[chute].indexOf(chip.id);
    if (index >= 0) return { type: 'chute', chute, index };
  }
  for (let w = 0; w < side.slots.length; w++) {
    const slot = side.slots[w].indexOf(chip.id);
    if (slot >= 0) return { type: 'wheel', wheel: w + 1, slot };
  }
  const index = side.tray.indexOf(chip.id);
  if (index >= 0) return { type: 'tray', index };
  return null;
}
