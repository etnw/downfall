// Two players, one hidden (hot seat): what a player is told, the cover, the
// undo limit, and the page elements of the mode. The core rule under test:
// nothing that reaches a player says anything about the other side.
// The page elements run against a small stand-in document (fake-dom.js); the
// real page is checked by scripts/screenshot.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine/game.js';
import { buildLayouts } from '../src/engine/setup.js';
import { loadPreset } from '../src/engine/load-node.js';
import { parseQuery, defaultSettings, gameOptions, needsStartSeed, setupText, MODE_LIST } from '../src/ui/settings.js';
import { SHORT_HINTS } from '../src/ui/keymap.js';
import { CHIP_STYLES } from '../src/ui/render.js';
import { viewFromState, buildSteps, Animator } from '../src/ui/animation.js';
import { createBoardView } from '../src/ui/boardview.js';
import { createHotSeatScreen, ANALYSIS_NOTE } from '../src/ui/hotseatview.js';
import {
  FAR_CHIP_TEXT,
  COVER_KEY,
  COVER_KEY_NAME,
  COVER_DELAY_MS,
  redactEvent,
  rotationText,
  createNarrator,
  describeEvents,
  hotStatus,
  screenAtStart,
  screenAfterTurn,
  screenAfterHistory,
  screenAtGameOver,
  screenForMenu,
  screenUncovered,
  coverKeyAccepted,
  coverText,
  undoRule,
  crossesTurn,
  layoutSingle,
} from '../src/ui/hotseat.js';
import { miniGeometry, miniScript, playTurn } from './helpers.js';
import { createFakeDocument, elements, classOf, serialise } from './fake-dom.js';

// Words and drawing colours that belong to one player's chips.
const NAMES = { 1: [CHIP_STYLES[1].name, CHIP_STYLES[2].name], 2: [CHIP_STYLES[3].name, CHIP_STYLES[4].name] };
const FILLS = { 1: [CHIP_STYLES[1].fill, CHIP_STYLES[2].fill], 2: [CHIP_STYLES[3].fill, CHIP_STYLES[4].fill] };
const other = (player) => (player === 1 ? 2 : 1);

// A whole game on the small test geometry: player 1 only turns wheel 1 and
// player 2 only wheel 2, and every pair of turns sends a chip of each side to
// the tray. Beginner rules, so the order of the chips cannot end the game
// early. Returns the game and, per turn, { player, events }.
function scriptedGame(options = {}) {
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner', ...options });
  const turns = [];
  for (const [wheel, moves] of miniScript()) {
    if (game.isOver) break;
    const player = game.currentPlayer;
    turns.push({ player, events: playTurn(game, wheel, moves) });
  }
  return { game, turns };
}

const allEvents = (turns) => turns.flatMap((turn) => turn.events);

// ---- start options ----

test('hot seat settings: the mode is built, comes from the address and starts a two-player game', () => {
  // The mode was listed as not built before phase 5.
  assert.equal(MODE_LIST.find((m) => m.id === 'hot_seat').built, true);
  assert.ok(/one hidden/.test(MODE_LIST.find((m) => m.id === 'hot_seat').label));
  // Changed with phase 6: the computer opponent is built too, under the id
  // vs_computer (it was 'computer', listed as not built).
  assert.equal(MODE_LIST.find((m) => m.id === 'vs_computer').built, true);
  const s = parseQuery('?mode=hot_seat&first=2&three=1&penalty=1&order=54321');
  assert.equal(s.mode, 'hot_seat');
  const { name, preset } = loadPreset();
  const options = gameOptions(s, { name, preset });
  assert.equal(options.mode, 'two_player');
  assert.equal(options.firstPlayer, 2);
  assert.equal(options.threeInARowLimit, true);
  assert.equal(options.classicPenalty, true);
  assert.equal(createGame(options).currentPlayer, 2);
  assert.equal(needsStartSeed({ ...s, firstPlayer: 'random' }), true);
});

test('hot seat settings: full undo (analysis) is off by default and switched on with analysis=1', () => {
  assert.equal(defaultSettings().analysis, false);
  assert.equal(parseQuery('?mode=hot_seat').analysis, false);
  assert.equal(parseQuery('?mode=hot_seat&analysis=1').analysis, true);
  assert.equal(parseQuery('?mode=hot_seat&analysis=0').analysis, false);
  const off = setupText({ ...defaultSettings(), mode: 'hot_seat' }, 1);
  const on = setupText({ ...defaultSettings(), mode: 'hot_seat', analysis: true }, 1);
  assert.ok(/^Two players, one hidden, /.test(off) && /full undo \(analysis\) off$/.test(off), off);
  assert.ok(/full undo \(analysis\) on$/.test(on), on);
  // Side by side has no such option.
  assert.equal(/analysis/.test(setupText({ ...defaultSettings(), mode: 'side_by_side' }, 1)), false);
});

// ---- what a player perceives ----

