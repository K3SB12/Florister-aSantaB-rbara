import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root=path.resolve(import.meta.dirname,'..');
const failures=[];
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const carrito=read('js/carrito.js');
const admin=read('js/admin.js');
const index=read('js/index.js');

for(const name of fs.readdirSync(path.join(root,'js')).filter(x=>x.endsWith('.js'))){
  const r=spawnSync(process.execPath,['--check',path.join(root,'js',name)],{encoding:'utf8'});
  if(r.status!==0) failures.push(`${name}: ${r.stderr.trim()}`);
}

const checks=[
  ['fecha UTC todavía aplicada', !/toISOString\(\)\.split/.test(carrito+admin)],
  ['límite de 50 pedidos todavía aplicado', !/slice\(0\s*,\s*50\)/.test(carrito+admin)],
  ['dirección alternativa todavía sustituye señas', !/dirTxt\s*\|\|\s*refs/.test(carrito)],
  ['carrito se borra dentro de enviarPedido', !/function enviarPedido[\s\S]*?localStorage\.removeItem\(CART_KEY\)[\s\S]*?function guardarPedido/.test(carrito)],
  ['publicación aún filtra inactivos', !/productos:\s*datos\.productos\.filter|categorias:\s*datos\.categorias\.filter/.test(admin)],
  ['onclick dinámico interpolado', !/onclick=["'][^"']*\$\{/.test(index+carrito+admin)],
  ['falta confirmación de envío', /function confirmarPedidoEnviado/.test(carrito)],
  ['falta reinicio integral', /function reiniciarTodo/.test(carrito)],
  ['falta revalidación del catálogo', /function revalidarCarrito/.test(carrito)],
  ['falta instantánea previa a restaurar', /crearInstantanea\('antes de restaurar respaldo'\)/.test(admin)],
  ['falta archivo de pedidos', /function renderArchivo/.test(admin)],
  ['falta exportación CSV de archivo', /function exportarArchivoCSV/.test(admin)],
  ['falta deshacer papelera', /function deshacerUltimoBorrado/.test(admin)],
  ['falta recuperación desde catálogo publicado', /Recuperar productos y categorías desde el catálogo publicado/.test(admin)]
];
for(const [mensaje,ok] of checks) if(!ok) failures.push(mensaje);

const unit=spawnSync(process.execPath,['--test',path.join(root,'tests/fase0/logica.test.cjs'),path.join(root,'tests/fase1/seguridad.test.cjs')],{encoding:'utf8'});
if(unit.status!==0) failures.push(unit.stdout+unit.stderr);

if(failures.length){ console.error(failures.join('\n')); process.exit(1); }
