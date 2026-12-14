// What a computer level is allowed to know. Pure, no DOM access.
//
// A policy never gets the game object. It gets a view, built here. There are
// two kinds:
//
//   ownSideView   the own side and everything that is public: the board, the
//                 rules, the wheel angles, who turned which wheel last. The
//                 chips of the other side are not in it. Easy and Medium get
//                 this view.
//   fullView      the same plus the other side. Hard gets this view.
//
// Why the own side is enough to simulate exactly: chips never interact across
// sides. The two sides share the wheel angles and nothing else, so the own
// chips move the same way whatever sits on the far side (see sim.js).
//
// Why Hard may get the other side: that side is a deterministic function of
// what both players can see. The starting position is known and every turn of
// a wheel is visible, so a player with a perfect memory could work it out.
// That is the intended information model of the hard level, and the only
// level that uses it.

const clone = (value) => structuredClone(value);

function publicPart(game, player) {
  const state = game.state;
  return {
    player,
    // The resolved geometry (public, shared, read only: it is not copied).
    board: game.board,
    rules: { ...game.rules },
    turnNumber: state.turnNumber,
    // One angle per wheel in player 1's view, as in the engine state.
    wheels: state.wheels.slice(),
    lastTurn: state.lastTurn ? { ...state.lastTurn } : null,
    streak: clone(state.streak),
    skipNext: state.skipNext.slice(),
  };
}

function chipsOf(game, owners) {
  const chips = {};
  for (const chip of Object.values(game.chips)) {
    if (owners.includes(chip.owner)) chips[chip.id] = { ...chip };
  }
  return chips;
}

// The view of a player who knows the own side only.
export function ownSideView(game, player) {
  return {
    ...publicPart(game, player),
    own: clone(game.state.sides[player - 1]),
    opponent: null,
    chips: chipsOf(game, [player]),
  };
}

// The view of a player who also tracks the other side (hard level only).
export function fullView(game, player) {
  const other = player === 1 ? 2 : 1;
  return {
    ...publicPart(game, player),
    own: clone(game.state.sides[player - 1]),
    opponent: clone(game.state.sides[other - 1]),
    chips: chipsOf(game, [1, 2]),
  };
}
