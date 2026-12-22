/* ===== PANEL DE MAN.HU =====
   Solo funciona donde hay base de datos (la copia privada de Claude). En una web normal
   `claude` no existe: el botón Panel no sale y los pedidos van por WhatsApp. */
{
const P = { tab: 'inicio', est: 'todos', q: '', viejo: false };
let db, user, yo, dueno = false, admin = false, assets, bajar, permitido = false;
let cfg = {}, prods = {}, datos = {}, acceso = [], cuentaD = null, sesion = '', clave = null, claveLista = false, vistos = null, fallos = 0;
const box = $('#panel'), hoja = Object.assign(document.createElement('dialog'), { className: 'pn-hoja' }); document.body.append(hoja);

/* ---------- utilidades ---------- */
const I = {
  inicio: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', pedidos: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2', reservas: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  carta: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', clientes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5a6 6 0 0 1 3 5.5',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', salir: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', mas: 'M12 5v14M5 12h14', correo: 'M4 6h16v12H4zM4 7l8 6 8-6',
  escudo: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', tarjeta: 'M3 6h18v12H3zM3 10h18', ok: 'M5 12l5 5 9-10', tienda: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6', prueba: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const pill = (t, c = '') => `<span class="pn-pill ${c}">${esc(t)}</span>`;
const dia = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const hora = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const deHoy = t => new Date(t).toDateString() === new Date().toDateString();
const delMes = t => { const a = new Date(t), b = new Date(); return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear(); };
const fechaTxt = f => { const [y, m, d] = String(f).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) : esc(f); };
const codigo = () => 'MH-' + [...crypto.getRandomValues(new Uint8Array(5))].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 32]).join('');
const guarda = async (ruta, x) => { const r = db.doc(ruta); return (await r.get()).exists ? r.update(x) : r.set(x); };
const lee = s => s.exists ? s.data() : null;
const corta = (t, n) => String(t ?? '').trim().slice(0, n);
const esCorreo = t => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t || '');
const waCliente = tel => { let n = String(tel || '').replace(/\D/g, ''); if (n.length === 9) n = '34' + n; return n.length > 9 ? n : ''; };

/* ---------- pedidos y reservas ----------
   orders/<cliente> guarda { p: {codigo: pedido}, r: {codigo: reserva} }. null = borrado. */
const junta = k => Object.entries(datos).flatMap(([doc, d]) => Object.entries(d[k] || {}).filter(([, v]) => v && v.t).map(([c, v]) => ({ ...v, c, doc }))).sort((a, b) => b.t - a.t);
const pedidos = () => junta('p'), reservas = () => junta('r');
const buscaP = c => pedidos().find(o => o.c === c);
const EST = { nuevo: 'Nuevo', cocina: 'En cocina', reparto: 'Repartiendo', entregado: 'Entregado', cancelado: 'Cancelado' };
const est = o => o.estado === 'reparto' && o.modo !== 'domicilio' ? 'Listo para recoger' : EST[o.estado] || 'Nuevo';
const COL = { nuevo: 'rojo', cocina: 'ama', reparto: 'azul', entregado: 'ver', cancelado: 'gris', nueva: 'rojo', confirmada: 'ver', rechazada: 'gris' };
const SIG = { nuevo: ['cocina', 'Pasar a cocina'], cocina: ['reparto', ''], reparto: ['entregado', 'Marcar entregado'] };
const sigTxt = o => o.estado === 'cocina' ? (o.modo === 'domicilio' ? 'Sale a repartir' : 'Listo para recoger') : SIG[o.estado]?.[1];
const enPruebas = () => admin && cfg.pruebas !== false;
const vende = o => !o.prueba && o.estado !== 'cancelado';
const cambia = (o, k, x) => db.doc('orders/' + o.doc).update({ [k]: { [o.c]: x } });
async function cuenta(o, signo) {
  for (const i of o.items) {
    const p = PLATOS.find(p => p.id === i.id); if (!p || (signo > 0 && p.limite == null)) continue;
    const s = lee(await db.doc('stock/' + i.id).get()); await guarda('stock/' + i.id, { v: Math.max(0, (s?.v || 0) + signo * i.q) });
  }
}
async function estado(o, e) {
  if (e === 'cancelado' && o.cuenta) await cuenta(o, -1);
  await cambia(o, 'p', { estado: e, ...(e === 'entregado' && o.pago === 'efectivo' ? { pagado: true } : {}), ...(e === 'cancelado' ? { cuenta: false } : {}), h: { [e]: Date.now() } });
}

enviarDesdeLaWeb();
function enviarDesdeLaWeb() {
  // se activan cuando la base de datos está lista
  P.pide = async x => {
    const l = enPedido(), prueba = enPruebas(), { c, ...resto } = x, o = { ...resto, email: sesion, prueba, cuenta: false };
    P.enviando = true;
    try {
      await guarda('orders/' + yo, { p: { [c]: o } });
      if (!prueba && l.some(p => p.limite != null)) try { await cuenta({ ...o, items: o.items.filter(i => l.find(p => p.id === i.id)?.limite != null) }, 1); await cambia({ c, doc: yo }, 'p', { cuenta: true }); } catch {}
      if (sesion && o.modo === 'domicilio') { const g = Object.fromEntries(['calle', 'piso', 'cp', 'ciudad'].map(k => [k, corta($('#p-' + k).value, 110)])); db.doc(`data/users/${yo}/cuenta`).update(g).catch(() => {}); }
      return { ...o, c };
    } finally { P.enviando = false; }
  };
  P.reserva = async (f, form) => {
    const msg = $('.msg', form), b = $('.btn', form); b.disabled = true;
    try {
      await guarda('orders/' + yo, { r: { [codigo()]: { t: Date.now(), estado: 'nueva', nombre: corta(f.nombre, 60), tel: corta(f.tel, 20), personas: corta(f.personas, 10), dia: corta(f.dia, 10), hora: corta(f.hora, 5), prueba: enPruebas() } } });
      form.reset(); msg.textContent = 'Reserva enviada. Te la confirmamos por teléfono o WhatsApp.';
    } catch { msg.textContent = 'No se ha podido enviar la reserva. Prueba otra vez.'; }
    b.disabled = false;
  };
}

/* ---------- la web toma los datos del panel ---------- */
let huella = '';
function aplica() {
  const l = BASE.map((p, i) => ({ orden: i, ...p, ...(prods[p.id] || {}) }));
  for (const [id, p] of Object.entries(prods)) if (!BASE.some(b => b.id === id)) l.push({ orden: 50, tipo: 'otro', nombre: 'Plato', precio: null, txt: '', ...p, id });
  PLATOS.splice(0, PLATOS.length, ...l.filter(p => !p.borrado).sort((a, b) => a.orden - b.orden));
  for (const k of ['whatsapp', 'horario']) if (cfg[k]) NEGOCIO[k] = cfg[k]; else NEGOCIO[k] = P.base[k];
  for (const k of Object.keys(PAGOS)) COBRO[k] = cfg.pagos?.[k] !== false;
  Object.assign(COBRO, { telBizum: cfg.telBizum || '', iban: cfg.iban || '', titular: cfg.titular || '', avisoWa: cfg.wa !== false });
  abierto = cfg.abierto !== false;
  const h = JSON.stringify([PLATOS, vendidas]);
  if (h !== huella) { huella = h; pintaCarta(); $$('[data-emps] .rv').forEach(e => e.classList.add('in')); llenaPlatos(fichas()); }
  pintaNegocio(); if (!P.enviando) { pintaPedido(); refrescaPago(); }
  refresca();
}
P.base = { ...NEGOCIO };

