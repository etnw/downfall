// Two players, one hidden (hot seat): what a player may be told, when the
// cover is up, and how far undo may go. Pure, no DOM access.
//
// The rule of this mode: everything shown to a player must follow from what
// that player could see or hear at the real game. A player sees the own side
// and the wheels, and hears that a chip changed place on the far side.

import { CHIPS_PER_PLAYER } from '../engine/setup.js';
import { CHIP_STYLES } from './render.js';
import { BOARD_HEADER, BOARD_PAD, penaltyText } from './duo.js';

// The only words ever used for a chip event on the other side.
export const FAR_CHIP_TEXT = 'a chip on the far side changed wheels';
// The key that takes the cover away, and how long the cover ignores it.
export const COVER_KEY = ' ';
export const COVER_KEY_NAME = 'Space';
export const COVER_DELAY_MS = 400;

function place(loc) {
  if (loc.type === 'chute') return 'the ' + loc.chute + ' chute';
  if (loc.type === 'tray') return 'the tray';
  return 'wheel ' + loc.wheel;
}

// What the viewer can perceive of one engine event. This is the only place
// that reads a raw event in this mode: everything said to a player is made
// from the result. A chip event of the other side becomes { type: 'far_chip' }
// and carries nothing else: no chip, colour, number, wheel, slot or tray.
// Returns null when the viewer perceives nothing.
export function redactEvent(event, viewer) {
  switch (event.type) {
    case 'chip_moved':
      // One sound per chip, wherever it went.
      if (event.side !== viewer) return { type: 'far_chip' };
      return { type: 'own_chip', chip: event.chip, from: { ...event.from }, to: { ...event.to } };
    case 'chip_in_tray':
      // The far tray is not heard apart: the move into it already was.
      if (event.side !== viewer) return null;
      return { type: 'own_tray', chip: event.chip, position: event.position };
    case 'wheel_rotated':
      // A wheel turns on both sides. delta is in player 1's view.
      return { type: 'wheel_rotated', wheel: event.wheel, delta: viewer === 1 ? event.delta : -event.delta };
    case 'turn_ended':
      return { type: 'turn_ended', player: event.player, wheel: event.wheel };
    case 'turn_started':
      return { type: 'turn_started', player: event.player, turnNumber: event.turnNumber };
    case 'penalty':
      return { type: 'penalty', player: event.player, wheel: event.wheel };
    case 'turn_skipped':
      return { type: 'turn_skipped', player: event.player };
    default:
      // A selection without a turn step is not seen across the frame. The
      // end of the game is not told here: then both sides are shown.
      return null;
  }
}

// How far a wheel was turned in one turn, in words. net and total in degrees,
// net clockwise positive as the viewer sees the wheel.
export function rotationText(net, total) {
  const way = net > 0 ? 'clockwise' : 'counter-clockwise';
  if (total === 0) return 'by 0 degrees';
  if (Math.abs(net) === total) return 'by ' + total + ' degrees ' + way;
  if (net === 0) return 'back and forth by ' + total + ' degrees in all, back to where it was';
  return 'back and forth by ' + total + ' degrees in all, ending ' + Math.abs(net) + ' degrees ' + way;
}

// Tells one player what happens, event by event. chips is the engine's chip
// table: only chips of the viewer are ever looked up.
// options (against the computer): otherName is what the other player is
// called in a line ("the computer") and penaltyLine(event) the words for the
// classic penalty. Without them the lines say "player N".
// describe(event) returns null or { log, message, far }:
//   log      a line for the log of this player
//   message  true when the line is also worth the message line
//   far      true for a chip event of the other side (the tick is its sound)
export function createNarrator(viewer, chips, { otherName = null, penaltyLine = null } = {}) {
  let net = 0;
  let total = 0;
  const name = (id) => {
    const chip = chips[id];
    // Cannot happen after redactEvent. Kept so that no path can name a far chip.
    if (!chip || chip.owner !== viewer) return 'chip';
    return CHIP_STYLES[chip.colour].name + ' ' + chip.number;
  };
  const who = (player) => (player === viewer ? 'you' : otherName || 'player ' + player);

  function describe(event) {
    const seen = redactEvent(event, viewer);
    if (seen === null) return null;
    switch (seen.type) {
      case 'far_chip':
        return { log: FAR_CHIP_TEXT, message: false, far: true };
      case 'own_chip':
        if (seen.to.type === 'tray') return null; // said by own_tray
        if (seen.from.type === 'chute') return { log: 'your ' + name(seen.chip) + ' left ' + place(seen.from) + ' for ' + place(seen.to), message: false, far: false };
        return { log: 'your ' + name(seen.chip) + ' fell from ' + place(seen.from) + ' to ' + place(seen.to), message: false, far: false };
      case 'own_tray':
        return { log: 'your ' + name(seen.chip) + ' is in the tray (' + seen.position + ' of ' + CHIPS_PER_PLAYER + ')', message: true, far: false };
      case 'wheel_rotated':
        net += seen.delta;
        total += Math.abs(seen.delta);
        return null;
      case 'turn_ended': {
        let text;
        if (seen.wheel === null) text = who(seen.player) + ' ended the turn without a move';
        else text = who(seen.player) + ' turned wheel ' + seen.wheel + ' ' + rotationText(net, total) + (seen.player === viewer ? '' : ' (as you see it)');
        net = 0;
        total = 0;
        // What the other player did is worth the message line.
        return { log: text, message: seen.player !== viewer, far: false };
      }
      case 'turn_started':
        net = 0;
        total = 0;
        return null;
      case 'penalty':
        return { log: penaltyLine ? penaltyLine(seen) : penaltyText(seen), message: true, far: false };
      case 'turn_skipped':
        return { log: penaltyLine ? penaltyLine(seen) : penaltyText(seen, seen.player === 1 ? 2 : 1), message: true, far: false };
      default:
        return null;
    }
  }

  return { viewer, describe };
}

