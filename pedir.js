/* ===== FINALIZAR PEDIDO: datos, forma de pago y confirmación ===== */
/* El panel puede cambiar estos valores. El pago siempre es en persona o por fuera de la web. */
const COBRO = { efectivo: true, bizum: true, transferencia: true, telBizum: '', iban: '', titular: '', avisoWa: true };
const PAGOS = {
  efectivo: { n: 'Efectivo', d: 'Pagas en mano', c: '#2c8237', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><rect x="8" y="3" width="36" height="20" rx="3" fill="#fff" opacity=".45"/><rect x="4" y="8" width="36" height="20" rx="3" fill="#fff"/><circle cx="22" cy="18" r="6" fill="#2c8237"/><text x="22" y="21.6" text-anchor="middle" font-size="10" font-weight="700" font-family="Barlow,sans-serif" fill="#fff">€</text><circle cx="10" cy="18" r="1.6" fill="#2c8237"/><circle cx="34" cy="18" r="1.6" fill="#2c8237"/></svg>' },
  bizum: { n: 'Bizum', d: 'Desde el móvil, al momento', c: '#05b8c8', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><text x="24" y="21.5" text-anchor="middle" font-size="17" font-weight="800" font-style="italic" letter-spacing="-.6" font-family="Barlow,Arial,sans-serif" fill="#fff">bizum</text></svg>' },
  transferencia: { n: 'Transferencia', d: 'A la cuenta del local', c: '#1f4fa3', i: '<svg viewBox="0 0 48 32" aria-hidden="true"><path fill="#fff" d="M24 2 9 10v3h30v-3zM12 15h4v9h-4zM22 15h4v9h-4zM32 15h4v9h-4zM9 26h30v4H9z"/></svg>' },
};
const logoPago = k => PAGOS[k] ? `<span class="pg-logo" style="--c:${PAGOS[k].c}">${PAGOS[k].i}</span>` : '';
const dirTexto = f => `${f.calle}${f.piso ? ', ' + f.piso : ''}, ${f.cp} ${f.ciudad}${f.indica ? ` (${f.indica})` : ''}`;
{
const pg = $('.pago'), form = $('#pago-f'); let paso = 1;
const datosF = () => Object.fromEntries(Object.entries(Object.fromEntries(new FormData(form))).map(([k, v]) => [k, String(v).trim()]));
const suma = () => enPedido().reduce((s, p) => s + (p.precio || 0) * pedido[p.id], 0);
const aDom = () => $('[name=modo]:checked', form).value === 'domicilio';
const err = t => $('.pg-err', pg).textContent = t;

function modo() { const d = aDom(); $('.pg-dir', form).hidden = !d; $$('.pg-dir input', form).forEach(i => i.disabled = !d); resumen(); }
function formas() {
  const antes = $('[name=pago]:checked', form)?.value, l = Object.keys(PAGOS).filter(k => COBRO[k]), cual = l.includes(antes) ? antes : '';
  $('.pg-formas', form).innerHTML = l.map(k => `<label class="pg-op"><input type="radio" name="pago" value="${k}" ${k === cual ? 'checked' : ''}>${logoPago(k)}<span><b>${PAGOS[k].n}</b><small>${PAGOS[k].d}</small></span><i></i></label>`).join('');
}
function resumen() {
  $('.pg-res', pg).innerHTML = `<h3>Tu pedido</h3><ul>${enPedido().map(p => `<li><img src="${foto(p)}" alt="" class="${p.foto ? 'ph' : ''}"><span>${esc(p.nombre)}<small>${pedido[p.id]} x ${precio(p)}</small></span><b>${eur((p.precio || 0) * pedido[p.id])}</b></li>`).join('')}</ul><p class="pg-total"><span>Total</span><b>${eur(suma())}</b></p><p class="pg-modo">${aDom() ? 'Te lo llevamos a casa' : 'Lo recoges en el local'}</p>`;
}
function ve(n) {
  paso = n; pg.dataset.paso = n; err('');
  $$('[data-paso-n]', pg).forEach(s => s.hidden = +s.dataset.pasoN !== n);
  $$('.pg-pasos li', pg).forEach((l, i) => { l.classList.toggle('hecho', i + 1 < n || n === 3); l.toggleAttribute('aria-current', i + 1 === n); });
  $('.pg-pie', pg).hidden = n === 3; $('[data-pg-atras]', pg).textContent = n === 1 ? 'Volver al carrito' : 'Atrás';
  $('[data-pg-sigue]', pg).textContent = n === 1 ? 'Elegir forma de pago' : `Confirmar pedido · ${eur(suma())}`;
  $('.pg-cuerpo', pg).scrollTop = 0;
}
window.abrePago = () => {
  if (!enPedido().length || !abierto) return;
  if (enPedido().some(p => p.precio == null)) return $('.cart-f .msg').textContent = 'Hay platos sin precio. Quítalos para poder pedir.';
  formas(); modo(); ve(1); dlg.close(); pg.showModal();
};
window.refrescaPago = () => { if (!pg.open || paso === 3 || P_enviando) return; if (!enPedido().length || !abierto) { pg.close(); return toast(abierto ? 'Lo que habías elegido se ha agotado' : 'Los pedidos están cerrados ahora'); } formas(); resumen(); $('[data-pg-sigue]', pg).textContent = paso === 1 ? 'Elegir forma de pago' : `Confirmar pedido · ${eur(suma())}`; };
let P_enviando = false;

const mensaje = (o, prueba) => `${prueba ? '[PRUEBA] ' : ''}Pedido ${o.c} en Man.hu\n\n${o.items.map(i => `${i.q} x ${i.n}`).join('\n')}\nTotal: ${eur(o.total)}\n\nNombre: ${o.nombre}\nTeléfono: ${o.tel}\n${o.modo === 'domicilio' ? 'A domicilio: ' + o.dir : 'Lo recojo en el local'}\nPago: ${PAGOS[o.pago].n}${o.nota ? '\nNota: ' + o.nota : ''}`;
function comoPagar(o) {
  if (o.pago === 'bizum') return COBRO.telBizum ? `Haz un Bizum de <b>${eur(o.total)}</b> al <b class="sel">${esc(COBRO.telBizum).replace(/ /g, '&nbsp;')}</b> y pon <b class="sel">${o.c}</b> en el concepto. También puedes hacerlo al ${o.modo === 'domicilio' ? 'recibirlo' : 'recogerlo'}.` : `Pagas <b>${eur(o.total)}</b> con Bizum al ${o.modo === 'domicilio' ? 'recibir' : 'recoger'} el pedido.`;
  if (o.pago === 'transferencia') return COBRO.iban ? `Haz una transferencia de <b>${eur(o.total)}</b> a <b class="sel">${esc(COBRO.iban)}</b>${COBRO.titular ? `, a nombre de <b>${esc(COBRO.titular)}</b>` : ''}. En el concepto pon <b class="sel">${o.c}</b>.` : `Pagas <b>${eur(o.total)}</b> por transferencia. El local te dará el número de cuenta.`;
  return `Pagas <b>${eur(o.total)}</b> en efectivo al ${o.modo === 'domicilio' ? 'recibir' : 'recoger'} el pedido.`;
}
function listo(o, guardado) {
  const wa = NEGOCIO.whatsapp && (COBRO.avisoWa || !guardado) ? `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(mensaje(o, o.prueba))}` : '';
  $('.pg-fin', pg).innerHTML = `<svg class="pg-ok" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><path pathLength="1" d="M18 31l8 8 16-18"/></svg>
    <h2 tabindex="-1">${guardado ? '¡Pedido recibido!' : 'Ya casi está'}</h2><p>${guardado ? `Gracias, ${esc(o.nombre)}. Tu código es <b class="sel">${o.c}</b>.` : 'Envía el pedido por WhatsApp para que nos llegue.'}</p>
    <div class="pg-como">${logoPago(o.pago)}<p>${comoPagar(o)}</p></div>
    ${wa ? `<a class="btn green" target="_blank" rel="noopener" href="${wa}">Enviar por WhatsApp al local</a>` : ''}<button type="button" class="pg-link" data-pg-cierra>Volver a la web</button>`;
  ve(3); $('.pg-fin h2', pg).focus();
}
async function confirma() {
  if (P_enviando) return; const f = datosF(); if (!f.pago) return err('Elige cómo quieres pagar.');
  if (!enviaPedido && !NEGOCIO.whatsapp) return err('Aún no se puede enviar: falta poner el número de WhatsApp del local.');
  const items = enPedido().map(p => ({ id: p.id, n: p.nombre, q: pedido[p.id], e: p.precio }));
  let o = { c: 'MH-' + [...crypto.getRandomValues(new Uint8Array(5))].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 32]).join(''), t: Date.now(), estado: 'nuevo', items, total: Math.round(suma() * 100) / 100, nombre: f.nombre.slice(0, 60), tel: f.tel.slice(0, 20), modo: f.modo, dir: f.modo === 'domicilio' ? dirTexto(f).slice(0, 300) : '', nota: (f.nota || '').slice(0, 200), pago: f.pago, pagado: false };
  const b = $('[data-pg-sigue]', pg); P_enviando = b.disabled = true; b.textContent = 'Enviando...';
  try {
    const guardado = !!enviaPedido; if (guardado) o = await enviaPedido(o);
    pedido = {}; pintaPedido(); $('[name=nota]', form).value = ''; listo(o, guardado);
  } catch { ve(2); err('No se ha podido enviar el pedido. Prueba otra vez.'); }
  P_enviando = b.disabled = false;
}
form.onsubmit = e => {
  e.preventDefault(); if (paso === 2) return confirma();
  const mal = $$('[data-paso-n="1"] input', form).find(i => !i.disabled && !i.checkValidity()); if (mal) return mal.reportValidity();
  if ($$('[data-paso-n="1"] [required]', form).some(i => !i.disabled && !i.value.trim())) return err('Rellena los datos que faltan.');
  ve(2);
};
form.onchange = e => { if (e.target.name === 'modo') modo(); if (e.target.name === 'pago') err(''); };
pg.addEventListener('click', e => {
  if (e.target.closest('[data-pg-cierra]')) pg.close();
  if (e.target.closest('[data-pg-atras]')) { if (paso === 1) { pg.close(); dlg.showModal(); } else ve(1); }
});
pg.addEventListener('cancel', e => { if (P_enviando) e.preventDefault(); });
modo();
}