/* ---------- aviso de pedido nuevo ---------- */
let ac;
function pita() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); [[880, 0], [1320, .18]].forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.2, ac.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d + .35); o.connect(g).connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .4); }); } catch {} }
function mira() {
  const t = [...pedidos(), ...reservas()], ids = new Set(t.map(x => x.c));
  if (vistos && cfg.aviso !== false) { const n = t.find(x => !vistos.has(x.c)); if (n && visible()) { pita(); toast(n.items ? `Pedido nuevo: ${n.c}, ${eur(n.total)}` : `Reserva nueva: ${n.nombre}`); } }
  vistos = ids;
}

/* ---------- contraseña del panel ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function cifra(t, sal) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(t), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 200000 }, k, 256)); }
let pase = ''; try { pase = sessionStorage.getItem('pn-pase') || ''; } catch {}
const daPase = v => { pase = v; try { sessionStorage.setItem('pn-pase', v); } catch {} };
const cerrado = () => clave && pase !== clave.h.slice(0, 20);

/* ---------- pantallas ---------- */
const TABS = [['inicio', 'Inicio'], ['pedidos', 'Pedidos'], ['reservas', 'Reservas'], ['carta', 'Carta'], ['clientes', 'Clientes'], ['ajustes', 'Ajustes']];
const entra = () => dueno || (admin && permitido);
const visible = () => !box.hidden && entra() && !cerrado();
const cab = (t, s, b = '') => `<div class="pn-cab"><div><h1>${t}</h1><p>${s}</p></div><div class="pn-acc">${b}</div></div>`;
const vacio = (i, t, s) => `<div class="pn-vacio">${ic(i)}<b>${t}</b><p>${s}</p></div>`;
const caja = (id, icono, t, extra, cuerpo, pie = '') => `<section class="pn-caja" id="caja-${id}"><header>${ic(icono)}<h2>${t}</h2>${extra}</header><div class="pn-cu">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}</section>`;
const inter = (id, on, t, a) => `<label class="pn-sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} data-c="${a}"><i></i><span>${t}</span></label>`;
const filaP = o => `<button class="pn-fila" data-a="ver" data-id="${esc(o.c)}"><span><b>${esc(o.nombre)}</b><small>${esc(o.c)} · ${dia(o.t)}, ${hora(o.t)}${PAGOS[o.pago] ? ' · ' + PAGOS[o.pago].n : ''}</small></span><span class="pn-que">${esc(o.items.map(i => `${i.q} x ${i.n}`).join(', '))}</span><span class="pn-est">${o.prueba ? pill('Prueba', 'gris') : ''}${pill(est(o), COL[o.estado])}</span><strong>${eur(o.total)}</strong></button>`;

