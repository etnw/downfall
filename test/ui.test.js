// Pure logic of the interface layer: keys, settings, coordinates, animation.
// No browser needed. The page itself is checked by scripts/screenshot.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { resolvePreset, slotAngle } from '../src/engine/geometry.js';
import { keyToAction, KEY_HINTS, SHORT_HINTS } from '../src/ui/keymap.js';
import {
  parseQuery,
  defaultSettings,
  gameOptions,
  pickGeometry,
  geometryNote,
  formatTime,
  moveText,
  needsStartSeed,
  resolveFirstPlayer,
  setupText,
  ORDER_LABELS,
  VARIANT_LABELS,
  MODE_LIST,
  FIRST_PLAYERS,
  FIRST_PLAYER_LABELS,
} from '../src/ui/settings.js';
import {
  BOARD_HEADER,
  BOARD_PAD,
  BOARD_GAP,
  PLAYER_ACTIONS,
  layoutBoards,
  routeAction,
  eventBoards,
  turnBanner,
  wrongOrderDetail,
  resultText,
  penaltyText,
} from '../src/ui/duo.js';
import {
  polar,
  viewRotation,
  ease,
  makeLayout,
  slotPosition,
  chutePosition,
  trayPosition,
  locationPosition,
  chipPositions,
  contactPoints,
} from '../src/ui/transform.js';
import { createSound } from '../src/ui/sound.js';
import { DEFAULT_TIMING, viewFromState, applyEvent, buildSteps, Animator } from '../src/ui/animation.js';
import { STARTING_ORDERS, VARIANTS } from '../src/engine/setup.js';
import { loadGeometryFile } from '../src/engine/load-node.js';
import { columnGeometry, miniGeometry, gapGeometry, miniScript, playTurn, putChip, trayChip } from './helpers.js';

const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-6, (text || 'value') + ': ' + a + ' is not ' + b);

// ---- keys ----

test('keys: digits select a wheel, only as many as there are wheels', () => {
  for (let n = 1; n <= 5; n++) assert.deepEqual(keyToAction({ key: String(n) }), { type: 'select', wheel: n });
  assert.equal(keyToAction({ key: '6' }), null);
  assert.equal(keyToAction({ key: '0' }), null);
  assert.deepEqual(keyToAction({ key: '2' }, 2), { type: 'select', wheel: 2 });
  assert.equal(keyToAction({ key: '3' }, 2), null);
});

test('keys: arrows turn, Enter ends the turn', () => {
  assert.deepEqual(keyToAction({ key: 'ArrowLeft' }), { type: 'turn', direction: 'left' });
  assert.deepEqual(keyToAction({ key: 'ArrowRight' }), { type: 'turn', direction: 'right' });
  assert.deepEqual(keyToAction({ key: 'Enter' }), { type: 'end' });
  assert.equal(keyToAction({ key: 'ArrowUp' }), null);
});

test('keys: undo and redo, plain and with Ctrl or Cmd', () => {
  // Changed on the owner's request: Z and Y work by wheel move, Shift+Z and
  // Shift+Y by single action. Shift+Z used to be redo.
  assert.deepEqual(keyToAction({ key: 'z' }), { type: 'undo' });
  assert.deepEqual(keyToAction({ key: 'Z', shiftKey: true }), { type: 'undo_step' });
  assert.deepEqual(keyToAction({ key: 'y' }), { type: 'redo' });
  assert.deepEqual(keyToAction({ key: 'Y', shiftKey: true }), { type: 'redo_step' });
  assert.deepEqual(keyToAction({ key: 'z', ctrlKey: true, shiftKey: true }), { type: 'redo' });
  assert.deepEqual(keyToAction({ key: 'z', ctrlKey: true }), { type: 'undo' });
  assert.deepEqual(keyToAction({ key: 'z', metaKey: true }), { type: 'undo' });
  assert.deepEqual(keyToAction({ key: 'Z', metaKey: true, shiftKey: true }), { type: 'redo' });
  assert.deepEqual(keyToAction({ key: 'y', ctrlKey: true }), { type: 'redo' });
});

test('keys: restart, start screen, sound, fast, debug in either letter case', () => {
  const expected = { r: 'restart', n: 'menu', m: 'sound', f: 'fast', d: 'debug' };
  for (const [key, type] of Object.entries(expected)) {
    assert.deepEqual(keyToAction({ key }), { type });
    assert.deepEqual(keyToAction({ key: key.toUpperCase(), shiftKey: true }), { type });
  }
  assert.deepEqual(keyToAction({ key: 'Escape' }), { type: 'menu' });
});

test('keys: H and the question mark open the key list', () => {
  assert.deepEqual(keyToAction({ key: 'h' }), { type: 'help' });
  assert.deepEqual(keyToAction({ key: 'H', shiftKey: true }), { type: 'help' });
  assert.deepEqual(keyToAction({ key: '?', shiftKey: true }), { type: 'help' });
  assert.equal(keyToAction({ key: 'h', ctrlKey: true }), null);
  assert.ok(KEY_HINTS.some((h) => /H/.test(h.keys) && /key list/.test(h.text)));
  // The short list next to the boards names the keys of a move and the way to the full list.
  assert.deepEqual(SHORT_HINTS.map((h) => h.keys), ['1 to 5', 'Left / Right', 'Enter', 'Z', 'H']);
});

test('keys: browser shortcuts and unknown keys are left alone', () => {
  assert.equal(keyToAction({ key: 'r', ctrlKey: true }), null);
  assert.equal(keyToAction({ key: 'd', metaKey: true }), null);
  assert.equal(keyToAction({ key: '1', ctrlKey: true }), null);
  assert.equal(keyToAction({ key: 'ArrowLeft', altKey: true }), null);
  assert.equal(keyToAction({ key: 'x' }), null);
  assert.equal(keyToAction({ key: ' ' }), null);
  assert.equal(keyToAction(null), null);
});

test('keys: every on-screen hint has keys and a text', () => {
  assert.ok(KEY_HINTS.length >= 8);
  for (const hint of KEY_HINTS) assert.ok(hint.keys && hint.text);
  assert.deepEqual(KEY_HINTS.filter((h) => h.flag).map((h) => h.flag), ['sound', 'fast', 'debug']);
});

// ---- sound ----

// A stand-in for the browser's AudioContext that counts what is made.
function fakeAudio() {
  const made = { contexts: 0, sources: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, start() { made.sources += 1; }, stop() {}, frequency: param(), gain: param(), Q: param() });
  class AudioContext {
    constructor() {
      made.contexts += 1;
      this.currentTime = made.contexts; // far apart, so no sound is dropped as a repeat
      this.sampleRate = 8000;
      this.state = 'running';
      this.destination = {};
    }
    createGain() { return node(); }
    createOscillator() { return node(); }
    createBiquadFilter() { return node(); }
    createBufferSource() { return node(); }
    createBuffer(channels, frames) { return { getChannelData: () => new Float32Array(frames) }; }
  }
  return { window: { AudioContext }, made };
}

