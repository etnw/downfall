// Developer check of the built page in a real browser (Chromium via Playwright).
//
//   npm run build && npm run screenshot [output directory] [geometry preset]
//
// Opens dist/downfall.html, plays scripted games with simulated key presses,
// saves screenshots and fails on any browser console error or failed check.
// The key sequences are planned at run time by scripts/solver.js from
// config/geometry.json, so they follow the geometry. Without a preset name
// the default preset is checked; with one, the page is opened with that preset
// in the address (geometry=name).
// Playwright is not a dependency of this project: it must be installed on the
// machine (the script only needs require('playwright') to work).

import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createGame } from '../src/engine/game.js';
import { loadPreset } from '../src/engine/load-node.js';
import { keysToTray } from './solver.js';
import { OUTPUT } from './build.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const outDir = resolve(process.argv[2] || process.env.DOWNFALL_SHOTS || join(tmpdir(), 'downfall-screenshots'));
const { name: presetName, preset: presetValues } = loadPreset(process.argv[3] || process.env.DOWNFALL_GEOMETRY || undefined);
const baseUrl = pathToFileURL(OUTPUT).href;
// Address of the page with the options given, always naming the preset.
const pageUrl = (query = '') => baseUrl + '?geometry=' + presetName + (query ? '&' + query : '');
const problems = [];

function check(condition, text) {
  if (condition) console.log('ok    ' + text);
  else {
    console.log('FAIL  ' + text);
    problems.push(text);
  }
}

function plan(options, count, keepOrder) {
  const game = createGame({ geometry: presetValues, geometryName: presetName, mode: 'solo', ...options });
  return keysToTray(game, count, { keepOrder });
}