test('redaction: a chip event of the other side keeps nothing but the fact that it happened', () => {
  const move = { type: 'chip_moved', chip: 'p2c3n4', owner: 2, side: 2, colour: 3, number: 4, from: { type: 'wheel', wheel: 2, slot: 1 }, to: { type: 'wheel', wheel: 4, slot: 0 } };
  assert.deepEqual(redactEvent(move, 1), { type: 'far_chip' });
  const toTray = { ...move, to: { type: 'tray' } };
  assert.deepEqual(redactEvent(toTray, 1), { type: 'far_chip' }, 'the tray is not told apart');
  const fromChute = { ...move, from: { type: 'chute', chute: 'left' } };
  assert.deepEqual(redactEvent(fromChute, 1), { type: 'far_chip' }, 'nor the chute');
  const inTray = { type: 'chip_in_tray', chip: 'p2c3n4', owner: 2, side: 2, colour: 3, number: 4, position: 6, inOrder: true };
  assert.equal(redactEvent(inTray, 1), null, 'the far tray count is never told');
  // The owner of the chip sees all of it.
  assert.deepEqual(redactEvent(move, 2), { type: 'own_chip', chip: 'p2c3n4', from: move.from, to: move.to });
  assert.deepEqual(redactEvent(inTray, 2), { type: 'own_tray', chip: 'p2c3n4', position: 6 });
});

test('redaction: wheels and turns are seen by both, a mere selection and the end of the game are not told here', () => {
  const rotated = { type: 'wheel_rotated', wheel: 3, delta: 1, angle: 10 };
  assert.deepEqual(redactEvent(rotated, 1), { type: 'wheel_rotated', wheel: 3, delta: 1 });
  assert.deepEqual(redactEvent(rotated, 2), { type: 'wheel_rotated', wheel: 3, delta: -1 }, 'mirrored for player 2');
  for (const viewer of [1, 2]) {
    assert.deepEqual(redactEvent({ type: 'turn_ended', player: 1, wheel: 3, turnNumber: 4 }, viewer), { type: 'turn_ended', player: 1, wheel: 3 });
    assert.deepEqual(redactEvent({ type: 'penalty', player: 1, wheel: 3 }, viewer), { type: 'penalty', player: 1, wheel: 3 });
    assert.deepEqual(redactEvent({ type: 'turn_skipped', player: 1 }, viewer), { type: 'turn_skipped', player: 1 });
    assert.equal(redactEvent({ type: 'wheel_selected', player: 1, wheel: 2, penalty: false }, viewer), null);
    assert.equal(redactEvent({ type: 'loss', player: 1, reason: 'wrong_order', chip: 'p1c1n3' }, viewer), null);
    assert.equal(redactEvent({ type: 'win', player: 2, reason: 'opponent_wrong_order' }, viewer), null);
    assert.equal(redactEvent({ type: 'undo', action: { type: 'turn' } }, viewer), null);
  }
});

test('narrator: own chips are named, with colour, number and wheels', () => {
  const chips = createGame({ geometry: miniGeometry() }).chips;
  const n = createNarrator(1, chips);
  const base = { chip: 'p1c1n3', owner: 1, side: 1, colour: 1, number: 3 };
  assert.deepEqual(n.describe({ type: 'chip_moved', ...base, from: { type: 'wheel', wheel: 2, slot: 0 }, to: { type: 'wheel', wheel: 3, slot: 1 } }),
    { log: 'your blue 3 fell from wheel 2 to wheel 3', message: false, far: false });
  assert.equal(n.describe({ type: 'chip_moved', ...base, from: { type: 'chute', chute: 'left' }, to: { type: 'wheel', wheel: 1, slot: 0 } }).log, 'your blue 3 left the left chute for wheel 1');
  assert.equal(n.describe({ type: 'chip_moved', ...base, from: { type: 'wheel', wheel: 5, slot: 0 }, to: { type: 'tray' } }), null, 'the tray is said once, by the tray event');
  assert.deepEqual(n.describe({ type: 'chip_in_tray', ...base, position: 4, inOrder: true }), { log: 'your blue 3 is in the tray (4 of 10)', message: true, far: false });
});

test('narrator: a chip of the other side is only ever "a chip on the far side changed wheels"', () => {
  const chips = createGame({ geometry: miniGeometry() }).chips;
  const n = createNarrator(1, chips);
  const base = { chip: 'p2c4n5', owner: 2, side: 2, colour: 4, number: 5 };
  const far = { log: FAR_CHIP_TEXT, message: false, far: true };
  assert.equal(FAR_CHIP_TEXT, 'a chip on the far side changed wheels');
  assert.deepEqual(n.describe({ type: 'chip_moved', ...base, from: { type: 'chute', chute: 'right' }, to: { type: 'wheel', wheel: 1, slot: 0 } }), far);
  assert.deepEqual(n.describe({ type: 'chip_moved', ...base, from: { type: 'wheel', wheel: 2, slot: 1 }, to: { type: 'wheel', wheel: 4, slot: 3 } }), far);
  assert.deepEqual(n.describe({ type: 'chip_moved', ...base, from: { type: 'wheel', wheel: 5, slot: 2 }, to: { type: 'tray' } }), far);
  assert.equal(n.describe({ type: 'chip_in_tray', ...base, position: 9, inOrder: false }), null);
});

