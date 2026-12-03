import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const pages = ['index', 'carrito', 'admin'];
const before = JSON.parse(fs.readFileSync(path.join(root, 'tests/fase0/recursos-antes.json'), 'utf8'));
const after = JSON.parse(fs.readFileSync(path.join(root, 'tests/fase0/recursos-despues.json'), 'utf8'));
const failures = [];

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, `${page}.html`), 'utf8');
  if (/<style>[\s\S]*?<\/style>/i.test(html)) failures.push(`${page}: conserva CSS inline`);
  if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html)) failures.push(`${page}: conserva JS inline`);
  for (const resource of [...before[page].stylesheets, ...before[page].scripts]) {
    if (![...after[page].stylesheets, ...after[page].scripts].includes(resource)) failures.push(`${page}: recurso externo perdido: ${resource}`);
  }
  for (const relative of [`css/${page}.css`, 'css/comun.css', `js/${page}.js`, 'js/comun.js', 'js/logica.js']) {
    if (!fs.existsSync(path.join(root, relative))) failures.push(`${page}: recurso local ausente: ${relative}`);
  }
  const cssCommon = html.indexOf('css/comun.css');
  const cssPage = html.indexOf(`css/${page}.css`);
  const jsLogic = html.indexOf('js/logica.js');
  const jsCommon = html.indexOf('js/comun.js');
  const jsPage = html.indexOf(`js/${page}.js`);
  if (!(cssCommon >= 0 && cssCommon < cssPage)) failures.push(`${page}: orden CSS incorrecto`);
  if (!(jsLogic >= 0 && jsLogic < jsCommon && jsCommon < jsPage)) failures.push(`${page}: orden JS incorrecto`);
}

const jsFiles = fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js'));
for (const name of jsFiles) {
  const check = spawnSync(process.execPath, ['--check', path.join(root, 'js', name)], { encoding: 'utf8' });
  if (check.status !== 0) failures.push(`${name}: ${check.stderr.trim()}`);
}

const unit = spawnSync(process.execPath, ['--test', path.join(root, 'tests/fase0/logica.test.cjs')], { encoding: 'utf8' });
if (unit.status !== 0) failures.push(`pruebas lógicas: ${unit.stdout}\n${unit.stderr}`.trim());

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
