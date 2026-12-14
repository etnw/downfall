// Game: turn flow, events and history (undo, redo, export, replay).
//
// Turn flow: selectWheel(1 to 5), turn('left' or 'right') as often as wished,
// endTurn(). Every accepted action is written to the history.
// undo and redo step by one action, undoMove and redoMove by one wheel move.
// Players, sides, wheels and colours count from 1 in all values.

import { resolvePreset, validatePreset, slotAngle } from './geometry.js';
import { makeRng } from './rng.js';
import {
  STARTING_ORDERS,
  DEFAULT_STARTING_ORDER,
  VARIANTS,
  SetupError,
  buildLayouts,
  assertLayouts,
} from './setup.js';
import { buildChips, createState, cloneState, locateChip } from './state.js';
import { rotateWheel, settle } from './physics.js';
import { DEFAULT_RULES, otherPlayer, wheelStatus, wheelStatuses, legalWheels, judgeTrayChip } from './rules.js';

export const LOG_FORMAT = 'downfall-log';
export const LOG_VERSION = 1;
export const MODES = ['two_player', 'solo'];

export class ReplayError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ReplayError';
  }
}

function clone(value) {
  return structuredClone(value);
}

function fail(reason) {
  return { ok: false, reason, events: [] };
}

export class Game {
  // options:
  //   geometry        one preset object from config/geometry.json (required)
  //   geometryName    its name, stored in the log
  //   mode            'two_player' (default) or 'solo'
  //   variant         'standard' (default), 'beginner' or 'random'
  //   startingOrder   '1-2-3-4-5' (default), '5-4-3-2-1' or '5-5-3-3-1/4-4-2-2-1'
  //   chuteA          'left' (default) or 'right', for the third starting order
  //   seed            whole number for the random variant
  //   rng             function returning 0 to 1, replaces the seeded generator (tests)
  //   randomPerPlayer random variant: separate draws per player (default false)
  //   firstPlayer     1 (default) or 2
  //   threeInARowLimit, classicPenalty   optional rules, both off by default
  //   initialChutes   explicit chute layouts for both players (used by replay)
  constructor(options = {}) {
    const errors = [];
    const mode = options.mode || DEFAULT_RULES.mode;
    const variant = options.variant || DEFAULT_RULES.variant;
    const startingOrder = options.startingOrder || DEFAULT_STARTING_ORDER;
    const chuteA = options.chuteA || 'left';
    const firstPlayer = mode === 'solo' ? 1 : options.firstPlayer || 1;
    if (!options.geometry) errors.push('a geometry preset is required');
    if (!MODES.includes(mode)) errors.push('unknown mode "' + mode + '"');
    if (!VARIANTS.includes(variant)) errors.push('unknown variant "' + variant + '"');
    if (!STARTING_ORDERS.includes(startingOrder)) errors.push('unknown starting order "' + startingOrder + '"');
    if (chuteA !== 'left' && chuteA !== 'right') errors.push('chuteA must be "left" or "right"');
    if (firstPlayer !== 1 && firstPlayer !== 2) errors.push('firstPlayer must be 1 or 2');
    if (options.seed !== undefined && options.seed !== null && !Number.isInteger(options.seed)) {
      errors.push('seed must be a whole number');
    }
    if (errors.length > 0) throw new SetupError(errors);

    this.geometry = clone(options.geometry);
    this.geometryName = options.geometryName || null;
    this.board = resolvePreset(this.geometry, this.geometryName);
    this.geometryWarnings = validatePreset(this.geometry, this.geometryName).warnings;

    // Random variant: draw from the injected rng, or from a seeded generator.
    let seed = options.seed === undefined ? null : options.seed;
    let rng = options.rng || null;
    if (variant === 'random' && !options.initialChutes && !rng) {
      if (seed === null) seed = Math.floor(Math.random() * 4294967296);
      rng = makeRng(seed);
    }

    this.rules = {
      mode,
      variant,
      threeInARowLimit: Boolean(options.threeInARowLimit),
      classicPenalty: Boolean(options.classicPenalty),
    };
    this.setup = {
      mode,
      variant,
      startingOrder,
      chuteA,
      seed,
      randomPerPlayer: Boolean(options.randomPerPlayer),
      firstPlayer,
      threeInARowLimit: this.rules.threeInARowLimit,
      classicPenalty: this.rules.classicPenalty,
    };

    const layouts = options.initialChutes
      ? clone(options.initialChutes)
      : buildLayouts({ variant, startingOrder, chuteA, rng, randomPerPlayer: this.setup.randomPerPlayer });
    assertLayouts(layouts);
    this.initialChutes = layouts;
    this.chips = buildChips(layouts);

    this.state = createState(this.board, layouts, firstPlayer);
    this.history = []; // entries: { action, before, events }
    this.redoStack = []; // actions that were undone, latest last
    this.listeners = new Set();

    // Chips may already fall at the start position.
    this.initialEvents = [];
    settle(this.board, this.state, this.chips, this.initialEvents, {
      firstSide: firstPlayer,
      onTray: (chip, events) => this._onTray(chip, events),
    });
    this.initialState = cloneState(this.state);
  }