test('narrator: a turn of the wheel is told with wheel, degrees and direction as the viewer sees it', () => {
  assert.equal(rotationText(12, 12), 'by 12 degrees clockwise');
  assert.equal(rotationText(-18, 18), 'by 18 degrees counter-clockwise');
  assert.equal(rotationText(6, 30), 'back and forth by 30 degrees in all, ending 6 degrees clockwise');
  assert.equal(rotationText(0, 24), 'back and forth by 24 degrees in all, back to where it was');
  const chips = createGame({ geometry: miniGeometry() }).chips;
  const events = [
    { type: 'wheel_rotated', wheel: 3, delta: 1, angle: 1 },
    { type: 'wheel_rotated', wheel: 3, delta: 1, angle: 2 },
    { type: 'wheel_rotated', wheel: 3, delta: 1, angle: 3 },
    { type: 'turn_ended', player: 1, wheel: 3, turnNumber: 1 },
    { type: 'turn_started', player: 2, turnNumber: 2 },
    { type: 'wheel_rotated', wheel: 2, delta: -1, angle: 359 },
    { type: 'turn_ended', player: 2, wheel: 2, turnNumber: 2 },
  ];
  // Player 2 looks at the back of the frame: clockwise for one is counter-clockwise for the other.
  assert.deepEqual(describeEvents(events, 1, chips).map((l) => l.log), [
    'you turned wheel 3 by 3 degrees clockwise',
    'player 2 turned wheel 2 by 1 degrees counter-clockwise (as you see it)',
  ]);
  assert.deepEqual(describeEvents(events, 2, chips).map((l) => l.log), [
    'player 1 turned wheel 3 by 3 degrees counter-clockwise (as you see it)',
    'you turned wheel 2 by 1 degrees clockwise',
  ]);
  // The move of the other player is worth the message line, the own one is not.
  assert.deepEqual(describeEvents(events, 1, chips).map((l) => l.message), [false, true]);
  assert.equal(describeEvents([{ type: 'turn_ended', player: 2, wheel: null, turnNumber: 3 }], 1, chips)[0].log, 'player 2 ended the turn without a move');
});

test('narrator: the classic penalty is public and told to both players', () => {
  const chips = createGame({ geometry: miniGeometry() }).chips;
  for (const viewer of [1, 2]) {
    const lines = describeEvents([{ type: 'penalty', player: 1, wheel: 2 }, { type: 'turn_skipped', player: 1 }], viewer, chips).map((l) => l.log);
    assert.equal(lines.length, 2);
    assert.ok(/Player 1 turned wheel 2, which player 2 had just turned/.test(lines[0]));
    assert.ok(/Player 1 misses this turn/.test(lines[1]) && /Player 2 moves again/.test(lines[1]));
  }
});

// ---- the leak tests ----

test('leak: in a whole scripted game no line for a player names a chip, colour, wheel or tray of the other side', () => {
  const { game, turns } = scriptedGame();
  const events = allEvents(turns);
  assert.ok(game.isOver, 'the script plays the game to its end');
  for (const viewer of [1, 2]) {
    const far = events.filter((e) => e.type === 'chip_moved' && e.side !== viewer);
    const farTray = events.filter((e) => e.type === 'chip_in_tray' && e.side !== viewer);
    const ownTray = events.filter((e) => e.type === 'chip_in_tray' && e.side === viewer);
    assert.ok(far.length >= 10 && farTray.length >= 5 && ownTray.length >= 5, 'the game has events on both sides');
    const lines = describeEvents(events, viewer, game.chips);
    // One fixed line per far chip event, and nothing else about that side.
    const farLines = lines.filter((l) => l.far);
    assert.equal(farLines.length, far.length);
    for (const line of farLines) assert.deepEqual(line, { log: FAR_CHIP_TEXT, message: false, far: true });
    for (const line of lines) {
      for (const name of NAMES[other(viewer)]) assert.equal(line.log.includes(name), false, 'colour of the other player in: ' + line.log);
      assert.equal(/chip|p\dc\dn\d/.test(line.log.replace(FAR_CHIP_TEXT, '')), false, 'a chip id or chip word in: ' + line.log);
    }
    // Tray lines: exactly the own ones, each with the own count.
    const trayLines = lines.filter((l) => /tray|of 10/.test(l.log));
    assert.deepEqual(trayLines.map((l) => l.log), ownTray.map((e) => 'your ' + CHIP_STYLES[e.colour].name + ' ' + e.number + ' is in the tray (' + e.position + ' of 10)'));
    // Chip numbers and wheels of chip moves appear in own lines only.
    const ownMoves = events.filter((e) => e.type === 'chip_moved' && e.side === viewer && e.to.type !== 'tray');
    assert.equal(lines.filter((l) => /^your .* (fell from|left) /.test(l.log)).length, ownMoves.length);
  }
});

test('leak: the lines for a player do not change when the hidden fields of the other side are scrambled', () => {
  const { game, turns } = scriptedGame();
  const events = allEvents(turns);
  for (const viewer of [1, 2]) {
    let n = 0;
    const scrambled = events.map((e) => {
      if ((e.type !== 'chip_moved' && e.type !== 'chip_in_tray') || e.side === viewer) return e;
      n += 1;
      // Another chip, colour, number, way and tray count. Only the side stays.
      const junk = { chip: 'p' + e.side + 'c' + (n % 2 ? 3 : 4) + 'n' + (1 + (n % 5)), colour: 1 + (n % 4), number: 1 + ((n * 3) % 5), owner: e.owner };
      if (e.type === 'chip_in_tray') return { ...e, ...junk, position: 1 + ((n * 7) % 10), inOrder: n % 2 === 0 };
      return { ...e, ...junk, from: { type: 'wheel', wheel: 1 + (n % 5), slot: n % 3 }, to: n % 2 ? { type: 'tray' } : { type: 'wheel', wheel: 1 + ((n + 2) % 5), slot: 0 } };
    });
    assert.ok(n > 10);
    assert.deepEqual(describeEvents(scrambled, viewer, game.chips), describeEvents(events, viewer, game.chips));
  }
});

