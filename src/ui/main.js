// Entry point of the page. The geometry presets were embedded by the build
// (scripts/build.js) as JSON in the page: they are read here and never edited.

import { validatePreset } from '../engine/geometry.js';
import { createApp } from './app.js';

function start() {
  const geometries = JSON.parse(document.getElementById('geometry').textContent);
  const errors = [];
  for (const [name, preset] of Object.entries(geometries.presets)) errors.push(...validatePreset(preset, name).errors);
  if (errors.length > 0) {
    document.getElementById('message').textContent = 'The embedded geometry is invalid: ' + errors.join('; ');
    return;
  }
  window.Downfall = createApp({ document, window, geometries });
}

if (typeof document !== 'undefined') start();
