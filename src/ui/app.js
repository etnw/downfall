// The page: start screen, key handling, the solo layout, the layout for two
// players side by side, and the frame loop that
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
import { DEFAULT_TIMING, viewFromState, buildSteps, Animator } from './animation.js';
import { createRenderer, drawChip, CHIP_STYLES } from './render.js';
import { createSound } from './sound.js';

const LOG_LINES = 5;
const DUO_LOG_LINES = 3;

// Why the engine refused an action, in words.
function refusalText(reason, game, action) {
  const selected = game.state.selected;
  switch (reason) {
    case 'no_wheel_selected':
      return 'Select a wheel first: keys 1 to 5.';
    case 'wheel_already_turned':
      return 'Wheel ' + selected + ' was already turned in this turn. Press Enter to end the turn, then choose another wheel.';
    case 'must_turn_first':
      return 'Turn a wheel before ending the turn.';
    case 'opponent_just_turned':
      return 'Wheel ' + action.wheel + ' is locked (greyed out): player ' + game.state.lastTurn.player + ' has just turned it. Player ' + game.currentPlayer + ', choose another wheel for this turn.';
    case 'three_in_a_row':
      return 'Wheel ' + action.wheel + ' is locked (greyed out): you turned it three turns in a row. Choose another wheel for this turn.';
    case 'game_over':
      return 'The game is over. Z steps back, R restarts.';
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
  const boards = [1, 2].map((player) => createBoardView({ document, player }));
  for (const board of boards) $('duo-stage').insertBefore(board.element, $('duo-notice'));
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
    logLines.push('Turn ' + shownTurn + ': ' + text);
    if (logLines.length > LOG_LINES) logLines = logLines.slice(-LOG_LINES);
    fillList($('log'), logLines);
    fillList($('duo-log'), logLines.slice(-DUO_LOG_LINES));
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
    $('two-player-fieldset').disabled = checkedValue('mode') !== 'side_by_side';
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
    $('seed-option').value = settings.seed === null ? '' : String(settings.seed);
    $('three-option').checked = settings.threeInARowLimit;
    $('penalty-option').checked = settings.classicPenalty;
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
    if (settings.mode === 'side_by_side') {
      const first = checkedValue('first');
      settings.firstPlayer = first === 'random' ? 'random' : Number(first) === 2 ? 2 : 1;
      const seed = $('seed-option').value.trim();
      settings.seed = /^\d{1,10}$/.test(seed) ? Number(seed) % 4294967296 : null;
      settings.threeInARowLimit = $('three-option').checked;
      settings.classicPenalty = $('penalty-option').checked;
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
    duo = !isSolo();
    $('game').hidden = duo;
    $('duo').hidden = !duo;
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
    shownTurn = game.state.turnNumber;
    log('game started');
    if (duo) {
      for (const board of boards) board.setGame(game);
      stageKey = '';
    } else {
      makeRenderer();
    }
    $('start').hidden = true;
    const setup = setupText(drawn, game.setup.firstPlayer);
    setText('status-setup', setup);
    setText('help-setup', 'This game: ' + setup + '.');
    setText('help-geometry', geometryNote(geometry.name, geometry.preset).short);
    say((duo ? 'Player ' + game.currentPlayer + ' starts. ' : '') + 'Select a wheel with keys 1 to 5, turn it with Left and Right, end the turn with Enter.');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Called by the animator when an event has been shown on screen.
  function onShown(event) {
    if (event.type === 'turn_started') shownTurn = event.turnNumber;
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
    const owner = eventBoards(event).length === 1 ? 'player ' + eventBoards(event)[0] : null;
    if (event.type === 'chip_moved') {
      if (event.to.type !== 'tray') log(owner + ': ' + chipName(event.chip) + ' from ' + placeName(event.from) + ' to ' + placeName(event.to));
      return;
    }
    if (event.type === 'chip_in_tray') {
      const text = chipName(event.chip) + ' is in the tray (' + event.position + ' of ' + CHIPS_PER_PLAYER + ')';
      log(owner + ': ' + text);
      say('Player ' + event.owner + ': ' + text + '.');
      return;
    }
    if (event.type === 'turn_ended') {
      log('player ' + event.player + ' ended the turn' + (event.wheel === null ? ' without a move' : ' on wheel ' + event.wheel));
      return;
    }
    if (event.type === 'penalty' || event.type === 'turn_skipped') {
      // Classic penalty: said in the message line and across the boards.
      const text = penaltyText(event, event.type === 'turn_skipped' ? (event.player === 1 ? 2 : 1) : null);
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
    ui.result = resultText(result, options);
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
    animator.enqueue(buildSteps(events, { viewSide, viewSides: duo ? boards.map((board) => board.player) : null, keyStep, timing: animator.timing }));
  }

  // Carry out an action. A game action (select, turn, end) is always the
  // move of the player whose turn it is: there is no way to name another one.
  function act(action) {
    if (action.type !== 'restart') ui.confirmRestart = false;
    lastRoute = routeAction(action, game.currentPlayer);
    const mover = duo && lastRoute.scope === 'player' ? 'Player ' + lastRoute.player + ': ' : '';
    switch (action.type) {
      case 'select': {
        const r = game.selectWheel(action.wheel);
        if (!r.ok) return say(refusalText(r.reason, game, action));
        ui.notice = null;
        const step = game.board.wheels[action.wheel - 1].keyStep;
        if (r.events[0].penalty) {
          return say(mover + 'wheel ' + action.wheel + ' selected. Player ' + game.state.lastTurn.player + ' has just turned it: under the classic penalty you may turn it, but then you miss your next turn.');
        }
        return say(mover + (mover ? 'wheel ' : 'Wheel ') + action.wheel + ' selected. Left and Right turn it by ' + step + ' degrees.');
      }
      case 'turn': {
        const r = game.turn(action.direction);
        if (!r.ok) return say(refusalText(r.reason, game, action));
        timer.started = true;
        ui.notice = null;
        say(mover + (mover ? 'turning wheel ' : 'Turning wheel ') + game.state.selected + '. Enter ends the turn.');
        return show(r.events, true);
      }
      case 'end': {
        const r = game.endTurn();
        if (!r.ok) return say(refusalText(r.reason, game, action));
        say((isSolo() ? 'Turn ' : 'Player ' + game.currentPlayer + ', turn ') + game.state.turnNumber + '. Select a wheel with keys 1 to 5.');
        return show(r.events, false);
      }
      case 'undo':
      case 'undo_step': {
        // Z: one wheel move (the selection, all its steps and the end of the
        // turn). Shift+Z: one single action.
        const r = action.type === 'undo' ? game.undoMove() : game.undo();
        if (!r.ok) return say(refusalText(r.reason, game, action));
        animator.finish();
        snapToGame();
        const left = game.history.length === 0 ? 'This is the start of the game.' : 'Z undoes a wheel move, Shift+Z one action.';
        return say('Undone: ' + moveText(r.events.map((e) => e.action)) + '. ' + left + ' Y redoes.');
      }
      case 'redo':
      case 'redo_step': {
        // Y: one wheel move. Shift+Y: one single action.
        let steps;
        if (action.type === 'redo') {
          const r = game.redoMove();
          if (!r.ok) return say(refusalText(r.reason, game, action));
          steps = r.steps;
        } else {
          const next = game.redoStack[game.redoStack.length - 1];
          const r = game.redo();
          if (!r.ok) return say(refusalText(r.reason, game, action));
          steps = [{ action: next, events: r.events }];
        }
        say('Redone: ' + moveText(steps.map((step) => step.action)) + '.');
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
        return say('Restarted. ' + (duo ? 'Player ' + game.currentPlayer + ' starts. ' : '') + 'Select a wheel with keys 1 to 5.');
      }
      case 'menu':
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
    if (game !== null && duo) {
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
      const active = !over && board.player === state.current;
      let badge = active ? 'to move' : 'waiting';
      if (over) badge = ui.result.winner === board.player ? 'winner' : 'lost';
      // The wheels are shared: selection and lock are drawn on both boards.
      board.draw(view, { selected, locked, debug: ui.debug, banner: null }, { active, over, badge });
    }
    setText('duo-turn', String(state.turnNumber));
    setText('duo-time', formatTime(timer.elapsed));
    setText('duo-wheel', state.selected === null ? 'none' : state.selected + ' (' + state.steps + (state.steps === 1 ? ' step)' : ' steps)'));
    setText('duo-locked', locked.length > 0 ? locked.join(', ') : 'none');
    setText('duo-turn-banner', over ? turnBanner(state) : 'Player ' + state.current + ' to move');
    const bannerClass = over ? 'over' : 'p' + state.current;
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

  function frame(now) {
    const dt = lastFrame === null ? 0 : Math.min(100, now - lastFrame);
    lastFrame = now;
    if (game !== null) {
      if (timer.started && !game.isOver && !startScreenOpen()) timer.elapsed += dt;
      animator.advance(dt);
      if (duo) {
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
    get idle() {
      return game !== null && animator.idle;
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
    act,
  };
}