test('sound: off by default, no audio context and nothing played', () => {
  const { window, made } = fakeAudio();
  const sound = createSound(window);
  assert.equal(sound.enabled, false);
  sound.unlock(); // a key press while sound is off
  sound.play('click');
  assert.equal(sound.started, false);
  assert.equal(made.contexts, 0);
  assert.equal(made.sources, 0);
  assert.deepEqual(sound.stats, { played: {}, lastError: null });
});

test('sound: switched on by a user action it makes one context and plays, off again it is silent', () => {
  const { window, made } = fakeAudio();
  const sound = createSound(window);
  sound.setEnabled(true, true);
  assert.equal(sound.started, true);
  assert.equal(made.contexts, 1);
  sound.play('click');
  assert.deepEqual(sound.stats, { played: { click: 1 }, lastError: null });
  assert.ok(made.sources > 0);
  const before = made.sources;
  sound.setEnabled(false, true);
  sound.play('tray');
  assert.equal(made.sources, before);
  assert.deepEqual(sound.stats.played, { click: 1 });
  // On again: the same context is used.
  sound.setEnabled(true, true);
  sound.play('tray');
  assert.equal(made.contexts, 1);
  assert.deepEqual(sound.stats.played, { click: 1, tray: 1 });
});

test('sound: switched on from the address, the context waits for the first user action', () => {
  const { window, made } = fakeAudio();
  const sound = createSound(window);
  sound.setEnabled(true);
  sound.play('click');
  assert.equal(made.contexts, 0);
  assert.deepEqual(sound.stats.played, {});
  sound.unlock(); // the first key press
  assert.equal(made.contexts, 1);
  sound.play('click');
  assert.deepEqual(sound.stats.played, { click: 1 });
});

// ---- settings ----

test('undo text: a wheel move in words', () => {
  const select = (wheel) => ({ type: 'select', wheel });
  const turn = { type: 'turn', direction: 'left' };
  const end = { type: 'end' };
  assert.equal(moveText([select(3), turn, turn, end]), 'wheel 3, 2 steps and the end of the turn');
  assert.equal(moveText([select(1), select(4), turn]), 'wheel 4, 1 step');
  assert.equal(moveText([select(2)]), 'the selection of wheel 2');
  assert.equal(moveText([end]), 'the end of the turn');
  // Single actions (Shift+Z, Shift+Y) use the same words.
  assert.equal(moveText([turn]), '1 step');
  // The key hints name the unit of undo.
  assert.ok(/wheel move/.test(KEY_HINTS.find((h) => h.keys === 'Z').text));
});

// Sound used to be on by default, with a mute option. The owner asked for off by default.
test('settings: defaults are solo, order 1-2-3-4-5, standard rules, sound off', () => {
  const s = parseQuery('');
  assert.deepEqual(s, defaultSettings());
  assert.equal(s.mode, 'solo');
  assert.equal(s.startingOrder, '1-2-3-4-5');
  assert.equal(s.variant, 'standard');
  assert.equal(s.sound, false);
  assert.equal(s.autoStart, false);
});

test('settings: the query string picks order, variant and switches', () => {
  assert.equal(parseQuery('?order=54321').startingOrder, '5-4-3-2-1');
  assert.equal(parseQuery('?order=2').startingOrder, '5-4-3-2-1');
  assert.equal(parseQuery('?order=mixed').startingOrder, '5-5-3-3-1/4-4-2-2-1');
  assert.equal(parseQuery('?order=5-5-3-3-1%2F4-4-2-2-1').startingOrder, '5-5-3-3-1/4-4-2-2-1');
  assert.equal(parseQuery('?variant=beginner').variant, 'beginner');
  const s = parseQuery('?start=1&fast=1&debug=1&sound=on&seed=42&chuteA=right&speed=0.5');
  assert.equal(s.autoStart, true);
  assert.equal(s.fast, true);
  assert.equal(s.debug, true);
  assert.equal(s.sound, true);
  assert.equal(parseQuery('?sound=off').sound, false);
  assert.equal(parseQuery('?sound=1').sound, true);
  // The old mute option is gone: it is ignored like any unknown key.
  assert.deepEqual(parseQuery('?mute=1'), defaultSettings());
  assert.equal(s.seed, 42);
  assert.equal(s.chuteA, 'right');
  assert.equal(s.speed, 0.5);
  // dev=two_player used to give the mode 'two_player', a developer view that
  // showed one side at a time. It is now an alias of the side by side mode.
  assert.equal(parseQuery('?dev=two_player').mode, 'side_by_side');
});

// ---- two players: start options ----

test('settings: the mode comes from the query string, modes that are not built are ignored', () => {
  assert.equal(parseQuery('?mode=side_by_side').mode, 'side_by_side');
  assert.equal(parseQuery('?mode=solo').mode, 'solo');
  assert.equal(parseQuery('?dev=two_player&mode=solo').mode, 'solo');
  // Changed with phase 5: hot_seat (two players, one hidden) is built now and
  // is accepted. Before, it was ignored like the computer opponent still is.
  assert.equal(parseQuery('?mode=hot_seat').mode, 'hot_seat');
  // Changed with phase 6: the computer opponent is built, under the id
  // vs_computer. Its earlier id 'computer' is not a mode any more. Every
  // listed mode is built now, so only unknown names are left to ignore.
  assert.equal(parseQuery('?mode=vs_computer').mode, 'vs_computer');
  for (const mode of ['computer', 'two_player', 'nonsense', '']) {
    assert.equal(parseQuery('?mode=' + mode).mode, 'solo', mode);
  }
  assert.deepEqual(MODE_LIST.map((m) => m.id), ['solo', 'side_by_side', 'hot_seat', 'vs_computer']);
  assert.deepEqual(MODE_LIST.filter((m) => m.built).map((m) => m.id), ['solo', 'side_by_side', 'hot_seat', 'vs_computer']);
  for (const m of MODE_LIST) assert.ok(m.label);
});

test('settings: who starts and the optional rules come from the query string, all off by default', () => {
  const d = defaultSettings();
  assert.equal(d.firstPlayer, 1);
  assert.equal(d.threeInARowLimit, false);
  assert.equal(d.classicPenalty, false);
  assert.equal(parseQuery('?first=2').firstPlayer, 2);
  assert.equal(parseQuery('?first=1').firstPlayer, 1);
  assert.equal(parseQuery('?first=random').firstPlayer, 'random');
  for (const bad of ['3', '0', 'two', 'Random', '']) assert.equal(parseQuery('?first=' + bad).firstPlayer, 1, bad);
  const s = parseQuery('?mode=side_by_side&first=random&seed=9&three=1&penalty=1');
  assert.equal(s.mode, 'side_by_side');
  assert.equal(s.seed, 9);
  assert.equal(s.threeInARowLimit, true);
  assert.equal(s.classicPenalty, true);
  assert.equal(parseQuery('?three=0&penalty=no').threeInARowLimit, false);
  assert.equal(parseQuery('?three=0&penalty=no').classicPenalty, false);
  assert.deepEqual(FIRST_PLAYERS, [1, 2, 'random']);
  for (const first of FIRST_PLAYERS) assert.ok(FIRST_PLAYER_LABELS[first]);
});

