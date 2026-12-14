// Chip starting orders (plan section 4.3) and the checks done at game start.
//
// A chute layout for one player is { left: [...], right: [...] }. Each entry is
// { colour, number } with colour 1 or 2 (the player's first and second colour)
// and number 1 to 5. The first entry is at the exit of the chute: it enters
// wheel 1 first.

import { shuffled } from './rng.js';

export const CHIPS_PER_COLOUR = 5;
export const COLOURS_PER_PLAYER = 2;
export const CHIPS_PER_PLAYER = CHIPS_PER_COLOUR * COLOURS_PER_PLAYER;

export const STARTING_ORDERS = ['1-2-3-4-5', '5-4-3-2-1', '5-5-3-3-1/4-4-2-2-1'];
export const DEFAULT_STARTING_ORDER = '1-2-3-4-5';
export const VARIANTS = ['standard', 'beginner', 'random'];

export class SetupError extends Error {
  constructor(errors) {
    super('Invalid game setup: ' + errors.join('; '));
    this.name = 'SetupError';
    this.errors = errors;
  }
}

function oneColour(colour, numbers) {
  return numbers.map((number) => ({ colour, number }));
}

// Layout of one player for a named starting order.
// chuteA says which chute is "A" in the 5-5-3-3-1 / 4-4-2-2-1 order.
export function layoutForOrder(startingOrder, chuteA = 'left') {
  if (startingOrder === '1-2-3-4-5') {
    return { left: oneColour(1, [1, 2, 3, 4, 5]), right: oneColour(2, [1, 2, 3, 4, 5]) };
  }
  if (startingOrder === '5-4-3-2-1') {
    return { left: oneColour(1, [5, 4, 3, 2, 1]), right: oneColour(2, [5, 4, 3, 2, 1]) };
  }
  if (startingOrder === '5-5-3-3-1/4-4-2-2-1') {
    if (chuteA !== 'left' && chuteA !== 'right') throw new SetupError(['chuteA must be "left" or "right"']);
    // Colours alternate inside each chute. Chute A starts with colour 1 and
    // chute B with colour 2, so that each colour ends up with 1 to 5 once.
    const a = [5, 5, 3, 3, 1].map((number, i) => ({ colour: i % 2 === 0 ? 1 : 2, number }));
    const b = [4, 4, 2, 2, 1].map((number, i) => ({ colour: i % 2 === 0 ? 2 : 1, number }));
    return chuteA === 'left' ? { left: a, right: b } : { left: b, right: a };
  }
  throw new SetupError(['unknown starting order "' + startingOrder + '"']);
}

// Random order variant: each chute holds one colour, shuffled.
export function randomLayout(rng) {
  return {
    left: oneColour(1, shuffled([1, 2, 3, 4, 5], rng)),
    right: oneColour(2, shuffled([1, 2, 3, 4, 5], rng)),
  };
}

// Check one player's layout. Returns a list of error texts (empty when fine).
export function validateLayout(layout) {
  const errors = [];
  if (!layout || !Array.isArray(layout.left) || !Array.isArray(layout.right)) {
    return ['a layout needs a left and a right chute'];
  }
  const seen = new Map();
  for (const chute of ['left', 'right']) {
    if (layout[chute].length !== CHIPS_PER_COLOUR) {
      errors.push('the ' + chute + ' chute must hold ' + CHIPS_PER_COLOUR + ' chips, found ' + layout[chute].length);
    }
    for (const chip of layout[chute]) {
      const okColour = chip && Number.isInteger(chip.colour) && chip.colour >= 1 && chip.colour <= COLOURS_PER_PLAYER;
      const okNumber = chip && Number.isInteger(chip.number) && chip.number >= 1 && chip.number <= CHIPS_PER_COLOUR;
      if (!okColour || !okNumber) {
        errors.push('bad chip ' + JSON.stringify(chip) + ' in the ' + chute + ' chute');
        continue;
      }
      const key = chip.colour + ':' + chip.number;
      seen.set(key, (seen.get(key) || 0) + 1);
    }
  }
  for (let colour = 1; colour <= COLOURS_PER_PLAYER; colour++) {
    for (let number = 1; number <= CHIPS_PER_COLOUR; number++) {
      const count = seen.get(colour + ':' + number) || 0;
      if (count === 0) errors.push('colour ' + colour + ' is missing number ' + number);
      if (count > 1) errors.push('colour ' + colour + ' has number ' + number + ' ' + count + ' times');
    }
  }
  return errors;
}

// Layouts for both players: [player 1 layout, player 2 layout].
// Both players get the same order, except in the random variant when
// randomPerPlayer is set (then each player gets separate draws).
export function buildLayouts({ variant, startingOrder, chuteA, rng, randomPerPlayer }) {
  if (variant === 'random') {
    const first = randomLayout(rng);
    const second = randomPerPlayer ? randomLayout(rng) : structuredClone(first);
    return [first, second];
  }
  const layout = layoutForOrder(startingOrder, chuteA);
  return [layout, structuredClone(layout)];
}

// Throw SetupError unless both layouts are complete.
export function assertLayouts(layouts) {
  const errors = [];
  if (!Array.isArray(layouts) || layouts.length !== 2) throw new SetupError(['layouts for two sides are needed']);
  layouts.forEach((layout, i) => {
    for (const e of validateLayout(layout)) errors.push('player ' + (i + 1) + ': ' + e);
  });
  if (errors.length > 0) throw new SetupError(errors);
}
