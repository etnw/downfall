// The build: one self-contained page with the engine and the geometry inside.

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build, buildPage, bundle, transformModule } from '../scripts/build.js';
import { keysToTray, playKeys } from '../scripts/solver.js';
import { GeometryError } from '../src/engine/geometry.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(ROOT, 'config/geometry.json'), 'utf8'));
const page = buildPage();

function scripts(html) {
  return [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => ({ attrs: m[1], text: m[2] }));
}

function embeddedGeometry(html) {
  const data = scripts(html).find((s) => s.attrs.includes('id="geometry"'));
  return JSON.parse(data.text);
}

test('build: writes one html file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-build-'));
  const output = join(dir, 'out', 'downfall.html');
  const result = build({ output });
  assert.equal(existsSync(output), true);
  const html = readFileSync(output, 'utf8');
  assert.equal(html, result.html);
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.trimEnd().endsWith('</html>'));
  assert.deepEqual(readdirSync(join(dir, 'out')), ['downfall.html']);
});

test('build: the page is self-contained, no addresses and no outside files', () => {
  const html = page.html;
  assert.equal(/https?:/i.test(html), false, 'no http or https address');
  assert.equal(/["'(=\s]\/\/[a-z0-9]/i.test(html.replace(/^\s*\/\/.*$/gm, '')), false, 'no protocol-relative address');
  assert.equal(/<link\b/i.test(html), false, 'no link element');
  assert.equal(/<(img|iframe|audio|video|object|embed|source)\b/i.test(html), false, 'no element that loads a file');
  assert.equal(/\s(src|href)\s*=/i.test(html), false, 'no src or href attribute');
  assert.equal(/@import/i.test(html), false, 'no css import');
  assert.equal(/@font-face/i.test(html), false, 'no web font');
  assert.equal(/url\((?!#)/i.test(html), false, 'url() only points into the page');
  assert.equal(/\b(fetch|importScripts)\s*\(|XMLHttpRequest|WebSocket|EventSource/.test(html), false, 'no network calls');
});

test('build: the script has no import, export or require left', () => {
  const all = scripts(page.html);
  assert.equal(all.length, 2, 'the geometry data and one script');
  const code = all.find((s) => s.attrs.trim() === '').text;
  assert.equal(/^\s*(import|export)\b/m.test(code), false, 'no import or export statement');
  assert.equal(/\bimport\s*\(/.test(code), false, 'no dynamic import');
  assert.equal(/\brequire\s*\(/.test(code), false, 'no require');
  assert.equal(/node:/.test(code), false, 'no Node module');
  // It is valid JavaScript.
  assert.doesNotThrow(() => new vm.Script(code));
});

test('build: all engine modules and interface modules are inside, the Node loader is not', () => {
  for (const name of ['angles', 'geometry', 'rng', 'setup', 'state', 'physics', 'rules', 'game']) {
    assert.ok(page.modules.includes('src/engine/' + name + '.js'), name);
  }
  for (const name of ['keymap', 'settings', 'transform', 'animation', 'sound', 'render', 'duo', 'boardview', 'hotseat', 'hotseatview', 'app', 'main']) {
    assert.ok(page.modules.includes('src/ui/' + name + '.js'), name);
  }
  assert.equal(page.modules.includes('src/engine/load-node.js'), false);
  assert.equal(page.modules[page.modules.length - 1], 'src/ui/main.js', 'the entry runs last');
});

// The page used to hold only the default preset as { name, preset }. Since the
// preset can be chosen on the page (geometry=name in the address, or the start
// screen), every preset is embedded as { default, presets }.
test('build: every geometry preset of the config file is embedded, value for value', () => {
  const embedded = embeddedGeometry(page.html);
  assert.deepEqual(Object.keys(embedded).sort(), ['default', 'presets']);
  assert.equal(embedded.default, config.default);
  assert.equal(page.presetName, config.default);
  assert.deepEqual(page.presetNames, Object.keys(config.presets));
  assert.deepEqual(Object.keys(embedded.presets), ['best_estimate', 'diagram_3', 'balanced_1', 'balanced_2', 'balanced_3']);
  assert.deepEqual(embedded.presets, config.presets);
  for (const name of Object.keys(config.presets)) assert.equal(embedded.presets[name].wheels.length, 5);
});

test('build: the default preset is chosen by the config file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-geometry-'));
  for (const name of Object.keys(config.presets)) {
    const edited = structuredClone(config);
    edited.default = name;
    const path = join(dir, name + '.json');
    writeFileSync(path, JSON.stringify(edited));
    const other = buildPage({ geometryPath: path });
    assert.equal(other.presetName, name);
    assert.equal(embeddedGeometry(other.html).default, name);
    assert.deepEqual(embeddedGeometry(other.html).presets, config.presets);
  }
});

test('build: editing the geometry file changes the next build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-geometry-'));
  const edited = structuredClone(config);
  edited.presets.diagram_3.wheels[4].keyStep = 24;
  edited.presets.best_estimate.slotTolerance = 7;
  const path = join(dir, 'geometry.json');
  writeFileSync(path, JSON.stringify(edited));
  const other = buildPage({ geometryPath: path });
  const embedded = embeddedGeometry(other.html);
  assert.equal(embedded.presets.diagram_3.wheels[4].keyStep, 24);
  assert.equal(embedded.presets.best_estimate.slotTolerance, 7);
  assert.notEqual(other.html, page.html);
});

test('build: an invalid geometry file stops the build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'downfall-geometry-'));
  const broken = structuredClone(config);
  broken.presets.best_estimate.wheels[1].x += 30; // wheels 1 and 2 no longer touch
  const path = join(dir, 'geometry.json');
  writeFileSync(path, JSON.stringify(broken));
  assert.throws(() => buildPage({ geometryPath: path }), GeometryError);
  // A preset that is not the default stops the build too, and so does a gap that is too wide.
  const wide = structuredClone(config);
  wide.presets.diagram_3.wheels[1].x += 30;
  writeFileSync(path, JSON.stringify(wide));
  assert.throws(() => buildPage({ geometryPath: path }), (err) => err instanceof GeometryError && /rim gap/.test(err.message));
});

test('build: the same sources give the same page', () => {
  assert.equal(buildPage().html, page.html);
});

test('build: the page can say what each geometry is, offers the choice and lists the keys', () => {
  assert.ok(/placeholder estimate/.test(page.html));
  assert.ok(/measured from Diagram 3 of the rule sheet/.test(page.html));
  assert.ok(/unknown placeholder/.test(page.html));
  assert.ok(/id="geometry-options"/.test(page.html));
  assert.ok(/id="hints"/.test(page.html));
  assert.ok(/aria-live="polite"/.test(page.html));
});

test('build: the page holds the layout for two players, the key list overlay and the mode list', () => {
  for (const id of ['duo', 'duo-top', 'duo-stage', 'duo-bottom', 'duo-turn-banner', 'duo-message', 'help', 'help-hints', 'mode-options', 'two-player-fieldset', 'first-options', 'seed-option', 'three-option', 'penalty-option']) {
    assert.equal(page.html.split('id="' + id + '"').length, 2, 'one element with id ' + id);
  }
  assert.ok(/Two players, side by side/.test(page.html));
  assert.ok(/not built yet/.test(page.html));
});

test('build: the page holds the game against the computer: its entry, its options and the policy code', () => {
  for (const id of ['computer-fieldset', 'seat-options', 'level-options', 'view-options']) {
    assert.equal(page.html.split('id="' + id + '"').length, 2, 'one element with id ' + id);
  }
  assert.ok(/One player against the computer/.test(page.html));
  assert.ok(/Computer is moving/.test(page.html));
  // The policies are bundled into the page, which still loads nothing else.
  for (const name of ['src/ai/index.js', 'src/ai/easy.js', 'src/ai/search.js', 'src/ai/view.js', 'src/ai/sim.js', 'src/ui/versus.js']) {
    assert.ok(page.modules.includes(name), name);
  }
});

test('build: the page holds the mode with a hidden side: its entry, its option and its cover words', () => {
  assert.equal(page.html.split('id="analysis-option"').length, 2, 'one checkbox for full undo');
  assert.ok(/Allow full undo \(analysis, reveals hidden information\)/.test(page.html));
  assert.ok(/Two players, one hidden/.test(page.html));
  assert.ok(/it is your turn\./.test(page.html) && /when only you are looking\./.test(page.html));
  assert.ok(/a chip on the far side changed wheels/.test(page.html));
  // The page of this mode is built by the script, so nothing of it sits in the page beforehand.
  assert.equal(/id="hot/.test(page.html), false);
});

test('build: the bundled engine plays a whole game with each embedded geometry', () => {
  // Open the bundle up so that the test can reach the modules inside.
  const { code } = bundle();
  const opened = code.replace(/\}\)\(\);$/, 'return __modules; })();');
  assert.notEqual(opened, code);
  const modules = vm.runInNewContext(opened, { structuredClone, URLSearchParams });
  const { createGame } = modules['src/engine/game.js'];
  for (const [name, preset] of Object.entries(embeddedGeometry(page.html).presets)) {
    const game = createGame({ geometry: preset, geometryName: name, mode: 'solo' });
    const plan = keysToTray(game, 10, { keepOrder: true });
    assert.equal(plan.trayCount, 10, name);
    assert.equal(playKeys(game, plan.keys), true, name);
    assert.equal(game.result.winner, 1, name);
    assert.equal(game.result.reason, 'finished', name);
  }
});

