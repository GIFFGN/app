// =====================================================================
//  v21 · SOLICITUD DE SEDE (ítem 80)
//  Los clubes (cuenta de club o personal técnico «como club») piden, dentro del
//  plazo, ser sede y/u organizador de las competiciones de una temporada.
//  La federación ve todas las solicitudes, elige sede y organizador por
//  competición y lleva la propuesta por sus pasos:
//    Borrador → Ratificada por la Junta → Enviada a la Asamblea →
//    Aprobada por la Asamblea → Resolución enviada a los clubes.
//  Si la Asamblea la rechaza, vuelve a borrador (2.ª propuesta) con historial.
//  Firestore: config/sedes (lista de competiciones + temporada en curso),
//  sedesTemporada/{temporada} (plazo, propuesta, paso, historial),
//  sedesSolicitudes/{temporada}_{clubId} (una solicitud por club y temporada).
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, dmy, isoDay, modal, pdfLib, fetchBytes, pdfSafe, wrap, temporadaActual, confirmSheet, editorLista } from './ext-common.js';
import { upload } from './gestiones.js';
import { CLUBES, clubKey } from './v12.js';

// Las 11 competiciones del reparto 26-27 (ediciones +1). La lista la edita el personal GIF.
export const COMPS_BASE = [
  ['open-master', 'Gipuzkoako Open Master Txapelketa', 'Campeonato Open Máster de Gipuzkoa'],
  ['neguko-junior-senior', 'Gipuzkoako Neguko Txapelketa Junior eta Senior', 'Campeonato de Invierno de Gipuzkoa Junior y Sénior'],
  ['teknifikazioa', 'Teknifikazio Saria', 'Trofeo de Tecnificación'],
  ['neguko-infantil', 'Gipuzkoako Neguko Txapelketa Infantila + Neguko Saria', 'Campeonato de Invierno Infantil de Gipuzkoa + Trofeo de Invierno'],
  ['kluben-kopa', 'Gipuzkoako Kluben Kopa', 'Copa de Clubes de Gipuzkoa'],
  ['udaberri', 'Gipuzkoako Udaberri Saria', 'Trofeo de Primavera de Gipuzkoa'],
  ['igerilari-osoa', 'Igerilari Osoa', 'Nadador/a Completo/a'],
  ['open-p50', 'XI. Gipuzkoa Open Saria (P50)', 'XI Trofeo Gipuzkoa Open (P50)'],
  ['udako-saria', 'Gipuzkoako Udako Saria', 'Trofeo de Verano de Gipuzkoa'],
  ['udako-infantil', 'Gipuzkoako Infantilen eta Adinen arteko Udako Txapelketa', 'Campeonato de Verano de Gipuzkoa Infantil e Interedades'],
  ['udako-junior-abs', 'Gipuzkoako Udako Txapelketa Junior eta Absolutua', 'Campeonato de Verano de Gipuzkoa Junior y Absoluto'],
].map(([id, eu, es]) => ({ id, eu, es }));

const FASES = [['Zirriborroa', 'Borrador'], ['Zuzendaritza Batzordeak berretsia', 'Ratificada por la Junta'], ['Batzar Nagusira bidalia', 'Enviada a la Asamblea'],
  ['Batzar Nagusiak onartua', 'Aprobada por la Asamblea'], ['Ebazpena klubei bidalia', 'Resolución enviada a los clubes']];
const h = (x = '') => X.C.href('sedes', X.C.S.lang, x);
const nm = (c) => (X.C.S.lang === 'es' ? c.es : c.eu);
const sigTemp = (t) => { const y = Number(String(t).slice(0, 4)) + 1; return `${y}-${String(y + 1).slice(2)}`; };
const tempLarga = (t) => `${t.slice(0, 4)}-${Number(t.slice(0, 4)) + 1}`;
const tsIni = (iso) => new Date(iso + 'T00:00:00').getTime();
const tsFin = (iso) => new Date(iso + 'T23:59:59').getTime();
const abierto = (T) => !!T && (T.fase || 0) === 0 && T.abreTs && Date.now() >= T.abreTs && Date.now() <= T.cierraTs;
const plazoTxt = (T) => (!T?.abre ? tx('Federazioak ez du eperik ireki oraindik.', 'La federación aún no ha abierto el plazo.')
  : abierto(T) ? tx(`Epea irekita: ${dmy(T.abre)} – ${dmy(T.cierra)}`, `Plazo abierto del ${dmy(T.abre)} al ${dmy(T.cierra)}`)
  : Date.now() < T.abreTs ? tx(`Epea ${dmy(T.abre)}an irekiko da (${dmy(T.cierra)} arte).`, `El plazo se abre el ${dmy(T.abre)} (hasta el ${dmy(T.cierra)}).`)
  : tx(`Epea itxita (${dmy(T.abre)} – ${dmy(T.cierra)}).`, `Plazo cerrado (${dmy(T.abre)} – ${dmy(T.cierra)}).`));
