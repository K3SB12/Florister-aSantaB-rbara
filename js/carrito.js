// ============================================
  // VARIABLES
  // ============================================
  const { CARRITO: CART_KEY, DATOS: DATA_KEY, PEDIDOS: PEDIDOS_KEY, PEDIDO_PENDIENTE: PENDING_KEY } = SB.STORAGE_KEYS;

  let carrito      = [];
  let map          = null;
  let marker       = null;
  let leafletLoaded = false;
  let pasoActual   = 1;
  let costoExpress = 0;
  let distanciaKm  = 0;
  let usarDirManual = false;
  let textoPedido  = '';
  let pedidoPendiente = null;

  const FLORISTERIA = { lat: 10.034784, lng: -84.158785 };
  let config = { ...SB.DEFAULT_CONFIG };

  // ============================================
  // INICIALIZACIÓN
  // ============================================
  document.addEventListener('DOMContentLoaded', async () => {
    await cargarConfig();
    cargarCarrito();
    setFechaMin();
    document.getElementById('mensajeTarjeta')
      .addEventListener('input', e => document.getElementById('charCount').textContent = e.target.value.length);
    // Formateo automático teléfonos
    ['telefonoComprador','telefonoReceptor'].forEach(id => {
      document.getElementById(id).addEventListener('input', formatTel);
    });
    // Restaurar campos guardados
    restaurarFormulario();
    // Guardar campos en tiempo real
    escucharFormulario();
    restaurarPedidoPendiente();
    document.getElementById('fecha').addEventListener('change', validarFechaEntrega);
  });

  async function cargarConfig() {
    try {
      const d = JSON.parse(localStorage.getItem(DATA_KEY) || '{}');
      if (d.config) config = { ...config, ...d.config };
    } catch(_) {}
    try{const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-cache'});if(r.ok){const d=await r.json();config={...config,...(d.config||{})};}}catch(_){}
    document.querySelectorAll('[data-sinpe]').forEach(e=>e.textContent=config.sinpe||config.whatsapp.slice(-8));
    document.querySelectorAll('[data-banco]').forEach(e=>e.textContent=`${config.banco} – Cuenta IBAN: ${config.iban}`);
  }

  function setFechaMin() {
    const hoy = SBLogica.fechaMinimaEntrega(new Date(), config.horaCierre, config.diasCerrados);
    const f = document.getElementById('fecha');
    f.min = hoy;
    if (!f.value || f.value < hoy) f.value = hoy;
  }

  function validarFechaEntrega() {
    const f = document.getElementById('fecha');
    const fecha = SBLogica.fechaDesdeISO(f.value);
    if (!fecha || f.value < f.min || (config.diasCerrados || [0]).includes(fecha.getDay())) {
      mostrarToast('Selecciona un día abierto y no anterior a la fecha mínima','error');
      f.value = SBLogica.fechaMinimaEntrega(new Date(), config.horaCierre, config.diasCerrados);
      return false;
    }
    return true;
  }

  // ============================================
  // FORMATEO TELÉFONO
  // ============================================
  function formatTel(e) {
    let v = e.target.value.replace(/\D/g,'').slice(0,8);
    if (v.length > 4) v = v.slice(0,4) + '-' + v.slice(4);
    e.target.value = v;
  }

  // ============================================
  // CARRITO
  // ============================================
  function cargarCarrito() {
    carrito = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    const itemsEl  = document.getElementById('carritoItems');
    const vacioEl  = document.getElementById('carritoVacio');
    const resumenEl= document.getElementById('resumenCarrito');
    const btnCont  = document.getElementById('btnContinuar');

    if (!carrito.length) {
      itemsEl.innerHTML = '';
      vacioEl.style.display = 'block';
      resumenEl.style.display = 'none';
      btnCont.disabled = true;
      return;
    }
    vacioEl.style.display = 'none';
    resumenEl.style.display = 'block';
    btnCont.disabled = false;

    itemsEl.innerHTML = carrito.map((item, i) => {
      const nombre = SB.escapeHTML(item.nombre);
      const imagen = SB.urlImagenSegura(item.imagen, 'https://placehold.co/68x68/EEE8DC/2D5A3D?text=Flor');
      return `
      <div class="item-row">
        <img class="item-img" src="${imagen}" alt="${nombre}"
          onerror="this.src='https://placehold.co/68x68/EEE8DC/2D5A3D?text=Flor'">
        <div class="item-info">
          <p class="item-nombre">${nombre}</p>
          <p class="item-precio">${SB.moneda(item.precioUnitario)}</p>
          <div class="qty-ctrl">
            <button class="qty-btn" data-cart-action="cantidad" data-index="${i}" data-delta="-1">−</button>
            <span class="qty-val">${Number(item.cantidad)||0}</span>
            <button class="qty-btn" data-cart-action="cantidad" data-index="${i}" data-delta="1">+</button>
          </div>
        </div>
        <span class="item-subtotal">${SB.moneda(item.subtotal)}</span>
        <button class="item-del" data-cart-action="eliminar" data-index="${i}" aria-label="Eliminar">
          <i class="fas fa-trash"></i>
        </button>
      </div>`;
    }).join('');

    calcularTotales();
  }

  document.getElementById('carritoItems').addEventListener('click', e => {
    const boton=e.target.closest('[data-cart-action]'); if(!boton) return;
    const indice=Number(boton.dataset.index);
    if(boton.dataset.cartAction==='cantidad') cambiarQty(indice,Number(boton.dataset.delta));
    if(boton.dataset.cartAction==='eliminar') eliminarItem(indice);
  });

  function cambiarQty(i, delta) {
    const nueva = carrito[i].cantidad + delta;
    if (nueva < 1) return;
    const max=Number(carrito[i].stock)||Infinity;if(nueva>max){mostrarToast(`Solo quedan ${max} disponibles`,'error');return;}
    carrito[i].cantidad = nueva;
    carrito[i].subtotal = nueva * carrito[i].precioUnitario;
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
    cargarCarrito();
  }

  function eliminarItem(i) {
    if (!confirm('¿Eliminar este producto?')) return;
    carrito.splice(i,1);
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
    cargarCarrito();
    mostrarToast('Producto eliminado','ok');
  }

  function vaciarCarrito() {
    if (!confirm('¿Vaciar todo el carrito?')) return;
    localStorage.removeItem(CART_KEY);
    carrito = [];
    cargarCarrito();
    mostrarToast('Carrito vaciado','ok');
  }

  function calcularTotales() {
    const subtotal  = SBLogica.calcularSubtotal(carrito);
    const tipo      = document.querySelector('input[name="tipoEntrega"]:checked')?.value || 'express';
    costoExpress    = 0;

    if (tipo === 'express' && (distanciaKm > 0 || usarDirManual)) {
      const km = distanciaKm > 0 ? distanciaKm : 5;
      costoExpress = Math.round(km * (config.factorRuta||1) * config.tarifaExpress);
      document.getElementById('filaExpress').style.display = 'flex';
      document.getElementById('costoExpressDisplay').textContent = SB.moneda(costoExpress);
    } else {
      document.getElementById('filaExpress').style.display = 'none';
    }
    const total = subtotal + costoExpress;
    document.getElementById('subtotal').textContent  = SB.moneda(subtotal);
    document.getElementById('totalFinal').textContent = SB.moneda(total);
  }

  // ============================================
  // PASOS
  // ============================================
  async function revalidarCarrito() {
    let catalogo = null;
    try {
      const respuesta = await fetch('catalogo.json?v=' + Date.now(), { cache:'no-cache' });
      if (respuesta.ok) catalogo = await respuesta.json();
    } catch (_) {}
    if (!catalogo) {
      try { catalogo = JSON.parse(localStorage.getItem(DATA_KEY) || 'null'); } catch (_) {}
    }
    if (!catalogo?.productos) {
      mostrarToast('No se pudo confirmar el catálogo actual. Revisa tu conexión.','error');
      return false;
    }
    const cambios = [];
    const actual = new Map(catalogo.productos.map(p => [String(p.id), p]));
    const revisado = [];
    for (const item of carrito) {
      const producto = actual.get(String(item.id));
      if (!producto || producto.activo === false || producto.eliminado) {
        cambios.push(`${item.nombre}: ya no está disponible`);
        continue;
      }
      const precio = producto.precioTemporadaActivo && producto.precioTemporada ? producto.precioTemporada : producto.precioRegular;
      const cantidad = SBLogica.limitarCantidadSolicitada(Number(item.cantidad)||1, Number(producto.stock??item.cantidad));
      if (!cantidad) { cambios.push(`${item.nombre}: agotado`); continue; }
      if (precio !== item.precioUnitario) cambios.push(`${item.nombre}: precio actualizado a ${SB.moneda(precio)}`);
      if (cantidad !== item.cantidad) cambios.push(`${item.nombre}: cantidad ajustada a ${cantidad}`);
      revisado.push({ ...item, nombre:producto.nombre, precioUnitario:precio, cantidad, subtotal:precio*cantidad });
    }
    carrito = revisado;
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
    cargarCarrito();
    const aviso = document.getElementById('avisosCatalogo');
    aviso.style.display = cambios.length ? 'block' : 'none';
    aviso.innerHTML = cambios.length ? `<strong>Cambios en el catálogo:</strong><ul>${cambios.map(c => `<li>${SB.escapeHTML(c)}</li>`).join('')}</ul>` : '';
    if (!carrito.length) {
      mostrarToast('Los productos del carrito ya no están disponibles','error');
      return false;
    }
    return true;
  }

  async function irAPaso(n) {
    if (n === 2 && !carrito.length) {
      mostrarToast('Tu carrito está vacío','error'); return;
    }
    if (n === 3 && (!validarPaso2() || !(await revalidarCarrito()))) return;

    [1,2,3].forEach(i => {
      document.getElementById(`step${i}Content`).style.display = (i === n ? 'block' : 'none');
      const num = document.getElementById(`sn${i}`);
      const lbl = document.getElementById(`sl${i}`);
      num.classList.remove('active','done');
      lbl.classList.remove('active');
      if (i < n)  { num.classList.add('done'); num.innerHTML = '<i class="fas fa-check" style="font-size:12px"></i>'; }
      else if (i === n) { num.classList.add('active'); num.textContent = i; lbl.classList.add('active'); }
      else { num.textContent = i; }
    });
    [12,23].forEach(pair => {
      const el = document.getElementById(`ss${pair}`);
      const from = Math.floor(pair/10), to = pair%10;
      el.classList.toggle('done', n > to || (n >= from && n > from));
    });

    pasoActual = n;
    window.scrollTo({top:0,behavior:'smooth'});
    // La sección estaba oculta durante la restauración inicial. Activarla aquí
    // evita que el mapa se cree con ancho cero y obligue a cambiar de opción.
    if (n === 2) toggleEntrega();
    if (n === 3) armarResumen();
  }

  // ============================================
  // TOGGLE
  // ============================================
  function toggleReceptor() {
    const igual = document.getElementById('mismoReceptor').checked;
    const div   = document.getElementById('datosReceptorDiv');
    div.style.opacity = igual ? '0.45' : '1';
    div.style.pointerEvents = igual ? 'none' : 'auto';
    div.querySelectorAll('input').forEach(inp => inp.required = !igual);
  }

  function toggleEntrega() {
    const tipo = document.querySelector('input[name="tipoEntrega"]:checked').value;
    document.getElementById('seccionExpress').style.display = tipo === 'express' ? 'block' : 'none';
    document.getElementById('infoRecogida').style.display   = tipo === 'recogida' ? 'block' : 'none';

    const pagoEf = document.getElementById('pagoEfectivo');
    if (tipo === 'express') {
      pagoEf.classList.add('disabled');
      const efInput = pagoEf.querySelector('input');
      if (efInput.checked) document.querySelector('input[name="pago"][value="sinpe"]').checked = true;
    } else {
      pagoEf.classList.remove('disabled');
    }

    // Iniciar mapa si es express y aún no cargó
    const pasoEntregaVisible = document.getElementById('step2Content').style.display !== 'none';
    if (tipo === 'express' && pasoEntregaVisible) {
      setTimeout(() => {
        if (!map) inicializarMapa();
        else map.invalidateSize();
      }, 150);
    }
    calcularTotales();
  }

  // ============================================
  // VALIDACIÓN PASO 2
  // ============================================
  function validarPaso2() {
    const nomC = document.getElementById('nombreComprador').value.trim();
    const telC = document.getElementById('telefonoComprador').value.trim();
    const fecha= document.getElementById('fecha').value;
    const tipo = document.querySelector('input[name="tipoEntrega"]:checked').value;
    const igual = document.getElementById('mismoReceptor').checked;

    if (!nomC) { mostrarToast('Ingresa tu nombre','error'); document.getElementById('nombreComprador').focus(); return false; }
    if (!validarTel(telC)) { mostrarToast('Teléfono inválido (ej: 8888-8888)','error'); document.getElementById('telefonoComprador').focus(); return false; }
    if (!fecha || !validarFechaEntrega()) { mostrarToast('Selecciona una fecha de entrega válida','error'); return false; }

    if (!igual) {
      const nomR = document.getElementById('nombreReceptor').value.trim();
      const telR = document.getElementById('telefonoReceptor').value.trim();
      if (!nomR) { mostrarToast('Ingresa el nombre de quien recibe','error'); return false; }
      if (!validarTel(telR)) { mostrarToast('Teléfono de receptor inválido','error'); return false; }
    }

    if (tipo === 'express') {
      const refs = document.getElementById('referencias').value.trim();
      if (!refs) { mostrarToast('Ingresa la dirección de entrega','error'); document.getElementById('referencias').focus(); return false; }
      if (!marker && !usarDirManual) {
        mostrarToast('Marca tu ubicación en el mapa o usa dirección de texto','error'); return false;
      }
      if (marker && distanciaKm > (config.zonaMaximaKm||12)) { mostrarToast(`La ubicación supera la zona de ${config.zonaMaximaKm||12} km. Consulta por WhatsApp.`,'error'); return false; }
    }
    return true;
  }

  function validarTel(t) {
    return /^\d{4}-\d{4}$/.test(t);
  }

  // ============================================
  // MAPA LEAFLET (carga diferida)
  // ============================================
  function cargarLeaflet(callback) {
    if (leafletLoaded || window.L) { leafletLoaded = true; callback(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin = 'anonymous';
    script.onload = () => { leafletLoaded = true; callback(); };
    script.onerror = () => {
      document.getElementById('mapLoadingMsg').style.display = 'none';
      document.getElementById('mapErrorMsg').style.display   = 'block';
    };
    document.head.appendChild(script);
  }

  function inicializarMapa() {
    document.getElementById('mapLoadingMsg').style.display = 'block';
    document.getElementById('mapErrorMsg').style.display   = 'none';
    cargarLeaflet(_initMap);
  }

  function _initMap() {
    if (map) { map.invalidateSize(); document.getElementById('mapLoadingMsg').style.display = 'none'; document.getElementById('map').style.display = 'block'; return; }
    try {
      document.getElementById('map').style.display = 'block';
      map = L.map('map', { center:[FLORISTERIA.lat, FLORISTERIA.lng], zoom:14, zoomControl:false });
      L.control.zoom({ position:'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'© OpenStreetMap', maxZoom:19
      }).addTo(map);

      // Marcador floristería
      const iconTienda = L.divIcon({
        html:`<div style="background:var(--verde,#2D5A3D);width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:16px;">🌸</div>`,
        className:'', iconSize:[32,32], iconAnchor:[16,16]
      });
      L.marker([FLORISTERIA.lat, FLORISTERIA.lng], {icon:iconTienda}).addTo(map)
        .bindPopup('<b>Floristería Santa Bárbara</b><br>Punto de partida').openPopup();

      L.circle([FLORISTERIA.lat, FLORISTERIA.lng],{
        color:'#2D5A3D', fillColor:'#2D5A3D', fillOpacity:.08, radius:12000, weight:1.5
      }).addTo(map);

      map.on('click', e => {
        usarDirManual = false;
        if (marker) map.removeLayer(marker);
        const iconCliente = L.divIcon({
          html:`<div style="background:#C41E3A;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:14px;">📍</div>`,
          className:'', iconSize:[28,28], iconAnchor:[14,14]
        });
        marker = L.marker(e.latlng, { icon:iconCliente, draggable:true }).addTo(map)
          .bindPopup('Tu ubicación de entrega').openPopup();
        calcularDistancia(e.latlng.lat, e.latlng.lng);
        marker.on('dragend', ev => calcularDistancia(ev.target.getLatLng().lat, ev.target.getLatLng().lng));
      });

      document.getElementById('mapLoadingMsg').style.display = 'none';
      setTimeout(() => map.invalidateSize(), 300);
    } catch(e) {
      document.getElementById('mapLoadingMsg').style.display = 'none';
      document.getElementById('mapErrorMsg').style.display   = 'block';
    }
  }

  function recargarMapa() {
    if (map) { map.remove(); map = null; }
    document.getElementById('map').style.display = 'none';
    document.getElementById('mapErrorMsg').style.display = 'none';
    inicializarMapa();
  }

  function calcularDistancia(lat, lng) {
    const R = 6371;
    const origen={lat:Number(config.latTienda)||FLORISTERIA.lat,lng:Number(config.lngTienda)||FLORISTERIA.lng};
    const dLat = (lat - origen.lat) * Math.PI/180;
    const dLon = (lng - origen.lng) * Math.PI/180;
    const a = Math.sin(dLat/2)**2 + Math.cos(origen.lat*Math.PI/180)*Math.cos(lat*Math.PI/180)*Math.sin(dLon/2)**2;
    distanciaKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    costoExpress = Math.round(distanciaKm * (config.factorRuta||1) * config.tarifaExpress);

    document.getElementById('infoDistancia').style.display = 'block';
    document.getElementById('distanciaTexto').textContent   = distanciaKm.toFixed(1) + ' km';
    document.getElementById('costoExpress').textContent     = SB.moneda(costoExpress);
    calcularTotales();
  }

  function usarDireccionTexto() {
    const dir = document.getElementById('direccionTexto').value.trim();
    if (!dir) { mostrarToast('Ingresa una dirección primero','error'); return; }
    usarDirManual = true;
    if (!distanciaKm) distanciaKm = 5;
    costoExpress = Math.round(distanciaKm * (config.factorRuta||1) * config.tarifaExpress);
    document.getElementById('infoDistancia').style.display = 'block';
    document.getElementById('distanciaTexto').textContent   = '~' + distanciaKm.toFixed(1) + ' km (estimado)';
    document.getElementById('costoExpress').textContent     = SB.moneda(costoExpress);
    if (!document.getElementById('referencias').value) document.getElementById('referencias').value = dir;
    calcularTotales();
    mostrarToast('Dirección manual guardada ✓','ok');
  }

  // ============================================
  // RESUMEN PASO 3
  // ============================================
  function armarResumen() {
    const subtotal = SBLogica.calcularSubtotal(carrito);
    const tipo     = document.querySelector('input[name="tipoEntrega"]:checked').value;
    const nomC = document.getElementById('nombreComprador').value;
    const telC = document.getElementById('telefonoComprador').value;
    const igual  = document.getElementById('mismoReceptor').checked;
    const nomR = igual ? nomC : document.getElementById('nombreReceptor').value;
    const telR = igual ? telC : document.getElementById('telefonoReceptor').value;
    const fecha  = document.getElementById('fecha').value;
    const horario= document.getElementById('horario').value;
    const msg    = document.getElementById('mensajeTarjeta').value;
    const obs    = document.getElementById('observaciones').value;
    const dirTxt = document.getElementById('direccionTexto').value;
    const refs   = document.getElementById('referencias')?.value || '';

    // Productos resumen
    document.getElementById('resumenProductos').innerHTML = carrito.map(it => `
      <div class="resumen-item">
        <div class="resumen-item-left">
          <span class="resumen-qty-badge">${Number(it.cantidad)||0}x</span>
          <span>${SB.escapeHTML(it.nombre)}</span>
        </div>
        <span style="font-weight:600">${SB.moneda(it.subtotal)}</span>
      </div>`).join('');

    document.getElementById('resumenSubtotal').textContent = SB.moneda(subtotal);
    if (tipo === 'express' && (distanciaKm > 0 || usarDirManual)) {
      document.getElementById('filaExpressResumen').style.display = 'flex';
      document.getElementById('resumenDistancia').textContent = distanciaKm > 0 ? distanciaKm.toFixed(1) + ' km' : '~5 km est.';
      document.getElementById('resumenExpress').textContent   = SB.moneda(costoExpress);
    } else {
      document.getElementById('filaExpressResumen').style.display = 'none';
    }
    document.getElementById('resumenTotal').textContent = SB.moneda(subtotal + costoExpress);

    // Datos entrega
    const tipoLabel = tipo === 'express' ? '🚚 Express a domicilio' : '🏪 Recogida en tienda';
    const mapa = marker ? `https://maps.google.com/?q=${marker.getLatLng().lat},${marker.getLatLng().lng}` : '';
    document.getElementById('resumenEntregaBox').innerHTML = `
      <div class="resumen-row"><strong>Comprador</strong>${SB.escapeHTML(nomC)} · ${SB.escapeHTML(telC)}</div>
      <div class="resumen-row"><strong>Receptor</strong>${SB.escapeHTML(nomR)} · ${SB.escapeHTML(telR)} ${igual ? '<span class="tag-mismo">misma persona</span>' : ''}</div>
      <div class="resumen-row"><strong>Fecha</strong>${SB.escapeHTML(SBLogica.formatearFechaLocal(fecha))} — ${SB.escapeHTML(config.horarios?.[horario] || horario)}</div>
      <div class="resumen-row"><strong>Entrega</strong>${tipoLabel}</div>
      ${tipo === 'express' && dirTxt ? `<div class="resumen-row"><strong>Referencia</strong>${SB.escapeHTML(dirTxt)}</div>` : ''}
      ${tipo === 'express' && refs ? `<div class="resumen-row"><strong>Señas completas</strong>${SB.escapeHTML(refs)}</div>` : ''}
      ${tipo === 'express' && mapa ? `<div class="resumen-row"><strong>Mapa</strong><a href="${mapa}" target="_blank" rel="noopener">Abrir ubicación</a></div>` : ''}
      ${msg ? `<div class="resumen-row" style="font-style:italic;color:var(--gris)">"${SB.escapeHTML(msg)}"</div>` : ''}
      ${obs ? `<div class="resumen-row"><strong>Notas</strong>${SB.escapeHTML(obs)}</div>` : ''}
    `;

    // Efectivo solo si recogida
    document.getElementById('pagoEfectivo').classList.toggle('disabled', tipo === 'express');
    if (tipo === 'express') {
      const ef = document.querySelector('input[name="pago"][value="efectivo"]');
      if (ef && ef.checked) document.querySelector('input[name="pago"][value="sinpe"]').checked = true;
    }
  }

  // ============================================
  // ENVIAR PEDIDO
  // ============================================
  async function enviarPedido() {
    if (!document.getElementById('terminos').checked) {
      mostrarToast('Debes aceptar los términos','error'); return;
    }
    const btn = document.getElementById('btnEnviar');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparando…';

    try {
      if (!(await revalidarCarrito())) throw new Error('No fue posible revalidar el catálogo');
      const nomC  = document.getElementById('nombreComprador').value.trim();
      const telC  = document.getElementById('telefonoComprador').value.trim();
      const igual = document.getElementById('mismoReceptor').checked;
      const nomR  = igual ? nomC : document.getElementById('nombreReceptor').value.trim();
      const telR  = igual ? telC : document.getElementById('telefonoReceptor').value.trim();
      const fecha = document.getElementById('fecha').value;
      const horario= document.getElementById('horario').value;
      const msg   = document.getElementById('mensajeTarjeta').value.trim();
      const obs   = document.getElementById('observaciones').value.trim();
      const tipo  = document.querySelector('input[name="tipoEntrega"]:checked').value;
      const pago  = document.querySelector('input[name="pago"]:checked').value;
      const refs  = document.getElementById('referencias')?.value.trim() || '';
      const dirTxt= document.getElementById('direccionTexto')?.value.trim() || '';
      const subtotal   = SBLogica.calcularSubtotal(carrito);
      const total      = subtotal + costoExpress;
      const pedidoId   = 'PED-' + Date.now().toString().slice(-6);

      // Guardar historial
      const pedido = {
        id: pedidoId, fecha: new Date().toISOString(),
        cliente: nomC, telefonoCliente: telC,
        receptor: nomR, telefonoReceptor: telR,
        fechaEntrega: fecha, horario,
        productos: [...carrito], subtotal,
        envio: tipo === 'express' ? costoExpress : 0, total,
        tipoEntrega: tipo, metodoPago: pago,
        mensajeTarjeta: msg, observaciones: obs,
        direccion: [dirTxt, refs].filter(Boolean).join(' · '),
        direccionReferencia: dirTxt, direccionCompleta: refs,
        coordenadas: marker ? { lat: marker.getLatLng().lat, lng: marker.getLatLng().lng } : null,
        estado: 'por_confirmar'
      };

      // Construir mensaje
      let txt  = `🌸 *Floristería Santa Bárbara* — Nuevo pedido\n\n`;
      txt += `*PEDIDO #${pedidoId}*\n`;
      txt += `━━━━━━━━━━━━━━━━\n\n`;
      txt += `*👤 QUIEN COMPRA:*\nNombre: ${nomC}\nTeléfono: ${telC}\n\n`;
      txt += `*🎁 QUIEN RECIBE:*\nNombre: ${nomR}\nTeléfono: ${telR}${igual ? '\n_(misma persona)_' : ''}\n\n`;
      txt += `*🗓️ ENTREGA:*\nFecha: ${SBLogica.formatearFechaLocal(fecha)}\nHorario: ${config.horarios?.[horario] || horario}\nTipo: ${tipo === 'express' ? 'Express a domicilio 🚚' : 'Recogida en tienda 🏪'}\n`;
      if (tipo === 'express') {
        txt += `Distancia: ${distanciaKm > 0 ? distanciaKm.toFixed(1) + ' km' : '~5 km (estimado)'}\n`;
        txt += `Costo envío: ${SB.moneda(costoExpress)}\n`;
        if (dirTxt) txt += `Referencia: ${dirTxt}\n`;
        if (refs) txt += `Señas completas: ${refs}\n`;
        if (pedido.coordenadas) txt += `Maps: https://maps.google.com/?q=${pedido.coordenadas.lat},${pedido.coordenadas.lng}\n`;
      }
      txt += `\n*🛍️ PRODUCTOS:*\n`;
      carrito.forEach(i => {
        const imagenUrl = i.imagen || ''; // el carrito guarda la primera imagen
        txt += `• ${i.nombre} x${i.cantidad} = ${SB.moneda(i.subtotal)}`;
        if (imagenUrl) {
          txt += `\n  📷 Ver foto: ${imagenUrl}`;
        }
        txt += '\n';
      });
      if (msg) txt += `\n*💌 TARJETA:*\n_"${msg}"_\n`;
      if (obs) txt += `\n*📝 NOTAS:*\n${obs}\n`;
     // Mapear el valor del radio a un nombre amigable
      // Método de pago
      const metodosPago = {
          'sinpe': 'SINPE Móvil',
          'efectivo': 'Efectivo',
          'transferencia': 'Transferencia bancaria'
      };
      const nombrePago = metodosPago[pago] || pago;
      txt += `\n*💳 PAGO:*\nMétodo: ${nombrePago}\n`;
      
      if (pago === 'sinpe') {
          txt += `Enviar comprobante al: ${config.sinpe || config.whatsapp.slice(3)}\n`;
      } else if (pago === 'transferencia') {
          txt += `${config.banco} - Cuenta IBAN: ${config.iban}\n`;
      }
      
      txt += `Subtotal: ${SB.moneda(subtotal)}\n`;
      if (tipo === 'express') txt += `Envío: ${SB.moneda(costoExpress)}\n`;
      txt += `*💰 TOTAL: ${SB.moneda(total)}*\n\n¡Gracias! 🌺`;
      textoPedido = txt;
      pedidoPendiente = { pedido, textoPedido:txt, creadoEl:new Date().toISOString(), estado:'por_confirmar' };
      localStorage.setItem(PENDING_KEY, JSON.stringify(pedidoPendiente));
      
      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<i class="fab fa-whatsapp" style="font-size:22px"></i><span>Enviar pedido por WhatsApp</span>';
        document.getElementById('waModal').classList.add('open');
      }, 500);

    } catch(e) {
      console.error(e);
      mostrarToast('Error al preparar el pedido. Intenta de nuevo.','error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fab fa-whatsapp" style="font-size:22px"></i><span>Enviar pedido por WhatsApp</span>';
    }
  }

  function guardarPedido(p) {
    let hist = JSON.parse(localStorage.getItem(PEDIDOS_KEY) || '[]');
    const existente = hist.findIndex(x => x.id === p.id);
    if (existente >= 0) hist[existente] = p; else hist.unshift(p);
    localStorage.setItem(PEDIDOS_KEY, JSON.stringify(hist));
  }

  // ============================================
  // MODAL WA
  // ============================================
  function cerrarWaModal() {
    document.getElementById('waModal').classList.remove('open');
  }
  function abrirWaApp() {
    window.open(`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(textoPedido)}`, '_blank');
    document.getElementById('waModalSub').textContent = 'Cuando regreses, confirma si enviaste el mensaje.';
  }
  function abrirWaWeb() {
    window.open(`https://web.whatsapp.com/send?phone=${config.whatsapp}&text=${encodeURIComponent(textoPedido)}`, '_blank');
    document.getElementById('waModalSub').textContent = 'Cuando regreses, confirma si enviaste el mensaje.';
  }
  function copiarPedido() {
    navigator.clipboard.writeText(textoPedido).then(() => {
      mostrarToast('¡Texto copiado! Pégalo en WhatsApp','ok');
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = textoPedido; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      mostrarToast('¡Texto copiado!','ok');
    });
  }

  function reintentarPedido() {
    document.getElementById('waModalSub').textContent = 'Elige una opción para volver a intentarlo. Tus datos siguen guardados.';
  }

  function restaurarPedidoPendiente() {
    try { pedidoPendiente = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); } catch (_) { pedidoPendiente = null; }
    if (!pedidoPendiente) {
      if (carrito.length && FORM_IDS.some(id => localStorage.getItem('form_'+id))) {
        document.getElementById('pedidoPendienteBanner').style.display = 'block';
        document.querySelector('#pedidoPendienteBanner strong').textContent = 'Tienes un pedido sin terminar.';
      }
      return;
    }
    textoPedido = pedidoPendiente.textoPedido || '';
    if (pedidoPendiente.estado === 'enviado') {
      document.getElementById('successPedidoId').textContent = pedidoPendiente.pedido?.id || '';
      document.getElementById('successModal').classList.add('open');
      return;
    }
    document.getElementById('pedidoPendienteBanner').style.display = 'block';
  }

  function continuarPedidoPendiente() {
    if (!pedidoPendiente) { irAPaso(2); return; }
    textoPedido = pedidoPendiente.textoPedido;
    document.getElementById('waModal').classList.add('open');
  }

  function confirmarPedidoEnviado() {
    if (!pedidoPendiente?.pedido) return;
    const pedido = { ...pedidoPendiente.pedido, estado:'nuevo', enviadoEl:new Date().toISOString() };
    guardarPedido(pedido);
    pedidoPendiente = { ...pedidoPendiente, pedido, estado:'enviado' };
    localStorage.setItem(PENDING_KEY, JSON.stringify(pedidoPendiente));
    document.getElementById('successPedidoId').textContent = pedido.id;
    cerrarWaModal();
    document.getElementById('successModal').classList.add('open');
  }

  function reiniciarTodo() {
    localStorage.removeItem(CART_KEY);
    localStorage.removeItem(PENDING_KEY);
    limpiarFormGuardado();
    carrito = []; pedidoPendiente = null; textoPedido = '';
    FORM_IDS.forEach(id => { const el=document.getElementById(id); if (el) el.value=''; });
    document.getElementById('terminos').checked = false;
    document.getElementById('mismoReceptor').checked = false;
    document.querySelector('input[name="pago"][value="sinpe"]').checked = true;
    document.querySelector('input[name="tipoEntrega"][value="express"]').checked = true;
    document.getElementById('horario').value = 'cualquiera';
    if (marker && map) map.removeLayer(marker);
    marker = null; distanciaKm = 0; costoExpress = 0; usarDirManual = false;
    document.getElementById('infoDistancia').style.display = 'none';
    document.getElementById('pedidoPendienteBanner').style.display = 'none';
    document.getElementById('successModal').classList.remove('open');
    setFechaMin(); toggleReceptor(); toggleEntrega(); cargarCarrito(); irAPaso(1);
  }

  window.addEventListener('focus', () => {
    if (pedidoPendiente?.estado === 'por_confirmar') document.getElementById('waModal').classList.add('open');
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && pedidoPendiente?.estado === 'por_confirmar') document.getElementById('waModal').classList.add('open');
  });

  document.getElementById('waModal').addEventListener('click', e => { if(e.target===e.currentTarget) cerrarWaModal(); });

  // ============================================
  // TOAST
  // ============================================
  const mostrarToast = SB.crearToast({ duracion: 2800 });

  // ============================================
  // RECUPERACIÓN DE FORMULARIO
  // ============================================
  const FORM_IDS = ['nombreComprador','telefonoComprador','nombreReceptor','telefonoReceptor',
                    'fecha','horario','mensajeTarjeta','observaciones','referencias','direccionTexto'];
  const FORM_CHECK_IDS = ['mismoReceptor','terminos'];
  const FORM_RADIO_NAMES = ['tipoEntrega','pago'];
  function escucharFormulario() {
    FORM_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => localStorage.setItem('form_'+id, el.value));
    });
    FORM_CHECK_IDS.forEach(id => {
      const el=document.getElementById(id);
      if (el) el.addEventListener('change', () => localStorage.setItem('form_check_'+id, String(el.checked)));
    });
    FORM_RADIO_NAMES.forEach(name => document.querySelectorAll(`input[name="${name}"]`).forEach(el => {
      el.addEventListener('change', () => { if (el.checked) localStorage.setItem('form_radio_'+name, el.value); });
    }));
  }
  function restaurarFormulario() {
    FORM_IDS.forEach(id => {
      const val = localStorage.getItem('form_'+id);
      const el  = document.getElementById(id);
      if (val && el) el.value = val;
    });
    FORM_CHECK_IDS.forEach(id => {
      const el=document.getElementById(id); const val=localStorage.getItem('form_check_'+id);
      if (el && val !== null) el.checked = val === 'true';
    });
    FORM_RADIO_NAMES.forEach(name => {
      const val=localStorage.getItem('form_radio_'+name);
      if (val) { const el=document.querySelector(`input[name="${name}"][value="${val}"]`); if (el) el.checked=true; }
    });
    toggleReceptor(); toggleEntrega();
  }
  function limpiarFormGuardado() {
    FORM_IDS.forEach(id => localStorage.removeItem('form_'+id));
    FORM_CHECK_IDS.forEach(id => localStorage.removeItem('form_check_'+id));
    FORM_RADIO_NAMES.forEach(name => localStorage.removeItem('form_radio_'+name));
  }

  // Inicializar mapa automáticamente si express está seleccionado (es el default)
  document.addEventListener('DOMContentLoaded', () => {
    // No inicializa hasta paso 2 para no bloquear la carga inicial
  });

  // Advertir si sale con carrito lleno
  window.addEventListener('beforeunload', e => {
    if (carrito.length > 0 && pasoActual < 3) {
      e.preventDefault(); e.returnValue = '';
    }
  });