const V = {
  inicio() {
    const O = pedidos(), R = reservas(), mes = O.filter(o => vende(o) && delMes(o.t)), abiertos = O.filter(o => ['nuevo', 'cocina', 'reparto'].includes(o.estado)), rn = R.filter(r => r.estado === 'nueva').length, nuevos = O.filter(o => o.estado === 'nuevo').length;
    const hacer = [
      nuevos && ['pedidos', nuevos === 1 ? 'Tienes 1 pedido nuevo' : `Tienes ${nuevos} pedidos nuevos`, 'Verlos'], rn && ['reservas', rn === 1 ? 'Hay 1 reserva sin confirmar' : `Hay ${rn} reservas sin confirmar`, 'Verlas'],
      ...PLATOS.filter(p => !p.off && !quedan(p)).map(p => ['carta', `Agotado: ${p.nombre}`, 'Reponer']), ...PLATOS.filter(p => p.precio == null).map(p => ['carta', `Sin precio: ${p.nombre}`, 'Ponerlo']),
      !cfg.whatsapp && !P.base.whatsapp && ['ajustes', 'Falta el WhatsApp del local', 'Ponerlo'], !cfg.horario && ['ajustes', 'Falta el horario', 'Ponerlo'],
    ].filter(Boolean);
    const kpi = (t, n, s, tab) => `<button class="pn-kpi" data-a="tab" data-id="${tab}"><span>${t}</span><b>${n}</b><small>${s}</small></button>`;
    return cab('Así va Man.hu hoy', new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }), `${pill(abierto ? 'Pedidos abiertos' : 'Pedidos cerrados', abierto ? 'ver' : 'rojo')}<button class="pn-b ${abierto ? '' : 'p'}" data-a="abrir">${abierto ? 'Cerrar pedidos' : 'Abrir pedidos'}</button>`)
      + `<div class="pn-kpis">${kpi('Ventas del mes', eur(mes.reduce((s, o) => s + o.total, 0)), mes.length === 1 ? '1 pedido' : mes.length + ' pedidos', 'pedidos')}${kpi('Por entregar', abiertos.length, 'pedidos en marcha', 'pedidos')}${kpi('Pedidos de hoy', O.filter(o => deHoy(o.t) && o.estado !== 'cancelado').length, 'con los de prueba', 'pedidos')}${kpi('Clientes', clientes().length, 'han pedido', 'clientes')}</div>`
      + `<div class="pn-dos">${caja('hacer', 'ok', 'Por hacer', hacer.length ? pill(hacer.length, 'ama') : '', hacer.length ? hacer.map(([t, x, b]) => `<div class="pn-li"><span>${esc(x)}</span><button class="pn-l" data-a="tab" data-id="${t}">${b}</button></div>`).join('') : vacio('ok', 'Todo al día', 'No tienes nada pendiente.'))}`
      + caja('ultimos', 'pedidos', 'Últimos pedidos', '<button class="pn-l" data-a="tab" data-id="pedidos">Ver todos</button>', O.length ? `<div class="pn-filas">${O.slice(0, 5).map(filaP).join('')}</div>` : vacio('pedidos', 'Todavía no hay pedidos', 'Cuando alguien pida en la web, saldrá aquí.')) + '</div>';
  },
  pedidos() {
    return cab('Pedidos', 'Todo lo que piden tus clientes, al momento.', `<button class="pn-b p" data-a="prueba">${ic('mas')}Pedido de prueba</button>`)
      + `<section class="pn-caja"><nav class="pn-tabs" id="pn-tabs"></nav><div class="pn-busca"><input id="pn-q" type="search" placeholder="Buscar código, nombre, email o teléfono" aria-label="Buscar pedidos" value="${esc(P.q)}">${bajar ? '<button class="pn-b" data-a="csv">Exportar CSV</button>' : ''}</div><div class="pn-filas" id="pn-lista"></div></section>`;
  },
  reservas() {
    const R = reservas().sort((a, b) => (a.estado === 'nueva' ? 0 : 1) - (b.estado === 'nueva' ? 0 : 1) || String(b.dia + b.hora).localeCompare(a.dia + a.hora));
    return cab('Reservas', 'Las mesas que te piden desde la web.')
      + `<section class="pn-caja">${R.length ? `<div class="pn-filas">${R.map(r => { const w = waCliente(r.tel); return `<div class="pn-fila res"><span><b>${esc(r.nombre)}</b><small>${esc(r.tel)}</small></span><span class="pn-que">${esc(fechaTxt(r.dia))}, ${esc(r.hora)} · ${esc(r.personas)} ${r.personas === '1' ? 'persona' : 'personas'}</span><span class="pn-est">${r.prueba ? pill('Prueba', 'gris') : ''}${pill({ nueva: 'Sin confirmar', confirmada: 'Confirmada', rechazada: 'Rechazada' }[r.estado] || 'Sin confirmar', COL[r.estado])}</span>
        <span class="pn-acc">${r.estado !== 'confirmada' ? `<button class="pn-b p" data-a="res" data-id="${esc(r.c)}" data-v="confirmada">Confirmar</button>` : w ? `<a class="pn-b" target="_blank" rel="noopener" href="https://wa.me/${w}?text=${encodeURIComponent(`Hola ${r.nombre}, tu mesa para ${r.personas} el ${fechaTxt(r.dia)} a las ${r.hora} está confirmada. Man.hu`)}">Avisar por WhatsApp</a>` : ''}${r.estado === 'nueva' ? `<button class="pn-b" data-a="res" data-id="${esc(r.c)}" data-v="rechazada">Rechazar</button>` : `<button class="pn-b d" data-a="resborra" data-id="${esc(r.c)}">Borrar</button>`}</span></div>`; }).join('')}</div>` : vacio('reservas', 'Todavía no hay reservas', 'Cuando alguien reserve mesa en la web, saldrá aquí.')}</section>`;
  },
  carta() {
    return cab('Carta', 'Lo que cambies aquí se ve al momento en la web.', `<button class="pn-b p" data-a="plato" data-id="">${ic('mas')}Nuevo plato</button>`)
      + `<section class="pn-caja"><div class="pn-platos">${PLATOS.map(p => `<div class="pn-plato" data-p="${esc(p.id)}"><img src="${foto(p)}" alt="" class="${p.foto ? 'ph' : ''}"><div class="pn-nom"><b>${esc(p.nombre)}</b>${p.off ? pill('No disponible', 'gris') : !quedan(p) ? pill('Agotado', 'rojo') : p.precio == null ? pill('Sin precio', 'ama') : pill('A la venta', 'ver')}</div>
        <label>Precio €<input id="pr-${esc(p.id)}" data-k="precio" inputmode="decimal" value="${p.precio == null ? '' : String(p.precio).replace('.', ',')}"></label>
        <label>Límite<input id="li-${esc(p.id)}" data-k="limite" inputmode="numeric" placeholder="Sin límite" value="${p.limite ?? ''}"><small>${p.limite != null ? `Vendidas ${vendidas[p.id] || 0}` : ''}</small></label>
        ${inter('on-' + esc(p.id), !p.off, 'Disponible', 'dispo')}
        <span class="pn-acc"><button class="pn-b" data-a="plato" data-id="${esc(p.id)}">Editar</button><button class="pn-b p" data-a="guardaplato" data-id="${esc(p.id)}">Guardar</button></span></div>`).join('') || vacio('carta', 'La carta está vacía', 'Añade tu primer plato.')}</div></section>
      <p class="pn-nota">Si un plato llega a su límite, en la web sale Agotado y no se puede pedir. Los pedidos de prueba no cuentan.</p>`;
  },
  clientes() {
    const L = clientes();
    return cab('Clientes', 'Quién te pide, cuánto y cuándo.') + `<section class="pn-caja">${L.length ? `<div class="pn-filas">${L.map(c => `<div class="pn-fila cli"><span><b>${esc(c.nombre)}</b><small>${esc(c.tel)}${c.email ? ' · ' + esc(c.email) : ''}</small></span><span class="pn-que">Último: ${dia(c.t)}</span><span class="pn-est">${c.prueba ? pill('Prueba', 'gris') : ''}${pill(c.n === 1 ? '1 pedido' : c.n + ' pedidos')}</span><strong>${eur(c.total)}</strong></div>`).join('')}</div>` : vacio('clientes', 'Aún no hay clientes', 'Aparecerán aquí con su primer pedido.')}</section>`;
  },
  ajustes() {
    const T = pedidos().filter(o => o.prueba).length + reservas().filter(r => r.prueba).length, ch = (b, t) => `<div class="pn-ch ${b ? 'si' : ''}">${b ? ic('ok') : '<i></i>'}${t}</div>`;
    const campo = (id, t, v, x = '') => `<label class="pn-f">${t}<input id="${id}" value="${esc(v)}" ${x}></label>`;
    return cab('Ajustes', 'El local, los avisos, los pagos y los accesos.') + '<div class="pn-tres">'
      + caja('local', 'tienda', 'Datos del local', '', campo('aj-wa', 'WhatsApp', cfg.whatsapp || P.base.whatsapp, 'inputmode="tel" placeholder="600 000 000"') + campo('aj-hor', 'Horario', cfg.horario || '', 'placeholder="De martes a domingo, de 20:00 a 24:00" maxlength="140"'), '<button class="pn-b p" data-a="local">Guardar</button>')
      + caja('avisos', 'ok', 'Avisos', '', inter('aj-son', cfg.aviso !== false, 'Que suene en el panel<small>Suena y sale un mensaje cuando entra un pedido o una reserva, con el panel abierto.</small>', 'aviso') + inter('aj-wsp', cfg.wa !== false, 'Que llegue el pedido al WhatsApp<small>Al terminar, el cliente tiene un botón con el pedido ya escrito y te lo envía al WhatsApp del local.</small>', 'wa') + (cfg.whatsapp || P.base.whatsapp ? '' : '<p class="pn-err">Falta poner el WhatsApp en Datos del local.</p>'))
      + caja('cobros', 'tarjeta', 'Formas de pago', '', Object.entries(PAGOS).map(([k, p]) => `<label class="pn-sw pn-pago">${logoPago(k)}<span>${p.n}</span><input type="checkbox" id="pg-${k}" ${COBRO[k] ? 'checked' : ''} data-c="pago" data-v="${k}"><i></i></label>`).join('') + campo('aj-biz', 'Teléfono de Bizum', cfg.telBizum || '', 'inputmode="tel" placeholder="600 000 000"') + campo('aj-iban', 'IBAN para transferencias', cfg.iban || '', 'placeholder="ES00 0000 0000 0000 0000 0000" autocomplete="off"') + campo('aj-tit', 'Titular de la cuenta', cfg.titular || '', 'maxlength="80" autocomplete="off"') + '<p class="pn-nota">El cliente ve estos datos al terminar su pedido.</p>', '<button class="pn-b p" data-a="cobros">Guardar</button>')
      + caja('pruebas', 'prueba', 'Pruebas', enPruebas() ? pill('Activo', 'azul') : '', ch(PLATOS.length && PLATOS.every(p => p.precio != null), 'Todos los platos con precio') + ch(cfg.whatsapp || P.base.whatsapp, 'WhatsApp del local') + ch(cfg.horario, 'Horario') + ch(abierto, 'Pedidos abiertos') + inter('aj-pru', enPruebas(), 'Mis pedidos de la web son de prueba<small>No cuentan en las ventas ni en los límites.</small>', 'pruebas'), `<button class="pn-b d" data-a="limpia" ${T ? '' : 'disabled'}>Borrar pruebas (${T})</button><button class="pn-b p" data-a="prueba">Pedido de prueba</button>`)
      + caja('permisos', 'clientes', 'Permisos del panel', pill(acceso.length + 1, 'azul'), `<div class="pn-li"><span><b>Propietario</b><small>Tu cuenta de Claude</small></span>${pill('Total', 'ama')}</div>${acceso.map(m => `<div class="pn-li"><span><b>Equipo</b><small>${esc(m)}</small></span><button class="pn-l" data-a="quitaacceso" data-id="${esc(m)}" data-seguro="1">Quitar</button></div>`).join('')}<form id="f-acceso">${campo('ac-mail', 'Añadir un Gmail', '', 'type="email" placeholder="correo@gmail.com" autocomplete="off"')}</form><p class="pn-nota">Cuando inicie sesión en la web con ese correo le sale el botón Panel. En esta copia de Claude, además, tienes que pulsar Compartir y ponerlo como Editor.</p>`, '<button class="pn-b p" data-a="daacceso">Dar acceso</button>')
      + caja('seguridad', 'escudo', 'Seguridad', clave ? pill('Protegido', 'ver') : pill('Sin contraseña', 'ama'), `<p class="pn-nota">Contraseña del panel, aparte de la de tu cuenta. Se pide cada vez que se abre la web.</p><form id="f-clave" onsubmit="return false">${clave ? campo('pw0', 'Contraseña actual', '', 'type="password" autocomplete="current-password"') : ''}${campo('pw1', 'Nueva contraseña', '', 'type="password" autocomplete="new-password"')}${campo('pw2', 'Repítela', '', 'type="password" autocomplete="new-password"')}</form><p class="pn-err" id="pw-err" role="alert"></p>`, `${clave ? '<button class="pn-b" data-a="quitaclave">Quitarla</button>' : ''}<button class="pn-b p" data-a="clave">${clave ? 'Cambiar contraseña' : 'Poner contraseña'}</button>`) + '</div>';
  },
};
function clientes() {
  const m = new Map();
  pedidos().filter(o => o.estado !== 'cancelado').forEach(o => { const k = String(o.tel).replace(/\D/g, '').slice(-9) || o.nombre.toLowerCase(), c = m.get(k); if (c) { c.n++; c.total += o.total; c.prueba &&= o.prueba; c.email ||= o.email; } else m.set(k, { nombre: o.nombre, tel: o.tel, email: o.email, t: o.t, n: 1, total: o.total, prueba: o.prueba }); });
  return [...m.values()];
}
const GR = [['todos', 'Todos', () => true], ['nuevo', 'Nuevos', o => o.estado === 'nuevo'], ['cocina', 'En cocina', o => o.estado === 'cocina'], ['reparto', 'Repartiendo', o => o.estado === 'reparto'], ['entregado', 'Entregados', o => o.estado === 'entregado']];
const filtrados = () => { const q = P.q.trim().toLowerCase(); return pedidos().filter(GR.find(g => g[0] === P.est)[2]).filter(o => !q || [o.c, o.nombre, o.email, o.tel].join(' ').toLowerCase().includes(q)); };
function lista() {
  if (!$('#pn-lista')) return; const O = pedidos(), L = filtrados();
  $('#pn-tabs').innerHTML = GR.map(([k, t, f]) => `<button data-a="est" data-id="${k}" aria-pressed="${P.est === k}">${t}<b>${O.filter(f).length}</b></button>`).join('');
  $('#pn-lista').innerHTML = L.length ? L.map(filaP).join('') : O.length ? vacio('pedidos', 'Nada por aquí', 'No hay pedidos que coincidan.') : vacio('pedidos', 'Todavía no hay pedidos', 'Cuando alguien pida, aparecerá aquí con la hora, los platos y el total.');
}