test('settings: a random starting player is drawn from the seed, the same seed gives the same player', () => {
  assert.equal(resolveFirstPlayer(1, 5), 1);
  assert.equal(resolveFirstPlayer(2, 5), 2);
  const drawn = [];
  for (let seed = 0; seed < 40; seed++) {
    const player = resolveFirstPlayer('random', seed);
    assert.ok(player === 1 || player === 2);
    assert.equal(resolveFirstPlayer('random', seed), player, 'seed ' + seed);
    drawn.push(player);
  }
  assert.ok(drawn.includes(1) && drawn.includes(2), 'both players are drawn over 40 seeds');
  // Without a seed the draw is still defined. The page always sets one.
  assert.equal(resolveFirstPlayer('random', null), resolveFirstPlayer('random', 0));
  assert.equal(needsStartSeed({ ...defaultSettings(), mode: 'side_by_side', firstPlayer: 'random' }), true);
  assert.equal(needsStartSeed({ ...defaultSettings(), mode: 'side_by_side', firstPlayer: 2 }), false);
  assert.equal(needsStartSeed({ ...defaultSettings(), firstPlayer: 'random' }), false);
});

test('settings: side by side starts a two-player game of the engine with the chosen starter and rules', () => {
  const geometry = { name: 'mini', preset: miniGeometry() };
  const two = { ...defaultSettings(), mode: 'side_by_side' };
  let game = createGame(gameOptions(two, geometry));
  assert.equal(game.rules.mode, 'two_player');
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.rules.threeInARowLimit, false);
  assert.equal(game.rules.classicPenalty, false);
  game = createGame(gameOptions({ ...two, firstPlayer: 2, threeInARowLimit: true, classicPenalty: true }, geometry));
  assert.equal(game.currentPlayer, 2);
  assert.equal(game.rules.threeInARowLimit, true);
  assert.equal(game.rules.classicPenalty, true);
  // Random: the engine gets the drawn player, and the log keeps it and the seed.
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    game = createGame(gameOptions({ ...two, firstPlayer: 'random', seed }, geometry));
    assert.equal(game.currentPlayer, resolveFirstPlayer('random', seed));
    assert.equal(game.exportLog().setup.firstPlayer, game.currentPlayer);
    assert.equal(game.exportLog().setup.seed, seed);
  }
  // Solo ignores the options for two players.
  game = createGame(gameOptions({ ...defaultSettings(), firstPlayer: 2, threeInARowLimit: true, classicPenalty: true }, geometry));
  assert.equal(game.rules.mode, 'solo');
  assert.equal(game.currentPlayer, 1);
  assert.equal(game.rules.threeInARowLimit, false);
});

test('settings: the line about a game names mode, rules, order, starter and optional rules', () => {
  assert.equal(setupText(defaultSettings(), 1), 'Solo practice, standard rules, order 1-2-3-4-5');
  const two = { ...defaultSettings(), mode: 'side_by_side', firstPlayer: 'random', seed: 12, classicPenalty: true };
  const text = setupText(two, 2);
  assert.ok(/Two players side by side/.test(text));
  assert.ok(/player 2 starts \(drawn at random, seed 12\)/.test(text));
  assert.ok(/three-in-a-row limit off/.test(text) && /classic penalty on/.test(text));
  assert.ok(/player 1 starts,/.test(setupText({ ...two, firstPlayer: 1 }, 1)));
  assert.ok(/order random/.test(setupText({ ...two, variant: 'random' }, 1)));
});

test('settings: the query string names a geometry preset, the page falls back to the default', () => {
  assert.equal(parseQuery('').geometry, null);
  assert.equal(parseQuery('?geometry=diagram_3').geometry, 'diagram_3');
  assert.equal(parseQuery('?geometry=best_estimate&start=1').geometry, 'best_estimate');
  const geometries = { default: 'b', presets: { a: miniGeometry(), b: columnGeometry() } };
  assert.equal(pickGeometry(geometries, null).name, 'b');
  assert.equal(pickGeometry(geometries, 'a').name, 'a');
  assert.equal(pickGeometry(geometries, 'a').preset, geometries.presets.a);
  assert.equal(pickGeometry(geometries, 'nope').name, 'b');
  assert.equal(pickGeometry(geometries, 'toString').name, 'b');
});

test('settings: the note says what a preset is: measured from the diagram or a placeholder', () => {
  const { file } = loadGeometryFile();
  const measured = geometryNote('diagram_3', file.presets.diagram_3);
  assert.ok(/measured from Diagram 3 of the rule sheet/.test(measured.short));
  assert.ok(/unknown placeholder/.test(measured.short));
  assert.ok(/not on a real copy/.test(measured.long) && /unknown placeholder/.test(measured.long) && /estimates/.test(measured.long));
  const placeholder = geometryNote('best_estimate', file.presets.best_estimate);
  assert.ok(/placeholder estimate \(preset "best_estimate"\)/.test(placeholder.short));
  assert.ok(/not measured/.test(placeholder.long));
  assert.notEqual(measured.label, placeholder.label);
  const balanced = geometryNote('balanced_1', file.presets.balanced_1);
  assert.ok(/measured from Diagram 3/.test(balanced.short) && /chosen by balance search, not measured/.test(balanced.short));
  assert.ok(!/unknown placeholder/.test(balanced.short + balanced.long));
  assert.ok(/not measured from the real game/.test(balanced.long));
  assert.equal(new Set([measured.label, placeholder.label, balanced.label, geometryNote('balanced_2', file.presets.balanced_2).label]).size, 4);
  // A preset without a known status is described as a placeholder.
  assert.ok(/placeholder estimate/.test(geometryNote('mini', miniGeometry()).short));
});

test('settings: bad query values are ignored', () => {
  const s = parseQuery('?order=9-9-9&variant=team&seed=abc&speed=0&start=0&dev=hot_seat&geometry=a%20b');
  assert.deepEqual(s, defaultSettings());
});

test('settings: every starting order and variant of the engine has a label and starts a game', () => {
  const geometry = { name: 'column', preset: columnGeometry() };
  for (const order of STARTING_ORDERS) {
    assert.ok(ORDER_LABELS[order]);
    const game = createGame(gameOptions({ ...defaultSettings(), startingOrder: order }, geometry));
    assert.equal(game.setup.startingOrder, order);
    assert.equal(game.rules.mode, 'solo');
    assert.equal(game.geometryName, 'column');
  }
  for (const variant of VARIANTS) {
    assert.ok(VARIANT_LABELS[variant]);
    const game = createGame(gameOptions({ ...defaultSettings(), variant, seed: 7 }, geometry));
    assert.equal(game.rules.variant, variant);
  }
});

test('settings: the timer text is minutes and two-digit seconds', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(999), '0:00');
  assert.equal(formatTime(61000), '1:01');
  assert.equal(formatTime(3600000), '60:00');
  assert.equal(formatTime(-5), '0:00');
});

