/* ===== TEXTOS LEGALES, COOKIES Y ESTADÍSTICAS ===== */
/* DATOS DEL TITULAR: la ley obliga a ponerlos. Lo que esté vacío no sale. */
const TITULAR = { nombre: '', nif: '', direccion: '', email: '' };
/* Google Analytics: pon aquí tu ID (G-XXXXXXXXXX). Vacío = sin estadísticas. Solo se carga si la persona acepta. */
const GA4 = '';
const LEGAL = (() => {
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const wa = () => typeof NEGOCIO !== 'undefined' && NEGOCIO.whatsapp ? '+' + NEGOCIO.whatsapp : '';
  const quien = () => `<ul>${[['Titular', TITULAR.nombre || 'Man.hu'], ['NIF', TITULAR.nif], ['Dirección', TITULAR.direccion], ['Correo', TITULAR.email], ['WhatsApp', wa()]].filter(x => x[1]).map(([a, b]) => `<li><b>${a}:</b> ${e(b)}</li>`).join('')}</ul>`;
  const fecha = '<p><small>Última actualización: 23 de diciembre de 2026</small></p>';
  return {
    privacidad: () => `<h1>Política de privacidad</h1>${fecha}
      <h2>Quién trata tus datos</h2>${quien()}
      <h2>Qué datos pedimos y para qué</h2><ul>
      <li><b>Para tu pedido:</b> nombre, teléfono, dirección, lo que pides, la forma de pago y las notas que escribas. Los usamos para prepararlo, llevártelo y avisarte.</li>
      <li><b>Si creas una cuenta:</b> nombre, teléfono, correo y contraseña cifrada, para guardar tus datos y que veas tus pedidos.</li>
      <li><b>Si te apuntas a las novedades:</b> solo tu nombre.</li></ul>
      <p>No pedimos datos de tarjetas ni de tu banco: se paga en persona.</p>
      <h2>Por qué podemos usarlos</h2><p>Los del pedido, porque hacen falta para servirte lo que has pedido. Los de la cuenta y las novedades, porque tú nos los das; puedes pedir que los borremos cuando quieras.</p>
      <h2>Cuánto tiempo los guardamos</h2><p>El tiempo necesario para atender tu pedido y, después, el que nos exija la ley, por ejemplo para las facturas. La cuenta y las novedades, hasta que nos pidas borrarlas.</p>
      <h2>Quién más puede verlos</h2><p>No vendemos tus datos. Solo pasan por los servicios que necesitamos para funcionar: el que aloja la web y WhatsApp, si el pedido se envía por ahí. Algunos pueden tratar datos fuera de la Unión Europea, con las garantías que marca la ley.</p>
      <h2>Tus derechos</h2><p>Puedes pedirnos ver, corregir o borrar tus datos, limitar su uso, oponerte o llevártelos a otro sitio. Escríbenos por los medios de contacto de arriba. Si crees que no lo hemos hecho bien, puedes reclamar en la Agencia Española de Protección de Datos: <a href="https://www.aepd.es" target="_blank" rel="noopener">www.aepd.es</a>.</p>`,
    terminos: () => `<h1>Términos y condiciones</h1>${fecha}
      <h2>Quiénes somos</h2>${quien()}
      <h2>Cómo se hace un pedido</h2><p>Eliges en la carta, pones tus datos, eliges cómo quieres pagar y lo envías. Antes de enviarlo ves lo que has pedido, la dirección y el total, y puedes volver atrás para corregirlo. El pedido queda hecho cuando lo recibimos.</p>
      <h2>Precios y pago</h2><p>Los precios están en euros y son finales, con los impuestos incluidos. En la web no se cobra nada: pagas en persona al recibir el pedido, en efectivo, con Bizum o por transferencia, según lo que esté disponible.</p>
      <h2>Entrega</h2><p>Solo servimos a domicilio, en la dirección que nos des. Si no llegamos a tu zona o no podemos preparar tu pedido, te avisaremos y no tendrás que pagar nada.</p>
      <h2>Alergias</h2><p>Si tienes alguna alergia o intolerancia, pregúntanos <b>antes de pedir</b> y te diremos qué alérgenos lleva cada plato. Los platos pueden llevar gluten, huevo y lácteos, entre otros.</p>
      <h2>Cambios y cancelaciones</h2><p>Si quieres cambiar o cancelar tu pedido, avísanos lo antes posible, antes de que empecemos a prepararlo. Al ser comida que se estropea pronto, la ley no da los 14 días de devolución. Si algo llega mal o falta, escríbenos y lo solucionamos.</p>
      <h2>Fotos, logo y textos</h2><p>El logo, las fotos, los dibujos y los textos de esta web no se pueden copiar ni usar sin permiso. Las fotos son orientativas: el plato puede variar un poco.</p>
      <h2>Ley aplicable</h2><p>Se aplica la ley española. Si eres consumidor, puedes acudir a los juzgados de donde vives y pedir hojas de reclamaciones.</p>`,
    cookies: () => `<h1>Cookies</h1>${fecha}
      <p>Esta web no usa cookies de publicidad.</p>
      <h2>Lo que se guarda en tu dispositivo</h2><p>Es necesario para que la web funcione y no sirve para seguirte:</p><ul><li>Lo que tienes en la cesta.</li><li>Tu nombre, si te apuntas a las novedades, y cuáles has visto.</li><li>Tu sesión, si has creado una cuenta.</li><li>Lo que elegiste en el aviso de cookies.</li></ul>
      <h2>Estadísticas</h2><p>${GA4 ? 'Usamos Google Analytics para saber cuánta gente entra y qué mira. Solo se activa si lo aceptas. Crea las cookies _ga, que duran hasta 2 años.' : 'Ahora mismo no usamos ningún servicio de estadísticas.'}</p>
      <h2>Cómo borrarlo</h2><p>Puedes borrarlo todo desde los ajustes de tu navegador, en los datos de sitios web.</p>${GA4 ? '<p><button type="button" class="btn green" data-galleta="cambia">Cambiar lo que elegí</button></p>' : ''}`,
  };
})();
/* páginas sueltas: privacidad.html, terminos.html y cookies.html */
if (document.body.dataset.pagina) document.querySelector('.lg-c').innerHTML = LEGAL[document.body.dataset.pagina]();
else {
  const caja = $('.legal'), aviso = $('.galleta'); $('[data-ano]').textContent = new Date().getFullYear();
  const elige = v => { try { localStorage.setItem('mh-cookies', v); } catch {} };
  const dicho = () => { try { return localStorage.getItem('mh-cookies'); } catch { return null; } };
  const mide = () => {
    if (!GA4 || window.claude || dicho() !== 'si' || window.gtag) return;
    window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', GA4);
    document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + GA4 }));
  };
  const pregunta = () => {
    const link = '<a href="cookies.html" data-legal="cookies">Más información</a>';
    aviso.innerHTML = GA4 ? `<p>¿Nos dejas usar cookies de estadísticas, para saber qué se mira más en la web? ${link}</p><div><button class="btn green" data-galleta="no">Rechazar</button><button class="btn green" data-galleta="si">Aceptar</button></div>`
      : `<p>Esta web solo guarda lo necesario para que funcione tu pedido. Sin publicidad ni seguimiento. ${link}</p><div><button class="btn green" data-galleta="ok">Entendido</button></div>`;
    aviso.hidden = false;
  };
  document.addEventListener('click', e => {
    const l = e.target.closest('[data-legal]'), g = e.target.closest('[data-galleta]');
    if (l) { e.preventDefault(); $('.lg-c', caja).innerHTML = LEGAL[l.dataset.legal](); const t = $('.lg-c h1', caja); $('.lg-h h2', caja).textContent = t.textContent; t.remove(); if (!caja.open) caja.showModal(); $('.lg-c', caja).scrollTop = 0; }
    if (g) { const v = g.dataset.galleta; if (v === 'cambia') { caja.close(); return pregunta(); } const antes = dicho(); elige(v); aviso.hidden = true; if (v === 'no' && antes === 'si') location.reload(); mide(); }
    if (e.target === caja || e.target.closest('[data-lg-cierra]')) caja.close();
  });
  mide();
  const falta = () => { const d = dicho(); if (GA4 ? d !== 'si' && d !== 'no' : !d) pregunta(); };
  document.documentElement.classList.contains('cargando') ? addEventListener('cargada', () => setTimeout(falta, 1200)) : falta();
}
