/* ===== DATOS DEL NEGOCIO: cambia solo esto ===== */
const NEGOCIO = {
  nombre: 'Man.hu',               // el logo es img/logo.png
  whatsapp: '',                // solo números, con prefijo de país. Ej: 34600000000
  direccion: 'Dirección pendiente',
  horario: 'Horario pendiente',
};
// precio en euros, por ejemplo 8.5 (null = todavía sin precio)
const PLATOS = [
  { id: 'hamburguesa', tipo: 'hamburguesa', nombre: 'Menú hamburguesa y patatas', precio: 12, img: 'menu.png', txt: 'Hamburguesa completa con patatas fritas incluidas. Lleva carne, pollo a la plancha, chuleta, huevo, chorizo, bacon, ensalada rayada, maíz y patatas pajitas.' },
  { id: 'emp-pollo', tipo: 'empanada', nombre: 'Empanada de pollo', precio: 4, img: 'emp-pollo.jpg', foto: true, txt: 'Rellena de pollo jugoso.' },
  { id: 'emp-carne', tipo: 'empanada', nombre: 'Empanada de carne', precio: 4, img: 'emp-carne.jpg', foto: true, txt: 'Rellena de carne bien sazonada.' },
  { id: 'emp-jyq', tipo: 'empanada', nombre: 'Empanada de jamón y queso', precio: 4, img: 'emp-jyq.jpg', foto: true, txt: 'Jamón y queso fundido.' },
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
let abierto = true, enviaPedido = null, enviaReserva = null;
const foto = p => p.asset ? '/_blob/' + encodeURIComponent(p.asset) : 'img/' + esc(p.img || 'logo.png');
const quedan = p => p.limite == null ? 99 : Math.max(0, p.limite - (vendidas[p.id] || 0));
const sePide = p => !p.off && quedan(p) > 0;

/* datos en la página */
document.title = NEGOCIO.nombre + ' | Hamburguesas y empanadas';
$$('[data-logo]').forEach(e => { e.innerHTML = '<img src="img/logo.png" width="1000" height="373">'; e.firstChild.alt = NEGOCIO.nombre; });
function pintaNegocio() {
  $('[data-addr]').textContent = NEGOCIO.direccion;
  $('[data-hours]').textContent = NEGOCIO.horario;
  $$('[data-tel]').forEach(e => e.textContent = NEGOCIO.whatsapp ? '+' + NEGOCIO.whatsapp : 'Teléfono pendiente');
}
pintaNegocio();

/* carta */
let filtro = 'todo';
const boton = (p, cls, t) => sePide(p) ? `<button class="${cls}" data-add="${esc(p.id)}" aria-label="Añadir ${esc(p.nombre)}">${t}</button>` : `<b class="agotado">${p.off ? 'No disponible' : 'Agotado'}</b>`;
function carta() {
  $('[data-cards]').innerHTML = PLATOS.filter(p => filtro === 'todo' || p.tipo === filtro).map((p, i) => `
    <article class="card" style="animation-delay:${i * .07}s"><img class="${p.foto ? 'ph' : ''}" src="${foto(p)}" alt="">
    <h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p><footer><span class="price">${precio(p)}</span>${boton(p, 'add', '+')}</footer></article>`).join('');
}
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); filtro = b.dataset.f; carta();
});
const empanadas = () => { $('[data-emps]').innerHTML = PLATOS.filter(p => p.tipo === 'empanada').map((p, i) => `
  <article class="rv" style="--dl:${i % 3 * .15}s"><figure><img src="${foto(p)}" alt="${esc(p.nombre)}"></figure>
  <h3>${esc(p.nombre.replace(/^Empanada de /, ''))}</h3><p>${esc(p.txt)}</p>${boton(p, 'btn green sm', 'Añadir')}</article>`).join(''); };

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
  return l => { llena(l); pinta(); };
}
const fichas = () => PLATOS.map(p => `<div class="it"><img class="${p.foto ? 'round' : ''}" src="${foto(p)}" alt="" draggable="false"><h3>${esc(p.nombre)}</h3><p>${esc(p.txt)}</p></div>`);
const llenaPlatos = carrusel($('[data-car=platos]'), fichas());
/* todo lo que depende de la carta: se repite cuando se cambia algo en el panel */
function pintaCarta() {
  $('.tabs [data-f=otro]').hidden = !PLATOS.some(p => p.tipo === 'otro');
  carta(); empanadas();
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
  $('.cart-l').innerHTML = l.length ? l.map(p => `<div class="row"><img src="${foto(p)}" alt=""><div><h3>${esc(p.nombre)}</h3><small>${precio(p)}</small></div>
    <div class="qty"><button data-q="${esc(p.id)}" data-n="-1" aria-label="Quitar ${esc(p.nombre)}">−</button><b>${pedido[p.id]}</b><button data-q="${esc(p.id)}" data-n="1" aria-label="Sumar ${esc(p.nombre)}">+</button></div></div>`).join('') : '<p>Todavía no has añadido nada. Elige algo de la carta.</p>';
  $('.pide').hidden = !enviaPedido || !l.length;
  $('[data-send]').textContent = !abierto ? 'Pedidos cerrados ahora' : enviaPedido ? 'Hacer pedido' : 'Enviar por WhatsApp';
  $('.total').textContent = !l.length ? '' : l.some(p => p.precio == null) ? 'Total: pendiente de precios' : 'Total: ' + eur(l.reduce((s, p) => s + p.precio * pedido[p.id], 0));
  $('[data-send]').disabled = !l.length || !abierto; if (!$('.cart-f .msg.ok')) $('.cart-f .msg').textContent = '';
  try { localStorage.setItem('pedido', JSON.stringify(pedido)); } catch {}
}
function whatsapp(texto, msg) {
  if (!NEGOCIO.whatsapp) { msg.textContent = 'Aún no se puede enviar: falta poner el número de WhatsApp del local.'; return; }
  const a = Object.assign(document.createElement('a'), { href: `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener', textContent: 'Abrir WhatsApp' });
  msg.replaceChildren('El mensaje está listo para enviar. ', a);
  if (!window.claude) open(a.href, '_blank', 'noopener');
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), q = e.target.closest('[data-q]');
  if (a) {
    const p = PLATOS.find(p => p.id === a.dataset.add);
    if (!p || !sePide(p)) return toast((p ? p.nombre : 'Este plato') + ': ahora no está disponible');
    if ((pedido[p.id] || 0) >= quedan(p)) return toast('No quedan más unidades de ' + p.nombre);
    pedido[p.id] = (pedido[p.id] || 0) + 1; pintaPedido(); toast('Añadido: ' + p.nombre);
    const c = $('.cart-btn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  if (q) { const { q: id, n } = q.dataset; pedido[id] += +n; pintaPedido(); ($(`[data-q="${CSS.escape(id)}"][data-n="${n}"]`) || $('[data-close-cart]')).focus(); }
  if (e.target.closest('[data-open-cart]')) dlg.showModal();
  if (e.target.closest('[data-close-cart]') || e.target === dlg) dlg.close();
});
const enPedido = () => PLATOS.filter(p => pedido[p.id] > 0);
$('[data-send]').onclick = () => enviaPedido ? $('.pide').requestSubmit() : whatsapp('Hola, quiero pedir:\n' + enPedido().map(p => `${pedido[p.id]} x ${p.nombre}`).join('\n'), $('.cart-f .msg'));
$('.pide').onsubmit = e => { e.preventDefault(); enviaPedido?.(Object.fromEntries(new FormData(e.target))); };
$('.pide').onchange = () => { const d = $('[name=modo]:checked').value === 'domicilio'; $('.pide .dir').hidden = !d; $('[name=dir]').required = d; };
const hoy = new Date(); $('[name=dia]').min = new Date(hoy - hoy.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
$('[data-book]').onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); if (enviaReserva) return enviaReserva(Object.fromEntries(d), e.target); whatsapp(`Hola, quiero reservar mesa.\nNombre: ${d.get('nombre')}\nTeléfono: ${d.get('tel')}\nPersonas: ${d.get('personas')}\nDía: ${d.get('dia')}\nHora: ${d.get('hora')}`, $('.msg', e.target)); };
$('[data-join]').onsubmit = e => { e.preventDefault(); whatsapp(`Hola, soy ${new FormData(e.target).get('nombre')} y quiero recibir las ofertas.`, $('.msg', e.target)); };
pintaPedido();
