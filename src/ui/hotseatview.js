// The page of the mode with a hidden side: one board for the player who is
// looking, a status column, the cover between turns, and both boards when the
// game is over. Needs a DOM.
//
// Hidden means gone. While the cover is up the page holds no board, no status
// text, no message and no log. While one player is looking, the board of the
// other player is switched off (see boardview.js) and taken out of the page.

import { layoutBoards } from './duo.js';
import { layoutSingle, coverText, COVER_KEY_NAME } from './hotseat.js';

export const ANALYSIS_NOTE = 'Analysis mode: hidden information may be revealed (full undo is on).';

// boards: the two board views (boardview.js), player 1 first.
// keyHints: [{ keys, text }] shown under the status while a board is up.
export function createHotSeatScreen({ document, boards, keyHints = [] }) {
  const make = (name, id, parent, text) => {
    const node = document.createElement(name);
    if (id) node.id = id;
    if (parent) parent.appendChild(node);
    if (text) node.textContent = text;
    return node;
  };
  const detach = (node) => {
    if (node.parentNode) node.parentNode.removeChild(node);
  };
  const empty = (node) => {
    while (node.firstChild) node.removeChild(node.firstChild);
  };

  const element = make('main', 'hot');
  element.hidden = true;

  // The cover: built once, attached only while it is up.
  const cover = make('div', 'hot-cover');
  const coverTitle = make('p', 'hot-cover-title', cover);
  const coverHint = make('p', 'hot-cover-hint', cover);
  const coverKeys = make('p', 'hot-cover-keys', cover);
  const coverNote = make('p', 'hot-cover-note', cover);

  // The play area: the stage with the board, and the status column.
  const play = make('div', 'hot-play');
  const stage = make('div', 'hot-stage', play);
  const result = make('div', 'hot-result');
  const resultTitle = make('p', 'hot-result-title', result);
  const resultReason = make('p', 'hot-result-reason', result);
  const resultKeys = make('p', 'hot-result-keys', result);
  const side = make('aside', 'hot-side', play);
  make('h1', null, side, 'Downfall');
  const banner = make('p', 'hot-banner', side);
  const status = make('dl', 'hot-status', side);
  const fields = {};
  const rows = {};
  for (const [key, label] of [['turn', 'Turn'], ['time', 'Time'], ['tray', 'Your tray'], ['wheel', 'Selected wheel'], ['locked', 'Locked wheel (greyed out)']]) {
    const row = make('div', null, status);
    if (key === 'wheel' || key === 'locked') row.className = 'wide';
    make('dt', null, row, label);
    fields[key] = make('dd', 'hot-' + key, row);
    rows[key] = row;
  }
  const message = make('p', 'hot-message', side);
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');
  const note = make('p', 'hot-note', side);
  const logTitle = make('h2', null, side, 'Log');
  const log = make('ol', 'hot-log', side);
  log.setAttribute('aria-label', 'Log');
  const keys = make('p', 'hot-keys', side);

  let phase = 'none'; // 'none', 'cover', 'board' or 'reveal'
  let viewer = null;
  let rects = [];
  let layoutKey = '';
  let last = {}; // last text written per field

  const put = (key, node, text) => {
    if (last[key] === text) return;
    last[key] = text;
    node.textContent = text;
  };

  function fillKeys(node, hints) {
    empty(node);
    for (const hint of hints) {
      make('kbd', null, node, hint.keys);
      node.appendChild(document.createTextNode(' ' + hint.text + ' '));
    }
  }

  // Take every word and every board of the game out of the page.
  function wipe() {
    for (const board of boards) {
      board.setVisible(false);
      detach(board.element);
    }
    detach(result);
    detach(play);
    detach(cover);
    for (const node of [banner, message, note, resultTitle, resultReason, coverTitle, coverHint, coverNote, ...Object.values(fields)]) node.textContent = '';
    empty(log);
    empty(keys);
    empty(coverKeys);
    empty(resultKeys);
    last = {};
    layoutKey = '';
    rects = [];
  }

  function putBoard(board, game) {
    board.setGame(game);
    board.setVisible(true);
    stage.appendChild(board.element);
  }

  // Place the board or boards in the stage. Done again whenever the stage or
  // the shape of the boards changes.
  function layout() {
    if (phase !== 'board' && phase !== 'reveal') return;
    const aspect = boards[0].visible ? boards[0].aspect : boards[1].aspect;
    const key = [phase, viewer, stage.clientWidth, stage.clientHeight, aspect].join(' ');
    if (key === layoutKey) return;
    layoutKey = key;
    if (phase === 'board') {
      const rect = layoutSingle({ width: stage.clientWidth, height: stage.clientHeight, aspect });
      boards[viewer - 1].setRect(rect);
      rects = [{ player: viewer, ...rect }];
    } else {
      rects = layoutBoards({ width: stage.clientWidth, height: stage.clientHeight, aspect }).boards;
      for (const board of boards) board.setRect(rects[board.player - 1]);
    }
  }

  return {
    element,
    get phase() {
      return phase;
    },
    get viewer() {
      return viewer;
    },
    get rects() {
      return rects;
    },
    // Leave the mode: nothing of the game stays in the page.
    clear() {
      wipe();
      phase = 'none';
      viewer = null;
    },
    // The cover for a player. Nothing of the game is in the page behind it.
    showCover(player, { analysis = false } = {}) {
      wipe();
      phase = 'cover';
      viewer = null;
      const text = coverText(player);
      coverTitle.textContent = text.title;
      coverHint.textContent = text.hint;
      fillKeys(coverKeys, [{ keys: COVER_KEY_NAME, text: 'show my side' }, { keys: 'H', text: 'all keys' }, { keys: 'N', text: 'start screen' }]);
      coverNote.textContent = analysis ? ANALYSIS_NOTE : '';
      element.appendChild(cover);
    },
    // The side of one player. The other board stays out of the page.
    showBoard(player, game, { analysis = false } = {}) {
      wipe();
      phase = 'board';
      viewer = player;
      putBoard(boards[player - 1], game);
      rows.tray.hidden = false;
      note.textContent = analysis ? ANALYSIS_NOTE : '';
      fillKeys(keys, keyHints);
      element.appendChild(play);
    },
    // The game is over: both sides, next to each other.
    showReveal(game, { analysis = false } = {}) {
      wipe();
      phase = 'reveal';
      viewer = null;
      for (const board of boards) putBoard(board, game);
      stage.appendChild(result);
      // Each board shows its own tray count now.
      rows.tray.hidden = true;
      note.textContent = analysis ? ANALYSIS_NOTE : '';
      fillKeys(resultKeys, analysis
        ? [{ keys: 'Z', text: 'steps back' }, { keys: 'R', text: 'restarts' }, { keys: 'N', text: 'start screen' }]
        : [{ keys: 'R', text: 'restarts' }, { keys: 'N', text: 'start screen' }]);
      element.appendChild(play);
    },
    layout,
    // The moving parts. Writes nothing while the cover is up.
    //   view    the picture (animation.js)
    //   ui      { selected, locked, debug } for the board
    //   status  { player, turn, tray, wheel, locked } from hotStatus, time added
    //   message the message line, lines the log of the player who is looking
    //   result  { winner, title, reason } when the game is over
    //   waiting against the computer: true while the computer moves. The
    //           board then carries the badge "waiting" and the banner its own class.
    draw({ view, ui, status, message: text, lines, result: over, waiting = false }) {
      if (phase !== 'board' && phase !== 'reveal') return;
      layout();
      if (phase === 'board') {
        boards[viewer - 1].draw(view, { ...ui, banner: null }, { active: !waiting, over: false, badge: waiting ? 'waiting' : 'to move' });
        put('banner', banner, status.player);
        put('tray', fields.tray, status.tray);
      } else {
        for (const board of boards) {
          const badge = over && over.winner === board.player ? 'winner' : 'lost';
          board.draw(view, { ...ui, selected: null, locked: [], banner: null }, { active: false, over: true, badge });
        }
        put('banner', banner, over ? 'Game over: ' + over.title.toLowerCase() : 'Game over');
        put('resultTitle', resultTitle, over ? over.title : '');
        put('resultReason', resultReason, over ? over.reason.charAt(0).toUpperCase() + over.reason.slice(1) + '.' : '');
      }
      const bannerClass = phase === 'reveal' ? 'over' : waiting ? 'busy' : 'p' + viewer;
      if (last.bannerClass !== bannerClass) {
        last.bannerClass = bannerClass;
        banner.className = bannerClass;
      }
      put('turn', fields.turn, status.turn);
      put('time', fields.time, status.time);
      put('wheel', fields.wheel, status.wheel);
      put('locked', fields.locked, status.locked);
      put('message', message, text);
      const joined = lines.join('\n');
      if (last.log !== joined) {
        last.log = joined;
        empty(log);
        for (const line of lines) make('li', null, log, line);
      }
      logTitle.hidden = lines.length === 0;
    },
  };
}