const pasos = (f) => `<div class="steps">${FASES.map((x, i) => `<span class="${i < f ? 'ok' : i === f ? 'now' : ''}">${i < f ? '✓ ' : ''}${esc(tx(x[0], x[1]))}</span>`).join('')}</div>`;
const sedeClub = () => { const C = X.C; return (C.hasRole('club') || C.hasRole('tecnico')) && C.S.profile?.clubId ? C.S.profile.clubId : ''; };

async function cargarConfig() {
  const C = X.C; let cfg = null; try { cfg = await C.api.colGet('config', 'sedes'); } catch {}
  return { comps: cfg?.comps?.length ? cfg.comps : COMPS_BASE, temporada: cfg?.temporada || sigTemp(temporadaActual()) };
}
const cargarT = async (t) => { try { return await X.C.api.colGet('sedesTemporada', t); } catch { return null; } };

export async function viewSedes(view, alive, extra) {
  const C = X.C; const staff = C.isStaff(); const clubish = C.hasRole('club') || C.hasRole('tecnico');
  if (!staff && !clubish) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  const p = String(extra || '').split('/').filter(Boolean);
  if (staff && (p[0] === 'federacion' || !clubish)) return fedPanel(view, alive, p[1]);
  if (p[0] === 'nueva') return formClub(view, alive, p[1]);
  return clubHome(view, alive, p[0]);
}

// ---------------------------------------------------------------------
//  Club
// ---------------------------------------------------------------------
async function clubHome(view, alive, tSel) {
  const C = X.C; const zona = C.hasRole('club') ? 'club' : 'tecnico'; const up = C.href('intranet', C.S.lang, `zona/${zona}/gestiones`);
  if (!sedeClub()) { view.innerHTML = back(up) + notice(tx('Zure kontuak ez du klubik esleituta. Idatzi administratzaileari.', 'Tu cuenta no tiene club asignado. Escribe al administrador/a.')); return; }
  view.innerHTML = back(up) + loading();
  const cfg = await cargarConfig(); const t = tSel || cfg.temporada;
  const [T, sol] = await Promise.all([cargarT(t), C.api.colGet('sedesSolicitudes', `${t}_${sedeClub()}`).catch(() => null)]);
  if (!alive()) return;
  const f = T?.fase || 0; const comps = cfg.comps; const byId = Object.fromEntries(comps.map((c) => [c.id, c]));
  const prev = `${Number(t.slice(0, 4)) - 1}-${t.slice(2, 4)}`; const next = sigTemp(t);
  const res = f >= 4 ? resolucionTabla(T, comps) : '';
  view.innerHTML = back(up) + `<h1>🏟️ ${tx('Egoitza eskaera', 'Solicitud de sede')}</h1>
    <div class="cal-nav per-nav season-nav"><a class="link" href="${h(prev)}">‹</a><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}</b>${t < cfg.temporada ? `<a class="link" href="${h(next)}">›</a>` : '<span></span>'}</div>
    <div class="card"><p class="plazo">🗓️ ${esc(plazoTxt(T))}</p>${T ? pasos(f) : ''}</div>
    ${res ? `<h2>${tx('Ebazpena', 'Resolución')}</h2>${res}` : ''}
    <h2>${tx('Zuen eskaera', 'Vuestra solicitud')}</h2>
    ${sol ? `<div class="card"><p class="fine">${tx('Bidalia', 'Enviada')} ${esc(C.fmtDate(sol.fechaEnvio))} · ${esc(sol.autorNombre || '')}${sol.como === 'tecnico' ? ' (' + tx('teknikaria', 'técnico/a') + ')' : ''}</p>
        ${Object.entries(sol.comps || {}).map(([id, x]) => `<div class="sede-opt"><div><b>${esc(byId[id] ? nm(byId[id]) : id)}</b>
          <small>${x.s ? esc([x.piscina, x.calles ? x.calles + ' ' + tx('kale', 'calles') : ''].filter(Boolean).join(' · ')) : tx('Antolatzaile gisa bakarrik', 'Solo como organizador')}</small>${x.obs ? `<small>💬 ${esc(x.obs)}</small>` : ''}</div>
          ${x.s ? '<span class="badge b-s">' + tx('EGOITZA', 'SEDE') + '</span>' : ''}${x.o ? '<span class="badge b-o">' + tx('ANTOL.', 'ORG.') + '</span>' : ''}</div>`).join('')}
        ${abierto(T) ? `<div class="actions"><a class="btn secondary" href="${h('nueva/' + t)}">✏️ ${tx('Aldatu', 'Cambiar')}</a><button class="btn secondary danger" id="s-del">🗑️ ${tx('Ezabatu eskaera', 'Borrar la solicitud')}</button></div>` : ''}</div>`
      : `<div class="card"><p class="muted">${tx('Ez duzue eskaerarik bidali denboraldi honetarako.', 'No habéis enviado ninguna solicitud para esta temporada.')}</p>
        ${abierto(T) ? `<a class="btn" href="${h('nueva/' + t)}">＋ ${tx('Eskaera berria', 'Nueva solicitud')}</a>` : ''}</div>`}`;
  view.querySelector('#s-del')?.addEventListener('click', async () => {
    if (!await confirmSheet({ titulo: tx('Eskaera ezabatu?', '¿Borrar la solicitud?'), borra: [tx('Zuen klubaren eskaera denboraldi honetarako', 'La solicitud de vuestro club para esta temporada')], boton: tx('Ezabatu', 'Borrar') })) return;
    try { await C.api.colDel('sedesSolicitudes', sol.id); C.toast(tx('Ezabatuta.', 'Borrada.'), 'ok'); clubHome(view, alive, t); } catch (e) { toastErr(e); }
  });
}

