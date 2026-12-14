// The page: start screen, key handling, status panel, and the frame loop that
// ties the engine, the animator, the renderer and the sound together. Needs a DOM.

import { createGame } from '../engine/game.js';
import { CHIPS_PER_PLAYER, STARTING_ORDERS, VARIANTS } from '../engine/setup.js';
import { keyToAction, KEY_HINTS } from './keymap.js';
import { ORDER_LABELS, VARIANT_LABELS, parseQuery, pickGeometry, geometryNote, gameOptions, formatTime, moveText } from './settings.js';
import { DEFAULT_TIMING, viewFromState, buildSteps, Animator } from './animation.js';
import { createRenderer, drawChip, CHIP_STYLES } from './render.js';
import { createSound } from './sound.js';

const LOG_LINES = 5;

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
      return 'Wheel ' + action.wheel + ' is locked (greyed out): the other player has just turned it. Choose another wheel for this turn.';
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
  let viewSide = 1; // the player whose side is on screen
  const ui = { debug: settings.debug, fast: settings.fast, banner: null, confirmRestart: false };
  const timer = { elapsed: 0, started: false };
  let logLines = [];
  let lastFrame = null;
  const shown = {}; // last text written per element, to avoid needless DOM writes

  function setText(id, text) {
    if (shown[id] === text) return;
    shown[id] = text;
    $(id).textContent = text;
  }

  function say(text) {
    setText('message', text);
  }

  function log(text) {
    logLines.push('Turn ' + game.state.turnNumber + ': ' + text);
    if (logLines.length > LOG_LINES) logLines = logLines.slice(-LOG_LINES);
    const list = $('log');
    while (list.firstChild) list.removeChild(list.firstChild);
    for (const line of logLines) {
      const li = document.createElement('li');
      li.textContent = line;
      list.appendChild(li);
    }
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

  function buildStartScreen() {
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
    const hints = $('hints');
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
        state.id = 'flag-' + hint.flag;
        text.appendChild(document.createTextNode(' '));
        text.appendChild(state);
      }
      row.appendChild(key);
      row.appendChild(text);
      hints.appendChild(row);
    }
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
    game = createGame(gameOptions(settings, geometry));
    viewSide = game.currentPlayer;
    view = viewFromState(game.state);
    const timing = { ...DEFAULT_TIMING, msPerDegree: DEFAULT_TIMING.msPerDegree / settings.speed, moveMs: DEFAULT_TIMING.moveMs / settings.speed };
    animator = new Animator(view, { timing, onCue: (name) => sound.play(name), onEvent: onShown });
    animator.fast = ui.fast;
    ui.banner = null;
    ui.confirmRestart = false;
    timer.elapsed = 0;
    timer.started = false;
    logLines = [];
    log('game started');
    makeRenderer();
    $('start').hidden = true;
    const orderText = settings.variant === 'random' ? 'random' : settings.startingOrder;
    setText('status-setup', (isSolo() ? 'Solo practice' : 'Developer view: two players, nothing hidden') + ', ' + settings.variant + ' rules, order ' + orderText);
    say('Select a wheel with keys 1 to 5, turn it with Left and Right, end the turn with Enter.');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // Called by the animator when an event has been shown on screen.
  function onShown(event) {
    const own = event.side === viewSide;
    if (event.type === 'chip_moved') {
      if (own) log(chipName(event.chip) + ' from ' + placeName(event.from) + ' to ' + placeName(event.to));
      else log('a hidden chip changed place on the far side');
      return;
    }
    if (event.type === 'chip_in_tray') {
      if (own) say('Chip ' + chipName(event.chip) + ' is in the tray (' + event.position + ' of ' + CHIPS_PER_PLAYER + ').');
      else log('a hidden chip reached the far tray');
      return;
    }
    if (event.type === 'note') {
      log('note: a hidden chip on the far side left in the wrong order (this does not count)');
      return;
    }
    if (event.type === 'loss' && event.reason === 'wrong_order') {
      const who = isSolo() ? 'You lose' : 'Player ' + event.player + ' loses';
      const text = 'Chip ' + chipName(event.chip) + ' reached the tray out of order.';
      ui.banner = { kind: 'lose', title: who, lines: [text, 'Z steps back, R restarts.'] };
      say(who + '. ' + text + ' Z steps back, R restarts.');
      return;
    }
    if (event.type === 'win' && event.reason === 'finished') {
      const who = isSolo() ? 'Solved' : 'Player ' + event.player + ' wins';
      const text = 'All ' + CHIPS_PER_PLAYER + ' chips are in the tray, in ' + game.state.turnNumber + ' turns and ' + formatTime(timer.elapsed) + '.';
      ui.banner = { kind: 'win', title: who, lines: [text, 'Z steps back, R restarts.'] };
      say(who + '. ' + text + ' R restarts.');
      return;
    }
    if (event.type === 'turn_started' && !isSolo() && event.player !== viewSide) {
      // Developer view: show the side of the player whose turn it is.
      viewSide = event.player;
      makeRenderer();
    }
  }

  // After undo: the screen jumps to the engine state.
  function snapToGame() {
    view = viewFromState(game.state);
    animator.reset(view);
    ui.banner = null;
    if (!isSolo() && viewSide !== game.currentPlayer) {
      viewSide = game.currentPlayer;
      makeRenderer();
    }
  }

  function show(events, keyStep) {
    animator.enqueue(buildSteps(events, { viewSide, keyStep, timing: animator.timing }));
  }

  function act(action) {
    if (action.type !== 'restart') ui.confirmRestart = false;
    switch (action.type) {
      case 'select': {
        const r = game.selectWheel(action.wheel);
        if (!r.ok) return say(refusalText(r.reason, game, action));
        const step = game.board.wheels[action.wheel - 1].keyStep;
        return say('Wheel ' + action.wheel + ' selected. Left and Right turn it by ' + step + ' degrees.');
      }
      case 'turn': {
        const r = game.turn(action.direction);
        if (!r.ok) return say(refusalText(r.reason, game, action));
        timer.started = true;
        say('Turning wheel ' + game.state.selected + '. Enter ends the turn.');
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
        return say('Restarted. Select a wheel with keys 1 to 5.');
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
      default:
        return undefined;
    }
  }

  function onKeyDown(event) {
    // Sound may only start in a user action. Does nothing while sound is off.
    sound.unlock();
    if (startScreenOpen()) return startScreenKey(event);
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
    setText('flag-sound', sound.enabled ? 'sound on' : 'sound off');
    setText('flag-fast', ui.fast ? '(on)' : '(off)');
    setText('flag-debug', ui.debug ? '(on)' : '(off)');
  }

  function frame(now) {
    const dt = lastFrame === null ? 0 : Math.min(100, now - lastFrame);
    lastFrame = now;
    if (game !== null) {
      if (timer.started && !game.isOver && !startScreenOpen()) timer.elapsed += dt;
      animator.advance(dt);
      renderer.draw(view, { selected: game.isOver ? null : game.state.selected, locked: lockedWheels(), debug: ui.debug, banner: ui.banner });
      updatePanel();
    }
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
    act,
  };
}
