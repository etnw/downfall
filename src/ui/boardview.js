// One board on the page: the side of one player with its title strip.
// Made once per side and reused for every game. Needs a DOM.
//
// A board has a visible flag. While it is false the picture does not exist:
// the drawing, the sample chips and the tray count are taken out of the page,
// not just hidden by a style, and a cover text stands in their place. Side by
// side both boards stay visible. The mode with a hidden side switches the
// board of the player who is not looking off, and takes it out of the page.

import { CHIPS_PER_PLAYER } from '../engine/setup.js';
import { createRenderer, drawChip, CHIP_STYLES } from './render.js';

// Below these widths in pixels the title strip drops the colour names, and
// then the sample chips and the word "Tray".
const NARROW_BOARD = 400;
const TINY_BOARD = 250;

// svgNamespace: the namespace of an svg element of the page. Without it the
// HTML parser is asked to make the svg element.
export function createBoardView({ document, player, svgNamespace = null }) {
  const sideIndex = player - 1;
  const make = (name, className, parent) => {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  };

  const element = make('section', 'board-view');
  element.setAttribute('data-player', String(player));
  element.setAttribute('aria-label', 'Side of player ' + player);
  const header = make('header', 'board-head', element);
  const title = make('h2', 'board-title', header);
  title.textContent = 'Player ' + player;
  const legend = make('ul', 'board-legend', header);
  const tray = make('span', 'board-tray', header);
  make('span', 'tray-word', tray).textContent = 'Tray ';
  const trayCount = make('span', '', tray);
  const badge = make('span', 'board-badge', header);
  const body = make('div', 'board-body', element);
  // No namespace address is written out: it comes from the page, or the HTML
  // parser makes the svg element.
  if (svgNamespace) {
    body.appendChild(document.createElementNS(svgNamespace, 'svg')).setAttribute('class', 'board-svg');
  } else {
    body.innerHTML = '<svg class="board-svg"></svg>';
  }
  const svg = body.firstChild;
  const SVG_NS = svg.namespaceURI;
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Side of player ' + player + ': five wheels, two chutes at the top and the tray at the bottom.');
  const cover = make('div', 'board-cover', body);
  cover.textContent = 'The side of player ' + player + ' is hidden.';
  cover.hidden = true;

  let renderer = null;
  let game = null;
  let visible = true;
  let narrow = false;
  let tiny = false;
  let aspect = 0.65;
  const shown = {};
  const setText = (node, key, text) => {
    if (shown[key] === text) return;
    shown[key] = text;
    node.textContent = text;
  };

  // The two colours of this player, with a drawn sample chip each.
  function buildLegend(chips) {
    while (legend.firstChild) legend.removeChild(legend.firstChild);
    const colours = [...new Set(Object.values(chips).filter((c) => c.owner === player).map((c) => c.colour))].sort();
    for (const colour of colours) {
      const item = make('li', '', legend);
      const sample = document.createElementNS(SVG_NS, 'svg');
      sample.setAttribute('viewBox', '-11 -11 22 22');
      sample.setAttribute('class', 'legend-chip');
      sample.setAttribute('aria-hidden', 'true');
      drawChip(sample, sample, colour, 1, 10);
      item.appendChild(sample);
      // The name is dropped on a narrow board: the sample chip stays.
      make('span', '', item).textContent = CHIP_STYLES[colour].name;
    }
  }

  const empty = (node) => {
    while (node.firstChild) node.removeChild(node.firstChild);
  };

  // Draw the fixed parts of this side, or take everything away.
  function rebuild() {
    if (visible && game) {
      renderer = createRenderer(svg, { board: game.board, sideIndex, chips: game.chips });
      const box = renderer.layout.viewBox;
      aspect = box.width / box.height;
      buildLegend(game.chips);
    } else {
      renderer = null;
      empty(svg);
      empty(legend);
    }
    shown.tray = null;
    setText(trayCount, 'tray', visible ? '' : 'hidden');
  }

  return {
    element,
    player,
    get visible() {
      return visible;
    },
    // Width of the picture divided by its height.
    get aspect() {
      return aspect;
    },
    // The name in the title strip: "Player 1", or "You (player 1)" and
    // "Computer (player 2)" against the computer.
    setTitle(text) {
      setText(title, 'title', text);
    },
    // A new game: draw the fixed parts of this side.
    setGame(newGame) {
      game = newGame;
      rebuild();
    },
    // Show or hide the whole side. Hidden means gone: no chip, no sample
    // chip and no tray count of this side is left in the page.
    setVisible(flag) {
      if (visible === Boolean(flag)) return;
      visible = Boolean(flag);
      cover.hidden = visible;
      rebuild();
    },
    // Position inside the stage, in pixels.
    setRect(rect) {
      narrow = rect.width < NARROW_BOARD;
      tiny = rect.width < TINY_BOARD;
      shown.cls = null;
      const style = element.style;
      style.left = rect.x + 'px';
      style.top = rect.y + 'px';
      style.width = rect.width + 'px';
      style.height = rect.height + 'px';
    },
    // The moving parts: wheels, chips, selection and lock (see render.js),
    // and the title strip. status: { active, over, badge }.
    draw(view, ui, status) {
      const cls = 'board-view' + (status.over ? ' over' : status.active ? ' active' : ' waiting') + (visible ? '' : ' covered') + (narrow ? ' narrow' : '') + (tiny ? ' tiny' : '');
      if (shown.cls !== cls) {
        shown.cls = cls;
        element.className = cls;
      }
      setText(badge, 'badge', status.badge);
      setText(trayCount, 'tray', visible ? view.sides[sideIndex].tray.length + ' of ' + CHIPS_PER_PLAYER : 'hidden');
      if (visible && renderer) renderer.draw(view, ui);
    },
  };
}
