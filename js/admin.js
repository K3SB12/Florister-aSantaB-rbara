// ========================================
  // CONSTANTES Y ESTADO
  // ========================================
  const {
    DATOS: STORAGE_KEY, AUTH: AUTH_KEY, PEDIDOS: PEDIDOS_KEY,
    PIN_HASH: GATE_PIN_KEY, INTENTOS_PIN: GATE_ATTEMPTS_KEY
  } = SB.STORAGE_KEYS;
  const MAX_GATE_ATTEMPTS = 5;
  const BLOCK_TIME = 5 * 60 * 1000;
  const SESSION_TIME = 30 * 60 * 1000;

  let datos = {
    productos: [], categorias: [], pedidos: [],
    config: { ...SB.DEFAULT_CONFIG }
  };
  let fotosTemp = [];
  let pedidoActivoId = null;
  let pedidoManualProductos = [];

  // ========================================
  // GATE PIN
  // ========================================
  async function verificarGatePin() {
    const pin = document.getElementById('gatePin').value;
    if (!/^\d{6}$/.test(pin)) {
      mostrarErrorGate('El PIN debe tener exactamente 6 dígitos');
      return;
    }

    const intentosGuardados = JSON.parse(localStorage.getItem(GATE_ATTEMPTS_KEY) || '{"intentos":0,"hasta":0}');
    if (intentosGuardados.hasta > Date.now()) {
      const minRestantes = Math.ceil((intentosGuardados.hasta - Date.now()) / 60000);
      mostrarErrorGate(`Demasiados intentos. Intenta de nuevo en ${minRestantes} minuto(s)`);
      return;
    }

    const pinHashGuardado = localStorage.getItem(GATE_PIN_KEY);

    if (!pinHashGuardado) {
      if (confirm('No hay un PIN de seguridad configurado. ¿Deseas establecerlo ahora?\n\nTu PIN será: ' + pin)) {
        localStorage.setItem(GATE_PIN_KEY, JSON.stringify(await crearClavePBKDF2(pin)));
        localStorage.removeItem(GATE_ATTEMPTS_KEY);
        iniciarSesion(); mostrarDashboard();
        toast('PIN de seguridad establecido. Recuérdalo bien.', 'ok');
      }
    } else if (await verificarClavePBKDF2(pin,pinHashGuardado)) {
      localStorage.removeItem(GATE_ATTEMPTS_KEY);
      iniciarSesion(); mostrarDashboard();
    } else {
      let intentos = intentosGuardados.intentos + 1;
      let hasta = intentosGuardados.hasta;
      if (intentos >= MAX_GATE_ATTEMPTS) {
        hasta = Date.now() + BLOCK_TIME;
        mostrarErrorGate('Cuenta bloqueada por 5 minutos por demasiados intentos fallidos');
      } else {
        mostrarErrorGate(`PIN incorrecto. Te quedan ${MAX_GATE_ATTEMPTS - intentos} intento(s)`);
      }
      localStorage.setItem(GATE_ATTEMPTS_KEY, JSON.stringify({intentos, hasta}));
    }
  }

  function mostrarErrorGate(msg) {
    document.getElementById('gatePinMsg').textContent = msg;
    document.getElementById('gatePin').value = '';
  }

  function mostrarLoginScreen() {
    iniciarSesion(); mostrarDashboard();
  }

  function limpiarBloqueoGate() {
    const bloqueo = JSON.parse(localStorage.getItem(GATE_ATTEMPTS_KEY) || '{"intentos":0,"hasta":0}');
    if (bloqueo.hasta > 0 && bloqueo.hasta <= Date.now()) {
      localStorage.removeItem(GATE_ATTEMPTS_KEY);
    }
  }

  // ========================================
  // AUTH
  // ========================================
  window.onload = () => {
    limpiarBloqueoGate();
    // Restaurar campos github
    const repo  = localStorage.getItem(SB.STORAGE_KEYS.GITHUB_REPO);
    const token = sessionStorage.getItem(SB.STORAGE_KEYS.GITHUB_TOKEN) || (localStorage.getItem(SB.STORAGE_KEYS.TOKEN_RECORDAR)==='1' ? localStorage.getItem(SB.STORAGE_KEYS.GITHUB_TOKEN) : '');
    if (repo)  setTimeout(() => { const el = document.getElementById('githubRepo');  if(el) el.value=repo; }, 200);
    if (token) setTimeout(() => { const el = document.getElementById('githubToken'); if(el) el.value=token; }, 200);

    document.getElementById('githubTokenVence').value=localStorage.getItem(SB.STORAGE_KEYS.TOKEN_VENCE)||'';
    document.getElementById('githubRecordar').checked=localStorage.getItem(SB.STORAGE_KEYS.TOKEN_RECORDAR)==='1';
    if (sesionVigente()) {
      document.getElementById('gatePinScreen').style.display = 'none';
      mostrarDashboard();
    } else {
      document.getElementById('gatePinScreen').style.display = 'flex';
    }
  };

  function iniciarSesion(){ localStorage.setItem(AUTH_KEY,JSON.stringify({hasta:Date.now()+SESSION_TIME})); localStorage.setItem(SB.STORAGE_KEYS.ULTIMA_ACTIVIDAD,String(Date.now())); }
  function sesionVigente(){ try{return JSON.parse(localStorage.getItem(AUTH_KEY)||'{}').hasta>Date.now();}catch(_){return false;} }
  function registrarActividad(){ if(!sesionVigente()) return; iniciarSesion(); }
  ['click','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,registrarActividad,{passive:true}));
  setInterval(()=>{ if(document.getElementById('dashboard').style.display==='block'&&!sesionVigente()){ localStorage.removeItem(AUTH_KEY); location.reload(); } },30000);

  function bytesHex(bytes){return Array.from(bytes).map(b=>b.toString(16).padStart(2,'0')).join('');}
  function hexBytes(hex){return new Uint8Array((hex.match(/.{2}/g)||[]).map(x=>parseInt(x,16)));}
  async function derivarPBKDF2(pin,salt,iter=120000){
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
    return bytesHex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},key,256)));
  }
  async function crearClavePBKDF2(pin){const salt=crypto.getRandomValues(new Uint8Array(16));return {v:2,alg:'PBKDF2-SHA256',iter:120000,salt:bytesHex(salt),hash:await derivarPBKDF2(pin,salt)};}
  async function verificarClavePBKDF2(pin,guardado){try{const d=JSON.parse(guardado);return d.v===2&&(await derivarPBKDF2(pin,hexBytes(d.salt),d.iter))===d.hash;}catch(_){mostrarErrorGate('El acceso anterior debe restablecerse una sola vez para crear el PIN de 6 dígitos.');return false;}}

  function mostrarResetOpciones() {
    const confirmacion = prompt(
      'RESTABLECER ACCESO\n\n' +
      'Esto borrará únicamente el PIN guardado en este dispositivo. ' +
      'No borrará productos, categorías, pedidos, fotografías ni ajustes.\n\n' +
      'Escribe RESTABLECER para continuar:'
    );
    if (confirmacion !== 'RESTABLECER') {
      if (confirmacion !== null) alert('No se realizaron cambios. Debes escribir RESTABLECER exactamente.');
      return;
    }
    localStorage.removeItem(SB.STORAGE_KEYS.ADMIN_HASH);
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(GATE_PIN_KEY);
    localStorage.removeItem(GATE_ATTEMPTS_KEY);
    alert('Acceso restablecido. Tus productos y pedidos se conservaron. Ahora podrás crear un PIN nuevo.');
    location.reload();
  }

  function logout() {
    if (!confirm('¿Cerrar sesión?')) return;
    localStorage.removeItem(AUTH_KEY);
    location.reload();
  }

  function mostrarDashboard() {
    document.getElementById('gatePinScreen').style.display = 'none';
    document.getElementById('dashboard').style.display   = 'block';
    cargarDatos();
  }

  // ========================================
  // DATOS
  // ========================================
  async function cargarDatos() {
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { const local=JSON.parse(saved); datos = { ...datos, ...local, config:{...SB.DEFAULT_CONFIG,...(local.config||{})} }; }
      catch(_) {}
    }

    if (!datos.productos?.length) {
      const recuperar=confirm('Este dispositivo no tiene un catálogo guardado. ¿Recuperar productos y categorías desde el catálogo publicado?');
      if (recuperar) try {
        const res = await fetch('catalogo.json?v=' + Date.now());
        if (res.ok) {
          const pub = await res.json();
          datos.productos  = pub.productos  || [];
          datos.categorias = pub.categorias || [];
          datos.config = {...SB.DEFAULT_CONFIG,...(pub.config||{})};
          guardarDatos();
          toast('Catálogo público cargado como base ✓','ok');
        }
      } catch(_) { toast('No se pudo recuperar el catálogo publicado','error'); }
    }

    const hist = JSON.parse(localStorage.getItem(PEDIDOS_KEY) || '[]');
    datos.pedidos = hist;
    normalizarCategorias();
    depurarPapelera();

    renderAll();
  }

  function sinBase64(valor) {
    if (Array.isArray(valor)) return valor.map(sinBase64);
    if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k,v]) => [k, sinBase64(v)]));
    if (typeof valor === 'string' && valor.startsWith('data:image/')) return null;
    return valor;
  }

  function slugCategoria(nombre=''){return String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'categoria';}
  function normalizarCategorias(){
    const usadas=new Set(); const cambios=new Map(); let cambio=false;
    (datos.categorias||[]).forEach(c=>{let base=slugCategoria(c.nombre),id=base,n=2;while(usadas.has(id))id=`${base}-${n++}`;usadas.add(id);if(c.id!==id){cambios.set(String(c.id),id);c.id=id;cambio=true;}});
    (datos.productos||[]).forEach(p=>{if(cambios.has(String(p.categoria))){p.categoria=cambios.get(String(p.categoria));cambio=true;}});
    if(cambio)guardarDatos('migración de categorías claras');
  }

  function depurarPapelera() {
    const limite=Date.now()-(30*86400000);
    const vencido=x=>x.eliminado && x.eliminadoEl && new Date(x.eliminadoEl).getTime()<limite;
    const antes=(datos.productos||[]).length+(datos.categorias||[]).length;
    datos.productos=(datos.productos||[]).filter(x=>!vencido(x));
    datos.categorias=(datos.categorias||[]).filter(x=>!vencido(x));
    const despues=datos.productos.length+datos.categorias.length;
    if(despues<antes) guardarDatos('limpieza de papelera vencida',false);
  }

  function crearInstantanea(motivo='guardado') {
    try {
      const instantaneas = JSON.parse(localStorage.getItem(SB.STORAGE_KEYS.SNAPSHOTS) || '[]');
      instantaneas.unshift({ fecha:new Date().toISOString(), motivo, datos:sinBase64({ ...datos, pedidos:datos.pedidos }) });
      localStorage.setItem(SB.STORAGE_KEYS.SNAPSHOTS, JSON.stringify(instantaneas.slice(0,10)));
    } catch (_) {}
  }

  function guardarDatos(motivo='guardado', crearVersion=true) {
    try {
      const persistible = { ...datos, schemaVersion:2 };
      delete persistible.pedidos;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistible));
      localStorage.setItem(PEDIDOS_KEY, JSON.stringify(datos.pedidos || []));
      if (crearVersion) crearInstantanea(motivo);
      actualizarEstadoPublicacion();
      return true;
    } catch(e) {
      if (e.name === 'QuotaExceededError') toast('¡Espacio lleno! Las fotos ocupan demasiado espacio. Usa menos fotos o más comprimidas.','error');
      else toast('Error al guardar datos','error');
      return false;
    }
  }

  function renderAll() {
    renderKanban();
    renderArchivo();
    renderProductos();
    renderCategorias();
  }

  // ========================================
  // TABS
  // ========================================
  function mostrarTab(tab) {
    ['pedidos','archivo','productos','categorias','ajustes','publicar','backup'].forEach(t => {
      document.getElementById(`tab${t.charAt(0).toUpperCase()+t.slice(1)}`).classList.toggle('active', t===tab);
      document.getElementById(`tabBtn${t.charAt(0).toUpperCase()+t.slice(1)}`).classList.toggle('active', t===tab);
    });
    if (tab==='pedidos') renderKanban();
    if (tab==='archivo') renderArchivo();
    if (tab==='ajustes') cargarFormularioAjustes();
    if (tab==='publicar') { actualizarEstadoPublicacion(); generarQR(); }
    if (tab==='backup') renderHerramientasBackup();
  }

  function cargarFormularioAjustes(){
    const c={...SB.DEFAULT_CONFIG,...datos.config}; const valores={cfgWhatsapp:c.whatsapp,cfgSinpe:c.sinpe,cfgCorreo:c.correo,cfgBanco:c.banco,cfgIban:c.iban,cfgTarifa:c.tarifaExpress,cfgZona:c.zonaMaximaKm,cfgFactor:c.factorRuta,cfgCierre:c.horaCierre,cfgCerrados:(c.diasCerrados||[0]).join(','),cfgDireccion:c.direccionTienda,cfgLat:c.latTienda,cfgLng:c.lngTienda};
    Object.entries(valores).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.value=v??'';});
  }
  function guardarAjustes(){
    datos.config={...datos.config,whatsapp:document.getElementById('cfgWhatsapp').value.replace(/\D/g,''),sinpe:document.getElementById('cfgSinpe').value.trim(),correo:document.getElementById('cfgCorreo').value.trim(),banco:document.getElementById('cfgBanco').value.trim(),iban:document.getElementById('cfgIban').value.trim(),tarifaExpress:Number(document.getElementById('cfgTarifa').value)||0,zonaMaximaKm:Number(document.getElementById('cfgZona').value)||12,factorRuta:Math.max(1,Number(document.getElementById('cfgFactor').value)||1),horaCierre:Number(document.getElementById('cfgCierre').value)||19,diasCerrados:document.getElementById('cfgCerrados').value.split(',').map(Number).filter(n=>n>=0&&n<=6),direccionTienda:document.getElementById('cfgDireccion').value.trim(),latTienda:Number(document.getElementById('cfgLat').value),lngTienda:Number(document.getElementById('cfgLng').value)};
    guardarDatos('ajustes actualizados');toast('Ajustes guardados','ok');
  }
  function contenidoPublico(){return {productos:datos.productos,categorias:datos.categorias,config:{...SB.DEFAULT_CONFIG,...datos.config},schemaVersion:2};}
  function hashTexto(txt){let h=2166136261;for(let i=0;i<txt.length;i++){h^=txt.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16);}
  function hashPublico(){return hashTexto(JSON.stringify(contenidoPublico()));}
  function actualizarEstadoPublicacion(){
    const el=document.getElementById('estadoPublicacion');if(!el)return;const actual=hashPublico(),ultimo=localStorage.getItem(SB.STORAGE_KEYS.PUBLICADO_HASH);const cambios=ultimo===actual?0:1;
    el.innerHTML=cambios?'<strong>⚠️ Tienes cambios sin publicar</strong><p>Usa el botón Publicar cambios cuando estés lista.</p>':'<strong>✅ Todo publicado</strong><p>El catálogo guardado coincide con la última publicación confirmada.</p>';
    const vence=localStorage.getItem(SB.STORAGE_KEYS.TOKEN_VENCE);if(vence){const dias=Math.ceil((new Date(vence+'T12:00:00')-Date.now())/86400000);if(dias<=14)el.innerHTML+=`<p><strong>⚠️ El token vence ${dias<0?'o venció hace '+Math.abs(dias):'en '+dias} día(s).</strong></p>`;}
  }
  function guardarConexion(){
    const repo=document.getElementById('githubRepo').value.trim(),token=document.getElementById('githubToken').value.trim(),recordar=document.getElementById('githubRecordar').checked,vence=document.getElementById('githubTokenVence').value;
    localStorage.setItem(SB.STORAGE_KEYS.GITHUB_REPO,repo);sessionStorage.setItem(SB.STORAGE_KEYS.GITHUB_TOKEN,token);localStorage.setItem(SB.STORAGE_KEYS.TOKEN_RECORDAR,recordar?'1':'0');localStorage.setItem(SB.STORAGE_KEYS.TOKEN_VENCE,vence);
    if(recordar)localStorage.setItem(SB.STORAGE_KEYS.GITHUB_TOKEN,token);else localStorage.removeItem(SB.STORAGE_KEYS.GITHUB_TOKEN);
    return {repo,token};
  }
  async function probarConexionGitHub(){
    const {repo,token}=guardarConexion(),el=document.getElementById('estadoConexion');if(!repo||!token){el.textContent='Completa repositorio y token.';return false;}
    try{const r=await fetch(`https://api.github.com/repos/${repo}`,{headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json'}});const d=await r.json();if(!r.ok)throw new Error(r.status===401?'Token inválido o vencido':r.status===404?'Repositorio no encontrado o sin acceso':d.message);if(d.permissions&&!d.permissions.push)throw new Error('El token no tiene permiso para publicar contenido');el.textContent='✅ Conexión correcta y permiso de publicación disponible.';return true;}catch(e){el.textContent='❌ '+e.message;return false;}
  }
  function verComoCliente(){window.open('index.html?preview=1','_blank','noopener');}
  const URL_CATALOGO='https://k3sb12.github.io/FLORISTERIA-SANTABARBARA/index.html';
  async function copiarEnlaceCatalogo(){try{await navigator.clipboard.writeText(URL_CATALOGO);toast('Enlace copiado','ok');}catch(_){toast('No se pudo copiar; selecciona el enlace manualmente','error');}}
  function enviarCatalogoWhatsApp(){window.open(`https://wa.me/?text=${encodeURIComponent('Catálogo de Floristería Santa Bárbara: '+URL_CATALOGO)}`,'_blank','noopener');}
  async function compartirCatalogo(){if(navigator.share){try{await navigator.share({title:'Floristería Santa Bárbara',text:'Mira nuestro catálogo de flores',url:URL_CATALOGO});}catch(_){}}else copiarEnlaceCatalogo();}
  function generarQR(){const el=document.getElementById('qrCatalogo');if(!el||el.childNodes.length||typeof QRCode==='undefined')return;new QRCode(el,{text:URL_CATALOGO,width:180,height:180,colorDark:'#2D5A3D',colorLight:'#ffffff'});}
  function descargarQR(){generarQR();const canvas=document.querySelector('#qrCatalogo canvas'),img=document.querySelector('#qrCatalogo img'),url=canvas?.toDataURL('image/png')||img?.src;if(!url){toast('No se pudo generar el QR','error');return;}const a=Object.assign(document.createElement('a'),{href:url,download:'QR-catalogo-floristeria.png'});a.click();}

  // ========================================
  // PEDIDOS KANBAN
  // ========================================
  const ESTADOS = ['nuevo','preparando','entrega','entregado'];
  const ESTADO_LABELS = {nuevo:'🆕 Nuevos',preparando:'🌸 Preparando',entrega:'🚚 En entrega',entregado:'✅ Entregados'};

  function renderKanban() {
    const board = document.getElementById('kanbanBoard');
    const q=(document.getElementById('buscarPedidos')?.value||'').trim().toLowerCase();
    const visibles=SBPedidos.ordenarPorEntrega(SBPedidos.buscar((datos.pedidos||[]).filter(p=>!p.archivado),q));
    const hoy=SB.fechaLocalISO(); const manana=SB.fechaLocalISO(new Date(Date.now()+86400000));
    const etiquetaFecha=p=>p.fechaEntrega<hoy?'⚠️ Atrasado':p.fechaEntrega===hoy?'📍 Hoy':p.fechaEntrega===manana?'🌅 Mañana':'';
    board.innerHTML = ESTADOS.map(est => {
      const cards = visibles.filter(p => (p.estado||'nuevo') === est);
      return `
        <div class="kanban-col k-${est}">
          <div class="kanban-col-title">${ESTADO_LABELS[est]} (${cards.length})</div>
          ${cards.length
            ? cards.map(p => `
              <div class="pedido-card" data-action="abrir-pedido" data-id="${SB.escapeHTML(encodeURIComponent(String(p.id)))}">
                <div class="pedido-card-id">#${SB.escapeHTML(p.id)}</div>
                <div class="pedido-card-nombre">${SB.escapeHTML(p.cliente)}</div>
                <div class="pedido-card-info">${SB.escapeHTML(SBLogica.formatearFechaLocal(p.fechaEntrega))} · ${p.tipoEntrega==='express'?'🚚 Express':'🏪 Tienda'} ${etiquetaFecha(p)?`· <strong>${etiquetaFecha(p)}</strong>`:''}</div>
                <div class="pedido-card-total">${SB.moneda(p.total)}</div>
              </div>`).join('')
            : `<div class="no-pedidos">Sin pedidos</div>`
          }
        </div>`;
    }).join('');
  }

  document.getElementById('kanbanBoard').addEventListener('click', e => {
    const tarjeta=e.target.closest('[data-action="abrir-pedido"]');
    if (tarjeta) abrirPedido(decodeURIComponent(tarjeta.dataset.id));
  });

  function abrirNuevoPedido() {
    pedidoManualProductos=[];
    ['npId','npCliente','npTelefono','npReceptor','npTelefonoReceptor','npHorario','npPago','npDireccion','npTarjeta','npTotal'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('npFecha').value=SB.fechaLocalISO(); document.getElementById('npTipo').value='recogida';
    document.getElementById('npProducto').innerHTML=(datos.productos||[]).filter(p=>!p.eliminado&&p.activo!==false).map(p=>`<option value="${SB.escapeHTML(encodeURIComponent(String(p.id)))}">${SB.escapeHTML(p.nombre)}</option>`).join('');
    renderProductosPedidoManual(); document.getElementById('modalNuevoPedido').classList.add('open');
  }
  function abrirPegarPedido(){document.getElementById('textoPedidoPegado').value='';document.getElementById('modalPegarPedido').classList.add('open');}
  function agregarProductoPedido(){
    const id=decodeURIComponent(document.getElementById('npProducto').value||''); const p=datos.productos.find(x=>String(x.id)===id); if(!p)return;
    const cantidad=Math.max(1,Number(document.getElementById('npCantidad').value)||1); const precio=Number(p.precioTemporadaActivo&&p.precioTemporada?p.precioTemporada:p.precioRegular)||0;
    const existe=pedidoManualProductos.find(x=>String(x.id)===id); if(existe){existe.cantidad+=cantidad;existe.subtotal=existe.cantidad*precio;}else pedidoManualProductos.push({id:p.id,nombre:p.nombre,cantidad,precioUnitario:precio,subtotal:precio*cantidad});
    renderProductosPedidoManual();
  }
  function renderProductosPedidoManual(){
    document.getElementById('npProductos').innerHTML=pedidoManualProductos.length?pedidoManualProductos.map((p,i)=>`<div class="detalle-row"><span>${SB.escapeHTML(p.nombre)} x${p.cantidad}</span><span>${SB.moneda(p.subtotal)} <button type="button" data-quitar-np="${i}">✕</button></span></div>`).join(''):'<p>Agrega al menos un producto.</p>';
    const total=SBLogica.calcularSubtotal(pedidoManualProductos); if(total)document.getElementById('npTotal').value=total;
  }
  document.getElementById('npProductos').addEventListener('click',e=>{const b=e.target.closest('[data-quitar-np]');if(b){pedidoManualProductos.splice(Number(b.dataset.quitarNp),1);renderProductosPedidoManual();}});
  function previsualizarPedidoPegado(){
    const p=SBLogica.parsearPedidoWhatsApp(document.getElementById('textoPedidoPegado').value); abrirNuevoPedido();
    document.getElementById('tituloNuevoPedido').textContent='Revisar pedido pegado';
    document.getElementById('npId').value=p.id; document.getElementById('npCliente').value=p.comprador; document.getElementById('npTelefono').value=p.telefonoComprador;
    document.getElementById('npReceptor').value=p.receptor; document.getElementById('npTelefonoReceptor').value=p.telefonoReceptor; document.getElementById('npFecha').value=p.fechaEntrega;
    document.getElementById('npHorario').value=p.horario; document.getElementById('npTipo').value=p.tipoEntrega; document.getElementById('npPago').value=p.metodoPago; document.getElementById('npDireccion').value=[p.referencia,p.direccion,p.mapaUrl].filter(Boolean).join(' · '); document.getElementById('npTotal').value=p.total;
    pedidoManualProductos=p.productos.map((x,i)=>({...x,id:`pegado-${i}`,precioUnitario:x.cantidad?x.subtotal/x.cantidad:0})); renderProductosPedidoManual(); cerrarModal('modalPegarPedido');
  }
  function guardarPedidoManual(){
    const id=document.getElementById('npId').value.trim()||'PED-'+Date.now().toString().slice(-6); const cliente=document.getElementById('npCliente').value.trim(); const tel=document.getElementById('npTelefono').value.trim();
    if(!cliente||!tel){toast('Completa cliente y teléfono','error');return;} if(SBPedidos.existeId(datos.pedidos,id)){toast('Ese número de pedido ya existe','error');return;}
    const subtotal=SBLogica.calcularSubtotal(pedidoManualProductos); const total=Number(document.getElementById('npTotal').value)||subtotal;
    datos.pedidos.push({id,fecha:new Date().toISOString(),cliente,telefonoCliente:tel,receptor:document.getElementById('npReceptor').value.trim(),telefonoReceptor:document.getElementById('npTelefonoReceptor').value.trim(),fechaEntrega:document.getElementById('npFecha').value,horario:document.getElementById('npHorario').value.trim(),tipoEntrega:document.getElementById('npTipo').value,metodoPago:document.getElementById('npPago').value.trim(),direccion:document.getElementById('npDireccion').value.trim(),mensajeTarjeta:document.getElementById('npTarjeta').value.trim(),productos:[...pedidoManualProductos],subtotal,envio:Math.max(0,total-subtotal),total,estado:'nuevo',origen:'admin'});
    guardarDatos('pedido creado en admin'); cerrarModal('modalNuevoPedido'); renderKanban(); toast('Pedido guardado','ok');
  }

  function abrirPedido(id) {
    const p = datos.pedidos.find(x => x.id===id);
    if (!p) return;
    pedidoActivoId = id;
    document.getElementById('pedidoModalTitulo').textContent = `Pedido #${p.id}`;
    document.getElementById('pedidoEstadoSelect').value = p.estado || 'nuevo';

   const prods = (p.productos||[]).map(i => {
      const prodOriginal = datos.productos.find(prod => prod.id === i.id);
      const cod = prodOriginal?.codigo || '';
      const imgSrc = SB.urlImagenSegura(prodOriginal?.imagenes?.[0], 'https://placehold.co/40x40/EEE8DC/2D5A3D?text=🌸');
      const nombreMostrar = cod 
        ? `${SB.escapeHTML(i.nombre)} <span style="color:var(--gris);font-size:11px">(${SB.escapeHTML(cod)})</span>` 
        : SB.escapeHTML(i.nombre);
      return `
        <div class="detalle-row" style="display:flex; align-items:center; gap:10px;">
          <img src="${SB.escapeHTML(imgSrc)}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid var(--borde);" 
               onerror="this.src='https://placehold.co/40x40/EEE8DC/2D5A3D?text=🌸'">
          <span style="flex:1">${nombreMostrar} x${Number(i.cantidad)||0}</span>
          <span>${SB.moneda(i.subtotal)}</span>
        </div>`;
    }).join('');
    document.getElementById('pedidoModalContenido').innerHTML = `
      <div class="detalle-row"><span><b>Cliente</b></span><span>${SB.escapeHTML(p.cliente)} · ${SB.escapeHTML(p.telefonoCliente)}</span></div>
      <div class="detalle-row"><span><b>Receptor</b></span><span>${SB.escapeHTML(p.receptor||'-')} · ${SB.escapeHTML(p.telefonoReceptor||'-')}</span></div>
      <div class="detalle-row"><span><b>Fecha entrega</b></span><span>${SB.escapeHTML(SBLogica.formatearFechaLocal(p.fechaEntrega))} (${SB.escapeHTML(p.horario||'cualquiera')})</span></div>
      <div class="detalle-row"><span><b>Tipo</b></span><span>${p.tipoEntrega==='express'?'🚚 Express':'🏪 Tienda'}</span></div>
      ${p.direccion?`<div class="detalle-row"><span><b>Dirección</b></span><span>${SB.escapeHTML(p.direccion)}</span></div>`:''}
      ${prods}
      <div class="detalle-row"><span><b>Subtotal</b></span><span>${SB.moneda(p.subtotal)}</span></div>
      ${p.envio?`<div class="detalle-row"><span><b>Envío</b></span><span>${SB.moneda(p.envio)}</span></div>`:''}
      <div class="detalle-row" style="font-weight:700"><span>TOTAL</span><span style="color:var(--verde)">${SB.moneda(p.total)}</span></div>
      ${p.mensajeTarjeta?`<div class="detalle-row"><span><b>Tarjeta</b></span><span><em>"${SB.escapeHTML(p.mensajeTarjeta)}"</em></span></div>`:''}
    `;
    document.getElementById('modalPedido').classList.add('open');
  }

  function cambiarEstadoPedido() {
    const nuevoEstado = document.getElementById('pedidoEstadoSelect').value;
    const idx = datos.pedidos.findIndex(p => p.id===pedidoActivoId);
    if (idx === -1) return;
    datos.pedidos[idx].estado = nuevoEstado;
    let hist = JSON.parse(localStorage.getItem(PEDIDOS_KEY)||'[]');
    const hidx = hist.findIndex(p => p.id===pedidoActivoId);
    if (hidx > -1) hist[hidx].estado = nuevoEstado;
    localStorage.setItem(PEDIDOS_KEY, JSON.stringify(hist));
    guardarDatos();
    renderKanban();
    toast(`Estado actualizado: ${nuevoEstado}`,'ok');
  }

  function enviarWaPedidoAdmin() {
    const p = datos.pedidos.find(x => x.id===pedidoActivoId);
    if (!p) return;
    const tel = p.telefonoCliente?.replace(/\D/g,'');
    const mensajes={nuevo:`Recibimos tu pedido #${p.id}. Te confirmaremos los detalles en breve.`,preparando:`Tu pedido #${p.id} ya está en preparación 🌸.`,entrega:`Tu pedido #${p.id} va en camino 🚚.`,entregado:`Tu pedido #${p.id} fue entregado. ¡Gracias! 🌺`};
    if (tel) window.open(`https://wa.me/506${tel}?text=${encodeURIComponent(mensajes[p.estado||'nuevo'])}`,'_blank','noopener');
    cerrarModal('modalPedido');
  }

  function imprimirPedido() {
    const p=datos.pedidos.find(x=>x.id===pedidoActivoId); if(!p)return;
    const productos=(p.productos||[]).map(x=>`<li>${SB.escapeHTML(x.nombre)} x${Number(x.cantidad)||0} — ${SB.moneda(x.subtotal)}</li>`).join('');
    const html=`<!doctype html><meta charset="utf-8"><title>Pedido ${SB.escapeHTML(p.id)}</title><style>body{font:16px Arial;max-width:720px;margin:30px auto;color:#222}h1{color:#2D5A3D}.box{border:1px solid #ccc;padding:14px;margin:12px 0}button{padding:10px}@media print{button{display:none}}</style><h1>Floristería Santa Bárbara</h1><h2>Pedido #${SB.escapeHTML(p.id)}</h2><div class="box"><b>Receptor:</b> ${SB.escapeHTML(p.receptor||p.cliente)} · ${SB.escapeHTML(p.telefonoReceptor||p.telefonoCliente)}<br><b>Entrega:</b> ${SB.escapeHTML(SBLogica.formatearFechaLocal(p.fechaEntrega))} — ${SB.escapeHTML(p.horario||'')}<br><b>Dirección:</b> ${SB.escapeHTML(p.direccion||'Recogida en tienda')}</div><div class="box"><b>Productos</b><ul>${productos}</ul><b>Total: ${SB.moneda(p.total)}</b></div>${p.mensajeTarjeta?`<div class="box"><b>Tarjeta:</b> ${SB.escapeHTML(p.mensajeTarjeta)}</div>`:''}<button onclick="print()">Imprimir</button>`;
    const w=window.open('','_blank','noopener'); if(!w){toast('Permite ventanas emergentes para imprimir','error');return;} w.document.write(html); w.document.close();
  }

  function limpiarPedidos() {
    if (!confirm('¿Archivar todos los pedidos marcados como "Entregado"?')) return;
    datos.pedidos.forEach(p => { if (p.estado === 'entregado') { p.archivado=true; p.archivadoEl=new Date().toISOString(); } });
    guardarDatos('archivar pedidos entregados');
    renderKanban();
    renderArchivo();
    toast('Pedidos entregados archivados','ok');
  }

  function renderArchivo() {
    const el=document.getElementById('listaArchivo'); if(!el) return;
    const archivados=(datos.pedidos||[]).filter(p=>p.archivado);
    el.innerHTML=archivados.length ? archivados.map(p=>`<div class="producto-row">
      <div class="prod-info"><div class="prod-nombre">#${SB.escapeHTML(p.id)} · ${SB.escapeHTML(p.cliente||'Sin nombre')}</div>
      <div class="prod-meta">${SB.escapeHTML(SBLogica.formatearFechaLocal(p.fechaEntrega))} · ${p.tipoEntrega==='express'?'🚚 Express':'🏪 Tienda'}</div></div>
      <div class="prod-precio">${SB.moneda(p.total)}</div>
      <button class="btn-editar" data-restaurar-pedido="${SB.escapeHTML(encodeURIComponent(String(p.id)))}">Restaurar</button>
    </div>`).join('') : '<p style="color:var(--gris);padding:20px">No hay pedidos archivados.</p>';
  }

  document.getElementById('listaArchivo').addEventListener('click',e=>{
    const b=e.target.closest('[data-restaurar-pedido]'); if(!b) return;
    const p=datos.pedidos.find(x=>String(x.id)===decodeURIComponent(b.dataset.restaurarPedido)); if(!p) return;
    delete p.archivado; delete p.archivadoEl;
    guardarDatos('pedido restaurado del archivo'); renderArchivo(); renderKanban(); toast('Pedido restaurado','ok');
  });

  function csvCelda(v) { return `"${String(v??'').replace(/"/g,'""')}"`; }
  function exportarArchivoCSV() {
    const filas=(datos.pedidos||[]).filter(p=>p.archivado);
    if(!filas.length){ toast('No hay pedidos archivados para exportar','error'); return; }
    const cab=['ID','Cliente','Teléfono','Fecha de entrega','Tipo','Total','Archivado el'];
    const csv='\ufeff'+[cab,...filas.map(p=>[p.id,p.cliente,p.telefonoCliente,p.fechaEntrega,p.tipoEntrega,p.total,p.archivadoEl])]
      .map(f=>f.map(csvCelda).join(',')).join('\r\n');
    descargar(csv,`pedidos-archivados-${SB.fechaLocalISO()}.csv`,'text/csv;charset=utf-8');
  }

  // ========================================
  // CATEGORÍAS
  // ========================================
  function renderCategorias() {
    const el = document.getElementById('listaCategorias');
    const categoriasVisibles=(datos.categorias||[]).filter(c=>!c.eliminado);
    if (!categoriasVisibles.length) {
      el.innerHTML = '<p style="color:var(--gris);padding:20px">No hay categorías. Crea una.</p>';
      return;
    }
    el.innerHTML = categoriasVisibles.map(c => `
      <div class="cat-card">
        <div class="cat-icon">${SB.escapeHTML(c.icono||'📦')}</div>
        <div class="cat-nombre">${SB.escapeHTML(c.nombre)}</div>
        <div class="cat-id">${SB.escapeHTML(c.id)}</div>
        <div class="cat-acciones">
          <button class="btn-editar" data-action="editar-categoria" data-id="${SB.escapeHTML(encodeURIComponent(String(c.id)))}">✏️ Editar</button>
          <button class="btn-eliminar" data-action="eliminar-categoria" data-id="${SB.escapeHTML(encodeURIComponent(String(c.id)))}">🗑️</button>
        </div>
      </div>`).join('');
  }

  document.getElementById('listaCategorias').addEventListener('click', e => {
    const boton=e.target.closest('[data-action]'); if(!boton) return;
    const id=decodeURIComponent(boton.dataset.id||'');
    if(boton.dataset.action==='editar-categoria') abrirModalCategoria(id);
    if(boton.dataset.action==='eliminar-categoria') eliminarCategoria(id);
  });

  function abrirModalCategoria(id=null) {
    if (id) {
      const c = datos.categorias.find(x => x.id===id);
      document.getElementById('tituloModalCat').textContent = 'Editar Categoría';
      document.getElementById('catIdHidden').value = id;
      document.getElementById('catId').value = c.id; document.getElementById('catId').disabled = true;
      document.getElementById('catNombre').value = c.nombre;
      document.getElementById('catIcono').value  = c.icono||'🌸';
      document.getElementById('catActiva').checked = c.activa !== false;
    } else {
      document.getElementById('tituloModalCat').textContent = 'Nueva Categoría';
      document.getElementById('catIdHidden').value = '';
      document.getElementById('catId').value = ''; document.getElementById('catId').disabled = false;
      document.getElementById('catNombre').value = '';
      document.getElementById('catIcono').value  = '🌸';
      document.getElementById('catActiva').checked = true;
    }
    document.getElementById('modalCategoria').classList.add('open');
  }

  function guardarCategoria() {
    const id     = (document.getElementById('catIdHidden').value || document.getElementById('catId').value).trim().toLowerCase().replace(/\s+/g,'-');
    const nombre = document.getElementById('catNombre').value.trim();
    if (!id||!nombre) { toast('ID y nombre son obligatorios','error'); return; }

    const cat = { id, nombre, icono: document.getElementById('catIcono').value||'🌸', activa: document.getElementById('catActiva').checked };
    const idx = datos.categorias.findIndex(c => c.id===id);
    if (idx>-1) datos.categorias[idx] = cat;
    else { if (datos.categorias.some(c=>c.id===id)) { toast('Ese ID ya existe','error'); return; } datos.categorias.push(cat); }

    if (!guardarDatos()) return;
    cerrarModal('modalCategoria');
    renderCategorias();
    toast('Categoría guardada ✓','ok');
  }

  function eliminarCategoria(id) {
    const asociados=(datos.productos||[]).filter(p=>!p.eliminado&&String(p.categoria)===String(id));
    if(asociados.length){toast(`No se puede eliminar: ${asociados.length} producto(s) usan esta categoría. Reasígnalos primero.`,'error');return;}
    if (!confirm('¿Eliminar esta categoría?')) return;
    const categoria=datos.categorias.find(c=>c.id===id); if(!categoria) return;
    categoria.eliminado=true; categoria.eliminadoEl=new Date().toISOString();
    guardarDatos('categoría a papelera'); renderCategorias(); mostrarDeshacer('categoria',id,'Categoría enviada a la papelera.');
  }

  // ========================================
  // PRODUCTOS
  // ========================================
  function renderProductos() {
    const el = document.getElementById('listaProductos');
    const productosVisibles=(datos.productos||[]).filter(p=>!p.eliminado);
    if (!productosVisibles.length) {
      el.innerHTML = '<p style="color:var(--gris);padding:20px">No hay productos. Crea uno.</p>';
      return;
    }
    el.innerHTML = productosVisibles.map(p => {
      const precio = (p.precioTemporadaActivo && p.precioTemporada) ? p.precioTemporada : p.precioRegular;
      const img    = SB.urlImagenSegura(p.imagenes?.[0], 'https://placehold.co/56x56/EEE8DC/2D5A3D?text=🌸');
      return `
        <div class="producto-row">
          <img class="prod-img" src="${SB.escapeHTML(img)}" alt="${SB.escapeHTML(p.nombre)}" onerror="this.src='https://placehold.co/56x56/EEE8DC/2D5A3D?text=🌸'">
          <div class="prod-info">
            <div class="prod-nombre">
              ${SB.escapeHTML(p.nombre)}
              ${p.precioTemporadaActivo?'<span class="tag-oferta">OFERTA</span>':''}
              ${p.destacado?'<span class="tag-dest">⭐ Destacado</span>':''}
            </div>
            <div class="prod-meta">${SB.escapeHTML(p.codigo||'—')} · Cat: ${SB.escapeHTML(p.categoria||'—')} · Stock: ${Number(p.stock??0)} · ${p.activo!==false?'<span style="color:#16A34A">Activo</span>':'<span style="color:var(--gris)">Inactivo</span>'}</div>
          </div>
          <div class="prod-precio">${SB.moneda(precio)}</div>
          <div class="prod-acciones">
            <button class="btn-editar" data-action="editar-producto" data-id="${SB.escapeHTML(encodeURIComponent(String(p.id)))}">✏️ Editar</button>
            <button class="btn-eliminar" data-action="eliminar-producto" data-id="${SB.escapeHTML(encodeURIComponent(String(p.id)))}">🗑️</button>
          </div>
        </div>`;
    }).join('');
  }

  document.getElementById('listaProductos').addEventListener('click', e => {
    const boton=e.target.closest('[data-action]'); if(!boton) return;
    const id=decodeURIComponent(boton.dataset.id||'');
    if(boton.dataset.action==='editar-producto') abrirModalProducto(id);
    if(boton.dataset.action==='eliminar-producto') eliminarProducto(id);
  });

  function abrirModalProducto(id=null) {
    fotosTemp = [];
    const sel = document.getElementById('prodCategoria');
    sel.innerHTML = '<option value="">— Selecciona —</option>' +
      (datos.categorias||[]).filter(c=>!c.eliminado).map(c => `<option value="${SB.escapeHTML(c.id)}">${SB.escapeHTML(c.nombre)}</option>`).join('');

    if (id) {
      const p = datos.productos.find(x => x.id===id);
      document.getElementById('tituloModalProd').textContent = 'Editar Producto';
      document.getElementById('prodIdHidden').value       = p.id;
      document.getElementById('prodCodigo').value         = p.codigo||'';
      document.getElementById('prodNombre').value         = p.nombre||'';
      document.getElementById('prodCategoria').value      = p.categoria||'';
      document.getElementById('prodDescripcion').value    = p.descripcion||'';
      document.getElementById('prodStock').value          = p.stock||0;
      document.getElementById('prodPrecioRegular').value  = p.precioRegular||'';
      document.getElementById('prodPrecioOferta').value   = p.precioTemporada||'';
      document.getElementById('prodOfertaActiva').checked = !!p.precioTemporadaActivo;
      document.getElementById('prodActivo').checked       = p.activo!==false;
      document.getElementById('prodDestacado').checked    = !!p.destacado;
      fotosTemp = [...(p.imagenes||[])];
    } else {
      document.getElementById('tituloModalProd').textContent = 'Nuevo Producto';
      document.getElementById('prodIdHidden').value = '';
      ['prodCodigo','prodNombre','prodDescripcion','prodPrecioRegular','prodPrecioOferta'].forEach(i => document.getElementById(i).value='');
      document.getElementById('prodStock').value = '10';
      document.getElementById('prodOfertaActiva').checked = false;
      document.getElementById('prodActivo').checked    = true;
      document.getElementById('prodDestacado').checked = false;
    }
    renderPreviews();
    document.getElementById('modalProducto').classList.add('open');
  }

  // ========================================
  // NUEVA FUNCIÓN: SUBIR IMAGEN A GITHUB
  // ========================================
  async function subirImagenAGitHub(ruta, blob) {
    const repo = document.getElementById('githubRepo').value.trim();
    const token = document.getElementById('githubToken').value.trim();
    if (!repo || !token) return null;

    try {
      const base64 = await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      });

      const apiUrl = `https://api.github.com/repos/${repo}/contents/${ruta}`;
      const body = {
        message: 'Subir imagen de producto',
        content: base64,
        branch: 'main'
      };

      const res = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          Authorization: `token ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/vnd.github.v3+json'
        },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        const data = await res.json();
        return ruta;
      } else {
        console.error('Error GitHub:', await res.json());
        return null;
      }
    } catch (e) {
      console.error('Error de red:', e);
      return null;
    }
  }

  // ========================================
  // Las fotos se comprimen al elegirlas y se suben solamente al guardar.
  // ========================================
  function procesarFotos(input) {
    const files = Array.from(input.files);
    if (fotosTemp.length + files.length > 10) {
      toast('Máximo 10 fotos por producto','error');
      return;
    }

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          let w = img.width, h = img.height, max = 800;
          if (w > h && w > max) { h = h * max / w; w = max; }
          else if (h > max) { w = w * max / h; h = max; }
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);

          canvas.toBlob(async (blob) => {
            if (!blob) {
              toast('Error al procesar la imagen', 'error');
              return;
            }
            const lector=new FileReader();lector.onload=()=>{fotosTemp.push(lector.result);renderPreviews();toast('Foto lista. Se subirá al guardar el producto.','ok');};lector.readAsDataURL(blob);
          }, 'image/jpeg', 0.8);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
    input.value = '';
  }

  function renderPreviews() {
    document.getElementById('previewFotos').innerHTML = fotosTemp.map((f, i) => `
      <div class="foto-item">
        <img src="${SB.escapeHTML(String(f).startsWith('data:image/')?f:SB.urlImagenSegura(f, 'https://placehold.co/100x100?text=Error'))}" alt="Foto ${i+1}" onerror="this.src='https://placehold.co/100x100?text=Error'">
        <button class="foto-del" data-foto-index="${i}">✕</button>
      </div>`).join('');
  }
  document.getElementById('previewFotos').addEventListener('click', e => {
    const boton=e.target.closest('[data-foto-index]'); if(!boton) return;
    fotosTemp.splice(Number(boton.dataset.fotoIndex),1); renderPreviews();
  });

  async function guardarProducto() {
    const id     = document.getElementById('prodIdHidden').value;
    const codigo = document.getElementById('prodCodigo').value.trim();
    const nombre = document.getElementById('prodNombre').value.trim();
    const cat    = document.getElementById('prodCategoria').value;
    const precio = parseInt(document.getElementById('prodPrecioRegular').value)||0;
    if (!nombre)  { toast('El nombre es obligatorio','error'); return; }
    if (!cat)     { toast('Selecciona una categoría','error'); return; }
    if (precio<=0){ toast('El precio regular debe ser mayor a 0','error'); return; }

    const fotosFinales=[];let pendientes=0;
    for(const foto of fotosTemp){
      if(!String(foto).startsWith('data:image/')){fotosFinales.push(rutaImagenRelativa(foto));continue;}
      const blob=await (await fetch(foto)).blob(),ruta='img/productos/'+Date.now()+'_'+Math.random().toString(36).slice(2,8)+'.jpg';const subida=await subirImagenAGitHub(ruta,blob);
      if(subida)fotosFinales.push(subida);else{fotosFinales.push(foto);pendientes++;}
    }
    const prod = {
      id: id || 'prod-' + Date.now(),
      codigo, nombre,
      categoria: cat,
      descripcion: document.getElementById('prodDescripcion').value.trim(),
      stock:       parseInt(document.getElementById('prodStock').value)||0,
      precioRegular: precio,
      precioTemporada: parseInt(document.getElementById('prodPrecioOferta').value)||null,
      precioTemporadaActivo: document.getElementById('prodOfertaActiva').checked,
      imagenes: fotosFinales,
      activo:    document.getElementById('prodActivo').checked,
      destacado: document.getElementById('prodDestacado').checked
    };

    if (id) { const i=datos.productos.findIndex(p=>p.id===id); if(i>-1) datos.productos[i]=prod; else datos.productos.push(prod); }
    else datos.productos.push(prod);

    if (!guardarDatos()) return;
    fotosTemp = [];
    cerrarModal('modalProducto');
    renderProductos();
    toast(pendientes?'Producto guardado. Las fotos nuevas se verán cuando conectes GitHub.':'Producto guardado ✓',pendientes?'error':'ok');
  }

  function eliminarProducto(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    const producto=datos.productos.find(p=>p.id===id); if(!producto) return;
    producto.eliminado=true; producto.eliminadoEl=new Date().toISOString();
    guardarDatos('producto a papelera'); renderProductos(); mostrarDeshacer('producto',id,'Producto enviado a la papelera.');
  }

  let ultimoBorrado=null, undoTimer=null;
  function mostrarDeshacer(tipo,id,mensaje) {
    ultimoBorrado={tipo,id};
    const barra=document.getElementById('undoBar'); document.getElementById('undoMsg').textContent=mensaje;
    barra.style.display='flex'; clearTimeout(undoTimer);
    undoTimer=setTimeout(()=>{barra.style.display='none'; ultimoBorrado=null;},8000);
  }
  function deshacerUltimoBorrado() {
    if(!ultimoBorrado) return;
    restaurarPapelera(ultimoBorrado.tipo,ultimoBorrado.id);
    document.getElementById('undoBar').style.display='none'; ultimoBorrado=null; clearTimeout(undoTimer);
  }

  // ========================================
  // MODAL HELPERS
  // ========================================
  function cerrarModal(id) {
    document.getElementById(id).classList.remove('open');
  }
  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => { if(e.target===m) m.classList.remove('open'); });
  });

  // ========================================
  // BACKUP
  // ========================================
  async function exportarBackup() {
    const backup = {
      productos: datos.productos, categorias: datos.categorias,
      pedidos: datos.pedidos, config: datos.config,
      schemaVersion: 2,
      exportadoEl: new Date().toISOString()
    };
    const nombre=`backup-sb-${SB.fechaLocalISO()}.json`;
    const contenido=JSON.stringify(backup, null, 2);
    localStorage.setItem(SB.STORAGE_KEYS.ULTIMO_RESPALDO, new Date().toISOString());
    const archivo=new File([contenido], nombre, {type:'application/json'});
    if (navigator.share && navigator.canShare?.({files:[archivo]})) {
      try { await navigator.share({title:'Respaldo Floristería Santa Bárbara', files:[archivo]}); }
      catch (e) { if (e.name !== 'AbortError') descargar(contenido,nombre,'application/json'); }
    } else descargar(contenido,nombre,'application/json');
    renderHerramientasBackup();
    toast('Backup descargado ✓','ok');
  }

  function validarBackup(b) {
    const objetos=lista=>Array.isArray(lista) && lista.every(x=>x && typeof x==='object' && !Array.isArray(x));
    return b && objetos(b.productos) && objetos(b.categorias) && objetos(b.pedidos)
      && b.productos.every(p=>p.id!=null && typeof p.nombre==='string')
      && b.categorias.every(c=>c.id!=null && typeof c.nombre==='string')
      && b.pedidos.every(p=>p.id!=null)
      && b.config && typeof b.config === 'object' && !Array.isArray(b.config);
  }

  function importarBackup(input) {
    const file = input.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const b = JSON.parse(e.target.result);
        if (!validarBackup(b)) throw new Error('estructura inválida');
        const resumen=`${b.productos.length} productos, ${b.categorias.length} categorías y ${b.pedidos.length} pedidos`;
        if (!confirm(`El archivo contiene ${resumen}.\n\n¿Restaurar estos datos? Podrás volver a la versión anterior.`)) return;
        crearInstantanea('antes de restaurar respaldo');
        datos = { ...datos, productos:b.productos, categorias:b.categorias, pedidos:b.pedidos, config:{...SB.DEFAULT_CONFIG,...b.config} };
        guardarDatos('respaldo restaurado'); renderAll(); renderHerramientasBackup();
        toast('Datos restaurados ✓','ok');
      } catch(_) { toast('Archivo inválido','error'); }
    };
    reader.readAsText(file);
    input.value = '';
  }

  function renderHerramientasBackup() {
    const ultimo=localStorage.getItem(SB.STORAGE_KEYS.ULTIMO_RESPALDO);
    const dias=ultimo ? Math.floor((Date.now()-new Date(ultimo).getTime())/86400000) : null;
    const aviso=document.getElementById('avisoRespaldo');
    aviso.innerHTML = ultimo
      ? `<strong>${dias>=7?'⚠️':'✅'} Último respaldo:</strong> hace ${dias} día(s).${dias>=7?' Guarda uno nuevo hoy.':''}`
      : '<strong>⚠️ No hay un respaldo registrado.</strong> Guarda una copia antes de continuar trabajando.';

    const instantaneas=JSON.parse(localStorage.getItem(SB.STORAGE_KEYS.SNAPSHOTS)||'[]');
    document.getElementById('listaInstantaneas').innerHTML=instantaneas.length ? instantaneas.map((s,i)=>`
      <div class="detalle-row"><span>${SB.escapeHTML(new Date(s.fecha).toLocaleString('es-CR'))} · ${SB.escapeHTML(s.motivo||'versión')}</span>
      <button class="btn-editar" data-restaurar-version="${i}">Restaurar</button></div>`).join('') : '<p>No hay versiones anteriores.</p>';

    const elementos=[...(datos.productos||[]).filter(x=>x.eliminado).map(x=>({tipo:'producto',id:x.id,nombre:x.nombre})),
      ...(datos.categorias||[]).filter(x=>x.eliminado).map(x=>({tipo:'categoria',id:x.id,nombre:x.nombre}))];
    document.getElementById('listaPapelera').innerHTML=elementos.length ? elementos.map(x=>`
      <div class="detalle-row"><span>${x.tipo}: ${SB.escapeHTML(x.nombre)}</span>
      <button class="btn-editar" data-restaurar-tipo="${x.tipo}" data-restaurar-id="${SB.escapeHTML(encodeURIComponent(String(x.id)))}">Restaurar</button></div>`).join('') : '<p>La papelera está vacía.</p>';
  }

  function restaurarInstantanea(indice) {
    const instantaneas=JSON.parse(localStorage.getItem(SB.STORAGE_KEYS.SNAPSHOTS)||'[]');
    const version=instantaneas[indice]; if(!version?.datos) return;
    if(!confirm('¿Restaurar esta versión anterior?')) return;
    crearInstantanea('antes de volver a versión anterior');
    const productos=(version.datos.productos||[]).map(p=>{
      const actuales=datos.productos.find(x=>x.id===p.id)?.imagenes||[];
      const guardadas=(p.imagenes||[]).filter(Boolean);
      return {...p,imagenes:guardadas.length?guardadas:actuales};
    });
    datos={...datos,...version.datos,productos};
    guardarDatos('versión anterior restaurada'); renderAll(); renderHerramientasBackup(); toast('Versión restaurada','ok');
  }

  function restaurarPapelera(tipo,id) {
    const lista=tipo==='producto'?datos.productos:datos.categorias;
    const item=lista.find(x=>String(x.id)===String(id)); if(!item) return;
    delete item.eliminado; delete item.eliminadoEl;
    guardarDatos(`${tipo} restaurado`); renderAll(); renderHerramientasBackup(); toast('Elemento restaurado','ok');
  }

  document.getElementById('listaInstantaneas').addEventListener('click',e=>{
    const b=e.target.closest('[data-restaurar-version]'); if(b) restaurarInstantanea(Number(b.dataset.restaurarVersion));
  });
  document.getElementById('listaPapelera').addEventListener('click',e=>{
    const b=e.target.closest('[data-restaurar-id]'); if(b) restaurarPapelera(b.dataset.restaurarTipo,decodeURIComponent(b.dataset.restaurarId));
  });

  async function publicarCatalogo() {
    if(!(await probarConexionGitHub())){toast('Conecta GitHub antes de publicar. No se descargó ningún archivo.','error');return;}
    if((datos.productos||[]).some(p=>(p.imagenes||[]).some(x=>String(x).startsWith('data:image/')))){toast('Hay fotos pendientes de subir. Abre y guarda esos productos con GitHub conectado.','error');return;}
    const {repo,token}=guardarConexion(),actualizadoEl=new Date().toISOString();
    const publico={...contenidoPublico(),actualizadoEl,productos:datos.productos.map(p=>({...p,imagenes:(p.imagenes||[]).map(rutaImagenRelativa)}))};
    const json=JSON.stringify(publico,null,2),api=`https://api.github.com/repos/${repo}/contents/catalogo.json`,headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json'};
    try{
      let intento=0,res;
      while(intento<2){const actual=await fetch(api,{headers});const meta=actual.ok?await actual.json():{};const body={message:'Actualizar catálogo – Floristería Santa Bárbara',content:btoa(unescape(encodeURIComponent(json))),...(meta.sha?{sha:meta.sha}:{})};res=await fetch(api,{method:'PUT',headers,body:JSON.stringify(body)});if(res.status!==409)break;intento++;}
      if(!res?.ok){const e=await res.json();throw new Error(e.message||`Error ${res.status}`);}
      const verificar=await fetch(api+'?v='+Date.now(),{headers});const remoto=await verificar.json();const texto=decodeURIComponent(escape(atob(String(remoto.content||'').replace(/\n/g,''))));if(JSON.parse(texto).actualizadoEl!==actualizadoEl)throw new Error('GitHub recibió el archivo, pero no se pudo verificar su versión');
      localStorage.setItem(SB.STORAGE_KEYS.PUBLICADO_HASH,hashPublico());actualizarEstadoPublicacion();toast('Publicado ✓. Los clientes lo verán en 1 a 5 minutos.','ok');
      if(confirm('Publicación verificada. ¿Guardar también un respaldo completo?'))exportarBackup();
    }catch(e){toast('No se pudo publicar: '+e.message+'. Revisa la conexión y vuelve a intentar.','error');}
  }

  function rutaImagenRelativa(url=''){const s=String(url);const m=s.match(/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(img\/productos\/[^?#]+)/i);return m?m[1]:s;}
  async function listarImagenesSinUso(){
    const {repo,token}=guardarConexion(),el=document.getElementById('imagenesSinUso');if(!repo||!token){el.textContent='Conecta GitHub primero.';return;}
    try{const r=await fetch(`https://api.github.com/repos/${repo}/contents/img/productos`,{headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json'}});if(!r.ok)throw new Error('No se pudo leer la carpeta de imágenes');const archivos=await r.json(),usadas=new Set((datos.productos||[]).flatMap(p=>(p.imagenes||[]).map(rutaImagenRelativa)));const libres=archivos.filter(x=>x.type==='file'&&!usadas.has(x.path));el.innerHTML=libres.length?`<p>${libres.length} imagen(es) sin usar:</p><ul>${libres.map(x=>`<li>${SB.escapeHTML(x.name)}</li>`).join('')}</ul>`:'<p>✅ No se encontraron imágenes sin usar.</p>';}catch(e){el.textContent='❌ '+e.message;}
  }

  function descargar(contenido, nombre, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href:url, download:nombre });
    a.click();
    URL.revokeObjectURL(url);
  }

  // ========================================
  // TOAST
  // ========================================
  const toast = SB.crearToast({ duracion: 3000 });
