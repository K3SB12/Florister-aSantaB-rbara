const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularSubtotal, calcularTotales, fechaLocalISO, fechaMinimaEntrega, formatearFechaLocal, parsearPedidoWhatsApp } = require('../../js/logica.js');

test('calcula subtotal con subtotales existentes', () => {
  assert.equal(calcularSubtotal([{ subtotal: 15000 }, { subtotal: 21000 }]), 36000);
});

test('calcula subtotal desde precio y cantidad como alternativa', () => {
  assert.equal(calcularSubtotal([{ precioUnitario: 5000, cantidad: 3 }]), 15000);
});

test('calcula total con envío', () => {
  assert.deepEqual(calcularTotales([{ subtotal: 15000 }], 2600), {
    subtotal: 15000,
    envio: 2600,
    total: 17600
  });
});

test('genera fecha ISO con componentes locales', () => {
  const fecha = new Date(2026, 11, 2, 20, 30, 0);
  assert.equal(fechaLocalISO(fecha), '2026-12-02');
});

test('mantiene la fecha local a las 20:30 y avanza tras el cierre', () => {
  const fecha = new Date(2026, 11, 2, 20, 30, 0);
  assert.equal(fechaLocalISO(fecha), '2026-12-02');
  assert.equal(fechaMinimaEntrega(fecha, 19, [0]), '2026-12-03');
});

test('salta el domingo como día cerrado', () => {
  const sabadoTarde = new Date(2026, 11, 5, 20, 30, 0);
  assert.equal(fechaMinimaEntrega(sabadoTarde, 19, [0]), '2026-12-07');
});

test('presenta la fecha sin exponer el valor ISO crudo', () => {
  assert.match(formatearFechaLocal('2026-12-03'), /3/);
});

test('interpreta el formato actual de pedido por WhatsApp', () => {
  const texto = `🌸 *Floristería Santa Bárbara* — Nuevo pedido

*PEDIDO #PED-123456*
*👤 QUIEN COMPRA:*
Nombre: Ana
Teléfono: 8888-8888

*🎁 QUIEN RECIBE:*
Nombre: Luis
Teléfono: 8777-7777

Fecha: 2026-12-03
Horario: mañana
• Rosas x2 = ₡30 000
Método: SINPE Móvil
*💰 TOTAL: ₡32 600*`;
  const pedido = parsearPedidoWhatsApp(texto);
  assert.equal(pedido.id, 'PED-123456');
  assert.equal(pedido.comprador, 'Ana');
  assert.equal(pedido.receptor, 'Luis');
  assert.equal(pedido.productos[0].cantidad, 2);
  assert.equal(pedido.total, 32600);
});

