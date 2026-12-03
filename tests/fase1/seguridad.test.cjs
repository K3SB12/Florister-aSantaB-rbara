const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function cargarComun() {
  const sandbox = { window: { SBLogica:{ fechaLocalISO:()=>'' }, setTimeout }, Intl };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(require.resolve('../../js/comun.js'),'utf8'), sandbox);
  return sandbox.window.SB;
}

test('escapeHTML neutraliza etiquetas, comillas y eventos', () => {
  const { escapeHTML } = cargarComun();
  const salida = escapeHTML(`<img src=x onerror="alert('x')">`);
  assert.equal(salida, '&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;');
});

test('urlImagenSegura acepta HTTPS y rutas del proyecto', () => {
  const { urlImagenSegura } = cargarComun();
  assert.equal(urlImagenSegura('https://example.com/a.jpg','x'),'https://example.com/a.jpg');
  assert.equal(urlImagenSegura('img/productos/a.jpg','x'),'img/productos/a.jpg');
  assert.equal(urlImagenSegura('javascript:alert(1)','segura.jpg'),'segura.jpg');
});