// ---- coordinates ----

test('transform: clock angles go clockwise from 12 with y pointing down', () => {
  const up = polar(10, 20, 5, 0);
  near(up.x, 10);
  near(up.y, 15);
  const right = polar(10, 20, 5, 90);
  near(right.x, 15);
  near(right.y, 20);
  const down = polar(10, 20, 5, 180);
  near(down.x, 10);
  near(down.y, 25);
  const left = polar(10, 20, 5, 270);
  near(left.x, 5);
  near(left.y, 20);
});

test('transform: a wheel turned clockwise for player 1 turns counter-clockwise for player 2', () => {
  assert.equal(viewRotation(0, 15), 15);
  assert.equal(viewRotation(1, 15), 345);
  assert.equal(viewRotation(0, 0), 0);
  assert.equal(viewRotation(1, 0), 0);
});

test('transform: ease starts at 0, ends at 1 and stays inside', () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(0.5), 0.5);
  assert.equal(ease(-1), 0);
  assert.equal(ease(2), 1);
});

test('transform: player 1 sees the wheels where the config puts them, player 2 the mirror image', () => {
  const preset = columnGeometry();
  const board = resolvePreset(preset);
  const one = makeLayout(board, 0);
  const two = makeLayout(board, 1);
  preset.wheels.forEach((w, i) => {
    assert.equal(one.wheels[i].x, w.x);
    assert.equal(one.wheels[i].y, w.y);
    assert.equal(one.wheels[i].r, w.diameter / 2);
    // Extent of the column geometry is 15 to 85, so x becomes 100 minus x.
    near(two.wheels[i].x, 100 - w.x);
    assert.equal(two.wheels[i].y, w.y);
  });
});

test('transform: a slot sits at its engine angle, just inside the rim, and follows the wheel', () => {
  const game = createGame({ geometry: columnGeometry(), mode: 'solo' });
  const board = game.board;
  for (const sideIndex of [0, 1]) {
    const layout = makeLayout(board, sideIndex);
    for (const angles of [[0, 0, 0, 0, 0], [15, 30, 45, 60, 72]]) {
      board.wheels.forEach((w, i) => {
        for (let s = 0; s < w.slotCount; s++) {
          const p = slotPosition(layout, board, angles, i, s);
          const centre = layout.wheels[i];
          const expected = polar(centre.x, centre.y, centre.r - layout.slotInset, slotAngle(board, angles, sideIndex, i, s));
          near(p.x, expected.x);
          near(p.y, expected.y);
          near(Math.hypot(p.x - centre.x, p.y - centre.y), centre.r - layout.slotInset);
        }
      });
    }
  }
  // Player 1, wheel 1, slot 1 starts at 12 o'clock and moves right when turned clockwise.
  const layout = makeLayout(board, 0);
  const start = slotPosition(layout, board, [0, 0, 0, 0, 0], 0, 0);
  near(start.x, layout.wheels[0].x);
  assert.ok(start.y < layout.wheels[0].y);
  const turned = slotPosition(layout, board, [90, 0, 0, 0, 0], 0, 0);
  assert.ok(turned.x > layout.wheels[0].x);
  near(turned.y, layout.wheels[0].y);
});

test('transform: chutes run outwards from wheel 1, left chute on the left for both players', () => {
  const board = resolvePreset(columnGeometry());
  for (const sideIndex of [0, 1]) {
    const layout = makeLayout(board, sideIndex);
    const w = layout.wheels[0];
    const left0 = chutePosition(layout, 'left', 0);
    const right0 = chutePosition(layout, 'right', 0);
    assert.ok(left0.x < w.x && right0.x > w.x, 'left and right of the wheel');
    let last = w.r;
    for (let i = 0; i < 5; i++) {
      const p = chutePosition(layout, 'left', i);
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      assert.ok(d - last >= 2 * layout.chipR || i === 0, 'chips in a chute do not overlap');
      assert.ok(d >= w.r + layout.chipR, 'chute chips are outside the wheel');
      last = d;
    }
  }
});

test('transform: the tray holds ten chips in two rows that do not overlap, inside the picture', () => {
  const board = resolvePreset(columnGeometry());
  for (const sideIndex of [0, 1]) {
    const layout = makeLayout(board, sideIndex);
    const places = [];
    for (let i = 0; i < 10; i++) places.push(trayPosition(layout, i));
    near(places[0].y, places[4].y);
    assert.ok(places[5].y > places[0].y);
    near(places[5].x, places[0].x);
    for (let i = 0; i < 10; i++) {
      for (let j = i + 1; j < 10; j++) {
        assert.ok(Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y) >= 2 * layout.chipR);
      }
      const vb = layout.viewBox;
      assert.ok(places[i].x - layout.chipR > vb.x && places[i].x + layout.chipR < vb.x + vb.width);
      assert.ok(places[i].y - layout.chipR > vb.y && places[i].y + layout.chipR < vb.y + vb.height);
    }
    // The tray lies on the side the exit points to (exit at 120 degrees for player 1: right).
    const exitWheel = layout.wheels[board.trayWheel];
    assert.equal(places[0].x > exitWheel.x, sideIndex === 0);
  }
});

test('transform: every chip of the side has a place inside the picture, the other side has none', () => {
  const game = createGame({ geometry: columnGeometry(), mode: 'solo' });
  const view = viewFromState(game.state);
  for (const sideIndex of [0, 1]) {
    const layout = makeLayout(game.board, sideIndex);
    const positions = chipPositions(layout, game.board, view);
    const ids = Object.keys(positions);
    assert.equal(ids.length, 10);
    for (const id of ids) {
      assert.equal(game.chips[id].owner, sideIndex + 1);
      const p = positions[id];
      const vb = layout.viewBox;
      assert.ok(p.x > vb.x && p.x < vb.x + vb.width && p.y > vb.y && p.y < vb.y + vb.height);
    }
  }
});

test('transform: a chip in transit is drawn between its two places and the chute moves up', () => {
  const game = createGame({ geometry: columnGeometry(), mode: 'solo' });
  const board = game.board;
  const layout = makeLayout(board, 0);
  const view = viewFromState(game.state);
  const chip = view.sides[0].chutes.left[0];
  const second = view.sides[0].chutes.left[1];
  const from = { type: 'chute', chute: 'left' };
  const to = { type: 'wheel', wheel: 1, slot: 0 };
  const a = locationPosition(layout, board, view.wheels, { ...from, index: 0 });
  const b = locationPosition(layout, board, view.wheels, to);

  view.transit = { chip, side: 1, from, to, t: 0 };
  let p = chipPositions(layout, board, view);
  near(p[chip].x, a.x);
  near(p[chip].y, a.y);
  near(p[second].x, chutePosition(layout, 'left', 1).x);

  view.transit.t = 0.5;
  p = chipPositions(layout, board, view);
  near(p[chip].x, (a.x + b.x) / 2);
  near(p[chip].y, (a.y + b.y) / 2);
  near(p[second].x, chutePosition(layout, 'left', 0.5).x);

  view.transit.t = 1;
  p = chipPositions(layout, board, view);
  near(p[chip].x, b.x);
  near(p[second].x, chutePosition(layout, 'left', 0).x);

  // A transit on the other side changes nothing here.
  view.transit = { chip: 'p2c3n1', side: 2, from, to, t: 0.5 };
  p = chipPositions(layout, board, view);
  near(p[chip].x, a.x);
  assert.equal(p.p2c3n1, undefined);
});

