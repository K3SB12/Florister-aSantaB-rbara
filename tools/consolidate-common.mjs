import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

function replaceExact(relativePath, replacements) {
  const file = path.join(root, relativePath);
  let text = fs.readFileSync(file, 'utf8');
  for (const [before, after] of replacements) {
    const count = text.split(before).length - 1;
    if (count !== 1) throw new Error(`${relativePath}: reemplazo esperado una vez, encontrado ${count}: ${before.slice(0, 60)}`);
    text = text.replace(before, after);
  }
  fs.writeFileSync(file, text);
}

replaceExact('js/index.js', [
  ["  const STORAGE_KEY = 'floristeria_completa';\n  const CART_KEY    = 'sb_carrito';", "  const { DATOS: STORAGE_KEY, CARRITO: CART_KEY } = SB.STORAGE_KEYS;"],
  ["  function mostrarToast(msg) {\n    const t = document.getElementById('toast');\n    document.getElementById('toastMsg').textContent = msg;\n    t.classList.add('show');\n    setTimeout(() => t.classList.remove('show'), 2200);\n  }", "  const mostrarToast = SB.crearToast({ duracion: 2200, aceptaTipo: false });"],
  ["₡${precio.toLocaleString('es-CR')}", "${SB.moneda(precio)}"],
  ["₡${p.precioRegular.toLocaleString('es-CR')}", "${SB.moneda(p.precioRegular)}"]
]);

replaceExact('js/carrito.js', [
  ["  const CART_KEY    = 'sb_carrito';\n  const DATA_KEY    = 'floristeria_completa';\n  const PEDIDOS_KEY = 'sb_pedidos_historial';", "  const { CARRITO: CART_KEY, DATOS: DATA_KEY, PEDIDOS: PEDIDOS_KEY } = SB.STORAGE_KEYS;"],
  ["  let config = { whatsapp: '50686053613', tarifaExpress: 650 };", "  let config = { ...SB.DEFAULT_CONFIG };"],
  ["  function mostrarToast(msg, tipo='ok') {\n    const t = document.getElementById('toast');\n    document.getElementById('toastMsg').textContent = msg;\n    const icon = t.querySelector('i');\n    icon.className = tipo === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';\n    t.className = `toast ${tipo}`;\n    t.classList.add('show');\n    setTimeout(() => t.classList.remove('show'), 2800);\n  }", "  const mostrarToast = SB.crearToast({ duracion: 2800 });"]
]);

let carrito = fs.readFileSync(path.join(root, 'js/carrito.js'), 'utf8');
carrito = carrito.replaceAll("carrito.reduce((s,i) => s + i.subtotal, 0)", 'SBLogica.calcularSubtotal(carrito)');
fs.writeFileSync(path.join(root, 'js/carrito.js'), carrito);

replaceExact('js/admin.js', [
  ["  const STORAGE_KEY = 'floristeria_completa';\n  const AUTH_KEY    = 'admin_auth';\n  const PEDIDOS_KEY = 'sb_pedidos_historial';\n  const GATE_PIN_KEY = 'gate_pin_hash';\n  const GATE_ATTEMPTS_KEY = 'gate_attempts';", "  const {\n    DATOS: STORAGE_KEY, AUTH: AUTH_KEY, PEDIDOS: PEDIDOS_KEY,\n    PIN_HASH: GATE_PIN_KEY, INTENTOS_PIN: GATE_ATTEMPTS_KEY\n  } = SB.STORAGE_KEYS;"],
  ["    config: { whatsapp:'50686053613', tarifaExpress:650 }", "    config: { ...SB.DEFAULT_CONFIG }"],
  ["  function toast(msg, tipo='ok') {\n    const t = document.getElementById('toast');\n    document.getElementById('toastMsg').textContent = msg;\n    t.querySelector('i').className = tipo==='error' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';\n    t.className = `toast ${tipo} show`;\n    setTimeout(() => t.classList.remove('show'), 3000);\n  }", "  const toast = SB.crearToast({ duracion: 3000 });"]
]);

replaceExact('css/index.css', [
  ['    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }\n    html { scroll-behavior: smooth; }\n\n    html { overflow-x: hidden; -webkit-text-size-adjust: 100%; }', '    html { scroll-behavior: smooth; }'],
  ['    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }\n', '']
]);

replaceExact('css/carrito.css', [
  ['    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}\n    html{overflow-x:hidden;-webkit-text-size-adjust:100%;}\n', ''],
  ['    .toast.show{opacity:1;transform:translateX(-50%) translateY(0);}\n    .toast.error i{color:#F87171;}\n    .toast.ok i{color:#4ADE80;}\n', '']
]);

replaceExact('css/admin.css', [
  ['    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}\n    html{overflow-x:hidden;-webkit-text-size-adjust:100%;}\n', ''],
  ['    button,input,select,textarea{font:inherit;}\n', ''],
  ['    .toast.show{opacity:1;transform:translateX(-50%) translateY(0);}\n    .toast.ok i{color:#4ADE80;}\n    .toast.error i{color:#F87171;}\n', ''],
  ['    .hidden{display:none!important;}\n', '']
]);

console.log('Consolidación completada con reemplazos exactos.');
