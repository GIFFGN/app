// =====================================================================
//  v12 · CESIÓN DE MATERIAL A CLUBES Y ENTIDADES
//  Recorrido: solicitud (club o técnico/a) → la federación acepta o rechaza
//  (con motivo) → proforma (PDF) + contrato nº CES-2026/27-001 firmado por el
//  presidente (firma guardada + sello) → firma el representante de la entidad
//  → acta de entrega → acta de devolución → cerrada.
//  Disponibilidad por unidades: «cesionOcupacion» (cesiones aceptadas +
//  bloqueos a mano de la federación). Sin coste · seguro RC · 30 días.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, dmy, isoDay, addDays, modal, temporadaCorta, pdfLib, fetchBytes, dataUrlBytes, pdfSafe, wrap, es, seasonBar, bindSeason, enTemporada, filtros, bindFiltros, coincide } from './ext-common.js';
import { prepareFile, upload, openPrivate, signaturePad, galeria, bindGaleria, borrarPropioBtn, bindBorrarPropio } from './gestiones.js';
import { CATALOGO, GRUPOS, byId, clausulas, FED } from './cesion-catalogo.js';
import { CLUBES, clubKey } from './v12.js';
// v20: entidades externas (su id de cesión es «ext-<uid>») y solicitudes que hace la federación en nombre de una entidad
const cesId = () => { const C = X.C; const P = C.S.profile || {}; return (C.hasRole('club') || C.hasRole('tecnico')) && P.clubId ? P.clubId : C.hasRole('externo') ? 'ext-' + C.S.user.uid : ''; };
// v20.1 (seguridad): solo imágenes en base64; cualquier otra cosa no se mete en la página
const imgOk = (u) => (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? u : '');
const cesZona = () => (X.C.hasRole('club') ? 'club' : X.C.hasRole('tecnico') ? 'tecnico' : 'externo');

const h = (x) => X.C.href('cesiones', X.C.S.lang, x);
const nm = (it) => (X.C.S.lang === 'es' ? it.es : it.eu);
const ACTIVOS = ['aceptada', 'firma', 'firmada', 'entregada'];
const EST = {
  pendiente: ['Berrikusteko zain', 'Pendiente de revisar', 'wait'], rechazada: ['Ukatua', 'Rechazada', 'bad'], aceptada: ['Onartua', 'Aceptada', 'ok'],
  firma: ['Kontratua sinatzeko prest', 'Contrato listo para firmar', 'wait'], firmada: ['Sinatuta · entregaren zain', 'Firmado · pendiente de entrega', 'ok'],
  entregada: ['Materiala emanda', 'Material entregado', 'ok'], cerrada: ['Itzulita · itxita', 'Devuelto · cerrada', 'off'],
};
const pill = (c) => `<span class="st-pill ${EST[c.estado][2]}">${esc(tx(EST[c.estado][0], EST[c.estado][1]))}</span>`;
const solapa = (a1, a2, b1, b2) => !(a2 < b1 || b2 < a1);
const nItems = (c) => Object.values(c.items || {}).reduce((s, q) => s + q, 0);

/** Unidades libres de cada material entre dos fechas */
async function libres(desde, hasta, excl) {
  const occ = await X.C.api.colList('cesionOcupacion', []).catch(() => []);
  const out = {};
  for (const it of CATALOGO) {
    let u = 0;
    for (const o of occ) if (o.id !== excl && o.items?.[it.id] && solapa(desde, hasta, o.desde, o.hasta)) u += o.items[it.id];
    out[it.id] = Math.max(0, it.q - u);
  }
  return { out, occ };
}

export async function viewCesiones(view, alive, extra) {
  const C = X.C; const staff = C.isStaff(); const clubish = C.hasRole('club') || C.hasRole('tecnico') || C.hasRole('externo');   // v20: + entidad externa
  if (!staff && !clubish) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  const p = String(extra || '').split('/').filter(Boolean);
  if (p[0] === 'nueva' && staff && (p[1] === 'federacion' || !clubish)) return newCesion(view, alive, true);   // v20: la federación en nombre de una entidad
  if (p[0] === 'nueva' && clubish) return newCesion(view, alive, false);
  if (p[0] === 'disponibilidad') return disponibilidad(view, alive, staff);
  if (p[0] === 'firma-presidente' && staff) return firmaPresidente(view, alive);
  if (p[0] === 'federacion' && staff) return listFed(view, alive);
  if (p[0] && p[1] === 'preparar' && staff) return preparar(view, alive, p[0]);
  if (p[0] && (p[1] === 'acta-entrega' || p[1] === 'acta-devolucion') && staff) return acta(view, alive, p[0], p[1] === 'acta-entrega' ? 'E' : 'D');
  if (p[0]) return detail(view, alive, p[0]);
  if (staff && !clubish) return listFed(view, alive);
  return listClub(view, alive);
}

const row = (c) => `<a class="msg-row" href="${h(c.id)}"><span class="msg-t"><strong>${esc(c.evento)}</strong>
  <small>${c.numero ? esc(c.numero) + ' · ' : ''}${X.C.isStaff() ? esc(c.entidad?.nom || '') + ' · ' : ''}${dmy(c.ini)}${c.fin !== c.ini ? '–' + dmy(c.fin) : ''} · ${nItems(c)} ${tx('unitate', 'unidades')}</small></span>${pill(c)}</a>`;

