// Node only: read and check config/geometry.json from disk.
// Kept apart from geometry.js so the rest of the engine has no file access.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GeometryError, validateGeometryFile, getPreset } from './geometry.js';

export const DEFAULT_GEOMETRY_PATH = fileURLToPath(new URL('../../config/geometry.json', import.meta.url));

// Returns { file, warnings }. Throws GeometryError when the file is invalid.
export function loadGeometryFile(path = DEFAULT_GEOMETRY_PATH) {
  let file;
  try {
    file = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new GeometryError(['cannot read ' + path + ': ' + err.message]);
  }
  const { errors, warnings } = validateGeometryFile(file);
  if (errors.length > 0) throw new GeometryError(errors);
  return { file, warnings };
}

// Returns { name, preset, warnings } for the named preset, or the default one.
export function loadPreset(name, path = DEFAULT_GEOMETRY_PATH) {
  const { file, warnings } = loadGeometryFile(path);
  return { ...getPreset(file, name), warnings };
}
