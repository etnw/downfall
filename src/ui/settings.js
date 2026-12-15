// Game settings for the start screen and the query string, and small texts
// for the panel. Pure, no DOM access.

import { STARTING_ORDERS, DEFAULT_STARTING_ORDER, VARIANTS } from '../engine/setup.js';
import { makeRng } from '../engine/rng.js';
import { LEVELS, isBuilt } from '../ai/index.js';
import { COMPUTER_VIEWS } from './versus.js';

// The modes of the plan, in the order of the start screen. Only the built
// ones can be chosen.
export const MODE_LIST = [
  { id: 'solo', label: 'Solo practice', built: true },
  { id: 'side_by_side', label: 'Two players, side by side (both sides visible)', built: true },
  { id: 'hot_seat', label: 'Two players, one hidden (hot seat: only the side of the player to move is shown)', built: true },
  { id: 'vs_computer', label: 'One player against the computer (hidden or both sides visible)', built: true },
];

// Who starts a two-player game.
export const FIRST_PLAYERS = [1, 2, 'random'];
export const FIRST_PLAYER_LABELS = { 1: 'Player 1', 2: 'Player 2', random: 'Random' };

export const ORDER_LABELS = {
  '1-2-3-4-5': '1-2-3-4-5 in each chute',
  '5-4-3-2-1': '5-4-3-2-1 in each chute (reverse order)',
  '5-5-3-3-1/4-4-2-2-1': '5-5-3-3-1 and 4-4-2-2-1, colours alternating',
};

export const VARIANT_LABELS = {
  standard: 'Standard: each colour must reach the tray in the order 1 to 5',
  beginner: 'Beginner: chips may reach the tray in any order',
  random: 'Random order: chutes loaded at random (the starting order above is ignored)',
};

// Short forms accepted in the query string.
const ORDER_ALIASES = {
  1: '1-2-3-4-5',
  12345: '1-2-3-4-5',
  2: '5-4-3-2-1',
  54321: '5-4-3-2-1',
  3: '5-5-3-3-1/4-4-2-2-1',
  mixed: '5-5-3-3-1/4-4-2-2-1',
};

export function defaultSettings() {
  return {
    // 'solo', 'side_by_side', 'hot_seat' or 'vs_computer' (see MODE_LIST).
    mode: 'solo',
    // Hot seat, and the hidden view against the computer: undo through the
    // whole game, which shows hidden information.
    analysis: false,
    // Against the computer: the seat of the human (1 or 2), the level (see
    // ai/index.js) and the view ('hidden' or 'both').
    seat: 1,
    level: 'easy',
    computerView: 'hidden',
    // Two players only: who starts (1, 2 or 'random') and the optional rules.
    firstPlayer: 1,
    threeInARowLimit: false,
    classicPenalty: false,
    startingOrder: DEFAULT_STARTING_ORDER,
    variant: 'standard',
    chuteA: 'left',
    seed: null,
    // Name of a geometry preset. null: the default of the build.
    geometry: null,
    // Not game rules: how the page starts.
    autoStart: false,
    fast: false,
    debug: false,
    // Sound is off unless the player switches it on.
    sound: false,
    // Animation speed factor: 1 is normal, 0.1 is slow motion.
    speed: 1,
  };
}

function flag(value) {
  return value === '1' || value === 'true' || value === '';
}

