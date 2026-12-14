// Game settings for the start screen and the query string, and small texts
// for the panel. Pure, no DOM access.

import { STARTING_ORDERS, DEFAULT_STARTING_ORDER, VARIANTS } from '../engine/setup.js';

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
    mode: 'solo',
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
//   seed     whole number (random variant)
//   geometry name of an embedded geometry preset, for example diagram_3 or best_estimate
//   start    1: skip the start screen
//   fast, debug   1: switch on
//   sound    on: start with sound (off is the default; 1 and true also mean on)
//   speed    animation speed factor from 0.01 to 10 (1 is normal), for looking at the animation
//   dev      two_player: developer aid, both players in turn on one screen, nothing hidden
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
  if (params.get('dev') === 'two_player') settings.mode = 'two_player';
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

// Options for the engine's createGame.
export function gameOptions(settings, geometry) {
  const options = {
    geometry: geometry.preset,
    geometryName: geometry.name,
    mode: settings.mode,
    variant: settings.variant,
    startingOrder: settings.startingOrder,
    chuteA: settings.chuteA,
  };
  if (settings.seed !== null) options.seed = settings.seed;
  return options;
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
