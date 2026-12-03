const test=require('node:test');
const assert=require('node:assert/strict');
const logica=require('../../js/logica.js');
const pedidos=require('../../js/pedidos.js');

test('parser recupera un pedido de WhatsApp y normaliza fecha',()=>{
  const texto=`*PEDIDO #PED-123456*\n*👤 QUIEN COMPRA:*\nNombre: Ana\nTeléfono: 8888-8888\n*🎁 QUIEN RECIBE:*\nNombre: Luis\nTeléfono: 8777-7777\nFecha: jue, 3 dic 2026\nHorario: Mañana (8am–12pm)\nTipo: Express a domicilio\nReferencia: Iglesia 100m sur\nSeñas completas: Casa verde\n• Rosas x2 = ₡30 000\nMétodo: SINPE Móvil\nSubtotal: ₡30 000\n*💰 TOTAL: ₡31 300*`;
  const p=logica.parsearPedidoWhatsApp(texto);
  assert.equal(p.id,'PED-123456');assert.equal(p.fechaEntrega,'2026-12-03');assert.equal(p.tipoEntrega,'express');assert.equal(p.productos.length,1);assert.equal(p.total,31300);
});
test('capa de pedidos busca, ordena y detecta duplicados',()=>{
  const lista=[{id:'PED-2',cliente:'Bea',fechaEntrega:'2026-12-05'},{id:'PED-1',cliente:'Ana',telefonoCliente:'8888',fechaEntrega:'2026-12-03'}];
  assert.equal(pedidos.existeId(lista,'PED-1'),true);assert.equal(pedidos.buscar(lista,'8888').length,1);assert.equal(pedidos.ordenarPorEntrega(lista)[0].id,'PED-1');
});
