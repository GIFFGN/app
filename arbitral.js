// =====================================================================
//  v23 · ESTAMENTO ARBITRAL (ítems 88 y 92)
//  · Ficha arbitral: zona (la elige el árbitro/a una vez; luego solo la cambia
//    quien gestiona), activo/a esta temporada y funciones.
//  · Encuestas de disponibilidad por sesión (grupo general o una zona), al
//    momento o programadas, con cierre. Avisos y recordatorios (24 h y 1 h)
//    los envía el Apps Script. Resultados con filtro por función y Excel.
//  · Incidencias a la federación (competición, prueba, serie, tipo, adjunto).
//  · Comunidad arbitral (temas y respuestas). «Anónimo» = los demás árbitros/as
//    no ven el nombre; la federación sí (arbAutoria, que solo lee quien gestiona).
//  Gestiona: personal GIF, administrador/a y quien tenga la casilla «Gestión arbitral».
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, dmy, isoDay, addDays, compsCalendario, compName, confirmSheet } from './ext-common.js';
import { upload, openPrivate, fileIcon } from './gestiones.js';

const C = () => X.C;
const h = (x) => C().href('arbitral', C().S.lang, x);
const gestor = () => C().isStaff() || C().perm('arbitral');
const juez = () => C().hasRole('juez');
const lab = (o) => o?.[C().S.lang] || '';
export const FUNCIONES = [
  { id: 'arbitro', eu: 'Epaile nagusia', es: 'Juez árbitro' },
  { id: 'salidas', eu: 'Irteera-epailea', es: 'Juez de salidas' },
  { id: 'estilo', eu: 'Estilo-epailea', es: 'Juez de estilo' },
  { id: 'crono-man', eu: 'Kronometraia eskuzkoaren zuzendaria', es: 'Dirección de cronometraje manual' },
  { id: 'crono-ele', eu: 'Kronometraia elektronikoaren zuzendaria', es: 'Dirección de cronometraje electrónico' },
  { id: 'soporte', eu: 'Kronometraia elektronikoaren laguntza', es: 'Soporte de cronometraje electrónico' },
];
const ZONAS_BASE = [1, 2, 3, 4].map((n) => ({ id: 'z' + n, eu: `${n}. zona`, es: `Zona ${n}` }));
const TIPOS_INC = [
  { id: 'resultado', eu: 'Emaitza gaizki igota', es: 'Resultado mal subido' },
  { id: 'descalif', eu: 'Deskalifikazioa gaizki erregistratuta', es: 'Descalificación mal registrada' },
  { id: 'tiempo', eu: 'Denbora', es: 'Tiempo' },
  { id: 'otro', eu: 'Beste bat', es: 'Otro' },
];
const EST_INC = { recibida: { eu: 'Jasota', es: 'Recibida', c: 'wait' }, revision: { eu: 'Berrikusten', es: 'En revisión', c: 'wait' }, resuelta: { eu: 'Ebatzita', es: 'Resuelta', c: 'ok' } };
const fh = (ms) => (ms ? new Date(ms).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const nombreZona = (id, Z) => (id === 'general' ? tx('Talde orokorra', 'Grupo general') : lab((Z || ZONAS_BASE).find((z) => z.id === id)) || id);
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

let ZON = null;
async function zonas() { if (ZON) return ZON; const d = await C().api.colGet('config', 'arbitral').catch(() => null); ZON = d?.zonas?.length ? d.zonas : ZONAS_BASE; return ZON; }

export async function viewArbitral(view, alive, extra) {
  const c = C(); const p = String(extra || '').split('/').filter(Boolean);
  if (!c.S.user) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  if (!juez() && !gestor()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  await zonas();
  switch (p[0]) {
    case 'encuestas': return gestor() && p[1] !== 'mias' ? encuestasGestion(view, alive) : encuestasJuez(view, alive);
    case 'nueva-encuesta': return gestor() ? nuevaEncuesta(view) : null;
    case 'encuesta': return gestor() && p[2] !== 'responder' ? resultados(view, alive, p[1]) : responder(view, alive, p[1]);
    case 'ficha': return miFicha(view, alive);
    case 'fichas': return gestor() ? fichas(view, alive) : null;
    case 'incidencias': return gestor() && p[1] !== 'mias' ? incidenciasGestion(view, alive) : incidenciasJuez(view, alive);
    case 'incidencia': return incidenciaDetalle(view, alive, p[1]);
    case 'comunidad': return comunidad(view, alive);
    case 'tema': return tema(view, alive, p[1]);
    default: return home(view);
  }
}

function home(view) {
  const c = C(); const g = gestor(); const j = juez();
  view.innerHTML = back(g && !j ? c.href('intranet', c.S.lang, 'g/arbitral') : c.href('intranet', c.S.lang, 'zona/juez')) + `<h1>⚖️ ${tx('Epaile estamentua', 'Estamento arbitral')}</h1>
    ${j ? `<div class="mi-list">${card(h('encuestas/mias'), '🗳️', tx('Erabilgarritasun inkestak', 'Encuestas de disponibilidad'), tx('Erantzun saio bakoitzeko', 'Responde por cada sesión'))}
      ${card(h('ficha'), '🪪', tx('Nire epaile-fitxa', 'Mi ficha arbitral'), tx('Zona, egoera eta funtzioak', 'Zona, estado y funciones'))}
      ${card(h('incidencias/mias'), '⚠️', tx('Gorabehera baten berri eman', 'Avisar de una incidencia'), tx('Federazioari iristen zaio', 'Llega a la federación'))}
      ${card(h('comunidad'), '💬', tx('Epaileen komunitatea', 'Comunidad arbitral'), tx('Elkarrengandik ikasteko', 'Para aprender entre árbitros/as'))}</div>` : ''}
    ${g ? `<h2>${tx('Kudeaketa', 'Gestión')}</h2><div class="mi-list">${card(h('encuestas'), '🗳️', tx('Inkestak argitaratu eta emaitzak', 'Publicar encuestas y resultados'), '')}
      ${card(h('fichas'), '🪪', tx('Epaileen fitxak', 'Fichas arbitrales'), tx('Zona, aktibo, funtzioak', 'Zona, activo, funciones'))}
      ${card(h('incidencias'), '⚠️', tx('Jasotako gorabeherak', 'Incidencias recibidas'), '')}
      ${card(h('comunidad'), '💬', tx('Komunitatea moderatu', 'Moderar la comunidad'), '')}</div>` : ''}`;
}

// ---------------------------------------------------------------------
//  Ficha arbitral
// ---------------------------------------------------------------------
async function miFicha(view, alive) {
  const c = C(); const uid = c.S.user.uid; view.innerHTML = loading();
  const f = await c.api.colGet('arbFichas', uid).catch(() => null); if (!alive()) return;
  const Z = await zonas();
  if (!f?.zona) {
    view.innerHTML = back(h('')) + `<h1>🪪 ${tx('Nire epaile-fitxa', 'Mi ficha arbitral')}</h1>
      <form class="card form" id="fz"><p>${tx('Aukeratu zure zona. Behin bakarrik aukeratzen da; gero federazioak bakarrik alda dezake.', 'Elige tu zona. Se elige una sola vez; después solo la puede cambiar la federación.')}</p>
        <label>${tx('Zona', 'Zona')}<select name="z" required><option value="">—</option>${Z.map((z) => `<option value="${z.id}">${esc(lab(z))}</option>`).join('')}</select></label>
        <button class="btn">${tx('Gorde', 'Guardar')}</button></form>`;
    view.querySelector('#fz').onsubmit = async (e) => { e.preventDefault();
      try { await c.api.colSet('arbFichas', uid, { uid, nombre: c.fullName(c.S.profile), zona: e.target.z.value, activo: f?.activo ?? true, funciones: f?.funciones || [] }, true); c.toast(c.t('saved'), 'ok'); miFicha(view, alive); } catch (err) { toastErr(err); } };
    return;
  }
  view.innerHTML = back(h('')) + `<h1>🪪 ${tx('Nire epaile-fitxa', 'Mi ficha arbitral')}</h1>
    <section class="card"><div class="kv"><span>${tx('Zona', 'Zona')}</span><b>${esc(nombreZona(f.zona, Z))}</b></div>
      <div class="kv"><span>${tx('Denboraldi honetan', 'Esta temporada')}</span><b class="${f.activo ? 'ok-note' : ''}">${f.activo ? tx('Aktibo', 'Activo/a') : tx('Ez aktibo', 'No activo/a')}</b></div>
      <p class="fine">${tx('Funtzioak', 'Funciones')}</p><div class="chips">${(f.funciones || []).map((x) => `<span class="chip on">${esc(lab(FUNCIONES.find((y) => y.id === x)))}</span>`).join('') || '—'}</div>
      <p class="fine">${tx('Zona, egoera eta funtzioak federazioak aldatzen ditu.', 'La zona, el estado y las funciones los cambia la federación.')}</p></section>`;
}

async function fichas(view, alive) {
  const c = C(); view.innerHTML = loading();
  let list = await c.api.colList('arbFichas', []).catch(() => []);
  // El personal GIF ve también a quien tiene el rol arbitral pero aún no tiene ficha
  if (c.isStaff()) { const us = await c.api.listUsersBy(['juez'], null, 300).catch(() => []); const ya = new Set(list.map((x) => x.id));
    for (const u of (us.list || us || [])) if (u.uid && !ya.has(u.uid)) list.push({ id: u.uid, uid: u.uid, nombre: c.fullName(u), zona: '', activo: true, funciones: [], nueva: true }); }
  if (!alive()) return;
  const Z = await zonas(); const st = (c.S.arbF ||= { q: '', z: '' });
  const draw = () => {
    const ls = list.filter((f) => (!st.z || f.zona === st.z) && (!st.q || (f.nombre || '').toLowerCase().includes(st.q.toLowerCase()))).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
    view.innerHTML = back(h('')) + `<h1>🪪 ${tx('Epaileen fitxak', 'Fichas arbitrales')}</h1>
      <div class="actions"><input class="search" id="fq" placeholder="${tx('Bilatu…', 'Buscar…')}" value="${esc(st.q)}"><select id="fz"><option value="">${tx('Zona guztiak', 'Todas las zonas')}</option>${Z.map((z) => `<option value="${z.id}" ${st.z === z.id ? 'selected' : ''}>${esc(lab(z))}</option>`).join('')}</select></div>
      ${ls.map((f) => `<form class="card form arb-ficha" data-uid="${esc(f.uid || f.id)}"><b>${esc(f.nombre || '—')}</b>
        <div class="two"><label>${tx('Zona', 'Zona')}<select name="zona"><option value="">—</option>${Z.map((z) => `<option value="${z.id}" ${f.zona === z.id ? 'selected' : ''}>${esc(lab(z))}</option>`).join('')}</select></label>
          <label class="check"><input type="checkbox" name="activo" ${f.activo ? 'checked' : ''}> ${tx('Aktibo denboraldi honetan', 'Activo/a esta temporada')}</label></div>
        <fieldset class="role-checks"><legend>${tx('Funtzioak', 'Funciones')}</legend>${FUNCIONES.map((x) => `<label class="check"><input type="checkbox" name="fn" value="${x.id}" ${(f.funciones || []).includes(x.id) ? 'checked' : ''}> ${esc(lab(x))}</label>`).join('')}</fieldset>
        <button class="btn small">${c.t('save')}</button></form>`).join('') || `<p class="muted">${tx('Ez dago fitxarik.', 'No hay fichas.')}</p>`}`;
    view.querySelector('#fq').oninput = (e) => { st.q = e.target.value; clearTimeout(st._t); st._t = setTimeout(() => { draw(); view.querySelector('#fq').focus(); }, 350); };
    view.querySelector('#fz').onchange = (e) => { st.z = e.target.value; draw(); };
    view.querySelectorAll('.arb-ficha').forEach((fm) => { fm.onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(fm); const uid = fm.dataset.uid; const it = list.find((x) => (x.uid || x.id) === uid);
      const d = { uid, nombre: it.nombre, zona: fd.get('zona') || '', activo: !!fd.get('activo'), funciones: fd.getAll('fn') };
      try { await c.api.colSet('arbFichas', uid, d, true); Object.assign(it, d, { nueva: false }); c.toast(c.t('saved'), 'ok'); } catch (err) { toastErr(err); } }; });
  };
  draw();
}

// ---------------------------------------------------------------------
//  Encuestas
// ---------------------------------------------------------------------
const abierta = (e) => Date.now() >= (e.publicaTs || 0) && Date.now() < e.cierreTs;
async function encuestasJuez(view, alive) {
  const c = C(); const uid = c.S.user.uid; view.innerHTML = loading();
  const [ls, f, mias] = await Promise.all([c.api.colList('arbEncuestas', []).catch(() => []), c.api.colGet('arbFichas', uid).catch(() => null), c.api.colList('arbRespuestas', [['uid', '==', uid]]).catch(() => [])]);
  if (!alive()) return;
  const Z = await zonas(); const resp = new Set(mias.map((r) => r.enc));
  const mine = ls.filter((e) => (e.publicaTs || 0) <= Date.now() && (e.para === 'general' || e.para === f?.zona)).sort((a, b) => b.cierreTs - a.cierreTs);
  const row = (e) => `<a class="msg-row" href="${h('encuesta/' + e.id + '/responder')}"><span class="msg-t"><span class="tipo-tag">${esc(nombreZona(e.para, Z))}</span><strong>${esc(e.titulo)}</strong>
    <small>${abierta(e) ? tx('Ixten da: ', 'Cierra: ') + fh(e.cierreTs) : tx('Itxita', 'Cerrada')}</small></span><span class="st-pill ${resp.has(e.id) ? 'ok' : abierta(e) ? 'wait' : 'off'}">${resp.has(e.id) ? tx('Erantzunda', 'Respondida') : abierta(e) ? tx('Erantzuteke', 'Sin responder') : tx('Itxita', 'Cerrada')}</span></a>`;
  view.innerHTML = back(h('')) + `<h1>🗳️ ${tx('Erabilgarritasun inkestak', 'Encuestas de disponibilidad')}</h1>
    ${!f?.zona ? notice(`${tx('Oraindik ez duzu zonarik aukeratu.', 'Todavía no has elegido tu zona.')} <a href="${h('ficha')}">${tx('Aukeratu', 'Elegir')} ›</a>`) : ''}
    ${f && f.activo === false ? notice(tx('Denboraldi honetan ez zaude aktibo: ez duzu inkestarik jasoko.', 'Esta temporada no estás activo/a: no recibirás encuestas.')) : ''}
    <div class="card">${mine.length ? mine.map(row).join('') : `<p class="muted">${tx('Ez dago inkestarik.', 'No hay encuestas.')}</p>`}</div>`;
}

async function responder(view, alive, id) {
  const c = C(); const uid = c.S.user.uid; view.innerHTML = loading();
  const [e, r] = await Promise.all([c.api.colGet('arbEncuestas', id), c.api.colGet('arbRespuestas', id + '_' + uid).catch(() => null)]);
  if (!alive()) return;
  if (!e) { view.innerHTML = notice(c.t('notFound')); return; }
  const Z = await zonas(); const open = abierta(e); const R = { ...(r?.resp || {}) };
  const draw = () => {
    view.innerHTML = back(h('encuestas/mias')) + `<h1>${esc(e.titulo)}</h1>
      <p><span class="tipo-tag">${esc(nombreZona(e.para, Z))}</span> <span class="st-pill ${open ? 'wait' : 'off'}">${open ? tx('Ixten da: ', 'Cierra: ') + fh(e.cierreTs) : tx('Itxita', 'Cerrada')}</span></p>
      ${e.nota ? `<p class="fine">${esc(e.nota)}</p>` : ''}
      <form class="card form" id="rf">${(e.sesiones || []).map((s) => `<div class="ses-row"><b>${esc(s.t)}</b><div class="seg seg-wrap">
        <button type="button" class="${R[s.id] === 'si' ? 'on ok' : ''}" data-s="${s.id}" data-v="si" ${open ? '' : 'disabled'}>${tx('Prest', 'Disponible')}</button>
        <button type="button" class="${R[s.id] === 'no' ? 'on bad' : ''}" data-s="${s.id}" data-v="no" ${open ? '' : 'disabled'}>${tx('Ezin dut', 'No puedo')}</button></div></div>`).join('')}
        <label>${tx('Iruzkina (aukerakoa)', 'Comentario (opcional)')}<input name="com" maxlength="300" value="${esc(r?.comentario || '')}" ${open ? '' : 'disabled'}></label>
        ${open ? `<button class="btn">${r ? tx('Erantzuna aldatu', 'Cambiar respuesta') : tx('Erantzuna bidali', 'Enviar respuesta')}</button><p class="fine">${tx('Itxi arte alda dezakezu. Gero ez.', 'Puedes cambiarla hasta el cierre. Después ya no.')}</p>` : notice(tx('Inkesta itxita dago: ezin da aldatu.', 'La encuesta está cerrada: no se puede cambiar.'))}</form>`;
    view.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { R[b.dataset.s] = b.dataset.v; const com = view.querySelector('[name=com]').value; draw(); view.querySelector('[name=com]').value = com; }; });
    view.querySelector('#rf').onsubmit = async (ev) => { ev.preventDefault(); if (!open) return;
      if ((e.sesiones || []).some((s) => !R[s.id])) return c.toast(tx('Erantzun saio guztiak.', 'Responde todas las sesiones.'), 'error');
      try { await c.api.colSet('arbRespuestas', id + '_' + uid, { enc: id, uid, nombre: c.fullName(c.S.profile), resp: R, comentario: ev.target.com.value.trim(), cuando: Date.now() }, false);
        c.toast(tx('Erantzuna gordeta', 'Respuesta guardada'), 'ok'); location.hash = h('encuestas/mias'); } catch (err) { toastErr(err); } };
  };
  draw();
}