test('build: imports become lookups and exports become the returned object', () => {
  const file = join(ROOT, 'src/ui/example.js');
  const source = [
    "import { a, b as c } from '../engine/angles.js';",
    'import {',
    '  d,',
    "} from './other.js';",
    'export const X = 1;',
    'export function f() { return a + c + d; }',
    'export class K {}',
    'const hidden = 2;',
  ].join('\n');
  const { code, imports } = transformModule(source, file);
  assert.deepEqual(imports, [join(ROOT, 'src/engine/angles.js'), join(ROOT, 'src/ui/other.js')]);
  assert.ok(code.includes('const { a, b: c } = __modules["src/engine/angles.js"];'));
  assert.ok(code.includes('const { d } = __modules["src/ui/other.js"];'));
  assert.ok(code.includes('return { X, f, K };'));
  assert.equal(/^\s*(import|export)\b/m.test(code), false);
});

test('build: forms the bundler does not know are refused, not passed through', () => {
  const file = join(ROOT, 'src/ui/example.js');
  assert.throws(() => transformModule("import fs from 'node:fs';", file), /unsupported/);
  assert.throws(() => transformModule("import { readFileSync } from 'node:fs';", file), /relative/);
  assert.throws(() => transformModule("import * as all from './x.js';", file), /unsupported/);
  assert.throws(() => transformModule("export { a } from './x.js';", file), /unsupported/);
  assert.throws(() => transformModule('export default 1;', file), /unsupported/);
});

// ---- house style ----

function textFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.git', 'dist', '_archive'].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) textFiles(path, out);
    else if (/\.(js|json|css|html|md)$/.test(name)) out.push(path);
  }
  return out;
}

test('style: no em dash and no spaced en dash in sources, docs or the built page', () => {
  const emDash = String.fromCharCode(0x2014);
  const enDash = String.fromCharCode(0x2013);
  const bad = (text) => text.includes(emDash) || text.includes(' ' + enDash) || text.includes(enDash + ' ');
  assert.equal(bad(page.html), false, 'built page');
  for (const path of textFiles(ROOT)) {
    assert.equal(bad(readFileSync(path, 'utf8')), false, path);
  }
});