test('leak: two games that differ only in the chips of the other side give a player the same lines and the same status', () => {
  // Game b: the other side is loaded in reverse order with the colours swapped
  // between the chutes. On this geometry a chip moves when its slot is at the
  // gate, whatever chip it is, so both games make the same sounds.
  for (const viewer of [1, 2]) {
    const layouts = buildLayouts({ variant: 'standard', startingOrder: '1-2-3-4-5', chuteA: 'left' });
    const reversed = buildLayouts({ variant: 'standard', startingOrder: '5-4-3-2-1', chuteA: 'left' })[0];
    const swapped = { left: reversed.right, right: reversed.left };
    const changed = layouts.map((layout, i) => (i === other(viewer) - 1 ? swapped : layout));
    const a = scriptedGame({ initialChutes: layouts });
    const b = scriptedGame({ initialChutes: changed });
    assert.notDeepEqual(a.game.state.sides[other(viewer) - 1].tray, b.game.state.sides[other(viewer) - 1].tray, 'the other side really differs');
    assert.deepEqual(a.game.state.sides[viewer - 1], b.game.state.sides[viewer - 1], 'the own side is the same');
    assert.equal(a.turns.length, b.turns.length);
    assert.deepEqual(describeEvents(allEvents(a.turns), viewer, a.game.chips), describeEvents(allEvents(b.turns), viewer, b.game.chips));
    // The status bar after every turn of the game.
    const status = ({ game, turns }) => {
      const replayed = createGame({ geometry: miniGeometry(), variant: 'beginner', initialChutes: game.initialChutes });
      const out = [];
      for (const [wheel, moves] of miniScript().slice(0, turns.length)) {
        playTurn(replayed, wheel, moves);
        out.push(hotStatus({ state: replayed.state, view: viewFromState(replayed.state), viewer, board: replayed.board, locked: [] }));
      }
      return out;
    };
    assert.deepEqual(status(a), status(b));
  }
});

test('status: the bar of a player reads the own tray only', () => {
  const { game } = scriptedGame();
  const state = game.getState();
  state.result = null;
  state.selected = 2;
  state.steps = 3;
  state.sides[0].tray = state.sides[0].tray.slice(0, 7);
  state.sides[1].tray = state.sides[1].tray.slice(0, 2);
  const view = viewFromState(state);
  const one = hotStatus({ state, view, viewer: 1, board: game.board, locked: [2] });
  assert.deepEqual(one, { player: 'Player 1 to move', turn: String(state.turnNumber), tray: '7 of 10', wheel: '2 (step 15 degrees, 3 steps)', locked: '2' });
  const two = hotStatus({ state, view, viewer: 2, board: game.board, locked: [] });
  assert.equal(two.tray, '2 of 10');
  assert.equal(two.locked, 'none');
  // Emptying the other side changes nothing.
  view.sides[1] = { chutes: { left: [], right: [] }, slots: [], tray: [] };
  assert.deepEqual(hotStatus({ state, view, viewer: 1, board: game.board, locked: [2] }), one);
});

test('sound: with a hidden side every far chip event is the same tick, also when it reaches the tray', () => {
  const { turns } = scriptedGame();
  const events = allEvents(turns);
  for (const viewer of [1, 2]) {
    const steps = buildSteps(events, { viewSide: viewer, farTick: true });
    const moves = steps.filter((s) => s.kind === 'move');
    const far = moves.filter((s) => s.event.side !== viewer);
    assert.ok(far.some((s) => s.event.to.type === 'tray'), 'a far chip reaches the tray in this game');
    for (const step of far) {
      assert.equal(step.visible, false);
      assert.equal(step.duration, 0);
      assert.equal(step.cue, 'tick');
      assert.equal(step.cueAt, 'start');
    }
    // Own chips keep their sounds.
    const ownTray = moves.filter((s) => s.event.side === viewer && s.event.to.type === 'tray');
    assert.ok(ownTray.length > 0 && ownTray.every((s) => s.cue === 'tray' && s.cueAt === 'end' && s.visible));
  }
  // Without the option (solo practice) the far tray keeps its own sound.
  const solo = buildSteps(events, { viewSide: 1 }).filter((s) => s.kind === 'move' && s.event.side === 2 && s.event.to.type === 'tray');
  assert.ok(solo.length > 0 && solo.every((s) => s.cue === 'tray'));
});

// ---- the cover ----

test('cover: a game starts behind the cover for the player who starts', () => {
  assert.deepEqual(screenAtStart(1, 50), { phase: 'cover', viewer: 1, since: 50 });
  assert.deepEqual(screenAtStart(2, 0), { phase: 'cover', viewer: 2, since: 0 });
  assert.deepEqual(coverText(2), { title: 'Player 2, it is your turn.', hint: 'Press Space when only you are looking.' });
  assert.equal(COVER_KEY, ' ');
  assert.equal(COVER_KEY_NAME, 'Space');
});