async function encuestasGestion(view, alive) {
  const c = C(); view.innerHTML = loading();
  const ls = await c.api.colList('arbEncuestas', []).catch(() => []); if (!alive()) return;
  const Z = await zonas();
  ls.sort((a, b) => b.cierreTs - a.cierreTs);
  const est = (e) => (Date.now() < (e.publicaTs || 0) ? [tx('Programatuta', 'Programada') + ' · ' + fh(e.publicaTs), 'wait'] : abierta(e) ? [tx('Irekita', 'Abierta'), 'ok'] : [tx('Itxita', 'Cerrada'), 'off']);
  view.innerHTML = back(h('')) + `<h1>🗳️ ${tx('Erabilgarritasun inkestak', 'Encuestas de disponibilidad')}</h1>
    <a class="btn" href="${h('nueva-encuesta')}">＋ ${tx('Inkesta berria', 'Nueva encuesta')}</a>
    ${juez() ? `<p><a href="${h('encuestas/mias')}">${tx('Nire inkestak erantzun', 'Responder mis encuestas')} ›</a></p>` : ''}
    <div class="card">${ls.length ? ls.map((e) => { const s = est(e); return `<a class="msg-row" href="${h('encuesta/' + e.id)}"><span class="msg-t"><span class="tipo-tag">${esc(nombreZona(e.para, Z))}</span><strong>${esc(e.titulo)}</strong>
      <small>${tx('Ixten da: ', 'Cierra: ')}${fh(e.cierreTs)} · ${(e.sesiones || []).length} ${tx('saio', 'sesiones')}</small></span><span class="st-pill ${s[1]}">${esc(s[0])}</span></a>`; }).join('') : `<p class="muted">${tx('Ez dago inkestarik.', 'No hay encuestas.')}</p>`}</div>`;
}