async function main() {
  if (!existsSync(OUTPUT)) throw new Error('dist/downfall.html is missing: run "npm run build" first');
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push('console error: ' + msg.text());
  });
  page.on('pageerror', (err) => problems.push('page error: ' + err.message));
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) problems.push('network request: ' + request.url());
  });

  const shot = async (name) => {
    await page.screenshot({ path: join(outDir, name + '.png') });
    console.log('shot  ' + join(outDir, name + '.png'));
  };
  const idle = () => page.waitForFunction(() => window.Downfall && window.Downfall.idle, null, { timeout: 30000 });
  const press = async (keys) => {
    for (const key of keys) await page.keyboard.press(key);
    await idle();
    // One more frame, so the panel shows the final state.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const info = () => page.evaluate(() => {
    const d = window.Downfall;
    const state = d.game.state;
    return {
      tray: state.sides[0].tray.length,
      turn: state.turnNumber,
      selected: state.selected,
      result: state.result,
      history: d.game.history.length,
      wheels: state.wheels,
      // The picture on screen must equal the engine state when nothing moves.
      viewMatches: JSON.stringify(d.view.wheels) === JSON.stringify(state.wheels)
        && JSON.stringify(d.view.sides) === JSON.stringify(state.sides.map((s) => ({ chutes: s.chutes, slots: s.slots, tray: s.tray }))),
      message: document.getElementById('message').textContent,
      startOpen: !document.getElementById('start').hidden,
      soundStarted: d.soundStarted,
      soundOn: d.soundOn,
      soundFlag: document.getElementById('flag-sound').textContent,
      played: Object.values(d.soundStats.played).reduce((a, b) => a + b, 0),
    };
  });

  // 1. Start screen.
  await page.goto(pageUrl());
  await page.waitForFunction(() => window.Downfall);
  await shot('01-start-screen');
  check(await page.evaluate((name) => window.Downfall.geometryName === name && document.querySelector('input[name="geometry"]:checked').value === name, presetName), 'the page uses the geometry preset "' + presetName + '" and ticks it on the start screen');
  check(await page.evaluate(() => !document.getElementById('start').hidden), 'the start screen is shown first');
  check(await page.evaluate(() => window.Downfall.soundStarted === false && window.Downfall.soundOn === false), 'sound is off and there is no audio context');
  check(await page.evaluate(() => document.getElementById('sound-option').checked === false), 'the Sound checkbox on the start screen is not ticked');
  // G walks through the embedded presets and comes back to the first one.
  const presetCount = await page.evaluate(() => document.querySelectorAll('input[name="geometry"]').length);
  check(presetCount >= 2, 'the start screen offers ' + presetCount + ' geometry presets');
  await page.keyboard.press('g');
  check(await page.evaluate((name) => document.querySelector('input[name="geometry"]:checked').value !== name, presetName), 'key G ticks another geometry preset');
  for (let i = 1; i < presetCount; i++) await page.keyboard.press('g');
  check(await page.evaluate((name) => document.querySelector('input[name="geometry"]:checked').value === name, presetName), 'key G comes back to "' + presetName + '"');
  await page.keyboard.press('2');
  check(await page.evaluate(() => document.querySelector('input[name="order"]:checked').value === '5-4-3-2-1'), 'key 2 picks the order 5-4-3-2-1 on the start screen');
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await idle();
  let s = await info();
  check(!s.startOpen && s.turn === 1 && s.tray === 0, 'Enter starts a solo game');
  check(!s.soundStarted && !s.soundOn, 'sound off by default: still no audio context after key presses');
  check(s.soundFlag === 'sound off', 'the key list shows "sound off"');
  check(await page.evaluate(() => window.Downfall.game.setup.startingOrder === '1-2-3-4-5' && window.Downfall.game.rules.mode === 'solo'), 'default order 1-2-3-4-5, solo mode');
  check(await page.evaluate(() => document.querySelectorAll('#board .chip').length === 10), 'ten chips are drawn (own side only)');
  check(await page.evaluate((name) => window.Downfall.game.geometryName === name, presetName), 'the game runs on the preset "' + presetName + '"');
  await shot('02-game-start');

  // 2. Debug drawing.
  await press(['d']);
  await shot('03-debug-contact-points');
  check(await page.evaluate(() => document.querySelector('#board .debug').getAttribute('visibility') === 'visible'), 'D shows the debug layer');
  await press(['d']);

  // 3. Select a wheel, refuse a second wheel in the same turn.
  await press(['3']);
  s = await info();
  check(s.selected === 3 && await page.evaluate(() => document.querySelectorAll('#board .wheel.selected').length === 1), 'key 3 selects wheel 3 and marks it');
  await press(['ArrowRight']);
  s = await info();
  const steps = presetValues.wheels.map((w) => w.keyStep);
  check(s.wheels[2] === steps[2], 'Right turns wheel 3 by its key step of ' + steps[2] + ' degrees');
  await press(['5']);
  s = await info();
  check(s.selected === 3 && /already turned/.test(s.message), 'another wheel is refused until the turn ends, with a message');
  await shot('04-wheel-selected');
  await press(['ArrowLeft', 'Enter', '5', 'ArrowRight']);
  s = await info();
  check(s.wheels[4] === steps[4] && s.turn === 2, 'Enter ends the turn, wheel 5 turns by ' + steps[4] + ' degrees');
  // Undo works by wheel move. The history is: select 3, right, left, end, select 5, right.
  await press(['z']);
  s = await info();
  check(s.history === 4 && s.turn === 2 && s.selected === null && s.wheels[4] === 0, 'Z undoes the move on wheel 5: selection and step');
  check(/Undone: wheel 5, 1 step\./.test(s.message), 'the message says what was undone');
  await press(['4', '5', 'z']);
  s = await info();
  check(s.history === 4 && s.selected === null, 'Z drops wheels that were selected and not turned');
  await press(['z']);
  s = await info();
  check(s.history === 0 && s.turn === 1 && s.wheels.every((a) => a === 0), 'a second Z undoes the whole first turn, back to the start of the game');
  await press(['z']);
  s = await info();
  check(/Nothing to undo/.test(s.message), 'undo at the start gives a message');
  await press(['y']);
  s = await info();
  check(s.history === 4 && s.turn === 2 && s.wheels[2] === 0 && s.viewMatches, 'Y redoes the first turn: selection, two steps and the end');
  await press(['y']);
  s = await info();
  check(s.history === 6 && s.selected === 5 && s.wheels[4] === 0, 'Y again redoes the selection of wheels 4 and 5');
  await press(['y']);
  s = await info();
  check(/Nothing to redo/.test(s.message), 'redo at the end gives a message');
  // Shift+Z and Shift+Y step by one single action.
  await press(['ArrowRight', 'ArrowRight', 'Shift+Z']);
  s = await info();
  check(s.history === 7 && s.selected === 5 && s.wheels[4] === steps[4] && s.viewMatches, 'Shift+Z undoes one key step only');
  await press(['Shift+Y']);
  s = await info();
  check(s.history === 8 && s.wheels[4] === 2 * steps[4] && s.viewMatches, 'Shift+Y redoes one key step');
  await press(['Control+z']);
  s = await info();
  check(s.history === 4 && s.selected === null, 'Ctrl+Z undoes the wheel move like Z');
  await press(['Control+Shift+Z']);
  s = await info();
  check(s.history === 8 && s.wheels[4] === 2 * steps[4], 'Ctrl+Shift+Z redoes the wheel move like Y');
  await press(['r']);
  s = await info();
  check(s.history === 8 && /again/.test(s.message), 'R asks once before dropping a running game');
  await press(['r']);
  s = await info();
  check(s.history === 0 && s.turn === 1, 'a second R restarts');

  // 3b. Sound: off by default, M switches it on and off.
  await press(['3', 'ArrowRight', 'ArrowLeft']);
  s = await info();
  check(!s.soundStarted && s.played === 0, 'sound off by default: turning a wheel creates no audio context and plays nothing');
  await press(['m']);
  s = await info();
  check(s.soundOn && s.soundStarted && s.soundFlag === 'sound on' && /Sound on/.test(s.message), 'M switches the sound on: the audio context is created, the key list shows "sound on"');
  await press(['ArrowRight']);
  s = await info();
  const heard = s.played;
  check(heard > 0, 'with sound on a turn step is heard (' + heard + ' sounds started)');
  await press(['m', 'ArrowLeft']);
  s = await info();
  check(!s.soundOn && s.played === heard && s.soundFlag === 'sound off', 'M again: sound off, a turn step plays nothing');
  await press(['m', 'ArrowRight']);
  s = await info();
  check(s.soundOn && s.played > heard, 'a third M: sound is back');
  // The checkbox on the start screen follows, and switches the sound too.
  await press(['Escape']);
  check(await page.evaluate(() => document.getElementById('sound-option').checked === true), 'the Sound checkbox on the start screen is ticked while sound is on');
  await shot('01b-start-screen-sound-on');
  await page.click('#sound-option');
  check(await page.evaluate(() => window.Downfall.soundOn === false), 'unticking the checkbox switches the sound off');
  await page.keyboard.press('Escape');
  // A fresh page: ticking the checkbox creates the audio context in that click.
  await page.goto(pageUrl());
  await page.waitForFunction(() => window.Downfall);
  await page.click('#sound-option');
  check(await page.evaluate(() => window.Downfall.soundOn && window.Downfall.soundStarted), 'ticking the checkbox switches the sound on and creates the audio context');
  // sound=on in the address: on, but the context waits for the first key press.
  await page.goto(pageUrl('start=1&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  s = await info();
  check(s.soundOn && !s.soundStarted && s.soundFlag === 'sound on', 'sound=on in the address: sound is on, no audio context before the first key press');
  await press(['2']);
  s = await info();
  check(s.soundStarted, 'sound=on: the audio context exists after the first key press');
  await press(['ArrowRight']);
  s = await info();
  check(s.played > 0, 'sound=on: a turn step is heard');

  // 4. Walk the first chip to the tray, animated (not in fast mode).
  const win = plan({}, 10, true);
  check(win.trayCount === 10, 'the planner finds a full standard game for this geometry (' + win.keys.length + ' key presses)');
  const firstChip = plan({}, 1, true).keys;
  // A picture of a chip on its way, in slow motion: stop at the first key that drops one.
  await page.goto(pageUrl('start=1&speed=0.05'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  let dropAt = -1;
  for (let i = 0; i < firstChip.length && dropAt < 0; i++) {
    await page.keyboard.press(firstChip[i]);
    if (await page.evaluate(() => window.Downfall.game.state.sides[0].slots[0][0] !== null)) dropAt = i;
  }
  await page.waitForFunction(() => window.Downfall.view.transit !== null && window.Downfall.view.transit.t > 0.35, null, { timeout: 30000 });
  check(await page.evaluate(() => window.Downfall.view.transit !== null), 'a chip is drawn on its way between two places (slow motion)');
  await shot('05-chip-leaving-chute');
  // Back to normal speed for the whole walk, with sound.
  await page.goto(pageUrl('start=1&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  const before = Date.now();
  await press(firstChip);
  s = await info();
  check(s.tray === 1 && s.result === null && s.viewMatches, 'the first chip was walked to the tray by key presses (' + firstChip.length + ' presses, animated, ' + (Date.now() - before) + ' ms)');
  check(/in the tray/.test(s.message), 'the message line reports the chip in the tray');
  await shot('06-first-chip-in-tray');

  // 5. Fast mode, the rest of the game, mid-game pictures, win.
  await press(['f']);
  const rest = win.keys.slice(firstChip.length);
  const half = Math.floor(rest.length / 2);
  await press(rest.slice(0, half));
  s = await info();
  check(s.viewMatches, 'the picture equals the engine state in mid-game');
  await shot('07-mid-game');
  // Go on until a chip sits on one of the three lower wheels, with the debug layer on.
  let at = half;
  const lowChip = () => page.evaluate(() => window.Downfall.game.state.sides[0].slots.slice(2).some((slots) => slots.some((id) => id !== null)));
  while (at < rest.length && !(await lowChip())) await page.keyboard.press(rest[at++]);
  await press(['d']);
  check(await lowChip(), 'a chip sits in a lower wheel');
  await shot('08-chip-in-lower-wheel-debug');
  await press(['d']);
  await press(rest.slice(at));
  s = await info();
  check(s.tray === 10 && s.result && s.result.winner === 1 && s.result.reason === 'finished', 'the full game ends with a win');
  check(await page.evaluate(() => document.querySelector('#board .banner').getAttribute('visibility') === 'visible'), 'the win banner is shown');
  await shot('09-win');
  let audio = await page.evaluate(() => window.Downfall.soundStats);
  check(audio.lastError === null, 'no sound failed to start' + (audio.lastError ? ': ' + audio.lastError : ''));
  check(audio.played.click > 0 && audio.played.tick > 0 && audio.played.tray > 0 && audio.played.win === 1, 'click, tick, tray and win sounds were started (' + JSON.stringify(audio.played) + ')');
  await press(['z']);
  s = await info();
  check(s.result === null && s.tray < 10 && s.selected === null && s.viewMatches, 'undo steps back out of a finished game: the whole last move');
  check(await page.evaluate(() => document.querySelector('#board .banner').getAttribute('visibility') === 'hidden'), 'the banner is gone after undo');

  // 6. Loss: reverse order, the first chip to arrive is a 5.
  await page.goto(pageUrl('order=54321&start=1&fast=1&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  const lose = plan({ startingOrder: '5-4-3-2-1' }, 1, false).keys;
  await press(lose);
  s = await info();
  check(s.result && s.result.loser === 1 && s.result.reason === 'wrong_order', 'order 5-4-3-2-1: a 5 in the tray first loses the game');
  await shot('10-loss');
  audio = await page.evaluate(() => window.Downfall.soundStats);
  check(audio.lastError === null && audio.played.lose === 1 && !audio.played.win, 'the lose sound was started, once');
  // One action back (Shift+Z): the wheel stays selected.
  await press(['Shift+Z', 'm']);
  const clicks = audio.played.click;
  await press(['ArrowLeft']);
  audio = await page.evaluate(() => window.Downfall.soundStats);
  check(audio.played.click === clicks, 'M switches the sound off: a turn makes no sound');
  // Sound on again, and two steps forward: the same chip falls out of order again.
  await press(['m', 'ArrowRight', 'ArrowRight']);
  audio = await page.evaluate(() => window.Downfall.soundStats);
  check(audio.played.click > clicks && audio.played.lose === 2, 'M again: sound is back');
  await press(['ArrowRight']);
  s = await info();
  check(/game is over/.test(s.message), 'keys after the end are refused with a message');

  // 7. Third starting order and the beginner variant from the query string.
  await page.goto(pageUrl('order=mixed&variant=beginner&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  check(await page.evaluate(() => window.Downfall.game.setup.startingOrder === '5-5-3-3-1/4-4-2-2-1' && window.Downfall.game.rules.variant === 'beginner'), 'query string picks the third order and the beginner variant');
  await press(['1']);
  await shot('11-mixed-order');

  // 8. Locked wheel (developer view with two players, the only place a lock exists so far).
  const lockInfo = () => page.evaluate(() => {
    const wheels = [...document.querySelectorAll('#board .wheel')];
    const locked = wheels.map((w, i) => (w.classList.contains('locked') ? i + 1 : 0)).filter((id) => id > 0);
    const style = (node, name) => (node ? window.getComputedStyle(node)[name] : null);
    const first = wheels.find((w) => w.classList.contains('locked'));
    const free = wheels.find((w) => !w.classList.contains('locked'));
    return {
      locked,
      current: window.Downfall.game.currentPlayer,
      lastTurn: window.Downfall.game.state.lastTurn,
      panel: document.getElementById('status-locked').textContent,
      hatch: document.querySelectorAll('#board pattern').length,
      padlock: first ? style(first.querySelector('.lock-body'), 'visibility') : null,
      veil: first ? style(first.querySelector('.lock-veil'), 'visibility') : null,
      lockedFill: first ? style(first.querySelector('.wheel-disc'), 'fill') : null,
      freeFill: style(free.querySelector('.wheel-disc'), 'fill'),
      freePadlock: style(free.querySelector('.lock-body'), 'visibility'),
    };
  });
  const isGrey = (fill) => {
    const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(fill || '');
    return m !== null && Math.max(m[1], m[2], m[3]) - Math.min(m[1], m[2], m[3]) <= 12;
  };
  await page.goto(pageUrl('dev=two_player&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  let lock = await lockInfo();
  check(lock.locked.length === 0, 'two players: no wheel is locked before the first turn');
  await press(['4', 'ArrowRight', 'ArrowLeft', 'Enter']);
  lock = await lockInfo();
  check(lock.current === 2 && lock.lastTurn.player === 1 && lock.lastTurn.wheel === 4 && lock.locked.join() === '4' && lock.panel === '4', 'player 1 turned wheel 4: for player 2 wheel 4 and no other is locked');
  check(lock.hatch === 0 && isGrey(lock.lockedFill) && !isGrey(lock.freeFill) && lock.veil === 'visible', 'the locked wheel is plain grey, without hatching (' + lock.lockedFill + ', other wheels ' + lock.freeFill + ')');
  check(lock.padlock === 'visible' && lock.freePadlock === 'hidden', 'the padlock is shown on the locked wheel only');
  await press(['4']);
  s = await info();
  check(/Wheel 4 is locked/.test(s.message) && /other player has just turned it/.test(s.message) && s.selected === null, 'key 4 is refused and the message line says why: "' + s.message + '"');
  await shot('12-locked-wheel-dev-view');
  await press(['2', 'ArrowRight', 'ArrowLeft', 'Enter']);
  lock = await lockInfo();
  check(lock.current === 1 && lock.locked.join() === '2', 'player 2 turned wheel 2: for player 1 wheel 2 is locked and wheel 4 is free again');
  await press(['z']);
  lock = await lockInfo();
  check(lock.current === 2 && lock.locked.join() === '4', 'undo of that move: player 2 is to move and wheel 4 is locked again');
  await shot('12a-locked-wheel-player-2-side');

  // The same with wheel 5, and then the exception: the last chip of the
  // player to move sits in wheel 5, so wheel 5 is not locked.
  await page.goto(pageUrl('dev=two_player&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await press(['5', 'ArrowRight', 'ArrowLeft', 'Enter']);
  lock = await lockInfo();
  check(lock.locked.join() === '5', 'player 1 turned wheel 5: wheel 5 is locked for player 2');
  // Check set-up only: the engine state is edited so that player 2 has nine
  // chips in the tray, in order, and the last one in a slot of wheel 5.
  const lastChipInWheel5 = (game, slot) => {
    const side = game.state.sides[1];
    const ids = Object.values(game.chips).filter((c) => c.owner === 2).sort((a, b) => a.colour - b.colour || a.number - b.number).map((c) => c.id);
    side.chutes.left = [];
    side.chutes.right = [];
    side.slots = side.slots.map((slots) => slots.map(() => null));
    side.tray = ids.slice(0, 9);
    side.slots[4][slot] = ids[9];
  };
  // Find, with the engine, a slot that keeps the chip while wheel 5 is moved one step and back.
  let keepSlot = -1;
  for (let slot = 0; slot < 5 && keepSlot < 0; slot++) {
    const trial = createGame({ geometry: presetValues, geometryName: presetName });
    lastChipInWheel5(trial, slot);
    trial.selectWheel(5);
    trial.turn('right');
    trial.turn('left');
    trial.endTurn();
    if (!trial.isOver && trial.state.sides[1].slots[4][slot] !== null && trial.legalWheels().includes(5)) keepSlot = slot;
  }
  check(keepSlot >= 0, 'the engine has a position for the wheel 5 exception (slot ' + (keepSlot + 1) + ')');
  await page.goto(pageUrl('dev=two_player&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await page.evaluate('(' + lastChipInWheel5.toString() + ')(window.Downfall.game, ' + keepSlot + ')');
  // A selection and its undo make the picture follow the edited state.
  await press(['1', 'z', '5', 'ArrowRight', 'ArrowLeft', 'Enter']);
  lock = await lockInfo();
  s = await info();
  check(lock.current === 2 && lock.lastTurn.wheel === 5 && lock.lastTurn.player === 1, 'exception set-up: player 1 has just turned wheel 5, player 2 is to move');
  check(await page.evaluate(() => window.Downfall.game.state.sides[1].tray.length === 9 && window.Downfall.game.state.sides[1].slots[4].filter((id) => id !== null).length === 1), 'exception set-up: the last chip of player 2 is in wheel 5');
  check(lock.locked.length === 0 && lock.panel === 'none' && lock.freePadlock === 'hidden', 'exception: wheel 5 is not locked and not greyed out');
  await press(['5']);
  s = await info();
  check(s.selected === 5 && /Wheel 5 selected/.test(s.message), 'exception: player 2 can select wheel 5');
  await shot('12b-wheel-5-exception-not-locked');

  // 9. Other window sizes.
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.goto(pageUrl('start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await press(['2']);
  await shot('13-small-window');
  await page.setViewportSize({ width: 700, height: 900 });
  await press(['ArrowRight']);
  await shot('14-narrow-window');

  // 10. An unknown preset name in the address falls back to the default of the build.
  await page.goto(baseUrl + '?geometry=no_such_preset&start=1&fast=1');
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  check(await page.evaluate(() => window.Downfall.geometryName === JSON.parse(document.getElementById('geometry').textContent).default), 'an unknown preset name falls back to the default preset');

  await browser.close();
  if (problems.length > 0) {
    console.log('\n' + problems.length + ' problem(s):');
    for (const p of problems) console.log('  ' + p);
    process.exit(1);
  }
  console.log('\nall checks passed for preset "' + presetName + '", no console errors, screenshots in ' + outDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