test('cover: only a fresh press of Space takes it away, and not in the first 400 ms', () => {
  const screen = screenAtStart(1, 1000);
  assert.equal(COVER_DELAY_MS, 400);
  assert.equal(coverKeyAccepted(screen, { key: ' ', repeat: false, now: 1000 + COVER_DELAY_MS }), true);
  assert.equal(coverKeyAccepted(screen, { key: ' ', repeat: false, now: 1399 }), false, 'too early');
  assert.equal(coverKeyAccepted(screen, { key: ' ', repeat: true, now: 5000 }), false, 'a held key');
  for (const key of ['Enter', 'ArrowLeft', 'ArrowRight', '1', 'z', 'Escape', 'a']) {
    assert.equal(coverKeyAccepted(screen, { key, repeat: false, now: 5000 }), false, key);
  }
  assert.equal(coverKeyAccepted(screen, { key: ' ', repeat: false, now: 5000, ctrlKey: true }), false);
  // No cover, nothing to take away.
  assert.equal(coverKeyAccepted(screenUncovered(screen), { key: ' ', repeat: false, now: 5000 }), false);
  assert.deepEqual(screenUncovered(screen), { phase: 'board', viewer: 1, since: null });
});

test('cover: the end of a turn puts the cover up for the next player', () => {
  const board = screenUncovered(screenAtStart(1, 0));
  assert.deepEqual(screenAfterTurn(board, { current: 2, now: 900 }), { phase: 'cover', viewer: 2, since: 900 });
  // Classic penalty: the other player misses the turn, the same player moves again and keeps the board.
  assert.equal(screenAfterTurn(board, { current: 1, now: 900 }), board);
  assert.deepEqual(screenAfterTurn(board, { current: 2, over: true, now: 900 }), { phase: 'reveal', viewer: null, since: null });
});

test('cover: played through the engine, the board on screen always belongs to the player to move', () => {
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner' });
  let screen = screenAtStart(game.currentPlayer, 0);
  let clock = 0;
  for (const [wheel, moves] of miniScript()) {
    assert.deepEqual(screen, { phase: 'cover', viewer: game.currentPlayer, since: clock });
    // Enter held down from the turn before does not open it.
    assert.equal(coverKeyAccepted(screen, { key: 'Enter', repeat: true, now: clock + 1000 }), false);
    clock += 1000;
    assert.equal(coverKeyAccepted(screen, { key: ' ', repeat: false, now: clock }), true);
    screen = screenUncovered(screen);
    assert.equal(screen.viewer, game.currentPlayer);
    playTurn(game, wheel, moves);
    clock += 1000;
    screen = game.isOver ? screenAtGameOver() : screenAfterTurn(screen, { current: game.currentPlayer, over: false, now: clock });
    if (game.isOver) break;
  }
  assert.ok(game.isOver);
  assert.deepEqual(screen, { phase: 'reveal', viewer: null, since: null });
});

test('cover: a restart and the start screen never leave a board up', () => {
  const board = screenUncovered(screenAtStart(2, 0));
  // Restart: the cover for the starting player, also when that player was looking.
  assert.deepEqual(screenAtStart(2, 70), { phase: 'cover', viewer: 2, since: 70 });
  assert.deepEqual(screenAtStart(1, 70), { phase: 'cover', viewer: 1, since: 70 });
  // Start screen: the cover goes up for the player to move.
  assert.deepEqual(screenForMenu(board, { current: 2, now: 80 }), { phase: 'cover', viewer: 2, since: 80 });
  const up = screenAtStart(1, 10);
  assert.equal(screenForMenu(up, { current: 1, now: 80 }).phase, 'cover');
  // After the end of the game nothing is hidden any more.
  assert.equal(screenForMenu(screenAtGameOver(), { current: 1, now: 80 }).phase, 'reveal');
});

test('cover: undo inside the own turn keeps the board, undo across a turn (analysis) puts the cover up', () => {
  const board = screenUncovered(screenAtStart(1, 0));
  assert.equal(screenAfterHistory(board, { current: 1, crossed: false, now: 5 }), board);
  assert.deepEqual(screenAfterHistory(board, { current: 2, crossed: true, now: 5 }), { phase: 'cover', viewer: 2, since: 5 });
  // Crossed twice (or a missed turn): the same player is to move, the cover goes up all the same.
  assert.deepEqual(screenAfterHistory(board, { current: 1, crossed: true, now: 5 }), { phase: 'cover', viewer: 1, since: 5 });
  // Stepping back from the end of the game: both sides were up, now the cover.
  assert.deepEqual(screenAfterHistory(screenAtGameOver(), { current: 2, crossed: false, now: 5 }), { phase: 'cover', viewer: 2, since: 5 });
  // Redo into the end of the game shows both sides.
  assert.equal(screenAfterHistory(board, { current: 1, over: true, now: 5 }).phase, 'reveal');
  assert.equal(crossesTurn([{ type: 'turn' }, { type: 'select' }]), false);
  assert.equal(crossesTurn([{ type: 'end' }, { type: 'turn' }]), true);
});

// ---- undo ----