/* ---------- pintar ---------- */
function marco() {
  box.innerHTML = `<aside><img src="img/logo.png" alt="Man.hu" width="1000" height="373"><nav aria-label="Panel">${TABS.map(([k, t]) => `<button data-a="tab" data-id="${k}">${ic(k)}<span>${t}</span></button>`).join('')}</nav><a href="#inicio" class="pn-salir">${ic('salir')}<span>Cerrar panel</span></a></aside><main id="pn-main"></main>`;
}
function pinta() {
  P.viejo = false;
  if (!entra()) { box.innerHTML = `<div class="pn-puerta"><h1>Panel privado</h1><p>${db === undefined ? 'Cargando...' : permitido ? 'Tu correo está autorizado. Falta que el dueño comparta esta web contigo en Claude como Editor.' : 'Inicia sesión en la web con un correo autorizado para entrar.'}</p><a class="pn-b" href="#inicio">Volver a la web</a></div>`; return; }
  if (!claveLista) { box.innerHTML = '<div class="pn-puerta"><p>Cargando...</p></div>'; return; }
  if (cerrado()) {
    if (!$('#pw-in')) box.innerHTML = `<form class="pn-puerta" id="pn-entra"><img src="img/logo.png" alt="Man.hu" width="1000" height="373"><h1>Panel privado</h1><label class="pn-f">Contraseña del panel<input id="pw-in" type="password" autocomplete="current-password" required></label><p class="pn-err" role="alert"></p><button class="pn-b p">Entrar</button>${dueno ? '<button type="button" class="pn-l" data-a="olvido">He olvidado la contraseña</button>' : ''}<a class="pn-l" href="#inicio">Volver a la web</a></form>`;
    return;
  }
  if (!$('#pn-main')) marco();
  $$('aside nav button', box).forEach(b => { b.setAttribute('aria-current', b.dataset.id === P.tab ? 'page' : 'false'); const n = b.dataset.id === 'pedidos' ? pedidos().filter(o => o.estado === 'nuevo').length : b.dataset.id === 'reservas' ? reservas().filter(r => r.estado === 'nueva').length : 0; b.toggleAttribute('data-n', !!n); if (n) b.dataset.n = n; });
  $('#pn-main').innerHTML = V[P.tab](); lista();
}
/* si estás escribiendo no se repinta: se espera a que termines */
const escribiendo = () => $('#pn-main .sucio') || (document.activeElement?.closest?.('#panel') && document.activeElement.matches('input:not([type=checkbox]),select'));
function refresca() { if (box.hidden) return; if (P.tab === 'pedidos' && $('#pn-lista')) return lista(); if (escribiendo()) { P.viejo = true; return; } pinta(); }
function ruta() {
  const v = location.hash === '#panel', antes = !box.hidden;
  box.hidden = !v; document.body.classList.toggle('enpanel', v);
  if (v) { if (dlg.open) dlg.close(); pinta(); if (!antes) scrollTo(0, 0); }
  else if (antes) { if (hoja.open) hoja.close(); dispatchEvent(new Event('resize')); $(location.hash || '#inicio')?.scrollIntoView(); }
}
addEventListener('hashchange', ruta);