test('transform: debug contact points lie on the rims, two per link plus chutes and tray', () => {
  const board = resolvePreset(columnGeometry());
  for (const sideIndex of [0, 1]) {
    const layout = makeLayout(board, sideIndex);
    const points = contactPoints(layout, board);
    assert.equal(points.length, 2 + 2 * board.links.length + 1);
    for (const p of points) {
      const w = layout.wheels[p.wheel];
      near(Math.hypot(p.x - w.x, p.y - w.y), w.r);
    }
    assert.equal(points.filter((p) => p.kind === 'chute').length, 2);
    assert.equal(points.filter((p) => p.kind === 'tray').length, 1);
  }
});

test('transform: with derived contact angles both contact points of a link are the same spot', () => {
  // Two touching wheels without overrides: the contact point follows from the centres.
  const preset = miniGeometry();
  preset.linkOverrides = {};
  preset.wheels[1].y = 10;
  const board = resolvePreset(preset);
  for (const sideIndex of [0, 1]) {
    const points = contactPoints(makeLayout(board, sideIndex), board).filter((p) => p.kind === 'link');
    assert.equal(points.length, 2);
    near(points[0].x, points[1].x);
    near(points[0].y, points[1].y);
  }
});

test('transform: a preset with a slot width gets chips that fit the slot, its hub, slot depth and arrows', () => {
  const board = resolvePreset(gapGeometry());
  const one = makeLayout(board, 0);
  near(one.chipR, 4.5); // 90 percent of half the slot width of 10
  near(one.pocketR, 5);
  near(one.hubR, 3);
  assert.deepEqual(one.wheels.map((w) => w.slotInner), [4, 10]); // 0.4 of 10 and 0.5 of 20
  assert.deepEqual(one.wheels.map((w) => w.arrowAngle), [30, 300]);
  // Player 2 sees the arrows mirrored.
  assert.deepEqual(makeLayout(board, 1).wheels.map((w) => w.arrowAngle), [330, 60]);
  // A chip in a slot lies inside the wheel and inside the slot.
  const p = slotPosition(one, board, [0, 0], 1, 0);
  near(Math.hypot(p.x - one.wheels[1].x, p.y - one.wheels[1].y), 15);
  assert.ok(15 - one.chipR > one.wheels[1].slotInner);
});

test('transform: a preset without slot width is laid out as before', () => {
  const layout = makeLayout(resolvePreset(columnGeometry()), 0);
  near(layout.chipR, 5 * 0.26);
  near(layout.pocketR, layout.chipR * 1.1);
  near(layout.slotInset, layout.chipR * 1.1);
  near(layout.hubR, layout.chipR * 0.72);
  assert.deepEqual(layout.wheels.map((w) => w.slotInner), [null, null, null, null, null]);
  assert.deepEqual(layout.wheels.map((w) => w.arrowAngle), [0, 0, 0, 0, 0]);
});

// The shipped presets, read from config/geometry.json on purpose: the chutes
// and the tray are placed by the drawing code and must keep clear of the wheels.
test('transform: in both shipped presets the chute and tray places keep clear of the wheels', () => {
  const { file } = loadGeometryFile();
  for (const [name, preset] of Object.entries(file.presets)) {
    const board = resolvePreset(preset);
    for (const sideIndex of [0, 1]) {
      const layout = makeLayout(board, sideIndex);
      const places = [];
      for (const chute of ['left', 'right']) for (let i = 0; i < 5; i++) places.push(chutePosition(layout, chute, i));
      for (let i = 0; i < 10; i++) places.push(trayPosition(layout, i));
      for (const p of places) {
        for (const w of layout.wheels) {
          assert.ok(Math.hypot(p.x - w.x, p.y - w.y) >= w.r + layout.chipR, name + ' side ' + (sideIndex + 1) + ': a chip place overlaps wheel ' + w.id);
        }
      }
      // Left chute on the left, right chute on the right, tray below the centre of the last wheel.
      const top = layout.wheels[0];
      assert.ok(chutePosition(layout, 'left', 4).x < top.x && chutePosition(layout, 'left', 4).y < top.y, name);
      assert.ok(chutePosition(layout, 'right', 4).x > top.x && chutePosition(layout, 'right', 4).y < top.y, name);
      assert.ok(trayPosition(layout, 0).y > layout.wheels[4].y, name);
      // The tray is on the right for player 1 and on the left for player 2.
      assert.equal(trayPosition(layout, 0).x > layout.wheels[4].x, sideIndex === 0, name);
    }
  }
});

// ---- animation ----

const rotated = (wheel, delta, angle) => ({ type: 'wheel_rotated', wheel, delta, angle });
const moved = (side, chip, from, to) => ({ type: 'chip_moved', chip, side, owner: side, from, to });

test('animation: the sub-steps of a key step become one rotation with one click', () => {
  const events = [];
  for (let a = 1; a <= 15; a++) events.push(rotated(2, 1, a));
  const steps = buildSteps(events, { keyStep: true });
  assert.equal(steps.length, 1);
  assert.equal(steps[0].kind, 'rotate');
  assert.equal(steps[0].wheel, 2);
  assert.equal(steps[0].delta, 15);
  assert.equal(steps[0].toAngle, 15);
  assert.equal(steps[0].duration, 15 * DEFAULT_TIMING.msPerDegree);
  assert.equal(steps[0].cue, 'click');
  assert.equal(buildSteps(events, { keyStep: false })[0].cue, null);
});

test('animation: a chip that falls in mid-step splits the rotation, in event order', () => {
  const events = [
    rotated(1, -1, 359),
    rotated(1, -1, 358),
    moved(1, 'p1c1n1', { type: 'chute', chute: 'left' }, { type: 'wheel', wheel: 1, slot: 0 }),
    rotated(1, -1, 357),
  ];
  const steps = buildSteps(events, { viewSide: 1, keyStep: true });
  assert.deepEqual(steps.map((s) => s.kind), ['rotate', 'move', 'rotate']);
  assert.equal(steps[0].delta, -2);
  assert.equal(steps[0].toAngle, 358);
  assert.equal(steps[0].cue, 'click');
  assert.equal(steps[1].visible, true);
  assert.equal(steps[1].cue, 'tick');
  assert.equal(steps[1].cueAt, 'start');
  assert.equal(steps[1].duration, DEFAULT_TIMING.moveMs);
  assert.equal(steps[2].delta, -1);
  assert.equal(steps[2].cue, null, 'one click per key step');
});

