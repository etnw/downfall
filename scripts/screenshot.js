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
import { resolveFirstPlayer } from '../src/ui/settings.js';
import { CHIP_STYLES } from '../src/ui/render.js';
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

  // 3a. A held arrow key keeps turning the wheel. The key steps are small, so
  // players hold Left or Right. A second keyboard.down on a key that is
  // already down sends a keydown with repeat true, as the auto-repeat of a
  // real keyboard does. The repeats come 33 ms apart, about 30 per second.
  await press(['3']);
  await page.evaluate(() => {
    window.heldKeys = [];
    window.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') window.heldKeys.push(e.repeat); });
  });
  const repeats = 12;
  await page.keyboard.down('ArrowRight');
  for (let i = 0; i < repeats; i++) {
    await page.waitForTimeout(33);
    await page.keyboard.down('ArrowRight');
  }
  // The engine applies every key at once: read it before the picture has caught up.
  const heldAngle = await page.evaluate(() => window.Downfall.game.state.wheels[2]);
  await page.keyboard.up('ArrowRight');
  const released = Date.now();
  await idle();
  const catchUp = Date.now() - released;
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const heldKeys = await page.evaluate(() => window.heldKeys);
  check(heldKeys.length === repeats + 1 && heldKeys[0] === false && heldKeys.slice(1).every((r) => r === true), 'holding Right sends one keydown and ' + repeats + ' auto-repeat keydowns');
  s = await info();
  const heldTurn = (repeats + 1) * steps[2];
  check(heldAngle === heldTurn && s.wheels[2] === heldTurn && s.history === 1 + repeats + 1, 'holding Right turns wheel 3 by ' + (repeats + 1) + ' steps of ' + steps[2] + ' degrees (' + heldTurn + ' degrees)');
  check(s.viewMatches && catchUp < 1000, 'the picture catches up with the held key (' + catchUp + ' ms after the key is released)');
  // Held keys that are not turns or undo do nothing: Enter held ends one turn only.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await idle();
  s = await info();
  check(s.turn === 2 && s.history === 1 + repeats + 2, 'a held Enter ends the turn once');
  await press(['r', 'r']);
  s = await info();
  check(s.history === 0 && s.turn === 1, 'restart after the held key check');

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

  // 8. Two players side by side. Both boards are on screen, player 1 left.
  const duoInfo = () => page.evaluate(() => {
    const d = window.Downfall;
    const state = d.game.state;
    const rect = (node) => {
      const r = node.getBoundingClientRect();
      return { x: r.left, y: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const views = [...document.querySelectorAll('#duo .board-view')];
    const lockedOn = (view) => [...view.querySelectorAll('.wheel')].map((w, i) => (w.classList.contains('locked') ? i + 1 : 0)).filter((id) => id > 0);
    const selectedOn = (view) => [...view.querySelectorAll('.wheel')].map((w, i) => (w.classList.contains('selected') ? i + 1 : 0)).filter((id) => id > 0);
    return {
      current: state.current,
      lastTurn: state.lastTurn,
      selected: state.selected,
      duoShown: !document.getElementById('duo').hidden && document.getElementById('game').hidden,
      players: views.map((v) => Number(v.getAttribute('data-player'))),
      active: views.filter((v) => v.classList.contains('active')).map((v) => Number(v.getAttribute('data-player'))),
      waiting: views.filter((v) => v.classList.contains('waiting')).map((v) => Number(v.getAttribute('data-player'))),
      badges: views.map((v) => v.querySelector('.board-badge').textContent),
      trays: views.map((v) => v.querySelector('.board-tray').textContent),
      chips: views.map((v) => v.querySelectorAll('.chip').length),
      locked: views.map(lockedOn),
      selectedOn: views.map(selectedOn),
      bodyOpacity: views.map((v) => Number(window.getComputedStyle(v.querySelector('.board-body')).opacity)),
      rects: views.map(rect),
      pictures: views.map((v) => rect(v.querySelector('.board-svg'))),
      top: rect(document.getElementById('duo-top')),
      bottom: rect(document.getElementById('duo-bottom')),
      window: { width: window.innerWidth, height: window.innerHeight },
      scrolls: document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1,
      orientation: d.layout ? d.layout.orientation : null,
      banner: document.getElementById('duo-turn-banner').textContent,
      lockedText: document.getElementById('duo-locked').textContent,
      message: document.getElementById('duo-message').textContent,
      keysShown: window.getComputedStyle(document.getElementById('duo-keys')).visibility === 'visible',
      keys: document.getElementById('duo-keys').textContent,
      log: [...document.querySelectorAll('#duo-log li')].map((li) => li.textContent),
      notice: document.getElementById('duo-notice').hidden ? null : document.getElementById('duo-notice').textContent,
      result: document.getElementById('duo-result').hidden ? null : document.getElementById('duo-result-title').textContent + ' / ' + document.getElementById('duo-result-reason').textContent,
      helpOpen: !document.getElementById('help').hidden,
      startOpen: !document.getElementById('start').hidden,
      route: d.lastRoute,
      actionPlayers: d.game.history.map((entry) => entry.action.player + ':' + entry.action.type),
      viewMatches: JSON.stringify(d.view.wheels) === JSON.stringify(state.wheels)
        && JSON.stringify(d.view.sides) === JSON.stringify(state.sides.map((s) => ({ chutes: s.chutes, slots: s.slots, tray: s.tray }))),
    };
  });
  // The two boards are inside the window, between the bars, and do not overlap.
  const checkLayout = (d, label) => {
    const [one, two] = d.rects;
    const inside = d.rects.every((r) => r.x >= 0 && r.right <= d.window.width + 0.5 && r.y >= d.top.bottom - 0.5 && r.bottom <= d.bottom.y + 0.5);
    check(inside && !d.scrolls, label + ': both boards lie between the top bar and the bottom bar, nothing scrolls');
    const apart = d.orientation === 'row' ? one.right <= two.x : one.bottom <= two.y;
    check(apart && Math.abs(one.width - two.width) < 1 && Math.abs(one.height - two.height) < 1, label + ': the boards do not overlap and have the same size (' + Math.round(one.width) + ' x ' + Math.round(one.height) + ', ' + d.orientation + ')');
    if (d.orientation === 'row') check(one.right <= d.window.width / 2 && two.x >= d.window.width / 2, label + ': player 1 is in the left half, player 2 in the right half');
    check(d.bottom.bottom <= d.window.height + 0.5 && d.top.height + d.bottom.height < d.window.height * (d.window.width >= 1000 ? 0.25 : 0.32), label + ': the bars take ' + Math.round(d.top.height + d.bottom.height) + ' of ' + d.window.height + ' pixels of height');
  };

  // 8a. Start screen: the mode list and the options for two players.
  await page.goto(pageUrl('mode=side_by_side'));
  await page.waitForFunction(() => window.Downfall);
  const startInfo = await page.evaluate(() => ({
    modes: [...document.querySelectorAll('input[name="mode"]')].map((input) => ({ value: input.value, disabled: input.disabled, checked: input.checked, text: input.parentNode.textContent.trim() })),
    first: document.querySelector('input[name="first"]:checked').value,
    three: document.getElementById('three-option').checked,
    penalty: document.getElementById('penalty-option').checked,
    twoDisabled: document.getElementById('two-player-fieldset').disabled,
    sound: document.getElementById('sound-option').checked,
  }));
  check(startInfo.modes.map((m) => m.value).join() === 'solo,side_by_side,hot_seat,computer', 'the start screen lists four modes');
  check(startInfo.modes.filter((m) => m.checked).map((m) => m.value).join() === 'side_by_side', 'mode=side_by_side in the address ticks "Two players, side by side"');
  // Changed with phase 5: the mode with a hidden side is built, only the computer opponent is still disabled.
  check(startInfo.modes.filter((m) => m.disabled).map((m) => m.value).join() === 'computer' && startInfo.modes.filter((m) => m.disabled).every((m) => /not built yet/.test(m.text)), 'the computer opponent is shown, disabled, labelled "not built yet"');
  check(startInfo.first === '1' && !startInfo.three && !startInfo.penalty && !startInfo.twoDisabled && !startInfo.sound, 'two players: player 1 starts, three-in-a-row limit, classic penalty and sound are off by default');
  await shot('20-duo-start-screen');
  // Changed with phase 5: P now also stops at the mode with a hidden side.
  check(await page.evaluate(() => document.getElementById('analysis-option').disabled && !document.getElementById('analysis-option').checked), 'side by side: the option for full undo is greyed out');
  await page.keyboard.press('p');
  check(await page.evaluate(() => document.querySelector('input[name="mode"]:checked').value === 'hot_seat' && !document.getElementById('two-player-fieldset').disabled && !document.getElementById('analysis-option').disabled), 'key P ticks two players with one hidden: the options for two players stay, full undo can be ticked');
  await page.keyboard.press('p');
  check(await page.evaluate(() => document.querySelector('input[name="mode"]:checked').value === 'solo' && document.getElementById('two-player-fieldset').disabled), 'key P again ticks solo practice, which greys out the options for two players');
  await page.keyboard.press('p');
  check(await page.evaluate(() => document.querySelector('input[name="mode"]:checked').value === 'side_by_side' && !document.getElementById('two-player-fieldset').disabled), 'key P again ticks two players side by side (the mode that is not built is skipped)');
  // Typing a seed does not trigger the number shortcuts of the start screen.
  await page.click('#seed-option');
  await page.keyboard.type('2');
  check(await page.evaluate(() => document.getElementById('seed-option').value === '2' && document.querySelector('input[name="order"]:checked').value === '1-2-3-4-5'), 'a digit typed in the seed field is not taken as a shortcut');
  await page.keyboard.press('Backspace');
  await page.click('input[name="first"][value="2"]');
  await page.keyboard.press('Enter');
  await idle();
  let d = await duoInfo();
  check(!d.startOpen && d.duoShown && d.players.join() === '1,2', 'Enter starts the game: two boards, player 1 first in the page');
  check(d.current === 2 && d.active.join() === '2' && d.waiting.join() === '1' && d.banner === 'Player 2 to move', 'player 2 was chosen to start: board 2 is the active one, the banner says "Player 2 to move"');
  check(await page.evaluate(() => window.Downfall.game.exportLog().setup.firstPlayer === 2 && window.Downfall.game.exportLog().setup.mode === 'two_player'), 'the exported log stores that player 2 started');
  await shot('21-duo-game-start-player-2-starts');

  // 8b. A game from the address: layout, highlight, key hints.
  await page.goto(pageUrl('mode=side_by_side&start=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await idle();
  d = await duoInfo();
  checkLayout(d, '1280x800');
  check(d.chips.join() === '10,10', 'each board shows the ten chips of its own player and no others');
  check(d.active.join() === '1' && d.badges.join() === 'to move,waiting' && d.banner === 'Player 1 to move', 'player 1 is to move: banner, and the badges "to move" and "waiting" on the boards');
  check(d.bodyOpacity[0] === 1 && d.bodyOpacity[1] < 1 && d.bodyOpacity[1] >= 0.6, 'the waiting board is slightly dimmed (opacity ' + d.bodyOpacity[1] + '), the active one is not');
  check(d.keysShown && /1 to 5/.test(d.keys) && /Enter/.test(d.keys) && /Player 1 starts/.test(d.message), 'the key hints are shown and the message names the player who starts');
  check(d.locked.join('|') === '|' && d.lockedText === 'none', 'no wheel is locked before the first turn');
  check(await page.evaluate(() => new Set([...document.querySelectorAll('[id]')].map((n) => n.id)).size === document.querySelectorAll('[id]').length), 'no element id is used twice in the page (two boards, one document)');
  await shot('22-duo-game-start-1280x800');

  // 8c. Coupling. Found with the engine: key steps of player 1 on wheel 1 that
  // make a chip of player 2 change place.
  let coupled = null;
  for (const direction of ['right', 'left']) {
    const trial = createGame({ geometry: presetValues, geometryName: presetName });
    trial.selectWheel(1);
    for (let n = 1; n <= 40 && coupled === null; n++) {
      const r = trial.turn(direction);
      if (trial.isOver) break;
      if (r.events.some((e) => e.type === 'chip_moved' && e.side === 2)) coupled = { direction, steps: n };
    }
    if (coupled !== null) break;
  }
  check(coupled !== null, 'the engine has a turn of player 1 on wheel 1 that moves a chip of player 2' + (coupled ? ' (' + coupled.steps + ' steps ' + coupled.direction + ')' : ''));
  const arrow = coupled.direction === 'right' ? 'ArrowRight' : 'ArrowLeft';
  await page.goto(pageUrl('mode=side_by_side&start=1&speed=0.08'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await page.keyboard.press('1');
  // Two frames, so that the picture has followed the key.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  d = await duoInfo();
  check(d.selectedOn.join('|') === '1|1' && /Player 1: wheel 1 selected/.test(d.message), 'key 1 selects wheel 1 for player 1: it is marked on both boards, the wheel is shared');
  for (let i = 0; i < coupled.steps; i++) await page.keyboard.press(arrow);
  // In the middle of the animation: the same wheel turns on both boards, mirrored.
  const turning = await page.evaluate(() => new Promise((done) => {
    const angle = (player) => {
      const rot = document.querySelector('.board-view[data-player="' + player + '"] .wheel g g');
      const m = /rotate\(([-\d.]+)/.exec(rot.getAttribute('transform') || '');
      return m ? Number(m[1]) : null;
    };
    const samples = [];
    const tick = () => {
      const a = angle(1);
      const b = angle(2);
      if (a !== null && a !== 0) samples.push([a, b]);
      if (samples.length >= 6) done(samples);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  check(turning.every(([a, b]) => Math.abs(((a + b) % 360 + 360) % 360) < 0.02 || Math.abs((a + b) - 360) < 0.02), 'while wheel 1 turns, both boards show it at the same moment, mirrored (' + turning.slice(0, 3).map((s) => s.join(' and ')).join(', ') + ')');
  check(new Set(turning.map((s) => s[0])).size > 1, 'the wheel is moving in these frames (animation, not a jump)');
  await page.waitForFunction(() => window.Downfall.view.transit !== null && window.Downfall.view.transit.side === 2 && window.Downfall.view.transit.t > 0.5, null, { timeout: 60000 });
  d = await duoInfo();
  check(d.current === 1 && d.active.join() === '1', 'player 1 is turning, and a chip of player 2 is on its way on the other board');
  await shot('23-duo-coupled-chip-moving-on-other-board');
  await page.evaluate(() => window.Downfall.act({ type: 'fast' }));
  await idle();
  d = await duoInfo();
  check(d.viewMatches && d.log.some((line) => /player 2: (green|white) \d from/.test(line)), 'the log names the player whose chip moved: ' + JSON.stringify(d.log));

  // 8d. Alternating turns with a locked wheel. One keyboard, one set of keys.
  await page.goto(pageUrl('mode=side_by_side&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  const lockLook = () => page.evaluate(() => {
    const wheels = [...document.querySelectorAll('.board-view.active .wheel')];
    const style = (node, name) => (node ? window.getComputedStyle(node)[name] : null);
    const first = wheels.find((w) => w.classList.contains('locked'));
    const free = wheels.find((w) => !w.classList.contains('locked'));
    return {
      hatch: document.querySelectorAll('#duo pattern').length,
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
  await press(['4', 'ArrowRight', 'ArrowLeft']);
  d = await duoInfo();
  check(d.current === 1 && d.route.scope === 'player' && d.route.player === 1, 'the keys of a move are routed to player 1, the player to move');
  await press(['Enter']);
  d = await duoInfo();
  check(d.current === 2 && d.active.join() === '2' && d.waiting.join() === '1' && d.banner === 'Player 2 to move' && d.badges.join() === 'waiting,to move', 'Enter passes the move: the roles switch, board 2 is active, board 1 waits');
  check(d.lastTurn.player === 1 && d.lastTurn.wheel === 4 && d.locked.join('|') === '4|4' && d.lockedText === '4', 'player 1 turned wheel 4: wheel 4 and no other is locked for player 2, greyed out on both boards');
  let look = await lockLook();
  check(look.hatch === 0 && isGrey(look.lockedFill) && !isGrey(look.freeFill) && look.veil === 'visible', 'the locked wheel is plain grey, without hatching (' + look.lockedFill + ', other wheels ' + look.freeFill + ')');
  check(look.padlock === 'visible' && look.freePadlock === 'hidden', 'the padlock is shown on the locked wheel only');
  await press(['4']);
  d = await duoInfo();
  check(d.selected === null && /Wheel 4 is locked/.test(d.message) && /player 1 has just turned it/.test(d.message) && /Player 2, choose another wheel/.test(d.message), 'key 4 is refused and the message says why: "' + d.message + '"');
  await shot('24-duo-locked-wheel-player-2-to-move');
  await press(['2', 'ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  check(d.current === 1 && d.active.join() === '1' && d.locked.join('|') === '2|2', 'player 2 turned wheel 2: player 1 is to move, wheel 2 is locked and wheel 4 is free again');
  await press(['3', 'ArrowLeft']);
  await shot('25-duo-player-1-turning-wheel-3');
  await press(['ArrowRight', 'Enter', '5', 'ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  // By construction there is one set of keys and no way to name a player: every
  // recorded action belongs to the player who was to move at that moment.
  let expectedPlayer = 1;
  let allByMover = true;
  for (const entry of d.actionPlayers) {
    const [player, type] = entry.split(':');
    if (Number(player) !== expectedPlayer) allByMover = false;
    if (type === 'end') expectedPlayer = expectedPlayer === 1 ? 2 : 1;
  }
  check(allByMover && d.actionPlayers.length === 16 && d.current === 1, 'four turns, 16 key presses: every action was recorded for the player to move, and each Enter switched the player (' + d.actionPlayers.filter((a) => /end/.test(a)).join(' ') + ')');
  // Even an action that names the other player is carried out for the player to move.
  await page.evaluate(() => window.Downfall.act({ type: 'select', wheel: 1, player: 2 }));
  d = await duoInfo();
  check(d.actionPlayers[d.actionPlayers.length - 1] === '1:select' && d.route.player === 1, 'an action cannot name a player: a selection asked "for player 2" is player 1\'s, who is to move');
  check(await page.evaluate(() => document.querySelectorAll('#duo input, #duo button, #duo select, #duo textarea').length === 0), 'the game page has no second control set: no input element at all, only the one keyboard');
  // Undo by wheel move goes back across the players.
  await press(['z', 'z']);
  d = await duoInfo();
  check(d.current === 2 && d.active.join() === '2' && d.locked.join('|') === '3|3' && d.viewMatches, 'Z twice: back to player 2 to move, with wheel 3 locked again');
  await press(['y']);
  d = await duoInfo();
  check(d.current === 1 && d.locked.join('|') === '5|5' && d.viewMatches, 'Y redoes the turn of player 2');

  // 8e. Help overlay.
  await press(['h']);
  d = await duoInfo();
  check(d.helpOpen && await page.evaluate(() => document.querySelectorAll('#help-hints tr').length >= 12 && /now player 1/.test(document.getElementById('help-who').textContent) && /Two players side by side/.test(document.getElementById('help-setup').textContent)), 'H opens the key list, which says whose keys they are now and lists the settings of the game');
  await shot('26-duo-help-overlay');
  const before8e = d.actionPlayers.length;
  await press(['2', 'ArrowRight', 'Enter', 'r']);
  d = await duoInfo();
  check(d.helpOpen && d.actionPlayers.length === before8e, 'while the key list is open the game takes no key');
  await press(['Escape']);
  d = await duoInfo();
  check(!d.helpOpen && !d.startOpen, 'Esc closes the key list and does not leave the game');
  await page.keyboard.press('?');
  check(await page.evaluate(() => !document.getElementById('help').hidden), 'the question mark opens the key list too');
  await page.keyboard.press('?');
  check(await page.evaluate(() => document.getElementById('help').hidden), 'and closes it');

  // 8f. A reusable board with a visible flag (used by the mode with a hidden
  // side). Changed with phase 5: a board that is switched off is not hidden by
  // a style any more, its drawing and its tray count are taken out of the page.
  await page.evaluate(() => window.Downfall.boards[1].setVisible(false));
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  check(await page.evaluate(() => {
    const view = document.querySelector('.board-view[data-player="2"]');
    return window.Downfall.boards[1].visible === false && window.Downfall.boards[0].visible === true
      && view.querySelector('.board-svg').childNodes.length === 0 && view.querySelectorAll('.chip, .legend-chip').length === 0 && !view.querySelector('.board-cover').hidden
      && view.querySelector('.board-tray').textContent === 'Tray hidden';
  }), 'check of the code structure only: a single board can be switched off, and then holds no drawing (not used by this mode)');
  await shot('27-check-board-visible-flag-off');
  await page.evaluate(() => window.Downfall.boards[1].setVisible(true));
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  check(await page.evaluate(() => document.querySelectorAll('.board-view[data-player="2"] .chip').length === 10 && /Tray \d+ of 10/.test(document.querySelector('.board-view[data-player="2"] .board-tray').textContent)), 'switched on again, the board is drawn afresh with its ten chips');

  // 8g. Loss by wrong order, forced by the other player. Check set-up: the
  // engine state is edited from this script. Player 1 has blue 1 in the tray
  // and blue 3 in a slot of wheel 5. Player 2 is to move and turns wheel 5.
  const chipThreeInWheel5 = (game, slot) => {
    const side = game.state.sides[0];
    for (const chute of ['left', 'right']) side.chutes[chute] = side.chutes[chute].filter((id) => id !== 'p1c1n1' && id !== 'p1c1n3');
    side.slots = side.slots.map((slots) => slots.map((id) => (id === 'p1c1n1' || id === 'p1c1n3' ? null : id)));
    side.tray = ['p1c1n1'];
    side.slots[4][slot] = 'p1c1n3';
  };
  let forced = null;
  for (let slot = 0; slot < 5 && forced === null; slot++) {
    for (const direction of ['right', 'left']) {
      const trial = createGame({ geometry: presetValues, geometryName: presetName, firstPlayer: 2 });
      chipThreeInWheel5(trial, slot);
      trial.selectWheel(5);
      let n = 0;
      while (!trial.isOver && n < 40) {
        trial.turn(direction);
        n += 1;
      }
      // At least three steps, so that the picture shows the wheel turning first.
      if (trial.isOver && n >= 3 && trial.result.winner === 2 && trial.result.reason === 'wrong_order' && forced === null) forced = { slot, direction, steps: n };
    }
  }
  check(forced !== null, 'the engine has a position in which player 2 forces a chip of player 1 out of order' + (forced ? ' (slot ' + (forced.slot + 1) + ', ' + forced.steps + ' steps ' + forced.direction + ')' : ''));
  await page.goto(pageUrl('mode=side_by_side&first=2&start=1&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await page.evaluate('(' + chipThreeInWheel5.toString() + ')(window.Downfall.game, ' + forced.slot + ')');
  // A selection and its undo make the picture follow the edited state.
  await press(['1', 'z']);
  d = await duoInfo();
  check(d.current === 2 && d.trays.join() === 'Tray 1 of 10,Tray 0 of 10' && d.viewMatches, 'loss set-up: player 2 is to move, player 1 has one chip in the tray');
  const setUpRects = d.rects;
  await press(['5', ...new Array(forced.steps).fill(forced.direction === 'right' ? 'ArrowRight' : 'ArrowLeft')]);
  d = await duoInfo();
  s = await info();
  check(s.result && s.result.winner === 2 && s.result.loser === 1 && s.result.reason === 'wrong_order', 'player 2 turned wheel 5 and player 1\'s chip 3 fell into the tray after chip 1: the game is over');
  check(d.result === "Player 2 wins / Player 1's blue chip 3 reached the tray before blue chip 2.", 'the banner over both boards says who won and why: "' + d.result + '"');
  check(d.banner === 'Game over: player 2 wins' && d.badges.join() === 'lost,winner' && !d.keysShown && d.active.length === 0, 'the top banner and the badges on the boards name the winner');
  const resultBox = await page.evaluate(() => {
    const r = document.getElementById('duo-result').getBoundingClientRect();
    const stage = document.getElementById('duo-stage').getBoundingClientRect();
    return { centre: (r.left + r.right) / 2, stageCentre: (stage.left + stage.right) / 2, left: r.left, right: r.right };
  });
  check(Math.abs(resultBox.centre - resultBox.stageCentre) < 2 && resultBox.left < d.rects[0].right && resultBox.right > d.rects[1].x, 'the banner is centred over both boards');
  audio = await page.evaluate(() => window.Downfall.soundStats);
  check(audio.lastError === null && audio.played.lose === 1 && !audio.played.win && audio.played.click > 0 && audio.played.tray === 1, 'two players use the same sounds: clicks, the tray, and the lose tune once (' + JSON.stringify(audio.played) + ')');
  check(JSON.stringify(d.rects) === JSON.stringify(setUpRects), 'the boards keep their place and size when the game ends');
  await shot('28-duo-loss-wrong-order');
  await press(['ArrowRight']);
  d = await duoInfo();
  check(/game is over/.test(d.message), 'keys after the end are refused with a message');
  await press(['z']);
  d = await duoInfo();
  check(d.result === null && d.current === 2 && d.active.join() === '2' && d.viewMatches, 'Z steps back out of the finished game: the banner is gone, player 2 is to move again');

  // 8h. The wheel 5 exception: the last chip of the player to move sits in
  // wheel 5, so wheel 5 is not locked. Check set-up: the engine state is edited
  // so that player 2 has nine chips in the tray, in order, and the last one in wheel 5.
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
  // dev=two_player is the old name of the mode and still works.
  await page.goto(pageUrl('dev=two_player&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  check(await page.evaluate(() => window.Downfall.settings.mode === 'side_by_side' && !document.getElementById('duo').hidden), 'dev=two_player in the address is an alias of mode=side_by_side');
  await press(['5', 'ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  check(d.locked.join('|') === '5|5', 'player 1 turned wheel 5: wheel 5 is locked for player 2');
  await page.goto(pageUrl('mode=side_by_side&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await page.evaluate('(' + lastChipInWheel5.toString() + ')(window.Downfall.game, ' + keepSlot + ')');
  await press(['1', 'z', '5', 'ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  check(d.current === 2 && d.lastTurn.wheel === 5 && d.lastTurn.player === 1, 'exception set-up: player 1 has just turned wheel 5, player 2 is to move');
  check(d.trays[1] === 'Tray 9 of 10' && await page.evaluate(() => window.Downfall.game.state.sides[1].slots[4].filter((id) => id !== null).length === 1), 'exception set-up: the last chip of player 2 is in wheel 5');
  look = await lockLook();
  check(d.locked.join('|') === '|' && d.lockedText === 'none' && look.freePadlock === 'hidden', 'exception: wheel 5 is not locked and not greyed out');
  await press(['5']);
  d = await duoInfo();
  check(d.selected === 5 && /Player 2: wheel 5 selected/.test(d.message), 'exception: player 2 can select wheel 5');
  await shot('29-duo-wheel-5-exception-not-locked');

  // 8i. Optional rules from the address: classic penalty and three in a row.
  await page.goto(pageUrl('mode=side_by_side&start=1&fast=1&penalty=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  check(await page.evaluate(() => window.Downfall.game.rules.classicPenalty === true && window.Downfall.game.rules.threeInARowLimit === false), 'penalty=1 in the address switches the classic penalty on');
  await press(['4', 'ArrowRight', 'ArrowLeft', 'Enter', '4']);
  d = await duoInfo();
  check(d.selected === 4 && /classic penalty/.test(d.message) && /miss your next turn/.test(d.message), 'classic penalty: the wheel player 1 just turned can be selected, with a warning: "' + d.message + '"');
  await press(['ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  check(d.current === 1 && d.notice !== null && /Player 2 turned wheel 4, which player 1 had just turned/.test(d.notice) && /player 2 misses the next turn/.test(d.notice), 'classic penalty: a notice across the boards says that player 2 will miss a turn');
  await shot('30-duo-classic-penalty-announced');
  await press(['3', 'ArrowRight', 'ArrowLeft', 'Enter']);
  d = await duoInfo();
  check(d.current === 1 && d.active.join() === '1' && d.banner === 'Player 1 to move', 'classic penalty: after player 1\'s turn player 2 is skipped, player 1 moves again');
  check(d.notice === 'Player 2 misses this turn (classic penalty). Player 1 moves again.' && d.message === d.notice && d.log.some((line) => /misses this turn/.test(line)), 'classic penalty: the missed turn is said across the boards, in the message line and in the log');
  await shot('31-duo-classic-penalty-turn-missed');
  await press(['2']);
  d = await duoInfo();
  check(d.notice === null && d.selected === 2, 'the notice goes away with the next move');

  await page.goto(pageUrl('mode=side_by_side&start=1&fast=1&three=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  // Player 1 turns wheel 1 three turns in a row, player 2 alternates between 2 and 3.
  await press(['1', 'ArrowRight', 'ArrowLeft', 'Enter', '2', 'ArrowRight', 'ArrowLeft', 'Enter']);
  await press(['1', 'ArrowRight', 'ArrowLeft', 'Enter', '3', 'ArrowRight', 'ArrowLeft', 'Enter']);
  await press(['1', 'ArrowRight', 'ArrowLeft', 'Enter', '2', 'ArrowRight', 'ArrowLeft', 'Enter', '1']);
  d = await duoInfo();
  check(d.current === 1 && d.selected === null && d.locked[0].includes(1) && /three turns in a row/.test(d.message), 'three=1: after three turns in a row on wheel 1, player 1 cannot select it a fourth time: "' + d.message + '"');

  // 8j. Random starting player from a seed: the same seed, the same player.
  for (const seed of [5, 6, 7, 8]) {
    const expected = resolveFirstPlayer('random', seed);
    await page.goto(pageUrl('mode=side_by_side&first=random&seed=' + seed + '&start=1&fast=1'));
    await page.waitForFunction(() => window.Downfall && window.Downfall.game);
    const got = await page.evaluate(() => ({ current: window.Downfall.game.currentPlayer, setup: window.Downfall.game.exportLog().setup, help: document.getElementById('help-setup').textContent }));
    check(got.current === expected && got.setup.firstPlayer === expected && got.setup.seed === seed && new RegExp('player ' + expected + ' starts \\(drawn at random, seed ' + seed + '\\)').test(got.help), 'first=random&seed=' + seed + ': player ' + expected + ' starts, and the log stores the player and the seed');
  }
  await page.goto(pageUrl('mode=side_by_side&first=random&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  check(await page.evaluate(() => {
    const setup = window.Downfall.game.exportLog().setup;
    return Number.isInteger(setup.seed) && (setup.firstPlayer === 1 || setup.firstPlayer === 2) && window.Downfall.game.currentPlayer === setup.firstPlayer;
  }), 'first=random without a seed: a seed is drawn and stored in the log with the player who starts');

  // 8k. Two players in other window sizes.
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.goto(pageUrl('mode=side_by_side&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await press(['4', 'ArrowRight', 'ArrowLeft', 'Enter', '4']);
  d = await duoInfo();
  checkLayout(d, '1024x640');
  check(d.pictures.every((p) => p.height >= 400), '1024x640: the board pictures are ' + Math.round(d.pictures[0].height) + ' pixels high');
  await shot('32-duo-1024x640');
  await press(['h']);
  await shot('33-duo-help-1024x640');
  await press(['h', 'Escape']);
  await shot('34-duo-start-screen-1024x640');
  await press(['Escape']);
  await page.setViewportSize({ width: 700, height: 900 });
  await press(['2', 'ArrowRight']);
  d = await duoInfo();
  checkLayout(d, '700x900 portrait');
  await shot('35-duo-portrait-700x900');
  await page.setViewportSize({ width: 420, height: 800 });
  await press(['ArrowLeft']);
  d = await duoInfo();
  checkLayout(d, '420x800 narrow portrait');
  check(await page.evaluate(() => [...document.querySelectorAll('.board-view')].every((view) => {
    const badge = view.querySelector('.board-badge').getBoundingClientRect();
    const box = view.getBoundingClientRect();
    return badge.width > 0 && badge.right <= box.right && badge.left >= box.left;
  })), '420x800: the badges "to move" and "waiting" still fit on the narrow boards');
  await shot('36-duo-narrow-portrait-420x800');
  await page.setViewportSize({ width: 1280, height: 800 });

  // 11. Two players, one hidden (hot seat). Only the side of the player to
  // move is in the page, and a cover stands between the turns.
  await page.setViewportSize({ width: 1280, height: 800 });
  const hotInfo = () => page.evaluate((fills) => {
    const d = window.Downfall;
    const state = d.game.state;
    const hot = document.getElementById('hot');
    const text = (id) => (document.getElementById(id) && hot.contains(document.getElementById(id)) ? document.getElementById(id).textContent : null);
    const rect = (node) => {
      const r = node.getBoundingClientRect();
      return { x: r.left, y: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    // Where a game can leave anything: the three layouts. The key list and
    // the start screen hold fixed words only.
    const zones = ['hot', 'game', 'duo'].map((id) => document.getElementById(id));
    const everything = zones.map((zone) => zone.textContent + ' ' + [...zone.querySelectorAll('*')].map((n) => [...n.attributes].map((a) => a.value).join(' ')).join(' ')).join(' ');
    const elementsOf = (player) => zones.reduce((sum, zone) => sum
      + zone.querySelectorAll('[data-player="' + player + '"]').length
      + [...zone.querySelectorAll('[fill]')].filter((n) => fills[player].includes(n.getAttribute('fill'))).length, 0);
    const words = { 1: /blue|yellow|side of player 1/i, 2: /green|white|side of player 2/i };
    const rot = hot.querySelector('.wheel g g');
    const m = rot ? /rotate\(([-\d.]+)/.exec(rot.getAttribute('transform') || '') : null;
    const stage = document.getElementById('hot-stage');
    return {
      phase: d.screen ? d.screen.phase : null,
      viewer: d.screen ? d.screen.viewer : null,
      current: state.current,
      turn: state.turnNumber,
      history: d.game.history.length,
      result: state.result,
      wheels: state.wheels,
      hotShown: !hot.hidden && document.getElementById('game').hidden && document.getElementById('duo').hidden,
      hotText: hot.innerText.replace(/\s+/g, ' ').trim(),
      boards: [...document.querySelectorAll('.board-view')].filter((v) => document.body.contains(v)).map((v) => Number(v.getAttribute('data-player'))),
      chips: document.querySelectorAll('#hot .chip').length,
      drawings: zones.reduce((sum, zone) => sum + zone.querySelectorAll('svg *').length, 0),
      elementsOf: { 1: elementsOf(1), 2: elementsOf(2) },
      wordsOf: { 1: words[1].test(everything), 2: words[2].test(everything) },
      chipIds: /p\dc\dn\d/.test(everything),
      trayCounts: (everything.match(/\d+ of 10/g) || []).join(),
      live: [...document.querySelectorAll('[aria-live]')].map((n) => n.textContent).join('|'),
      banner: text('hot-banner'),
      tray: text('hot-tray'),
      turnText: text('hot-turn'),
      wheelText: text('hot-wheel'),
      locked: text('hot-locked'),
      message: text('hot-message'),
      note: text('hot-note'),
      log: hot.contains(document.getElementById('hot-log')) ? [...document.querySelectorAll('#hot-log li')].map((li) => li.textContent) : [],
      keys: text('hot-keys'),
      coverTitle: text('hot-cover-title'),
      coverHint: text('hot-cover-hint'),
      coverNote: text('hot-cover-note'),
      resultTitle: text('hot-result-title'),
      resultReason: text('hot-result-reason'),
      resultKeys: text('hot-result-keys'),
      badges: [...document.querySelectorAll('#hot .board-badge')].map((n) => n.textContent),
      trays: [...document.querySelectorAll('#hot .board-tray')].map((n) => n.textContent),
      lockedOn: [...document.querySelectorAll('#hot .wheel')].map((w, i) => (w.classList.contains('locked') ? (i % 5) + 1 : 0)).filter((id) => id > 0),
      wheel1: m ? Number(m[1]) : null,
      rects: [...document.querySelectorAll('#hot .board-view')].map(rect),
      stage: stage && hot.contains(stage) ? rect(stage) : null,
      side: hot.contains(document.getElementById('hot-side')) ? rect(document.getElementById('hot-side')) : null,
      window: { width: window.innerWidth, height: window.innerHeight },
      scrolls: document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1,
      viewMatches: JSON.stringify(d.view.wheels) === JSON.stringify(state.wheels)
        && JSON.stringify(d.view.sides) === JSON.stringify(state.sides.map((s) => ({ chutes: s.chutes, slots: s.slots, tray: s.tray }))),
      startOpen: !document.getElementById('start').hidden,
      helpOpen: !document.getElementById('help').hidden,
      helpWho: document.getElementById('help-who').textContent,
      setup: document.getElementById('help-setup').textContent,
    };
  }, { 1: [CHIP_STYLES[1].fill, CHIP_STYLES[2].fill], 2: [CHIP_STYLES[3].fill, CHIP_STYLES[4].fill] });
  // Behind the cover the page holds nothing of the game.
  const checkCover = (h, player, label) => {
    check(h.phase === 'cover' && h.hotShown && h.coverTitle === 'Player ' + player + ', it is your turn.' && h.coverHint === 'Press Space when only you are looking.', label + ': the cover says "' + h.coverTitle + ' ' + h.coverHint + '"');
    check(h.boards.length === 0 && h.drawings === 0 && h.elementsOf[1] === 0 && h.elementsOf[2] === 0 && !h.wordsOf[1] && !h.wordsOf[2] && !h.chipIds && h.trayCounts === '' && h.live === '|' && h.banner === null && h.message === null && h.log.length === 0,
      label + ': behind the cover there is no board, no drawing, no status, no message and no log in the page');
    check(/^Player \d, it is your turn\. Press Space when only you are looking\. Space show my side H all keys N start screen( Analysis mode: hidden information may be revealed \(full undo is on\)\.)?$/.test(h.hotText), label + ': the cover holds these words and no others: "' + h.hotText + '"');
  };
  // While one player looks, nothing of the other player is in the page.
  const checkOnly = (h, viewer, label) => {
    const hidden = viewer === 1 ? 2 : 1;
    check(h.phase === 'board' && h.viewer === viewer && h.current === viewer && h.boards.join() === String(viewer) && h.chips === 10 && h.banner === 'Player ' + viewer + ' to move',
      label + ': one board, the side of player ' + viewer + ' with its ten chips');
    check(h.elementsOf[hidden] === 0 && !h.wordsOf[hidden] && !h.chipIds && h.elementsOf[viewer] > 10,
      label + ': no element for the chips, the board or the tray of player ' + hidden + ' exists in the page, and no word names them');
  };
  // The cover ignores its key for 400 ms.
  const uncover = async () => {
    await page.waitForFunction(() => window.performance.now() - window.Downfall.screen.since >= 400);
    await page.keyboard.press('Space');
    await idle();
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };

  // 11a. Start screen.
  await page.goto(pageUrl('mode=hot_seat'));
  await page.waitForFunction(() => window.Downfall);
  const hotStart = await page.evaluate(() => ({
    modes: [...document.querySelectorAll('input[name="mode"]')].map((input) => ({ value: input.value, disabled: input.disabled, checked: input.checked, text: input.parentNode.textContent.trim() })),
    twoDisabled: document.getElementById('two-player-fieldset').disabled,
    analysis: { checked: document.getElementById('analysis-option').checked, disabled: document.getElementById('analysis-option').disabled, text: document.getElementById('analysis-option').parentNode.textContent.trim() },
    first: document.querySelector('input[name="first"]:checked').value,
  }));
  const hotEntry = hotStart.modes.find((m) => m.value === 'hot_seat');
  check(hotEntry.checked && !hotEntry.disabled && /^Two players, one hidden/.test(hotEntry.text) && !/not built/.test(hotEntry.text), 'mode=hot_seat ticks the entry "' + hotEntry.text + '", which is enabled');
  check(hotStart.modes.filter((m) => m.disabled).map((m) => m.value).join() === 'computer', 'the computer opponent stays disabled');
  check(!hotStart.twoDisabled && hotStart.first === '1' && !hotStart.analysis.checked && !hotStart.analysis.disabled && /^Allow full undo \(analysis, reveals hidden information\)/.test(hotStart.analysis.text), 'the options for two players can be set, and "Allow full undo (analysis, reveals hidden information)" is there, not ticked');
  await shot('40-hot-start-screen');

  // 11b. The game starts behind the cover for player 1.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // the held key repeats
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('1');
  let h = await hotInfo();
  check(!h.startOpen && h.history === 0, 'Enter starts the game, and the repeat of the held Enter, an arrow and a digit do nothing behind the cover');
  checkCover(h, 1, 'start');
  // Space at once (inside the first 400 ms) is ignored, and so is its repeat.
  await page.evaluate(() => {
    window.Downfall.screen.since = window.performance.now();
  });
  await page.keyboard.down('Space');
  const early = await page.evaluate(() => ({ phase: window.Downfall.screen.phase, ms: window.performance.now() - window.Downfall.screen.since }));
  check(early.phase === 'cover' && early.ms < 400, 'Space pressed ' + Math.round(early.ms) + ' ms after the cover went up does not take it away');
  await page.waitForTimeout(450);
  await page.keyboard.down('Space'); // still held: a repeat
  check(await page.evaluate(() => window.Downfall.screen.phase === 'cover'), 'the repeat of a held Space does not take the cover away either');
  await page.keyboard.up('Space');
  await shot('41-hot-cover-player-1');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 1, 'player 1');
  check(h.tray === '0 of 10' && h.trayCounts === '0 of 10,0 of 10' && h.trays.join() === 'Tray 0 of 10' && h.turnText === '1' && h.wheelText === 'none' && h.locked === 'none', 'the status shows turn, time, the own tray (and only that one), selected and locked wheel');
  check(/1 to 5/.test(h.keys) && /Enter/.test(h.keys) && /Player 1, turn 1/.test(h.message) && h.note === '', 'short key hints and a message line are shown, and no analysis note');
  check(/Two players, one hidden/.test(h.setup) && /full undo \(analysis\) off/.test(h.setup), 'the key list will name the mode: "' + h.setup + '"');
  const checkHotLayout = (info, label) => {
    const r = info.rects[0];
    const inside = info.rects.every((b) => b.x >= info.stage.x - 0.5 && b.right <= info.stage.right + 0.5 && b.y >= info.stage.y - 0.5 && b.bottom <= info.stage.bottom + 0.5);
    check(inside && !info.scrolls && info.side.x >= info.stage.right, label + ': the board lies in the stage, the status column is beside it, nothing scrolls');
    check(info.stage.height - r.height <= 3 || info.stage.width - r.width * info.rects.length <= 14, label + ': the board is as large as the stage allows (' + Math.round(r.width) + ' x ' + Math.round(r.height) + ' in ' + Math.round(info.stage.width) + ' x ' + Math.round(info.stage.height) + ')');
  };
  checkHotLayout(h, '1280x800');
  await shot('42-hot-player-1-board');

  // 11c. A turn of player 1 on wheel 1 that moves a chip on both sides.
  let both = null;
  for (const direction of ['right', 'left']) {
    const trial = createGame({ geometry: presetValues, geometryName: presetName });
    trial.selectWheel(1);
    const moved = { 1: 0, 2: 0 };
    for (let n = 1; n <= 40 && both === null; n++) {
      const r = trial.turn(direction);
      if (trial.isOver) break;
      for (const e of r.events) if (e.type === 'chip_moved') moved[e.side] += 1;
      if (moved[1] > 0 && moved[2] > 0) both = { direction, steps: n, moved: { ...moved }, angle: trial.state.wheels[0] };
    }
  }
  check(both !== null, 'the engine has a turn of player 1 on wheel 1 that moves a chip on each side' + (both ? ' (' + both.steps + ' steps ' + both.direction + ')' : ''));
  const bothKeys = ['1', ...new Array(both.steps).fill(both.direction === 'right' ? 'ArrowRight' : 'ArrowLeft')];
  await press(bothKeys);
  h = await hotInfo();
  checkOnly(h, 1, 'player 1 after turning wheel 1');
  check(h.log.filter((line) => /a chip on the far side changed wheels$/.test(line)).length === both.moved[2] && h.log.some((line) => /your (blue|yellow) \d left the (left|right) chute for wheel 1/.test(line)),
    'player 1 reads about the own chip by name, and "a chip on the far side changed wheels" for the other side (' + both.moved[2] + ' time(s))');
  await press(['Enter']);
  h = await hotInfo();
  check(h.current === 2 && h.turn === 2, 'Enter ends the turn of player 1');
  checkCover(h, 2, 'after Enter');
  await shot('43-hot-cover-player-2');
  // A stray Enter (also held down) and arrows do not take the cover away.
  await page.waitForTimeout(450);
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('z');
  h = await hotInfo();
  check(h.phase === 'cover' && h.history === both.steps + 2 && h.current === 2, 'Enter, its repeat, an arrow and Z do nothing behind the cover of player 2');

  // 11d. Player 2 looks: the own side, with the wheel where player 1 left it.
  await uncover();
  h = await hotInfo();
  checkOnly(h, 2, 'player 2');
  const mirrored = ((360 - both.angle) % 360 + 360) % 360;
  check(h.viewMatches && h.wheels[0] === both.angle && both.angle !== 0 && Math.abs(h.wheel1 - mirrored) < 0.02, 'wheel 1 stands where player 1 turned it, drawn mirrored on the side of player 2 (' + h.wheel1 + ' degrees)');
  check(h.tray === '0 of 10' && h.trays.join() === 'Tray 0 of 10' && h.locked === '1' && h.lockedOn.join() === '1', 'player 2 sees the own tray count, and wheel 1 locked');
  check(h.log.some((line) => /player 1 turned wheel 1 by \d+ degrees (counter-)?clockwise \(as you see it\)$/.test(line)) && /^Player 1 turned wheel 1 by/.test(h.message),
    'the turn of the wheel is told: "' + h.message + '"');
  check(h.log.filter((line) => /a chip on the far side changed wheels$/.test(line)).length === both.moved[1] && h.log.filter((line) => /your (green|white) \d /.test(line)).length === both.moved[2],
    'player 2 reads about the own chip by name and only "a chip on the far side changed wheels" for the chip of player 1');
  await shot('44-hot-player-2-board-after-move-of-player-1');

  // 11e. Undo stays inside the own turn.
  await press(['z']);
  h = await hotInfo();
  check(h.history === both.steps + 2 && h.phase === 'board' && h.viewer === 2 && /Undo stops at the start of your turn/.test(h.message), 'Z at the start of the turn of player 2 does not take back the turn of player 1: "' + h.message + '"');
  await press(['Shift+Z']);
  h = await hotInfo();
  check(h.history === both.steps + 2 && h.current === 2, 'Shift+Z does not either');
  await press(['2', 'ArrowRight', 'ArrowRight', 'z']);
  h = await hotInfo();
  check(h.history === both.steps + 2 && h.phase === 'board' && h.viewer === 2 && /^Undone: wheel 2, 2 steps/.test(h.message) && h.viewMatches, 'the own move is undone by Z, and the board of player 2 stays');
  await press(['y']);
  h = await hotInfo();
  check(h.history === both.steps + 5 && h.phase === 'board' && h.viewer === 2, 'Y redoes the own move');
  checkOnly(h, 2, 'player 2 after undo and redo');

  // 11f. The key list.
  await press(['h']);
  h = await hotInfo();
  check(h.helpOpen && /now player 2/.test(h.helpWho), 'H opens the key list');
  await shot('45-hot-help-overlay');
  await press(['h']);
  // 11g. The start screen never leaves a board behind it.
  await press(['Escape']);
  h = await hotInfo();
  check(h.startOpen && h.phase === 'cover' && h.boards.length === 0 && h.drawings === 0, 'Esc opens the start screen, and behind it the cover is up: no board is in the page');
  await page.keyboard.press('Escape');
  h = await hotInfo();
  checkCover(h, 2, 'back from the start screen');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 2, 'player 2 again');
  check(h.history === both.steps + 5 && h.viewMatches, 'the running turn of player 2 is as it was');
  // The key list opens from the cover too.
  await press(['Enter']);
  await page.keyboard.press('h');
  check(await page.evaluate(() => !document.getElementById('help').hidden && window.Downfall.screen.phase === 'cover'), 'H works behind the cover');
  await page.keyboard.press('h');
  h = await hotInfo();
  checkCover(h, 1, 'second turn of player 1');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 1, 'player 1, second turn');
  check(h.locked === '2' && h.log.some((line) => /player 2 turned wheel 2 by 12 degrees/.test(line)), 'player 1 is told that player 2 turned wheel 2, and wheel 2 is locked');
  // 11h. Restart: behind the cover of the player who starts.
  await press(['3', 'ArrowRight', 'r', 'r']);
  h = await hotInfo();
  check(h.history === 0 && h.current === 1, 'R twice restarts the game');
  checkCover(h, 1, 'after a restart');

  // 11i. The other player's turn is played out on the own side: the wheel is seen turning.
  await page.goto(pageUrl('mode=hot_seat&start=1&speed=0.05&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await uncover();
  await press(['f', ...bothKeys, 'f']);
  let hotAudio = await page.evaluate(() => window.Downfall.soundStats);
  check(hotAudio.lastError === null && hotAudio.played.tick >= both.moved[1] + both.moved[2] - 1 && hotAudio.played.click > 0, 'sound on: player 1 hears clicks and the ticks of both sides (' + JSON.stringify(hotAudio.played) + ')');
  const ticksBefore = hotAudio.played.tick;
  await press(['Enter']);
  await page.waitForFunction(() => window.performance.now() - window.Downfall.screen.since >= 400);
  await page.keyboard.press('Space');
  await page.waitForFunction((angle) => {
    const a = window.Downfall.view.wheels[0];
    return a !== 0 && a !== angle;
  }, both.angle, { timeout: 30000 });
  h = await hotInfo();
  check(h.phase === 'board' && h.viewer === 2 && !h.viewMatches && h.wheel1 !== 0 && Math.abs(h.wheel1 - mirrored) > 0.02, 'after the cover, wheel 1 is seen turning on the side of player 2 (now at ' + h.wheel1 + ' of ' + mirrored + ' degrees)');
  checkOnly(h, 2, 'player 2 while the wheel turns');
  await shot('46-hot-wheel-turning-on-the-side-of-player-2');
  await page.evaluate(() => window.Downfall.act({ type: 'fast' }));
  await idle();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  h = await hotInfo();
  hotAudio = await page.evaluate(() => window.Downfall.soundStats);
  check(h.viewMatches && hotAudio.lastError === null && hotAudio.played.tick > ticksBefore && !hotAudio.played.tray, 'player 2 hears the chip of player 1 as a tick (' + JSON.stringify(hotAudio.played) + ')');

  // 11j. The end of the game shows both sides. Check set-up as in 8g: player 1
  // has blue 1 in the tray and blue 3 in wheel 5, player 2 turns wheel 5.
  await page.goto(pageUrl('mode=hot_seat&first=2&start=1&sound=on'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  h = await hotInfo();
  checkCover(h, 2, 'player 2 starts');
  await page.evaluate('(' + chipThreeInWheel5.toString() + ')(window.Downfall.game, ' + forced.slot + ')');
  await uncover();
  // A selection and its undo make the picture follow the edited state.
  await press(['1', 'z']);
  h = await hotInfo();
  checkOnly(h, 2, 'player 2 before the end');
  check(h.trayCounts === '0 of 10,0 of 10' && h.tray === '0 of 10', 'player 1 has a chip in the tray, and no tray count but the own one (0 of 10) is in the page');
  await press(['5', ...new Array(forced.steps).fill(forced.direction === 'right' ? 'ArrowRight' : 'ArrowLeft')]);
  h = await hotInfo();
  check(h.result && h.result.winner === 2 && h.result.reason === 'wrong_order' && h.phase === 'reveal', 'player 2 turned wheel 5 and a chip of player 1 fell out of order: the game is over');
  check(h.boards.join() === '1,2' && h.chips === 20 && h.badges.join() === 'lost,winner' && h.trays.join() === 'Tray 2 of 10,Tray 0 of 10' && h.viewMatches, 'both sides are shown now, side by side, with their chips and tray counts');
  check(h.resultTitle === 'Player 2 wins' && h.resultReason === "Player 1's blue chip 3 reached the tray before blue chip 2." && h.banner === 'Game over: player 2 wins', 'the banner says who won and why: "' + h.resultTitle + '. ' + h.resultReason + '"');
  check(h.rects.length === 2 && h.rects[0].right <= h.rects[1].x && !h.scrolls && h.rects.every((b) => b.x >= h.stage.x - 0.5 && b.right <= h.stage.right + 0.5 && b.bottom <= h.stage.bottom + 0.5), 'the two boards lie next to each other in the stage');
  hotAudio = await page.evaluate(() => window.Downfall.soundStats);
  check(hotAudio.lastError === null && hotAudio.played.win === 1 && !hotAudio.played.lose, 'player 2, who is looking, hears the win tune (' + JSON.stringify(hotAudio.played) + ')');
  await shot('47-hot-game-over-both-sides');
  await press(['z']);
  h = await hotInfo();
  check(h.phase === 'reveal' && h.result !== null && /no undo/.test(h.message) && !/Z/.test(h.resultKeys), 'without analysis mode Z does not step back out of the finished game: "' + h.message + '"');
  await press(['r']);
  h = await hotInfo();
  checkCover(h, 2, 'restart after the end');

  // 11k. Analysis mode: full undo, with a note.
  await page.goto(pageUrl('mode=hot_seat'));
  await page.waitForFunction(() => window.Downfall);
  await page.click('#analysis-option');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.Downfall.game);
  h = await hotInfo();
  check(await page.evaluate(() => window.Downfall.settings.analysis === true) && h.coverNote === 'Analysis mode: hidden information may be revealed (full undo is on).', 'ticking "Allow full undo" starts analysis mode, and the cover says so');
  checkCover(h, 1, 'analysis mode');
  await shot('48-hot-analysis-cover');
  await page.goto(pageUrl('mode=hot_seat&start=1&analysis=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await uncover();
  await press(bothKeys);
  h = await hotInfo();
  check(h.note === 'Analysis mode: hidden information may be revealed (full undo is on).' && /full undo \(analysis\) on/.test(h.setup), 'analysis=1 in the address: the page shows the note "' + h.note + '"');
  await shot('49-hot-analysis-note');
  await press(['Enter']);
  await uncover();
  h = await hotInfo();
  checkOnly(h, 2, 'analysis mode, player 2');
  await press(['z']);
  h = await hotInfo();
  check(h.history === 0 && h.current === 1, 'analysis mode: Z of player 2 takes back the whole turn of player 1');
  checkCover(h, 1, 'after undo across the turn');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 1, 'analysis mode, player 1 after the undo');
  check(h.viewMatches && h.wheels[0] === 0, 'the board of player 1 shows the position before the turn');
  await press(['y']);
  h = await hotInfo();
  check(h.history === both.steps + 2 && h.current === 2, 'Y redoes the turn of player 1, the end of the turn included');
  checkCover(h, 2, 'after redo across the turn');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 2, 'analysis mode, player 2 after the redo');
  check(h.viewMatches && h.wheels[0] === both.angle, 'and player 2 sees the position after it');

  // 11l. Classic penalty: public, so both players are told. The player who
  // moves again keeps the board, without a cover.
  await page.goto(pageUrl('mode=hot_seat&start=1&fast=1&penalty=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await uncover();
  await press(['4', 'ArrowRight', 'ArrowLeft', 'Enter']);
  await uncover();
  await press(['4']);
  h = await hotInfo();
  check(/miss your next turn/.test(h.message), 'classic penalty: player 2 is warned when selecting the wheel player 1 just turned');
  await press(['ArrowRight', 'ArrowLeft', 'Enter']);
  h = await hotInfo();
  checkCover(h, 1, 'classic penalty, after the turn of player 2');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 1, 'classic penalty, player 1');
  check(h.log.some((line) => /Player 2 turned wheel 4, which player 1 had just turned\. Classic penalty: player 2 misses the next turn\.$/.test(line)), 'player 1 is told about the penalty of player 2');
  await press(['3', 'ArrowRight', 'ArrowLeft', 'Enter']);
  h = await hotInfo();
  check(h.phase === 'board' && h.viewer === 1 && h.current === 1 && /Player 2 misses this turn/.test(h.message), 'player 2 misses the turn: player 1 moves again and keeps the board, no cover: "' + h.message + '"');
  checkOnly(h, 1, 'classic penalty, player 1 moves again');
  await press(['2', 'ArrowRight', 'Enter']);
  h = await hotInfo();
  checkCover(h, 2, 'classic penalty, after the second turn of player 1');
  await uncover();
  h = await hotInfo();
  checkOnly(h, 2, 'classic penalty, player 2 again');
  check(h.viewMatches && h.log.filter((line) => /^Turn [34]: player 1 turned wheel [32] /.test(line)).length === 2 && h.log.some((line) => /Player 2 misses this turn/.test(line)), 'player 2 is shown both turns of player 1 and is told about the missed turn');

  // 11m. The smaller window.
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.goto(pageUrl('mode=hot_seat&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  h = await hotInfo();
  checkCover(h, 1, '1024x640');
  await shot('50-hot-cover-1024x640');
  await uncover();
  await press(bothKeys);
  h = await hotInfo();
  checkOnly(h, 1, '1024x640, player 1');
  checkHotLayout(h, '1024x640');
  await shot('51-hot-player-1-board-1024x640');
  await press(['Enter']);
  await uncover();
  await press(['4']);
  h = await hotInfo();
  checkOnly(h, 2, '1024x640, player 2');
  checkHotLayout(h, '1024x640, player 2');
  await shot('52-hot-player-2-board-1024x640');
  await press(['h']);
  await shot('53-hot-help-1024x640');
  await press(['h']);
  await page.goto(pageUrl('mode=hot_seat&first=2&start=1&fast=1'));
  await page.waitForFunction(() => window.Downfall && window.Downfall.game);
  await page.evaluate('(' + chipThreeInWheel5.toString() + ')(window.Downfall.game, ' + forced.slot + ')');
  await uncover();
  await press(['1', 'z', '5', ...new Array(forced.steps).fill(forced.direction === 'right' ? 'ArrowRight' : 'ArrowLeft')]);
  h = await hotInfo();
  check(h.phase === 'reveal' && h.boards.join() === '1,2' && !h.scrolls && h.rects[0].right <= h.rects[1].x && h.rects.every((b) => b.x >= h.stage.x - 0.5 && b.right <= h.stage.right + 0.5 && b.bottom <= h.stage.bottom + 0.5), '1024x640: at the end both boards fit next to each other');
  await shot('54-hot-game-over-1024x640');
  await press(['Escape']);
  await shot('55-hot-start-screen-1024x640');
  // Leaving the mode: a solo game holds nothing of it.
  await page.click('input[name="mode"][value="solo"]');
  await page.keyboard.press('Enter');
  await idle();
  check(await page.evaluate(() => document.getElementById('hot').hidden && document.getElementById('hot').childNodes.length === 0 && !document.getElementById('game').hidden && document.querySelectorAll('#board .chip').length === 10), 'a solo game started afterwards: the page of the hidden mode is empty');
  // And side by side afterwards gets its two boards back.
  await press(['Escape']);
  await page.click('input[name="mode"][value="side_by_side"]');
  await page.keyboard.press('Enter');
  await idle();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  d = await duoInfo();
  check(d.duoShown && d.players.join() === '1,2' && d.chips.join() === '10,10' && d.trays.join() === 'Tray 0 of 10,Tray 0 of 10' && await page.evaluate(() => document.getElementById('hot').childNodes.length === 0), 'a side by side game started afterwards has both boards again');
  await page.setViewportSize({ width: 1280, height: 800 });

  // 9. Solo practice in other window sizes.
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