/* ---------- ventanas ---------- */
const abre = h => { hoja.innerHTML = `<div class="pn-hc">${h}</div>`; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; };
const hcab = t => `<header><h2>${t}</h2><button data-a="cierra" aria-label="Cerrar">×</button></header>`;
const err = t => { const e = $('.pn-err', hoja); if (e) e.textContent = t; };
function verPedido(c) {
  const o = buscaP(c); if (!o) return hoja.close(); const w = waCliente(o.tel), s = SIG[o.estado];
  abre(hcab(esc(o.c)) + `<p class="pn-est">${pill(est(o), COL[o.estado])}${o.prueba ? pill('Prueba', 'gris') : ''}<span>${dia(o.t)}, ${hora(o.t)}</span></p>
    <ul class="pn-items">${o.items.map(i => `<li><span>${i.q | 0} x ${esc(i.n)}</span><b>${eur(i.q * i.e)}</b></li>`).join('')}<li class="t"><span>Total</span><b>${eur(o.total)}</b></li></ul>
    <dl><dt>Cliente</dt><dd>${esc(o.nombre)}</dd><dt>Teléfono</dt><dd>${esc(o.tel)}</dd>${o.email ? `<dt>Cuenta</dt><dd>${esc(o.email)}</dd>` : ''}${PAGOS[o.pago] ? `<dt>Pago</dt><dd class="pn-cobro">${logoPago(o.pago)}<span>${PAGOS[o.pago].n}<br>${pill(o.pagado ? 'Cobrado' : 'Sin cobrar', o.pagado ? 'ver' : 'ama')} <button class="pn-l" data-a="cobrado" data-id="${esc(o.c)}">${o.pagado ? 'Desmarcar' : 'Marcar cobrado'}</button></span></dd>` : ''}<dt>Entrega</dt><dd>${o.modo === 'domicilio' ? 'A domicilio: ' + esc(o.dir) : 'Lo recoge en el local'}</dd>${o.nota ? `<dt>Nota</dt><dd>${esc(o.nota)}</dd>` : ''}</dl><p class="pn-err" role="alert"></p>
    <footer>${s ? `<button class="pn-b p" data-a="paso" data-id="${esc(o.c)}" data-v="${s[0]}">${sigTxt(o)}</button>` : ''}${w ? `<a class="pn-b" target="_blank" rel="noopener" href="https://wa.me/${w}?text=${encodeURIComponent(`Hola ${o.nombre}, te escribimos de Man.hu por tu pedido ${o.c}.`)}">WhatsApp al cliente</a>` : ''}${s ? `<button class="pn-b d" data-a="paso" data-id="${esc(o.c)}" data-v="cancelado" data-seguro="1">Cancelar pedido</button>` : `<button class="pn-b d" data-a="borrapedido" data-id="${esc(o.c)}" data-seguro="1">Borrar</button>`}</footer>`);
}
let fotoNueva = null;
function verPlato(id) {
  const p = PLATOS.find(p => p.id === id) || { id: '', tipo: 'otro', nombre: '', precio: null, txt: '', img: '' }; fotoNueva = null;
  const f = (i, t, x) => `<label class="pn-f">${t}${x}</label>`;
  abre(hcab(id ? 'Editar plato' : 'Nuevo plato') + `<form id="f-plato" data-id="${esc(id)}">
    ${assets ? `<div class="pn-foto"><img id="pl-ver" src="${foto(p)}" alt=""><label class="pn-b">Cambiar foto<input id="pl-foto" type="file" accept="image/jpeg,image/png,image/webp"></label></div>` : ''}
    ${f('', 'Nombre', `<input id="pl-nombre" required maxlength="60" value="${esc(p.nombre)}">`)}${f('', 'Descripción', `<textarea id="pl-txt" maxlength="260" rows="3">${esc(p.txt)}</textarea>`)}
    <div class="pn-par">${f('', 'Precio €', `<input id="pl-precio" inputmode="decimal" value="${p.precio == null ? '' : String(p.precio).replace('.', ',')}">`)}${f('', 'Límite de unidades', `<input id="pl-limite" inputmode="numeric" placeholder="Sin límite" value="${p.limite ?? ''}">`)}</div>
    ${f('', 'Sección', `<select id="pl-tipo">${[['hamburguesa', 'Menú'], ['empanada', 'Empanadas'], ['otro', 'Otros']].map(([k, t]) => `<option value="${k}" ${p.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${id && p.limite != null ? `<p class="pn-nota">Vendidas: ${vendidas[id] || 0}. <button type="button" class="pn-l" data-a="cero" data-id="${esc(id)}">Volver a 0</button></p>` : ''}<p class="pn-err" role="alert"></p>
    <footer><button class="pn-b p">Guardar</button>${id ? `<button type="button" class="pn-b d" data-a="borraplato" data-id="${esc(id)}" data-seguro="1">Quitar de la carta</button>` : ''}</footer></form>`);
}
const num = (t, entero) => { t = String(t).trim().replace(/[€\s]/g, '').replace(',', '.'); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n >= 0 && n < 10000 && (!entero || Number.isInteger(n)) ? Math.round(n * 100) / 100 : NaN; };
async function encoge(file) {
  const i = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  const png = file.type !== 'image/jpeg'; return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), png ? 'image/webp' : 'image/jpeg', .86));
}
/* ---------- acciones ---------- */
const ibanBien = i => /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(i) && (i.slice(0, 2) !== 'ES' || i.length === 24) && [...(i.slice(4) + i.slice(0, 4))].map(c => parseInt(c, 36)).join('').match(/.{1,7}/g).reduce((r, x) => +(String(r) + x) % 97, 0) === 1;
/* la lista de correos solo la ve quien puede editar; la web usa una huella de cada uno */
async function guardaAcceso(l) { await db.doc('config/acceso').set({ h: await Promise.all(l.map(m => cifra(m, 'manhu'))) }); await db.doc('private/acceso').set({ l }); }
const cfgSet = x => guarda('config/site', x);
const dePrueba = async () => {
  const l = PLATOS.filter(p => sePide(p) && p.precio != null).slice(0, 2); if (!l.length) return toast('Pon precio a algún plato primero');
  const items = l.map((p, i) => ({ id: p.id, n: p.nombre, q: i + 1, e: p.precio })), n = new Date();
  await guarda('orders/panel-' + n.getFullYear() + '-' + (n.getMonth() + 1), { p: { [codigo()]: { t: Date.now(), estado: 'nuevo', items, total: items.reduce((s, i) => s + i.q * i.e, 0), nombre: 'Cliente de prueba', tel: '600 000 000', email: '', modo: 'recoger', dir: '', nota: '', pago: 'efectivo', pagado: false, prueba: true, cuenta: false } } });
};
const A = {
  tab: d => { P.tab = d.id; pinta(); scrollTo(0, 0); },
  est: d => { P.est = d.id; lista(); },
  ver: d => verPedido(d.id), cierra: () => hoja.close(),
  abrir: async () => { const v = !abierto; await cfgSet({ abierto: v }); toast(v ? 'Pedidos abiertos' : 'Pedidos cerrados'); },
  prueba: async () => { await dePrueba(); if (P.tab === 'ajustes') toast('Pedido de prueba creado'); },
  paso: async d => { await estado(buscaP(d.id), d.v); if (d.v === 'cancelado' || d.v === 'entregado') hoja.close(); else verPedido(d.id); toast(`${d.id}: ${EST[d.v].toLowerCase()}`); },
  borrapedido: async d => { await db.doc('orders/' + buscaP(d.id).doc).update({ p: { [d.id]: null } }); hoja.close(); toast('Pedido borrado'); },
  res: async d => { await cambia(reservas().find(r => r.c === d.id), 'r', { estado: d.v }); toast(d.v === 'confirmada' ? 'Reserva confirmada' : 'Reserva rechazada'); },
  resborra: async d => { await db.doc('orders/' + reservas().find(r => r.c === d.id).doc).update({ r: { [d.id]: null } }); toast('Reserva borrada'); },
  plato: d => verPlato(d.id),
  guardaplato: async (d, b) => {
    const f = b.closest('.pn-plato'), precio = num($('[data-k=precio]', f).value), limite = num($('[data-k=limite]', f).value, true);
    if (Number.isNaN(precio)) return toast('El precio no es válido'); if (Number.isNaN(limite)) return toast('El límite tiene que ser un número entero');
    await guarda('products/' + d.id, { precio, limite }); $$('.sucio', f).forEach(e => e.classList.remove('sucio')); b.blur(); toast('Guardado'); refresca();
  },
  cero: async d => { await guarda('stock/' + d.id, { v: 0 }); hoja.close(); toast('Vendidas a 0'); },
  borraplato: async d => { if (BASE.some(p => p.id === d.id)) await guarda('products/' + d.id, { borrado: true }); else await db.doc('products/' + d.id).delete(); hoja.close(); toast('Plato quitado de la carta'); },
  local: async () => {
    let w = $('#aj-wa').value.replace(/\D/g, ''); if (w.length === 9) w = '34' + w; if (w && (w.length < 10 || w.length > 15)) return toast('Revisa el número de WhatsApp');
    await cfgSet({ whatsapp: w, horario: corta($('#aj-hor').value, 140) }); limpio(); toast('Guardado');
  },
  cobros: async () => {
    const iban = $('#aj-iban').value.replace(/\s/g, '').toUpperCase(); if (iban && !ibanBien(iban)) return toast('Revisa el IBAN, hay algún número mal');
    const b = $('#aj-biz').value.trim(); if (b && !/^[0-9+ ]{9,16}$/.test(b)) return toast('Revisa el teléfono de Bizum');
    await cfgSet({ telBizum: b, iban: iban.replace(/(.{4})(?=.)/g, '$1 '), titular: corta($('#aj-tit').value, 80) }); limpio(); toast('Guardado');
  },
  daacceso: async () => { const m = $('#ac-mail').value.trim().toLowerCase(); if (!esCorreo(m)) return toast('Escribe un correo válido'); if (acceso.includes(m)) return toast('Ese correo ya tiene acceso'); await guardaAcceso([...acceso, m]); limpio(); toast('Acceso añadido'); },
  quitaacceso: async d => { await guardaAcceso(acceso.filter(m => m !== d.id)); toast('Acceso quitado'); },
  cobrado: async d => { const o = buscaP(d.id); await cambia(o, 'p', { pagado: !o.pagado }); verPedido(d.id); },
  limpia: async () => {
    for (const [doc, d] of Object.entries(datos)) { const x = {}; for (const k of ['p', 'r']) for (const [c, v] of Object.entries(d[k] || {})) if (v?.prueba) (x[k] ||= {})[c] = null; if (x.p || x.r) await db.doc('orders/' + doc).update(x); }
    toast('Pruebas borradas');
  },
  clave: async () => {
    const e = $('#pw-err'), a = $('#pw1').value; if (clave && await cifra($('#pw0').value, clave.s) !== clave.h) return e.textContent = 'La contraseña actual no es correcta.';
    if (a.length < 6) return e.textContent = 'Pon al menos 6 caracteres.'; if (a !== $('#pw2').value) return e.textContent = 'Las dos contraseñas no coinciden.';
    const s = hex(crypto.getRandomValues(new Uint8Array(16))), h = await cifra(a, s); daPase(h.slice(0, 20)); await db.doc('private/clave').set({ s, h }); limpio(); toast('Contraseña guardada'); pinta();
  },
  quitaclave: async () => { if (await cifra($('#pw0').value, clave.s) !== clave.h) return $('#pw-err').textContent = 'Escribe la contraseña actual para quitarla.'; await db.doc('private/clave').delete(); limpio(); toast('Contraseña quitada'); },
  olvido: async () => { await db.doc('private/clave').delete(); toast('Contraseña quitada. Puedes poner otra en Ajustes.'); },
  csv: async () => {
    const q = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, L = filtrados(); if (!L.length) return toast('No hay pedidos que exportar');
    const t = '\ufeff' + [['Código', 'Fecha', 'Hora', 'Estado', 'Cliente', 'Teléfono', 'Email', 'Entrega', 'Dirección', 'Platos', 'Total', 'Pago', 'Cobrado', 'Prueba'], ...L.map(o => [o.c, new Date(o.t).toLocaleDateString('es-ES'), hora(o.t), est(o), o.nombre, o.tel, o.email, o.modo, o.dir, o.items.map(i => `${i.q} x ${i.n}`).join(', '), o.total.toFixed(2).replace('.', ','), PAGOS[o.pago]?.n || '', o.pagado ? 'Sí' : 'No', o.prueba ? 'Sí' : 'No'])].map(r => r.map(q).join(';')).join('\r\n');
    try { await bajar.save({ filename: 'pedidos-manhu.csv', data: t }); } catch (e) { if (e?.code !== 'declined') toast('No se ha podido exportar'); }
  },
};
const limpio = () => { $$('#pn-main .sucio').forEach(e => e.classList.remove('sucio')); if (document.activeElement?.closest?.('#panel')) document.activeElement.blur(); };
async function pulsa(e) {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const d = b.dataset;
  if ((d.seguro || ['limpia', 'resborra', 'olvido'].includes(d.a)) && !d.si) { d.si = 1; const t = b.textContent; b.textContent = '¿Seguro? Pulsa otra vez'; setTimeout(() => { if (b.isConnected && d.si) { delete d.si; b.textContent = t; } }, 4000); return; }
  if (P.ocupado) return; const larga = !['tab', 'est', 'ver', 'cierra', 'plato'].includes(d.a); if (larga) { P.ocupado = true; b.disabled = true; }
  try { await A[d.a](d, b); } catch (x) { console.error(x); const t = 'No se ha podido guardar. Prueba otra vez.'; hoja.open ? err(t) : toast(t); }
  if (larga) { P.ocupado = false; b.disabled = false; }
}
box.addEventListener('click', pulsa); hoja.addEventListener('click', e => e.target === hoja ? hoja.close() : pulsa(e));
box.addEventListener('input', e => { if (e.target.id === 'pn-q') { P.q = e.target.value; return lista(); } if (e.target.type !== 'checkbox') e.target.classList.add('sucio'); });
box.addEventListener('focusout', () => setTimeout(() => { if (P.viejo && !box.hidden && !escribiendo()) pinta(); }, 250));
box.addEventListener('change', async e => {
  const c = e.target.dataset.c, on = e.target.checked; if (!c) return;
  try {
    if (c === 'dispo') await guarda('products/' + e.target.closest('.pn-plato').dataset.p, { off: !on });
    if (c === 'aviso') await cfgSet({ aviso: on });
    if (c === 'pruebas') await cfgSet({ pruebas: on });
    if (c === 'wa') await cfgSet({ wa: on });
    if (c === 'pago') { if (!on && Object.keys(PAGOS).filter(k => COBRO[k]).length < 2) { e.target.checked = true; return toast('Deja al menos una forma de pago'); } await cfgSet({ pagos: { [e.target.dataset.v]: on } }); }
    if (c === 'aviso' && on) pita(); toast('Guardado');
  } catch { e.target.checked = !on; toast('No se ha podido guardar'); }
});
box.addEventListener('submit', async e => {
  e.preventDefault(); if (e.target.id === 'f-acceso') return $('[data-a=daacceso]').click(); if (e.target.id !== 'pn-entra') return; const m = $('.pn-err', e.target);
  if (fallos >= 5) { m.textContent = 'Demasiados intentos. Espera 30 segundos.'; return; }
  const h = await cifra($('#pw-in').value, clave.s);
  if (h === clave.h) { fallos = 0; daPase(h.slice(0, 20)); box.innerHTML = ''; pinta(); } else { m.textContent = 'Contraseña incorrecta.'; if (++fallos === 5) setTimeout(() => fallos = 0, 30000); }
});
hoja.addEventListener('change', async e => {
  if (e.target.id !== 'pl-foto' || !e.target.files[0]) return;
  try { fotoNueva = await encoge(e.target.files[0]); $('#pl-ver').src = URL.createObjectURL(fotoNueva); err(''); } catch { fotoNueva = null; err('No se ha podido leer esa foto. Prueba con una JPG o PNG.'); }
});
hoja.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = $('footer .p', f), precio = num($('#pl-precio').value), limite = num($('#pl-limite').value, true), nombre = $('#pl-nombre').value.trim();
  if (Number.isNaN(precio)) return err('El precio no es válido.'); if (Number.isNaN(limite)) return err('El límite tiene que ser un número entero.'); if (!nombre) return err('Escribe el nombre.');
  const x = { nombre, precio, limite, txt: $('#pl-txt').value.trim(), tipo: $('#pl-tipo').value }, id = f.dataset.id || 'p' + Date.now().toString(36);
  b.disabled = true; b.textContent = 'Guardando...';
  try { if (fotoNueva) { x.asset = (await assets.upload(fotoNueva)).id; x.foto = true; } if (!f.dataset.id) x.orden = Math.round(Date.now() / 1000); await guarda('products/' + id, x); hoja.close(); toast('Plato guardado'); }
  catch { err('No se ha podido guardar. Prueba otra vez.'); b.disabled = false; b.textContent = 'Guardar'; }
});

