// ============================================
  // CONSTANTES
  // ============================================
  const { DATOS: STORAGE_KEY, CARRITO: CART_KEY } = SB.STORAGE_KEYS;

  let productos  = [];
  let categorias = [];
  let config = { ...SB.DEFAULT_CONFIG };
  let catActual  = 'todos';

  // ============================================
  // CARGA DEL CATÁLOGO
  // ============================================
  async function cargarDatos() {
    const preview=new URLSearchParams(location.search).get('preview')==='1';
    if(preview){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');productos=(saved.productos||[]).filter(p=>p.activo!==false&&!p.eliminado);categorias=(saved.categorias||[]).filter(c=>c.activa!==false&&!c.eliminado);config={...config,...saved.config};}catch(_){}}
    // 1) Intenta catalogo.json público (clientes y dueña via GitHub)
    if(!preview || !productos.length) try {
      const res = await fetch('catalogo.json?v=' + Date.now());
      if (res.ok) {
        const data = await res.json();
        productos  = (data.productos  || []).filter(p => p.activo !== false && !p.eliminado);
        categorias = (data.categorias || []).filter(c => c.activa !== false && !c.eliminado);
        config = { ...config, ...(data.config||{}) };
        localStorage.setItem(SB.STORAGE_KEYS.CATALOGO_CACHE,JSON.stringify(data));
      }
    } catch (_) {}

    // 2) Fallback a localStorage (cuando se edita localmente)
    if (!productos.length) {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        productos  = (saved.productos  || []).filter(p => p.activo !== false && !p.eliminado);
        categorias = (saved.categorias || []).filter(c => c.activa !== false && !c.eliminado);
        config = { ...config, ...(saved.config||{}) };
      } catch (_) {}
    }

    if(!productos.length){try{const cache=JSON.parse(localStorage.getItem(SB.STORAGE_KEYS.CATALOGO_CACHE)||'{}');productos=(cache.productos||[]).filter(p=>p.activo!==false&&!p.eliminado);categorias=(cache.categorias||[]).filter(c=>c.activa!==false&&!c.eliminado);config={...config,...(cache.config||{})};}catch(_){}}

    aplicarConfig(); renderizar();
    actualizarBadge();
  }

  function aplicarConfig(){
    document.querySelectorAll('[data-wa-link]').forEach(a=>a.href=`https://wa.me/${config.whatsapp}`);
    document.querySelectorAll('[data-sinpe]').forEach(e=>e.textContent=config.sinpe||config.whatsapp.slice(-8));
    const nombres=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],cerrados=config.diasCerrados||[0],abiertos=nombres.filter((_,i)=>!cerrados.includes(i));
    document.querySelectorAll('[data-horario]').forEach(e=>e.textContent=`${abiertos.join(', ')}: 9am – ${config.horaCierre}:00`);
    document.querySelectorAll('[data-cerrado]').forEach(e=>e.textContent=`${cerrados.map(i=>nombres[i]).join(', ')}: Cerrado`);
    document.querySelectorAll('[data-express]').forEach(e=>e.textContent='Express disponible durante los días abiertos.');
    document.querySelectorAll('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());
  }

  // ============================================
  // RENDER
  // ============================================
  function renderizar() {
    document.getElementById('skeletonGrid').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';

    if (!productos.length) {
      document.getElementById('emptyState').style.display = 'block';
      return;
    }

    // Filtros
    const wrap = document.getElementById('filtrosWrap');
    wrap.style.display = 'flex';
    // Limpiar botones de categorías (mantener "Todos")
    wrap.querySelectorAll('[data-cat]:not([data-cat="todos"])').forEach(b => b.remove());
    categorias.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'filtro-btn';
      btn.dataset.cat = c.id;
      btn.textContent = `${c.icono||'📦'} ${c.nombre}`;
      btn.onclick = () => filtrar(c.id);
      wrap.appendChild(btn);
    });

    filtrar('todos');
  }

  function filtrar(cat) {
    catActual = cat;
    document.querySelectorAll('.filtro-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === cat);
    });

    const lista = cat === 'todos' ? productos : productos.filter(p => p.categoria === cat);
    const grid  = document.getElementById('productosGrid');
    grid.style.display = 'grid';

    if (!lista.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;padding:40px;color:var(--gris)">No hay productos en esta categoría.</p>';
      return;
    }

    grid.innerHTML = lista.map(p => {
      const precio    = (p.precioTemporadaActivo && p.precioTemporada) ? p.precioTemporada : p.precioRegular;
      const imgSrc    = SB.urlImagenSegura(p.imagenes?.[0], 'https://placehold.co/400x400/EEE8DC/2D5A3D?text=Flor');
      const nombre = SB.escapeHTML(p.nombre);
      const id = SB.escapeHTML(encodeURIComponent(String(p.id)));
      const stock = Math.max(0, Number(p.stock)||0);
      const badgeOff  = p.precioTemporadaActivo  ? '<span class="card-badge-oferta">OFERTA</span>' : '';
      const badgeDest = p.destacado ? '<span class="card-badge-dest">⭐ Destacado</span>' : '';
      const stockTxt = stock===0?'<span class="stock-tag agotado">Agotado</span>':stock<=3?`<span class="stock-tag">Quedan ${stock}</span>`:'';
      return `
        <div class="producto-card" id="producto-${id}" role="article" aria-label="${nombre}">
          <div class="card-img-wrap">
            <img src="${SB.escapeHTML(imgSrc)}" alt="${nombre}" loading="lazy"
              onerror="this.src='https://placehold.co/400x400/EEE8DC/2D5A3D?text=Flor'">
            ${badgeOff}${badgeDest}
            <button class="card-zoom-btn" data-action="zoom" data-src="${SB.escapeHTML(imgSrc)}" aria-label="Ampliar imagen">
              <i class="fas fa-search-plus"></i>
            </button>
          </div>
          <div class="card-body">
            <p class="card-codigo">${SB.escapeHTML(p.codigo || '')}</p>
            <h3 class="card-nombre">${nombre}</h3>
            ${p.descripcion?`<p class="card-desc">${SB.escapeHTML(p.descripcion)}</p>`:''}
            ${stockTxt}
            <div class="card-precio-row">
              <span class="card-precio">${SB.moneda(precio)}</span>
              ${p.precioTemporadaActivo && p.precioRegular
                ? `<span class="card-precio-tachado">${SB.moneda(p.precioRegular)}</span>` : ''}
            </div>
            <div class="card-actions"><button class="btn-agregar" data-action="agregar" data-id="${id}" aria-label="Agregar ${nombre} al carrito" ${stock===0?'disabled':''}><i class="fas fa-shopping-bag"></i> ${stock===0?'Agotado':'Agregar'}</button><button class="btn-compartir" data-action="compartir" data-id="${id}" aria-label="Compartir ${nombre}"><i class="fas fa-share-alt"></i></button></div>
          </div>
        </div>`;
    }).join('');
  }

  document.getElementById('productosGrid').addEventListener('click', e => {
    const boton = e.target.closest('[data-action]');
    if (!boton) return;
    if (boton.dataset.action === 'zoom') abrirModal(boton.dataset.src);
    if (boton.dataset.action === 'agregar') agregarCarrito(decodeURIComponent(boton.dataset.id), boton);
    if (boton.dataset.action === 'compartir') compartirProducto(decodeURIComponent(boton.dataset.id));
  });

  // ============================================
  // CARRITO
  // ============================================
  function agregarCarrito(id, btn) {
    const prod = productos.find(p => p.id === id);
    if (!prod) return;
    const stock=Math.max(0,Number(prod.stock)||0);if(!stock){mostrarToast('Este producto está agotado');return;}
    const precio = (prod.precioTemporadaActivo && prod.precioTemporada) ? prod.precioTemporada : prod.precioRegular;
    let carrito  = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    const idx    = carrito.findIndex(i => i.id === id);

    if (idx > -1) {
      if(carrito[idx].cantidad>=stock){mostrarToast(`Solo quedan ${stock} disponibles`);return;}
      carrito[idx].cantidad++;
      carrito[idx].subtotal = carrito[idx].cantidad * precio;
    } else {
    carrito.push({
        id, nombre: prod.nombre,
        codigo: prod.codigo || '',
        precioUnitario: precio,
        imagen: (prod.imagenes && prod.imagenes[0]) || '', stock,
        cantidad: 1, subtotal: precio
    });
    }
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));
    actualizarBadge();
    mostrarToast(`✓ ${prod.nombre} agregado`);

    const origHTML = btn.innerHTML;
    btn.innerHTML  = '<i class="fas fa-check"></i> ¡Agregado!';
    btn.classList.add('added');
    setTimeout(() => { btn.innerHTML = origHTML; btn.classList.remove('added'); }, 1600);
  }

  async function compartirProducto(id){
    const p=productos.find(x=>String(x.id)===String(id));if(!p)return;const url=`https://k3sb12.github.io/FLORISTERIA-SANTABARBARA/index.html#producto-${encodeURIComponent(id)}`;
    if(navigator.share){try{await navigator.share({title:p.nombre,text:`Mira ${p.nombre} en Floristería Santa Bárbara`,url});return;}catch(_){}}
    try{await navigator.clipboard.writeText(url);mostrarToast('Enlace del producto copiado');}catch(_){window.open(`https://wa.me/?text=${encodeURIComponent(p.nombre+' '+url)}`,'_blank','noopener');}
  }

  function actualizarBadge() {
    const carrito = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    const total   = carrito.reduce((s,i) => s + i.cantidad, 0);
    const badge   = document.getElementById('cartBadge');
    badge.textContent = total;
    badge.style.display = total ? 'flex' : 'none';
  }

  // ============================================
  // MODAL IMAGEN
  // ============================================
  function abrirModal(src) {
    document.getElementById('imgModalSrc').src = src;
    document.getElementById('imgModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function cerrarModal() {
    document.getElementById('imgModal').classList.remove('open');
    document.body.style.overflow = '';
  }
  document.getElementById('imgModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) cerrarModal();
  });

  // ============================================
  // TOAST
  // ============================================
  const mostrarToast = SB.crearToast({ duracion: 2200, aceptaTipo: false });

  // ============================================
  // MENÚ MÓVIL
  // ============================================
  function toggleMobileMenu() {
    document.getElementById('mobileNav').classList.toggle('open');
  }
  function closeMobileMenu() {
    document.getElementById('mobileNav').classList.remove('open');
  }

  // ============================================
  // INIT
  // ============================================
  document.addEventListener('DOMContentLoaded', async()=>{await cargarDatos();if(location.hash.startsWith('#producto-')){const el=document.getElementById(location.hash.slice(1));if(el){el.classList.add('producto-resaltado');el.scrollIntoView({behavior:'smooth',block:'center'});}}});