async function formClub(view, alive, tSel) {
  const C = X.C; const P = C.S.profile || {}; if (!sedeClub()) { location.hash = h(''); return; }
  view.innerHTML = back(h(tSel || '')) + loading();
  const cfg = await cargarConfig(); const t = tSel || cfg.temporada;
  const [T, sol] = await Promise.all([cargarT(t), C.api.colGet('sedesSolicitudes', `${t}_${sedeClub()}`).catch(() => null)]);
  if (!alive()) return;
  if (!abierto(T)) { view.innerHTML = back(h(t)) + notice(esc(plazoTxt(T))); return; }
  const S = JSON.parse(JSON.stringify(sol?.comps || {}));
  const comps = cfg.comps.filter((c) => !c.oculto || S[c.id]);
  const draw = () => {
    view.innerHTML = back(h(t)) + `<h1>🏟️ ${tx('Egoitza eskaera', 'Solicitud de sede')}</h1>
    <div class="card"><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}</b><p class="plazo">🗓️ ${esc(plazoTxt(T))}</p>
      <p class="fine">${tx('Kluba', 'Club')}: <b>${esc(P.club || '')}</b> · ${tx('Eskatzen du', 'Lo pide')}: ${esc(C.fullName(P))}${C.hasRole('club') ? '' : ' (' + tx('teknikaria, klub gisa', 'técnico/a, como club') + ')'}</p></div>
    <h2>${tx('Txapelketak', 'Competiciones')}</h2><p class="fine">${tx('Markatu eskatzen dituzuenak. Bakoitzean, egoitza, antolatzailea edo biak izan nahi duzuen.', 'Marca las que pedís. En cada una, si queréis ser sede, organizador o las dos cosas.')}</p>
    <form class="form" id="s-f">${comps.map((c) => { const s = S[c.id]; return `<div class="card sede-comp ${s ? 'on' : ''}">
      <label class="check sede-h"><input type="checkbox" data-c="${esc(c.id)}" ${s ? 'checked' : ''}> <span><b>${esc(nm(c))}</b><small>${esc(C.S.lang === 'es' ? c.eu : c.es)}</small></span></label>
      ${s ? `<div class="sede-det"><div class="chips-row"><label class="check"><input type="checkbox" data-k="s" data-i="${esc(c.id)}" ${s.s ? 'checked' : ''}> 🏊 ${tx('Egoitza', 'Sede')}</label>
        <label class="check"><input type="checkbox" data-k="o" data-i="${esc(c.id)}" ${s.o ? 'checked' : ''}> 📋 ${tx('Antolatzailea', 'Organizador')}</label></div>
        ${s.s ? `<div class="grid2"><label>${tx('Proposatzen duzuen igerilekua', 'Piscina que proponéis')}<input data-k="piscina" data-i="${esc(c.id)}" maxlength="120" value="${esc(s.piscina || '')}" required></label>
          <label>${tx('Kale kopurua', 'Nº de calles')}<input type="number" min="1" max="12" data-k="calles" data-i="${esc(c.id)}" value="${esc(s.calles || '')}" required></label></div>`
          : `<p class="fine">${tx('Antolatzaile gisa bakarrik: ez da igerilekurik behar.', 'Solo organizador: no hace falta piscina.')}</p>`}
        <label>${tx('Oharrak', 'Observaciones')}<textarea data-k="obs" data-i="${esc(c.id)}" rows="2" maxlength="600" placeholder="${tx('Aukerakoa', 'Opcional')}">${esc(s.obs || '')}</textarea></label></div>` : ''}</div>`; }).join('')}
      <button class="btn" id="s-send">${tx('Bidali eskaera', 'Enviar solicitud')} (${Object.keys(S).length})</button></form>`;
    const f = view.querySelector('#s-f');
    f.querySelectorAll('[data-c]').forEach((b) => { b.onchange = () => { if (b.checked) S[b.dataset.c] = { s: true, o: true }; else delete S[b.dataset.c]; draw(); }; });
    f.querySelectorAll('[data-k]').forEach((inp) => { const fn = () => { const x = S[inp.dataset.i]; x[inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value; if (inp.type === 'checkbox') draw(); }; inp.oninput = fn; if (inp.type === 'checkbox') inp.onchange = fn; });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const ids = Object.keys(S); if (!ids.length) return C.toast(tx('Markatu txapelketaren bat.', 'Marca alguna competición.'), 'error');
      for (const id of ids) { const x = S[id]; if (!x.s && !x.o) return C.toast(tx('Txapelketa bakoitzean, egoitza edo antolatzailea.', 'En cada competición, sede u organizador.'), 'error'); }
      const comps2 = {}; ids.forEach((id) => { const x = S[id]; comps2[id] = { s: !!x.s, o: !!x.o, piscina: x.s ? String(x.piscina || '').trim() : '', calles: x.s ? Number(x.calles) || 0 : 0, obs: String(x.obs || '').trim() }; });
      const btn = view.querySelector('#s-send'); btn.disabled = true;
      try {
        await C.api.colSet('sedesSolicitudes', `${t}_${sedeClub()}`, { temporada: t, clubId: sedeClub(), club: P.club || '', uid: C.S.user.uid, autorNombre: C.fullName(P), email: P.email || C.S.user.email || '',
          como: C.hasRole('club') ? 'club' : 'tecnico', comps: comps2, fechaEnvio: sol?.fechaEnvio || Date.now(), cambiada: !!sol, avisoFed: true }, false);
        C.toast(tx('Bidalita.', 'Enviada.'), 'ok'); location.hash = h(t);
      } catch (err) { toastErr(err); btn.disabled = false; }
    };
  };
  draw();
}