test('undo limit: without analysis undo never leaves the running turn', () => {
  const game = createGame({ geometry: miniGeometry() });
  const rule = (analysis) => undoRule({ analysis, history: game.history, over: game.isOver });
  assert.deepEqual(rule(false), { ok: false, reason: 'nothing_to_undo' });
  assert.deepEqual(rule(true), { ok: false, reason: 'nothing_to_undo' });
  game.selectWheel(1);
  assert.equal(rule(false).ok, true, 'a selection of the own turn');
  game.turn('left');
  game.turn('left');
  assert.equal(rule(false).ok, true, 'steps of the own turn');
  game.endTurn();
  // The last action is the end of player 1's turn: player 2 may not take it back.
  assert.equal(game.currentPlayer, 2);
  assert.deepEqual(rule(false), { ok: false, reason: 'turn_boundary' });
  assert.deepEqual(rule(true), { ok: true, reason: null });
  game.selectWheel(2);
  game.turn('right');
  assert.equal(rule(false).ok, true);
  // Z takes back the whole own move and stops at the boundary.
  const before = game.history.length;
  const count = game.undoMoveLength();
  assert.equal(count, 2);
  game.undoMove();
  assert.equal(game.history.length, before - 2);
  assert.equal(game.currentPlayer, 2, 'still the turn of player 2');
  assert.equal(game.history[game.history.length - 1].action.type, 'end');
  assert.deepEqual(rule(false), { ok: false, reason: 'turn_boundary' });
  // Shift+Z, one action at a time, stops at the same place.
  game.selectWheel(2);
  game.turn('right');
  game.turn('right');
  let undone = 0;
  while (rule(false).ok) {
    game.undo();
    undone += 1;
  }
  assert.equal(undone, 3);
  assert.equal(game.currentPlayer, 2);
});

test('undo limit: in every position of a whole game the allowed undo stays with the player to move', () => {
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner' });
  for (const [wheel, moves] of miniScript()) {
    if (game.isOver) break;
    const player = game.currentPlayer;
    const turnNumber = game.state.turnNumber;
    game.selectWheel(wheel);
    for (const [direction, n] of moves) {
      for (let i = 0; i < n && !game.isOver; i++) game.turn(direction);
    }
    if (game.isOver) break;
    // Mid-turn: undo is allowed, and the move it takes back is all of this player.
    assert.equal(undoRule({ analysis: false, history: game.history, over: false }).ok, true);
    const unit = game.history.slice(game.history.length - game.undoMoveLength());
    assert.ok(unit.every((entry) => entry.action.player === player && entry.action.type !== 'end'));
    assert.ok(unit.every((entry) => entry.before.turnNumber === turnNumber));
    game.endTurn();
    assert.equal(undoRule({ analysis: false, history: game.history, over: false }).reason, 'turn_boundary');
  }
  // Over: both sides were shown, so no undo without analysis mode.
  assert.ok(game.isOver);
  assert.deepEqual(undoRule({ analysis: false, history: game.history, over: true }), { ok: false, reason: 'revealed' });
  assert.deepEqual(undoRule({ analysis: true, history: game.history, over: true }), { ok: true, reason: null });
});

// ---- layout ----

test('layout: one board fills the stage as far as its shape allows, centred', () => {
  for (const [width, height] of [[958, 788], [702, 628], [300, 700], [1200, 300]]) {
    const aspect = 0.65;
    const r = layoutSingle({ width, height, aspect });
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, width + 'x' + height);
    // It touches the stage in one direction (within the rounding of a pixel or two).
    assert.ok(width - r.width <= 2 || height - r.height <= 2, width + 'x' + height);
    assert.ok(Math.abs(r.x - (width - r.width) / 2) <= 1 && Math.abs(r.y - (height - r.height) / 2) <= 1);
  }
});

// ---- the page elements, against a stand-in document ----

function makeScreen() {
  const document = createFakeDocument();
  const boards = [1, 2].map((player) => createBoardView({ document, player, svgNamespace: 'svg' }));
  const screen = createHotSeatScreen({ document, boards, keyHints: SHORT_HINTS });
  return { document, boards, screen };
}

// Draw the page for a viewer as the game stands, with that viewer's lines.
function drawFor(screen, game, viewer, lines, message = '') {
  const view = viewFromState(game.state);
  const status = { ...hotStatus({ state: game.state, view, viewer, board: game.board, locked: [] }), time: '0:00' };
  screen.draw({ view, ui: { selected: game.state.selected, locked: [], debug: false }, status, message, lines, result: null });
}

// Fails when the tree holds anything of the given player: a board, a chip
// drawing in that player's colours, a colour name, or a given tray count.
function assertNothingOf(root, player, trayCount, label) {
  const all = elements(root);
  assert.equal(all.filter((n) => n.getAttribute('data-player') === String(player)).length, 0, label + ': no board of player ' + player);
  for (const node of all) {
    assert.equal(FILLS[player].includes(node.getAttribute('fill')), false, label + ': no chip drawn in a colour of player ' + player);
  }
  const text = serialise(root);
  for (const name of NAMES[player]) assert.equal(text.includes(name), false, label + ': the word ' + name);
  assert.equal(new RegExp('side of player ' + player, 'i').test(text), false, label + ': no label of the side of player ' + player);
  if (trayCount !== null) assert.equal(text.includes(trayCount + ' of 10'), false, label + ': the tray count of player ' + player);
}