async function listClub(view, alive) {
  const C = X.C; const P = C.S.profile; const zone = cesZona();
  view.innerHTML = loading();
  if (!cesId()) { view.innerHTML = back(C.href('intranet', C.S.lang, `zona/${zone}/gestiones`)) + notice(tx('Zure kontuak ez du klubik esleituta. Idatzi administratzaileari.', 'Tu cuenta no tiene club asignado. Escribe al administrador/a.')); return; }
  let list = []; try { list = await C.api.colList('cesiones', [['clubId', '==', cesId()]]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  list.sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  // v17: por temporada y con los filtros comunes
  const st = (C.S.cesC ||= { tab: 'curso' }); const tabs = TABS_CES;
  const draw = () => { const delTemp = list.filter((c) => enTemporada(st, c.ini || c.fecha));
    const ls = delTemp.filter((c) => tabs[st.tab].includes(c.estado) && coincide(st, c.evento, c.numero, c.lugar));
    view.innerHTML = back(C.href('intranet', C.S.lang, `zona/${zone}/gestiones`)) + `<h1>📦 ${tx('Materialaren lagapena', 'Cesión de material')}</h1>
    <div class="mi-list">${card(h('nueva'), '＋', tx('Eskatu materiala', 'Solicitar material'), tx('Kronometraia, irteerak, LED pantaila…', 'Cronometraje, salidas, pantalla LED…'))}
    ${card(h('disponibilidad'), '📅', tx('Erabilgarritasuna', 'Disponibilidad'), tx('Zer dagoen libre data bakoitzean', 'Qué hay libre en cada fecha'))}</div>
    <h2>${tx('Nire lagapenak', 'Mis cesiones')}</h2>${seasonBar(st)}${filtros({ st, tabs: tabsCes(delTemp) })}
    <div class="card">${ls.length ? ls.map(row).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    bindSeason(view, st, draw); bindFiltros(view, st, draw); };
  draw();
}
const TABS_CES = { pendiente: ['pendiente'], curso: ['aceptada', 'firma', 'firmada', 'entregada'], fin: ['cerrada', 'rechazada'] };
const tabsCes = (l) => [{ k: 'pendiente', label: tx('Berrikusteko', 'Por revisar') }, { k: 'curso', label: tx('Martxan', 'En curso') }, { k: 'fin', label: tx('Amaituak', 'Terminadas') }]
  .map((t) => ({ ...t, n: l.filter((c) => TABS_CES[t.k].includes(c.estado)).length }));

async function listFed(view, alive) {
  const C = X.C; const st = (C.S.cesF ||= { tab: 'pendiente' }); view.innerHTML = loading();
  let list = []; try { list = await C.api.colList('cesiones', []); } catch (e) { view.innerHTML = notice(C.errMsg(e)); return; }
  if (!alive()) return;
  const tabs = TABS_CES;
  const draw = () => {
    const delTemp = list.filter((c) => enTemporada(st, c.ini || c.fecha));
    const ls = delTemp.filter((c) => tabs[st.tab].includes(c.estado) && coincide(st, c.evento, c.numero, c.entidad?.nom, c.lugar)).sort((a, b) => (a.ini || '').localeCompare(b.ini || ''));
    view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>📦 ${tx('Materialaren lagapena', 'Cesión de material')}</h1>
      <div class="mi-list">${card(h('nueva/federacion'), '＋', tx('Eskaera berria (erakunde baten izenean)', 'Nueva solicitud (en nombre de una entidad)'), tx('Federazioak betetzen du; ordezkariak gailu honetan sinatzen du', 'La rellena la federación; la persona representante firma en este dispositivo'))}
      ${card(h('disponibilidad'), '📅', tx('Erabilgarritasuna eta blokeoak', 'Disponibilidad y bloqueos'), '')}
      ${card(h('firma-presidente'), '✍️', tx('Presidentearen sinadura', 'Firma del presidente'), FED.presidente)}</div>
      ${seasonBar(st)}${filtros({ st, tabs: tabsCes(delTemp) })}
      <div class="card">${ls.length ? ls.map(row).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    bindSeason(view, st, draw); bindFiltros(view, st, draw);
  };
  draw();
}

// ---------------------------------------------------------------------
//  Solicitud
// ---------------------------------------------------------------------
async function newCesion(view, alive, porFed) {
  const C = X.C; const P = C.S.profile; const F = porFed ? {} : (P.datosFiscales || {});
  if (!porFed && !cesId()) { view.innerHTML = back(h('')) + notice(tx('Zure kontuak ez du klubik esleituta.', 'Tu cuenta no tiene club asignado.')); return; }
  const g = (k, d = '') => esc(F[k] ?? d);
  view.innerHTML = back(porFed ? h('federacion') : h('')) + `<h1>＋ ${tx('Eskatu materiala', 'Solicitar material')}</h1>
    ${porFed ? `<div class="card notice">👤 ${tx('Federazioak erakunde baten izenean betetzen du. Kontratua prest dagoenean, erakundearen ordezkariak gailu honetan sinatuko du.', 'La federación la rellena en nombre de una entidad. Cuando el contrato esté listo, la persona representante de la entidad lo firmará en este dispositivo.')}</div>` : ''}
    <form id="ns" class="form">
      <section class="card form"><h3>${tx('Erakundea', 'Entidad')}</h3>
        ${porFed ? `<label>${tx('Zerrendako kluba edo beste erakunde bat', 'Club de la lista u otra entidad')}<select name="ent"><option value="">— ${tx('Beste erakunde bat', 'Otra entidad')} —</option>${CLUBES.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>` : ''}
        <label>${tx('Mota', 'Tipo')}<select name="tipo">${['Club deportivo', 'Asociación', 'Ayuntamiento', 'Centro escolar', 'Empresa', 'Otra'].map((t) => `<option ${F.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>${tx('Izena', 'Nombre')}<input name="nom" value="${g('nom', P.club || '')}" required maxlength="120"></label>
        <div class="two"><label>NIF/CIF<input name="nif" value="${g('nif')}" required maxlength="15"></label><label>${tx('Telefonoa', 'Teléfono')}<input name="tel" value="${g('tel')}" maxlength="20"></label></div>
        <label>${tx('Helbidea', 'Dirección')}<input name="dir" value="${g('dir')}" maxlength="140"></label>
        <div class="two"><label>${tx('PK', 'CP')}<input name="cp" value="${g('cp')}" maxlength="5"></label><label>${tx('Herria', 'Localidad')}<input name="loc" value="${g('loc')}" maxlength="60"></label></div>
        <label>${tx('Posta elektronikoa', 'Correo electrónico')}<input name="mail" type="email" value="${g('mail', C.S.user.email)}" maxlength="120"></label>
        ${porFed ? '' : `<label class="check"><input type="checkbox" name="guardar" checked> ${tx('Gorde datu fiskal hauek hurrengorako', 'Guardar estos datos fiscales para la próxima vez')}</label>`}</section>
      <section class="card form"><h3>${tx('Ekitaldia', 'Evento')}</h3>
        <label>${tx('Txapelketa edo ekitaldia', 'Competición o evento')}<input name="evento" required maxlength="140"></label>
        <label>${tx('Lekua', 'Lugar')}<input name="lugar" required maxlength="140"></label>
        <div class="two"><label>${tx('Hasiera', 'Inicio')}<input type="date" name="ini" required></label><label>${tx('Amaiera', 'Fin')}<input type="date" name="fin" required></label></div>
        <div class="two"><label>${tx('Materiala jasotzeko eguna', 'Día de recogida del material')}<input type="date" name="entrega" required></label><label>${tx('Itzultzeko eguna', 'Día de devolución')}<input type="date" name="devolucion" required></label></div></section>
      <section class="card form"><h3>${tx('Materiala', 'Material')}</h3><p class="fine" id="ns-help">${tx('Lehenik aukeratu jasotzeko eta itzultzeko egunak: zenbat unitate dauden libre ikusiko duzu.', 'Elige antes los días de recogida y devolución: verás cuántas unidades hay libres.')}</p><div id="ns-items"></div></section>
      <section class="card form"><h3>${tx('Oharrak', 'Observaciones')}</h3><textarea name="obs" rows="3" maxlength="1500"></textarea>
        <p class="fine">ℹ️ ${tx('Garraioa, muntaketa eta langile teknikoak ez daude lagapenean sartuta; behar badituzu, idatzi hemen eta aparte aurrekontatuko dira.', 'El transporte, el montaje y el personal técnico no están incluidos en la cesión; si los necesitas, indícalo aquí y se presupuestan aparte.')}</p></section>
      <button class="btn" id="ns-send">${tx('Bidali eskaera', 'Enviar solicitud')}</button></form>`;
  const f = view.querySelector('#ns'); const sel = {};
  if (porFed) f.ent.onchange = () => { if (f.ent.value) { f.nom.value = f.ent.value; f.tipo.value = 'Club deportivo'; } };
  const drawItems = async () => {
    const a = f.entrega.value; const b = f.devolucion.value; const box = view.querySelector('#ns-items');
    if (!a || !b || b < a) { box.innerHTML = ''; return; }
    box.innerHTML = loading(); const { out } = await libres(a, b);
    box.innerHTML = Object.keys(GRUPOS).map((gk) => `<h4 class="grp-h">${esc(GRUPOS[gk][C.S.lang])}</h4>` + CATALOGO.filter((i) => i.g === gk).map((it) => {
      const free = out[it.id]; if ((sel[it.id] || 0) > free) sel[it.id] = free;
      return `<div class="ces-it ${free ? '' : 'off'}"><span class="n">${esc(nm(it))}${it.d ? `<small>${esc(it.d[C.S.lang])}</small>` : ''}<small>${free ? `${tx('Libre', 'Libres')}: ${free}/${it.q}` : tx('Ez dago libre data horietan', 'No disponible en esas fechas')}</small></span>
        <span class="qty">${free ? `<button type="button" data-m="${it.id}">−</button><b>${sel[it.id] || 0}</b><button type="button" data-p="${it.id}" data-max="${free}">＋</button>` : ''}</span></div>`; }).join('')).join('');
    box.querySelectorAll('[data-p]').forEach((bt) => { bt.onclick = () => { const k = bt.dataset.p; sel[k] = Math.min(+bt.dataset.max, (sel[k] || 0) + 1); bt.previousElementSibling.textContent = sel[k]; }; });
    box.querySelectorAll('[data-m]').forEach((bt) => { bt.onclick = () => { const k = bt.dataset.m; sel[k] = Math.max(0, (sel[k] || 0) - 1); bt.nextElementSibling.textContent = sel[k]; }; });
  };
  f.ini.onchange = () => { if (!f.fin.value) f.fin.value = f.ini.value; if (!f.entrega.value) f.entrega.value = addDays(f.ini.value, -1); if (!f.devolucion.value) f.devolucion.value = addDays(f.fin.value || f.ini.value, 1); drawItems(); };
  f.fin.onchange = () => { if (!f.devolucion.value || f.devolucion.value < f.fin.value) f.devolucion.value = addDays(f.fin.value, 1); drawItems(); };
  f.entrega.onchange = drawItems; f.devolucion.onchange = drawItems;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const items = Object.fromEntries(Object.entries(sel).filter(([, q]) => q > 0));
    if (!Object.keys(items).length) return C.toast(tx('Aukeratu materialen bat.', 'Elige algún material.'), 'error');
    if (f.fin.value < f.ini.value || f.devolucion.value < f.entrega.value) return C.toast(tx('Begiratu datak.', 'Revisa las fechas.'), 'error');
    const ent = Object.fromEntries(['tipo', 'nom', 'nif', 'dir', 'cp', 'loc', 'tel', 'mail'].map((k) => [k, f[k].value.trim()]));
    const btn = view.querySelector('#ns-send'); btn.disabled = true;
    try {
      if (!porFed && f.guardar.checked) { await C.api.saveMyFiscal(C.S.user.uid, ent); P.datosFiscales = ent; }
      if (porFed && !ent.nom) throw new Error(tx('Idatzi erakundearen izena.', 'Escribe el nombre de la entidad.'));
      const cid = porFed ? (f.ent.value ? clubKey(f.ent.value) : 'fed-' + clubKey(ent.nom)) : cesId();
      const id = await C.api.colAdd('cesiones', { clubId: cid, club: porFed ? (f.ent.value || ent.nom) : (P.club || ent.nom), uid: C.S.user.uid, solicitante: C.fullName(P), email: C.S.user.email, idioma: C.S.lang,
        rolSolicitante: porFed ? 'personal' : cesZona(), porFederacion: !!porFed, entidad: ent, evento: f.evento.value.trim(), lugar: f.lugar.value.trim(), ini: f.ini.value, fin: f.fin.value,
        entrega: f.entrega.value, devolucion: f.devolucion.value, items, obs: f.obs.value.trim(), estado: 'pendiente', avisoFed: !porFed, avisoClub: false, temporada: temporadaCorta(new Date(f.ini.value)) });
      C.toast(tx('Eskaera bidalita.', 'Solicitud enviada.'), 'ok'); location.hash = h(id);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
}

// ---------------------------------------------------------------------
//  Detalle
// ---------------------------------------------------------------------
function timeline(c) {
  if (c.estado === 'rechazada') return `<div class="notice card warn">✕ ${tx('Ukatua', 'Rechazada')}${c.motivoRechazo ? `: ${esc(c.motivoRechazo)}` : ''}</div>`;
  const ord = ['pendiente', 'aceptada', 'firma', 'firmada', 'entregada', 'cerrada']; const k = ord.indexOf(c.estado);
  const pasos = [[tx('Eskaera bidalita', 'Solicitud enviada'), 0], [tx('Federazioak onartua', 'Aceptada por la federación'), 1], [tx('Kontratua eta proforma bidalita', 'Contrato y proforma enviados'), 2],
    [tx('Erakundeak sinatua', 'Firmado por la entidad'), 3], [tx('Entrega-akta', 'Acta de entrega'), 4], [tx('Itzultze-akta', 'Acta de devolución'), 5]];
  return `<ul class="tl">${pasos.map(([t, i]) => `<li class="${k >= i ? 'd' : k + 1 === i ? 'now' : ''}"><span class="dot">${k >= i ? '✓' : ''}</span>${t}</li>`).join('')}</ul>`;
}
async function detail(view, alive, id) {
  const C = X.C; const staff = C.isStaff(); view.innerHTML = loading();
  let c = null; try { c = await C.api.colGet('cesiones', id); } catch (e) { console.warn(e); }
  if (!alive()) return;
  if (!c) { view.innerHTML = notice(C.t('notFound')); return; }
  const ref = { col: 'cesiones', id }; const mine = c.clubId && c.clubId === C.S.profile.clubId;
  const docs = [
    c.numero && c.estado !== 'pendiente' ? `<button class="btn small secondary" id="d-con">📄 ${tx('Kontratua', 'Contrato')} ${esc(c.numero)}</button>` : '',
    c.proforma?.pdfId ? `<button class="btn small secondary" data-f="${c.proforma.pdfId}">🧾 Proforma ${esc(c.proforma.numero)}</button>` : '',
    c.actaE?.pdfId ? `<button class="btn small secondary" data-f="${c.actaE.pdfId}">📋 ${tx('Entrega-akta', 'Acta de entrega')}</button>` : '',
    c.actaD?.pdfId ? `<button class="btn small secondary" data-f="${c.actaD.pdfId}">📋 ${tx('Itzultze-akta', 'Acta de devolución')}</button>` : '',
  ].join('');
  view.innerHTML = back(staff && !mine ? h('federacion') : h('')) + `<h1>📦 ${esc(c.evento)}</h1><p>${pill(c)} ${c.numero ? `<span class="tipo-tag">${esc(c.numero)}</span>` : ''}</p>
    ${timeline(c)}
    <section class="card"><p><b>${esc(c.entidad?.nom)}</b> · ${esc(c.entidad?.nif)}${staff ? ` · ${esc(c.solicitante)} (${esc(C.ROLE_ONE[c.rolSolicitante]?.[C.S.lang] || '')}) · ${esc(c.email || '')}` : ''}</p>
      <p>📍 ${esc(c.lugar)} · 🗓️ ${dmy(c.ini)}${c.fin !== c.ini ? '–' + dmy(c.fin) : ''}</p>
      <p class="fine">${tx('Jasotzea', 'Recogida')}: ${dmy(c.entrega)} · ${tx('Itzultzea', 'Devolución')}: ${dmy(c.devolucion)}</p>
      ${Object.entries(c.items).map(([k, q]) => `<div class="ces-it"><span class="n">${esc(nm(byId(k)))}</span><b>${q}</b></div>`).join('')}
      ${c.obs ? `<p class="fine">💬 ${esc(c.obs)}</p>` : ''}</section>
    ${docs ? `<section class="card"><h3>${tx('Dokumentuak', 'Documentos')}</h3>${docs}</section>` : ''}
    ${['actaE', 'actaD'].map((k) => (c[k]?.fotos?.length ? `<section class="card"><h3>📷 ${k === 'actaE' ? tx('Entrega-aktako argazkiak', 'Fotos del acta de entrega') : tx('Itzultze-aktako argazkiak', 'Fotos del acta de devolución')}</h3>${galeria(c[k].fotos.map((fid, i) => ({ id: fid, mime: 'image/jpeg', nombre: `${k}-${i + 1}.jpg` })), { key: k })}</section>` : '')).join('')}
    <div id="ces-act"></div>
    ${c.uid === C.S.user.uid && ['pendiente', 'rechazada'].includes(c.estado) ? borrarPropioBtn(tx('Eskaera hau ezabatu', 'Borrar esta solicitud')) : ''}`;
  bindBorrarPropio(view, { col: 'cesiones', id, titulo: tx('Lagapen-eskaera ezabatu', 'Borrar la solicitud de cesión'),   // v19: solo antes del contrato
    borra: [tx('Material-eskaera', 'La solicitud de material')], despues: () => { location.hash = h(''); } });
  ['actaE', 'actaD'].forEach((k) => bindGaleria(view, (c[k]?.fotos || []).map((fid, i) => ({ id: fid, mime: 'image/jpeg', nombre: `${k}-${i + 1}.jpg` })), ref, { key: k }));   // v18
  view.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => openPrivate(b.dataset.f, ref, b.textContent.trim()); });
  view.querySelector('#d-con')?.addEventListener('click', () => (c.contratoPdfId ? openPrivate(c.contratoPdfId, ref, c.numero) : showContrato(c)));
  const act = view.querySelector('#ces-act');
  if (staff) {
    if (c.estado === 'pendiente') {
      act.innerHTML = `<a class="btn ok" href="${h(id + '/preparar')}">✔ ${tx('Onartu eta kontratua prestatu', 'Aceptar y preparar el contrato')}</a>
        <form class="card form" id="rech"><label>${tx('Ukatzeko arrazoia (erakundeak jasoko du)', 'Motivo del rechazo (lo recibe la entidad)')}<textarea name="m" rows="2" required maxlength="600"></textarea></label><button class="btn danger">✕ ${tx('Ukatu', 'Rechazar')}</button></form>`;
      act.querySelector('#rech').onsubmit = async (e) => { e.preventDefault();
        try { await C.api.colUpdate('cesiones', id, { estado: 'rechazada', motivoRechazo: e.target.m.value.trim(), avisoClub: true, revisadoPor: C.S.user.uid }); C.toast(C.t('saved'), 'ok'); detail(view, alive, id); } catch (err) { toastErr(err); } };
    } else if (c.estado === 'firma' && c.porFederacion) { /* v20: firma la persona representante en este dispositivo (más abajo) */ }
    else if (c.estado === 'firma') act.innerHTML = notice(tx('Erakundearen sinaduraren zain. Mugikorrean eta posta elektronikoz abisatu zaio.', 'Esperando la firma de la entidad. Se le ha avisado por móvil y correo.'));
    else if (c.estado === 'firmada') act.innerHTML = `<a class="btn" href="${h(id + '/acta-entrega')}">📋 ${tx('Egin entrega-akta', 'Hacer el acta de entrega')}</a>`;
    else if (c.estado === 'entregada') act.innerHTML = `<a class="btn" href="${h(id + '/acta-devolucion')}">📋 ${tx('Egin itzultze-akta', 'Hacer el acta de devolución')}</a>`;
  }
  if ((mine || (staff && c.porFederacion)) && c.estado === 'firma') signForm(act, c, () => detail(view, alive, id));
}

// ---------------------------------------------------------------------
//  Preparar contrato (federación)
// ---------------------------------------------------------------------
async function preparar(view, alive, id) {
  const C = X.C; view.innerHTML = loading();
  const [c, firma] = await Promise.all([C.api.colGet('cesiones', id), C.api.colGet('config', 'firmaPresidente').catch(() => null)]);
  if (!alive()) return;
  if (!c || c.estado !== 'pendiente') { location.hash = h(id); return; }
  const { out } = await libres(c.entrega, c.devolucion, id);
  const falta = Object.entries(c.items).filter(([k, q]) => out[k] < q);
  view.innerHTML = back(h(id)) + `<h1>${tx('Kontratua prestatu', 'Preparar el contrato')}</h1>
    ${falta.length ? notice('⚠️ ' + tx('Kontuz: data horietan ez dago nahikoa unitate: ', 'Atención: en esas fechas no hay unidades suficientes de: ') + falta.map(([k]) => esc(nm(byId(k)))).join(', ')) : ''}
    <form id="pp" class="form">
      <section class="card form"><h3>1 · Proforma</h3><p class="fine">${tx('Kontratu-zenbakia automatikoa da (CES-' + temporadaCorta(new Date(c.ini)) + '-…).', 'El número de contrato es automático (CES-' + temporadaCorta(new Date(c.ini)) + '-…).')}</p>
        <label>${tx('Proforma fakturaren zenbakia', 'Nº de factura proforma')}<input name="prof" required maxlength="30" placeholder="2027P000001"></label>
        <label class="btn small secondary file-btn">📎 ${tx('Igo proformaren PDFa', 'Subir el PDF de la proforma')}<input type="file" name="pdf" accept="application/pdf" hidden></label><span class="fine" id="pp-pdf"></span></section>
      <section class="card form"><h3>2 · ${tx('Zenbatekoak (I. eranskina)', 'Importes (Anexo I)')}</h3><div class="table-wrap"><table class="t"><tr><th>${tx('Materiala', 'Material')}</th><th>${tx('Kop.', 'Cant.')}</th><th>${tx('Garbia €', 'Neto €')}</th><th>${tx('Ordezte-balioa €', 'Valor reposición €')}</th></tr>
        ${Object.entries(c.items).map(([k, q]) => `<tr><td>${esc(nm(byId(k)))}</td><td>${q}</td><td><input inputmode="decimal" data-neto="${k}" value="${byId(k).neto}"></td><td><input inputmode="decimal" data-rep="${k}" value="${byId(k).rep}"></td></tr>`).join('')}</table></div>
        <p class="fine">${tx('Behin-behineko balioak (0) benetakoak izan arte.', 'Valores provisionales (0) hasta tener los definitivos.')}</p></section>
      <section class="card form"><h3>3 · ${tx('Baldintzak', 'Condiciones')}</h3><p class="fine">✔ ${tx('Lagapena doakoa da (proforma kontabilitaterako bakarrik).', 'Cesión sin coste (proforma solo a efectos contables).')}</p>
        <label class="check"><input type="checkbox" name="seguro" checked> ${tx('Erantzukizun zibileko asegurua eskatu', 'Exigir seguro de responsabilidad civil')}</label>
        <label>${tx('Kalteak konpontzeko edo ordezteko epea (egunak)', 'Plazo para reparar o reponer daños (días)')}<input name="plazo" type="number" min="1" max="365" value="30"></label></section>
      <section class="card form"><h3>4 · ${tx('Federazioaren sinadura', 'Firma de la federación')}</h3>
        ${firma?.png ? `<div class="sello-prev"><img src="logo-gif-completo.png" class="sello-bg" alt=""><img src="${imgOk(firma.png)}" class="sello-fg" alt=""></div>
          <label class="check"><input type="checkbox" name="ok" required> ${tx(`${FED.presidente} presidentearen sinadura eta zigilua jarri eta bidali`, `Aplicar la firma del presidente, ${FED.presidente}, y el sello, y enviar`)}</label>`
          : notice(tx('Oraindik ez dago presidentearen sinadurarik gordeta. ', 'Todavía no hay firma del presidente guardada. ') + `<a href="${h('firma-presidente')}">${tx('Igo hemen', 'Súbela aquí')} ›</a>`)}</section>
      <button class="btn" ${firma?.png ? '' : 'disabled'} id="pp-send">${tx('Sinatu eta bidali erakundeari', 'Firmar y enviar a la entidad')}</button></form>`;
  const f = view.querySelector('#pp'); let pdf = null;
  f.pdf.onchange = (e) => { pdf = e.target.files[0] || null; view.querySelector('#pp-pdf').textContent = pdf ? '✔ ' + pdf.name : ''; };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!pdf) return C.toast(tx('Igo proformaren PDFa.', 'Sube el PDF de la proforma.'), 'error');
    const btn = view.querySelector('#pp-send'); btn.disabled = true; btn.textContent = tx('Bidaltzen…', 'Enviando…');
    try {
      const temp = c.temporada || temporadaCorta(new Date(c.ini));
      const up = await upload(pdf, { tipo: 'cesion', temporada: temp, carpeta: c.entidad.nom });
      const n = await C.api.nextCounter('ces-' + temp.replace('/', '-'));
      const numero = `CES-${temp}-${String(n).padStart(3, '0')}`;
      const importes = Object.fromEntries(Object.keys(c.items).map((k) => [k, { neto: Number(String(f.querySelector(`[data-neto="${k}"]`).value).replace(',', '.')) || 0, rep: Number(String(f.querySelector(`[data-rep="${k}"]`).value).replace(',', '.')) || 0 }]));
      await C.api.colUpdate('cesiones', id, { estado: 'firma', numero, temporada: temp, proforma: { numero: f.prof.value.trim(), pdfId: up.id }, importes,
        condiciones: { sinCoste: true, seguro: f.seguro.checked, plazo: +f.plazo.value || 30 },
        firmaFed: { png: firma.png, nombre: FED.presidente, tramitadoPor: C.fullName(C.S.profile), uid: C.S.user.uid, fecha: Date.now() }, avisoClub: true });
      await C.api.colSet('cesionOcupacion', id, { items: c.items, desde: c.entrega, hasta: c.devolucion, cesion: numero }, false);
      C.toast(tx('Bidalita. Erakundeari abisatu zaio.', 'Enviado. Se ha avisado a la entidad.'), 'ok'); location.hash = h(id);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
}

async function firmaPresidente(view, alive) {
  const C = X.C; view.innerHTML = loading();
  const firma = await C.api.colGet('config', 'firmaPresidente').catch(() => null);
  if (!alive()) return;
  view.innerHTML = back(h('federacion')) + `<h1>✍️ ${tx('Presidentearen sinadura', 'Firma del presidente')}</h1>
    <section class="card"><p>${esc(FED.presidente)}</p>${firma?.png ? `<div class="sello-prev"><img src="logo-gif-completo.png" class="sello-bg" alt=""><img src="${imgOk(firma.png)}" class="sello-fg" alt=""></div><p class="fine">${C.fmtDate(firma.actualizado)}</p>` : `<p class="muted">${tx('Ez dago gordeta.', 'No está guardada.')}</p>`}
      <p class="fine">🔒 ${tx('Sinadura datu-basean gordetzen da, GIFeko langileek eta administratzaileak bakarrik irakur dezakete. Ez dago GitHub-en.', 'La firma se guarda en la base de datos y solo la pueden leer el personal GIF y el administrador/a. No está en GitHub.')}</p>
      ${C.isAdmin() ? `<label class="btn small secondary file-btn">📎 ${tx('Igo sinaduraren PNGa (atze-gardena)', 'Subir el PNG de la firma (fondo transparente)')}<input type="file" id="fp" accept="image/png" hidden></label>` : `<p class="fine">${tx('Administratzaileak bakarrik alda dezake.', 'Solo el administrador/a puede cambiarla.')}</p>`}</section>`;
  view.querySelector('#fp')?.addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 600 * 1024) return C.toast(tx('Irudia handiegia da (gehienez 600 KB).', 'La imagen es demasiado grande (máx. 600 KB).'), 'error');
    const png = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
    try { await C.api.colSet('config', 'firmaPresidente', { png, nombre: FED.presidente, por: C.S.user.uid }, false); C.toast(C.t('saved'), 'ok'); firmaPresidente(view, alive); } catch (err) { toastErr(err); }
  });
}

// ---------------------------------------------------------------------
//  Contrato: vista en pantalla y firma del representante
// ---------------------------------------------------------------------
function showContrato(c) {
  const e = c.entidad || {};
  modal(`<button class="link" data-close>✕</button><div class="contrato">
    <p class="fine right">${tx('Kontratua', 'Contrato')} ${esc(c.numero)} · Proforma ${esc(c.proforma?.numero || '')}</p>
    <h2>${tx('MATERIALA ALDI BATERAKO ERABILTZEKO LAGAPEN KONTRATUA', 'CONTRATO DE CESIÓN TEMPORAL DE USO DE MATERIAL')}</h2>
    <p>${tx('Alde batetik', 'De una parte')}, <b>${esc(FED.presidente)}</b>, ${tx('presidente gisa, ', 'en calidad de presidente, en nombre de la ')}<b>${esc(FED.nombre)}</b> (CIF ${FED.cif}).</p>
    <p>${tx('Bestetik', 'De otra parte')}, ${esc(c.rep?.nombre || tx('[ordezkaria]', '[representante]'))}, ${tx('NAN', 'DNI')} ${esc(c.rep?.dni || '—')}, ${esc(c.rep?.cargo || '[cargo]')}, <b>${esc(e.nom)}</b> (${esc(e.nif)}).</p>
    <p>${tx('Ekitaldia', 'Evento')}: <b>${esc(c.evento)}</b> · ${esc(c.lugar)} · ${dmy(c.ini)}${c.fin !== c.ini ? '–' + dmy(c.fin) : ''}</p>
    ${clausulas(c).map((k) => `<p><b>${esc(es() ? k[2] : k[0])}.</b> ${esc(es() ? k[3] : k[1])}</p>`).join('')}
    <h4>${tx('I. eranskina · Lagatako materiala', 'Anexo I · Material cedido')}</h4>
    <table class="t">${Object.entries(c.items).map(([k, q]) => `<tr><td>${esc(nm(byId(k)))}</td><td>${q}</td><td>${(c.importes?.[k]?.rep ?? 0).toLocaleString('es-ES')} €</td></tr>`).join('')}</table>
    <div class="firmas"><div><div class="sello-prev sm"><img src="logo-gif-completo.png" class="sello-bg" alt="">${imgOk(c.firmaFed?.png) ? `<img src="${imgOk(c.firmaFed.png)}" class="sello-fg" alt="">` : ''}</div><b>${tx('Federazioaren izenean', 'Por la federación')}</b><br>${esc(FED.presidente)}</div>
      <div>${imgOk(c.rep?.firma) ? `<img src="${imgOk(c.rep.firma)}" class="sig-img" alt="">` : '<span class="muted">[…]</span>'}<br><b>${tx('Lagapen-hartzailearen izenean', 'Por el cesionario')}</b><br>${esc(c.rep?.nombre || '')}</div></div>
    <p class="fine">${tx('Testu osoa euskaraz eta gaztelaniaz dago PDFan.', 'El PDF incluye el texto completo en euskera y castellano.')}</p></div>`);
}
function signForm(box, c, done) {
  const C = X.C; const P = C.S.profile; const pf = !!c.porFederacion;   // v20: en nombre de la entidad → firma su representante aquí
  box.innerHTML = `<form class="card form sign-box" id="sg"><h3>✍️ ${tx('Kontratua sinatu', 'Firma del contrato')}</h3>
    <p class="fine">${pf ? tx('Erakundearen ordezkariak sinatzen du gailu honetan: idatzi bere datuak eta eman gailua sinatzeko.', 'Firma la persona representante de la entidad en este dispositivo: escribe sus datos y pásale el dispositivo para firmar.') : tx('Irakurri kontratua eta proforma. Erakundea ordezkatzen duenak sinatu behar du.', 'Revisa el contrato y la proforma. Debe firmar quien representa a la entidad.')}</p>
    <button type="button" class="btn small secondary" id="sg-see">📄 ${tx('Ikusi kontratua', 'Ver el contrato')}</button>
    <label>${tx('Izen-abizenak', 'Nombre y apellidos')}<input name="nombre" value="${pf ? '' : esc(C.fullName(P))}" required maxlength="100"></label>
    <div class="two"><label>${tx('NAN', 'DNI')}<input name="dni" required maxlength="12" value="${pf ? '' : esc(P.datosPago?.dni || '')}"></label><label>${tx('Kargua', 'Cargo')}<input name="cargo" required maxlength="60" placeholder="${tx('Presidentea', 'Presidente/a')}"></label></div>
    <canvas class="sig" id="sg-sig"></canvas><div class="sig-bar"><span>${tx('Sinatu hemen', 'Firma aquí')}</span><button type="button" class="link" id="sg-clr">${tx('Garbitu', 'Borrar')}</button></div>
    <label class="check"><input type="checkbox" name="acepto" required> ${tx('Kontratua irakurri dut eta erakundearen izenean onartzen dut.', 'He leído el contrato y lo acepto en nombre de la entidad.')}</label>
    <button class="btn" id="sg-btn" disabled>${tx('Sinatu kontratua', 'Firmar el contrato')}</button>
    <p class="fine">${tx('Data, ordua eta zure erabiltzailea gordetzen dira (sinadura elektroniko sinplea).', 'Se guarda la fecha, la hora y tu usuario (firma electrónica simple).')}</p></form>`;
  let signed = false; const btn = box.querySelector('#sg-btn');
  const sig = signaturePad(box.querySelector('#sg-sig'), () => { signed = true; btn.disabled = false; });
  box.querySelector('#sg-clr').onclick = () => { sig.clear(); signed = false; btn.disabled = true; };
  box.querySelector('#sg-see').onclick = () => showContrato(c);
  box.querySelector('#sg').onsubmit = async (e) => {
    e.preventDefault(); if (!signed) return;
    const f = e.target; btn.disabled = true; btn.textContent = tx('PDFa egiten…', 'Generando el PDF…');
    try {
      const rep = { nombre: f.nombre.value.trim(), dni: f.dni.value.trim().toUpperCase(), cargo: f.cargo.value.trim(), firma: sig.toPng(), uid: C.S.user.uid, fecha: Date.now() };
      const full = { ...c, rep };
      const bytes = await buildContratoPdf(full);
      const up = await upload(new File([bytes], `${c.numero}.pdf`, { type: 'application/pdf' }), { tipo: 'cesion', temporada: c.temporada, carpeta: c.entidad.nom });
      await C.api.colUpdate('cesiones', c.id, { estado: 'firmada', rep, contratoPdfId: up.id, avisoFed: true, avisoClub: true, ...(pf ? { firmadoEnFederacion: true } : {}) });
      C.toast(tx('Sinatuta. PDFa bi aldeei bidaliko zaie.', 'Firmado. El PDF se enviará a las dos partes.'), 'ok'); done();
    } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Sinatu kontratua', 'Firmar el contrato'); }
  };
}

// ---------------------------------------------------------------------
//  Actas de entrega y devolución (en el mismo móvil)
// ---------------------------------------------------------------------
async function acta(view, alive, id, tipo) {
  const C = X.C; view.innerHTML = loading();
  const c = await C.api.colGet('cesiones', id).catch(() => null);
  if (!alive()) return;
  if (!c || c.estado !== (tipo === 'E' ? 'firmada' : 'entregada')) { location.hash = h(id); return; }
  const fotos = [];
  view.innerHTML = back(h(id)) + `<h1>📋 ${tipo === 'E' ? tx('Entrega-akta', 'Acta de entrega') : tx('Itzultze-akta', 'Acta de devolución')}</h1>
    <form id="ac" class="form"><section class="card form"><h3>${esc(c.entidad.nom)} · ${esc(c.numero)}</h3><p class="fine">${tx('Egiaztatu elkarrekin material bakoitza. Zerbait ondo ez badago, kendu marka eta idatzi zer gertatzen den.', 'Comprobad juntos cada material. Si algo no está bien, desmarca y anota qué le pasa.')}</p>
      ${Object.entries(c.items).map(([k, q]) => `<div class="ces-it chk"><input type="checkbox" data-chk="${k}" checked><span class="n">${esc(nm(byId(k)))}<small>${tx('Kopurua', 'Cantidad')}: ${q}</small><input data-obs="${k}" placeholder="${tx('Zer gertatzen zaio?', '¿Qué le pasa?')}" hidden maxlength="200"></span></div>`).join('')}
      <label>${tx('Ohar orokorrak', 'Anotaciones generales')}<textarea name="nota" rows="2" maxlength="1000"></textarea></label>
      <label class="btn small secondary file-btn">📷 ${tx('Gehitu argazkia (aukerakoa)', 'Añadir foto (opcional)')}<input type="file" id="ac-f" accept="image/*" capture="environment" multiple hidden></label><div class="att-list" id="ac-l"></div></section>
      <section class="card form"><h3>${tx('Ordezkariaren adostasuna (mugikor honetan)', 'Conformidad del representante (en este móvil)')}</h3>
        <div class="two"><label>${tx('Izen-abizenak', 'Nombre y apellidos')}<input name="nom" value="${esc(c.rep?.nombre || '')}" required></label><label>${tx('NAN', 'DNI')}<input name="dni" value="${esc(c.rep?.dni || '')}" required></label></div>
        <canvas class="sig" id="ac-sig"></canvas><div class="sig-bar"><span>${tx('Sinatu hemen', 'Firma aquí')}</span><button type="button" class="link" id="ac-clr">${tx('Garbitu', 'Borrar')}</button></div></section>
      <button class="btn" id="ac-btn" disabled>${tx('Sinatu eta gorde akta', 'Firmar y guardar el acta')}</button></form>`;
  view.querySelectorAll('[data-chk]').forEach((cb) => { cb.onchange = () => { view.querySelector(`[data-obs="${cb.dataset.chk}"]`).hidden = cb.checked; }; });
  view.querySelector('#ac-f').onchange = async (e) => { for (const f of e.target.files) fotos.push(await prepareFile(f)); e.target.value = '';
    view.querySelector('#ac-l').innerHTML = fotos.map((f) => `<span class="att">📷 ${esc(f.name.slice(0, 20))}</span>`).join(''); };
  let signed = false; const btn = view.querySelector('#ac-btn');
  const sig = signaturePad(view.querySelector('#ac-sig'), () => { signed = true; btn.disabled = false; });
  view.querySelector('#ac-clr').onclick = () => { sig.clear(); signed = false; btn.disabled = true; };
  view.querySelector('#ac').onsubmit = async (e) => {
    e.preventDefault(); if (!signed) return; const f = e.target; btn.disabled = true; btn.textContent = tx('Gordetzen…', 'Guardando…');
    try {
      const chk = {}; const obs = {};
      view.querySelectorAll('[data-chk]').forEach((cb) => { chk[cb.dataset.chk] = cb.checked; const o = view.querySelector(`[data-obs="${cb.dataset.chk}"]`).value.trim(); if (!cb.checked && o) obs[cb.dataset.chk] = o; });
      const fotoIds = []; for (const ph of fotos) fotoIds.push((await upload(ph, { tipo: 'cesion', temporada: c.temporada, carpeta: c.entidad.nom })).id);
      const a = { chk, obs, nota: f.nota.value.trim(), nombre: f.nom.value.trim(), dni: f.dni.value.trim().toUpperCase(), firma: sig.toPng(), fotos: fotoIds, fecha: Date.now(), por: C.fullName(C.S.profile) };
      const bytes = await buildActaPdf(c, a, tipo);
      const up = await upload(new File([bytes], `${c.numero}-acta-${tipo === 'E' ? 'entrega' : 'devolucion'}.pdf`, { type: 'application/pdf' }), { tipo: 'cesion', temporada: c.temporada, carpeta: c.entidad.nom });
      a.pdfId = up.id;
      await C.api.colUpdate('cesiones', id, { [tipo === 'E' ? 'actaE' : 'actaD']: a, estado: tipo === 'E' ? 'entregada' : 'cerrada', avisoClub: true });
      if (tipo === 'D') await C.api.colDel('cesionOcupacion', id).catch(() => {});
      C.toast(C.t('saved'), 'ok'); location.hash = h(id);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
}

// ---------------------------------------------------------------------
//  Disponibilidad (calendario por material) y bloqueos a mano
// ---------------------------------------------------------------------
async function disponibilidad(view, alive, staff) {
  const C = X.C; const st = (C.S.cesCal ||= { item: 'led', mes: isoDay().slice(0, 7) });
  view.innerHTML = loading();
  const occ = await C.api.colList('cesionOcupacion', []).catch(() => []);
  if (!alive()) return;
  const it = byId(st.item); const [y, m] = st.mes.split('-').map(Number);
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7; const n = new Date(y, m, 0).getDate();
  const MES = es() ? ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] : ['Urtarrila', 'Otsaila', 'Martxoa', 'Apirila', 'Maiatza', 'Ekaina', 'Uztaila', 'Abuztua', 'Iraila', 'Urria', 'Azaroa', 'Abendua'];
  let cells = (es() ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig']).map((d) => `<span class="wd">${d}</span>`).join('') + '<span></span>'.repeat(first);
  for (let d = 1; d <= n; d++) {
    const k = `${st.mes}-${String(d).padStart(2, '0')}`;
    let used = 0; let man = false;
    for (const o of occ) if (o.items?.[it.id] && solapa(k, k, o.desde, o.hasta)) { used += o.items[it.id]; if (o.manual) man = true; }
    const free = Math.max(0, it.q - used);
    cells += `<div class="d ${free === 0 ? (man ? 'b' : 'c') : used ? 'p' : ''}" title="${free}/${it.q}">${d}${used ? `<small>${free}</small>` : ''}</div>`;
  }
  const mv = (k) => { const d = new Date(y, m - 1 + k, 1); st.mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; disponibilidad(view, alive, staff); };
  const bloqs = occ.filter((o) => o.manual).sort((a, b) => a.desde.localeCompare(b.desde));
  view.innerHTML = back(staff ? h('federacion') : h('')) + `<h1>📅 ${tx('Erabilgarritasuna', 'Disponibilidad')}</h1>
    <section class="card"><label>${tx('Materiala', 'Material')}<select id="cal-it">${CATALOGO.map((x) => `<option value="${x.id}" ${x.id === it.id ? 'selected' : ''}>${esc(nm(x))} (${x.q})</option>`).join('')}</select></label>
      <div class="cal-nav"><button class="link" id="cm-p">‹</button><b>${MES[m - 1]} ${y}</b><button class="link" id="cm-n">›</button></div>
      <div class="ces-cal">${cells}</div>
      <p class="fine"><span class="lg c"></span> ${tx('Lagata (dena)', 'Cedido (todo)')} · <span class="lg p"></span> ${tx('Zati bat lagata (zenbakia = libre)', 'Cedido en parte (número = libres)')} · <span class="lg b"></span> ${tx('Federazioak blokeatuta', 'Bloqueado por la federación')}</p></section>
    ${staff ? `<form class="card form" id="bl"><h3>${tx('Eskuz blokeatu', 'Bloquear a mano')}</h3>
      <div class="two"><label>${tx('Noiztik', 'Desde')}<input type="date" name="de" required></label><label>${tx('Noiz arte', 'Hasta')}<input type="date" name="a" required></label></div>
      <label>${tx('Unitateak', 'Unidades')}<input type="number" name="q" min="1" max="${it.q}" value="${it.q}"></label>
      <label>${tx('Arrazoia', 'Motivo')}<input name="mot" maxlength="120" placeholder="${tx('Konponketa, erabilera propioa…', 'Reparación, uso propio…')}"></label><button class="btn secondary">${tx('Blokeatu', 'Bloquear')}</button></form>
      <section class="card"><h3>${tx('Blokeoak', 'Bloqueos')}</h3>${bloqs.length ? bloqs.map((b) => `<div class="msg-row"><span class="msg-t"><strong>${esc(Object.keys(b.items).map((k) => nm(byId(k)) + ' ×' + b.items[k]).join(', '))}</strong><small>${dmy(b.desde)}–${dmy(b.hasta)} · ${esc(b.motivo || '')}</small></span><button class="btn small danger" data-ub="${b.id}">✕</button></div>`).join('') : `<p class="muted">—</p>`}</section>` : ''}`;
  view.querySelector('#cal-it').onchange = (e) => { st.item = e.target.value; disponibilidad(view, alive, staff); };
  view.querySelector('#cm-p').onclick = () => mv(-1); view.querySelector('#cm-n').onclick = () => mv(1);
  view.querySelector('#bl')?.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target;
    if (f.a.value < f.de.value) return C.toast(tx('Begiratu datak.', 'Revisa las fechas.'), 'error');
    try { await C.api.colAdd('cesionOcupacion', { manual: true, items: { [it.id]: +f.q.value || it.q }, desde: f.de.value, hasta: f.a.value, motivo: f.mot.value.trim(), por: C.S.user.uid }); disponibilidad(view, alive, staff); } catch (err) { toastErr(err); } });
  view.querySelectorAll('[data-ub]').forEach((b) => { b.onclick = async () => { try { await C.api.colDel('cesionOcupacion', b.dataset.ub); disponibilidad(view, alive, staff); } catch (err) { toastErr(err); } }; });
}

// ---------------------------------------------------------------------
//  PDF del contrato (bilingüe, dos columnas) y de las actas
// ---------------------------------------------------------------------
async function pdfBase() {
  const { PDFDocument, StandardFonts, rgb } = await pdfLib();
  const doc = await PDFDocument.create();
  const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold); const I = await doc.embedFont(StandardFonts.HelveticaOblique);
  let logo = null; try { logo = await doc.embedPng(await fetchBytes('logo-gif-completo.png')); } catch (e) { console.warn(e); }
  const W = 595.28; const H = 841.89; const M = 42;
  const col = { azul: rgb(0.04, 0.5, 0.76), turq: rgb(0.24, 0.74, 0.71), marino: rgb(0.04, 0.18, 0.36), gris: rgb(0.42, 0.47, 0.53), txt: rgb(0.11, 0.15, 0.2) };
  const st = { page: null, y: 0 };
  const newPage = (title, sub, num) => {
    st.page = doc.addPage([W, H]);
    if (logo) { const hh = 46; st.page.drawImage(logo, { x: M, y: H - M - hh, width: hh * logo.width / logo.height, height: hh }); }
    const r = (s, y, o) => { const f = o.bold ? B : F; const t = pdfSafe(s); st.page.drawText(t, { x: W - M - f.widthOfTextAtSize(t, o.size), y, size: o.size, font: f, color: o.color }); };
    r(title, H - M - 14, { bold: true, size: 11, color: col.azul }); r(sub, H - M - 27, { size: 8.5, color: col.turq }); r(num, H - M - 39, { size: 7.5, color: col.gris });
    st.page.drawRectangle({ x: M, y: H - M - 56, width: W - 2 * M, height: 2.5, color: col.turq });
    st.y = H - M - 74;
  };
  const need = (hgt, re) => { if (st.y - hgt < M + 20) re(); };
  const text = (s, x, size, o = {}) => st.page.drawText(pdfSafe(s), { x, y: st.y, size, font: o.bold ? B : o.it ? I : F, color: o.color || col.txt });
  const lines = (s, x, w, size, o = {}) => { const f = o.bold ? B : o.it ? I : F; return wrap(f, s, size, w); };
  return { doc, F, B, I, logo, W, H, M, col, st, newPage, need, text, lines, rgb };
}
async function stamp(P, png, x, y, w) {
  // Sello: logo completo de la GIF detrás de la firma
  if (P.logo) { const lh = w * 0.62; P.st.page.drawImage(P.logo, { x, y, width: lh * P.logo.width / P.logo.height, height: lh, opacity: 0.28 }); }
  if (png) { const img = await P.doc.embedPng(dataUrlBytes(png)); const hh = w * 0.5; P.st.page.drawImage(img, { x: x + 6, y: y + 4, width: Math.min(w, hh * img.width / img.height), height: hh }); }
}
async function sign(P, png, x, y, w) { if (!png) return; const img = await P.doc.embedPng(dataUrlBytes(png)); const hh = w * 0.42; P.st.page.drawImage(img, { x, y, width: Math.min(w, hh * img.width / img.height), height: hh }); }

