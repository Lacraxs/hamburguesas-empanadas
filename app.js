/* ===== DATOS DEL NEGOCIO: cambia solo esto ===== */
const NEGOCIO = {
  nombre: 'Man.hu',               // el logo es img/logo-carga.webp
  whatsapp: '',                // solo números, con prefijo de país. Ej: 34600000000
  horario: '',
};
// precio en euros, por ejemplo 8.5 (null = todavía sin precio)
const PLATOS = [
  { id: 'hamburguesa', tipo: 'hamburguesa', nombre: 'Menú hamburguesa y patatas', precio: 12, img: 'menu.webp', txt: 'Hamburguesa completa con patatas fritas incluidas. Lleva carne, pollo a la plancha, chuleta, huevo, chorizo, bacon, ensalada rayada, maíz y patatas pajitas.' },
  { id: 'emp-pollo', tipo: 'empanada', nombre: 'Empanada de pollo', precio: 4, img: 'emp-pollo.webp', txt: 'Masa dorada y crujiente, rellena de pollo desmechado, jugoso y bien sazonado.' },
  { id: 'emp-carne', tipo: 'empanada', nombre: 'Empanada de carne', precio: 4, img: 'emp-carne.webp', txt: 'Masa dorada y crujiente, rellena de carne picada, jugosa y bien sazonada.' },
  { id: 'emp-jyq', tipo: 'empanada', nombre: 'Empanada de jamón y queso', precio: 4, img: 'emp-jyq.webp', txt: 'Masa dorada y crujiente, rellena de taquitos de jamón y mucho queso fundido.' },
];
const INGREDIENTES = [
  ['Carne', 'i-carne.webp', 'A la parrilla, en la base.', '#e9c7a5'],
  ['Pollo a la plancha', 'i-pollo.webp', 'Jugoso, sin rebozar.', '#f6d38a'],
  ['Chuleta', 'i-chuleta.webp', 'Bien marcada.', '#e8b9a0'],
  ['Huevo', 'i-huevo.webp', 'Frito, con su yema.', '#f3a53a'],
  ['Chorizo', 'i-chorizo.webp', 'En rodajas.', '#f0b39f'],
  ['Bacon', 'i-bacon.webp', 'Bien tostado.', '#eccdb4'],
  ['Ensalada rayada', 'i-ensalada.webp', 'Zanahoria y repollo.', '#b9d79b'],
  ['Maíz', 'i-maiz.webp', 'El toque dulce.', '#cfe0a6'],
  ['Patatas pajitas', 'i-pajitas.webp', 'Finas y crujientes.', '#e58a5a'],
];

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* al abrir una ventana el foco va a la ventana y no a la X, para que no salga el recuadro amarillo */
const abreVentana = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function () { abreVentana.call(this); if (document.activeElement?.matches('.equis')) { this.tabIndex = -1; this.focus({ preventScroll: true }); } };
const eur = n => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const eurc = n => Number.isInteger(n) ? n + ' €' : eur(n);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* escribe solo si ha cambiado, para que nada parpadee ni se pierda lo que se está tocando */
const pon = (e, h) => { if (e._h === h) return false; e._h = h; e.innerHTML = h; return true; };
const precio = p => p.precio == null ? 'Precio pendiente' : eur(p.precio);

/* lo que se puede cambiar desde el panel (panel.js): platos, unidades vendidas y pedidos abiertos */
const BASE = PLATOS.map(p => ({ ...p })), vendidas = {};
let abierto = true, enviaPedido = null, apunta = null;
const foto = p => p.asset ? '/_blob/' + encodeURIComponent(p.asset) : 'img/' + esc(p.img || 'logo-carga.webp');
/* foto pequeña con su fondo, para la cesta y el pedido */
const mini = p => `<img class="mi${p.foto ? ' ph' : ''}" src="${foto(p)}" alt="">`;
const quedan = p => p.limite == null ? 99 : Math.max(0, p.limite - (vendidas[p.id] || 0));
const sePide = p => !p.off && quedan(p) > 0;

