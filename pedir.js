/* ===== FINALIZAR PEDIDO: datos, forma de pago y confirmación ===== */
/* El panel puede cambiar estos valores. El pago siempre es en persona. */
const COBRO = { efectivo: true, bizum: true, transferencia: true };
const PAGOS = {
  efectivo: { n: 'Efectivo', d: 'En mano, en persona', c: '#2c8237', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><rect x="8" y="3" width="36" height="20" rx="3" fill="#fff" opacity=".45"/><rect x="4" y="8" width="36" height="20" rx="3" fill="#fff"/><circle cx="22" cy="18" r="6" fill="#2c8237"/><text x="22" y="21.6" text-anchor="middle" font-size="10" font-weight="700" font-family="Barlow,sans-serif" fill="#fff">€</text><circle cx="10" cy="18" r="1.6" fill="#2c8237"/><circle cx="34" cy="18" r="1.6" fill="#2c8237"/></svg>' },
  bizum: { n: 'Bizum', d: 'Con el móvil, en persona', c: '#05b8c8', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><text x="24" y="21.5" text-anchor="middle" font-size="17" font-weight="800" font-style="italic" letter-spacing="-.6" font-family="Barlow,Arial,sans-serif" fill="#fff">bizum</text></svg>' },
  transferencia: { n: 'Transferencia', d: 'Desde tu banco, en persona', c: '#1f4fa3', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><path fill="#fff" d="M24 2 9 10v3h30v-3zM12 15h4v9h-4zM22 15h4v9h-4zM32 15h4v9h-4zM9 26h30v4H9z"/></svg>' },
};
const WA = '<svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
const CASA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg>';
const logoPago = k => PAGOS[k] ? `<span class="pg-logo" style="--c:${PAGOS[k].c}">${PAGOS[k].i}</span>` : '';
/* la dirección separada, dato a dato; la usan esta pantalla y el panel */
const filasDir = d => [['Calle', d.calle], ['Piso', d.piso], ['Código postal', d.cp], ['Ciudad', d.ciudad], ['Indicaciones', d.indica]];
const filasHtml = l => l.filter(([, v]) => v).map(([t, v]) => `<dt>${t}</dt><dd>${esc(v)}</dd>`).join('');
const dirTexto = f => `${f.calle}${f.piso ? ', ' + f.piso : ''}, ${f.cp} ${f.ciudad}${f.indica ? ` (${f.indica})` : ''}`;
{
const pg = $('.pago'), form = $('#pago-f'); let paso = 1, codigo = '';
const datosF = () => Object.fromEntries(Object.entries(Object.fromEntries(new FormData(form))).map(([k, v]) => [k, String(v).trim()]));
const suma = () => enPedido().reduce((s, p) => s + (p.precio || 0) * pedido[p.id], 0);
const err = t => $('.pg-err', pg).textContent = t;

function formas() {
  const antes = $('[name=pago]:checked', form)?.value, l = Object.keys(PAGOS).filter(k => COBRO[k]), cual = l.includes(antes) ? antes : '';
  $('.pg-formas', form).innerHTML = l.map(k => `<label class="pg-op"><input type="radio" name="pago" value="${k}" ${k === cual ? 'checked' : ''}>${logoPago(k)}<span><b>${PAGOS[k].n}</b><small>${PAGOS[k].d}</small></span><i></i></label>`).join('');
}
function resumen() {
  $('.pg-res', pg).innerHTML = `<h3>Tu pedido</h3><ul>${enPedido().map(p => `<li>${mini(p)}<span>${esc(p.nombre)}<small>${pedido[p.id]} x ${precio(p)}</small></span><b>${eur((p.precio || 0) * pedido[p.id])}</b></li>`).join('')}</ul><p class="pg-total"><span>Total</span><b>${eur(suma())}</b></p><p class="pg-modo">Te lo llevamos a casa</p>`;
}
function ve(n) {
  paso = n; pg.dataset.paso = n; err('');
  $$('[data-paso-n]', pg).forEach(s => s.hidden = +s.dataset.pasoN !== n);
  $$('.pg-pasos li', pg).forEach((l, i) => { l.classList.toggle('hecho', i + 1 < n || n === 3); l.toggleAttribute('aria-current', i + 1 === n); });
  $('.pg-pie', pg).hidden = n === 3; $('[data-pg-atras]', pg).textContent = n === 1 ? 'Volver al carrito' : 'Atrás';
  confirmar();
  $('.pg-cuerpo', pg).scrollTop = 0;
}
/* tarjeta que sale al elegir la forma de pago */
const COMO = { efectivo: 'en efectivo', bizum: 'con Bizum', transferencia: 'por transferencia' };
function armaPedido() {
  const f = datosF();
  return { c: codigo, t: Date.now(), estado: 'nuevo', items: enPedido().map(p => ({ id: p.id, n: p.nombre, q: pedido[p.id], e: p.precio })), total: Math.round(suma() * 100) / 100, nombre: f.nombre.slice(0, 60), tel: f.tel.slice(0, 20), modo: 'domicilio', dir: dirTexto(f).slice(0, 300), partes: { calle: f.calle, piso: f.piso, cp: f.cp, ciudad: f.ciudad, indica: f.indica }, nota: (f.nota || '').slice(0, 200), pago: f.pago, pagado: false };
}
const listaP = o => `<ul class="pg-lis">${o.items.map(i => { const p = PLATOS.find(p => p.id === i.id); return `<li>${p ? mini(p) : ''}<span><b>${i.q} x ${esc(i.n)}</b><small>${eur(i.e)} por unidad</small></span><b>${eur(i.q * i.e)}</b></li>`; }).join('')}<li><b>Total</b><b>${eur(o.total)}</b></li></ul>`;
function confirmar() {
  const caja = $('.pg-conf', form), si = paso === 2;
  caja.hidden = !si; $('[data-pg-sigue]', pg).textContent = paso === 1 ? 'Elegir forma de pago' : 'Pedir y pagar al recibir';
  if (!si) return; const o = armaPedido();
  caja.innerHTML = `<h3>${CASA}Te lo llevamos a casa</h3><dl class="pg-datos">${filasHtml([['Nombre', o.nombre], ['Teléfono', o.tel], ...filasDir(o.partes), ['Nota', o.nota]])}</dl>${listaP(o)}${o.pago ? `<div class="pg-elige">${logoPago(o.pago)}<p>${comoPagar(o)}</p></div>` : '<p class="pg-nota">Elige arriba cómo quieres pagar.</p>'}`;
}
window.abrePago = () => {
  if (!enPedido().length || !abierto) return;
  if (enPedido().some(p => p.precio == null)) return $('.cart-f .msg').textContent = 'Hay platos sin precio. Quítalos para poder pedir.';
  /* si un envío falló se repite con el mismo código, para que no entre dos veces */
  codigo ||= 'MH-' + [...crypto.getRandomValues(new Uint8Array(5))].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 32]).join('');
  formas(); resumen(); ve(1); dlg.close(); pg.showModal();
};
window.refrescaPago = () => { if (!pg.open || paso === 3 || P_enviando) return; if (!enPedido().length || !abierto) { pg.close(); return toast(abierto ? 'Lo que habías elegido se ha agotado' : 'Los pedidos están cerrados ahora'); } formas(); resumen(); confirmar(); };
let P_enviando = false;

/* solo si la web no puede guardar el pedido (copia sin panel): se manda por WhatsApp a mano.
   texto por bloques, con los títulos en negrita */
const limpiaWa = s => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const mensaje = o => {
  const d = o.partes, linea = (t, v) => limpiaWa(v) && `• ${t}: ${limpiaWa(v)}`, bloque = (...l) => l.filter(Boolean).join('\n');
  return [
    bloque('🆕 *PEDIDO · MAN.HU*', `📋 Código: ${o.c}`),
    bloque('🍔 *PEDIDO*', ...o.items.map(i => `• ${i.q} × ${limpiaWa(i.n)} — ${eur(i.q * i.e)}`), `💰 *TOTAL: ${eur(o.total)}*`),
    bloque('👤 *CLIENTE*', `• ${limpiaWa(o.nombre)} · ${limpiaWa(o.tel)}`),
    bloque('📍 *DIRECCIÓN*', ...filasDir(d).map(([t, v]) => linea(t, v))),
    bloque('💳 *PAGO*', `• ${PAGOS[o.pago].n} al recibir`),
    limpiaWa(o.nota) && bloque('📝 *NOTA*', `• ${limpiaWa(o.nota)}`),
    '━━━━━━━━━━━━━━━━━━',
  ].filter(Boolean).join('\n\n');
};
const enlaceWa = o => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(mensaje(o))}`;
function comoPagar(o) {
  return `Pagas <b>${eur(o.total)}</b> ${COMO[o.pago]} en persona, al recibir el pedido.`;
}
function listo(o, guardado) {
  $('.pg-fin', pg).innerHTML = `<svg class="pg-ok" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><path pathLength="1" d="M18 31l8 8 16-18"/></svg>
    <h2 tabindex="-1">${guardado ? '¡Pedido recibido!' : 'Falta un paso'}</h2><p>${guardado ? `Gracias, ${esc(o.nombre)}. Te lo llevamos a casa.` : 'Pídelo por WhatsApp para que nos llegue.'}<br>Tu código es <b class="sel">${o.c}</b>.</p>
    ${listaP(o)}<div class="pg-como">${logoPago(o.pago)}<p>${comoPagar(o)}</p></div>
    ${guardado ? '' : `<a class="btn pg-wa" target="_blank" rel="noopener" href="${esc(enlaceWa(o))}">${WA}Pedir por WhatsApp</a><p class="pg-nota">Se abre WhatsApp con tu pedido ya escrito. Solo tienes que darle a enviar.</p>`}<button type="button" class="pg-link" data-pg-cierra>Volver a la web</button>`;
  ve(3); $('.pg-fin h2', pg).focus({ preventScroll: true });
}
async function confirma() {
  let o = armaPedido(); const b = $('[data-pg-sigue]', pg), guardado = !!enviaPedido;
  P_enviando = b.disabled = true; b.textContent = 'Enviando...';
  try {
    if (guardado) o = await Promise.race([enviaPedido(o), new Promise((_, no) => setTimeout(no, 25000))]);
    codigo = ''; pedido = {}; pintaPedido(); $('[name=nota]', form).value = ''; $('[name=pago]:checked', form).checked = false; listo(o, guardado);
  } catch { ve(2); err('No se ha podido enviar el pedido. Revisa tu conexión y prueba otra vez.'); }
  P_enviando = b.disabled = false;
}
form.onsubmit = e => {
  e.preventDefault(); if (P_enviando || form.elements.web.value) return; /* casilla trampa: solo la rellenan los robots */
  if (paso === 2) {
    if (!datosF().pago) return err('Elige cómo quieres pagar.');
    return enviaPedido || NEGOCIO.whatsapp ? confirma() : err('Aún no se puede enviar: falta poner el número de WhatsApp del local.');
  }
  const mal = $$('[data-paso-n="1"] input', form).find(i => !i.disabled && !i.checkValidity()); if (mal) return mal.reportValidity();
  if ($$('[data-paso-n="1"] [required]', form).some(i => !i.disabled && !i.value.trim())) return err('Rellena los datos que faltan.');
  const tf = datosF().tel.replace(/\D/g, '').length; if (tf < 9 || tf > 15) { $('#p-tel').focus(); return err('Revisa el teléfono: tiene que tener 9 cifras.'); }
  ve(2);
};
form.onchange = e => { if (e.target.name === 'pago') { err(''); confirmar(); $('.pg-conf', form).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
pg.addEventListener('click', e => {
  if (e.target.closest('[data-pg-cierra]')) pg.close();
  if (e.target.closest('[data-pg-atras]')) { if (paso === 1) { pg.close(); dlg.showModal(); } else ve(1); }
});
pg.addEventListener('cancel', e => { if (P_enviando) e.preventDefault(); });
}
