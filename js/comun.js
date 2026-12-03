(function (global) {
  'use strict';

  const STORAGE_KEYS = Object.freeze({
    DATOS: 'floristeria_completa',
    CARRITO: 'sb_carrito',
    PEDIDOS: 'sb_pedidos_historial',
    AUTH: 'admin_auth',
    ADMIN_HASH: 'admin_hash',
    PIN_HASH: 'gate_pin_hash',
    INTENTOS_PIN: 'gate_attempts',
    GITHUB_REPO: 'gh_repo',
    GITHUB_TOKEN: 'gh_token',
    PEDIDO_PENDIENTE: 'sb_pedido_pendiente',
    SNAPSHOTS: 'sb_instantaneas',
    ULTIMO_RESPALDO: 'sb_ultimo_respaldo',
    PUBLICADO_HASH: 'sb_publicado_hash',
    TOKEN_VENCE: 'sb_token_vence',
    TOKEN_RECORDAR: 'sb_token_recordar',
    ULTIMA_ACTIVIDAD: 'sb_ultima_actividad',
    CATALOGO_CACHE: 'sb_catalogo_cache'
  });

  const DEFAULT_CONFIG = Object.freeze({
    whatsapp: '50686053613', sinpe:'8605-3613', banco:'Banco Nacional', iban:'CR82015104520010352913',
    correo:'info@floristeriasb.com', direccionTienda:'Santa Bárbara, Heredia, Costa Rica',
    latTienda:10.0369, lngTienda:-84.1594, tarifaExpress: 650, zonaMaximaKm:12, factorRuta:1, horaCierre: 19,
    diasCerrados: [0],
    horarios: { cualquiera:'Cualquier horario disponible', manana:'Mañana (8am–12pm)', tarde:'Tarde (12pm–6pm)', noche:'Noche (6pm+)' }
  });

  function escapeHTML(valor = '') {
    return String(valor).replace(/[&<>'"]/g, caracter => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    })[caracter]);
  }

  function moneda(valor = 0) {
    return `₡${Number(valor || 0).toLocaleString('es-CR')}`;
  }

  function urlImagenSegura(valor = '', fallback = '') {
    const url = String(valor || '').trim();
    if (!url) return fallback;
    if (/^(?:https:\/\/|(?:\.\.\/|\.\/)?(?:img|assets)\/)[^\s]+$/i.test(url)) return url;
    return fallback;
  }

  function crearToast({ duracion = 2800, aceptaTipo = true } = {}) {
    return function mostrarToast(msg, tipo = 'ok') {
      const toast = document.getElementById('toast');
      const mensaje = document.getElementById('toastMsg');
      if (!toast || !mensaje) return;
      mensaje.textContent = msg;
      if (aceptaTipo) {
        const icono = toast.querySelector('i');
        if (icono) icono.className = tipo === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-check-circle';
        toast.className = `toast ${tipo}`;
      }
      toast.classList.add('show');
      global.setTimeout(() => toast.classList.remove('show'), duracion);
    };
  }

  function activarAccesibilidadModales() {
    const anterior=new WeakMap();
    document.querySelectorAll('[role="dialog"]').forEach(modal=>new MutationObserver(()=>{
      if(modal.classList.contains('open')){anterior.set(modal,document.activeElement);setTimeout(()=>modal.querySelector('button,input,select,textarea,[tabindex]')?.focus(),0);}
      else anterior.get(modal)?.focus?.();
    }).observe(modal,{attributes:true,attributeFilter:['class']}));
    document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const abiertos=[...document.querySelectorAll('[role="dialog"].open')];const modal=abiertos.at(-1);if(modal){modal.classList.remove('open');document.body.style.overflow='';}});
  }
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',activarAccesibilidadModales);

  global.SB = Object.freeze({
    STORAGE_KEYS,
    DEFAULT_CONFIG,
    escapeHTML,
    urlImagenSegura,
    moneda,
    fechaLocalISO: (...args) => global.SBLogica.fechaLocalISO(...args),
    crearToast
  });
})(window);