/* ---------- iniciar sesión (opcional) ---------- */
const ct = Object.assign(document.createElement('dialog'), { className: 'cuenta' }); ct.setAttribute('aria-label', 'Tu cuenta'); document.body.append(ct);
async function mirasesion() {
  const s = sesion; permitido = !!s && (P.huellas || []).includes(await cifra(s, 'manhu')); if (s !== sesion) return mirasesion();
  $('.panel-btn').hidden = !(dueno || permitido); ruta();
}
function pintaSesion() {
  $$('[data-a-cuenta]').forEach(e => { const t = sesion ? 'Mi cuenta' : 'Iniciar sesión'; if (e.matches('a')) e.textContent = t; else { e.setAttribute('aria-label', t); e.title = t; e.classList.toggle('dentro', !!sesion); } });
  if (sesion) for (const [id, k] of [['p-nombre', 'nombre'], ['p-tel', 'tel'], ['p-calle', 'calle'], ['p-piso', 'piso'], ['p-cp', 'cp'], ['p-ciudad', 'ciudad']]) { const e = $('#' + id); if (!e.value && cuentaD[k]) e.value = cuentaD[k]; }
  mirasesion();
}
const ponSesion = m => { sesion = m; try { m ? localStorage.setItem('mh-sesion', m) : localStorage.removeItem('mh-sesion'); } catch {} pintaSesion(); };
function verCuenta(modo) {
  const top = '<div class="ct-top"><img src="img/logo.png" alt="Man.hu" width="1000" height="373"><button data-ct="cierra" aria-label="Cerrar">×</button></div>';
  if (sesion) {
    const L = Object.entries(datos[yo]?.p || {}).filter(([, o]) => o?.t).map(([c, o]) => ({ ...o, c })).sort((a, b) => b.t - a.t).slice(0, 8);
    ct.innerHTML = top + `<div class="ct-c"><h2>Hola, ${esc(cuentaD.nombre)}</h2><p>${esc(sesion)}</p><div><h3>Mis pedidos</h3>${L.map(o => `<div class="ct-p"><span>${esc(o.items.map(i => `${i.q} x ${i.n}`).join(', '))}<small>${esc(o.c)} · ${dia(o.t)} · ${eur(o.total)}</small></span><span>${est(o)}</span></div>`).join('') || '<p>Aquí verás tus pedidos y por dónde van.</p>'}</div>${dueno || permitido ? '<a class="btn yellow" href="#panel" data-ct="cierra">Ir al panel</a>' : ''}<button class="pg-link" data-ct="sal">Cerrar sesión</button></div>`;
  } else {
    const nueva = modo ? modo === 'nueva' : !cuentaD, c = (id, t, x) => `<label>${t}<input id="${id}" required ${x}></label>`;
    ct.innerHTML = top + `<form class="ct-c" data-nueva="${nueva ? 1 : ''}"><h2>${nueva ? 'Crea tu cuenta' : 'Inicia sesión'}</h2><p>${nueva ? 'No hace falta para pedir. Sirve para guardar tus datos y ver tus pedidos.' : 'Entra para ver tus pedidos y no volver a escribir tus datos.'}</p>${nueva ? c('ct-nombre', 'Nombre', 'maxlength="60" autocomplete="name"') + c('ct-tel', 'Teléfono', 'type="tel" pattern="[0-9+ ]{9,16}" title="Un teléfono de 9 cifras" autocomplete="tel"') : ''}${c('ct-mail', 'Gmail o correo', 'type="email" maxlength="120" autocomplete="username"')}${c('ct-pw', 'Contraseña', `type="password" minlength="6" maxlength="80" autocomplete="${nueva ? 'new-password' : 'current-password'}"`)}<p class="err" role="alert"></p><button class="btn red">${nueva ? 'Crear cuenta' : 'Entrar'}</button>${cuentaD && nueva ? '<button type="button" class="pg-link" data-ct="entra">Ya tengo cuenta</button>' : !cuentaD && !nueva ? '' : !nueva ? '<button type="button" class="pg-link" data-ct="olvido">He olvidado la contraseña</button>' : ''}</form>`;
  }
  if (!ct.open) ct.showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-a-cuenta]')) { e.preventDefault(); verCuenta(); } });
