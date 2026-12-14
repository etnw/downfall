// Public surface of the engine. No file access here: see load-node.js for
// reading config/geometry.json under Node.

export { norm, angleDiff, mirror, clockAngle } from './angles.js';
export {
  SUB_STEP,
  DEFAULT_LINKS,
  GeometryError,
  validatePreset,
  validateGeometryFile,
  getPreset,
  resolvePreset,
  slotAngle,
  ownViewAngle,
  chuteAngle,
  slotWidthTolerance,
} from './geometry.js';
export { makeRng, shuffled } from './rng.js';
export {
  CHIPS_PER_COLOUR,
  COLOURS_PER_PLAYER,
  CHIPS_PER_PLAYER,
  STARTING_ORDERS,
  DEFAULT_STARTING_ORDER,
  VARIANTS,
  SetupError,
  layoutForOrder,
  randomLayout,
  validateLayout,
  buildLayouts,
  assertLayouts,
} from './setup.js';
export { chipId, buildChips, createState, cloneState, locateChip } from './state.js';
export { settle, rotateWheel } from './physics.js';
export {
  DEFAULT_RULES,
  THREE_IN_A_ROW,
  otherPlayer,
  lastChipOnTrayWheel,
  wheelStatus,
  wheelStatuses,
  legalWheels,
  chipInOrder,
  judgeTrayChip,
} from './rules.js';
export { LOG_FORMAT, LOG_VERSION, MODES, ReplayError, Game, createGame, replay } from './game.js';
