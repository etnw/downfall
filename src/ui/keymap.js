// Keyboard: which key does what. Pure, no DOM access.

// Shown on screen, in this order. Hints with a flag also show its state
// ("sound off" or "sound on" for the sound, on or off for the others).
export const KEY_HINTS = [
  { keys: '1 to 5', text: 'select a wheel' },
  { keys: 'Left / Right', text: 'turn it one step (Right: clockwise)' },
  { keys: 'Enter', text: 'end the turn' },
  { keys: 'Z', text: 'undo the last wheel move: selection, all its steps, end of turn (or Ctrl+Z, Cmd+Z)' },
  { keys: 'Shift+Z', text: 'undo one action: one step, one selection or one end of turn' },
  { keys: 'Y', text: 'redo a wheel move (or Ctrl+Y, Ctrl+Shift+Z, Cmd+Shift+Z)' },
  { keys: 'Shift+Y', text: 'redo one action' },
  { keys: 'R', text: 'restart with the same settings' },
  { keys: 'N or Esc', text: 'start screen' },
  { keys: 'M', text: 'switch the sound on or off, now:', flag: 'sound' },
  { keys: 'F', text: 'fast mode, no animation', flag: 'fast' },
  { keys: 'D', text: 'debug, show contact points', flag: 'debug' },
  { keys: 'H or ?', text: 'show or hide this key list' },
];

// The few keys shown next to the boards for the player to move.
export const SHORT_HINTS = [
  { keys: '1 to 5', text: 'select wheel' },
  { keys: 'Left / Right', text: 'turn' },
  { keys: 'Enter', text: 'end turn' },
  { keys: 'Z', text: 'undo' },
  { keys: 'H', text: 'all keys' },
];

// Translate a key press into an action, or null when the key means nothing.
// event: { key, shiftKey, ctrlKey, metaKey, altKey } as in a DOM keydown event.
// Actions: { type: 'select', wheel }, { type: 'turn', direction }, { type: 'end' },
// { type: 'undo' } and { type: 'redo' } (one wheel move), { type: 'undo_step' }
// and { type: 'redo_step' } (one single action), { type: 'restart' }, { type: 'menu' },
// { type: 'sound' }, { type: 'fast' }, { type: 'debug' }, { type: 'help' }.
export function keyToAction(event, wheelCount = 5) {
  if (!event || typeof event.key !== 'string' || event.altKey) return null;
  const key = event.key;
  const lower = key.toLowerCase();
  const command = Boolean(event.ctrlKey || event.metaKey);

  if (command) {
    // Only the usual undo and redo shortcuts, by wheel move. Everything else
    // stays with the browser.
    if (lower === 'z') return { type: event.shiftKey ? 'redo' : 'undo' };
    if (lower === 'y') return { type: 'redo' };
    return null;
  }
  if (/^[1-9]$/.test(key)) {
    const wheel = Number(key);
    return wheel <= wheelCount ? { type: 'select', wheel } : null;
  }
  if (key === 'ArrowLeft') return { type: 'turn', direction: 'left' };
  if (key === 'ArrowRight') return { type: 'turn', direction: 'right' };
  if (key === 'Enter') return { type: 'end' };
  if (key === 'Escape') return { type: 'menu' };
  // Z and Y work by wheel move, with Shift by single action.
  if (lower === 'z') return { type: event.shiftKey ? 'undo_step' : 'undo' };
  if (lower === 'y') return { type: event.shiftKey ? 'redo_step' : 'redo' };
  if (lower === 'r') return { type: 'restart' };
  if (lower === 'n') return { type: 'menu' };
  if (lower === 'm') return { type: 'sound' };
  if (lower === 'f') return { type: 'fast' };
  if (lower === 'd') return { type: 'debug' };
  if (lower === 'h' || key === '?') return { type: 'help' };
  return null;
}