ct.addEventListener('click', e => {
  const a = e.target === ct ? 'cierra' : e.target.closest('[data-ct]')?.dataset.ct; if (!a) return;
  if (a === 'cierra') ct.close(); if (a === 'sal') { ponSesion(''); ct.close(); toast('Sesión cerrada'); } if (a === 'entra') verCuenta('entra');
  if (a === 'olvido') { verCuenta('nueva'); $('.err', ct).textContent = 'Escribe tus datos otra vez con una contraseña nueva. Tus pedidos se conservan.'; }
});
ct.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = $('.btn', f), m = $('.err', f), mail = $('#ct-mail').value.trim().toLowerCase(), pw = $('#ct-pw').value; if (b.disabled) return; b.disabled = true; m.textContent = '';
  try {
    if (f.dataset.nueva) {
      const s = hex(crypto.getRandomValues(new Uint8Array(16))), x = { nombre: corta($('#ct-nombre').value, 60), tel: corta($('#ct-tel').value, 20), email: mail, s, h: await cifra(pw, s), t: Date.now() };
      if (!x.nombre) throw 'Escribe tu nombre.'; await db.doc(`data/users/${yo}/cuenta`).set({ ...(cuentaD || {}), ...x }); cuentaD = x; ponSesion(mail); ct.close(); toast('Cuenta creada');
    } else { if (!cuentaD || mail !== cuentaD.email || await cifra(pw, cuentaD.s) !== cuentaD.h) throw 'El correo o la contraseña no son correctos.'; ponSesion(mail); ct.close(); toast('Hola, ' + cuentaD.nombre); }
  } catch (x) { m.textContent = typeof x === 'string' ? x : 'No se ha podido guardar. Prueba otra vez.'; b.disabled = false; }
});