// Read settings from a query string such as "?order=54321&start=1".
// Unknown keys and bad values are ignored. Keys:
//   order    1, 2, 3, 12345, 54321, mixed or a full starting order name
//   variant  standard, beginner or random
//   chuteA   left or right (third starting order only)
//   seed     whole number (random variant, random starting player)
//   mode     solo, side_by_side, hot_seat or vs_computer (modes that are not built are ignored)
//   seat     against the computer: 1 or 2, the player the human plays
//   level    against the computer: easy, medium or hard (levels that are not built are ignored)
//   view     against the computer: hidden (own side only) or both (side by side)
//   analysis hot seat and hidden view, 1: full undo (analysis, reveals hidden information)
//   first    two players: 1, 2 or random (who starts)
//   three    two players, 1: three-in-a-row limit on
//   penalty  two players, 1: classic penalty on
//   geometry name of an embedded geometry preset, for example diagram_3 or best_estimate
//   start    1: skip the start screen
//   fast, debug   1: switch on
//   sound    on: start with sound (off is the default; 1 and true also mean on)
//   speed    animation speed factor from 0.01 to 10 (1 is normal), for looking at the animation
//   dev      two_player: the old name of mode=side_by_side, kept as an alias
export function parseQuery(search) {
  const settings = defaultSettings();
  const params = new URLSearchParams(search || '');
  if (params.has('order')) {
    const raw = params.get('order');
    const order = ORDER_ALIASES[raw] || raw;
    if (STARTING_ORDERS.includes(order)) settings.startingOrder = order;
  }
  if (params.has('variant') && VARIANTS.includes(params.get('variant'))) settings.variant = params.get('variant');
  if (params.get('chuteA') === 'right') settings.chuteA = 'right';
  if (params.has('seed') && /^\d+$/.test(params.get('seed'))) settings.seed = Number(params.get('seed'));
  if (params.has('geometry') && /^[\w-]+$/.test(params.get('geometry'))) settings.geometry = params.get('geometry');
  if (params.get('dev') === 'two_player') settings.mode = 'side_by_side';
  if (params.has('mode') && MODE_LIST.some((m) => m.built && m.id === params.get('mode'))) settings.mode = params.get('mode');
  if (params.get('seat') === '1' || params.get('seat') === '2') settings.seat = Number(params.get('seat'));
  if (params.has('level') && isBuilt(params.get('level'))) settings.level = params.get('level');
  if (params.has('view') && COMPUTER_VIEWS.includes(params.get('view'))) settings.computerView = params.get('view');
  if (params.get('first') === '1' || params.get('first') === '2') settings.firstPlayer = Number(params.get('first'));
  if (params.get('first') === 'random') settings.firstPlayer = 'random';
  if (params.has('three')) settings.threeInARowLimit = flag(params.get('three'));
  if (params.has('penalty')) settings.classicPenalty = flag(params.get('penalty'));
  if (params.has('analysis')) settings.analysis = flag(params.get('analysis'));
  if (params.has('start')) settings.autoStart = flag(params.get('start'));
  if (params.has('fast')) settings.fast = flag(params.get('fast'));
  if (params.has('debug')) settings.debug = flag(params.get('debug'));
  if (params.has('sound')) settings.sound = params.get('sound') === 'on' || params.get('sound') === '1' || params.get('sound') === 'true';
  if (params.has('speed')) {
    const speed = Number(params.get('speed'));
    if (Number.isFinite(speed) && speed >= 0.01 && speed <= 10) settings.speed = speed;
  }
  return settings;
}

// The preset to play: the one named in the settings when it is embedded,
// else the default. geometries is { default, presets: { name: preset } }.
// Returns { name, preset }.
export function pickGeometry(geometries, wanted) {
  const name = wanted && Object.prototype.hasOwnProperty.call(geometries.presets, wanted) ? wanted : geometries.default;
  return { name, preset: geometries.presets[name] };
}

// What the page says about a preset: a label for the start screen, a short
// note for the panel and a longer one for the start screen.
export function geometryNote(name, preset) {
  if (preset.status === 'measured_from_diagram') {
    const short = 'Geometry: measured from Diagram 3 of the rule sheet (preset "' + name + '").';
    // Presets whose side offsets come from the balance search of the lab.
    if (preset.sideOffsetSource === 'balance_search') {
      return {
        label: 'Diagram 3, side offsets from the balance search (' + name + ')',
        short: short + ' Side offset: chosen by balance search, not measured.',
        long: short + ' Wheel sizes, positions, slots and start angles were measured on the drawing, not on a real copy of the game. The offset between the two sides was chosen by a balance search between computer policies; it is not measured from the real game. The chute and tray angles are estimates.',
      };
    }
    return {
      label: 'Measured from Diagram 3 of the rule sheet (' + name + ')',
      short: short + ' Side offset: unknown placeholder.',
      long: short + ' Wheel sizes, positions, slots and start angles were measured on the drawing, not on a real copy of the game. The offset between the two sides is an unknown placeholder, and the chute and tray angles are estimates.',
    };
  }
  const short = 'Geometry: placeholder estimate (preset "' + name + '").';
  return {
    label: 'Placeholder estimate, wheels touching (' + name + ')',
    short: short + ' Not measured on a real copy of the game.',
    long: short + ' Wheel sizes, positions, slot angles and the offset between the two sides are not measured on a real copy of the game.',
  };
}

