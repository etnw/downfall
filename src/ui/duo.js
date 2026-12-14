// Two players side by side: where the two boards go, who a key belongs to,
// which board shows an engine event, and the texts that name the players.
// Pure, no DOM access.

export const BOARD_HEADER = 30; // height of the title strip of a board, in pixels
export const BOARD_PAD = 5; // space between the border of a board and its picture
export const BOARD_GAP = 10; // space between the two boards

// Place two boards in a stage of width x height pixels. aspect is the width of
// a board picture divided by its height. Both boards get the same size, the
// picture keeps its aspect ratio, and each board is centred in its own half:
// player 1 left and player 2 right, or player 1 above player 2 when stacking
// gives the larger picture (narrow, tall windows).
// Returns { orientation: 'row' or 'column', pictureWidth, pictureHeight,
// boards: [{ player, x, y, width, height }] } with whole pixels.
export function layoutBoards({ width, height, aspect, header = BOARD_HEADER, pad = BOARD_PAD, gap = BOARD_GAP }) {
  const fit = (cellWidth, cellHeight) => {
    const roomX = Math.max(0, cellWidth - 2 * pad);
    const roomY = Math.max(0, cellHeight - header - 2 * pad);
    const pictureWidth = Math.floor(Math.min(roomX, roomY * aspect));
    return { cellWidth, cellHeight, pictureWidth, pictureHeight: Math.floor(pictureWidth / aspect) };
  };
  const row = fit((width - gap) / 2, height);
  const column = fit(width, (height - gap) / 2);
  const stacked = column.pictureWidth > row.pictureWidth;
  const best = stacked ? column : row;
  const boxWidth = best.pictureWidth + 2 * pad;
  const boxHeight = best.pictureHeight + header + 2 * pad;
  const boards = [1, 2].map((player) => {
    const cellX = stacked ? 0 : (player - 1) * (best.cellWidth + gap);
    const cellY = stacked ? (player - 1) * (best.cellHeight + gap) : 0;
    return {
      player,
      x: Math.round(cellX + (best.cellWidth - boxWidth) / 2),
      y: Math.round(cellY + (best.cellHeight - boxHeight) / 2),
      width: boxWidth,
      height: boxHeight,
    };
  });
  return { orientation: stacked ? 'column' : 'row', pictureWidth: best.pictureWidth, pictureHeight: best.pictureHeight, boards };
}

// Actions that are a move in the game. They belong to the player to move.
export const PLAYER_ACTIONS = ['select', 'turn', 'end'];

// Who an action from the keyboard belongs to. There is one keyboard and one
// set of keys: a game action always goes to the player to move, so the
// waiting player has no key at all. Everything else (undo, restart, sound,
// help and so on) belongs to the table, not to a player.
// Returns { scope: 'player', player } or { scope: 'table', player: null }.
export function routeAction(action, activePlayer) {
  if (action && PLAYER_ACTIONS.includes(action.type)) return { scope: 'player', player: activePlayer };
  return { scope: 'table', player: null };
}

// The boards (player numbers) on which an engine event can be seen.
// A wheel is shared: it turns on both boards. A chip lives on the side of its
// owner, so its moves are seen on that board only. Everything else (turn
// changes, the end of the game) concerns both.
export function eventBoards(event) {
  if (event.type === 'chip_moved' || event.type === 'chip_in_tray') return [event.side];
  return [1, 2];
}

export function playerName(player) {
  return 'Player ' + player;
}

// The banner above the boards.
export function turnBanner(state) {
  if (state.result !== null) return 'Game over: ' + playerName(state.result.winner).toLowerCase() + ' wins';
  return playerName(state.current) + ' to move';
}

// The chip that left out of order and the number that was due for its colour.
// tray is the owner's tray with that chip already in it.
export function wrongOrderDetail(chips, tray, chipId) {
  const chip = chips[chipId];
  const earlier = tray.filter((id) => id !== chipId && chips[id].colour === chip.colour).length;
  return { owner: chip.owner, colour: chip.colour, number: chip.number, expected: earlier + 1 };
}

// The end of a two-player game in words: { winner, title, reason }.
// result is the engine's { winner, loser, reason }. For a wrong order, detail
// comes from wrongOrderDetail and colourName is the name of the chip's colour.
export function resultText(result, { detail = null, colourName = '', chipCount = 10, ordered = true } = {}) {
  const title = playerName(result.winner) + ' wins';
  if (result.reason === 'wrong_order' && detail) {
    const chip = colourName ? colourName + ' chip ' : 'chip ';
    return {
      winner: result.winner,
      title,
      reason: playerName(result.loser).toLowerCase() + "'s " + chip + detail.number + ' reached the tray before ' + chip + detail.expected,
    };
  }
  return {
    winner: result.winner,
    title,
    reason: 'all ' + chipCount + ' chips of ' + playerName(result.winner).toLowerCase() + ' are in the tray' + (ordered ? ', in order' : ''),
  };
}

// Classic penalty in words. event is the engine's 'penalty' or 'turn_skipped'.
export function penaltyText(event, nextPlayer) {
  if (event.type === 'penalty') {
    const other = event.player === 1 ? 2 : 1;
    return playerName(event.player) + ' turned wheel ' + event.wheel + ', which ' + playerName(other).toLowerCase() + ' had just turned. Classic penalty: ' + playerName(event.player).toLowerCase() + ' misses the next turn.';
  }
  return playerName(event.player) + ' misses this turn (classic penalty). ' + playerName(nextPlayer) + ' moves again.';
}