async function nuevaEncuesta(view) {
  const c = C(); const Z = await zonas(); const comps = await compsCalendario();
  const lunesCierre = () => { const d = new Date(); d.setDate(d.getDate() + 7); d.setHours(12, 0, 0, 0); return d; };
  const loc = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  view.innerHTML = back(h('encuestas')) + `<h1>＋ ${tx('Inkesta berria', 'Nueva encuesta')}</h1>
    <form class="card form" id="ne">
      <label>${tx('Norentzat', 'Para')}<select name="para"><option value="general">${tx('Talde orokorra (aktibo guztiak)', 'Grupo general (todos los activos)')}</option>${Z.map((z) => `<option value="${z.id}">${esc(lab(z))}</option>`).join('')}</select></label>
      <label>${tx('Txapelketa', 'Competición')}<select name="comp"><option value="">— ${tx('Eskuz idatzi', 'Escribir a mano')} —</option>${comps.filter((x) => x.fin >= isoDay()).map((x, i) => `<option value="${i}">${dmy(x.inicio)} · ${esc(compName(x))}</option>`).join('')}</select></label>
      <label>${tx('Izenburua', 'Título')}<input name="tit" required maxlength="140"></label>
      <fieldset><legend>${tx('Saioak', 'Sesiones')}</legend><div id="ses"></div><button type="button" class="btn small secondary" id="ses-add">＋ ${tx('Saioa gehitu', 'Añadir sesión')}</button></fieldset>
      <label>${tx('Oharra (aukerakoa)', 'Nota (opcional)')}<input name="nota" maxlength="300"></label>
      <div class="seg seg-wrap"><label class="radio-pill"><input type="radio" name="pub" value="ya" checked> ${tx('Orain argitaratu', 'Publicar ya')}</label><label class="radio-pill"><input type="radio" name="pub" value="prog"> ${tx('Programatu', 'Programar')}</label></div>
      <div class="two"><label data-prog hidden>${tx('Argitaratzen da', 'Se publica')}<input type="datetime-local" name="pubAt"></label><label>${tx('Ixten da', 'Cierra')}<input type="datetime-local" name="cierre" required value="${loc(lunesCierre())}"></label></div>
      <p class="fine">${tx('Argitaratzean mugikorrera abisua. Itxi baino 24 h eta 1 h lehenago, erantzun ez dutenei gogorarazpena.', 'Aviso al móvil al publicarse. Recordatorio 24 h y 1 h antes del cierre a quien no ha contestado.')}</p>
      <button class="btn">${tx('Inkesta gorde', 'Guardar encuesta')}</button></form>`;
  const f = view.querySelector('#ne'); const box = view.querySelector('#ses');
  const addRow = (t = '') => { const d = document.createElement('div'); d.className = 'ses-edit'; d.innerHTML = `<input name="s" maxlength="80" value="${esc(t)}" placeholder="${tx('Larunbata · goiza (9:00)', 'Sábado · mañana (9:00)')}"><button type="button" class="btn small danger" aria-label="✕">✕</button>`; d.querySelector('button').onclick = () => d.remove(); box.appendChild(d); };
  addRow(); view.querySelector('#ses-add').onclick = () => addRow();
  f.comp.onchange = () => { const x = comps.filter((y) => y.fin >= isoDay())[+f.comp.value]; if (!x) return; f.tit.value = compName(x);
    box.innerHTML = ''; for (let d = x.inicio; d <= x.fin; d = addDays(d, 1)) { addRow(`${dmy(d)} · ${tx('goiza', 'mañana')}`); addRow(`${dmy(d)} · ${tx('arratsaldea', 'tarde')}`); } };
  f.querySelectorAll('[name=pub]').forEach((r) => { r.onchange = () => { view.querySelector('[data-prog]').hidden = f.pub.value !== 'prog'; }; });
  f.onsubmit = async (e) => { e.preventDefault();
    const ses = [...f.querySelectorAll('[name=s]')].map((i) => i.value.trim()).filter(Boolean).map((t, i) => ({ id: 's' + (i + 1), t }));
    if (!ses.length) return c.toast(tx('Gehitu saio bat gutxienez.', 'Añade al menos una sesión.'), 'error');
    const publicaTs = f.pub.value === 'prog' && f.pubAt.value ? new Date(f.pubAt.value).getTime() : Date.now();
    const cierreTs = new Date(f.cierre.value).getTime();
    if (!(cierreTs > publicaTs)) return c.toast(tx('Itxiera argitalpenaren ondoren izan behar da.', 'El cierre tiene que ser después de la publicación.'), 'error');
    const x = comps.filter((y) => y.fin >= isoDay())[+f.comp.value];
    try { await c.api.colAdd('arbEncuestas', { para: f.para.value, titulo: f.tit.value.trim(), comp: x ? { id: x.id, inicio: x.inicio, fin: x.fin } : null, sesiones: ses, nota: f.nota.value.trim(),
        publicaTs, cierreTs, avisoPub: false, rec24: false, rec1: false, autor: c.S.user.uid, autorNombre: c.fullName(c.S.profile) });
      c.toast(c.t('saved'), 'ok'); location.hash = h('encuestas'); } catch (err) { toastErr(err); } };
}