export async function buildContratoPdf(c) {
  const P = await pdfBase(); const { M, W, col, st } = P; const e = c.entidad || {};
  const head = () => P.newPage('LAGAPEN KONTRATUA · CONTRATO DE CESIÓN', 'Materiala aldi baterako erabiltzeko · Uso temporal de material', `${c.numero} · Proforma ${c.proforma?.numero || ''}`);
  head();
  const cw = (W - 2 * M - 16) / 2; const xR = M + cw + 16;
  /** Párrafo a dos columnas: euskera (izq.) | castellano (dcha.) */
  const pair = (tEu, eu, tEs, esT) => {
    const a = [...(tEu ? P.lines(tEu, 0, cw, 8.6, { bold: true }).map((l) => [l, 1]) : []), ...P.lines(eu, 0, cw, 8.2).map((l) => [l, 0])];
    const b = [...(tEs ? P.lines(tEs, 0, cw, 8.6, { bold: true }).map((l) => [l, 1]) : []), ...P.lines(esT, 0, cw, 8.2, { it: true }).map((l) => [l, 2])];
    const n = Math.max(a.length, b.length); P.need(n * 10.5 + 6, head);
    for (let i = 0; i < n; i++) {
      if (a[i]) P.text(a[i][0], M, a[i][1] ? 8.6 : 8.2, { bold: a[i][1] === 1 });
      if (b[i]) P.text(b[i][0], xR, b[i][1] === 1 ? 8.6 : 8.2, { bold: b[i][1] === 1, it: b[i][1] === 2, color: b[i][1] === 2 ? col.marino : undefined });
      st.y -= 10.5;
    }
    st.y -= 6;
  };
  const f = (iso) => dmy(iso);
  pair('', `${FED.ciudad}, ${f(isoDay(new Date(c.rep?.fecha || Date.now())))}`, '', `${FED.ciudad}, ${f(isoDay(new Date(c.rep?.fecha || Date.now())))}`);
  pair('BILDU DIRA', `Alde batetik, ${FED.presidente} jauna, presidente gisa, ${FED.nombre} erakundearen izenean eta ordezkari gisa (IFK ${FED.cif}) («lagatzailea»).`,
    'REUNIDOS', `De una parte, D. ${FED.presidente}, en calidad de presidente, en nombre y representación de la ${FED.nombre}, con CIF ${FED.cif} («el cedente»).`);
  pair('', `Bestetik, ${c.rep?.nombre}, NAN ${c.rep?.dni}, ${c.rep?.cargo} gisa, ${e.nom} erakundearen izenean (${e.tipo}, IFZ ${e.nif}; ${[e.dir, e.cp, e.loc].filter(Boolean).join(', ')}) («lagapen-hartzailea»).`,
    '', `De otra parte, ${c.rep?.nombre}, con DNI ${c.rep?.dni}, en calidad de ${c.rep?.cargo}, en nombre de ${e.nom} (${e.tipo}, NIF ${e.nif}; ${[e.dir, e.cp, e.loc].filter(Boolean).join(', ')}) («el cesionario»).`);
  const fechas = c.ini === c.fin ? f(c.ini) : `${f(c.ini)} – ${f(c.fin)}`;
  pair('AZALDU DUTE', `Lagapen-hartzaileak "${c.evento}" antolatzen duela, ${c.lugar} lekuan (${fechas}), eta I. eranskineko materiala aldi baterako lagatzeko eskatu duela.`,
    'EXPONEN', `Que el cesionario organiza "${c.evento}", en ${c.lugar} (${fechas}), y ha solicitado la cesión temporal del material del Anexo I.`);
  pair('KLAUSULAK', '', 'CLÁUSULAS', '');
  for (const k of clausulas(c)) pair(k[0], k[1], k[2], k[3]);
  // Anexo I
  P.need(60, head); st.y -= 4;
  P.text('I. ERANSKINA · LAGATAKO MATERIALA  /  ANEXO I · MATERIAL CEDIDO', M, 9, { bold: true, color: col.azul }); st.y -= 14;
  const cols = [[M, 'Materiala / Material'], [M + 300, 'Kop. / Cant.'], [M + 360, 'Garbia / Neto'], [M + 440, 'Ordezte-balioa / Rep.']];
  cols.forEach(([x, t]) => P.text(t, x, 7, { bold: true, color: col.gris })); st.y -= 11;
  for (const [k, q] of Object.entries(c.items)) {
    P.need(14, head); const it = byId(k); const im = c.importes?.[k] || { neto: it.neto, rep: it.rep };
    P.text(it.es.slice(0, 62), M, 8); P.text(String(q), M + 300, 8); P.text(`${(im.neto || 0).toFixed(2)} €`, M + 360, 8); P.text(`${(im.rep || 0).toFixed(2)} €`, M + 440, 8); st.y -= 12;
  }
  // Firmas
  P.need(140, head); st.y -= 14;
  P.text('Federazioaren izenean / Por la federación', M, 8, { bold: true }); P.text('Lagapen-hartzailearen izenean / Por el cesionario', xR, 8, { bold: true });
  st.y -= 92;
  await stamp(P, c.firmaFed?.png, M, st.y, 170); await sign(P, c.rep?.firma, xR, st.y + 6, 170);
  st.y -= 12; P.text(`${FED.presidente} · Presidentea / Presidente`, M, 8); P.text(`${c.rep?.nombre} · ${c.rep?.cargo} · ${c.rep?.dni}`, xR, 8);
  st.y -= 22;
  P.text(pdfSafe(`Sinadura elektroniko sinplea GIF-FGN aplikazioan / Firma electrónica simple en la app GIF-FGN · ${new Date(c.rep?.fecha || Date.now()).toLocaleString('es-ES')} · ${c.firmaFed?.tramitadoPor ? 'Tramitado: ' + c.firmaFed.tramitadoPor : ''}`), M, 6.5, { color: col.gris });
  return P.doc.save();
}