test('animation: chips of the far side are heard but not shown', () => {
  const ghost = moved(2, 'p2c3n1', { type: 'wheel', wheel: 1, slot: 0 }, { type: 'wheel', wheel: 2, slot: 1 });
  const [step] = buildSteps([ghost], { viewSide: 1 });
  assert.equal(step.visible, false);
  assert.equal(step.duration, 0);
  assert.equal(step.cue, 'tick');
  // Seen from the other side the same event is shown.
  assert.equal(buildSteps([ghost], { viewSide: 2 })[0].visible, true);
});

test('animation: tray, win and loss have their own sounds', () => {
  const toTray = moved(1, 'p1c1n1', { type: 'wheel', wheel: 5, slot: 0 }, { type: 'tray' });
  const steps = buildSteps(
    [toTray, { type: 'chip_in_tray', side: 1 }, { type: 'win', player: 1 }, { type: 'loss', player: 1 }, { type: 'win', player: 2 }, { type: 'loss', player: 2 }],
    { viewSide: 1 },
  );
  assert.equal(steps[0].cue, 'tray');
  assert.equal(steps[0].cueAt, 'end');
  assert.deepEqual(steps.slice(1).map((s) => s.cue), [null, 'win', 'lose', null, null]);
  assert.ok(steps.slice(1).every((s) => s.kind === 'event'));
});

test('animation: with both sides on screen every chip move is shown, and the end has one sound', () => {
  const far = moved(2, 'p2c3n1', { type: 'wheel', wheel: 1, slot: 0 }, { type: 'wheel', wheel: 2, slot: 1 });
  const near = moved(1, 'p1c1n1', { type: 'chute', chute: 'left' }, { type: 'wheel', wheel: 1, slot: 0 });
  const steps = buildSteps([near, far], { viewSides: [1, 2] });
  assert.deepEqual(steps.map((s) => s.visible), [true, true]);
  assert.ok(steps.every((s) => s.duration === DEFAULT_TIMING.moveMs && s.cue === 'tick'));
  // A chip out of order: the lose tune once, not a second tune for the winner.
  const wrong = buildSteps(
    [{ type: 'loss', player: 1, reason: 'wrong_order', chip: 'p1c1n3' }, { type: 'win', player: 2, reason: 'opponent_wrong_order' }],
    { viewSides: [1, 2] },
  );
  assert.deepEqual(wrong.map((s) => s.cue), ['lose', null]);
  // A finished game: the win tune once.
  const finished = buildSteps(
    [{ type: 'win', player: 2, reason: 'finished' }, { type: 'loss', player: 1, reason: 'opponent_finished' }],
    { viewSides: [1, 2] },
  );
  assert.deepEqual(finished.map((s) => s.cue), ['win', null]);
});

test('animation: applying all events of a game to the view gives the engine state', () => {
  const game = createGame({ geometry: miniGeometry(), mode: 'two_player' });
  const view = viewFromState(game.state);
  game.on((event) => applyEvent(view, event));
  for (const [wheel, moves] of miniScript()) {
    if (game.isOver) break;
    game.selectWheel(wheel);
    for (const [direction, n] of moves) for (let i = 0; i < n && !game.isOver; i++) game.turn(direction);
    if (!game.isOver) game.endTurn();
  }
  assert.equal(game.isOver, true);
  assert.deepEqual(view, viewFromState(game.state));
});

// Play the mini script through an animator, calling tick after every action.
function animatedGame(tick, fast = false) {
  const game = createGame({ geometry: miniGeometry(), mode: 'two_player' });
  const cues = [];
  const shown = [];
  const animator = new Animator(viewFromState(game.state), { onCue: (c) => cues.push(c), onEvent: (e) => shown.push(e.type) });
  animator.fast = fast;
  const act = (result, keyStep) => {
    assert.equal(result.ok, true);
    animator.enqueue(buildSteps(result.events, { viewSide: 1, keyStep }));
    tick(animator);
  };
  for (const [wheel, moves] of miniScript()) {
    if (game.isOver) break;
    act(game.selectWheel(wheel), false);
    for (const [direction, n] of moves) for (let i = 0; i < n && !game.isOver; i++) act(game.turn(direction), true);
    if (!game.isOver) act(game.endTurn(), false);
  }
  return { game, animator, cues, shown };
}

test('animation: whatever the frame times, the picture ends equal to the engine state', () => {
  let seed = 1;
  const uneven = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed % 50) + 1;
  };
  for (const tick of [(a) => a.advance(16), (a) => a.advance(uneven()), () => {}, (a) => a.advance(1000)]) {
    const { game, animator } = animatedGame(tick);
    let guard = 0;
    while (!animator.idle && guard++ < 100000) animator.advance(16);
    assert.equal(animator.idle, true);
    assert.deepEqual(animator.view, viewFromState(game.state));
  }
});

test('animation: fast mode shows every action at once, with the same sounds and events', () => {
  const slow = animatedGame((a) => {
    while (!a.idle) a.advance(16);
  });
  const fast = animatedGame((a) => assert.equal(a.idle, true), true);
  assert.deepEqual(fast.animator.view, viewFromState(fast.game.state));
  assert.deepEqual(fast.cues, slow.cues);
  assert.deepEqual(fast.shown, slow.shown);
  // The mini game: the winner's tenth chip ends the game at once, so the
  // other side only gets nine chips into its tray. The picture shows player
  // 1's side, so the end is heard as a win or as a loss, never both.
  assert.equal(fast.cues.filter((c) => c === 'tray').length, 19);
  const won = fast.game.result.winner === 1;
  assert.equal(fast.cues.filter((c) => c === 'win').length, won ? 1 : 0);
  assert.equal(fast.cues.filter((c) => c === 'lose').length, won ? 0 : 1);
  assert.ok(fast.cues.includes('click') && fast.cues.includes('tick'));
});

test('animation: a rotation is shown in between, and a move carries the chip across', () => {
  const view = { wheels: [350, 0], sides: [{ chutes: { left: ['a', 'b'], right: [] }, slots: [[null], [null, null]], tray: [] }, { chutes: { left: [], right: [] }, slots: [[null], [null, null]], tray: [] }], transit: null };
  const cues = [];
  const animator = new Animator(view, { onCue: (c) => cues.push(c) });
  const events = [];
  for (let i = 1; i <= 20; i++) events.push(rotated(1, 1, (350 + i) % 360));
  events.push(moved(1, 'a', { type: 'chute', chute: 'left' }, { type: 'wheel', wheel: 1, slot: 0 }));
  animator.enqueue(buildSteps(events, { viewSide: 1, keyStep: true }));
  const speed = animator.speed();
  assert.ok(speed > 1, 'steps are waiting, so time runs a little faster');

  // Half of the rotation, across the 360 to 0 border.
  animator.advance((10 * DEFAULT_TIMING.msPerDegree) / speed);
  near(view.wheels[0], 0);
  assert.deepEqual(cues, ['click']);
  assert.equal(view.transit, null);

  // End of the rotation (the move still waits), then half of the move at speed 1.
  animator.advance((10 * DEFAULT_TIMING.msPerDegree) / animator.speed());
  assert.equal(view.wheels[0], 10);
  animator.advance(DEFAULT_TIMING.moveMs / 2);
  assert.equal(view.transit.chip, 'a');
  near(view.transit.t, 0.5);
  assert.deepEqual(cues, ['click', 'tick']);
  assert.deepEqual(view.sides[0].chutes.left, ['a', 'b'], 'the chip stays in its old place until it has arrived');

  animator.advance(DEFAULT_TIMING.moveMs);
  assert.equal(view.transit, null);
  assert.deepEqual(view.sides[0].chutes.left, ['b']);
  assert.equal(view.sides[0].slots[0][0], 'a');
  assert.equal(animator.idle, true);
});

