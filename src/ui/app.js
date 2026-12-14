// The page: start screen, key handling, the solo layout, the layout for two
// players side by side, the mode with a hidden side, the game against the
// computer (which uses one of these two layouts), and the frame loop that
// ties the engine, the animator, the renderer and the sound together. Needs a DOM.

import { createGame } from '../engine/game.js';
import { CHIPS_PER_PLAYER, STARTING_ORDERS, VARIANTS } from '../engine/setup.js';
import { keyToAction, KEY_HINTS, SHORT_HINTS } from './keymap.js';
import {
  ORDER_LABELS,
  VARIANT_LABELS,
  MODE_LIST,
  FIRST_PLAYERS,
  FIRST_PLAYER_LABELS,
  parseQuery,
  pickGeometry,
  geometryNote,
  gameOptions,
  needsStartSeed,
  setupText,
  formatTime,
  moveText,
} from './settings.js';
import { layoutBoards, routeAction, eventBoards, turnBanner, wrongOrderDetail, resultText, penaltyText } from './duo.js';
import { createBoardView } from './boardview.js';
import {
  createNarrator,
  hotStatus,
  screenAtStart,
  screenAfterTurn,
  screenAfterHistory,
  screenAtGameOver,
  screenForMenu,
  screenUncovered,
  coverKeyAccepted,
  undoRule,
  crossesTurn,
  COVER_KEY,
} from './hotseat.js';
import { createHotSeatScreen } from './hotseatview.js';
import { LEVELS, isBuilt, createPolicy, viewFor } from '../ai/index.js';
import {
  COMPUTER_VIEWS,
  COMPUTER_VIEW_LABELS,
  createComputerPlayer,
  undoPlan,
  versusNames,
  versusBanner,
  versusResultText,
  versusPenaltyText,
} from './versus.js';
import { DEFAULT_TIMING, viewFromState, buildSteps, Animator } from './animation.js';
import { createRenderer, drawChip, CHIP_STYLES } from './render.js';
import { createSound } from './sound.js';

const LOG_LINES = 5;
const DUO_LOG_LINES = 3;
const HOT_LOG_LINES = 8;

// Why the engine refused an action, in words.
// noUndo: the mode with a hidden side without analysis, where a finished game cannot be stepped back.
// names: against the computer, the words for the two players (versus.js).
function refusalText(reason, game, action, noUndo = false, names = null) {
  const selected = game.state.selected;
  switch (reason) {
    case 'no_wheel_selected':
      return 'Select a wheel first: keys 1 to 5.';
    case 'wheel_already_turned':
      return 'Wheel ' + selected + ' was already turned in this turn. Press Enter to end the turn, then choose another wheel.';
    case 'must_turn_first':
      return 'Turn a wheel before ending the turn.';
    case 'opponent_just_turned':
      if (names) return 'Wheel ' + action.wheel + ' is locked (greyed out): the computer has just turned it. Choose another wheel for this turn.';
      return 'Wheel ' + action.wheel + ' is locked (greyed out): player ' + game.state.lastTurn.player + ' has just turned it. Player ' + game.currentPlayer + ', choose another wheel for this turn.';
    case 'three_in_a_row':
      return 'Wheel ' + action.wheel + ' is locked (greyed out): you turned it three turns in a row. Choose another wheel for this turn.';
    case 'game_over':
      return noUndo ? 'The game is over. R restarts.' : 'The game is over. Z steps back, R restarts.';
    case 'turn_boundary':
      return 'Undo stops at the start of your turn: the turn before it belongs to the other player. Full undo is the option "Allow full undo" on the start screen.';
    case 'revealed':
      return 'The game is over and both sides are shown: no undo. R restarts. Full undo is the option "Allow full undo" on the start screen.';
    case 'computer_first':
      return 'Nothing to undo: only the computer has moved so far.';
    case 'own_turn_only':
      return 'Shift+Z takes back single actions of your running turn only. Z takes back your last turn together with the reply of the computer.';
    case 'nothing_to_undo':
      return 'Nothing to undo: this is the start of the game.';
    case 'nothing_to_redo':
      return 'Nothing to redo.';
    default:
      return 'Not possible (' + reason + ').';
  }
}