function resolucionTabla(T, comps) {
  const P = T?.prop || {};
  const filas = comps.filter((c) => P[c.id]?.sedeNom || P[c.id]?.orgNom);
  return `<div class="card scroll"><table class="tbl"><thead><tr><th>${tx('Txapelketa', 'Competición')}</th><th>${tx('Egoitza', 'Sede')}</th><th>${tx('Antolatzailea', 'Organiza')}</th></tr></thead>
    <tbody>${filas.map((c) => `<tr><td>${esc(nm(c))}</td><td>${esc(P[c.id].sedeNom || '—')}</td><td>${esc(P[c.id].orgNom || '—')}</td></tr>`).join('') || `<tr><td colspan="3" class="muted">—</td></tr>`}</tbody></table></div>`;
}

// ---------------------------------------------------------------------
//  Federación
// ---------------------------------------------------------------------
async function fedPanel(view, alive, tSel) {
  const C = X.C; view.innerHTML = back(C.href('intranet', C.S.lang)) + loading();
  const cfg = await cargarConfig(); const t = tSel || cfg.temporada;
  let T = await cargarT(t); let sols = [];
  try { sols = await C.api.colList('sedesSolicitudes', [['temporada', '==', t]]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  T ||= { fase: 0, prop: {}, historial: [] }; T.prop ||= {}; T.historial ||= [];
  const comps = cfg.comps; const f = T.fase || 0;
  const porComp = (id) => sols.filter((s) => s.comps?.[id]).map((s) => ({ ...s.comps[id], clubId: s.clubId, club: s.club }));
  const prev = `${Number(t.slice(0, 4)) - 1}-${t.slice(2, 4)}`; const next = sigTemp(t);
  const nComps = comps.filter((c) => T.prop[c.id]?.sedeNom).length;
  view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>🏟️ ${tx('Egoitzen banaketa', 'Reparto de sedes')} ${esc(t)}</h1>
    <div class="cal-nav per-nav season-nav"><a class="link" href="${h('federacion/' + prev)}">‹</a><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}${t === cfg.temporada ? ' ★' : ''}</b><a class="link" href="${h('federacion/' + next)}">›</a></div>
    <div class="card"><b>${tx('Eskaeren epea', 'Plazo de solicitudes')}</b>
      <form class="form" id="pl-f"><div class="grid2"><label>${tx('Irekitzen da', 'Abre')}<input type="date" name="abre" value="${esc(T.abre || '')}" required></label><label>${tx('Ixten da', 'Cierra')}<input type="date" name="cierra" value="${esc(T.cierra || '')}" required></label></div>
      <p class="plazo">🗓️ ${esc(plazoTxt(T))}</p>
      <label class="check"><input type="checkbox" name="cur" ${t === cfg.temporada ? 'checked' : ''}> ${tx('Klubek denboraldi hau ikusten dute (★)', 'Los clubes ven esta temporada (★)')}</label>
      <div class="actions"><button class="btn small">${tx('Gorde epea', 'Guardar plazo')}</button><button type="button" class="btn small secondary" id="pl-comps">⚙️ ${tx('Txapelketen zerrenda', 'Lista de competiciones')}</button></div></form>
      <p class="fine">${new Set(sols.map((s) => s.clubId)).size} ${tx('klubek', 'clubes han enviado')} ${sols.reduce((n, s) => n + Object.keys(s.comps || {}).length, 0)} ${tx('eskaera bidali dituzte', 'solicitudes')}</p></div>
    ${pasos(f)}
    <div class="card" id="fase"></div>
    <h2>${tx('Txostena · aukeratu txapelketa bakoitzeko', 'Informe · elige por competición')}</h2>
    ${f > 0 ? `<p class="fine">🔒 ${tx('Proposamena zirriborroan bakarrik alda daiteke.', 'La propuesta solo se puede cambiar en borrador.')}</p>` : ''}
    <form class="form" id="pr-f">${comps.filter((c) => !c.oculto || T.prop[c.id] || porComp(c.id).length).map((c) => { const r = porComp(c.id); const pp = T.prop[c.id] || {}; return `<div class="card sede-comp">
      <h4>${esc(nm(c))} <small class="muted">· ${r.length} ${tx('eskaera', 'sol.')}</small></h4>
      ${r.map((x) => `<div class="sede-opt"><div><b>${esc(x.club)}</b> ${x.s ? '<span class="badge b-s">' + tx('EGOITZA', 'SEDE') + '</span>' : ''}${x.o ? '<span class="badge b-o">' + tx('ANTOL.', 'ORG.') + '</span>' : ''}
        <small>${x.s ? esc(x.piscina + ' · ' + x.calles + ' ' + tx('kale', 'calles')) : tx('Igerilekurik gabe (antolatzailea bakarrik)', 'Sin piscina (solo organizador)')}</small>${x.obs ? `<small>💬 ${esc(x.obs)}</small>` : ''}</div>
        <label class="pk">${tx('Egoitza', 'Sede')}<input type="radio" name="s-${esc(c.id)}" value="${esc(x.clubId)}" data-n="${esc(x.club)}" data-p="${esc(x.piscina || '')}" ${x.s ? '' : 'disabled'} ${pp.sede === x.clubId ? 'checked' : ''} ${f ? 'disabled' : ''}></label>
        <label class="pk">${tx('Antol.', 'Org.')}<input type="radio" name="o-${esc(c.id)}" value="${esc(x.clubId)}" data-n="${esc(x.club)}" ${x.o ? '' : 'disabled'} ${pp.org === x.clubId ? 'checked' : ''} ${f ? 'disabled' : ''}></label></div>`).join('')}
      <div class="grid2"><label>${tx('Egoitza (eskuz)', 'Sede (a mano)')}<input data-m="sede" data-c="${esc(c.id)}" maxlength="120" value="${esc(pp.sedeMano || '')}" placeholder="${tx('Beste bat, zerrendan ez badago', 'Otra, si no está en la lista')}" ${f ? 'disabled' : ''}></label>
        <label>${tx('Antolatzailea (eskuz)', 'Organizador (a mano)')}<input data-m="org" data-c="${esc(c.id)}" maxlength="120" value="${esc(pp.orgMano || '')}" ${f ? 'disabled' : ''}></label></div>
      ${!r.length ? `<p class="fine">${tx('Inork ez du eskatu.', 'Nadie la ha pedido.')}</p>` : ''}</div>`; }).join('')}
      ${f === 0 ? `<button class="btn">${tx('Gorde proposamena', 'Guardar propuesta')}</button>` : ''}</form>
    <div class="actions"><button class="btn secondary" id="pdf-inf">📄 ${tx('Deskargatu txostena (PDF)', 'Descargar el informe (PDF)')}</button></div>
    <h2>${tx('Historia', 'Historial')}</h2><div class="card fine">${T.historial.length ? T.historial.map((x) => `${esc(dmy(x.fecha || isoDay(new Date(x.f))))} · ${esc(tx(...(HIST[x.t] || [x.t, x.t])))}${x.ronda > 1 ? ' (' + x.ronda + '.ª)' : ''} · ${esc(x.nombre || '')}`).join('<br>') : tx('Urratsik ez oraindik.', 'Sin pasos todavía.')}</div>`;

  const guardarT = async (d) => { await C.api.colSet('sedesTemporada', t, d, true); Object.assign(T, d); };
  view.querySelector('#pl-f').onsubmit = async (e) => {
    e.preventDefault(); const fm = e.target; const a = fm.abre.value; const z = fm.cierra.value;
    if (z < a) return C.toast(tx('Itxiera-data irekierakoaren ondoren.', 'La fecha de cierre tiene que ser posterior a la de apertura.'), 'error');
    try { await guardarT({ temporada: t, abre: a, cierra: z, abreTs: tsIni(a), cierraTs: tsFin(z), fase: f });
      await C.api.colSet('config', 'sedes', { comps: cfg.comps, temporada: fm.cur.checked ? t : cfg.temporada }, true);
      C.toast(C.t('saved'), 'ok'); fedPanel(view, alive, t); } catch (err) { toastErr(err); }
  };
  view.querySelector('#pl-comps').onclick = () => editorLista({ titulo: tx('Txapelketak', 'Competiciones'), datos: { c: cfg.comps.map((x) => ({ ...x })) },
    nota: tx('Ordena: hemen agertzen den bezala.', 'El orden es el de esta lista.'),
    onSave: async (D) => { await C.api.colSet('config', 'sedes', { comps: D.c.map((x) => ({ id: /^n[0-9a-z]+$/.test(x.id) ? clubKey(x.es || x.eu).slice(0, 40) || x.id : x.id, eu: x.eu, es: x.es, oculto: !!x.oculto })), temporada: cfg.temporada }, true); fedPanel(view, alive, t); } });
  view.querySelector('#pr-f').onsubmit = async (e) => {
    e.preventDefault(); const fm = e.target; const prop = {};
    for (const c of comps) {
      const s = fm.querySelector(`input[name="s-${CSS.escape(c.id)}"]:checked`); const o = fm.querySelector(`input[name="o-${CSS.escape(c.id)}"]:checked`);
      const sm = fm.querySelector(`[data-m="sede"][data-c="${CSS.escape(c.id)}"]`)?.value.trim() || ''; const om = fm.querySelector(`[data-m="org"][data-c="${CSS.escape(c.id)}"]`)?.value.trim() || '';
      const d = { sede: sm ? '' : s?.value || '', sedeNom: sm || s?.dataset.n || '', piscina: sm ? '' : s?.dataset.p || '', sedeMano: sm, org: om ? '' : o?.value || '', orgNom: om || o?.dataset.n || '', orgMano: om };
      if (d.sedeNom || d.orgNom) prop[c.id] = d;
    }
    try { await C.api.colSet('sedesTemporada', t, { temporada: t, prop }, true); T.prop = prop; C.toast(C.t('saved'), 'ok'); fedPanel(view, alive, t); } catch (err) { toastErr(err); }
  };
  view.querySelector('#pdf-inf').onclick = async () => { try { descargar(await buildSedesPdf(t, T, comps, sols, false), `Sedes-${t}-informe.pdf`); } catch (e) { toastErr(e); } };
  faseCard(view.querySelector('#fase'), T, t, comps, sols, nComps, guardarT, () => fedPanel(view, alive, t));
}

const HIST = { junta: ['Zuzendaritza Batzordeak berretsia', 'Ratificada por la Junta'], asamblea: ['Batzar Nagusira bidalia', 'Enviada a la Asamblea'],
  aprobada: ['Batzar Nagusiak onartua', 'Aprobada por la Asamblea'], rechazada: ['Batzar Nagusiak ukatua: zirriborrora', 'Rechazada por la Asamblea: vuelve a borrador'],
  resolucion: ['Ebazpena klubei bidalia', 'Resolución enviada a los clubes'], atras: ['Urrats bat atzera', 'Un paso atrás'] };

function faseCard(box, T, t, comps, sols, nComps, guardarT, redraw) {
  const C = X.C; const f = T.fase || 0; const ronda = T.ronda || 1;
  const hist = (tipo, fecha) => [...T.historial, { t: tipo, f: Date.now(), fecha: fecha || isoDay(), ronda, nombre: C.fullName(C.S.profile), uid: C.S.user.uid }];
  const sinSede = comps.filter((c) => !c.oculto && !T.prop[c.id]?.sedeNom).length;
  box.innerHTML = `<b>${esc(tx(...FASES[f]))}</b>${ronda > 1 ? ` <small class="muted">· ${ronda}.ª ${tx('proposamena', 'propuesta')}</small>` : ''}
    ${f === 0 ? `<p>${nComps} ${tx('txapelketak egoitza aukeratuta', 'competiciones con sede elegida')} · ${sinSede} ${tx('egoitzarik gabe', 'sin sede')}.</p>
        <label>${tx('Zuzendaritza Batzordearen bileraren data', 'Fecha de la reunión de la Junta')}<input type="date" id="fx" value="${isoDay()}"></label>
        <button class="btn" data-go="1">✓ ${tx('Markatu Zuzendaritza Batzordeak berretsitzat', 'Marcar como ratificada por la Junta')}</button>`
    : f === 1 ? `<p>${tx('Batzar Nagusira bidaliko da: posta elektronikoz batzarkideen zerrendara (+ info@gif.eus eta presidentea@gif.eus) txostena PDFan erantsita, eta aplikazioan (Dokumentazioa › Batzar Nagusia).', 'Se enviará a la Asamblea General: correo a la lista de asamblearios (+ info@gif.eus y presidentea@gif.eus) con el informe en PDF, y en la app (Documentación › Asamblea General).')}</p>
        <button class="btn" data-go="2">📨 ${tx('Bidali Batzar Nagusira', 'Enviar a la Asamblea')}</button>`
    : f === 2 ? `<label>${tx('Batzar Nagusiaren data', 'Fecha de la Asamblea')}<input type="date" id="fx" value="${isoDay()}"></label>
        <button class="btn" data-go="3">✓ ${tx('Batzar Nagusiak onartua', 'Aprobada por la Asamblea')}</button>
        <button class="btn secondary danger" data-go="0">✕ ${tx('Ukatua: zirriborrora itzuli', 'Rechazada: volver a borrador')} (${ronda + 1}.ª ${tx('proposamena', 'propuesta')})</button>`
    : f === 3 ? `<p>${tx('Ebazpena klub guztiei bidaliko zaie, posta elektronikoz eta aplikazioan.', 'Se enviará la resolución a todos los clubes, por correo y en la app.')}</p>
        <button class="btn" data-go="4">📣 ${tx('Bidali ebazpena klubei', 'Enviar la resolución a los clubes')}</button>`
    : `<p>✅ ${tx('Ebazpena bidalita', 'Resolución enviada')} ${esc(dmy(T.historial.at(-1)?.fecha))}.</p>`}
    ${f > 0 && f < 4 ? `<button class="btn small secondary" data-go="back">↶ ${tx('Urrats bat atzera', 'Un paso atrás')}</button>` : ''}`;
  box.querySelectorAll('[data-go]').forEach((b) => { b.onclick = async () => {
    const go = b.dataset.go; const fx = box.querySelector('#fx')?.value || isoDay(); b.disabled = true;
    try {
      // pasos que no se pueden enviar sin querer: hay que pulsar dos veces
      if ((go === 'back' || go === '0') && !b.dataset.armed) { b.dataset.armed = '1'; b.disabled = false; b.textContent = tx('Ziur? Sakatu berriro', '¿Seguro? Pulsa otra vez'); return; }
      if (go === 'back') await guardarT({ fase: f - 1, historial: hist('atras') });
      else if (go === '1') await guardarT({ fase: 1, fechaJunta: fx, historial: hist('junta', fx) });
      else if (go === '2') {
        const pdf = await buildSedesPdf(t, T, comps, sols, false);
        const adj = await upload(new File([pdf], `Sedes-${tempLarga(t)}-propuesta.pdf`, { type: 'application/pdf' }), { tipo: 'doc', temporada: tempLarga(t), colectivo: 'asamblea', carpeta: 'Sedes' });
        await C.api.addComm({ titulo_eu: `Egoitzen banaketa ${t} · proposamena`, titulo_es: `Reparto de sedes ${t} · propuesta`,
          texto_eu: `Zuzendaritza Batzordeak ${dmy(T.fechaJunta)}an berretsitako proposamena. Txostena erantsita doa.`, texto_es: `Propuesta ratificada por la Junta Directiva el ${dmy(T.fechaJunta)}. Se adjunta el informe.`,
          enlace: '', presidencia: false, asamblea: true, organos: ['asamblea'], adjuntos: [adj], destinatarios: ['club', 'presidente', 'admin'], avisarEmail: true, avisarPush: true }, C.S.user.uid);
        await guardarT({ fase: 2, historial: hist('asamblea') });
      } else if (go === '0') {
        await guardarT({ fase: 0, ronda: ronda + 1, historial: hist('rechazada', fx) });
      } else if (go === '3') await guardarT({ fase: 3, fechaAsamblea: fx, historial: hist('aprobada', fx) });
      else if (go === '4') {
        const pdf = await buildSedesPdf(t, T, comps, sols, true);
        const adj = await upload(new File([pdf], `Sedes-${tempLarga(t)}-resolucion.pdf`, { type: 'application/pdf' }), { tipo: 'doc', temporada: tempLarga(t), colectivo: 'club', carpeta: 'Sedes' });
        const filas = (L) => comps.filter((c) => T.prop[c.id]?.sedeNom || T.prop[c.id]?.orgNom).map((c) => `· ${L === 'es' ? c.es : c.eu}: ${T.prop[c.id].sedeNom || '—'} / ${T.prop[c.id].orgNom || '—'}`).join('\n');
        await C.api.addComm({ titulo_eu: `Egoitzen banaketa ${t} · ebazpena`, titulo_es: `Reparto de sedes ${t} · resolución`,
          texto_eu: `Batzar Nagusiak ${dmy(T.fechaAsamblea)}an onartu zuen ${t} denboraldiko egoitzen banaketa (egoitza / antolatzailea):\n${filas('eu')}`,
          texto_es: `La Asamblea General aprobó el ${dmy(T.fechaAsamblea)} el reparto de sedes de la temporada ${t} (sede / organiza):\n${filas('es')}`,
          enlace: '', adjuntos: [adj], destinatarios: ['club', 'tecnico'], avisarEmail: true, avisarPush: true }, C.S.user.uid);
        await guardarT({ fase: 4, historial: hist('resolucion') });
      }
      C.toast(C.t('saved'), 'ok'); redraw();
    } catch (e) { toastErr(e); b.disabled = false; }
  }; });
}

function descargar(bytes, nombre) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); const a = document.createElement('a'); a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** PDF bilingüe: informe (todas las solicitudes + propuesta) o resolución (solo sede y organizador) */
export async function buildSedesPdf(t, T, comps, sols, resolucion) {
  const { PDFDocument, StandardFonts, rgb } = await pdfLib();
  const doc = await PDFDocument.create(); const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold);
  let logo = null; try { logo = await doc.embedPng(await fetchBytes('logo-gif-completo.png')); } catch {}
  const azul = rgb(0.04, 0.18, 0.36); const gris = rgb(0.37, 0.42, 0.48); const turq = rgb(0.24, 0.74, 0.71);
  const W = 595; const H = 842; const M = 42; let page; let y;
  const nueva = () => { page = doc.addPage([W, H]); y = H - M;
    if (logo) { const hh = 34; page.drawImage(logo, { x: M, y: y - hh, width: hh * logo.width / logo.height, height: hh }); }
    page.drawText(pdfSafe(resolucion ? 'Ebazpena / Resolución' : 'Txostena / Informe'), { x: W - M - 150, y: y - 14, size: 10, font: B, color: azul });
    y -= 44; page.drawRectangle({ x: M, y, width: W - 2 * M, height: 2, color: turq }); y -= 22; };
  const txt = (s, { size = 10, font = F, color = rgb(0.08, 0.13, 0.18), x = M, w = W - 2 * M } = {}) => {
    for (const l of wrap(font, pdfSafe(s), size, w)) { if (y < M + 20) nueva(); page.drawText(l, { x, y, size, font, color }); y -= size + 3; } };
  nueva();
  txt(`Egoitzen banaketa / Reparto de sedes ${t}`, { size: 16, font: B, color: azul }); y -= 4;
  const ultimo = (k) => (T.historial || []).filter((x) => x.t === k).at(-1)?.fecha;
  txt(resolucion ? `Batzar Nagusiak onartua / Aprobado por la Asamblea General: ${dmy(T.fechaAsamblea || ultimo('aprobada'))}`
    : `Zuzendaritza Batzordeak berretsia / Ratificado por la Junta Directiva: ${T.fechaJunta ? dmy(T.fechaJunta) : '-'}`, { color: gris }); y -= 8;
  for (const c of comps) {
    const p = T.prop?.[c.id] || {}; const r = sols.filter((s) => s.comps?.[c.id]);
    if (resolucion && !p.sedeNom && !p.orgNom) continue;
    if (!resolucion && c.oculto && !r.length && !p.sedeNom) continue;
    if (y < M + 70) nueva();
    page.drawRectangle({ x: M, y: y - 4, width: W - 2 * M, height: 16, color: rgb(0.9, 0.95, 0.98) });
    txt(`${c.eu} / ${c.es}`, { font: B, color: azul, x: M + 4 }); y -= 2;
    txt(`Egoitza / Sede: ${p.sedeNom || '-'}${p.piscina ? ' (' + p.piscina + ')' : ''}   ·   Antolatzailea / Organiza: ${p.orgNom || '-'}`, { x: M + 4 });
    if (!resolucion) {
      if (!r.length) txt('Eskaerarik ez / Sin solicitudes', { size: 9, color: gris, x: M + 12 });
      for (const s of r) { const x = s.comps[c.id];
        txt(`- ${s.club}: ${[x.s ? 'egoitza/sede' : '', x.o ? 'antol./org.' : ''].filter(Boolean).join(' + ')}${x.s ? ' · ' + x.piscina + ' · ' + x.calles + ' kale/calles' : ''}${x.obs ? ' · ' + x.obs : ''}`, { size: 9, color: gris, x: M + 12, w: W - 2 * M - 12 }); }
    }
    y -= 6;
  }
  y -= 6; txt(`Gipuzkoako Igeriketa Federazioa · Federación Gipuzkoana de Natación · ${dmy(isoDay())}`, { size: 8, color: gris });
  return doc.save();
}