test('animation: held keys do not fall behind, waiting steps speed the picture up', () => {
  const view = { wheels: [0], sides: [], transit: null };
  const animator = new Animator(view);
  const oneStep = (from) => {
    const events = [];
    for (let i = 1; i <= 15; i++) events.push(rotated(1, 1, from + i));
    return buildSteps(events, { keyStep: true });
  };
  for (let k = 0; k < 20; k++) animator.enqueue(oneStep(k * 15));
  assert.equal(animator.speed(), DEFAULT_TIMING.maxSpeed);
  // Twenty key steps would take 1500 ms at normal speed.
  let time = 0;
  while (!animator.idle) {
    animator.advance(16);
    time += 16;
  }
  assert.ok(time < 600, 'took ' + time + ' ms');
  assert.equal(view.wheels[0], 300);
});

test('animation: reset drops waiting steps and shows the new view', () => {
  const view = { wheels: [0], sides: [], transit: null };
  const animator = new Animator(view);
  animator.enqueue(buildSteps([rotated(1, 1, 1), rotated(1, 1, 2)], {}));
  animator.advance(1);
  const fresh = { wheels: [90], sides: [], transit: null };
  animator.reset(fresh);
  assert.equal(animator.idle, true);
  animator.advance(1000);
  assert.equal(fresh.wheels[0], 90);
  assert.equal(animator.view, fresh);
});

// ---- two players side by side ----

const PRESET_ASPECTS = { diagram_3: 205.7 / 320.66, best_estimate: 193.64 / 279.19 };

function overlap(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test('two boards: at 1280x800 and 1024x640 player 1 is left, player 2 right, each in its own half', () => {
  // The stage is the window without the top and the bottom bar (about 130 pixels) and a margin.
  for (const [width, height] of [[1268, 660], [1012, 500], [1900, 940]]) {
    for (const aspect of Object.values(PRESET_ASPECTS)) {
      const l = layoutBoards({ width, height, aspect });
      const [one, two] = l.boards;
      assert.equal(l.orientation, 'row');
      assert.deepEqual([one.player, two.player], [1, 2]);
      assert.ok(one.x >= 0 && one.x + one.width <= width / 2, 'player 1 in the left half');
      assert.ok(two.x >= width / 2 && two.x + two.width <= width, 'player 2 in the right half');
      assert.equal(one.y, two.y);
      assert.ok(one.y >= 0 && one.y + one.height <= height);
      assert.equal(one.width, two.width);
      assert.equal(one.height, two.height);
      // The picture uses the height that is there.
      assert.ok(l.pictureHeight >= height - BOARD_HEADER - 2 * BOARD_PAD - 2, 'full height at ' + width + 'x' + height);
      assert.ok(Math.abs(l.pictureWidth / l.pictureHeight - aspect) < 0.01, 'aspect ratio kept');
      assert.equal(one.width, l.pictureWidth + 2 * BOARD_PAD);
      assert.equal(one.height, l.pictureHeight + BOARD_HEADER + 2 * BOARD_PAD);
    }
  }
});

test('two boards: the boards never overlap and never leave the stage, whatever the window', () => {
  const aspect = PRESET_ASPECTS.diagram_3;
  for (const [width, height] of [[1268, 660], [1012, 500], [700, 760], [588, 760], [400, 700], [348, 520], [2400, 500], [300, 1200]]) {
    const l = layoutBoards({ width, height, aspect });
    const [one, two] = l.boards;
    assert.equal(overlap(one, two), false, width + 'x' + height);
    for (const b of l.boards) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height, 'inside at ' + width + 'x' + height);
      assert.ok(Number.isInteger(b.x) && Number.isInteger(b.y) && Number.isInteger(b.width) && Number.isInteger(b.height));
    }
    assert.ok(l.pictureWidth > 0 && Math.abs(l.pictureWidth / l.pictureHeight - aspect) < 0.02);
  }
});

test('two boards: a narrow, tall window stacks them when that gives the larger picture', () => {
  const aspect = PRESET_ASPECTS.diagram_3;
  const tall = layoutBoards({ width: 300, height: 1200, aspect });
  assert.equal(tall.orientation, 'column');
  assert.ok(tall.boards[0].y + tall.boards[0].height <= tall.boards[1].y, 'player 1 above player 2');
  assert.equal(tall.boards[0].x, tall.boards[1].x);
  const row = layoutBoards({ width: 300, height: 1200, aspect, gap: 10 });
  const side = Math.floor(Math.min(145 - 2 * BOARD_PAD, (1200 - BOARD_HEADER - 2 * BOARD_PAD) * aspect));
  assert.ok(row.pictureWidth > side, 'stacked is larger than side by side would be');
  // A usual portrait window keeps them side by side: stacking would be smaller.
  assert.equal(layoutBoards({ width: 588, height: 760, aspect }).orientation, 'row');
  assert.equal(layoutBoards({ width: 1268, height: 660, aspect }).orientation, 'row');
  // The gap is kept between the boards.
  const l = layoutBoards({ width: 2400, height: 500, aspect });
  assert.ok(l.boards[1].x - (l.boards[0].x + l.boards[0].width) >= BOARD_GAP);
});

test('key routing: a move always goes to the player whose turn it is, other keys to nobody', () => {
  assert.deepEqual(PLAYER_ACTIONS, ['select', 'turn', 'end']);
  const moves = [{ key: '3' }, { key: 'ArrowLeft' }, { key: 'ArrowRight' }, { key: 'Enter' }];
  for (const active of [1, 2]) {
    for (const event of moves) {
      assert.deepEqual(routeAction(keyToAction(event), active), { scope: 'player', player: active });
    }
    for (const key of ['z', 'y', 'r', 'n', 'm', 'f', 'd', 'h', 'Escape']) {
      assert.deepEqual(routeAction(keyToAction({ key }), active), { scope: 'table', player: null }, key);
    }
  }
  assert.deepEqual(routeAction(null, 1), { scope: 'table', player: null });
});