// geometries: { default, presets: { name: preset } }, embedded by the build.
export function createApp({ document, window, geometries }) {
  const $ = (id) => document.getElementById(id);
  const svg = $('board');
  const sound = createSound(window);
  const settings = parseQuery(window.location.search);
  // From the address. The audio context waits for the first key press or click.
  sound.setEnabled(settings.sound);
  // The preset in use: from the address when it names an embedded preset, else the default.
  let geometry = pickGeometry(geometries, settings.geometry);
  settings.geometry = geometry.name;

  let game = null;
  let view = null;
  let animator = null;
  let renderer = null;
  const viewSide = 1; // solo: the player whose side is on screen
  // Two players side by side: one board per player, made once. Both are visible.
  let duo = false;
  const boards = [1, 2].map((player) => createBoardView({ document, player, svgNamespace: svg.namespaceURI }));
  for (const board of boards) $('duo-stage').insertBefore(board.element, $('duo-notice'));
  // Two players, one hidden: the same two boards, one at a time, in a page of
  // their own. While that mode runs they are not in the side by side stage.
  let hot = false;
  const hotScreen = createHotSeatScreen({ document, boards, keyHints: SHORT_HINTS });
  document.body.insertBefore(hotScreen.element, $('help'));
  // What is on screen in that mode (cover, one board or both, see hotseat.js).
  let screen = null;
  // Per player: the picture as that player last saw it, the length of the
  // history then, and the turn. The moves since are shown when the cover goes.
  let seen = {};
  let narrators = {};
  let hotLogs = { 1: [], 2: [] };
  let hotMessage = '';
  let lastViewer = 1;
  // Against the computer: { seat, hidden, seed, names, player } (versus.js),
  // null in every other mode. The game then runs in the layout of the hidden
  // mode (one board, no cover) or in the side by side layout.
  let vs = null;
  // What the computer did in a turn, by the engine event that ends the turn.
  let computerTurns = new WeakMap();
  // True from an action of the computer until the picture has caught up.
  let computerShowing = false;
  // Who ended the turn that was shown last.
  let lastEndedBy = null;
  const now = () => window.performance.now();
  let duoLayout = null;
  let stageKey = '';
  let lastRoute = null;
  // banner: solo end of game. result: two players end of game. notice: a
  // message across the boards (classic penalty) until the next move.
  const ui = { debug: settings.debug, fast: settings.fast, banner: null, result: null, notice: null, help: false, confirmRestart: false };
  const timer = { elapsed: 0, started: false };
  let logLines = [];
  // The turn the picture is in. It follows the animation, not the engine.
  let shownTurn = 1;
  let lastFrame = null;
  const shown = {}; // last text written per element, to avoid needless DOM writes

  function setText(id, text) {
    if (shown[id] === text) return;
    shown[id] = text;
    $(id).textContent = text;
  }

  // The message line exists once per layout: only one of them is on screen.
  function say(text) {
    if (hot) {
      // Kept apart: the page of the hidden mode writes it only while a board is up.
      hotMessage = text;
      return;
    }
    setText('message', text);
    setText('duo-message', text);
  }

  function fillList(list, lines) {
    while (list.firstChild) list.removeChild(list.firstChild);
    for (const line of lines) {
      const li = document.createElement('li');
      li.textContent = line;
      list.appendChild(li);
    }
  }

  function log(text) {
    if (hot) return hotLog(text, [1, 2]);
    logLines.push('Turn ' + shownTurn + ': ' + text);
    if (logLines.length > LOG_LINES) logLines = logLines.slice(-LOG_LINES);
    fillList($('log'), logLines);
    fillList($('duo-log'), logLines.slice(-DUO_LOG_LINES));
  }

  // The mode with a hidden side keeps one log per player.
  function hotLog(text, players) {
    for (const player of players) hotLogs[player].push('Turn ' + shownTurn + ': ' + text);
    return undefined;
  }

  function chipName(id) {
    const chip = game.chips[id];
    return CHIP_STYLES[chip.colour].name + ' ' + chip.number;
  }

  function placeName(loc) {
    if (loc.type === 'chute') return 'the ' + loc.chute + ' chute';
    if (loc.type === 'tray') return 'the tray';
    return 'wheel ' + loc.wheel;
  }

  function isSolo() {
    return game.rules.mode === 'solo';
  }

  // ---- start screen ----

  function radio(parent, name, value, checked, text) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = String(value);
    input.checked = checked;
    label.appendChild(input);
    label.appendChild(document.createTextNode(' ' + text));
    parent.appendChild(label);
    return input;
  }

  // The key list, in the panel of the solo layout and in the help overlay.
  function buildHints(table, flagPrefix) {
    for (const hint of KEY_HINTS) {
      const row = document.createElement('tr');
      const key = document.createElement('th');
      key.scope = 'row';
      const kbd = document.createElement('kbd');
      kbd.textContent = hint.keys;
      key.appendChild(kbd);
      const text = document.createElement('td');
      text.textContent = hint.text;
      if (hint.flag) {
        // The current setting is written after the hint, for example (on) or (off).
        const state = document.createElement('strong');
        state.id = flagPrefix + hint.flag;
        text.appendChild(document.createTextNode(' '));
        text.appendChild(state);
      }
      row.appendChild(key);
      row.appendChild(text);
      table.appendChild(row);
    }
  }

  function checkedValue(name) {
    const input = document.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : null;
  }

  // The options for two players can only be set when that mode is ticked.
  function showModeOptions() {
    const mode = checkedValue('mode');
    const computer = mode === 'vs_computer';
    $('two-player-fieldset').disabled = mode !== 'side_by_side' && mode !== 'hot_seat' && !computer;
    $('computer-fieldset').disabled = !computer;
    // Full undo belongs to the views with a hidden side only.
    $('analysis-option').disabled = mode !== 'hot_seat' && !(computer && checkedValue('view') === 'hidden');
  }

  function buildStartScreen() {
    for (const mode of MODE_LIST) {
      const input = radio($('mode-options'), 'mode', mode.id, mode.id === settings.mode, mode.label + (mode.built ? '' : ' (not built yet)'));
      input.disabled = !mode.built;
      if (!mode.built) input.parentNode.className = 'unbuilt';
      input.addEventListener('change', showModeOptions);
    }
    for (const first of FIRST_PLAYERS) {
      const input = radio($('first-options'), 'first', first, first === settings.firstPlayer, FIRST_PLAYER_LABELS[first]);
      input.setAttribute('aria-describedby', 'first-label');
    }
    for (const seat of [1, 2]) {
      radio($('seat-options'), 'seat', seat, seat === settings.seat, 'Player ' + seat).setAttribute('aria-describedby', 'seat-label');
    }
    for (const level of LEVELS) {
      const built = isBuilt(level.id);
      const input = radio($('level-options'), 'level', level.id, level.id === settings.level, level.label + (built ? '' : ' (not built yet)'));
      input.disabled = !built;
      if (!built) input.parentNode.className = 'unbuilt';
      input.setAttribute('aria-describedby', 'level-label');
    }
    for (const name of COMPUTER_VIEWS) {
      const input = radio($('view-options'), 'view', name, name === settings.computerView, COMPUTER_VIEW_LABELS[name]);
      input.setAttribute('aria-describedby', 'view-label');
      input.addEventListener('change', showModeOptions);
    }
    $('seed-option').value = settings.seed === null ? '' : String(settings.seed);
    $('three-option').checked = settings.threeInARowLimit;
    $('penalty-option').checked = settings.classicPenalty;
    $('analysis-option').checked = settings.analysis;
    showModeOptions();
    buildHints($('hints'), 'flag-');
    buildHints($('help-hints'), 'help-flag-');
    for (const hint of SHORT_HINTS) {
      const kbd = document.createElement('kbd');
      kbd.textContent = hint.keys;
      $('duo-keys').appendChild(kbd);
      $('duo-keys').appendChild(document.createTextNode(' ' + hint.text + ' '));
    }
    const orders = $('order-options');
    STARTING_ORDERS.forEach((order, i) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'order';
      input.value = order;
      input.checked = order === settings.startingOrder;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + ORDER_LABELS[order] + ' '));
      const kbd = document.createElement('kbd');
      kbd.textContent = String(i + 1);
      label.appendChild(kbd);
      orders.appendChild(label);
    });
    const variants = $('variant-options');
    for (const variant of VARIANTS) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'variant';
      input.value = variant;
      input.checked = variant === settings.variant;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + VARIANT_LABELS[variant]));
      variants.appendChild(label);
    }
    const names = Object.keys(geometries.presets);
    for (const name of names) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'geometry';
      input.value = name;
      input.checked = name === geometry.name;
      input.addEventListener('change', () => showGeometryNote(name));
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + geometryNote(name, geometries.presets[name]).label + (name === geometries.default ? ', default' : '')));
      $('geometry-options').appendChild(label);
    }
    $('geometry-fieldset').hidden = names.length < 2;
    $('start-button').addEventListener('click', () => {
      sound.unlock();
      startFromScreen();
    });
    $('sound-option').checked = sound.enabled;
    $('sound-option').addEventListener('change', (event) => setSound(event.target.checked));
    showGeometryNote(geometry.name);
  }

  // Sound on or off, from a key press or a click. Switching it on creates the
  // audio context, which browsers only allow in a user action.
  function setSound(on) {
    sound.setEnabled(on, true);
    settings.sound = sound.enabled;
    $('sound-option').checked = sound.enabled;
  }

  // The start screen describes the preset that is ticked there.
  function showGeometryNote(name) {
    $('geometry-note-start').textContent = geometryNote(name, geometries.presets[name]).long;
  }

  function startScreenOpen() {
    return !$('start').hidden;
  }

  function showStartScreen() {
    $('start').hidden = false;
    $('resume-hint').hidden = game === null;
    const checked = document.querySelector('input[name="order"]:checked');
    if (checked) checked.focus();
  }

  function startFromScreen() {
    const order = document.querySelector('input[name="order"]:checked');
    const variant = document.querySelector('input[name="variant"]:checked');
    if (order) settings.startingOrder = order.value;
    if (variant) settings.variant = variant.value;
    const preset = document.querySelector('input[name="geometry"]:checked');
    if (preset) settings.geometry = preset.value;
    const mode = checkedValue('mode');
    if (mode) settings.mode = mode;
    if (settings.mode !== 'solo') {
      const first = checkedValue('first');
      settings.firstPlayer = first === 'random' ? 'random' : Number(first) === 2 ? 2 : 1;
      const seed = $('seed-option').value.trim();
      settings.seed = /^\d{1,10}$/.test(seed) ? Number(seed) % 4294967296 : null;
      settings.threeInARowLimit = $('three-option').checked;
      settings.classicPenalty = $('penalty-option').checked;
      if (settings.mode === 'vs_computer') {
        settings.seat = Number(checkedValue('seat')) === 2 ? 2 : 1;
        if (isBuilt(checkedValue('level'))) settings.level = checkedValue('level');
        if (COMPUTER_VIEWS.includes(checkedValue('view'))) settings.computerView = checkedValue('view');
      }
      const hidden = settings.mode === 'hot_seat' || (settings.mode === 'vs_computer' && settings.computerView === 'hidden');
      settings.analysis = hidden && $('analysis-option').checked;
    }
    startGame();
  }

  function startScreenKey(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      startFromScreen();
      return;
    }
    if (event.key === 'Escape' && game !== null) {
      event.preventDefault();
      $('start').hidden = true;
      return;
    }
    // Typing in the seed field is not a shortcut.
    if (event.target && event.target.id === 'seed-option') return;
    if ((event.key === 'p' || event.key === 'P') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // P ticks the next mode that is built.
      const inputs = [...document.querySelectorAll('input[name="mode"]')].filter((input) => !input.disabled);
      const next = inputs[(inputs.findIndex((input) => input.checked) + 1) % inputs.length];
      if (next) {
        next.checked = true;
        next.focus();
        showModeOptions();
      }
    }
    if (/^[1-3]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const inputs = document.querySelectorAll('input[name="order"]');
      const input = inputs[Number(event.key) - 1];
      if (input) {
        input.checked = true;
        input.focus();
      }
    }
    if ((event.key === 'm' || event.key === 'M') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      setSound(!sound.enabled);
    }
    if ((event.key === 'g' || event.key === 'G') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // G ticks the next geometry preset.
      const inputs = [...document.querySelectorAll('input[name="geometry"]')];
      const next = inputs[(inputs.findIndex((input) => input.checked) + 1) % inputs.length];
      if (next) {
        next.checked = true;
        next.focus();
        showGeometryNote(next.value);
      }
    }
  }

  // ---- game ----

  function makeRenderer() {
    renderer = createRenderer(svg, { board: game.board, sideIndex: viewSide - 1, chips: game.chips });
    const legend = $('legend');
    while (legend.firstChild) legend.removeChild(legend.firstChild);
    const colours = viewSide === 1 ? [1, 2] : [3, 4];
    for (const colour of colours) {
      const item = document.createElement('li');
      const sample = document.createElementNS(svg.namespaceURI, 'svg');
      sample.setAttribute('viewBox', '-11 -11 22 22');
      sample.setAttribute('class', 'legend-chip');
      sample.setAttribute('aria-hidden', 'true');
      drawChip(sample, sample, colour, 1, 10);
      item.appendChild(sample);
      item.appendChild(document.createTextNode(' ' + CHIP_STYLES[colour].name + ' (' + CHIP_STYLES[colour].cue + ')'));
      legend.appendChild(item);
    }
  }

  function startGame() {
    geometry = pickGeometry(geometries, settings.geometry);
    $('geometry-note').textContent = geometryNote(geometry.name, geometry.preset).short;
    // A random starting player needs a seed. Without one in the settings a
    // new one is drawn for every game, and shown with the settings.
    const drawn = { ...settings };
    if (needsStartSeed(settings) && settings.seed === null) drawn.seed = Math.floor(Math.random() * 4294967296);
    game = createGame(gameOptions(drawn, geometry));
    const computer = settings.mode === 'vs_computer';
    duo = settings.mode === 'side_by_side' || (computer && settings.computerView === 'both');
    hot = settings.mode === 'hot_seat' || (computer && settings.computerView === 'hidden');
    vs = null;
    computerShowing = false;
    computerTurns = new WeakMap();
    if (computer) {
      // The policy draws from the seed of the game, or from a new one.
      const seed = drawn.seed !== null ? drawn.seed : Math.floor(Math.random() * 4294967296);
      const level = settings.level;
      vs = {
        seat: settings.seat,
        hidden: hot,
        seed,
        level,
        names: versusNames(settings.seat),
        player: createComputerPlayer({
          humanSeat: settings.seat,
          policy: createPolicy(level, { seed }),
          viewOf: (running, player) => viewFor(level, running, player),
        }),
      };
    }
    for (const board of boards) board.setTitle(vs ? vs.names.board(board.player) : 'Player ' + board.player);
    $('game').hidden = duo || hot;
    $('duo').hidden = !duo;
    hotScreen.element.hidden = !hot;
    view = viewFromState(game.state);
    const timing = { ...DEFAULT_TIMING, msPerDegree: DEFAULT_TIMING.msPerDegree / settings.speed, moveMs: DEFAULT_TIMING.moveMs / settings.speed };
    animator = new Animator(view, { timing, onCue: (name) => sound.play(name), onEvent: onShown });
    animator.fast = ui.fast;
    ui.banner = null;
    ui.result = null;
    ui.notice = null;
    ui.confirmRestart = false;
    timer.elapsed = 0;
    timer.started = false;
    logLines = [];
    hotLogs = { 1: [], 2: [] };
    hotMessage = '';
    shownTurn = game.state.turnNumber;
    log('game started');
    if (hot) {
      // Nothing of an earlier game stays in the other layouts, and no board
      // is up: the game starts behind the cover for the player who starts.
      clearOtherLayouts();
      if (vs) {
        // One person looks: no cover. The board of the human stays up, and
        // the board of the computer is not in the page until the game is over.
        narrators = { [vs.seat]: makeNarrator(vs.seat) };
        seen = {};
        lastViewer = vs.seat;
        screen = { phase: 'board', viewer: vs.seat, since: null };
        hotScreen.showBoard(vs.seat, game, hotOptions());
      } else {
        narrators = { 1: makeNarrator(1), 2: makeNarrator(2) };
        seen = { 1: snapshot(), 2: snapshot() };
        lastViewer = game.currentPlayer;
        screen = screenAtStart(game.currentPlayer, now());
        hotScreen.showCover(screen.viewer, { analysis: settings.analysis });
      }
    } else {
      hotScreen.clear();
      screen = null;
      if (duo) {
        for (const board of boards) {
          $('duo-stage').insertBefore(board.element, $('duo-notice'));
          board.setVisible(true);
          board.setGame(game);
        }
        stageKey = '';
      } else {
        makeRenderer();
      }
    }
    $('start').hidden = true;
    const setup = setupText(drawn, game.setup.firstPlayer) + (vs ? ', computer seed ' + vs.seed : '');
    setText('status-setup', setup);
    setText('help-setup', 'This game: ' + setup + '.');
    setText('help-geometry', geometryNote(geometry.name, geometry.preset).short);
    if (vs) say(startText());
    else say((duo ? 'Player ' + game.currentPlayer + ' starts. ' : '') + 'Select a wheel with keys 1 to 5, turn it with Left and Right, end the turn with Enter.');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // ---- two players, one hidden ----

  // Empty the solo layout and the side by side layout: their pictures, texts
  // and logs. The hidden mode leaves nothing of a game in the page but its own.
  function clearOtherLayouts() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    fillList($('legend'), []);
    fillList($('log'), []);
    fillList($('duo-log'), []);
    for (const id of ['message', 'duo-message', 'status-turn', 'status-tray', 'status-wheel', 'status-locked', 'duo-turn', 'duo-wheel', 'duo-locked', 'duo-turn-banner', 'duo-notice', 'duo-result-title', 'duo-result-reason']) setText(id, '');
  }

  // The game as it stands, for the player who stops looking now.
  function snapshot() {
    return { view: viewFromState(game.state), index: game.history.length, turn: game.state.turnNumber };
  }

  // Against the computer the lines say "the computer" instead of "player N".
  function makeNarrator(viewer) {
    if (!vs) return createNarrator(viewer, game.chips);
    return createNarrator(viewer, game.chips, { otherName: 'the computer', penaltyLine: (event) => versusPenaltyText(event, vs.seat) });
  }

  // A narrator for a player who has seen the first index actions of the
  // history: it has counted the wheel steps of the turn that was running then.
  function narratorAt(viewer, index) {
    const narrator = makeNarrator(viewer);
    let from = index;
    while (from > 0 && game.history[from - 1].action.type !== 'end') from -= 1;
    for (const entry of game.history.slice(from, index)) {
      for (const event of entry.events) narrator.describe(event);
    }
    return narrator;
  }

  function hotOptions() {
    return { analysis: settings.analysis };
  }

  // The end of the game in words, from the engine state.
  function resultNow() {
    const result = game.result;
    let options = { chipCount: CHIPS_PER_PLAYER, ordered: game.rules.variant !== 'beginner' };
    if (result.reason === 'wrong_order') {
      // The game stops with the chip that left out of order: it is the last one in that tray.
      const tray = game.state.sides[result.loser - 1].tray;
      const detail = wrongOrderDetail(game.chips, tray, tray[tray.length - 1]);
      options = { ...options, detail, colourName: CHIP_STYLES[detail.colour].name };
    }
    if (vs) return versusResultText(result, { ...options, humanSeat: vs.seat });
    return resultText(result, options);
  }

  // ---- against the computer ----

  // True while the computer is to move (in the engine).
  function computerToMove() {
    return vs !== null && game !== null && vs.player.busy(game);
  }

  // True while the human has to wait: the computer is to move, or its last
  // actions are still being shown.
  function computerMoving() {
    return computerToMove() || (vs !== null && computerShowing);
  }

  const YOUR_MOVE = 'Your move: keys 1 to 5 select a wheel.';

  // True for the shown event with which the move passes from the computer
  // to the human.
  function yourMoveNow(event) {
    return vs !== null && event.type === 'turn_started' && event.player === vs.seat && lastEndedBy === vs.player.seat && !game.isOver && !computerToMove();
  }

  function startText() {
    return computerToMove() ? 'The computer starts. Computer is moving.' : 'You start. Select a wheel with keys 1 to 5, turn it with Left and Right, end the turn with Enter.';
  }

  // After undo or redo against the computer: the board of the human is up
  // (a finished game that was stepped back is hidden again), and the lines
  // start again from here.
  function versusAfterHistory() {
    vs.player.reset();
    computerShowing = false;
    if (!hot) return;
    if (screen.phase !== 'board') {
      screen = { phase: 'board', viewer: vs.seat, since: null };
      hotScreen.showBoard(vs.seat, game, hotOptions());
    }
    narrators[vs.seat] = narratorAt(vs.seat, game.history.length);
  }

  // Let the computer do the next thing: think, or make one key step. Its
  // actions go through the engine like those of a human and are shown with
  // the same animation. In fast mode the whole turn is made at once.
  function driveComputer() {
    for (let guard = 0; guard < 5000; guard++) {
      const step = vs.player.advance({ game, now: now(), idle: animator.idle, fast: ui.fast });
      if (!step) return;
      computerShowing = true;
      timer.started = true;
      if (step.action.type === 'end') {
        // Said when the end of the turn is shown: wheel and key steps.
        let from = game.history.length - 1;
        while (from > 0 && game.history[from - 1].action.type !== 'end') from -= 1;
        const steps = game.history.slice(from).filter((entry) => entry.action.type === 'turn').length;
        const ended = step.result.events.find((event) => event.type === 'turn_ended');
        if (ended && ended.wheel !== null) {
          const degrees = steps * game.board.wheels[ended.wheel - 1].keyStep;
          computerTurns.set(ended, 'the computer turned wheel ' + ended.wheel + ': ' + steps + (steps === 1 ? ' key step' : ' key steps') + ', ' + degrees + ' degrees in all');
        }
      }
      show(step.result.events, step.action.type === 'turn');
      if (!ui.fast) return;
    }
  }

  // Change what is on screen. The picture must be up to date (animator
  // finished) before a cover goes up, because the player who was looking
  // will later be shown everything since this moment.
  function setScreen(next) {
    if (next === screen) return;
    if (screen.phase === 'board') seen[screen.viewer] = snapshot();
    screen = next;
    if (next.phase === 'cover') {
      hotMessage = '';
      hotScreen.showCover(next.viewer, hotOptions());
    } else if (next.phase === 'reveal') {
      ui.result = resultNow();
      hotMessage = ui.result.title + ': ' + ui.result.reason + '. Both sides are shown. ' + (settings.analysis ? 'Z steps back, ' : '') + 'R restarts.';
      hotScreen.showReveal(game, hotOptions());
    }
  }

  // The cover key was pressed: show the side of the player the cover was up
  // for, and then everything that happened since that player last looked.
  function uncover() {
    screen = screenUncovered(screen);
    const viewer = screen.viewer;
    const from = seen[viewer];
    lastViewer = viewer;
    view = from.view;
    animator.reset(view);
    shownTurn = from.turn;
    ui.result = null;
    narrators[viewer] = narratorAt(viewer, from.index);
    hotScreen.showBoard(viewer, game, hotOptions());
    hotMessage = 'Player ' + viewer + ', turn ' + game.state.turnNumber + '. Select a wheel with keys 1 to 5, turn it with Left and Right, end the turn with Enter.';
    const events = [];
    for (const entry of game.history.slice(from.index)) events.push(...entry.events);
    // The picture now belongs to the animator: the stored copy is replaced when the cover goes up again.
    seen[viewer] = null;
    if (events.length > 0) show(events, false);
  }

  // After undo or redo in the hidden mode: stay, or put the cover up.
  function afterHistory(actions) {
    const crossed = crossesTurn(actions);
    const next = screenAfterHistory(screen, { current: game.currentPlayer, over: game.isOver, crossed, now: now() });
    if (next === screen) {
      narrators[screen.viewer] = narratorAt(screen.viewer, game.history.length);
      return;
    }
    // The history changed under both players: both start again from here.
    seen = { 1: snapshot(), 2: snapshot() };
    setScreen(next);
  }

  // The hidden mode: every line comes from the narrator of the player who is
  // looking (see show), so nothing about the other side can be said.
  function onShownHot(event, step) {
    const decided = (event.type === 'loss' && event.reason === 'wrong_order') || (event.type === 'win' && event.reason === 'finished');
    if (decided && game.result) {
      setScreen(screenAtGameOver());
      hotLog(ui.result.title + ': ' + ui.result.reason, [1, 2]);
      return;
    }
    if (screen.phase !== 'board') return;
    // Against the computer: its turn was shown, the human is next.
    if (yourMoveNow(event)) hotMessage += (hotMessage ? ' ' : '') + YOUR_MOVE;
    if (!step || !step.line) return;
    hotLog(step.line.log, [screen.viewer]);
    if (step.line.message) hotMessage = step.line.log.charAt(0).toUpperCase() + step.line.log.slice(1) + '.';
  }

  // Called by the animator when an event has been shown on screen.
  function onShown(event, step) {
    if (event.type === 'turn_started') shownTurn = event.turnNumber;
    if (event.type === 'turn_ended') lastEndedBy = event.player;
    if (hot) return onShownHot(event, step);
    if (duo) return onShownDuo(event);
    const own = event.side === viewSide;
    if (event.type === 'chip_moved') {
      if (own) log(chipName(event.chip) + ' from ' + placeName(event.from) + ' to ' + placeName(event.to));
      else log('a hidden chip changed place on the far side');
      return undefined;
    }
    if (event.type === 'chip_in_tray') {
      if (own) say('Chip ' + chipName(event.chip) + ' is in the tray (' + event.position + ' of ' + CHIPS_PER_PLAYER + ').');
      else log('a hidden chip reached the far tray');
      return undefined;
    }
    if (event.type === 'note') {
      log('note: a hidden chip on the far side left in the wrong order (this does not count)');
      return undefined;
    }
    if (event.type === 'loss' && event.reason === 'wrong_order') {
      const text = 'Chip ' + chipName(event.chip) + ' reached the tray out of order.';
      ui.banner = { kind: 'lose', title: 'You lose', lines: [text, 'Z steps back, R restarts.'] };
      say('You lose. ' + text + ' Z steps back, R restarts.');
      return undefined;
    }
    if (event.type === 'win' && event.reason === 'finished') {
      const text = 'All ' + CHIPS_PER_PLAYER + ' chips are in the tray, in ' + game.state.turnNumber + ' turns and ' + formatTime(timer.elapsed) + '.';
      ui.banner = { kind: 'win', title: 'Solved', lines: [text, 'Z steps back, R restarts.'] };
      say('Solved. ' + text + ' R restarts.');
    }
    return undefined;
  }

  // Two players: both sides are on screen, so every line names the player.
  function onShownDuo(event) {
    // A chip is seen on the board of its owner only (see eventBoards).
    const nameOf = (player) => (vs ? vs.names.object(player) : 'player ' + player);
    const owner = eventBoards(event).length === 1 ? nameOf(eventBoards(event)[0]) : null;
    if (event.type === 'chip_moved') {
      if (event.to.type !== 'tray') log(owner + ': ' + chipName(event.chip) + ' from ' + placeName(event.from) + ' to ' + placeName(event.to));
      return;
    }
    if (event.type === 'chip_in_tray') {
      const text = chipName(event.chip) + ' is in the tray (' + event.position + ' of ' + CHIPS_PER_PLAYER + ')';
      log(owner + ': ' + text);
      say((vs ? vs.names.subject(event.owner) : 'Player ' + event.owner) + ': ' + text + '.');
      return;
    }
    if (event.type === 'turn_ended') {
      const told = computerTurns.get(event);
      if (told) {
        log(told);
        say(told.charAt(0).toUpperCase() + told.slice(1) + '.');
        return;
      }
      log(nameOf(event.player) + ' ended the turn' + (event.wheel === null ? ' without a move' : ' on wheel ' + event.wheel));
      return;
    }
    if (yourMoveNow(event)) {
      say(($('duo-message').textContent + ' ' + YOUR_MOVE).trim());
      return;
    }
    if (event.type === 'penalty' || event.type === 'turn_skipped') {
      // Classic penalty: said in the message line and across the boards.
      const text = vs ? versusPenaltyText(event, vs.seat) : penaltyText(event, event.type === 'turn_skipped' ? (event.player === 1 ? 2 : 1) : null);
      ui.notice = text;
      log(text);
      say(text);
      return;
    }
    const decided = (event.type === 'loss' && event.reason === 'wrong_order') || (event.type === 'win' && event.reason === 'finished');
    if (!decided || !game.result) return;
    const result = game.result;
    let options = { chipCount: CHIPS_PER_PLAYER, ordered: game.rules.variant !== 'beginner' };
    if (result.reason === 'wrong_order') {
      const detail = wrongOrderDetail(game.chips, game.state.sides[result.loser - 1].tray, event.chip);
      options = { ...options, detail, colourName: CHIP_STYLES[detail.colour].name };
    }
    ui.result = vs ? versusResultText(result, { ...options, humanSeat: vs.seat }) : resultText(result, options);
    ui.notice = null;
    log(ui.result.title + ': ' + ui.result.reason);
    say(ui.result.title + ': ' + ui.result.reason + '. Z steps back, R restarts.');
  }

  // After undo: the screen jumps to the engine state.
  function snapToGame() {
    view = viewFromState(game.state);
    animator.reset(view);
    shownTurn = game.state.turnNumber;
    ui.banner = null;
    ui.result = null;
    ui.notice = null;
  }

  function show(events, keyStep) {
    if (hot) {
      // Shown to the player who is looking only. Each step gets its words
      // here, in order, from that player's narrator.
      const viewer = vs ? vs.seat : screen.viewer;
      const steps = buildSteps(events, { viewSide: viewer, keyStep, timing: animator.timing, farTick: true });
      for (const step of steps) {
        const event = step.kind === 'rotate' ? { type: 'wheel_rotated', wheel: step.wheel, delta: step.delta } : step.event;
        step.line = narrators[viewer].describe(event);
      }
      return animator.enqueue(steps);
    }
    return animator.enqueue(buildSteps(events, { viewSide, viewSides: duo ? boards.map((board) => board.player) : null, keyStep, timing: animator.timing }));
  }

  // Carry out an action. A game action (select, turn, end) is always the
  // move of the player whose turn it is: there is no way to name another one.
  function act(action) {
    if (action.type !== 'restart') ui.confirmRestart = false;
    lastRoute = routeAction(action, game.currentPlayer);
    const mover = duo && !vs && lastRoute.scope === 'player' ? 'Player ' + lastRoute.player + ': ' : '';
    const names = vs ? vs.names : null;
    // Against the computer the human has no key for the game while the
    // computer is to move: not for a move and not for undo or redo.
    if (computerMoving() && ['select', 'turn', 'end', 'undo', 'undo_step', 'redo', 'redo_step'].includes(action.type)) {
      return say('Computer is moving. Wait for its move, then it is your turn.');
    }
    switch (action.type) {
      case 'select': {
        const r = game.selectWheel(action.wheel);
        if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
        ui.notice = null;
        const step = game.board.wheels[action.wheel - 1].keyStep;
        if (r.events[0].penalty) {
          return say(mover + 'wheel ' + action.wheel + ' selected. ' + (vs ? 'The computer' : 'Player ' + game.state.lastTurn.player) + ' has just turned it: under the classic penalty you may turn it, but then you miss your next turn.');
        }
        return say(mover + (mover ? 'wheel ' : 'Wheel ') + action.wheel + ' selected. Left and Right turn it by ' + step + ' degrees.');
      }
      case 'turn': {
        const r = game.turn(action.direction);
        if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
        timer.started = true;
        ui.notice = null;
        say(mover + (mover ? 'turning wheel ' : 'Turning wheel ') + game.state.selected + '. Enter ends the turn.');
        return show(r.events, true);
      }
      case 'end': {
        const r = game.endTurn();
        if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
        if (vs) say(computerToMove() ? 'Computer is moving.' : 'You move again. Select a wheel with keys 1 to 5.');
        else say((isSolo() ? 'Turn ' : 'Player ' + game.currentPlayer + ', turn ') + game.state.turnNumber + '. Select a wheel with keys 1 to 5.');
        show(r.events, false);
        if (hot && !vs) {
          // The move passes: the cover goes up at once, for the next player.
          const next = screenAfterTurn(screen, { current: game.currentPlayer, over: game.isOver, now: now() });
          if (next !== screen) {
            animator.finish();
            setScreen(next);
          }
        }
        return undefined;
      }
      case 'undo':
      case 'undo_step': {
        // Z: one wheel move (the selection, all its steps and the end of the
        // turn). Shift+Z: one single action.
        if (vs) {
          // Z: the running turn of the human, or at its start the reply of
          // the computer and the turn of the human before it. Shift+Z: one
          // action of the running turn (see undoPlan in versus.js).
          const plan = undoPlan({ kind: action.type === 'undo' ? 'move' : 'step', history: game.history, humanSeat: vs.seat, hidden: vs.hidden, analysis: settings.analysis, over: game.isOver });
          if (!plan.ok) return say(refusalText(plan.reason, game, action, true, names));
          const undone = [];
          for (let k = 0; k < plan.count; k++) undone.push(game.undo().events[0].action);
          animator.finish();
          snapToGame();
          versusAfterHistory();
          const what = plan.reply ? 'your last turn and the reply of the computer' : moveText(undone);
          // The log keeps the lines of what was taken back, so it says so.
          log('undone: ' + what);
          return say('Undone: ' + what + '. ' + (game.history.length === 0 ? 'This is the start of the game. ' : '') + 'Y redoes.');
        }
        if (hot) {
          // Without analysis mode undo stays inside the running turn.
          const rule = undoRule({ analysis: settings.analysis, history: game.history, over: game.isOver });
          if (!rule.ok) return say(refusalText(rule.reason, game, action, true));
        }
        const r = action.type === 'undo' ? game.undoMove() : game.undo();
        if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
        animator.finish();
        snapToGame();
        const left = game.history.length === 0 ? 'This is the start of the game.' : 'Z undoes a wheel move, Shift+Z one action.';
        say('Undone: ' + moveText(r.events.map((e) => e.action)) + '. ' + left + ' Y redoes.');
        if (hot) afterHistory(r.events.map((e) => e.action));
        return undefined;
      }
      case 'redo':
      case 'redo_step': {
        // Y: one wheel move. Shift+Y: one single action.
        let steps;
        if (action.type === 'redo') {
          const r = game.redoMove();
          if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
          steps = r.steps;
        } else {
          const next = game.redoStack[game.redoStack.length - 1];
          const r = game.redo();
          if (!r.ok) return say(refusalText(r.reason, game, action, hot && !settings.analysis, names));
          steps = [{ action: next, events: r.events }];
        }
        say('Redone: ' + moveText(steps.map((step) => step.action)) + '.');
        if (hot && !vs && crossesTurn(steps.map((step) => step.action))) {
          // Analysis mode only: the move passed, so nothing is played out on
          // the board of the player who was looking.
          animator.finish();
          snapToGame();
          afterHistory(steps.map((step) => step.action));
          return undefined;
        }
        // Shown action by action, so that every key step has its click.
        for (const step of steps) show(step.events, step.action.type === 'turn');
        return undefined;
      }
      case 'restart': {
        if (game.history.length > 0 && !game.isOver && !ui.confirmRestart) {
          ui.confirmRestart = true;
          return say('Press R again to restart and drop this game. Any other key cancels.');
        }
        startGame();
        if (vs) return say('Restarted. ' + startText());
        return say('Restarted. ' + (duo ? 'Player ' + game.currentPlayer + ' starts. ' : '') + 'Select a wheel with keys 1 to 5.');
      }
      case 'menu':
        if (hot && !vs && screen.phase === 'board') {
          // No board stays behind the start screen: the cover goes up first.
          animator.finish();
          setScreen(screenForMenu(screen, { current: game.currentPlayer, now: now() }));
        }
        return showStartScreen();
      case 'sound':
        setSound(!sound.enabled);
        return say(sound.enabled ? 'Sound on.' : 'Sound off.');
      case 'fast':
        ui.fast = !ui.fast;
        animator.fast = ui.fast;
        if (ui.fast) animator.finish();
        return say(ui.fast ? 'Fast mode on: no animation.' : 'Fast mode off.');
      case 'debug':
        ui.debug = !ui.debug;
        return say(ui.debug ? 'Debug on: contact points and slot tolerance are shown.' : 'Debug off.');
      case 'help':
        return setHelp(!ui.help);
      default:
        return undefined;
    }
  }

  // The key list over the page. While it is open the game takes no key.
  function setHelp(open) {
    ui.help = open;
    $('help').hidden = !open;
  }

  // Keys while the cover is up: the cover key shows the board, H and N (or
  // Esc) work as always, every other key does nothing.
  function coverKey(event) {
    if (event.key === COVER_KEY) event.preventDefault();
    if (coverKeyAccepted(screen, { key: event.key, repeat: event.repeat, now: now(), ctrlKey: event.ctrlKey, metaKey: event.metaKey, altKey: event.altKey })) return uncover();
    const action = keyToAction(event, game.board.wheels.length);
    if (!action || event.repeat || !['menu', 'help'].includes(action.type)) return undefined;
    event.preventDefault();
    return act(action);
  }

  function onKeyDown(event) {
    // Sound may only start in a user action. Does nothing while sound is off.
    sound.unlock();
    const typing = event.target && event.target.id === 'seed-option';
    const helpKey = !typing && !event.ctrlKey && !event.metaKey && !event.altKey && (event.key === 'h' || event.key === 'H' || event.key === '?');
    if (ui.help) {
      if (helpKey || event.key === 'Escape') {
        event.preventDefault();
        setHelp(false);
      }
      return undefined;
    }
    if (startScreenOpen()) {
      if (helpKey) return setHelp(true);
      return startScreenKey(event);
    }
    if (hot && screen.phase === 'cover') return coverKey(event);
    const action = keyToAction(event, game.board.wheels.length);
    if (!action) return undefined;
    event.preventDefault();
    // Held keys repeat only where that is useful.
    if (event.repeat && !['turn', 'undo', 'redo', 'undo_step', 'redo_step'].includes(action.type)) return undefined;
    return act(action);
  }

  // ---- frame loop ----

  function lockedWheels() {
    if (game.isOver) return [];
    return game.wheelStatuses().filter((s) => !s.legal || s.penalty).map((s) => s.wheel);
  }

  function updatePanel() {
    const state = game.state;
    setText('status-turn', String(state.turnNumber) + (isSolo() ? '' : ' (player ' + state.current + ')'));
    setText('status-time', formatTime(timer.elapsed));
    setText('status-tray', view.sides[viewSide - 1].tray.length + ' of ' + CHIPS_PER_PLAYER);
    let wheel = 'none';
    if (state.selected !== null) {
      const step = game.board.wheels[state.selected - 1].keyStep;
      wheel = state.selected + ' (step ' + step + ' degrees, ' + state.steps + (state.steps === 1 ? ' step' : ' steps') + ' this turn)';
    }
    setText('status-wheel', wheel);
    const locked = lockedWheels();
    setText('status-locked', locked.length > 0 ? locked.join(', ') : isSolo() ? 'none (no lock in solo practice)' : 'none');
  }

  // The settings shown in the key lists.
  function updateFlags() {
    for (const prefix of ['flag-', 'help-flag-']) {
      setText(prefix + 'sound', sound.enabled ? 'sound on' : 'sound off');
      setText(prefix + 'fast', ui.fast ? '(on)' : '(off)');
      setText(prefix + 'debug', ui.debug ? '(on)' : '(off)');
    }
    let who = '';
    if (game !== null && vs) {
      who = 'You play player ' + vs.seat + '. The computer plays player ' + vs.player.seat + ' (level ' + vs.level + '). While the computer moves the keys of the game do nothing.';
    } else if (game !== null && (duo || hot)) {
      who = 'Both players use the same keys. Only the player to move can play'
        + (game.isOver ? '.' : ': now player ' + game.currentPlayer + '. Right turns a wheel clockwise as that player sees it.');
    }
    setText('help-who', who);
  }

  function setHidden(id, hidden) {
    const key = 'hidden:' + id;
    if (shown[key] === hidden) return;
    shown[key] = hidden;
    $(id).hidden = hidden;
  }

  // Place the two boards in the stage. Done again whenever the stage or the
  // shape of the boards changes.
  function layoutDuo() {
    const stage = $('duo-stage');
    const key = [stage.clientWidth, stage.clientHeight, boards[0].aspect].join(' ');
    if (key === stageKey) return;
    stageKey = key;
    duoLayout = layoutBoards({ width: stage.clientWidth, height: stage.clientHeight, aspect: boards[0].aspect });
    for (const board of boards) board.setRect(duoLayout.boards[board.player - 1]);
  }

  function drawDuo() {
    const state = game.state;
    layoutDuo();
    const over = ui.result !== null;
    const locked = lockedWheels();
    const selected = game.isOver ? null : state.selected;
    for (const board of boards) {
      // Against the computer its board stays the active one until its turn has been shown.
      const active = !over && board.player === (vs && computerMoving() ? vs.player.seat : state.current);
      let badge = active ? 'to move' : 'waiting';
      if (over) badge = ui.result.winner === board.player ? 'winner' : 'lost';
      // The wheels are shared: selection and lock are drawn on both boards.
      board.draw(view, { selected, locked, debug: ui.debug, banner: null }, { active, over, badge });
    }
    setText('duo-turn', String(state.turnNumber));
    setText('duo-time', formatTime(timer.elapsed));
    setText('duo-wheel', state.selected === null ? 'none' : state.selected + ' (' + state.steps + (state.steps === 1 ? ' step)' : ' steps)'));
    setText('duo-locked', locked.length > 0 ? locked.join(', ') : 'none');
    const busy = !over && computerMoving();
    if (vs) setText('duo-turn-banner', over ? 'Game over: ' + ui.result.title.toLowerCase() : versusBanner({ current: busy ? vs.player.seat : state.current, over: game.isOver && !busy, humanSeat: vs.seat }));
    else setText('duo-turn-banner', over ? turnBanner(state) : 'Player ' + state.current + ' to move');
    const bannerClass = over ? 'over' : busy ? 'busy' : 'p' + state.current;
    if (shown.bannerClass !== bannerClass) {
      shown.bannerClass = bannerClass;
      $('duo-turn-banner').className = bannerClass;
    }
    // The key hints keep their place when the game is over, so the boards do not jump.
    if (shown.keysOff !== over) {
      shown.keysOff = over;
      $('duo-keys').style.visibility = over ? 'hidden' : 'visible';
    }
    setHidden('duo-notice', ui.notice === null);
    setText('duo-notice', ui.notice || '');
    setHidden('duo-result', !over);
    setText('duo-result-title', over ? ui.result.title : '');
    setText('duo-result-reason', over ? ui.result.reason.charAt(0).toUpperCase() + ui.result.reason.slice(1) + '.' : '');
  }

  // The hidden mode: one board and the status of the player who is looking,
  // or both boards when the game is over. Nothing while the cover is up.
  function drawHot() {
    if (screen.phase === 'cover') return;
    const state = game.state;
    // Against the computer, while it moves: the wheel it has picked and the
    // wheels that are locked for it are not shown. A selection is not seen
    // across the frame, and its lock can depend on its hidden chips.
    const waiting = computerMoving();
    const locked = waiting ? [] : lockedWheels();
    let status = screen.phase === 'board'
      ? hotStatus({ state, view, viewer: screen.viewer, board: game.board, locked })
      : { player: '', turn: String(state.turnNumber), tray: '', wheel: 'none', locked: 'none' };
    if (vs && screen.phase === 'board') {
      status = { ...status, player: versusBanner({ current: waiting ? vs.player.seat : state.current, over: game.isOver && !waiting, humanSeat: vs.seat }) };
      if (waiting) status.wheel = 'none';
    }
    hotScreen.draw({
      view,
      ui: { selected: game.isOver || waiting ? null : state.selected, locked, debug: ui.debug },
      status: { ...status, time: formatTime(timer.elapsed) },
      message: hotMessage,
      lines: hotLogs[lastViewer].slice(-HOT_LOG_LINES),
      result: ui.result,
      waiting,
    });
  }

  function frame(time) {
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (game !== null) {
      // The clock stands still while the cover is up.
      const covered = hot && screen.phase === 'cover';
      if (timer.started && !game.isOver && !startScreenOpen() && !covered) timer.elapsed += dt;
      animator.advance(dt);
      // The computer waits while the start screen or the key list is open.
      if (vs && !startScreenOpen() && !ui.help) driveComputer();
      if (computerShowing && animator.idle && !computerToMove()) computerShowing = false;
      if (hot) {
        drawHot();
      } else if (duo) {
        drawDuo();
      } else {
        renderer.draw(view, { selected: game.isOver ? null : game.state.selected, locked: lockedWheels(), debug: ui.debug, banner: ui.banner });
        updatePanel();
      }
    }
    updateFlags();
    window.requestAnimationFrame(frame);
  }

  buildStartScreen();
  document.addEventListener('keydown', onKeyDown);
  if (settings.autoStart) startGame();
  else showStartScreen();
  window.requestAnimationFrame(frame);

  // For the browser console and for scripted checks.
  return {
    get game() {
      return game;
    },
    get view() {
      return view;
    },
    get settings() {
      return settings;
    },
    get geometryName() {
      return geometry.name;
    },
    // False while something is still moving on screen, and while the
    // computer is to move.
    get idle() {
      return game !== null && animator.idle && !computerMoving();
    },
    // Against the computer: null in other modes, else the seat of the human,
    // the view, the level, the seed and whether the computer is moving now.
    get versus() {
      if (!vs) return null;
      return { seat: vs.seat, computerSeat: vs.player.seat, hidden: vs.hidden, level: vs.level, seed: vs.seed, moving: computerMoving(), phase: vs.player.phase };
    },
    get soundOn() {
      return sound.enabled;
    },
    get soundStarted() {
      return sound.started;
    },
    get soundStats() {
      return sound.stats;
    },
    // Two players side by side: the two boards, their places on the page, and
    // who the last action was routed to.
    get boards() {
      return boards;
    },
    get layout() {
      return duoLayout;
    },
    get lastRoute() {
      return lastRoute;
    },
    // Two players, one hidden: what is on screen ({ phase, viewer, since })
    // and the places of the boards that are up.
    get screen() {
      return screen;
    },
    get hotRects() {
      return hotScreen.rects;
    },
    act,
  };
}
