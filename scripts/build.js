// Build dist/downfall.html: one self-contained page with the engine, the
// interface, the styles and the geometry presets. Plain Node, no packages.
//
//   npm run build
//
// The modules under src/ are ES modules that import each other. Here each one
// is wrapped in a function, in dependency order, so the page needs no module
// loader and can be opened straight from disk.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGeometryFile } from '../src/engine/load-node.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const ENTRY = resolve(ROOT, 'src/ui/main.js');
export const TEMPLATE = resolve(ROOT, 'src/ui/index.template.html');
export const STYLE = resolve(ROOT, 'src/ui/style.css');
export const OUTPUT = resolve(ROOT, 'dist/downfall.html');

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?[ \t]*$/gm;
const EXPORT = /^export\s+(?=(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*))/gm;

// Turn one module into a function body. Returns { code, imports: [paths] }.
export function transformModule(source, file) {
  const imports = [];
  let code = source.replace(IMPORT, (all, names, from) => {
    if (!from.startsWith('.')) throw new Error(file + ': only relative imports can be bundled, found "' + from + '"');
    const path = resolve(dirname(file), from);
    imports.push(path);
    const list = names
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => n.replace(/\s+as\s+/, ': '));
    return 'const { ' + list.join(', ') + ' } = __modules[' + JSON.stringify(moduleName(path)) + '];';
  });
  const exported = [];
  code = code.replace(EXPORT, (all, name) => {
    exported.push(name);
    return '';
  });
  // Anything left is a form this small bundler does not know.
  const left = code.match(/^\s*(import|export)\b.*$/m);
  if (left) throw new Error(file + ': unsupported import or export: ' + left[0].trim());
  code += '\nreturn { ' + exported.join(', ') + ' };\n';
  return { code, imports };
}

function moduleName(path) {
  return relative(ROOT, path).split('\\').join('/');
}

// All modules reachable from the entry, each after the modules it imports.
export function bundle(entry = ENTRY) {
  const done = new Map();
  const order = [];
  const visit = (file, trail) => {
    if (done.has(file)) return;
    if (trail.includes(file)) throw new Error('circular import: ' + [...trail, file].map(moduleName).join(' > '));
    const mod = transformModule(readFileSync(file, 'utf8'), file);
    for (const dep of mod.imports) visit(dep, [...trail, file]);
    done.set(file, mod);
    order.push(file);
  };
  visit(entry, []);
  const parts = ["'use strict';", 'const __modules = {};'];
  for (const file of order) {
    const name = moduleName(file);
    parts.push('// ---- ' + name + ' ----');
    parts.push('__modules[' + JSON.stringify(name) + '] = (function () {\n' + done.get(file).code + '})();');
  }
  return { code: '(function () {\n' + parts.join('\n') + '\n})();', modules: order.map(moduleName) };
}

// JSON that is safe inside a script element.
function embedJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

// Build the page text. Returns { html, modules, presetName, presetNames, warnings }.
// Every preset of the config file is embedded. presetName is the default one,
// as named by "default" in the config file: the page plays it unless the
// address or the start screen picks another.
export function buildPage({ geometryPath } = {}) {
  // The geometry is checked here: a broken config file stops the build.
  const { file, warnings } = loadGeometryFile(geometryPath);
  const name = file.default;
  const { code, modules } = bundle();
  if (/<\/script/i.test(code)) throw new Error('the bundled code contains a closing script tag');
  const css = readFileSync(STYLE, 'utf8');
  const html = readFileSync(TEMPLATE, 'utf8')
    .replace('/*__CSS__*/', () => css.trim())
    .replace('__GEOMETRY_JSON__', () => embedJson({ default: name, presets: file.presets }))
    .replace('/*__JS__*/', () => code);
  return { html, modules, presetName: name, presetNames: Object.keys(file.presets), warnings };
}

export function build({ output = OUTPUT, geometryPath } = {}) {
  const page = buildPage({ geometryPath });
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, page.html);
  return { ...page, output };
}

// Run as a script: node scripts/build.js
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = build();
  for (const w of result.warnings) console.warn('geometry warning: ' + w);
  console.log('built ' + relative(ROOT, result.output) + ' (' + result.html.length + ' characters, ' + result.modules.length + ' modules, geometry presets ' + result.presetNames.join(', ') + ', default "' + result.presetName + '")');
}