/* ---------- arranque ---------- */
/* si la página se actualiza sola, no se pierde lo escrito en los formularios de la web */
const campos = () => $$('#pago-f input:not([name=pago]), [data-book] input, [data-book] select, [data-join] input');
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab: P.tab, f: campos().map(e => e.type === 'radio' ? e.checked : e.value) }));
const vuelve = d => { if (d?.tab && V[d.tab]) P.tab = d.tab; d?.f?.forEach((v, i) => { const e = campos()[i]; if (!e) return; if (typeof v === 'boolean') e.checked = v; else if (v) e.value = v; }); $('#pago-f').onchange({ target: $('[name=modo]') }); if (!box.hidden) pinta(); };
hot?.ready ? hot.ready(vuelve) : vuelve(hot?.data);
ruta();
(async () => {
  if (!window.claude?.use) { db = null; ruta(); return; }
  try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch { db = null; }
  if (!db) { db = null; ruta(); return; }
  try { [dueno, yo] = [!!await user?.isOwner(), await user?.id()]; admin = dueno || !!await user?.canEdit(); } catch {}
  const mal = () => { if (admin) toast('Se ha perdido la conexión. Vuelve a abrir la página.'); };
  db.doc('config/site').onSnapshot(s => { cfg = lee(s) || {}; aplica(); }, mal);
  db.collection('products').onSnapshot(s => { prods = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); aplica(); }, mal);
  db.collection('stock').onSnapshot(s => { for (const k in vendidas) delete vendidas[k]; s.docs.forEach(d => vendidas[d.id] = d.data().v || 0); aplica(); }, mal);
  if (yo && (await user.can?.('data.write').catch(() => null)) !== false) { enviaPedido = P.pide; enviaReserva = P.reserva; pintaPedido(); }
  if (yo) {
    db.doc(`data/users/${yo}/cuenta`).onSnapshot(s => { cuentaD = lee(s); let m = ''; try { m = localStorage.getItem('mh-sesion') || ''; } catch {} sesion = cuentaD && m === cuentaD.email ? m : ''; pintaSesion(); }, () => {});
    db.doc('config/acceso').onSnapshot(s => { P.huellas = lee(s)?.h || []; mirasesion(); }, () => {});
    if (!admin) db.doc('orders/' + yo).onSnapshot(s => { datos = { [yo]: lee(s) || {} }; if (ct.open) verCuenta(); }, () => {});
    $$('[data-a-cuenta]').forEach(e => e.hidden = false);
  }
  mirasesion();
  if (!admin) { ruta(); return; }
  claude.use('assets').then(x => assets = x, () => {}); claude.use('downloads').then(x => { bajar = x; refresca(); }, () => {});
  db.doc('private/clave').onSnapshot(s => { clave = lee(s); claveLista = true; $('#pn-main') && cerrado() && (box.innerHTML = ''); if (!box.hidden) refresca(); }, mal);
  db.doc('private/acceso').onSnapshot(s => { acceso = lee(s)?.l || []; if (P.tab === 'ajustes') refresca(); }, mal);
  db.collection('orders').onSnapshot(s => { datos = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); mira(); refresca(); marcas(); if (ct.open && sesion && !$('form', ct)) verCuenta(); }, mal);
  ruta();
})();
function marcas() { if (visible() && P.tab === 'pedidos' && $('#pn-main')) { const n = pedidos().filter(o => o.estado === 'nuevo').length, b = $('aside [data-id=pedidos]', box); b.toggleAttribute('data-n', !!n); if (n) b.dataset.n = n; } }
}
