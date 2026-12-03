import fs from 'node:fs';import path from 'node:path';import{spawnSync}from'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),fail=[];const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const admin=read('js/admin.js'),carrito=read('js/carrito.js'),html=read('admin.html'),comun=read('js/comun.js');
for(const n of fs.readdirSync(path.join(root,'js')).filter(x=>x.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',path.join(root,'js',n)],{encoding:'utf8'});if(r.status)fail.push(`${n}: ${r.stderr}`);}
const checks=[
 ['sigue mailto',!/mailto:/i.test(carrito)],['PIN no es de 6 dígitos',/\^\\d\{6\}\$/.test(admin)],['falta PBKDF2',/PBKDF2/.test(admin)],['falta cierre por inactividad',/SESSION_TIME\s*=\s*30/.test(admin)],
 ['falta pedido manual',/function guardarPedidoManual/.test(admin)],['falta parser editable',/function previsualizarPedidoPegado/.test(admin)],['falta impresión',/function imprimirPedido/.test(admin)],['falta búsqueda',/buscarPedidos/.test(html)],
 ['falta ajustes',/function guardarAjustes/.test(admin)],['falta prueba GitHub',/function probarConexionGitHub/.test(admin)],['descarga silenciosa al publicar',!/descargar\(json,\s*'catalogo\.json'/.test(admin)],
 ['publica base64',/Hay fotos pendientes de subir/.test(admin)],['falta conflicto 409',/res\.status!==409/.test(admin)],['falta vista previa',/index\.html\?preview=1/.test(admin)],['falta hash publicado',/PUBLICADO_HASH/.test(comun+admin)]
];for(const[m,o]of checks)if(!o)fail.push(m);
const t=spawnSync(process.execPath,['--test',path.join(root,'tests/fase0/logica.test.cjs'),path.join(root,'tests/fase1/seguridad.test.cjs'),path.join(root,'tests/fase2/pedidos.test.cjs')],{encoding:'utf8'});if(t.status)fail.push(t.stdout+t.stderr);
if(fail.length){console.error(fail.join('\n'));process.exit(1);}