async function resultados(view, alive, id) {
  const c = C(); view.innerHTML = loading();
  const [e, rs, fs] = await Promise.all([c.api.colGet('arbEncuestas', id), c.api.colList('arbRespuestas', [['enc', '==', id]]).catch(() => []), c.api.colList('arbFichas', []).catch(() => [])]);
  if (!alive()) return; if (!e) { view.innerHTML = notice(c.t('notFound')); return; }
  const Z = await zonas(); const st = { fn: '' };
  const destin = fs.filter((f) => f.activo !== false && (e.para === 'general' || f.zona === e.para));
  const porUid = Object.fromEntries(rs.map((r) => [r.uid, r]));
  const filas = () => destin.filter((f) => !st.fn || (f.funciones || []).includes(st.fn)).map((f) => ({ f, r: porUid[f.uid || f.id] }))
    .concat(rs.filter((r) => !destin.find((f) => (f.uid || f.id) === r.uid)).map((r) => ({ f: { nombre: r.nombre, funciones: (fs.find((x) => x.uid === r.uid) || {}).funciones || [] }, r })))
    .sort((a, b) => (a.f.nombre || '').localeCompare(b.f.nombre || ''));
  const cel = (r, s) => (!r ? `<td class="muted">—</td>` : r.resp?.[s.id] === 'si' ? `<td class="ok-note">✓</td>` : `<td class="bad-note">✕</td>`);
  const draw = () => {
    const F = filas(); const tot = (s) => F.filter((x) => x.r?.resp?.[s.id] === 'si').length;
    view.innerHTML = back(h('encuestas')) + `<h1>${esc(e.titulo)}</h1>
      <p><span class="tipo-tag">${esc(nombreZona(e.para, Z))}</span> · ${tx('Ixten da: ', 'Cierra: ')}${fh(e.cierreTs)} · ${rs.length}/${destin.length} ${tx('erantzun', 'respuestas')}</p>
      <div class="actions"><select id="ffn"><option value="">${tx('Funtzio guztiak', 'Todas las funciones')}</option>${FUNCIONES.map((x) => `<option value="${x.id}" ${st.fn === x.id ? 'selected' : ''}>${esc(lab(x))}</option>`).join('')}</select>
        <button class="btn small secondary" id="xls">⬇ Excel</button><button class="btn small danger" id="del">🗑️ ${tx('Ezabatu', 'Borrar')}</button></div>
      <div class="card table-wrap"><table class="t"><tr><th>${tx('Pertsona', 'Persona')}</th>${(e.sesiones || []).map((s) => `<th>${esc(s.t)}</th>`).join('')}<th>${tx('Iruzkina', 'Comentario')}</th></tr>
        ${F.map(({ f, r }) => `<tr><td>${esc(f.nombre || '—')}<br><small class="fine">${esc((f.funciones || []).map((x) => lab(FUNCIONES.find((y) => y.id === x))).join(', '))}</small></td>${(e.sesiones || []).map((s) => cel(r, s)).join('')}<td><small>${esc(r?.comentario || (r ? '' : tx('Erantzunik gabe', 'Sin respuesta')))}</small></td></tr>`).join('')}
        <tr><th>${tx('Prest', 'Disponibles')}</th>${(e.sesiones || []).map((s) => `<th>${tot(s)}</th>`).join('')}<th></th></tr></table></div>`;
    view.querySelector('#ffn').onchange = (ev) => { st.fn = ev.target.value; draw(); };
    view.querySelector('#xls').onclick = async () => {
      const mod = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs'); const XLSX = mod.utils ? mod : mod.default;
      const rows = filas().map(({ f, r }) => ({ [tx('Pertsona', 'Persona')]: f.nombre || '', [tx('Funtzioak', 'Funciones')]: (f.funciones || []).map((x) => lab(FUNCIONES.find((y) => y.id === x))).join(', '),
        ...Object.fromEntries((e.sesiones || []).map((s) => [s.t, !r ? '' : r.resp?.[s.id] === 'si' ? tx('Bai', 'Sí') : 'No'])), [tx('Iruzkina', 'Comentario')]: r?.comentario || '' }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ '': '' }]), 'Disponibilidad');
      const url = URL.createObjectURL(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/octet-stream' }));
      const a = document.createElement('a'); a.href = url; a.download = `Disponibilidad-${(e.titulo || 'encuesta').replace(/[^\w-]+/g, '_').slice(0, 40)}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    view.querySelector('#del').onclick = async () => { if (!(await confirmSheet({ titulo: tx('Inkesta ezabatu', 'Borrar la encuesta'), borra: [tx('Inkesta eta erantzunak', 'La encuesta y sus respuestas')], boton: tx('Ezabatu', 'Borrar') }))) return;
      try { for (const r of rs) await c.api.colDel('arbRespuestas', r.id); await c.api.colDel('arbEncuestas', id); location.hash = h('encuestas'); } catch (err) { toastErr(err); } };
  };
  draw();
}

// ---------------------------------------------------------------------
//  Incidencias a la federación
// ---------------------------------------------------------------------
const pillInc = (i) => `<span class="st-pill ${EST_INC[i.estado]?.c || 'wait'}">${esc(lab(EST_INC[i.estado]))}</span>`;
const rowInc = (i, g) => `<a class="msg-row ${g && i.estado === 'recibida' ? 'unread' : ''}" href="${h('incidencia/' + i.id)}"><span class="msg-t"><span class="tipo-tag">${esc(lab(TIPOS_INC.find((t) => t.id === i.tipo)))}</span><strong>${esc(i.comp?.nombre || '—')}${i.prueba ? ' · ' + esc(i.prueba) : ''}${i.serie ? ' · ' + tx('serie', 'serie') + ' ' + esc(i.serie) : ''}</strong>
  <small>${g ? (i.anonimo ? '🕶️ ' + tx('Anonimoa', 'Anónima') + ' · ' : '') + esc(i.nombre) + ' · ' : ''}${C().fmtDate(i.fecha)}</small></span>${pillInc(i)}</a>`;

async function incidenciasJuez(view, alive) {
  const c = C(); const uid = c.S.user.uid; view.innerHTML = loading();
  const [mias, comps] = await Promise.all([c.api.colList('arbIncidencias', [['uid', '==', uid]]).catch(() => []), compsCalendario()]);
  if (!alive()) return;
  const pasadas = comps.filter((x) => x.inicio <= isoDay()).reverse().slice(0, 40);
  view.innerHTML = back(h('')) + `<h1>⚠️ ${tx('Gorabehera baten berri eman', 'Avisar de una incidencia')}</h1>
    <p class="fine">${tx('Emaitza gaizki igota, deskalifikazio bat gaizki idatzita… Federazioari iristen zaio.', 'Un resultado mal subido, una descalificación mal anotada… Llega a la federación.')}</p>
    <form class="card form" id="inf">
      <label>${tx('Txapelketa', 'Competición')}<select name="comp"><option value="">— ${tx('Eskuz idatzi', 'Escribir a mano')} —</option>${pasadas.map((x, i) => `<option value="${i}">${dmy(x.inicio)} · ${esc(compName(x))}</option>`).join('')}</select></label>
      <label data-otra>${tx('Txapelketaren izena', 'Nombre de la competición')}<input name="compTxt" maxlength="120"></label>
      <div class="two"><label>${tx('Proba', 'Prueba')}<input name="prueba" maxlength="60" placeholder="${tx('3 · 50 librea', '3 · 50 libre')}"></label><label>${tx('Seriea', 'Serie')}<input name="serie" maxlength="10"></label></div>
      <fieldset><legend>${tx('Mota', 'Tipo')}</legend><div class="seg seg-wrap">${TIPOS_INC.map((t, i) => `<label class="radio-pill"><input type="radio" name="tipo" value="${t.id}" ${i ? '' : 'checked'}> ${esc(lab(t))}</label>`).join('')}</div></fieldset>
      <label>${tx('Zer gertatu da', 'Qué ha pasado')}<textarea name="txt" rows="4" required maxlength="2000"></textarea></label>
      <label class="btn small secondary file-btn">📎 ${tx('Argazkia edo dokumentua (akta, orria…)', 'Foto o documento (acta, hoja…)')}<input type="file" name="adj" accept="image/*,application/pdf" multiple hidden></label><span class="fine" id="adj-n"></span>
      <label class="check"><input type="checkbox" name="anon"> <span><b>${tx('Anonimoki bidali', 'Enviar de forma anónima')}</b><br><small class="fine">${tx('Beste epaileek ez dute zure izena ikusiko. Federazioak bai, datu gehiago behar baditu.', 'Los demás árbitros/as no verán tu nombre. La federación sí, por si necesita más datos.')}</small></span></label>
      <button class="btn" id="inf-send">${tx('Federazioari bidali', 'Enviar a la federación')}</button></form>
    <h2>${tx('Nire gorabeherak', 'Mis incidencias')}</h2><div class="card">${mias.sort((a, b) => (b.fecha || 0) - (a.fecha || 0)).map((i) => rowInc(i, false)).join('') || `<p class="muted">—</p>`}</div>`;
  const f = view.querySelector('#inf');
  f.comp.onchange = () => { view.querySelector('[data-otra]').hidden = !!f.comp.value; };
  f.adj.onchange = () => { view.querySelector('#adj-n').textContent = [...f.adj.files].map((x) => x.name).join(', '); };
  f.onsubmit = async (e) => { e.preventDefault();
    const x = f.comp.value ? pasadas[+f.comp.value] : null; const nombre = x ? compName(x) : f.compTxt.value.trim();
    if (!nombre) return c.toast(tx('Aukeratu txapelketa.', 'Elige la competición.'), 'error');
    const btn = view.querySelector('#inf-send'); btn.disabled = true;
    try {
      const adjuntos = []; for (const fl of [...f.adj.files].slice(0, 5)) adjuntos.push(await upload(fl, { tipo: 'arbitral' }));
      await c.api.colAdd('arbIncidencias', { uid: c.S.user.uid, nombre: c.fullName(c.S.profile), anonimo: !!f.anon.checked, comp: { id: x?.id || '', nombre, inicio: x?.inicio || '' },
        prueba: f.prueba.value.trim(), serie: f.serie.value.trim(), tipo: f.tipo.value, texto: f.txt.value.trim(), adjuntos, estado: 'recibida', avisoFed: true, avisoAutor: false });
      c.toast(tx('Bidalita. Eskerrik asko.', 'Enviada. Gracias.'), 'ok'); incidenciasJuez(view, alive);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
}

async function incidenciasGestion(view, alive) {
  const c = C(); view.innerHTML = loading();
  const ls = await c.api.colList('arbIncidencias', []).catch(() => []); if (!alive()) return;
  const st = (c.S.arbI ||= { tab: 'recibida' });
  const draw = () => {
    view.innerHTML = back(h('')) + `<h1>⚠️ ${tx('Jasotako gorabeherak', 'Incidencias recibidas')}</h1>
      ${juez() ? `<p><a href="${h('incidencias/mias')}">${tx('Gorabehera baten berri eman', 'Avisar de una incidencia')} ›</a></p>` : ''}
      <div class="seg seg-wrap">${Object.keys(EST_INC).map((k) => `<button data-t="${k}" class="${st.tab === k ? 'on' : ''}">${esc(lab(EST_INC[k]))} (${ls.filter((i) => i.estado === k).length})</button>`).join('')}</div>
      <div class="card">${ls.filter((i) => i.estado === st.tab).sort((a, b) => (b.fecha || 0) - (a.fecha || 0)).map((i) => rowInc(i, true)).join('') || `<p class="muted">—</p>`}</div>`;
    view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.t; draw(); }; });
  };
  draw();
}

async function incidenciaDetalle(view, alive, id) {
  const c = C(); view.innerHTML = loading();
  const i = await c.api.colGet('arbIncidencias', id).catch(() => null); if (!alive()) return;
  if (!i) { view.innerHTML = notice(c.t('notFound')); return; }
  const g = gestor(); const ref = { col: 'arbIncidencias', id };
  view.innerHTML = back(g ? h('incidencias') : h('incidencias/mias')) + `<h1>⚠️ ${esc(lab(TIPOS_INC.find((t) => t.id === i.tipo)))}</h1>
    <p>${pillInc(i)}</p>
    <section class="card"><p><b>${esc(i.comp?.nombre || '—')}</b>${i.comp?.inicio ? ' · ' + dmy(i.comp.inicio) : ''}${i.prueba ? ' · ' + tx('Proba', 'Prueba') + ' ' + esc(i.prueba) : ''}${i.serie ? ' · ' + tx('Seriea', 'Serie') + ' ' + esc(i.serie) : ''}</p>
      ${g ? `<p class="fine">${i.anonimo ? '🕶️ ' + tx('Anonimoki bidalia (beste epaileek ez dute izena ikusten)', 'Enviada de forma anónima (los demás árbitros/as no ven el nombre)') + ' · ' : ''}${esc(i.nombre)} · ${c.fmtDate(i.fecha)}</p>` : ''}
      <p>${esc(i.texto).replace(/\n/g, '<br>')}</p>
      ${(i.adjuntos || []).map((a, k) => `<button class="btn small secondary" data-a="${k}">${fileIcon(a.mime)} ${esc((a.nombre || 'archivo').slice(0, 30))}</button>`).join('')}</section>
    ${i.respuesta ? `<section class="card"><h3>${tx('Federazioaren erantzuna', 'Respuesta de la federación')}</h3><p>${esc(i.respuesta).replace(/\n/g, '<br>')}</p></section>` : ''}
    ${g ? `<form class="card form" id="ir"><label>${tx('Egoera', 'Estado')}<select name="est">${Object.keys(EST_INC).map((k) => `<option value="${k}" ${i.estado === k ? 'selected' : ''}>${esc(lab(EST_INC[k]))}</option>`).join('')}</select></label>
      <label>${tx('Erantzuna (bidaltzaileak jasoko du)', 'Respuesta (la recibe quien la envió)')}<textarea name="resp" rows="3" maxlength="2000">${esc(i.respuesta || '')}</textarea></label><button class="btn">${c.t('save')}</button></form>` : ''}`;
  view.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = i.adjuntos[+b.dataset.a]; openPrivate(a.id, ref, a.nombre); }; });
  view.querySelector('#ir')?.addEventListener('submit', async (e) => { e.preventDefault();
    const d = { estado: e.target.est.value, respuesta: e.target.resp.value.trim() };
    try { await c.api.colUpdate('arbIncidencias', id, { ...d, avisoAutor: d.respuesta !== (i.respuesta || '') || d.estado !== i.estado, gestionadoPor: c.S.user.uid }); c.toast(c.t('saved'), 'ok'); incidenciaDetalle(view, alive, id); } catch (err) { toastErr(err); } });
}

// ---------------------------------------------------------------------
//  Comunidad arbitral (temas y respuestas). La autoría va aparte (arbAutoria).
// ---------------------------------------------------------------------
async function publicar(col, docId, autoriaId, d, anon) {
  const c = C();
  await c.api.colSet('arbAutoria', autoriaId, { uid: c.S.user.uid, nombre: c.fullName(c.S.profile), anonimo: anon, ruta: col + '/' + docId }, false);
  await c.api.colSet(col, docId, { ...d, anonimo: anon, nombre: anon ? '' : c.fullName(c.S.profile), cuando: Date.now() }, false);
}
const autor = (x) => (x.anonimo ? `🕶️ ${tx('Anonimoa', 'Anónimo')}` : esc(x.nombre || '—'));

async function comunidad(view, alive) {
  const c = C(); view.innerHTML = loading();
  const ls = await c.api.colList('arbTemas', []).catch(() => []); if (!alive()) return;
  ls.sort((a, b) => (b.ultimo || b.cuando || 0) - (a.ultimo || a.cuando || 0));
  view.innerHTML = back(h('')) + `<h1>💬 ${tx('Epaileen komunitatea', 'Comunidad arbitral')}</h1>
    <p class="fine">${tx('Iruzkintzeko eta elkarrengandik ikasteko. Ez jarri kirolarien izenik.', 'Para comentar y aprender entre árbitros/as. No pongas nombres de deportistas.')}</p>
    ${ls.map((t) => `<a class="card tema-card" href="${h('tema/' + t.id)}"><div class="tema-h"><b>${autor(t)}</b><small>${c.fmtDate(t.cuando)}</small></div><strong>${esc(t.titulo)}</strong>
      <span>${esc((t.texto || '').slice(0, 160))}</span><small class="fine">💬 ${t.nResp || 0}</small></a>`).join('') || `<p class="muted">${tx('Oraindik ez dago gairik.', 'Todavía no hay temas.')}</p>`}
    ${juez() || gestor() ? `<form class="card form" id="nt"><h3>${tx('Gai berria', 'Nuevo tema')}</h3><input name="tit" required maxlength="120" placeholder="${tx('Izenburua', 'Título')}" aria-label="${tx('Izenburua', 'Título')}">
      <textarea name="txt" rows="3" required maxlength="3000" placeholder="${tx('Idatzi hemen…', 'Escribe aquí…')}" aria-label="${tx('Mezua', 'Mensaje')}"></textarea>
      <label class="check"><input type="checkbox" name="anon"> ${tx('Anonimoki argitaratu', 'Publicar de forma anónima')}</label><p class="fine">${tx('Anonimoa: beste epaileek ez dute zure izena ikusiko; federazioak bai.', 'Anónimo: los demás árbitros/as no verán tu nombre; la federación sí.')}</p>
      <button class="btn">${tx('Argitaratu', 'Publicar')}</button></form>` : ''}`;
  view.querySelector('#nt')?.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; const id = 't' + rid();
    try { await publicar('arbTemas', id, id, { titulo: f.tit.value.trim(), texto: f.txt.value.trim(), nResp: 0, ultimo: Date.now() }, !!f.anon.checked); c.toast(tx('Argitaratuta', 'Publicado'), 'ok'); location.hash = h('tema/' + id); } catch (err) { toastErr(err); } });
}

async function tema(view, alive, id) {
  const c = C(); view.innerHTML = loading();
  const [t, rs] = await Promise.all([c.api.colGet('arbTemas', id).catch(() => null), c.api.colList(`arbTemas/${id}/resp`, []).catch(() => [])]);
  if (!alive()) return; if (!t) { view.innerHTML = notice(c.t('notFound')); return; }
  const g = gestor(); rs.sort((a, b) => (a.cuando || 0) - (b.cuando || 0));
  // Quien gestiona ve la autoría real de lo anónimo
  let aut = {}; if (g) { const ids = [id, ...rs.map((r) => id + '__' + r.id)]; const got = await Promise.all(ids.map((k) => c.api.colGet('arbAutoria', k).catch(() => null))); ids.forEach((k, i) => { aut[k] = got[i]; }); }
  const quien = (x, k) => autor(x) + (g && x.anonimo && aut[k] ? ` <small class="fine">(${esc(aut[k].nombre)})</small>` : '');
  const del = (k) => (g ? `<button class="btn small danger" data-del="${k}">🗑️ ${tx('Ezabatu', 'Borrar')}</button>` : '');
  view.innerHTML = back(h('comunidad')) + `<h1>${esc(t.titulo)}</h1>
    <div class="msg-bubble club"><div class="mb-h"><b>${quien(t, id)}</b><small>${c.fmtDate(t.cuando)}</small></div><p>${esc(t.texto).replace(/\n/g, '<br>')}</p>${del('tema')}</div>
    ${rs.map((r) => `<div class="msg-bubble ${r.anonimo ? 'club' : 'fed'}"><div class="mb-h"><b>${quien(r, id + '__' + r.id)}</b><small>${c.fmtDate(r.cuando)}</small></div><p>${esc(r.texto).replace(/\n/g, '<br>')}</p>${del(r.id)}</div>`).join('')}
    ${juez() || g ? `<form class="card form" id="rp"><textarea name="txt" rows="3" required maxlength="3000" placeholder="${tx('Erantzun…', 'Responder…')}" aria-label="${tx('Erantzuna', 'Respuesta')}"></textarea>
      <label class="check"><input type="checkbox" name="anon"> ${tx('Anonimoki', 'De forma anónima')}</label><button class="btn">${tx('Erantzun', 'Responder')}</button></form>` : ''}`;
  view.querySelector('#rp')?.addEventListener('submit', async (e) => { e.preventDefault(); const r = 'r' + rid();
    try { await publicar(`arbTemas/${id}/resp`, r, id + '__' + r, { texto: e.target.txt.value.trim() }, !!e.target.anon.checked);
      await c.api.colUpdate('arbTemas', id, { nResp: (t.nResp || 0) + 1, ultimo: Date.now() }).catch(() => {}); tema(view, alive, id); } catch (err) { toastErr(err); } });
  view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => {
    if (!(await confirmSheet({ titulo: tx('Mezua ezabatu', 'Borrar el mensaje'), borra: [b.dataset.del === 'tema' ? tx('Gaia eta erantzun guztiak', 'El tema y todas sus respuestas') : tx('Erantzun hau', 'Esta respuesta')], boton: tx('Ezabatu', 'Borrar') }))) return;
    try { if (b.dataset.del === 'tema') { for (const r of rs) await c.api.colDel(`arbTemas/${id}/resp`, r.id); await c.api.colDel('arbTemas', id); location.hash = h('comunidad'); }
      else { await c.api.colDel(`arbTemas/${id}/resp`, b.dataset.del); await c.api.colUpdate('arbTemas', id, { nResp: Math.max(0, (t.nResp || 1) - 1) }).catch(() => {}); tema(view, alive, id); } } catch (err) { toastErr(err); } }; });
}
