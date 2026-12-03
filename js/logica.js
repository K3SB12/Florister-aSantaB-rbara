(function (global) {
  'use strict';

  function numeroSeguro(valor) {
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : 0;
  }

  function calcularSubtotal(items = []) {
    return items.reduce((total, item) => {
      const subtotal = item?.subtotal ?? numeroSeguro(item?.precioUnitario) * numeroSeguro(item?.cantidad);
      return total + numeroSeguro(subtotal);
    }, 0);
  }

  function calcularTotales(items = [], envio = 0) {
    const subtotal = calcularSubtotal(items);
    const costoEnvio = numeroSeguro(envio);
    return { subtotal, envio: costoEnvio, total: subtotal + costoEnvio };
  }
  function limitarCantidadSolicitada(cantidad=0,stock=0){return Math.max(0,Math.min(Math.max(0,numeroSeguro(cantidad)),Math.max(0,numeroSeguro(stock))));}

  function fechaLocalISO(fecha = new Date()) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  function fechaDesdeISO(fechaISO) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaISO || '');
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  function siguienteDiaAbierto(fecha, diasCerrados = [0]) {
    const resultado = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
    while (diasCerrados.includes(resultado.getDay())) resultado.setDate(resultado.getDate() + 1);
    return resultado;
  }

  function fechaMinimaEntrega(ahora = new Date(), horaCierre = 19, diasCerrados = [0]) {
    const base = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    if (ahora.getHours() >= horaCierre) base.setDate(base.getDate() + 1);
    return fechaLocalISO(siguienteDiaAbierto(base, diasCerrados));
  }

  function formatearFechaLocal(fechaISO) {
    const fecha = fechaDesdeISO(fechaISO);
    return fecha ? new Intl.DateTimeFormat('es-CR', { weekday:'short', day:'numeric', month:'short', year:'numeric' }).format(fecha) : fechaISO;
  }

  function normalizarFechaPedido(valor='') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
    const meses={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,oct:10,nov:11,dic:12};
    const m=String(valor).toLowerCase().match(/(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)?[,\s]*(\d{1,2})\s+([a-záéíóú]{3})\.?\s+(\d{4})/i);
    if(!m||!meses[m[2].slice(0,3)]) return '';
    return `${m[3]}-${String(meses[m[2].slice(0,3)]).padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  }

  function parsearPedidoWhatsApp(texto = '') {
    const buscar = (patron) => texto.match(patron)?.[1]?.trim() || '';
    const productos = [];
    for (const coincidencia of texto.matchAll(/^•\s+(.+?)\s+x(\d+)\s+=\s+₡([\d.\s,]+)/gm)) {
      productos.push({
        nombre: coincidencia[1].trim(),
        cantidad: Number(coincidencia[2]),
        subtotal: Number(coincidencia[3].replace(/[^\d]/g, ''))
      });
    }
    return {
      id: buscar(/\*PEDIDO #(PED-[^*\s]+)\*/),
      comprador: buscar(/\*👤 QUIEN COMPRA:\*[\s\S]*?Nombre:\s*([^\n]+)/),
      telefonoComprador: buscar(/\*👤 QUIEN COMPRA:\*[\s\S]*?Teléfono:\s*([^\n]+)/),
      receptor: buscar(/\*🎁 QUIEN RECIBE:\*[\s\S]*?Nombre:\s*([^\n]+)/),
      telefonoReceptor: buscar(/\*🎁 QUIEN RECIBE:\*[\s\S]*?Teléfono:\s*([^\n]+)/),
      fechaEntrega: normalizarFechaPedido(buscar(/Fecha:\s*([^\n]+)/)),
      horario: buscar(/Horario:\s*([^\n]+)/),
      tipoEntrega: /Express/i.test(buscar(/Tipo:\s*([^\n]+)/)) ? 'express' : 'recogida',
      direccion: buscar(/Señas completas:\s*([^\n]+)/) || buscar(/Referencia:\s*([^\n]+)/),
      referencia: buscar(/Referencia:\s*([^\n]+)/),
      mapaUrl: buscar(/Mapa:\s*([^\n]+)/),
      metodoPago: buscar(/Método:\s*([^\n]+)/),
      subtotal: Number(buscar(/Subtotal:\s*₡([\d.\s,]+)/).replace(/[^\d]/g, '')) || 0,
      total: Number(buscar(/\*💰 TOTAL:\s*₡([\d.\s,]+)\*/).replace(/[^\d]/g, '')) || 0,
      productos
    };
  }

  const api = Object.freeze({
    calcularSubtotal, calcularTotales, limitarCantidadSolicitada, fechaLocalISO, fechaDesdeISO,
    siguienteDiaAbierto, fechaMinimaEntrega, formatearFechaLocal, normalizarFechaPedido, parsearPedidoWhatsApp
  });
  global.SBLogica = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

