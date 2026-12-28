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
import { catalogoInst, instId, instKey, instNombre, tcI, YN_INST, INST_CAMPOS } from './instalaciones.js';
import { exportXlsx } from './informes.js';
export const ICO_PISCINA = '<img class="ico-pool" src="piscina.svg" alt="">';

// v25: las 12 competiciones del anexo 1 con sus condiciones (nadadores ±, piscina, calles mínimas, crono, jornadas).
// La lista y las condiciones las edita el personal GIF cada temporada (⚙️ Condiciones).
export const COMPS_BASE = [
  ['open-master', 'Gipuzkoako Master Open txapelketa', 'Campeonato Open Máster de Gipuzkoa', 30, 'P25', '6', 'M', '2J'],
  ['teknifikazioa', 'Teknifikazio Saria', 'Trofeo Tecnificación', 130, 'P25', '6', 'E', '2J'],
  ['neguko-infantil', 'Gipuzkoako neguko txapelketa (Infantila)', 'Campeonato de invierno de Gipuzkoa (Infantil)', 165, 'P25', '8/10', 'E', '4J'],
  ['neguko-junior-senior', 'Gipuzkoako neguko txapelketa (Junior + Absolutua)', 'Campeonato de invierno de Gipuzkoa (Junior + Absoluto)', 165, 'P25/P50', '8', 'E', '4J'],
  ['neguko-saria', 'Gipuzkoako Neguko Saria', 'Trofeo de Invierno de Gipuzkoa', 160, 'P25', '6', 'M', ''],
  ['kluben-kopa', 'Gipuzkoako Kluben Kopa', 'Copa de Clubes de Gipuzkoa', 280, 'P25', '8', 'E', '4J'],
  ['udaberri', 'Gipuzkoako Udaberri Saria', 'Trofeo de Primavera de Gipuzkoa', 280, 'P50', '8', 'E', '4J'],
  ['igerilari-osoa', 'Gipuzkoako Igerilari Osoa', 'Nadador/a Completo/a de Gipuzkoa', 120, 'P25', '6', 'E', '2J'],
  ['open-p50', 'Gipuzkoa Open Saria', 'Trofeo Gipuzkoa Open', 420, 'P50', '8', 'E', ''],
  ['udako-saria', 'Gipuzkoako Udako Saria', 'Trofeo de Verano de Gipuzkoa', 100, 'P25', '8/10', 'M', '2J'],
  ['udako-infantil', 'Gipuzkoako infantilen eta adinen artekoen udako txapelketa', 'Campeonato de verano de Gipuzkoa infantil y de edades', 340, 'P25', '8/10', 'E', '4J'],
  ['udako-junior-abs', 'Gipuzkoako udako txapelketa junior eta absolutua', 'Campeonato de verano de Gipuzkoa junior y absoluto', 180, 'P25', '8/10', 'E', '3J'],
].map(([id, eu, es, n, p, c, k, j]) => ({ id, eu, es, n, p, c, k, j }));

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
  // v25: hasta que el personal GIF guarde las condiciones, se usan las 12 del anexo (conservando lo que haya ocultado)
  let comps = cfg?.comps?.length ? cfg.comps : COMPS_BASE;
  if (!cfg?.v25) { const oc = new Set((cfg?.comps || []).filter((c) => c.oculto).map((c) => c.id)); comps = COMPS_BASE.map((c) => ({ ...c, oculto: oc.has(c.id) })); }
  return { comps, temporada: cfg?.temporada || sigTemp(temporadaActual()), v25: !!cfg?.v25 };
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
// v25: condiciones y comprobación
const MODOS = [['ambos', 'Egoitza eta antolatzailea', 'Sede y organizador'], ['sede', 'Egoitza bakarrik', 'Solo sede'], ['org', 'Antolatzailea bakarrik', 'Solo organizador']];
const modoDe = (x) => x?.modo || (x?.s && x?.o ? 'ambos' : x?.s ? 'sede' : 'org');
const modoTxt = (m) => { const r = MODOS.find((x) => x[0] === m) || MODOS[0]; return tx(r[1], r[2]); };
const minC = (c) => Number(String(c.c || '').split('/')[0]) || 0;
export const reqChips = (c) => `<span class="sq-req">👥 ${c.n ? '± ' + esc(c.n) + ' ' + tx('igerilari', 'nadadores') : '—'}</span><span class="sq-req ${String(c.p).includes('50') ? 'p50' : ''}">🏊 ${esc(String(c.p || '').replace(/P/g, ''))} m</span>`
  + `<span class="sq-req">↔ ${esc(c.c || '—')} ${tx('kale', 'calles')}</span><span class="sq-req ${c.k === 'E' ? 'e' : 'm'}">⏱ ${c.k === 'E' ? tx('Elektronikoa', 'Electrónico') : tx('Eskuz', 'Manual')}</span>${c.j ? `<span class="sq-req">📅 ${esc(c.j)}</span>` : ''}`;