export async function buildActaPdf(c, a, tipo) {
  const P = await pdfBase(); const { M, W, col, st } = P;
  const t = tipo === 'E' ? ['ENTREGA-AKTA', 'ACTA DE ENTREGA'] : ['ITZULTZE-AKTA', 'ACTA DE DEVOLUCIÓN'];
  const head = () => P.newPage(`${t[0]} · ${t[1]}`, `${c.entidad.nom} · ${c.evento}`, `${c.numero} · ${dmy(isoDay(new Date(a.fecha)))}`);
  head();
  P.text('Materiala / Material', M, 7.5, { bold: true, color: col.gris }); P.text('Kop. / Cant.', M + 290, 7.5, { bold: true, color: col.gris }); P.text('Egoera / Estado', M + 350, 7.5, { bold: true, color: col.gris }); st.y -= 13;
  for (const [k, q] of Object.entries(c.items)) {
    P.need(26, head); const ok = a.chk[k] !== false;
    P.text(byId(k).es.slice(0, 60), M, 8.4); P.text(String(q), M + 290, 8.4); P.text(ok ? 'Ondo / Correcto' : 'Gorabehera / Incidencia', M + 350, 8.4, { bold: !ok, color: ok ? col.txt : P.rgb(0.8, 0.15, 0.1) }); st.y -= 11;
    if (!ok && a.obs[k]) { P.text('  > ' + a.obs[k].slice(0, 110), M, 7.6, { it: true }); st.y -= 11; }
  }
  if (a.nota) { st.y -= 6; for (const l of P.lines('Oharrak / Anotaciones: ' + a.nota, 0, W - 2 * M, 8.2)) { P.need(12, head); P.text(l, M, 8.2); st.y -= 11; } }
  if (a.fotos?.length) { st.y -= 4; P.text(`Argazkiak / Fotos: ${a.fotos.length} (Drive)`, M, 8, { color: col.gris }); st.y -= 12; }
  P.need(130, head); st.y -= 16;
  P.text('Federazioaren izenean / Por la federación', M, 8, { bold: true }); P.text('Ordezkariaren adostasuna / Conformidad del representante', M + 270, 8, { bold: true });
  st.y -= 84; await stamp(P, null, M, st.y, 150); await sign(P, a.firma, M + 270, st.y + 6, 170);
  st.y -= 12; P.text(a.por || '', M, 8); P.text(`${a.nombre} · ${a.dni}`, M + 270, 8);
  return P.doc.save();
}
