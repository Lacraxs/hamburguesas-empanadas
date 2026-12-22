/* ===== DATOS DEL NEGOCIO: cambia solo esto ===== */
const NEGOCIO = {
  nombre: 'Man.hu',               // el logo es img/logo.png
  whatsapp: '',                // solo números, con prefijo de país. Ej: 34600000000
  horario: 'Horario pendiente',
};
// precio en euros, por ejemplo 8.5 (null = todavía sin precio)
const PLATOS = [
  { id: 'hamburguesa', tipo: 'hamburguesa', nombre: 'Menú hamburguesa y patatas', precio: 12, img: 'menu.png', txt: 'Hamburguesa completa con patatas fritas incluidas. Lleva carne, pollo a la plancha, chuleta, huevo, chorizo, bacon, ensalada rayada, maíz y patatas pajitas.' },
  { id: 'emp-pollo', tipo: 'empanada', nombre: 'Empanada de pollo', precio: 4, img: 'emp-pollo.webp', txt: 'Masa dorada y crujiente, rellena de pollo desmechado, jugoso y bien sazonado.' },
  { id: 'emp-carne', tipo: 'empanada', nombre: 'Empanada de carne', precio: 4, img: 'emp-carne.webp', txt: 'Masa dorada y crujiente, rellena de carne picada, jugosa y bien sazonada.' },
  { id: 'emp-jyq', tipo: 'empanada', nombre: 'Empanada de jamón y queso', precio: 4, img: 'emp-jyq.webp', txt: 'Masa dorada y crujiente, rellena de taquitos de jamón y mucho queso fundido.' },
];
const INGREDIENTES = [
  ['Carne', 'i-carne.png', 'A la parrilla, en la base.', '#e9c7a5'],
  ['Pollo a la plancha', 'i-pollo.png', 'Jugoso, sin rebozar.', '#f6d38a'],
  ['Chuleta', 'i-chuleta.png', 'Bien marcada.', '#e8b9a0'],
  ['Huevo', 'i-huevo.png', 'Frito, con su yema.', '#f3a53a'],
  ['Chorizo', 'i-chorizo.png', 'En rodajas.', '#f0b39f'],
  ['Bacon', 'i-bacon.png', 'Bien tostado.', '#eccdb4'],
  ['Ensalada rayada', 'i-ensalada.png', 'Zanahoria y repollo.', '#b9d79b'],
  ['Maíz', 'i-maiz.png', 'El toque dulce.', '#cfe0a6'],
  ['Patatas pajitas', 'i-pajitas.png', 'Finas y crujientes.', '#e58a5a'],
];

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const eur = n => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const eurc = n => Number.isInteger(n) ? n + ' €' : eur(n);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const precio = p => p.precio == null ? 'Precio pendiente' : eur(p.precio);

/* lo que se puede cambiar desde el panel (panel.js): platos, unidades vendidas y pedidos abiertos */
const BASE = PLATOS.map(p => ({ ...p })), vendidas = {};
let abierto = true, enviaPedido = null, apunta = null;
const foto = p => p.asset ? '/_blob/' + encodeURIComponent(p.asset) : 'img/' + esc(p.img || 'logo.png');
/* foto pequeña con su fondo, para la cesta y el pedido */
const mini = p => `<img class="mi${p.foto ? ' ph' : p.tipo === 'empanada' ? ' losa' : ''}" src="${foto(p)}" alt="">`;
const quedan = p => p.limite == null ? 99 : Math.max(0, p.limite - (vendidas[p.id] || 0));
const sePide = p => !p.off && quedan(p) > 0;

/* datos en la página */
document.title = NEGOCIO.nombre + ' | Hamburguesas y empanadas';
$$('[data-logo]').forEach(e => { e.innerHTML = '<img src="img/logo.png" width="1000" height="373">'; e.firstChild.alt = NEGOCIO.nombre; });
function pintaNegocio() {
  $('[data-hours]').textContent = NEGOCIO.horario;
  $$('[data-tel]').forEach(e => e.textContent = NEGOCIO.whatsapp ? '+' + NEGOCIO.whatsapp : 'Teléfono pendiente');
}
pintaNegocio();