test('page: behind the cover there is no board, no status, no message and no log', () => {
  const { boards, screen } = makeScreen();
  const { game } = scriptedGame();
  screen.showBoard(1, game);
  drawFor(screen, game, 1, ['Turn 3: your blue 2 is in the tray (2 of 10)'], 'Your blue 2 is in the tray.');
  assert.ok(serialise(screen.element).includes('blue'));
  screen.showCover(2);
  assert.equal(screen.phase, 'cover');
  const all = elements(screen.element);
  assert.equal(all.some((n) => n.tagName === 'svg' || /board-view/.test(classOf(n))), false, 'no board and no drawing');
  // Only the words of the cover are left.
  assert.equal(screen.element.textContent, 'Player 2, it is your turn.Press Space when only you are looking.Space show my side H all keys N start screen ');
  assert.equal(all.some((n) => n.getAttribute('aria-live') !== null), false, 'no live region behind the cover');
  for (const player of [1, 2]) {
    assertNothingOf(screen.element, player, null, 'cover');
    // The boards themselves are empty, not just out of the page.
    assert.equal(boards[player - 1].visible, false);
    assert.equal(boards[player - 1].element.parentNode, null);
    assert.equal(elements(boards[player - 1].element).some((n) => ['circle', 'g', 'text', 'path'].includes(n.tagName)), false);
    assert.equal(/\d of 10/.test(boards[player - 1].element.textContent), false);
  }
  // Drawing while the cover is up writes nothing.
  const before = serialise(screen.element);
  drawFor(screen, game, 1, ['Turn 3: your blue 2 is in the tray (2 of 10)'], 'secret');
  assert.equal(serialise(screen.element), before);
});

test('page: while one player is looking, no element of the other player exists', () => {
  const { boards, screen } = makeScreen();
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner' });
  // Three pairs of turns: three chips of each side are in the tray. The
  // script moves both sides together, so one chip is taken out of player 1's
  // tray by hand: then the two tray counts differ and can be told apart.
  for (const [wheel, moves] of miniScript().slice(0, 6)) playTurn(game, wheel, moves);
  game.state.sides[0].tray.pop();
  assert.equal(game.state.sides[0].tray.length, 2);
  assert.equal(game.state.sides[1].tray.length, 3);
  for (const viewer of [1, 2]) {
    const hidden = other(viewer);
    screen.showCover(viewer);
    screen.showBoard(viewer, game);
    drawFor(screen, game, viewer, ['Turn 6: ' + FAR_CHIP_TEXT], 'Player ' + hidden + ' turned wheel 2 by 180 degrees clockwise (as you see it).');
    assert.equal(screen.phase, 'board');
    assert.equal(screen.viewer, viewer);
    const all = elements(screen.element);
    // The own board: one, with the ten own chips and the own tray count.
    assert.deepEqual(all.filter((n) => /board-view/.test(classOf(n))).map((n) => n.getAttribute('data-player')), [String(viewer)]);
    assert.equal(all.filter((n) => classOf(n) === 'chip').length, 10);
    const ownTray = game.state.sides[viewer - 1].tray.length;
    assert.ok(serialise(screen.element).includes(ownTray + ' of 10'));
    assert.ok(all.some((n) => FILLS[viewer].includes(n.getAttribute('fill'))));
    // Nothing of the other player, in the page or in the board object that is kept aside.
    assertNothingOf(screen.element, hidden, game.state.sides[hidden - 1].tray.length, 'viewer ' + viewer);
    assert.equal(boards[hidden - 1].element.parentNode, null);
    assert.equal(elements(boards[hidden - 1].element).some((n) => ['circle', 'g', 'text', 'path'].includes(n.tagName)), false);
    for (const name of NAMES[hidden]) assert.equal(serialise(boards[hidden - 1].element).includes(name), false);
    // No chip id anywhere, of either side.
    assert.equal(/p\dc\dn\d/.test(serialise(screen.element)), false);
  }
});

test('page leak: a scripted game shown turn by turn never puts anything of the other side in the page', () => {
  const { screen } = makeScreen();
  const game = createGame({ geometry: miniGeometry(), variant: 'beginner' });
  const seen = { 1: 0, 2: 0 }; // how many events each player has been told
  const events = [];
  const logs = { 1: [], 2: [] };
  const narrators = { 1: createNarrator(1, game.chips), 2: createNarrator(2, game.chips) };
  let pages = 0;
  const tell = (viewer) => {
    let message = '';
    for (const event of events.slice(seen[viewer])) {
      const line = narrators[viewer].describe(event);
      if (!line) continue;
      logs[viewer].push(line.log);
      if (line.message) message = line.log;
    }
    seen[viewer] = events.length;
    return message;
  };
  for (const [wheel, moves] of miniScript()) {
    const viewer = game.currentPlayer;
    const hidden = other(viewer);
    // Cover, then the board with everything since this player last looked.
    screen.showCover(viewer);
    assertNothingOf(screen.element, 1, null, 'cover');
    assertNothingOf(screen.element, 2, null, 'cover');
    screen.showBoard(viewer, game);
    const check = () => {
      drawFor(screen, game, viewer, logs[viewer].slice(-8), tell(viewer));
      drawFor(screen, game, viewer, logs[viewer].slice(-8), '');
      // The two sides move together in this game, so the tray count of the
      // other side is checked by number only when it differs from the own.
      const far = game.state.sides[hidden - 1].tray.length;
      assertNothingOf(screen.element, hidden, far === game.state.sides[viewer - 1].tray.length ? null : far, 'turn ' + game.state.turnNumber + ', viewer ' + viewer);
      pages += 1;
    };
    check();
    events.push(...playTurn(game, wheel, moves));
    if (game.isOver) break;
    check();
  }
  assert.ok(game.isOver && pages > 20);
  for (const viewer of [1, 2]) {
    assert.ok(logs[viewer].includes(FAR_CHIP_TEXT));
    for (const name of NAMES[other(viewer)]) assert.equal(logs[viewer].join(' ').includes(name), false);
  }
});