test('key routing: played through the engine, every action is recorded for the player to move and Enter passes the move', () => {
  const game = createGame({ geometry: miniGeometry(), firstPlayer: 2 });
  const keys = ['1', 'ArrowLeft', 'ArrowLeft', 'Enter', '2', 'ArrowRight', 'Enter', '1', 'ArrowLeft', 'Enter'];
  const movers = [];
  for (const key of keys) {
    const action = keyToAction({ key });
    const route = routeAction(action, game.currentPlayer);
    assert.equal(route.player, game.currentPlayer);
    movers.push(route.player);
    assert.equal(game.apply(action).ok, true, key);
    // Enter, and only Enter, hands the move to the other player.
    if (key === 'Enter') assert.notEqual(game.currentPlayer, route.player);
    else assert.equal(game.currentPlayer, route.player);
  }
  assert.deepEqual(movers, [2, 2, 2, 2, 1, 1, 1, 2, 2, 2]);
  assert.deepEqual(game.exportLog().actions.map((a) => a.player), movers);
});

test('events to boards: a wheel turns on both boards, a chip moves on its owner\'s board only', () => {
  assert.deepEqual(eventBoards({ type: 'wheel_rotated', wheel: 2, delta: 1, angle: 1 }), [1, 2]);
  assert.deepEqual(eventBoards({ type: 'chip_moved', side: 2, owner: 2 }), [2]);
  assert.deepEqual(eventBoards({ type: 'chip_moved', side: 1, owner: 1 }), [1]);
  assert.deepEqual(eventBoards({ type: 'chip_in_tray', side: 2, owner: 2 }), [2]);
  for (const type of ['wheel_selected', 'turn_ended', 'turn_started', 'penalty', 'turn_skipped', 'win', 'loss']) {
    assert.deepEqual(eventBoards({ type, player: 1 }), [1, 2], type);
  }
});

test('events to boards: in a real game player 1\'s turn moves a chip of player 2, shown on board 2', () => {
  // Wheel 1 of the mini geometry feeds both sides: player 1 turns it and a chip of each side falls.
  const game = createGame({ geometry: miniGeometry() });
  const events = [];
  game.on((e) => events.push(e));
  playTurn(game, 1, [['left', 12]]);
  const movedChips = events.filter((e) => e.type === 'chip_moved');
  const onBoard2 = movedChips.filter((e) => eventBoards(e).includes(2));
  assert.ok(onBoard2.length > 0, 'the turn of player 1 moved a chip on the other side');
  for (const e of movedChips) {
    assert.deepEqual(eventBoards(e), [game.chips[e.chip].owner]);
  }
  // The engine keeps each player's chips on their own side: so does the picture.
  const view = viewFromState(game.state);
  for (const side of [1, 2]) {
    const ids = [...view.sides[side - 1].chutes.left, ...view.sides[side - 1].chutes.right, ...view.sides[side - 1].slots.flat().filter(Boolean), ...view.sides[side - 1].tray];
    assert.equal(ids.length, 10);
    assert.ok(ids.every((id) => game.chips[id].owner === side));
    const layout = makeLayout(game.board, side - 1);
    assert.deepEqual(Object.keys(chipPositions(layout, game.board, view)).sort(), ids.slice().sort());
  }
  // Shown with both sides on screen, the picture ends equal to the engine state.
  const fresh = createGame({ geometry: miniGeometry() });
  const shown = viewFromState(fresh.state);
  const animator = new Animator(shown);
  animator.enqueue(buildSteps(events, { viewSides: [1, 2], keyStep: true }));
  // While the wheel turns, both boards read the same angle: one mirrored.
  animator.advance(20);
  near(viewRotation(0, shown.wheels[0]) + viewRotation(1, shown.wheels[0]), 360, 'mirrored rotation');
  animator.finish();
  assert.deepEqual(shown.wheels, game.state.wheels);
  assert.deepEqual(shown.sides, viewFromState(game.state).sides);
});

test('two players: the banner names the player to move, and the winner at the end', () => {
  assert.equal(turnBanner({ current: 1, result: null }), 'Player 1 to move');
  assert.equal(turnBanner({ current: 2, result: null }), 'Player 2 to move');
  assert.equal(turnBanner({ current: 1, result: { winner: 2, loser: 1, reason: 'wrong_order' } }), 'Game over: player 2 wins');
});

test('two players: a chip out of order ends the game, the text says who won and which chip was due', () => {
  const game = createGame({ geometry: miniGeometry() });
  // Check set-up: chip 1 of player 1's first colour is in the tray, chip 3 sits in the bottom wheel.
  trayChip(game, 'p1c1n1');
  putChip(game, 'p1c1n3', 2, 0);
  const tray = [...game.state.sides[0].tray, 'p1c1n3'];
  const detail = wrongOrderDetail(game.chips, tray, 'p1c1n3');
  assert.deepEqual(detail, { owner: 1, colour: 1, number: 3, expected: 2 });
  // Chips of the other colour in the tray do not count.
  assert.equal(wrongOrderDetail(game.chips, ['p1c2n1', 'p1c2n2', 'p1c1n4'], 'p1c1n4').expected, 1);
  const text = resultText({ winner: 2, loser: 1, reason: 'wrong_order' }, { detail, colourName: 'blue' });
  assert.equal(text.winner, 2);
  assert.equal(text.title, 'Player 2 wins');
  assert.equal(text.reason, "player 1's blue chip 3 reached the tray before blue chip 2");
  const plain = resultText({ winner: 1, loser: 2, reason: 'wrong_order' }, { detail: { owner: 2, colour: 3, number: 5, expected: 1 } });
  assert.equal(plain.reason, "player 2's chip 5 reached the tray before chip 1");
});

test('two players: a finished game says who has all chips in the tray', () => {
  const text = resultText({ winner: 1, loser: 2, reason: 'finished' }, { chipCount: 10 });
  assert.equal(text.title, 'Player 1 wins');
  assert.equal(text.reason, 'all 10 chips of player 1 are in the tray, in order');
  assert.equal(resultText({ winner: 2, loser: 1, reason: 'finished' }, { ordered: false }).reason, 'all 10 chips of player 2 are in the tray');
});

test('two players: the classic penalty is said in words, with the engine\'s own events', () => {
  const game = createGame({ geometry: columnGeometry(), classicPenalty: true });
  const events = [];
  game.on((e) => events.push(e));
  playTurn(game, 2, [['right', 1], ['left', 1]]);
  // Player 2 turns the wheel player 1 has just turned: allowed, with a penalty.
  const select = game.selectWheel(2);
  assert.equal(select.ok && select.events[0].penalty, true);
  game.turn('right');
  game.turn('left');
  game.endTurn();
  const penalty = events.find((e) => e.type === 'penalty');
  assert.deepEqual(penalty, { type: 'penalty', player: 2, wheel: 2 });
  assert.equal(penaltyText(penalty, null), 'Player 2 turned wheel 2, which player 1 had just turned. Classic penalty: player 2 misses the next turn.');
  playTurn(game, 1, [['right', 1], ['left', 1]]);
  const skipped = events.find((e) => e.type === 'turn_skipped');
  assert.deepEqual(skipped, { type: 'turn_skipped', player: 2 });
  assert.equal(game.currentPlayer, 1);
  assert.equal(penaltyText(skipped, game.currentPlayer), 'Player 2 misses this turn (classic penalty). Player 1 moves again.');
});