/** [['ok'|'no', texto], …] */
export function cumple(c, x, p) {
  if (modoDe(x) === 'org') return [['ok', tx('Antolatzailea bakarrik: federazioak aukeratzen du instalazioa', 'Solo organizador: la federación elige la instalación')]];
  if (!p) return [['no', tx('Instalazioa falta da', 'Falta elegir la instalación')]];
  const out = []; const cal = Number(p.calles) || 0; const m = minC(c);
  out.push(!cal ? ['no', tx('Kale kopurua falta da', 'Falta el nº de calles')] : cal >= m ? ['ok', tx(`${cal} kale (gutxienez ${c.c})`, `${cal} calles (mínimo ${c.c})`)] : ['no', tx(`${cal} kale: gutxienez ${c.c} behar dira`, `${cal} calles: el mínimo es ${c.c}`)]);
  out.push(c.p === 'P50' && p.largo !== 'P50' ? ['no', tx('Txapelketa honek 50 m-ko igerilekua eskatzen du', 'Esta competición pide piscina de 50 m')] : ['ok', tx(`${String(p.largo || 'P25').replace('P', '')} m-ko igerilekua`, `Piscina de ${String(p.largo || 'P25').replace('P', '')} m`)]);
  if (c.n && Number(p.aforoP) && Number(p.aforoP) < Number(c.n)) out.push(['no', tx(`Igerilekuaren aforoa (${p.aforoP}) ± ${c.n} igerilari baino txikiagoa`, `Aforo de la piscina (${p.aforoP}) menor que los ± ${c.n} nadadores`)]);
  const malos = YN_INST.filter(([k]) => p.yn?.[k] === 'no').map(([, q]) => tx(q[0], q[1]).replace(/[¿?]/g, ''));
  if (malos.length) out.push(['no', tx('«Ez» erantzuna: ', 'Respuesta «No»: ') + malos.join(' · ')]);
  return out;
}
const cumTxt = (L) => L.map(([k, t]) => `<div class="sq-cum ${k}">${k === 'ok' ? '✓' : '!'} ${esc(t)}</div>`).join('');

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
  view.innerHTML = back(up) + `<h1>${ICO_PISCINA} ${tx('Egoitza eskaera', 'Solicitud de sede')}</h1>
    <div class="cal-nav per-nav season-nav"><a class="link" href="${h(prev)}">‹</a><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}</b>${t < cfg.temporada ? `<a class="link" href="${h(next)}">›</a>` : '<span></span>'}</div>
    <div class="card"><p class="plazo">🗓️ ${esc(plazoTxt(T))}</p>${T ? pasos(f) : ''}</div>
    ${res ? `<h2>${tx('Ebazpena', 'Resolución')}</h2>${res}` : ''}
    <h2>${tx('Zuen eskaera', 'Vuestra solicitud')}</h2>
    ${sol ? `<div class="card"><p class="fine">${tx('Bidalia', 'Enviada')} ${esc(C.fmtDate(sol.fechaEnvio))} · ${esc(sol.autorNombre || '')}${sol.como === 'tecnico' ? ' (' + tx('teknikaria', 'técnico/a') + ')' : ''}</p>
        ${Object.entries(sol.comps || {}).map(([id, x]) => `<div class="sede-opt"><div><b>${esc(byId[id] ? nm(byId[id]) : id)}</b>
          <small>${esc(modoTxt(modoDe(x)))}${modoDe(x) !== 'org' ? ' · ' + esc(x.instNom || x.piscina || '') : ''}</small>${x.obs ? `<small>💬 ${esc(x.obs)}</small>` : ''}</div>
          ${x.cumple === false ? `<span class="badge sq-no">⚠️ ${tx('Ez du betetzen', 'No cumple')}</span>` : x.cumple === true ? `<span class="badge sq-ok">✅ ${tx('Betetzen du', 'Cumple')}</span>` : ''}</div>`).join('')}
        ${abierto(T) ? `<div class="actions"><a class="btn secondary" href="${h('nueva/' + t)}">✏️ ${tx('Aldatu', 'Cambiar')}</a><button class="btn secondary danger" id="s-del">🗑️ ${tx('Ezabatu eskaera', 'Borrar la solicitud')}</button></div>` : ''}</div>`
      : `<div class="card"><p class="muted">${tx('Ez duzue eskaerarik bidali denboraldi honetarako.', 'No habéis enviado ninguna solicitud para esta temporada.')}</p>
        ${abierto(T) ? `<a class="btn" href="${h('nueva/' + t)}">＋ ${tx('Eskaera berria', 'Nueva solicitud')}</a>` : ''}</div>`}`;
  view.querySelector('#s-del')?.addEventListener('click', async () => {
    if (!await confirmSheet({ titulo: tx('Eskaera ezabatu?', '¿Borrar la solicitud?'), borra: [tx('Zuen klubaren eskaera denboraldi honetarako', 'La solicitud de vuestro club para esta temporada')], boton: tx('Ezabatu', 'Borrar') })) return;
    try { await C.api.colDel('sedesSolicitudes', sol.id); C.toast(tx('Ezabatuta.', 'Borrada.'), 'ok'); clubHome(view, alive, t); } catch (e) { toastErr(e); }
  });
}