/* carta */
let filtro = 'todo';
const MAS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>';
const boton = (p, cls, t) => sePide(p) ? `<button class="${cls}" data-add="${esc(p.id)}" aria-label="Añadir ${esc(p.nombre)}">${t}</button>` : `<b class="agotado">${p.off ? 'No disponible' : 'Agotado'}</b>`;
function carta() {
  $('[data-cards]').innerHTML = PLATOS.filter(p => filtro === 'todo' || p.tipo === filtro).map((p, i) => `
    <article class="card" style="animation-delay:${i * .07}s"><div class="cf${p.tipo === 'empanada' ? ' losa' : ''}"><img class="${p.foto ? 'ph' : ''}" src="${foto(p)}" alt=""></div>
    <h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p><footer><span class="price">${precio(p)}</span>${boton(p, 'add', MAS)}</footer></article>`).join('');
}
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); filtro = b.dataset.f; carta();
});
/* novedades: los platos marcados en el panel; la campana cuenta los que esta persona no ha visto */
const nov = $('.nov');
const nuevos = () => PLATOS.filter(p => p.nuevo && !p.off).reverse();
const vistas = () => { try { return JSON.parse(localStorage.getItem('novVistas')) || []; } catch { return []; } };
function pintaNov() {
  const l = nuevos(), v = vistas(), n = l.filter(p => !v.includes(p.id)).length, b = $('[data-nov] b'); let quien = ''; try { quien = localStorage.getItem('novNombre') || ''; } catch {}
  b.hidden = !n; b.textContent = n; $('[data-nov]').setAttribute('aria-label', n ? `Novedades, ${n} sin ver` : 'Novedades');
  $('.nov-l').innerHTML = (quien ? `<p class="nov-h">Hola, ${esc(quien)}. Esto es lo nuevo:</p>` : '') + (l.map(p => `<article class="nv"><img class="${p.foto ? 'ph' : ''}${p.tipo === 'empanada' ? ' losa' : ''}" src="${foto(p)}" alt=""><div><h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p><footer><span class="price">${precio(p)}</span>${boton(p, 'add', MAS)}</footer></div></article>`).join('') || '<p>Todavía no hay productos nuevos. Cuando añadamos algo a la carta, te saldrá aquí.</p>');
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
  const track = $('.track', el); let n = 1, pos = 0, idx = 0, raf = 0, x0 = null, libre = true;
  const llena = l => {
    cancelAnimationFrame(raf); n = l.length || 1; pos = idx = 0;
    track.innerHTML = l.join('').repeat(Math.max(3, Math.ceil(12 / n)));
    $$('.it', track).slice(n).forEach(x => x.setAttribute('aria-hidden', 'true'));
  };
  llena(items);
  const ancho = () => track.firstElementChild?.offsetWidth || 0;
  const pinta = () => {
    const w = ancho(); if (!w) return;
    while (pos >= w) { track.append(track.firstElementChild); pos -= w; idx++; }
    while (pos < 0) { track.prepend(track.lastElementChild); pos += w; idx--; }
    track.style.transform = `translateX(${-pos}px)`;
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
  el.onmouseenter = el.onfocus = () => libre = false; el.onmouseleave = el.onblur = () => libre = true;
  addEventListener('resize', () => { cancelAnimationFrame(raf); pos = 0; pinta(); });
  if (!quieto) setInterval(() => { if (libre && x0 == null && !document.hidden) ajusta(1); }, 2800);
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
carrusel($('[data-car=ingredientes]'), INGREDIENTES.map(([n, i, t, c]) => `<div class="it"><figure style="--c:${c}"><img src="img/${i}" alt="" draggable="false"></figure><h3>${n}</h3><p>${t}</p></div>`),
  k => $$('.cdots i').forEach((d, j) => d.classList.toggle('on', j === k)));

/* portada */
const hero = $('.hero'), slides = $$('.slide'), dots = $('.dots'); let act = 0, reloj;
slides.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Destacado ' + (i + 1)); b.onclick = () => ir(i); dots.append(b); });
function ir(i) {
  act = (i + slides.length) % slides.length;
  slides.forEach((s, j) => s.classList.toggle('active', j === act));
  [...dots.children].forEach((d, j) => d.setAttribute('aria-current', j === act));
  arranca();
}
function arranca() { clearTimeout(reloj); if (!quieto) reloj = setTimeout(() => document.hidden || hero.contains(document.activeElement) ? arranca() : ir(act + 1), 5200); }
ir(0);
let hx = null;
hero.addEventListener('pointerdown', e => hx = e.clientX);
addEventListener('pointerup', e => { if (hx != null && Math.abs(e.clientX - hx) > 60) ir(act + (e.clientX < hx ? 1 : -1)); hx = null; });
hero.addEventListener('touchend', e => { const x = e.changedTouches[0].clientX; if (hx != null && Math.abs(x - hx) > 60) ir(act + (x < hx ? 1 : -1)); hx = null; });
hero.addEventListener('dragstart', e => e.preventDefault());
if (!quieto) hero.addEventListener('mousemove', e => {
  hero.style.setProperty('--mx', (e.clientX / innerWidth - .5) * -2); hero.style.setProperty('--my', (e.clientY / innerHeight - .5) * -2);
});

/* aparición y movimiento con el scroll */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
$$('.rv').forEach(e => io.observe(e));
const ride = $('.ride'), ship = $('.ship'), join = $('.join'), mq = $('.mq');
function alScroll() {
  $('.top').classList.toggle('solid', scrollY > 60); $('.up').classList.toggle('on', scrollY > 700);
  const r = ship.getBoundingClientRect(), k = Math.min(Math.max((innerHeight - r.top) / (innerHeight * .75), 0), 1);
  ride.style.setProperty('--ride', quieto ? 0 : (1 - k) ** 2);
  if (!quieto) mq.style.setProperty('--mq', Math.max(0, innerHeight - join.getBoundingClientRect().top) * .5);
}
addEventListener('scroll', alScroll, { passive: true }); addEventListener('resize', alScroll); alScroll();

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
  $('.cart-l').innerHTML = l.length ? l.map(p => `<div class="row">${mini(p)}<div><h3>${esc(p.nombre)}</h3><small>${precio(p)}</small></div>
    <div class="qty"><button data-q="${esc(p.id)}" data-n="-1" aria-label="Quitar ${esc(p.nombre)}">−</button><b>${pedido[p.id]}</b><button data-q="${esc(p.id)}" data-n="1" aria-label="Sumar ${esc(p.nombre)}">+</button></div></div>`).join('') : '<p>Todavía no has añadido nada. Elige algo de la carta.</p>';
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
    if ((pedido[p.id] || 0) >= quedan(p)) return toast('No quedan más unidades de ' + p.nombre);
    pedido[p.id] = (pedido[p.id] || 0) + 1; pintaPedido(); toast('Añadido: ' + p.nombre);
    vuela(p, a);
  }
  if (q) { const { q: id, n } = q.dataset; pedido[id] += +n; pintaPedido(); ($(`[data-q="${CSS.escape(id)}"][data-n="${n}"]`) || $('[data-close-cart]')).focus(); }
  if (e.target.closest('[data-open-cart]')) dlg.showModal();
  if (e.target.closest('[data-close-cart]') || e.target === dlg) dlg.close();
});
const enPedido = () => PLATOS.filter(p => pedido[p.id] > 0);
$('[data-send]').onclick = () => abrePago();
/* los enlaces de empanadas abren la carta ya filtrada */
$$('[data-ver]').forEach(a => a.addEventListener('click', () => $(`.tabs [data-f=${a.dataset.ver}]`).click()));
$('[data-join]').onsubmit = async e => {
  e.preventDefault(); const n = String(new FormData(e.target).get('nombre')).trim().slice(0, 60), m = $('.msg', e.target), b = $('button', e.target); if (!n) return;
  b.disabled = true;
  try { if (apunta) await apunta(n); try { localStorage.setItem('novNombre', n); } catch {} e.target.reset(); m.textContent = `¡Listo, ${n}! Lo nuevo te saldrá arriba, en la campana.`; pintaNov(); }
  catch { m.textContent = 'No se ha podido guardar. Prueba otra vez.'; }
  b.disabled = false;
};
pintaPedido();
