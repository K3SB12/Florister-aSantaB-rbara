import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

function replaceAll(relativePath, replacements) {
  const file = path.join(root, relativePath);
  let text = fs.readFileSync(file, 'utf8');
  for (const [before, after] of replacements) {
    const count = text.split(before).length - 1;
    if (!count) throw new Error(`${relativePath}: no se encontró ${before}`);
    text = text.split(before).join(after);
  }
  fs.writeFileSync(file, text);
}

replaceAll('admin.html', [
  ["localStorage.setItem('gh_repo',this.value)", 'localStorage.setItem(SB.STORAGE_KEYS.GITHUB_REPO,this.value)'],
  ["localStorage.setItem('gh_token',this.value)", 'localStorage.setItem(SB.STORAGE_KEYS.GITHUB_TOKEN,this.value)']
]);

replaceAll('js/admin.js', [
  ["localStorage.getItem('gh_repo')", 'localStorage.getItem(SB.STORAGE_KEYS.GITHUB_REPO)'],
  ["localStorage.getItem('gh_token')", 'localStorage.getItem(SB.STORAGE_KEYS.GITHUB_TOKEN)'],
  ["localStorage.getItem('admin_hash')", 'localStorage.getItem(SB.STORAGE_KEYS.ADMIN_HASH)'],
  ["localStorage.setItem('admin_hash', hash)", 'localStorage.setItem(SB.STORAGE_KEYS.ADMIN_HASH, hash)'],
  ["localStorage.removeItem('admin_hash')", 'localStorage.removeItem(SB.STORAGE_KEYS.ADMIN_HASH)'],
  ["₡${p.total?.toLocaleString('es-CR')||0}", "${SB.moneda(p.total)}"],
  ["₡${i.subtotal?.toLocaleString('es-CR')}", "${SB.moneda(i.subtotal)}"],
  ["₡${p.subtotal?.toLocaleString('es-CR')||0}", "${SB.moneda(p.subtotal)}"],
  ["₡${p.envio?.toLocaleString('es-CR')}", "${SB.moneda(p.envio)}"],
  ["₡${precio?.toLocaleString('es-CR')||0}", "${SB.moneda(precio)}"]
]);

replaceAll('js/carrito.js', [
  ["₡${item.precioUnitario.toLocaleString('es-CR')}", "${SB.moneda(item.precioUnitario)}"],
  ["₡${item.subtotal.toLocaleString('es-CR')}", "${SB.moneda(item.subtotal)}"],
  ["'₡' + costoExpress.toLocaleString('es-CR')", 'SB.moneda(costoExpress)'],
  ["'₡' + subtotal.toLocaleString('es-CR')", 'SB.moneda(subtotal)'],
  ["'₡' + total.toLocaleString('es-CR')", 'SB.moneda(total)'],
  ["₡${it.subtotal.toLocaleString('es-CR')}", "${SB.moneda(it.subtotal)}"],
  ["'₡' + (subtotal + costoExpress).toLocaleString('es-CR')", 'SB.moneda(subtotal + costoExpress)'],
  ["₡${costoExpress.toLocaleString('es-CR')}", "${SB.moneda(costoExpress)}"],
  ["₡${i.subtotal.toLocaleString('es-CR')}", "${SB.moneda(i.subtotal)}"],
  ["₡${subtotal.toLocaleString('es-CR')}", "${SB.moneda(subtotal)}"],
  ["₡${total.toLocaleString('es-CR')}", "${SB.moneda(total)}"]
]);

console.log('Moneda y claves de almacenamiento centralizadas.');
