import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const pages = ['index', 'carrito', 'admin'];
const cssDir = path.join(root, 'css');
const jsDir = path.join(root, 'js');
const reportDir = path.join(root, 'tests', 'fase0');

fs.mkdirSync(cssDir, { recursive: true });
fs.mkdirSync(jsDir, { recursive: true });
fs.mkdirSync(reportDir, { recursive: true });

function resources(html) {
  return {
    stylesheets: [...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]),
    scripts: [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*><\/script>/gi)].map(m => m[1])
  };
}

const before = {};
const after = {};

for (const page of pages) {
  const htmlPath = path.join(root, `${page}.html`);
  let html = fs.readFileSync(htmlPath, 'utf8');
  before[page] = resources(html);

  const styleMatches = [...html.matchAll(/<style>([\s\S]*?)<\/style>/gi)];
  const inlineScriptMatches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  if (styleMatches.length !== 1) throw new Error(`${page}.html: se esperaba 1 <style>; encontrados ${styleMatches.length}`);
  if (inlineScriptMatches.length !== 1) throw new Error(`${page}.html: se esperaba 1 <script> inline; encontrados ${inlineScriptMatches.length}`);

  fs.writeFileSync(path.join(cssDir, `${page}.css`), `${styleMatches[0][1].trim()}\n`);
  fs.writeFileSync(path.join(jsDir, `${page}.js`), `${inlineScriptMatches[0][1].trim()}\n`);

  html = html.replace(styleMatches[0][0], [
    '<link rel="stylesheet" href="css/comun.css">',
    `<link rel="stylesheet" href="css/${page}.css">`
  ].join('\n  '));
  html = html.replace(inlineScriptMatches[0][0], [
    '<script src="js/logica.js"></script>',
    '  <script src="js/comun.js"></script>',
    `  <script src="js/${page}.js"></script>`
  ].join('\n'));

  fs.writeFileSync(htmlPath, html);
  after[page] = resources(html);
}

fs.writeFileSync(path.join(reportDir, 'recursos-antes.json'), JSON.stringify(before, null, 2) + '\n');
fs.writeFileSync(path.join(reportDir, 'recursos-despues.json'), JSON.stringify(after, null, 2) + '\n');

for (const page of pages) {
  for (const href of before[page].stylesheets) {
    if (!after[page].stylesheets.includes(href)) throw new Error(`${page}: se perdió la hoja ${href}`);
  }
  for (const src of before[page].scripts) {
    if (!after[page].scripts.includes(src)) throw new Error(`${page}: se perdió el script ${src}`);
  }
}

console.log('Extracción completada: 3 hojas CSS, 3 scripts y recursos externos conservados.');
