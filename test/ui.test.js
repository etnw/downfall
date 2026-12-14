// Pure logic of the interface layer: keys, settings, coordinates, animation.
// No browser needed. The page itself is checked by scripts/screenshot.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { resolvePreset, slotAngle } from '../src/engine/geometry.js';
import { keyToAction, KEY_HINTS } from '../src/ui/keymap.js';
import { parseQuery, defaultSettings, gameOptions, pickGeometry, geometryNote, formatTime, moveText, ORDER_LABELS, VARIANT_LABELS } from '../src/ui/settings.js';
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
import { columnGeometry, miniGeometry, gapGeometry, miniScript } from './helpers.js';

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
  assert.equal(parseQuery('?dev=two_player').mode, 'two_player');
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