  // ---- reading ----

  get currentPlayer() {
    return this.state.current;
  }

  get result() {
    return this.state.result ? { ...this.state.result } : null;
  }

  get isOver() {
    return this.state.result !== null;
  }

  // A copy of the full state (safe to keep or change).
  getState() {
    return cloneState(this.state);
  }

  // Wheels the current player may turn without penalty.
  legalWheels() {
    if (this.isOver) return [];
    return legalWheels(this.board, this.state, this.rules, this.state.current);
  }

  // [{ wheel, legal, reason, penalty }] for the current player.
  wheelStatuses() {
    return wheelStatuses(this.board, this.state, this.rules, this.state.current);
  }

  // Where a chip is now.
  locate(chipId) {
    return locateChip(this.state, this.chips[chipId]);
  }

  // Angle of a slot as seen by the player on that side (for a later renderer).
  slotAngle(player, wheelId, slot) {
    return slotAngle(this.board, this.state.wheels, player - 1, wheelId - 1, slot);
  }

  // All events so far, in order (start of game included).
  events() {
    const all = this.initialEvents.slice();
    for (const entry of this.history) all.push(...entry.events);
    return all;
  }

  // Listen to events as they happen. Returns a function that stops listening.
  on(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ---- actions ----

  selectWheel(wheel) {
    return this.apply({ type: 'select', wheel });
  }

  // direction: 'left' (counter-clockwise as the player sees it) or 'right'.
  // One call is one key step of the selected wheel.
  turn(direction) {
    return this.apply({ type: 'turn', direction });
  }

  endTurn() {
    return this.apply({ type: 'end' });
  }

  // Apply an action object: { type: 'select', wheel }, { type: 'turn', direction }
  // or { type: 'end' }. Returns { ok, reason, events }.
  apply(action) {
    const result = this._record(action);
    if (result.ok) this.redoStack = [];
    return result;
  }

  canUndo() {
    return this.history.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  // Step back one single action (a selection, one turn step or the end of a
  // turn). Works all the way to the start of the game. The page uses
  // undoMove, which steps back a whole wheel move.
  undo() {
    if (this.history.length === 0) return fail('nothing_to_undo');
    const entry = this.history.pop();
    this.state = entry.before;
    this.redoStack.push(entry.action);
    const event = { type: 'undo', action: { ...entry.action } };
    this._emit([event]);
    return { ok: true, reason: null, events: [event] };
  }

  // Step forward one single action after an undo.
  redo() {
    if (this.redoStack.length === 0) return fail('nothing_to_redo');
    const action = this.redoStack.pop();
    const { player, ...plain } = action;
    return this._record(plain);
  }

  // How many actions at the end of the history form one wheel move: the
  // selection of a wheel, all its turn steps and the end of the turn if it
  // follows. Selections that were dropped for another wheel belong to it.
  // Trailing selections with no turn step after them are a unit of their own.
  undoMoveLength() {
    const history = this.history;
    let i = history.length;
    const type = (k) => (k >= 0 && k < history.length ? history[k].action.type : null);
    if (type(i - 1) === 'select') {
      while (type(i - 1) === 'select') i -= 1;
      return history.length - i;
    }
    // The history ends with a turn step or the end of a turn: the unit is
    // the whole turn, back to the end of the turn before it.
    if (type(i - 1) === 'end') i -= 1;
    while (i > 0 && type(i - 1) !== 'end') i -= 1;
    return history.length - i;
  }

  // The same for redo: how many undone actions form the next wheel move.
  redoMoveLength() {
    // Next action to redo first.
    const next = this.redoStack.map((action) => action.type).reverse();
    if (next.length === 0) return 0;
    if (next[0] === 'end') return 1;
    let n = 0;
    while (next[n] === 'select') n += 1;
    if (next[n] !== 'turn') return n; // selections only
    for (;;) {
      while (next[n] === 'turn') n += 1;
      // The wheel may be selected again in the middle of its move.
      let m = n;
      while (next[m] === 'select') m += 1;
      if (next[m] === 'end') return m + 1;
      if (next[m] !== 'turn') return n;
      n = m;
    }
  }

  // Step back one wheel move (see undoMoveLength). Works all the way to the
  // start of the game. Returns { ok, reason, events, count }: count is the
  // number of single actions that were undone.
  undoMove() {
    const count = this.undoMoveLength();
    if (count === 0) return { ...fail('nothing_to_undo'), count: 0 };
    const events = [];
    for (let k = 0; k < count; k++) events.push(...this.undo().events);
    return { ok: true, reason: null, events, count };
  }

  // Step forward one wheel move after undoMove. Returns { ok, reason, events,
  // count, steps }: steps holds { action, events } per single action, in order.
  redoMove() {
    const count = this.redoMoveLength();
    if (count === 0) return { ...fail('nothing_to_redo'), count: 0, steps: [] };
    const events = [];
    const steps = [];
    for (let k = 0; k < count; k++) {
      const action = this.redoStack[this.redoStack.length - 1];
      const result = this.redo();
      // Cannot happen: the same actions from the same state are accepted again.
      if (!result.ok) return { ok: false, reason: result.reason, events, count: k, steps };
      events.push(...result.events);
      steps.push({ action: { ...action }, events: result.events });
    }
    return { ok: true, reason: null, events, count, steps };
  }

  // ---- history export ----

  // The game as a plain object: setup, full geometry and all actions so far.
  exportLog() {
    return {
      format: LOG_FORMAT,
      version: LOG_VERSION,
      setup: { ...this.setup },
      geometryPreset: this.geometryName,
      geometry: clone(this.geometry),
      initialChutes: clone(this.initialChutes),
      actions: this.history.map((entry) => ({ ...entry.action })),
      result: this.result,
      notes: clone(this.state.notes),
    };
  }

  exportJSON() {
    return JSON.stringify(this.exportLog(), null, 2);
  }

  // ---- internals ----

  _emit(events) {
    for (const listener of this.listeners) {
      for (const event of events) listener(event);
    }
  }

  _record(action) {
    const before = cloneState(this.state);
    const player = this.state.current;
    const result = this._apply(action);
    if (!result.ok) {
      this.state = before;
      return result;
    }
    const stored = { player, type: action.type };
    if (action.type === 'select') stored.wheel = action.wheel;
    if (action.type === 'turn') stored.direction = action.direction;
    this.history.push({ action: stored, before, events: result.events });
    this._emit(result.events);
    return result;
  }

  _apply(action) {
    if (!action || typeof action !== 'object') return fail('bad_action');
    if (this.isOver) return fail('game_over');
    if (action.type === 'select') return this._select(action.wheel);
    if (action.type === 'turn') return this._turn(action.direction);
    if (action.type === 'end') return this._end();
    return fail('bad_action');
  }

  _select(wheel) {
    const state = this.state;
    if (!Number.isInteger(wheel) || wheel < 1 || wheel > this.board.wheels.length) return fail('no_such_wheel');
    // One wheel per turn: once it has been turned, no other wheel may be chosen.
    if (state.steps > 0 && wheel !== state.selected) return fail('wheel_already_turned');
    const status = wheelStatus(this.board, state, this.rules, state.current, wheel);
    if (!status.legal) return fail(status.reason);
    state.selected = wheel;
    state.penaltyPending = status.penalty;
    return {
      ok: true,
      reason: null,
      events: [{ type: 'wheel_selected', player: state.current, wheel, penalty: status.penalty }],
    };
  }

  _turn(direction) {
    const state = this.state;
    if (direction !== 'left' && direction !== 'right') return fail('bad_direction');
    if (state.selected === null) return fail('no_wheel_selected');
    const player = state.current;
    // Right is clockwise as the player sees it. Player 2 looks at the back of
    // the frame, so the same key turns the shared wheel the other way.
    const own = direction === 'right' ? 1 : -1;
    const sign = player === 1 ? own : -own;
    const step = this.board.wheels[state.selected - 1].keyStep;
    state.steps += 1;
    const { events } = rotateWheel(this.board, state, this.chips, state.selected, sign * step, {
      firstSide: player,
      onTray: (chip, list) => this._onTray(chip, list),
    });
    return { ok: true, reason: null, events };
  }

  _end() {
    const state = this.state;
    const player = state.current;
    const turned = state.steps > 0;
    if (!turned) {
      // A turn means turning a wheel. Passing is only accepted when no wheel may be turned at all.
      const anyLegal = wheelStatuses(this.board, state, this.rules, player).some((s) => s.legal);
      if (anyLegal) return fail('must_turn_first');
    }
    const wheel = turned ? state.selected : null;
    const events = [{ type: 'turn_ended', player, wheel, turnNumber: state.turnNumber }];

    if (turned) {
      const streak = state.streak[player - 1];
      if (streak.wheel === wheel) streak.count += 1;
      else state.streak[player - 1] = { wheel, count: 1 };
      if (state.penaltyPending) {
        state.skipNext[player - 1] = true;
        events.push({ type: 'penalty', player, wheel });
      }
    }
    state.lastTurn = { player, wheel };

    let next = this.rules.mode === 'solo' ? 1 : otherPlayer(player);
    if (state.skipNext[next - 1]) {
      // Classic penalty: this player misses the turn.
      state.skipNext[next - 1] = false;
      events.push({ type: 'turn_skipped', player: next });
      next = otherPlayer(next);
    }
    state.current = next;
    state.turnNumber += 1;
    state.selected = null;
    state.steps = 0;
    state.penaltyPending = false;
    events.push({ type: 'turn_started', player: next, turnNumber: state.turnNumber });
    return { ok: true, reason: null, events };
  }

  // Called by the physics for every chip that reaches the tray.
  // Returns true when the game is over, which stops the wheel at once.
  _onTray(chip, events) {
    const state = this.state;
    const verdict = judgeTrayChip(state, this.chips, this.rules, chip);
    events.push({
      type: 'chip_in_tray',
      chip: chip.id,
      owner: chip.owner,
      side: chip.owner,
      colour: chip.colour,
      number: chip.number,
      position: state.sides[chip.owner - 1].tray.length,
      inOrder: verdict.inOrder,
    });
    if (verdict.note) {
      const note = { kind: 'ghost_wrong_order', turnNumber: state.turnNumber, chip: chip.id, colour: chip.colour, number: chip.number };
      state.notes.push(note);
      events.push({ type: 'note', ...note });
    }
    if (!verdict.result) return false;
    state.result = verdict.result;
    const { winner, loser, reason } = verdict.result;
    if (reason === 'wrong_order') {
      events.push({ type: 'loss', player: loser, reason: 'wrong_order', chip: chip.id });
      if (winner !== null) events.push({ type: 'win', player: winner, reason: 'opponent_wrong_order' });
    } else {
      events.push({ type: 'win', player: winner, reason: 'finished' });
      if (loser !== null) events.push({ type: 'loss', player: loser, reason: 'opponent_finished' });
    }
    return true;
  }
}

export function createGame(options) {
  return new Game(options);
}

// Rebuild a game from an exported log (object or JSON text). The result is in
// exactly the state the logged game was in. Throws ReplayError when the log
// does not fit the engine.
export function replay(log) {
  const data = typeof log === 'string' ? JSON.parse(log) : log;
  if (!data || data.format !== LOG_FORMAT) throw new ReplayError('not a downfall log');
  if (data.version !== LOG_VERSION) throw new ReplayError('unsupported log version ' + data.version);
  if (!data.setup || !Array.isArray(data.actions)) throw new ReplayError('log has no setup or no actions');
  const game = new Game({
    ...data.setup,
    geometry: data.geometry,
    geometryName: data.geometryPreset,
    initialChutes: data.initialChutes,
  });
  data.actions.forEach((action, i) => {
    if (action.player !== game.currentPlayer) {
      throw new ReplayError('action ' + i + ': it is player ' + game.currentPlayer + "'s turn, the log says player " + action.player);
    }
    const { player, ...plain } = action;
    const r = game.apply(plain);
    if (!r.ok) throw new ReplayError('action ' + i + ' (' + action.type + ') was refused: ' + r.reason);
  });
  return game;
}