/** v25: solicitud en 4 pasos (Datos · Competiciones · Instalaciones · Enviar) con el cuestionario de cada instalación */
async function formClub(view, alive, tSel) {
  const C = X.C; const P = C.S.profile || {}; if (!sedeClub()) { location.hash = h(''); return; }
  view.innerHTML = back(h(tSel || '')) + loading();
  const cfg = await cargarConfig(); const t = tSel || cfg.temporada;
  const [T, sol, cat] = await Promise.all([cargarT(t), C.api.colGet('sedesSolicitudes', `${t}_${sedeClub()}`).catch(() => null), catalogoInst()]);
  if (!alive()) return;
  if (!abierto(T)) { view.innerHTML = back(h(t)) + notice(esc(plazoTxt(T))); return; }
  const INST = cat.map((i) => ({ ...i })); const byInst = () => Object.fromEntries(INST.map((i) => [i.id, i]));
  const D = { pres: sol?.pres || '', cargo: sol?.cargo || '', e1: sol?.e1 || P.email || C.S.user.email || '', e2: sol?.e2 || '' };
  const S = {}; for (const [id, x] of Object.entries(sol?.comps || {})) S[id] = { modo: modoDe(x), inst: x.inst || '', obs: x.obs || '' };
  // respuestas: primero lo enviado en esta solicitud; si no, lo guardado en el catálogo
  const R = {}; for (const [id, a] of Object.entries(sol?.inst || {})) { R[id] = JSON.parse(JSON.stringify(a)); if (!byInst()[id]) INST.push({ id, key: instKey(a.nombre, a.localidad), nombre: a.nombre, localidad: a.localidad, largo: a.largo || 'P25', nueva: true }); }
  const resp = (id) => { if (!R[id]) { const i = byInst()[id] || {}; R[id] = { nombre: i.nombre, localidad: i.localidad, largo: i.largo || 'P25', calles: i.calles || '', aforoP: i.aforoP || '', aforoG: i.aforoG || '', horario: i.horario || '', yn: { ...(i.yn || {}) }, espalda: i.espalda || '', roll: false, pers: false, previos: !!(i.calles || i.aforoP || Object.keys(i.yn || {}).length) }; } return R[id]; };
  const comps = cfg.comps.filter((c) => !c.oculto || S[c.id]);
  let step = 1; let nuevaPara = null;
  const instUsadas = () => [...new Set(Object.values(S).filter((x) => x.modo !== 'org' && x.inst).map((x) => x.inst))];
  const hecho = (a) => { const req = ['calles', 'horario', 'aforoP', 'aforoG']; const n = req.filter((k) => String(a[k] || '').trim()).length + YN_INST.filter(([k]) => a.yn?.[k]).length + (a.espalda ? 1 : 0) + (a.roll ? 1 : 0) + (a.pers ? 1 : 0); return [n, req.length + YN_INST.length + 3]; };
  const resultado = (c) => { const x = S[c.id]; return cumple(c, x, x.inst ? resp(x.inst) : null); };
  const draw = () => {
    const pasos4 = [tx('Datuak', 'Datos'), tx('Txapelketak', 'Competiciones'), tx('Instalazioak', 'Instalaciones'), tx('Bidali', 'Enviar')];
    let html = back(h(t)) + `<h1>${ICO_PISCINA} ${tx('Egoitza eskaera', 'Solicitud de sede')}</h1><p class="fine">${tx('Denboraldia', 'Temporada')} ${esc(t)} · 🗓️ ${esc(plazoTxt(T))}</p>
      <div class="sq-steps">${pasos4.map((x, i) => `<button type="button" data-step="${i + 1}" class="${step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}"><b>${step > i + 1 ? '✓' : i + 1}</b>${esc(x)}</button>`).join('')}</div>`;
    if (step === 1) html += `<div class="card form"><h3>👤 ${tx('Nor da eskatzailea', 'Quién solicita')}</h3>
      <label>${tx('Klubaren izen ofiziala', 'Nombre oficial del club')}<input value="${esc(P.club || '')}" readonly class="ro"><small>${tx('Zure kontutik dator.', 'Sale de tu cuenta.')}</small></label>
      <label>${tx('Klub eskatzailearen presidentearen izen-abizenak', 'Nombre y apellidos del presidente/a del club')}<input data-d="pres" maxlength="120" value="${esc(D.pres)}"></label>
      <label>${tx('Presidentea ez bada eskatzailea, haren kargua', 'Si quien solicita no es el presidente/a, su cargo')}<input data-d="cargo" maxlength="120" value="${esc(D.cargo)}" placeholder="${tx('Aukerakoa', 'Opcional')}"></label>
      <div class="grid2"><label>${tx('Kontakturako emaila 1', 'Correo de contacto 1')}<input type="email" data-d="e1" maxlength="120" value="${esc(D.e1)}"></label><label>${tx('Kontakturako emaila 2', 'Correo de contacto 2')}<input type="email" data-d="e2" maxlength="120" value="${esc(D.e2)}"></label></div>
      <label>${tx('Modalitatea', 'Modalidad')}<input value="${tx('Igeriketa', 'Natación')}" readonly class="ro"></label></div>
      <button class="btn" data-go="2">${tx('Hurrengoa: txapelketak', 'Siguiente: competiciones')} ›</button>`;
    else if (step === 2) html += `<p class="fine">${tx('Markatu eskatzen dituzuen txapelketak. Bakoitzaren azpian eranskineko baldintzak daude.', 'Marca las competiciones que pedís. Debajo de cada una están las condiciones del anexo.')}</p>
      ${comps.map((c) => { const x = S[c.id]; return `<div class="card sq-comp ${x ? 'on' : ''}"><label class="check"><input type="checkbox" data-c="${esc(c.id)}" ${x ? 'checked' : ''}> <b>${esc(nm(c))}</b></label><div class="sq-reqs">${reqChips(c)}</div>
        ${x ? `<div class="sq-det"><div class="seg seg-wrap">${MODOS.map(([k, eu, es2]) => `<button type="button" class="${x.modo === k ? 'on' : ''}" data-modo="${esc(c.id)}|${k}">${esc(tx(eu, es2))}</button>`).join('')}</div>
          ${x.modo !== 'org' ? `<label>${tx('Zein instalaziotan?', '¿En qué instalación?')}<select data-inst="${esc(c.id)}"><option value="">${tx('Aukeratu instalazioa', 'Elige la instalación')}</option>${INST.map((i) => `<option value="${esc(i.id)}" ${x.inst === i.id ? 'selected' : ''}>${esc(instNombre(i))}${i.nueva && !i.enCal ? ' · ' + tx('Berria', 'Nueva') : ''}</option>`).join('')}<option value="__nueva">＋ ${tx('Instalazio berria', 'Instalación nueva')}</option></select></label>` : ''}
          ${nuevaPara === c.id ? `<div class="sq-new"><b>${tx('Instalazio berria', 'Instalación nueva')}</b><p class="fine">${tx('Aplikazioko instalazioen zerrendan sartuko da (Egutegia › Kiroldegiak).', 'Se añadirá a la lista de instalaciones de la app (Calendario › Polideportivos).')}</p>
            <label>${tx('Igerilekuaren/instalazioaren izena', 'Nombre de la piscina / instalación')}<input id="nn" maxlength="100"></label><div class="grid2"><label>${tx('Herria', 'Localidad')}<input id="nl" maxlength="60"></label><label>${tx('Luzera', 'Largo')}<select id="np"><option value="P25">25 m</option><option value="P50">50 m</option></select></label></div>
            <div class="actions"><button type="button" class="btn small secondary" data-nueva-x>${tx('Utzi', 'Cancelar')}</button><button type="button" class="btn small" data-nueva-ok="${esc(c.id)}">${tx('Gehitu', 'Añadir')}</button></div></div>` : ''}
          <label>${tx('Oharrak', 'Observaciones')}<textarea data-obs="${esc(c.id)}" rows="2" maxlength="600" placeholder="${tx('Aukerakoa', 'Opcional')}">${esc(x.obs || '')}</textarea></label></div>` : ''}</div>`; }).join('')}
      <div class="sq-nav"><button class="btn secondary" data-go="1">‹ ${tx('Atzera', 'Atrás')}</button><button class="btn" data-go="3">${tx('Hurrengoa', 'Siguiente')} ›</button></div>`;
    else if (step === 3) { const ids = instUsadas(); html += `<p class="fine">${tx('Galdetegi bat instalazio bakoitzeko: bertan eskatzen dituzuen txapelketa guztietarako balio du. Aplikazioan datuak dituen instalazio bat bada, agertzen dira: berrikusi eta aldatu behar dena.', 'Un cuestionario por instalación: vale para todas las competiciones que pedís en ella. Si la instalación ya tiene datos en la app, salen rellenos: revísalos y cambia lo necesario.')}</p>
      ${ids.length ? ids.map((id) => { const a = resp(id); const [n, tt] = hecho(a); const cs = comps.filter((c) => S[c.id]?.inst === id && S[c.id].modo !== 'org'); return `<div class="card sq-pool"><div class="sq-pool-h"><small>${tx('Instalazioa', 'Instalación')}</small><b>${esc(instNombre(a))}</b><span>${cs.map((c) => esc(nm(c))).join(' · ')}</span><div class="sq-prog"><i style="width:${Math.round(100 * n / tt)}%"></i></div><span>${n} / ${tt} ${tx('erantzun', 'respuestas')}</span></div><div class="sq-pool-b form">
        ${a.previos ? `<div class="sq-cum ok">ℹ️ ${tx('Aurreko datuak kargatuta: berrikusi eta aldatu behar dena.', 'Datos que ya teníamos: revísalos y cambia lo necesario.')}</div>` : ''}
        <div class="sq-sec">🏊 ${tx('Instalazioa', 'La instalación')}</div>
        <div class="grid2"><label>${tx('Kale kopurua', 'Nº de calles')}<input type="number" min="1" max="12" data-p="${esc(id)}|calles" value="${esc(a.calles)}"></label><label>${tx('Luzera', 'Largo')}<select data-p="${esc(id)}|largo"><option value="P25" ${a.largo !== 'P50' ? 'selected' : ''}>25 m</option><option value="P50" ${a.largo === 'P50' ? 'selected' : ''}>50 m</option></select></label></div>
        <label>${tx('Instalazioen ordutegia (txapelketaren hasiera eta amaiera finkatzeko)', 'Horario de la instalación (para fijar el inicio y el final)')}<input data-p="${esc(id)}|horario" maxlength="200" value="${esc(a.horario)}" placeholder="${tx('Larunbata 8:00–21:00 · igandea 8:00–14:00', 'Sábado 8:00–21:00 · domingo 8:00–14:00')}"></label>
        <div class="grid2"><label>${tx('Igerilekuaren aforoa (harmailak kontuan hartu gabe)', 'Aforo de la piscina (sin contar las gradas)')}<input type="number" min="0" data-p="${esc(id)}|aforoP" value="${esc(a.aforoP)}"></label><label>${tx('Harmailen aforoa', 'Aforo de las gradas')}<input type="number" min="0" data-p="${esc(id)}|aforoG" value="${esc(a.aforoG)}"></label></div>
        <div class="sq-sec">✅ ${tx('Ekipamendua', 'Equipamiento')}</div>
        ${YN_INST.map(([k, q, lst]) => `<div class="sq-q"><div><b>${esc(tx(q[0], q[1]))}</b>${lst ? `<ul>${(C.S.lang === 'es' ? lst[1] : lst[0]).map((z) => `<li>${esc(z)}</li>`).join('')}</ul>` : ''}</div><div class="sq-yn"><button type="button" class="si ${a.yn?.[k] === 'si' ? 'on' : ''}" data-yn="${esc(id)}|${k}|si">${tx('BAI', 'SÍ')}</button><button type="button" class="no ${a.yn?.[k] === 'no' ? 'on' : ''}" data-yn="${esc(id)}|${k}|no">${tx('EZ', 'NO')}</button></div></div>`).join('')}
        <div class="sq-sec">🔁 ${tx('Bizkarreko irteera', 'Salida de espalda')}</div><p class="fine">${tx('Kale kopuruaren araberako dispositiboak, gehi bat edo bi errepuesto bezala', 'Dispositivos según el nº de calles, más uno o dos de repuesto')}</p>
        <label class="check"><input type="radio" name="esp-${esc(id)}" data-esp="${esc(id)}|gif" ${a.espalda === 'gif' ? 'checked' : ''}> ${tx('GIFek ekarri behar ditu', 'Los tiene que traer la GIF')}</label>
        <label class="check"><input type="radio" name="esp-${esc(id)}" data-esp="${esc(id)}|club" ${a.espalda === 'club' ? 'checked' : ''}> ${tx('Guk baditugu (homologatuak)', 'Tenemos los nuestros (homologados)')}</label>
        <div class="sq-sec">🤝 ${tx('Konpromisoak', 'Compromisos')}</div>
        <label class="check"><input type="checkbox" data-acc="${esc(id)}|roll" ${a.roll ? 'checked' : ''}> ${tx('Podiumean GIFeko roll-upa eta igerilekuan zehar gure lona jarriko ditugu (materiala txapelketa aurretik GIFi eskatu behar zaio)', 'Pondremos el roll-up de la GIF en el podio y su lona en la piscina (el material se pide a la GIF antes de la competición)')}</label>
        <label class="check"><input type="checkbox" data-acc="${esc(id)}|pers" ${a.pers ? 'checked' : ''}> ${tx('Pertsona nahikoa izango dugu administrazio, logistika eta muntaketa lanetarako', 'Tendremos personas suficientes para las funciones administrativas, logísticas y de montaje')}</label></div></div>`; }).join('')
        : `<div class="card notice">${tx('Ez duzu egoitza gisa instalaziorik aukeratu (antolatzaile bakarrik edo instalaziorik gabe).', 'No has elegido ninguna instalación como sede (solo organizador o sin instalación).')}</div>`}
      <div class="sq-nav"><button class="btn secondary" data-go="2">‹ ${tx('Atzera', 'Atrás')}</button><button class="btn" data-go="4">${tx('Hurrengoa: berrikusi', 'Siguiente: revisar')} ›</button></div>`; }
    else { const sel = comps.filter((c) => S[c.id]); const algunNo = sel.some((c) => resultado(c).some((z) => z[0] === 'no'));
      html += `<div class="card"><h3>📋 ${tx('Bidali aurretik berrikusi', 'Revisión antes de enviar')}</h3><p class="fine">${sel.length} ${tx('txapelketa', 'competiciones')}</p>
      ${sel.length ? sel.map((c) => { const x = S[c.id]; const r = resultado(c); const no = r.some((z) => z[0] === 'no'); return `<div class="sq-res"><span>${no ? '⚠️' : '✅'}</span><div><b>${esc(nm(c))}</b><small>${esc(modoTxt(x.modo))}${x.modo !== 'org' && x.inst ? ' · ' + esc(instNombre(resp(x.inst))) : ''}</small>${cumTxt(r)}</div></div>`; }).join('') : `<p class="muted">${tx('Ez duzu txapelketarik markatu.', 'No has marcado ninguna competición.')}</p>`}
      ${algunNo ? `<div class="sq-cum no">⚠️ ${tx('Txapelketaren batek ez ditu eranskineko baldintza guztiak betetzen. Hala ere bidal dezakezue: federazioak «Ez du betetzen» ikusiko du.', 'Alguna competición no cumple todas las condiciones del anexo. Puedes enviar igualmente: la federación lo verá marcado como «No cumple».')}</div>` : ''}</div>
      <div class="sq-nav"><button class="btn secondary" data-go="3">‹ ${tx('Atzera', 'Atrás')}</button><button class="btn" id="s-send">${tx('Bidali eskaera', 'Enviar solicitud')}</button></div>`; }
    view.innerHTML = html; bind();
  };
  const ir = (n) => {
    if (n > 1 && step === 1 && (!D.pres.trim() || !D.e1.trim())) return C.toast(tx('Idatzi presidentearen izena eta email bat.', 'Escribe el nombre del presidente/a y un correo.'), 'error');
    if (n > 2 && step <= 2) {
      if (!Object.keys(S).length) return C.toast(tx('Markatu txapelketaren bat.', 'Marca alguna competición.'), 'error');
      const sin = comps.find((c) => S[c.id] && S[c.id].modo !== 'org' && !S[c.id].inst); if (sin) return C.toast(tx('Aukeratu instalazioa: ', 'Elige la instalación: ') + nm(sin), 'error');
    }
    step = n; draw(); window.scrollTo(0, 0);
  };
  const bind = () => {
    view.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => ir(Number(b.dataset.step)); });
    view.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => ir(Number(b.dataset.go)); });
    view.querySelectorAll('[data-d]').forEach((i) => { i.oninput = () => { D[i.dataset.d] = i.value; }; });
    view.querySelectorAll('[data-c]').forEach((b) => { b.onchange = () => { if (b.checked) S[b.dataset.c] = { modo: 'ambos', inst: '', obs: '' }; else delete S[b.dataset.c]; draw(); }; });
    view.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => { const [c, m] = b.dataset.modo.split('|'); S[c].modo = m; draw(); }; });
    view.querySelectorAll('[data-inst]').forEach((s2) => { s2.onchange = () => { if (s2.value === '__nueva') { nuevaPara = s2.dataset.inst; } else { S[s2.dataset.inst].inst = s2.value; nuevaPara = null; } draw(); }; });
    view.querySelector('[data-nueva-x]')?.addEventListener('click', () => { nuevaPara = null; draw(); });
    view.querySelector('[data-nueva-ok]')?.addEventListener('click', (e) => {
      const n = tcI(view.querySelector('#nn').value); const l = tcI(view.querySelector('#nl').value); if (!n || !l) return C.toast(tx('Idatzi izena eta herria.', 'Escribe el nombre y la localidad.'), 'error');
      const id = instId(n, l); if (!byInst()[id]) INST.push({ id, key: instKey(n, l), nombre: n, localidad: l, largo: view.querySelector('#np').value, nueva: true, enCal: false });
      S[e.target.dataset.nuevaOk].inst = id; nuevaPara = null; C.toast(tx('Instalazioa gehituta: bidaltzean Kiroldegiak zerrendan ere agertuko da.', 'Instalación añadida: al enviar aparecerá también en la lista de Polideportivos.'), 'ok'); draw();
    });
    view.querySelectorAll('[data-obs]').forEach((i) => { i.oninput = () => { S[i.dataset.obs].obs = i.value; }; });
    view.querySelectorAll('[data-p]').forEach((i) => { i.oninput = () => { const [id, k] = i.dataset.p.split('|'); resp(id)[k] = i.value; }; i.onchange = () => draw(); });
    view.querySelectorAll('[data-yn]').forEach((b) => { b.onclick = () => { const [id, k, v] = b.dataset.yn.split('|'); const a = resp(id); a.yn ||= {}; a.yn[k] = a.yn[k] === v ? '' : v; draw(); }; });
    view.querySelectorAll('[data-esp]').forEach((b) => { b.onchange = () => { const [id, v] = b.dataset.esp.split('|'); resp(id).espalda = v; draw(); }; });
    view.querySelectorAll('[data-acc]').forEach((b) => { b.onchange = () => { const [id, k] = b.dataset.acc.split('|'); resp(id)[k] = b.checked; draw(); }; });
    view.querySelector('#s-send')?.addEventListener('click', enviar);
  };
  const enviar = async () => {
    const btn = view.querySelector('#s-send'); const ids = Object.keys(S); if (!ids.length) return C.toast(tx('Markatu txapelketaren bat.', 'Marca alguna competición.'), 'error');
    btn.disabled = true;
    const usadas = instUsadas(); const inst = {}; usadas.forEach((id) => { const a = resp(id); inst[id] = { nombre: a.nombre, localidad: a.localidad, largo: a.largo || 'P25', calles: Number(a.calles) || 0, aforoP: Number(a.aforoP) || 0, aforoG: Number(a.aforoG) || 0, horario: String(a.horario || '').trim(), yn: a.yn || {}, espalda: a.espalda || '', roll: !!a.roll, pers: !!a.pers }; });
    const comps2 = {}; ids.forEach((id) => { const c = comps.find((z) => z.id === id) || { id }; const x = S[id]; const a = x.modo !== 'org' && x.inst ? inst[x.inst] : null; const r = cumple(c, x, a);
      comps2[id] = { modo: x.modo, s: x.modo !== 'org', o: x.modo !== 'sede', inst: a ? x.inst : '', instNom: a ? instNombre(a) : '', piscina: a ? instNombre(a) : '', calles: a ? a.calles : 0, obs: String(x.obs || '').trim(), cumple: !r.some((z) => z[0] === 'no'), fallos: r.filter((z) => z[0] === 'no').map((z) => z[1]) }; });
    try {
      // el cuestionario pasa también al catálogo de instalaciones (todo parte de un todo)
      for (const id of usadas) { const a = inst[id]; const i = byInst()[id] || {};
        await C.api.colSet('instalaciones', id, { nombre: a.nombre, localidad: a.localidad, largo: a.largo, calles: a.calles, aforoP: a.aforoP, aforoG: a.aforoG, horario: a.horario, yn: a.yn, espalda: a.espalda,
          key: instKey(a.nombre, a.localidad), nueva: !!(i.nueva && !i.enCal), actualizado: Date.now(), actualizadoClub: P.club || '' }, true); }
      await C.api.colSet('sedesSolicitudes', `${t}_${sedeClub()}`, { temporada: t, clubId: sedeClub(), club: P.club || '', uid: C.S.user.uid, autorNombre: C.fullName(P), email: P.email || C.S.user.email || '',
        como: C.hasRole('club') ? 'club' : 'tecnico', pres: D.pres.trim(), cargo: D.cargo.trim(), e1: D.e1.trim(), e2: D.e2.trim(), modalidad: 'natacion', comps: comps2, inst, fechaEnvio: sol?.fechaEnvio || Date.now(), cambiada: !!sol, avisoFed: true, v: 25 }, false);
      C.toast(tx('Bidalita. Federazioak abisua jasotzen du.', 'Enviada. La federación recibe el aviso.'), 'ok'); location.hash = h(t);
    } catch (err) { toastErr(err); btn.disabled = false; }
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
  const porComp = (id) => sols.filter((s) => s.comps?.[id]).map((s) => ({ ...s.comps[id], clubId: s.clubId, club: s.club, solInst: s.inst || {}, sol: s }));
  const prev = `${Number(t.slice(0, 4)) - 1}-${t.slice(2, 4)}`; const next = sigTemp(t);
  const nComps = comps.filter((c) => T.prop[c.id]?.sedeNom).length;
  view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>${ICO_PISCINA} ${tx('Egoitzen banaketa', 'Reparto de sedes')} ${esc(t)}</h1>
    <div class="cal-nav per-nav season-nav"><a class="link" href="${h('federacion/' + prev)}">‹</a><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}${t === cfg.temporada ? ' ★' : ''}</b><a class="link" href="${h('federacion/' + next)}">›</a></div>
    <div class="card"><b>${tx('Eskaeren epea', 'Plazo de solicitudes')}</b>
      <form class="form" id="pl-f"><div class="grid2"><label>${tx('Irekitzen da', 'Abre')}<input type="date" name="abre" value="${esc(T.abre || '')}" required></label><label>${tx('Ixten da', 'Cierra')}<input type="date" name="cierra" value="${esc(T.cierra || '')}" required></label></div>
      <p class="plazo">🗓️ ${esc(plazoTxt(T))}</p>
      <label class="check"><input type="checkbox" name="cur" ${t === cfg.temporada ? 'checked' : ''}> ${tx('Klubek denboraldi hau ikusten dute (★)', 'Los clubes ven esta temporada (★)')}</label>
      <div class="actions"><button class="btn small">${tx('Gorde epea', 'Guardar plazo')}</button><button type="button" class="btn small secondary" id="pl-comps">⚙️ ${tx('Txapelketak eta baldintzak', 'Competiciones y condiciones')}</button><button type="button" class="btn small secondary" id="pl-xls">⬇ Excel</button></div></form>
      <p class="fine">${new Set(sols.map((s) => s.clubId)).size} ${tx('klubek', 'clubes han enviado')} ${sols.reduce((n, s) => n + Object.keys(s.comps || {}).length, 0)} ${tx('eskaera bidali dituzte', 'solicitudes')}</p></div>
    ${pasos(f)}
    <div class="card" id="fase"></div>
    <h2>${tx('Txostena · aukeratu txapelketa bakoitzeko', 'Informe · elige por competición')}</h2>
    ${f > 0 ? `<p class="fine">🔒 ${tx('Proposamena zirriborroan bakarrik alda daiteke.', 'La propuesta solo se puede cambiar en borrador.')}</p>` : ''}
    <form class="form" id="pr-f">${comps.filter((c) => !c.oculto || T.prop[c.id] || porComp(c.id).length).map((c) => { const r = porComp(c.id); const pp = T.prop[c.id] || {}; return `<div class="card sede-comp">
      <h4>${esc(nm(c))} <small class="muted">· ${r.length} ${tx('eskaera', 'sol.')}</small></h4><div class="sq-reqs">${reqChips(c)}</div>
      ${r.map((x) => `<div class="sede-opt"><div><b>${esc(x.club)}</b> ${x.s ? '<span class="badge b-s">' + tx('EGOITZA', 'SEDE') + '</span>' : ''}${x.o ? '<span class="badge b-o">' + tx('ANTOL.', 'ORG.') + '</span>' : ''}
        <small>${x.s ? esc((x.instNom || x.piscina) + (x.calles ? ' · ' + x.calles + ' ' + tx('kale', 'calles') : '')) : tx('Igerilekurik gabe (antolatzailea bakarrik)', 'Sin piscina (solo organizador)')}</small>${x.obs ? `<small>💬 ${esc(x.obs)}</small>` : ''}
        ${x.cumple === false ? `<span class="badge sq-no">⚠️ ${tx('Ez du betetzen', 'No cumple')}</span>${(x.fallos || []).map((z) => `<small class="sq-fallo">! ${esc(z)}</small>`).join('')}` : x.cumple === true ? `<span class="badge sq-ok">✅ ${tx('Betetzen du', 'Cumple')}</span>` : ''}
        ${x.inst && x.solInst?.[x.inst] ? `<details class="sq-det2"><summary>${tx('Instalazioaren galdetegia', 'Cuestionario de la instalación')}</summary>${cuestTxt(x.solInst[x.inst], x.sol)}</details>` : ''}</div>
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
  view.querySelector('#pl-comps').onclick = () => editarCondiciones(cfg, () => fedPanel(view, alive, t));
  view.querySelector('#pl-xls').onclick = async () => { try { await excelSedes(t, comps, sols); } catch (e) { toastErr(e); } };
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

/** v25: el cuestionario de una instalación, para la federación */
function cuestTxt(a, sol) {
  const yn = (v) => (v === 'si' ? tx('Bai', 'Sí') : v === 'no' ? '<b class="sq-noTxt">' + tx('Ez', 'No') + '</b>' : '—');
  return `<div class="sq-cuest"><p>${tx('Kaleak', 'Calles')}: <b>${esc(a.calles || '—')}</b> · ${esc(String(a.largo || '').replace('P', ''))} m · ${tx('Aforoa', 'Aforo')} ${esc(a.aforoP || '—')} · ${tx('Harmailak', 'Gradas')} ${esc(a.aforoG || '—')}</p>
    <p>🕒 ${esc(a.horario || '—')}</p>${YN_INST.map(([k, q]) => `<p>${esc(tx(q[0], q[1]))}: ${yn(a.yn?.[k])}</p>`).join('')}
    <p>${tx('Bizkarreko irteera', 'Salida de espalda')}: ${a.espalda === 'gif' ? tx('GIFek ekarri', 'La trae la GIF') : a.espalda === 'club' ? tx('Klubarenak (homologatuak)', 'Del club (homologados)') : '—'}</p>
    <p>${tx('Roll-upa eta lona', 'Roll-up y lona')}: ${a.roll ? '✓' : '✕'} · ${tx('Pertsonak nahikoa', 'Personal suficiente')}: ${a.pers ? '✓' : '✕'}</p>
    ${sol ? `<p class="fine">${tx('Presidentea', 'Presidente/a')}: ${esc(sol.pres || '—')}${sol.cargo ? ' · ' + tx('Eskatzailearen kargua', 'Cargo de quien solicita') + ': ' + esc(sol.cargo) : ''} · ✉️ ${esc([sol.e1, sol.e2].filter(Boolean).join(', '))}</p>` : ''}</div>`;
}

/** v25: competiciones y condiciones del anexo, editables por el personal GIF */
function editarCondiciones(cfg, onDone) {
  const C = X.C; const L = cfg.comps.map((c) => ({ ...c }));
  const m = modal(`<h3>⚙️ ${tx('Txapelketak eta baldintzak', 'Competiciones y condiciones')}</h3><p class="fine">${tx('1. eranskina. Klubek egoitza eskatzean ikusten dituzte.', 'Anexo 1. Los clubes las ven al pedir la sede.')}</p><div id="cd-l"></div>
    <div class="actions"><button class="btn small secondary" id="cd-add">＋ ${tx('Txapelketa', 'Competición')}</button></div><div class="actions"><button class="btn secondary" id="cd-x">${tx('Utzi', 'Cancelar')}</button><button class="btn" id="cd-ok">${tx('Gorde', 'Guardar')}</button></div>`);
  const box = m.querySelector('#cd-l');
  const draw = () => { box.innerHTML = L.map((c, i) => `<div class="card sq-cond form ${c.oculto ? 'dis' : ''}">
      <label>EU<input data-i="${i}" data-k="eu" value="${esc(c.eu || '')}"></label><label>ES<input data-i="${i}" data-k="es" value="${esc(c.es || '')}"></label>
      <div class="grid3"><label>${tx('Igerilariak ±', 'Nadadores ±')}<input type="number" data-i="${i}" data-k="n" value="${esc(c.n ?? '')}"></label>
        <label>${tx('Igerilekua', 'Piscina')}<select data-i="${i}" data-k="p">${['P25', 'P50', 'P25/P50'].map((v) => `<option ${c.p === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>${tx('Kaleak', 'Calles')}<input data-i="${i}" data-k="c" value="${esc(c.c || '')}"></label></div>
      <div class="grid3"><label>Crono<select data-i="${i}" data-k="k"><option value="E" ${c.k === 'E' ? 'selected' : ''}>${tx('Elektronikoa', 'Electrónico')}</option><option value="M" ${c.k !== 'E' ? 'selected' : ''}>${tx('Eskuz', 'Manual')}</option></select></label>
        <label>${tx('Jardunaldiak', 'Jornadas')}<input data-i="${i}" data-k="j" value="${esc(c.j || '')}"></label><label class="check"><input type="checkbox" data-i="${i}" data-k="oculto" ${c.oculto ? 'checked' : ''}> ${tx('Ezkutatu', 'Ocultar')}</label></div></div>`).join('');
    box.querySelectorAll('[data-k]').forEach((x) => { x.oninput = x.onchange = () => { const c = L[Number(x.dataset.i)]; const k = x.dataset.k; c[k] = x.type === 'checkbox' ? x.checked : k === 'n' ? (x.value === '' ? null : Number(x.value)) : x.value; }; }); };
  draw();
  m.querySelector('#cd-add').onclick = () => { L.push({ id: 'n' + Date.now().toString(36), eu: '', es: '', n: null, p: 'P25', c: '6', k: 'E', j: '' }); draw(); };
  m.querySelector('#cd-x').onclick = () => m.remove();
  m.querySelector('#cd-ok').onclick = async () => {
    const out = L.filter((c) => (c.eu || c.es).trim()).map((c) => ({ id: /^n[0-9a-z]+$/.test(c.id) ? clubKey(c.es || c.eu).slice(0, 40) || c.id : c.id, eu: c.eu || c.es, es: c.es || c.eu, n: c.n ?? null, p: c.p, c: c.c, k: c.k, j: c.j || '', oculto: !!c.oculto }));
    try { await C.api.colSet('config', 'sedes', { comps: out, temporada: cfg.temporada, v25: true }, true); m.remove(); C.toast(C.t('saved'), 'ok'); onDone(); } catch (e) { toastErr(e); }
  };
}

/** v25: Excel con todas las solicitudes y cuestionarios */
export async function excelSedes(t, comps, sols) {
  const byId = Object.fromEntries(comps.map((c) => [c.id, c])); const yn = (v) => (v === 'si' ? 'Sí' : v === 'no' ? 'No' : '');
  const filas = sols.flatMap((s) => Object.entries(s.comps || {}).map(([id, x]) => [s.temporada, s.club, byId[id]?.es || id, modoTxt(modoDe(x)), x.instNom || x.piscina || '', x.calles || '', x.cumple === false ? 'No cumple' : x.cumple === true ? 'Cumple' : '', (x.fallos || []).join(' · '), x.obs || '', s.pres || '', s.cargo || '', s.e1 || '', s.e2 || '']));
  const ins = sols.flatMap((s) => Object.values(s.inst || {}).map((a) => [s.club, `${a.nombre} (${a.localidad})`, a.calles, String(a.largo || '').replace('P', ''), a.horario, a.aforoP, a.aforoG, ...YN_INST.map(([k]) => yn(a.yn?.[k])), a.espalda === 'gif' ? 'La trae la GIF' : a.espalda === 'club' ? 'Del club' : '', a.roll ? 'Sí' : 'No', a.pers ? 'Sí' : 'No']));
  await exportXlsx(`Solicitudes-de-sede-${t}`, [
    ['Solicitudes', [['Temporada', 'Club', 'Competición', 'Pide', 'Instalación', 'Calles', 'Condiciones', 'Qué no cumple', 'Observaciones', 'Presidente/a', 'Cargo', 'Correo 1', 'Correo 2']].concat(filas)],
    ['Cuestionarios', [['Club', 'Instalación', 'Calles', 'Largo (m)', 'Horario', 'Aforo piscina', 'Aforo gradas', ...YN_INST.map(([, q]) => q[1]), 'Salida de espalda', 'Roll-up y lona', 'Personal suficiente']].concat(ins)]]);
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