// True when starting a game with these settings draws something at random
// that is not the loading order: the page then picks a seed when none is set.
export function needsStartSeed(settings) {
  return settings.mode !== 'solo' && settings.firstPlayer === 'random';
}

// The player who starts: 1, 2, or drawn from the seed for 'random'. The same
// seed always gives the same player. The engine gets the drawn number, so the
// exported log holds who really started.
export function resolveFirstPlayer(firstPlayer, seed) {
  if (firstPlayer === 2) return 2;
  if (firstPlayer !== 'random') return 1;
  return makeRng(seed === null || seed === undefined ? 0 : seed)() < 0.5 ? 1 : 2;
}

// Options for the engine's createGame. The engine knows two modes: 'solo',
// and 'two_player' for every mode with two players.
export function gameOptions(settings, geometry) {
  const two = settings.mode !== 'solo';
  const options = {
    geometry: geometry.preset,
    geometryName: geometry.name,
    mode: two ? 'two_player' : 'solo',
    variant: settings.variant,
    startingOrder: settings.startingOrder,
    chuteA: settings.chuteA,
  };
  if (settings.seed !== null) options.seed = settings.seed;
  if (two) {
    options.firstPlayer = resolveFirstPlayer(settings.firstPlayer, settings.seed);
    options.threeInARowLimit = Boolean(settings.threeInARowLimit);
    options.classicPenalty = Boolean(settings.classicPenalty);
  }
  return options;
}

// The settings of a game in one line, for the page.
export function setupText(settings, firstPlayer) {
  const order = settings.variant === 'random' ? 'random' : settings.startingOrder;
  if (settings.mode === 'solo') return 'Solo practice, ' + settings.variant + ' rules, order ' + order;
  const start = 'player ' + firstPlayer + ' starts' + (settings.firstPlayer === 'random' ? ' (drawn at random, seed ' + settings.seed + ')' : '');
  const hot = settings.mode === 'hot_seat';
  const computer = settings.mode === 'vs_computer';
  const hidden = hot || (computer && settings.computerView === 'hidden');
  let mode = hot ? 'Two players, one hidden, ' : 'Two players side by side, ';
  if (computer) {
    const level = LEVELS.find((l) => l.id === settings.level);
    mode = 'Against the computer (level ' + (level ? level.id : settings.level) + '), you are player ' + settings.seat + ', '
      + (hidden ? 'hidden view' : 'both sides visible') + ', ';
  }
  return mode + settings.variant + ' rules, order ' + order + ', ' + start
    + ', three-in-a-row limit ' + (settings.threeInARowLimit ? 'on' : 'off') + ', classic penalty ' + (settings.classicPenalty ? 'on' : 'off')
    + (hidden ? ', full undo (analysis) ' + (settings.analysis ? 'on' : 'off') : '');
}

// Minutes and seconds, for the timer.
export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes + ':' + String(seconds).padStart(2, '0');
}

// One undone or redone wheel move (or single action) in words.
// actions: its single actions, in any order.
export function moveText(actions) {
  const selects = actions.filter((a) => a.type === 'select');
  const steps = actions.filter((a) => a.type === 'turn').length;
  const ended = actions.some((a) => a.type === 'end');
  if (steps === 0) {
    if (selects.length === 0) return ended ? 'the end of the turn' : 'nothing';
    const wheels = [...new Set(selects.map((a) => a.wheel))].sort();
    return 'the selection of wheel ' + wheels.join(' and ');
  }
  // All steps of a move are on one wheel: the one that was selected last.
  const wheel = selects.length > 0 ? selects[selects.length - 1].wheel : null;
  return (wheel === null ? '' : 'wheel ' + wheel + ', ') + steps + (steps === 1 ? ' step' : ' steps') + (ended ? ' and the end of the turn' : '');
}
