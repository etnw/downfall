// Entry point of the page. The geometry preset was embedded by the build
// (scripts/build.js) as JSON in the page: it is read here and never edited.

import { validatePreset } from '../engine/geometry.js';
import { createApp } from './app.js';

function start() {
  const geometry = JSON.parse(document.getElementById('geometry').textContent);
  const { errors } = validatePreset(geometry.preset, geometry.name);
  if (errors.length > 0) {
    document.getElementById('message').textContent = 'The embedded geometry is invalid: ' + errors.join('; ');
    return;
  }
  window.Downfall = createApp({ document, window, geometry });
}

if (typeof document !== 'undefined') start();