/* datos en la página */
document.title = NEGOCIO.nombre + ' | Hamburguesas y empanadas';
$$('[data-logo]').forEach(e => { e.innerHTML = '<img src="img/logo-carga.webp" width="1000" height="373">'; e.firstChild.alt = NEGOCIO.nombre; });
function pintaNegocio() {
  $('[data-hours]').textContent = NEGOCIO.horario; $('[data-hours]').parentNode.hidden = !NEGOCIO.horario;
  $$('[data-tel]').forEach(e => e.textContent = NEGOCIO.whatsapp ? '+' + NEGOCIO.whatsapp : '');
}
pintaNegocio();

/* carta */
let filtro = 'todo';
const MAS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>';
const boton = (p, cls, t) => sePide(p) ? `<button class="${cls}" data-add="${esc(p.id)}" aria-label="Añadir ${esc(p.nombre)}">${t}</button>` : `<b class="agotado">${p.off ? 'No disponible' : 'Agotado'}</b>`;
function carta(entra) {
  const c = $('[data-cards]'); c.classList.toggle('entra', !!entra);
  pon(c, PLATOS.filter(p => filtro === 'todo' || p.tipo === filtro).map((p, i) => `
    <article class="card" style="animation-delay:${i * .07}s"><div class="cf"><img class="${p.foto ? 'ph' : ''}" src="${foto(p)}" alt="${esc(p.nombre)}"></div>
    <h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p><footer><span class="price">${precio(p)}</span>${boton(p, 'add', MAS)}</footer></article>`).join(''));
}
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (filtro === b.dataset.f) return; filtro = b.dataset.f; carta(true);
});
/* novedades: los platos marcados en el panel; la campana cuenta los que esta persona no ha visto */
const nov = $('.nov');
const nuevos = () => PLATOS.filter(p => p.nuevo && !p.off).reverse();
const vistas = () => { try { return JSON.parse(localStorage.getItem('novVistas')) || []; } catch { return []; } };
function pintaNov() {
  const l = nuevos(), v = vistas(), n = l.filter(p => !v.includes(p.id)).length, b = $('[data-nov] b'); let quien = ''; try { quien = localStorage.getItem('novNombre') || ''; } catch {}
  b.hidden = !n; b.textContent = n; $('[data-nov]').setAttribute('aria-label', n ? `Novedades, ${n} sin ver` : 'Novedades');
  pon($('.nov-l'), (quien ? `<p class="nov-h">Hola, ${esc(quien)}. Esto es lo nuevo:</p>` : '') + (l.map(p => `<article class="nv"><img class="${p.foto ? 'ph' : ''}" src="${foto(p)}" alt="${esc(p.nombre)}"><div><h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p><footer><span class="price">${precio(p)}</span>${boton(p, 'add', MAS)}</footer></div></article>`).join('') || '<p>Todavía no hay productos nuevos. Cuando añadamos algo a la carta, te saldrá aquí.</p>'));
}
$('[data-nov]').onclick = () => { try { localStorage.setItem('novVistas', JSON.stringify(nuevos().map(p => p.id))); } catch {} pintaNov(); nov.showModal(); };
nov.onclick = e => { if (e.target === nov || e.target.closest('[data-nov-cierra],[data-add]')) setTimeout(() => nov.close()); };
/* al añadir, la foto del plato vuela hasta la cesta */
function salta() { const c = $('.cart-btn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
function vuela(p, b) {
  if (quieto) return salta();
  const d = ($('.card img,.nv>img', b.closest('.card,.nv') || b) || $('.dish img', b.closest('.slide') || b) || b).getBoundingClientRect(), c = $('.cart-btn').getBoundingClientRect();
  const l = Math.min(170, Math.max(110, d.height)), x = d.left + d.width / 2 - l / 2, y = d.top + d.height / 2 - l / 2, dx = c.left + c.width / 2 - l / 2 - x, dy = c.top + c.height / 2 - l / 2 - y;
  const i = Object.assign(new Image(), { src: foto(p), alt: '', className: 'vuela' + (p.foto ? ' ph' : '') });
  i.style.cssText = `left:${x}px;top:${y}px;width:${l}px;height:${l}px`; document.body.append(i);
  const a = i.animate([{ transform: 'scale(.8)', opacity: .5 }, { transform: 'translateY(-34px) scale(1.08)', opacity: 1, offset: .28, easing: 'cubic-bezier(.55,0,.75,.6)' }, { transform: `translate(${dx}px,${dy}px) scale(.16) rotate(25deg)`, opacity: .9 }], { duration: 850, easing: 'ease-out' });
  a.onfinish = a.oncancel = () => { i.remove(); salta(); };
}
/* carruseles infinitos con arrastre */
function carrusel(el, items, alCambiar) {
  const track = $('.track', el); let n = 1, pos = 0, idx = 0, raf = 0, x0 = null, libre = true, cerca = false, an = 0, pant = innerWidth;
  const llena = l => {
    cancelAnimationFrame(raf); n = l.length || 1; pos = idx = 0;
    track.innerHTML = l.join('').repeat(Math.max(3, Math.ceil(12 / n)));
    $$('.it', track).slice(n).forEach(x => x.setAttribute('aria-hidden', 'true'));
  };
  llena(items);
  const ancho = () => an ||= track.firstElementChild?.offsetWidth || 0;
  const pinta = () => {
    const w = ancho(); if (!w) return;
    while (pos >= w) { track.append(track.firstElementChild); pos -= w; idx++; }
    while (pos < 0) { track.prepend(track.lastElementChild); pos += w; idx--; }
    track.style.transform = `translate3d(${-pos}px,0,0)`;
    alCambiar?.(((idx + (pos > w / 2 ? 1 : 0)) % n + n) % n);
  };
  const mover = d => {
    cancelAnimationFrame(raf);
    if (quieto) { pos += d; pinta(); return; }
    const t0 = performance.now(); let hecho = 0;
    const paso = t => { const k = Math.min((t - t0) / 700, 1), v = d * (1 - (1 - k) ** 3); pos += v - hecho; hecho = v; pinta(); if (k < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
  };
  const ajusta = dir => { const w = ancho(); mover(dir > 0 ? w - pos : dir < 0 ? -(pos || w) : pos > w / 2 ? w - pos : -pos); };
  el.onpointerdown = e => { cancelAnimationFrame(raf); x0 = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('drag'); };
  el.onpointermove = e => { if (x0 == null) return; pos -= e.clientX - x0; x0 = e.clientX; pinta(); };
  el.onpointerup = el.onpointercancel = () => { if (x0 == null) return; x0 = null; el.classList.remove('drag'); ajusta(0); };
  el.onkeydown = e => { if (e.key === 'ArrowRight') ajusta(1); if (e.key === 'ArrowLeft') ajusta(-1); };
  /* se para con el ratón encima o con el teclado; con el dedo sigue solo al soltar */
  el.onpointerenter = e => { if (e.pointerType === 'mouse') libre = false; }; el.onpointerleave = () => libre = true;
  el.onfocus = () => libre = !el.matches(':focus-visible'); el.onblur = () => libre = true;
  /* en el móvil la barra del navegador también avisa de "resize": solo cuenta si cambia el ancho */
  addEventListener('resize', () => { if (innerWidth === pant && an) return; pant = innerWidth; an = 0; cancelAnimationFrame(raf); pos = 0; pinta(); });
  new IntersectionObserver(([e]) => cerca = e.isIntersecting).observe(el);
  if (!quieto) setInterval(() => { if (cerca && libre && x0 == null && !document.hidden) ajusta(1); }, 2800);
  pinta();
}
/* todo lo que depende de la carta: se repite cuando se cambia algo en el panel */
function pintaCarta() {
  $('.tabs [data-f=otro]').hidden = !PLATOS.some(p => p.tipo === 'otro');
  carta(); pintaNov();
  const m = PLATOS.find(p => p.id === 'hamburguesa'), e = PLATOS.filter(p => p.tipo === 'empanada' && p.precio != null).map(p => p.precio);
  $$('[data-precio=menu]').forEach(x => x.textContent = m?.precio != null ? eurc(m.precio) : 'precio pendiente');
  $$('[data-precio=empanada]').forEach(x => x.textContent = !e.length ? '' : (Math.min(...e) < Math.max(...e) ? 'Desde ' : '') + eurc(Math.min(...e)) + ' cada una');
}
pintaCarta();
$('.cdots').innerHTML = INGREDIENTES.map(() => '<i></i>').join('');
carrusel($('[data-car=ingredientes]'), INGREDIENTES.map(([n, i, t, c]) => `<div class="it"><figure style="--c:${c}"><img src="img/${i}" alt="${n}" draggable="false" loading="lazy" decoding="async"></figure><h3>${n}</h3><p>${t}</p></div>`),
  k => $$('.cdots i').forEach((d, j) => d.classList.toggle('on', j === k)));

/* portada: se queda fija y va pasando al bajar. Hamburguesa y, después, la tabla redonda que gira con las tres empanadas */
const pista = $('.pista'), hero = $('.hero'), slides = $$('.slide'), dots = $('.dots'), rueda = $('.rueda');
const EMPS = [['emp-pollo', 'Empanada de pollo'], ['emp-carne', 'Empanada de carne'], ['emp-jyq', 'Empanada de jamón y queso']];
/* dónde para cada cosa, en pantallas bajadas: hamburguesa, pollo, carne, jamón y queso */
const PARADAS = [0, .62, 1.32, 2.02];
/* seis platos: los tres sabores dos veces para que la tabla esté siempre llena. La tabla gira y los platos la siguen sin torcerse */
$('.platos').innerHTML = Array.from({ length: 6 }, (_, k) => `<img class="pl" src="img/${EMPS[k % 3][0].replace('emp', 'plato')}.webp" width="720" height="600" alt="${k > 2 ? '' : EMPS[k][1]}">`).join('');
const platos = $$('.pl');
let act = -1, sabor = -1, giro = -1.1, meta = 0, rafG = 0, tG = 0, paso = 0;
/* en móviles y tabletas la inercia del dedo se saltaría los platos: ahí se pasa plato a plato */
const tactil = matchMedia('(pointer:coarse)').matches; document.documentElement.classList.toggle('tactil', tactil);
PARADAS.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', i ? EMPS[i - 1][1] : 'Hamburguesa'); b.onclick = () => ir(i); dots.append(b); });
const ir = i => {
  if (tactil) return plato(Math.min(i, 3));
  scrollBy({ top: pista.getBoundingClientRect().top + hero.offsetHeight * PARADAS[Math.min(i, 3)] });
};
/* con el dedo: plato en el que está y cuánto se ha arrastrado hacia el siguiente */
const plato = (n, lleva = 0) => { paso = n; muestraPlato(n ? 1 : 0, n ? Math.min(Math.max(n - 1 + lleva, 0), 2) : -1.1, n); };
const tramo = (a, z, v) => { const t = Math.min(Math.max((v - a) / (z - a), 0), 1); return t * t * (3 - 2 * t); };
const gira = () => {
  rueda.style.transform = `scaleY(.64) rotate(${60 * giro}deg)`;
  platos.forEach((e, k) => {
    const a = (180 + 60 * (giro - k)) * Math.PI / 180, y = Math.sin(a);
    e.style.transform = `translate(${(-50.5 + 92 * Math.cos(a)).toFixed(2)}%,${(-56.2 + 70.6 * y).toFixed(2)}%)`;
    const z = Math.round(y * 4) + 5; if (e.z !== z) e.style.zIndex = e.z = z;
  });
};
function pasoG(t) {
  const dt = Math.min(t - tG, 50); tG = t; giro += (meta - giro) * (quieto ? 1 : 1 - Math.exp(-dt / 130));
  if (Math.abs(meta - giro) < .0008) giro = meta;
  gira(); rafG = giro === meta ? 0 : requestAnimationFrame(pasoG);
}
function portada() {
  if (tactil) return;
  const v = -pista.getBoundingClientRect().top / hero.offsetHeight, s = v >= .32 ? 1 : 0;
  /* en cada plato hay un descanso: la tabla solo gira entre uno y otro. Al entrar llega girando */
  const m = s ? tramo(.78, 1.16, v) + tramo(1.48, 1.86, v) : -1.1;
  muestraPlato(s, m, s ? Math.max(Math.round(m), 0) + 1 : 0);
}
function muestraPlato(s, m, p) {
  meta = m;
  if (meta !== giro && !rafG) { tG = performance.now(); rafG = requestAnimationFrame(pasoG); }
  const n = Math.max(p - 1, 0);
  if (n !== sabor) { sabor = n; $$('.sab').forEach(x => [...x.children].forEach((e, i) => { e.classList.toggle('ya', i < n); e.classList.toggle('on', i === n); e.setAttribute('aria-hidden', i !== n); })); }
  if (p === act) return; act = p;
  slides.forEach((x, j) => { x.classList.toggle('active', j === s); x.classList.toggle('pasada', j < s); x.inert = j !== s; });
  [...dots.children].forEach((d, j) => d.setAttribute('aria-current', j === p));
}
tactil ? plato(0) : portada(); gira();
/* con el dedo: hacia arriba o hacia un lado pasa de plato; en el último, la página ya baja normal */
let dedo = null;
hero.addEventListener('touchstart', e => { dedo = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, coge: null } : null; }, { passive: true });
hero.addEventListener('touchmove', e => {
  if (!dedo || dedo.coge === false) return;
  const dx = dedo.x - e.touches[0].clientX, dy = dedo.y - e.touches[0].clientY;
  if (dedo.coge === null) {
    if (!dx && !dy) return;
    dedo.lado = Math.abs(dx) > Math.abs(dy); const d = dedo.lado ? dx : dy, sigue = d > 0 ? (tactil ? paso : act) < 3 : (tactil ? paso : act) > 0;
    dedo.coge = dedo.lado || (tactil && sigue && hero.getBoundingClientRect().top > -12);
    if (!dedo.coge) return;
  }
  if (e.cancelable) e.preventDefault();
  dedo.d = dedo.lado ? dx : dy;
  if (tactil && paso) plato(paso, Math.max(Math.min(dedo.d / 320, .6), -.6));
}, { passive: false });
const sueltaDedo = () => {
  if (dedo?.coge) { const n = tactil ? paso : act; ir(Math.min(Math.max(Math.abs(dedo.d) > 28 ? n + Math.sign(dedo.d) : n, 0), 3)); }
  dedo = null;
};
hero.addEventListener('touchend', sueltaDedo); hero.addEventListener('touchcancel', sueltaDedo);
/* con el ratón, arrastrando hacia un lado */
let hx = null;
hero.addEventListener('mousedown', e => { hx = e.clientX; });
addEventListener('mouseup', e => { if (hx != null && Math.abs(e.clientX - hx) > 50) ir(Math.min(Math.max(act + (e.clientX < hx ? 1 : -1), 0), 3)); hx = null; });
hero.addEventListener('dragstart', e => e.preventDefault());
if (!quieto) hero.addEventListener('mousemove', e => {
  hero.style.setProperty('--mx', (e.clientX / innerWidth - .5) * -2); hero.style.setProperty('--my', (e.clientY / innerHeight - .5) * -2);
});

/* aparición y movimiento con el scroll */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 22% 0px' }); /* un poco antes de llegar, para que nunca se vea el hueco vacío */
$$('.rv').forEach(e => io.observe(e));
const cab0 = $('.top'), sube = $('.up'); let toca = 0;
function mueve() {
  toca = 0; portada();
  cab0.classList.toggle('solid', scrollY > 60); sube.classList.toggle('on', scrollY > 700);
}
const alScroll = () => { toca ||= requestAnimationFrame(mueve); };
/* lo que no se ve en pantalla no gasta batería: sus animaciones se paran */
const vivo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lejos', !e.isIntersecting)), { rootMargin: '120px' });
$$('.hero,.month,.join').forEach(e => vivo.observe(e));
/* con la web ya abierta se van bajando las fotos de abajo, para que estén listas al llegar */
addEventListener('load', () => setTimeout(() => $$('img[loading=lazy]').forEach(i => i.loading = 'eager'), 200));
document.addEventListener('scroll', alScroll, { passive: true, capture: true }); addEventListener('resize', alScroll); alScroll();

/* menú móvil */
const nav = $('#nav'), mb = $('.menu-btn');
const menu = o => { nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); };
mb.onclick = () => menu(!nav.classList.contains('open')); nav.onclick = e => { if (e.target.matches('a')) menu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

/* pedido */
let pedido = {}; try { pedido = JSON.parse(localStorage.getItem('pedido')) || {}; } catch {}
const dlg = $('.cart'); let tt;
const toast = t => { const e = $('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); };
function pintaPedido() {
  PLATOS.forEach(p => { if (pedido[p.id] > 0) pedido[p.id] = sePide(p) ? Math.min(pedido[p.id], quedan(p), 50) : 0; });
  const l = PLATOS.filter(p => pedido[p.id] > 0);
  $('[data-count]').textContent = l.reduce((s, p) => s + pedido[p.id], 0);
  pon($('.cart-l'), l.length ? l.map(p => `<div class="row">${mini(p)}<div><h3>${esc(p.nombre)}</h3><small>${precio(p)}</small></div>
    <div class="qty"><button data-q="${esc(p.id)}" data-n="-1" aria-label="Quitar ${esc(p.nombre)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14"/></svg></button><b>${pedido[p.id]}</b><button data-q="${esc(p.id)}" data-n="1" aria-label="Sumar ${esc(p.nombre)}">${MAS}</button></div></div>`).join('') : '<p>Todavía no has añadido nada. Elige algo de la carta.</p>');
  $('[data-send]').textContent = !abierto ? 'Pedidos cerrados ahora' : 'Hacer pedido';
  $('.total').textContent = !l.length ? '' : l.some(p => p.precio == null) ? 'Total: pendiente de precios' : 'Total: ' + eur(l.reduce((s, p) => s + p.precio * pedido[p.id], 0));
  $('[data-send]').disabled = !l.length || !abierto; $('.cart-f .msg').textContent = '';
  try { localStorage.setItem('pedido', JSON.stringify(pedido)); } catch {}
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), q = e.target.closest('[data-q]');
  if (a) {
    const p = PLATOS.find(p => p.id === a.dataset.add);
    if (!p || !sePide(p)) return toast((p ? p.nombre : 'Este plato') + ': ahora no está disponible');
    if ((pedido[p.id] || 0) >= Math.min(quedan(p), 50)) return toast(quedan(p) < 50 ? 'No quedan más unidades de ' + p.nombre : 'El máximo es 50 por pedido');
    pedido[p.id] = (pedido[p.id] || 0) + 1; pintaPedido(); toast('Añadido: ' + p.nombre);
    vuela(p, a);
  }
  if (q) { const { q: id, n } = q.dataset; pedido[id] += +n; pintaPedido(); ($(`[data-q="${CSS.escape(id)}"][data-n="${n}"]`) || $('[data-close-cart]')).focus(); }
  if (e.target.closest('[data-open-cart]')) dlg.showModal();
  if (e.target.closest('[data-close-cart]') || e.target === dlg) dlg.close();
});
const enPedido = () => PLATOS.filter(p => pedido[p.id] > 0);
$('[data-send]').onclick = () => abrePago();
/* los enlaces de empanadas abren la carta ya filtrada; los demás la enseñan entera */
$$('a[href="#carta"]').forEach(a => a.addEventListener('click', () => $(`.tabs [data-f=${a.dataset.ver || 'todo'}]`).click()));
$('[data-join]').onsubmit = async e => {
  e.preventDefault(); const n = String(new FormData(e.target).get('nombre')).trim().slice(0, 60), m = $('.msg', e.target), b = $('button', e.target); if (!n || e.target.elements.web.value) return;
  b.disabled = true;
  try { if (apunta) await apunta(n); try { localStorage.setItem('novNombre', n); } catch {} e.target.reset(); m.textContent = `¡Listo, ${n}! Lo nuevo te saldrá arriba, en la campana.`; pintaNov(); }
  catch { m.textContent = 'No se ha podido guardar. Prueba otra vez.'; }
  b.disabled = false;
};
pintaPedido();