test('page: at the end of the game both sides are shown, with the result', () => {
  const { screen } = makeScreen();
  const { game } = scriptedGame();
  screen.showCover(1);
  screen.showReveal(game);
  const view = viewFromState(game.state);
  const result = { winner: game.result.winner, title: 'Player ' + game.result.winner + ' wins', reason: 'all 10 chips of player ' + game.result.winner + ' are in the tray' };
  screen.draw({ view, ui: { selected: null, locked: [], debug: false }, status: { player: '', turn: '20', tray: '', wheel: 'none', locked: 'none', time: '1:00' }, message: 'over', lines: [], result });
  assert.equal(screen.phase, 'reveal');
  const all = elements(screen.element);
  assert.deepEqual(all.filter((n) => /board-view/.test(classOf(n))).map((n) => n.getAttribute('data-player')), ['1', '2']);
  assert.equal(all.filter((n) => classOf(n) === 'chip').length, 20);
  const text = screen.element.textContent;
  assert.ok(text.includes(result.title) && text.includes('All 10 chips of player ' + game.result.winner + ' are in the tray.'));
  assert.ok(text.includes('winner') && text.includes('lost'));
  assert.ok(/R restarts/.test(text) && !/Z steps back/.test(text), 'no undo offered without analysis mode');
  // A restart goes back behind the cover: both boards are gone again.
  screen.showCover(2);
  assert.equal(elements(screen.element).some((n) => n.tagName === 'svg'), false);
});

test('page: analysis mode says so on the cover, next to the board and at the end', () => {
  const { screen } = makeScreen();
  const { game } = scriptedGame();
  assert.equal(ANALYSIS_NOTE, 'Analysis mode: hidden information may be revealed (full undo is on).');
  screen.showCover(1, { analysis: true });
  assert.ok(screen.element.textContent.includes(ANALYSIS_NOTE));
  screen.showBoard(1, game, { analysis: true });
  assert.ok(screen.element.textContent.includes(ANALYSIS_NOTE));
  screen.showReveal(game, { analysis: true });
  assert.ok(screen.element.textContent.includes(ANALYSIS_NOTE) && /Z steps back/.test(screen.element.textContent));
  for (const show of [() => screen.showCover(1), () => screen.showBoard(1, game), () => screen.showReveal(game)]) {
    show();
    assert.equal(/analysis/i.test(screen.element.textContent), false);
  }
});

test('board view: switched off, a board holds no drawing, no sample chip and no tray count', () => {
  const document = createFakeDocument();
  const board = createBoardView({ document, player: 2, svgNamespace: 'svg' });
  const { game } = scriptedGame();
  board.setGame(game);
  board.draw(viewFromState(game.state), { selected: null, locked: [], debug: false, banner: null }, { active: true, over: false, badge: 'to move' });
  assert.equal(elements(board.element).filter((n) => classOf(n) === 'chip').length, 10);
  assert.ok(/\d+ of 10/.test(board.element.textContent) && board.element.textContent.includes('green'));
  board.setVisible(false);
  board.draw(viewFromState(game.state), { selected: null, locked: [], debug: false, banner: null }, { active: false, over: false, badge: 'waiting' });
  assert.equal(board.visible, false);
  assert.equal(elements(board.element).some((n) => ['circle', 'g', 'text', 'path', 'rect', 'line'].includes(n.tagName)), false);
  assert.equal(/\d of 10|green|white/.test(board.element.textContent), false);
  assert.ok(board.element.textContent.includes('The side of player 2 is hidden.'));
  // Switched on again it is drawn afresh from the game.
  board.setVisible(true);
  board.draw(viewFromState(game.state), { selected: null, locked: [], debug: false, banner: null }, { active: true, over: false, badge: 'to move' });
  assert.equal(elements(board.element).filter((n) => classOf(n) === 'chip').length, 10);
});

test('animation: with a hidden side the picture of a player still ends equal to the engine state', () => {
  // Player 2 is shown the turn of player 1 after the cover: the wheel turns on
  // the own side, the far chips are heard, and the picture ends up to date.
  const game = createGame({ geometry: miniGeometry() });
  const before = viewFromState(game.state);
  const events = playTurn(game, 1, [['left', 12]]);
  const cues = [];
  const animator = new Animator(before, { onCue: (name) => cues.push(name) });
  animator.enqueue(buildSteps(events, { viewSide: 2, farTick: true }));
  animator.advance(30);
  assert.notEqual(before.wheels[0], 0, 'the wheel is turning in the picture of player 2');
  assert.notEqual(before.wheels[0], game.state.wheels[0]);
  animator.finish();
  assert.deepEqual(before.wheels, game.state.wheels);
  assert.deepEqual(before.sides, viewFromState(game.state).sides);
  assert.ok(cues.includes('tick'));
});