// All lines for one player from a list of engine events, in order.
export function describeEvents(events, viewer, chips, options) {
  const narrator = createNarrator(viewer, chips, options);
  const lines = [];
  for (const event of events) {
    const line = narrator.describe(event);
    if (line) lines.push(line);
  }
  return lines;
}

// The status bar of the player who is looking. Reads the viewer's own side
// only: nothing here depends on the chips or the tray of the other side.
// view is the picture on screen (see animation.js), state the engine state.
export function hotStatus({ state, view, viewer, board, locked }) {
  let wheel = 'none';
  if (state.selected !== null) {
    wheel = state.selected + ' (step ' + board.wheels[state.selected - 1].keyStep + ' degrees, ' + state.steps + (state.steps === 1 ? ' step)' : ' steps)');
  }
  return {
    player: 'Player ' + viewer + ' to move',
    turn: String(state.turnNumber),
    tray: view.sides[viewer - 1].tray.length + ' of ' + CHIPS_PER_PLAYER,
    wheel,
    locked: locked.length > 0 ? locked.join(', ') : 'none',
  };
}

// ---- the cover ----
//
// What is on screen: { phase, viewer, since }.
//   'cover'   nothing of the game, only "Player N, it is your turn"
//   'board'   the side of player viewer
//   'reveal'  the game is over, both sides
// since is the time the cover went up (cover only), viewer is null for reveal.

function cover(player, now) {
  return { phase: 'cover', viewer: player, since: now };
}

// A new game or a restart: always the cover for the player who starts,
// whoever was looking before.
export function screenAtStart(current, now = 0) {
  return cover(current, now);
}

// After the end of a turn. The cover goes up when another player is to move.
// A player who moves again (classic penalty: the other one misses the turn)
// keeps the board.
export function screenAfterTurn(screen, { current, over = false, now = 0 }) {
  if (over) return { phase: 'reveal', viewer: null, since: null };
  if (screen.phase === 'board' && screen.viewer === current) return screen;
  return cover(current, now);
}

// After undo or redo. Inside the own turn the board stays. When the step
// crossed the end of a turn (analysis mode), or left the end of the game,
// the cover goes up for the player who is then to move.
export function screenAfterHistory(screen, { current, over = false, crossed = false, now = 0 }) {
  if (over) return { phase: 'reveal', viewer: null, since: null };
  if (screen.phase === 'board' && screen.viewer === current && !crossed) return screen;
  return cover(current, now);
}

// The game ended: both sides are shown.
export function screenAtGameOver() {
  return { phase: 'reveal', viewer: null, since: null };
}

// Leaving for the start screen: a board is never left behind it.
export function screenForMenu(screen, { current, now = 0 }) {
  if (screen.phase === 'reveal') return screen;
  return cover(current, now);
}

// True when this key press takes the cover away: the cover key, pressed
// afresh (not the repeat of a held key), not at once after the cover went up.
export function coverKeyAccepted(screen, { key, repeat = false, now, ctrlKey = false, metaKey = false, altKey = false }) {
  if (screen.phase !== 'cover') return false;
  if (key !== COVER_KEY || repeat || ctrlKey || metaKey || altKey) return false;
  return now - screen.since >= COVER_DELAY_MS;
}

// The cover taken away: the board of the player it was up for.
export function screenUncovered(screen) {
  if (screen.phase !== 'cover') return screen;
  return { phase: 'board', viewer: screen.viewer, since: null };
}

// The words on the cover. Nothing about the board or the last move.
export function coverText(player) {
  return {
    title: 'Player ' + player + ', it is your turn.',
    hint: 'Press ' + COVER_KEY_NAME + ' when only you are looking.',
  };
}

// ---- undo ----

// May undo go ahead? history is the engine's history (entries with .action).
// Without analysis mode undo stays inside the running turn: it never takes
// back the end of a turn, because the turn before it belongs to the other
// player, and it is off once the game is over and both sides were shown.
// With analysis mode the whole history is open.
// Returns { ok, reason }: reason is null, 'nothing_to_undo', 'turn_boundary'
// or 'revealed'.
export function undoRule({ analysis, history, over }) {
  if (history.length === 0) return { ok: false, reason: 'nothing_to_undo' };
  if (analysis) return { ok: true, reason: null };
  if (over) return { ok: false, reason: 'revealed' };
  if (history[history.length - 1].action.type === 'end') return { ok: false, reason: 'turn_boundary' };
  return { ok: true, reason: null };
}

// True when a list of undone or redone actions holds the end of a turn.
export function crossesTurn(actions) {
  return actions.some((action) => action.type === 'end');
}

// ---- layout ----

// One board in a stage of width x height pixels, as large as it fits.
// aspect is the width of the board picture divided by its height.
// Returns { x, y, width, height } of the board with its title strip.
export function layoutSingle({ width, height, aspect, header = BOARD_HEADER, pad = BOARD_PAD }) {
  const roomX = Math.max(0, width - 2 * pad);
  const roomY = Math.max(0, height - header - 2 * pad);
  const pictureWidth = Math.floor(Math.min(roomX, roomY * aspect));
  const pictureHeight = Math.floor(pictureWidth / aspect);
  const boxWidth = pictureWidth + 2 * pad;
  const boxHeight = pictureHeight + header + 2 * pad;
  return { x: Math.round((width - boxWidth) / 2), y: Math.round((height - boxHeight) / 2), width: boxWidth, height: boxHeight };
}
