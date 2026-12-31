// =====================================================================
//  v12 · CTGN · Centro de Tecnificación Guipuzcoana de Natación
//          GITZ · Gipuzkoako Igeriketa Teknifikazio Zentroa
//  Deportistas: bienestar (antes/después), esfuerzo 0-10 (CR-10) y minutos,
//  RM (fórmula de Epley), ciclo menstrual, entrenamientos y gráficas.
//  Gestión (v18: rol «Técnico/a CTGN»): deportistas, publicar
//  entrenamientos (seco/agua), ejercicios, informes y documentos.
//  Datos de salud (art. 9 RGPD): solo la propia persona, gestión CTGN y admin.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, isoDay, addDays, dmy, pdfLib, fetchBytes, pdfSafe, wrap, es, modal, traducirPares, confirmSheet, editorLista, saveState, seasonBar, bindSeason, enTemporada, filtros, bindFiltros, coincide } from './ext-common.js';
import { viewCtgnLk, cardsDeportista, cardsTecnico, compDelDia, compsSemana } from './ctgn-lk.js';   // v27 (ítem 110)
import { prepareFile, upload, openPrivate, blobToBase64, galeria, bindGaleria } from './gestiones.js';
import { wolfSvg } from './v12.js';
import { informeVisual, bindInformeVisual, graficasPdf } from './informes-ctgn.js';

export const EJ_BASE = ['Press banca', 'Press banca inclinado', 'Remo tumbado', 'Remo mancuerna', 'Dominadas', 'Hip thruster', 'Peso muerto', 'Sentadilla búlgara', 'Sentadilla', 'Power clean', 'Press hombro sentado', 'Face pull', 'Bíceps', 'Tríceps'];
const FACES = [null, ['#e0453a', 'sad', 'Oso txarto', 'Muy mal'], ['#f08bb0', 'flat', 'Erdipurdi', 'Regular'], ['#f5c518', 'meh', 'Normal', 'Normal'], ['#5cc96b', 'smile', 'Ondo', 'Bien'], ['#1e9e4a', 'star', 'Primeran!', '¡De maravilla!']];
const CR10 = { 0: ['Atsedena', 'Reposo'], 1: ['Oso-oso arina', 'Muy, muy suave'], 2: ['Arina', 'Suave'], 3: ['Moderatua', 'Moderado'], 4: ['Nahiko gogorra', 'Algo duro'], 5: ['Gogorra', 'Duro'], 7: ['Oso gogorra', 'Muy duro'], 10: ['Maximoa', 'Máximo'] };
const effColor = (n) => `hsl(${130 - n * 13},70%,${n > 7 ? 45 : 50}%)`;
const h = (x) => X.C.href('ctgn', X.C.S.lang, x);
const lab = (a) => (es() ? a[3] ?? a[1] : a[2] ?? a[0]);
function face(n) {
  const f = FACES[n]; if (!f) return '';
  const eye = f[1] === 'star' ? '<path d="M18 20l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="#ffe25c"/><path d="M34 20l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="#ffe25c"/>' : '<circle cx="19" cy="23" r="2.8" fill="#2b2b2b"/><circle cx="33" cy="23" r="2.8" fill="#2b2b2b"/>';
  const mouth = { sad: '<path d="M17 38q9-8 18 0" stroke="#2b2b2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>', flat: '<path d="M18 36h16" stroke="#2b2b2b" stroke-width="2.6" stroke-linecap="round"/>', meh: '<path d="M18 35q8 3 16 0" stroke="#2b2b2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>', smile: '<path d="M16 33q10 10 20 0" stroke="#2b2b2b" stroke-width="2.8" fill="none" stroke-linecap="round"/>', star: '<path d="M15 32q11 13 22 0z" fill="#2b2b2b"/>' }[f[1]];
  return `<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="${f[0]}"/>${eye}${mouth}</svg>`;
}
const epley = (kg, reps) => (reps <= 1 ? kg : Math.round(kg * (1 + reps / 30) * 10) / 10);
/** v18: «70 % RM → 56 kg» (peso redondeado a 0,5 kg con el mejor 1RM de la deportista; sin RM, solo el %) */
const pctTxt = (x, mejor = {}) => { if (x.p == null) return ''; const rm = mejor[x.e];
  return ` · <b class="pct">${x.p} % RM${rm ? ` → ${String(Math.round(rm * x.p / 100 * 2) / 2).replace('.', ',')} kg` : ''}</b>`; };
// v27.13 (ítem 113): repeticiones y % por serie. ejercicios[].sr = [{ r, p }]; los antiguos (s × r · p) se siguen viendo igual.
const serDe = (x) => (Array.isArray(x.sr) && x.sr.length ? x.sr : Array.from({ length: Math.max(1, +x.s || 1) }, () => ({ r: x.r, p: x.p ?? null })));
const serIguales = (sr) => sr.every((z) => z.r === sr[0].r && (z.p ?? null) === (sr[0].p ?? null));
const kgDe = (rm, p) => (rm && p != null ? `${String(Math.round(rm * p / 100 * 2) / 2).replace('.', ',')} kg` : '');
function seriesHtml(x, mejor = {}) {
  const sr = serDe(x); const rm = mejor[x.e];
  if (serIguales(sr)) return `<span>${sr.length} × ${sr[0].r}${pctTxt({ ...x, p: sr[0].p ?? null }, mejor)}</span>`;
  return `<div class="ser-l">${sr.map((z, j) => `<div class="ser-r"><span class="n">${j + 1}</span><span>${z.r} ${tx('errep.', 'reps')}${z.p != null ? ` · ${z.p} % RM` : ''}</span><b>${kgDe(rm, z.p)}</b></div>`).join('')}</div>`;
}
const seriesTxt = (x) => { const sr = serDe(x); return serIguales(sr) ? `${sr.length} × ${sr[0].r}${sr[0].p != null ? ` · ${sr[0].p} %` : ''}` : sr.map((z) => `${z.r}${z.p != null ? ` @${z.p}%` : ''}`).join(' · '); };
export const volEj = (x) => serDe(x).reduce((a, z) => a + (+z.r || 0), 0);
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const r1 = (x) => (x == null ? '—' : (Math.round(x * 10) / 10).toLocaleString('es-ES'));

// ---------- Datos ----------
const api = () => X.C.api;
async function ejercicios() { const d = await api().colGet('config', 'ejerciciosCTGN').catch(() => null); const l = d?.lista?.length ? d.lista : EJ_BASE; return l.filter((e) => !(d?.ocultos || []).includes(e)); }
const bienDe = (uid) => api().colList('ctgnBienestar', [['uid', '==', uid]], null, 1500);
const rmDe = (uid) => api().colList('ctgnRM', [['uid', '==', uid]], null, 1000);
const cicloDe = (uid) => api().colGet('ctgnCiclo', uid).catch(() => null);

export async function viewCTGN(view, alive, extra) {
  const C = X.C; const mgr = C.isCTGNMgr(); const ath = C.hasRole('ctgn');
  // v23 (ítem 89): personas designadas por el administrador/a: SOLO ven el plan semanal
  if (!mgr && !ath && C.perm('planCTGN')) return planSoloLectura(view, alive);
  if (!mgr && !ath) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  // v16: el sexo lo indica la propia deportista; si falta (fichas antiguas o rol dado a mano), se le pregunta al entrar
  if (ath && !['F', 'M'].includes(C.S.profile.sexo)) return pedirSexo(view, alive, extra);
  const p = String(extra || '').split('/').filter(Boolean);
  const me = C.S.user.uid;
  switch (p[0]) {
    case 'bienestar': return ath ? bienestar(view, alive) : null;
    case 'ciclo': return ath ? ciclo(view, alive, me, true) : null;
    case 'rm': return ath ? rmView(view, alive, me, true) : null;
    case 'graficas': return ath ? graficas(view, alive, me, h('')) : null;
    case 'entrenos': return entrenos(view, alive, p[1]);
    case 'publicar': return mgr ? publicar(view, alive) : null;
    case 'ejercicios': return mgr ? ejerciciosView(view, alive) : null;
    case 'deportistas': return mgr ? (p[1] ? ficha(view, alive, p[1], p[2]) : deportistas(view, alive)) : null;
    case 'informes': return mgr ? informes(view, alive) : null;
    case 'competiciones': case 'grupo': case 'objetivos': case 'notas': case 'sensaciones': return viewCtgnLk(view, alive, p, mgr, ath);   // v27
    default: return home(view, alive, mgr, ath);
  }
}

function pedirSexo(view, alive, extra) {
  const C = X.C;
  view.innerHTML = `<div class="ctgn-head">${wolfSvg(C.S.lang)}<div><h1>${tx('GITZ', 'CTGN')}</h1></div></div>
    <section class="card"><h3>${tx('Aurrera jarraitu aurretik', 'Antes de seguir')}</h3>
      <p>${tx('Adierazi zure sexua. Emakumeek «Nire zikloa» atala izango dute.', 'Indica tu sexo. Las mujeres tendrán el apartado «Mi ciclo».')}</p>
      <div class="actions"><button class="btn" data-sx="F">${tx('Emakumea', 'Mujer')}</button><button class="btn" data-sx="M">${tx('Gizona', 'Hombre')}</button></div>
      <p class="fine">🔒 ${tx('Zuk eta GITZeko kudeatzaileek bakarrik ikusten duzue.', 'Solo lo ves tú y la gestión del CTGN.')}</p></section>`;
  view.querySelectorAll('[data-sx]').forEach((b) => { b.onclick = async () => {
    b.disabled = true;
    try { await api().setMySexo(C.S.user.uid, b.dataset.sx); C.S.profile.sexo = b.dataset.sx; if (alive()) viewCTGN(view, alive, extra); }
    catch (e) { b.disabled = false; toastErr(e); }
  }; });
}
function home(view, alive, mgr, ath) {
  const C = X.C; const fem = C.S.profile.sexo === 'F';
  // v14: la zona CTGN reúne todo: lo del deportista, la gestión, Gestiones y Documentación
  view.innerHTML = `<div class="ctgn-head">${wolfSvg(C.S.lang)}<div><h1>${tx('GITZ', 'CTGN')}</h1><p class="fine">${tx('Gipuzkoako Igeriketa Teknifikazio Zentroa', 'Centro de Tecnificación Guipuzcoana de Natación')}</p></div></div>
    ${ath ? `<div class="mi-list">${card(h('bienestar'), '😊', tx('Nire ongizatea', 'Mi bienestar'), tx('Entrenamendua, txapelketa edo atsedena', 'Entrenamiento, competición o descanso'), '<span class="mi-badge" id="b-n" hidden>!</span>')}
      ${card(h('entrenos'), '🏋️', tx('Nire entrenamenduak', 'Mis entrenamientos'), tx('Egunekoak eta asteko planak', 'Diarios y planes semanales'))}
      ${card(h('rm'), '💪', tx('Nire RMak', 'Mis RM'), tx('Errepikapen maximoa (Epley)', 'Repetición máxima (Epley)'))}
      ${fem ? card(h('ciclo'), '🌸', tx('Nire zikloa', 'Mi ciclo'), tx('Hilekoaren egutegia', 'Calendario menstrual')) : ''}
      ${card(h('graficas'), '📈', tx('Nire grafikoak', 'Mis gráficas'), tx('Astea, hilabetea, urtea', 'Semana, mes, año'))}
      ${cardsDeportista(card)}</div>` : ''}
    ${mgr ? `<h2>${tx('Kudeaketa', 'Gestión')}</h2><div class="mi-list">${card(h('deportistas'), '🧑‍🤝‍🧑', tx('Kirolariak', 'Deportistas'), tx('Fitxak, semaforoa eta abisuak', 'Fichas, semáforo y avisos'))}
      ${card(h('publicar'), '📣', tx('Argitaratu entrenamendua', 'Publicar entrenamiento'), tx('Egunekoa edo asteko plana', 'Diario o plan semanal'))}
      ${card(h('entrenos'), '🗂️', tx('Argitaratutako entrenamenduak', 'Entrenamientos publicados'), tx('Ikusi, aldatu eta ezabatu', 'Ver, modificar y borrar'))}
      ${card(h('informes'), '📊', tx('Txostenak', 'Informes'), tx('Egunekoa, astekoa, hilekoa, urtekoa', 'Diario, semanal, mensual, anual'))}
      ${card(X.C.href('redes', X.C.S.lang, 'ctgn'), '📣', tx('Teknifikazio deialdia (sareak)', 'Convocatoria de tecnificación (redes)'), tx('Irudiak eta testua, fitxetako kirolariekin', 'Imágenes y texto, con los deportistas de las fichas'))}
      ${card(h('ejercicios'), '📝', tx('Ariketen zerrenda', 'Lista de ejercicios'), '')}</div>
      <h2>${tx('Lehiaketak', 'Competiciones')}</h2><div class="mi-list">${cardsTecnico(card)}</div>` : ''}
    <h2>${tx('Kudeaketak eta dokumentazioa', 'Gestiones y documentación')}</h2><div class="mi-list">
      ${mgr ? card(C.href('casos', C.S.lang), '🗂️', tx('Eskaerak federazioari', 'Solicitudes a la federación'), tx('Idatzi federazioari', 'Escribir a la federación')) + card(C.href('liquidaciones', C.S.lang), '🧾', tx('Nire likidazioak', 'Mis liquidaciones'), tx('Gastuak tramitatu', 'Tramitar gastos')) : ''}
      ${card(C.href('intranet', C.S.lang, 'zona/ctgn/docs'), '📚', tx('Dokumentazioa', 'Documentación'), mgr ? tx('Argitaratu eta kudeatu GITZeko dokumentuak', 'Publicar y gestionar los documentos del CTGN') : tx('GITZeko dokumentuak', 'Documentos del CTGN'))}
      ${mgr ? card(C.href('intranet', C.S.lang, 'zona/tecnicoCTGN/docs'), '🗂️', tx('Teknikarien dokumentazioa', 'Documentación de técnicos/as'), tx('Federazioak teknikarientzat argitaratzen duena', 'Lo que publica la federación para los técnicos/as CTGN')) : ''}</div>`;
  if (ath) bienDe(C.S.user.uid).then((l) => { const d = isoDay(); const t = l.filter((x) => x.dia === d);
    if ((!t.length || t.some((x) => x.tipo !== 'descanso' && !x.post)) && alive()) { const b = view.querySelector('#b-n'); if (b) b.hidden = false; } }).catch(() => {});
}

// ---------------------------------------------------------------------
//  Bienestar (deportista) · v13: primero el tipo de día
//  Entrenamiento o competición → antes/después + esfuerzo + minutos
//  No he entrenado (descanso) → cansancio y ánimo una vez, sin esfuerzo ni minutos
// ---------------------------------------------------------------------
export const TIPOS_DIA = {
  entrenamiento: { c: '#0a7fc1', ic: '🏊', eu: 'Entrenamendua', es: 'Entrenamiento' },
  competicion: { c: '#d4a017', ic: '🏅', eu: 'Txapelketa', es: 'Competición' },
  descanso: { c: '#a8e6a1', ic: '🌿', eu: 'Ez dut entrenatu', es: 'No he entrenado' },
  sin: { c: '#c3ccd5', ic: '·', eu: 'Daturik gabe', es: 'Sin datos' },
};
const tdLab = (k) => (es() ? TIPOS_DIA[k].es : TIPOS_DIA[k].eu);
async function bienestar(view, alive) {
  const C = X.C; const uid = C.S.user.uid; const st = (C.S.bien ||= { s: 1, dia: isoDay(), tipo: null });
  if (!st.tipo) {
    view.innerHTML = back(h('')) + `<h1>😊 ${tx('Nire ongizatea', 'Mi bienestar')}</h1>
      <label>${tx('Eguna', 'Día')}<input type="date" id="b-dia" value="${st.dia}" max="${isoDay()}"></label>
      <h3>${tx('Zer egin duzu egun honetan?', '¿Qué has hecho este día?')}</h3>
      <div class="dia-tipos">${['entrenamiento', 'competicion', 'descanso'].map((k) => `<button type="button" class="dia-tipo" data-t="${k}" style="--c:${TIPOS_DIA[k].c}"><span>${TIPOS_DIA[k].ic}</span><b>${esc(tdLab(k))}</b></button>`).join('')}</div>
      <p class="fine">${tx('Ezer adierazten ez baduzu, egun hori «daturik gabe» agertuko da (ez atseden gisa).', 'Si no indicas nada, ese día aparecerá como «sin datos» (no como descanso).')}</p><div id="b-comp"></div>`;
    compDelDia(st.dia).then((nom) => { if (!nom || !alive()) return; const b = view.querySelector('[data-t="competicion"]'); if (b) b.classList.add('sug'); const x = view.querySelector('#b-comp'); if (x) x.innerHTML = `<div class="card fine">🏅 ${tx('Egun honetan txapelketan igeri egin duzu', 'Este día has nadado en una competición')}: <b>${esc(nom)}</b>. ${tx('Aukeratu «Txapelketa».', 'Elige «Competición».')}</div>`; });   // v27
    view.querySelector('#b-dia').onchange = (e) => { st.dia = e.target.value; };
    view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { st.tipo = b.dataset.t; st.dia = view.querySelector('#b-dia').value || isoDay(); bienestar(view, alive); }; });
    return;
  }
  view.innerHTML = loading();
  const rest = st.tipo === 'descanso';
  const id = rest ? `${uid}_${st.dia}_d` : `${uid}_${st.dia}_${st.s}`;
  const cur = (await api().colGet('ctgnBienestar', id).catch(() => null)) || {};
  if (!alive()) return;
  const D = { pre: { ...(cur.pre || {}) }, post: { ...(cur.post || {}) }, rest: { ...(cur.rest || {}) } };
  const faces = (k, f) => `<div class="faces" data-k="${k}" data-f="${f}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="${D[k][f] === n ? 'on' : ''}" data-n="${n}" title="${esc(lab(FACES[n]))}">${face(n)}<small>${esc(lab(FACES[n]))}</small></button>`).join('')}</div>`;
  const head = back(h('')) + `<h1>😊 ${tx('Nire ongizatea', 'Mi bienestar')}</h1>
    <p class="dia-sel"><span class="dia-chip" style="--c:${TIPOS_DIA[st.tipo].c}">${TIPOS_DIA[st.tipo].ic} ${esc(tdLab(st.tipo))}</span> ${dmy(st.dia)} <button class="link" id="b-chg">${tx('Aldatu', 'Cambiar')}</button>
    ${cur.pre || cur.post || cur.rest ? `<button class="link danger-link" id="b-del">🗑️ ${tx('Erregistro hau ezabatu', 'Borrar este registro')}</button>` : ''}</p>`;
  if (rest) {
    view.innerHTML = head + `<section class="card"><h3>🌿 ${tx('Gaur nola zaude?', '¿Cómo estás hoy?')}</h3>
      <label>${tx('Nekea', 'Cansancio')} <span class="fine">(${tx('fisikoa edo mentala, sentitzen duzun bezala', 'físico o mental, como lo sientas')})</span></label>${faces('rest', 'c')}
      <label>${tx('Aldartea', 'Estado de ánimo')}</label>${faces('rest', 'a')}
      <button class="btn" id="s-rest">${tx('Gorde', 'Guardar')}</button></section>`;
  } else {
    view.innerHTML = head + `<label>${tx('Saioa', 'Sesión')}<select id="b-s"><option value="1" ${st.s === 1 ? 'selected' : ''}>1</option><option value="2" ${st.s === 2 ? 'selected' : ''}>2</option></select></label>
    <section class="card"><h3>⏱️ ${st.tipo === 'competicion' ? tx('Txapelketa aurretik', 'Antes de la competición') : tx('Entrenamendu aurretik', 'Antes del entrenamiento')}</h3>
      <label>${tx('Nekea', 'Cansancio')} <span class="fine">(${tx('fisikoa edo mentala, sentitzen duzun bezala', 'físico o mental, como lo sientas')})</span></label>${faces('pre', 'c')}
      <label>${tx('Aldartea', 'Estado de ánimo')}</label>${faces('pre', 'a')}
      <button class="btn" id="s-pre">${tx('Gorde «aurretik»', 'Guardar «antes»')}</button></section>
    <section class="card"><h3>🏁 ${st.tipo === 'competicion' ? tx('Txapelketa ondoren', 'Después de la competición') : tx('Entrenamendu ondoren', 'Después del entrenamiento')}</h3>
      <label>${tx('Nekea', 'Cansancio')}</label>${faces('post', 'c')}<label>${tx('Aldartea', 'Estado de ánimo')}</label>${faces('post', 'a')}
      <label>${tx('Sumatutako esfortzua (0-10)', 'Esfuerzo percibido (0-10)')}</label>
      <div class="eff10">${Array.from({ length: 11 }, (_, n) => `<button type="button" data-e="${n}" class="${D.post.e === n ? 'on' : ''}" style="--c:${effColor(n)}"><b>${n}</b>${CR10[n] ? `<small>${esc(CR10[n][es() ? 1 : 0])}</small>` : ''}</button>`).join('')}</div>
      <label>${tx('Iraupena (minutuak)', 'Duración (minutos)')}<input type="number" id="b-m" min="5" max="600" step="5" value="${D.post.m || ''}" inputmode="numeric"></label>
      <p class="fine" id="b-carga"></p>
      <button class="btn" id="s-post">${tx('Gorde «ondoren»', 'Guardar «después»')}</button></section>`;
  }
  view.innerHTML += `<p class="fine">🔒 ${tx('Zuk eta GITZeko kudeatzaileek bakarrik ikusten dituzte datu hauek.', 'Solo los ves tú y la gestión del CTGN.')}</p>`;
  view.querySelector('#b-chg').onclick = () => { st.tipo = null; bienestar(view, alive); };
  // v17: borrar un registro metido por error
  const bd = view.querySelector('#b-del');
  if (bd) bd.onclick = async () => {
    if (!(await confirmSheet({ titulo: tx('Erregistroa ezabatu', 'Borrar el registro'), borra: [`${dmy(st.dia)} · ${tdLab(st.tipo)}${rest ? '' : ' · ' + tx('saioa', 'sesión') + ' ' + st.s}`] }))) return;
    try { await api().colDel('ctgnBienestar', id); C.toast(tx('Ezabatuta', 'Borrado'), 'ok'); st.tipo = null; bienestar(view, alive); } catch (err) { toastErr(err); }
  };
  // v16: botón verde «✓ Guardado» / rojo con cambios sin guardar
  const BTN = { rest: '#s-rest', pre: '#s-pre', post: '#s-post' };
  const marca = (k, ok) => { const b = view.querySelector(BTN[k]); if (!b) return; b.dataset.txt ||= b.textContent;
    b.classList.toggle('save-ok', ok); b.classList.toggle('save-dirty', !ok); b.textContent = ok ? tx('✓ Gordeta', '✓ Guardado') : b.dataset.txt; };
  Object.keys(BTN).forEach((k) => { if (cur[k]) marca(k, true); });
  view.querySelectorAll('.faces button').forEach((b) => { b.onclick = () => { const w = b.parentElement; D[w.dataset.k][w.dataset.f] = +b.dataset.n; w.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); marca(w.dataset.k, false); }; });
  const save = async (k) => {
    if (!D[k].c || !D[k].a) return C.toast(tx('Aukeratu nekea eta aldartea.', 'Elige cansancio y ánimo.'), 'error');
    if (k === 'post') { D.post.m = +view.querySelector('#b-m').value || 0; if (D.post.e == null || !D.post.m) return C.toast(tx('Adierazi esfortzua eta minutuak.', 'Indica el esfuerzo y los minutos.'), 'error'); D.post.carga = D.post.e * D.post.m; }
    try { await api().colSet('ctgnBienestar', id, { uid, dia: st.dia, s: rest ? 0 : st.s, tipo: st.tipo, [k]: D[k] }); marca(k, true); C.toast(C.t('saved'), 'ok'); } catch (e) { toastErr(e); }
  };
  if (rest) { view.querySelector('#s-rest').onclick = () => save('rest'); return; }
  const carga = () => { const m = +view.querySelector('#b-m').value || 0; view.querySelector('#b-carga').textContent = D.post.e != null && m ? `${tx('Karga', 'Carga')}: ${D.post.e} × ${m} = ${D.post.e * m} UA` : ''; };
  view.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { D.post.e = +b.dataset.e; view.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('on', x === b)); carga(); marca('post', false); }; });
  view.querySelector('#b-m').oninput = () => { carga(); marca('post', false); }; carga();
  view.querySelector('#b-s').onchange = (e) => { st.s = +e.target.value; bienestar(view, alive); };
  view.querySelector('#s-pre').onclick = () => save('pre'); view.querySelector('#s-post').onclick = () => save('post');
}
/** Tipo de un día: competición > entrenamiento > descanso > sin datos */
export function tipoDia(regs) {
  if (!regs.length) return 'sin';
  if (regs.some((x) => x.tipo === 'competicion')) return 'competicion';
  if (regs.some((x) => x.tipo === 'entrenamiento' || (!x.tipo && (x.pre || x.post)))) return 'entrenamiento';
  if (regs.some((x) => x.tipo === 'descanso')) return 'descanso';
  return 'sin';
}
/** Bienestar «de partida» de un registro: el «antes» de la sesión o el valor del día de descanso */
const ini = (x, f) => x.pre?.[f] ?? x.rest?.[f];
/** v16: franja de colores por día entre dos fechas (entrenamiento, competición, descanso, sin datos).
 *  Los días que aún no han llegado salen en blanco. eti: 'sem' (L M X…), 'mes' (números), 'ano' (meses). */
const DSEM = () => (es() ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig']);
const nDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1;
function etiquetas(desde, n, w, eti) {
  if (!eti) return '';
  let s = '';
  for (let i = 0; i < n; i++) {
    const d = addDays(desde, i); const x = 1 + i * w + w / 2; const dd = Number(d.slice(8));
    if (eti === 'sem') s += `<text x="${x}" y="32" font-size="9" text-anchor="middle" fill="#5f6b7a">${DSEM()[i % 7]}</text>`;
    else if (eti === 'mes' && (dd === 1 || (dd % 5 === 0 && n - 1 - i >= 2) || i === n - 1)) s += `<text x="${x}" y="32" font-size="8" text-anchor="middle" fill="#5f6b7a">${dd}</text>`;
    else if (eti === 'ano' && dd === 1) { const m = Number(d.slice(5, 7)); s += `<text x="${1 + i * w + 2}" y="32" font-size="8" fill="#5f6b7a">${es() ? ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][m - 1] : ['U', 'O', 'M', 'A', 'M', 'E', 'U', 'A', 'I', 'U', 'A', 'A'][m - 1]}</text>`; }
  }
  return s;
}
function franja(list, desde, hasta, eti = null) {
  const by = {}; for (const x of list) (by[x.dia] ||= []).push(x);
  const W = 320; const n = nDias(desde, hasta); const w = (W - 2) / n; const hoy = isoDay(); const Hh = eti ? 36 : 22;
  let svg = `<svg viewBox="0 0 ${W} ${Hh}" class="ch franja"><defs><pattern id="rayas" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#e6ebf0"/><line x1="0" y1="0" x2="0" y2="4" stroke="#b4bec8" stroke-width="2"/></pattern></defs>`;
  const cnt = { entrenamiento: 0, competicion: 0, descanso: 0, sin: 0 };
  const gap = n > 60 ? 0 : 1.5; const rx = n > 60 ? 0 : 3;
  for (let i = 0; i < n; i++) {
    const d = addDays(desde, i);
    if (d > hoy) { svg += `<rect x="${1 + i * w}" y="2" width="${Math.max(1, w - gap)}" height="18" rx="${rx}" fill="#fff" stroke="#dde4ec" stroke-width="${n > 60 ? 0.3 : 1}"><title>${dmy(d)}</title></rect>`; continue; }
    const t = tipoDia(by[d] || []); cnt[t]++;
    svg += `<rect x="${1 + i * w}" y="2" width="${Math.max(1, w - gap)}" height="18" rx="${rx}" fill="${t === 'sin' ? 'url(#rayas)' : TIPOS_DIA[t].c}"><title>${dmy(d)} · ${esc(tdLab(t))}</title></rect>`;
  }
  svg += etiquetas(desde, n, w, eti);
  return svg + `</svg><p class="fine leyenda">${Object.keys(TIPOS_DIA).map((k) => `<span class="lg ${k === 'sin' ? 'rayas' : ''}" style="background:${k === 'sin' ? '' : TIPOS_DIA[k].c}"></span> ${esc(tdLab(k))} ${cnt[k]}`).join(' · ')}</p>`;
}
// ---------------------------------------------------------------------
//  Ciclo menstrual: pre (amarillo) · inicio (rojo) · días (rojo claro) · fin (verde)
// ---------------------------------------------------------------------
export function cicloColores(dias = {}) {
  const out = { ...dias }; const keys = Object.keys(dias).sort();
  for (const k of keys) {
    if (dias[k] !== 'reg') continue;
    // entre el inicio y el final: días de regla
    const fin = keys.find((x) => x > k && dias[x] === 'fin');
    if (fin) for (let d = addDays(k, 1); d < fin; d = addDays(d, 1)) if (!out[d]) out[d] = 'dia';
    // v17: entre el primer día previo y el inicio: días previos (aunque no se hayan marcado uno a uno)
    const prev = keys.filter((x) => x < k && x >= addDays(k, -14));
    const corte = prev.filter((x) => dias[x] === 'reg' || dias[x] === 'fin').pop();
    const pre = prev.find((x) => dias[x] === 'pre' && (!corte || x > corte));
    if (pre) for (let d = addDays(pre, 1); d < k; d = addDays(d, 1)) if (!out[d]) out[d] = 'pre';
  }
  return out;
}
/** v17: el ciclo se marca ARRASTRANDO (o tocando el bloque y luego el día), como en el plan semanal */
const CY_TIPOS = () => [
  { k: 'pre', c: '#fde68a', t: tx('Aurreko egunak', 'Días previos'), claro: true },
  { k: 'reg', c: '#e0453a', t: tx('Hilekoaren hasiera', 'Inicio de la regla') },
  { k: 'fin', c: '#5cc96b', t: tx('Amaiera', 'Final') },
  { k: 'x', c: '#9aa8b6', t: '🧽 ' + tx('Kendu', 'Quitar') },
];
async function ciclo(view, alive, uid, editable, backHref) {
  const C = X.C; const st = (C.S.ciclo ||= { mes: isoDay().slice(0, 7), sel: null });
  view.innerHTML = loading();
  const doc = await cicloDe(uid); if (!alive()) return;
  const dias = { ...(doc?.dias || {}) };
  const [y, m] = st.mes.split('-').map(Number); const first = (new Date(y, m - 1, 1).getDay() + 6) % 7; const n = new Date(y, m, 0).getDate();
  const MES = es() ? ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] : ['Urtarrila', 'Otsaila', 'Martxoa', 'Apirila', 'Maiatza', 'Ekaina', 'Uztaila', 'Abuztua', 'Iraila', 'Urria', 'Azaroa', 'Abendua'];
  const celdas = () => { const col = cicloColores(dias); let cells = (es() ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig']).map((d) => `<span class="wd">${d}</span>`).join('') + '<span></span>'.repeat(first);
    for (let d = 1; d <= n; d++) { const k = `${st.mes}-${String(d).padStart(2, '0')}`; cells += `<button type="button" class="d cy-${col[k] || ''} ${dias[k] ? 'marca' : ''}" data-d="${k}" ${editable ? '' : 'disabled'}>${d}</button>`; }
    return cells; };
  view.innerHTML = back(backHref || h('')) + `<h1>🌸 ${tx('Zikloa', 'Ciclo')}</h1>
    <section class="card"><div class="cal-nav"><button class="link" id="cm-p">‹</button><b>${MES[m - 1]} ${y}</b><button class="link" id="cm-n">›</button></div><div class="ces-cal cyc" id="cy-cal">${celdas()}</div>
      <p class="fine"><span class="lg cy-pre"></span> ${tx('Aurreko egunak', 'Días previos')} · <span class="lg cy-reg"></span> ${tx('Hasiera', 'Inicio')} · <span class="lg cy-dia"></span> ${tx('Hilekoa', 'Menstruación')} · <span class="lg cy-fin"></span> ${tx('Amaiera', 'Final')}</p>
      ${editable ? `<div class="plan-pal cy-pal"><p class="fine">${tx('Arrastatu bloke bat egun batera · edo sakatu blokea eta gero eguna', 'Arrastra un bloque a un día · o tócalo y luego toca el día')}</p>
        <div class="plan-chips">${CY_TIPOS().map((t) => `<button type="button" class="plan-chip ${t.claro ? 'claro' : ''} ${st.sel === t.k ? 'sel' : ''}" data-ck="${t.k}" style="background:${t.c}">${esc(t.t)}</button>`).join('')}</div>
        <p class="fine">${tx('Aurreko egun bat eta hasiera markatzen badituzu, tarteko egunak aurreko egun gisa jartzen dira; hasiera eta amaiera markatzen badituzu, tartekoak hilekoa dira.', 'Si marcas un día previo y luego el inicio, los días de en medio se ponen como días previos; si marcas el inicio y el final, los de en medio quedan como regla.')}</p></div>` : ''}</section>`;
  const mv = (k) => { const d = new Date(y, m - 1 + k, 1); st.mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; ciclo(view, alive, uid, editable, backHref); };
  view.querySelector('#cm-p').onclick = () => mv(-1); view.querySelector('#cm-n').onclick = () => mv(1);
  if (!editable) return;
  const cal = view.querySelector('#cy-cal');
  const guardar = async () => { try { await api().colSet('ctgnCiclo', uid, { uid, dias }, false); } catch (e) { toastErr(e); } };
  const poner = async (k, tipo) => { if (tipo === 'x') delete dias[k]; else dias[k] = tipo; cal.innerHTML = celdas(); bindDias(); await guardar(); };
  const bindDias = () => cal.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { if (st.sel) poner(b.dataset.d, st.sel); else X.C.toast(tx('Aukeratu lehenik bloke bat.', 'Elige primero un bloque de abajo.')); }; });
  bindDias();
  view.querySelectorAll('[data-ck]').forEach((c) => {
    c.onclick = () => { st.sel = st.sel === c.dataset.ck ? null : c.dataset.ck; view.querySelectorAll('[data-ck]').forEach((x) => x.classList.toggle('sel', x.dataset.ck === st.sel)); };
    c.onpointerdown = (e) => {
      if (e.pointerType === 'mouse') e.preventDefault(); const tipo = c.dataset.ck; let g = null; const x0 = e.clientX; const y0 = e.clientY;
      const over = (ev) => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#cy-cal [data-d]');
      const mvp = (ev) => { if (!g && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        if (!g) { g = c.cloneNode(true); g.classList.add('plan-ghost'); g.classList.remove('sel'); document.body.appendChild(g); }
        g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; cal.querySelectorAll('.d').forEach((d) => d.classList.toggle('over', d === over(ev))); };
      const cancel = () => { removeEventListener('pointermove', mvp); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); g?.remove(); cal.querySelectorAll('.d').forEach((d) => d.classList.remove('over')); };
      const up = (ev) => { const was = !!g; const d = was && over(ev); cancel(); if (d) poner(d.dataset.d, tipo); };
      addEventListener('pointermove', mvp); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
    };
  });
}

// ---------------------------------------------------------------------
//  RM (Epley) y previsión
// ---------------------------------------------------------------------
function rmTable(list, borrar) {
  const by = {}; for (const r of list) (by[r.ejercicio] ||= []).push(r);
  return Object.keys(by).sort().map((e) => { const l = by[e].sort((a, b) => b.dia.localeCompare(a.dia)); const best = Math.max(...l.map((x) => x.rm)); const fc = forecast(l);
    return `<details class="rm-ex"><summary><b>${esc(e)}</b><span>1RM ${r1(best)} kg${fc ? ` · ${tx('4 aste barru', 'en 4 semanas')} ≈ ${r1(fc)} kg` : ''}</span></summary>
      ${l.map((x) => `<div class="rm-row"><span>${dmy(x.dia)}</span><span>${x.kg} kg × ${x.reps}</span><b>${r1(x.rm)} kg</b>${borrar ? `<button type="button" class="link rm-del" data-rm-del="${esc(x.id)}" aria-label="${tx('Ezabatu', 'Borrar')}">🗑️</button>` : ''}</div>`).join('')}</details>`; }).join('') || `<p class="muted">${tx('Oraindik ez dago daturik.', 'Todavía no hay datos.')}</p>`;
}
/** Regresión lineal de los últimos 90 días → 1RM previsto dentro de 28 días */
function forecast(l) {
  const from = addDays(isoDay(), -90); const pts = l.filter((x) => x.dia >= from).map((x) => [(new Date(x.dia) - new Date(from)) / 864e5, x.rm]);
  if (pts.length < 2) return null; const mx = mean(pts.map((p) => p[0])); const my = mean(pts.map((p) => p[1]));
  const den = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0); if (!den) return null;
  const b = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / den; const x = (new Date(isoDay()) - new Date(from)) / 864e5 + 28;
  return Math.max(0, my + b * (x - mx));
}
async function rmView(view, alive, uid, editable, backHref) {
  const C = X.C; view.innerHTML = loading();
  const [list, ejs] = await Promise.all([rmDe(uid).catch(() => []), ejercicios()]); if (!alive()) return;
  view.innerHTML = back(backHref || h('')) + `<h1>💪 RM</h1>
    ${editable ? `<form class="card form" id="rmf"><label>${tx('Ariketa', 'Ejercicio')}<select name="e">${ejs.map((e) => `<option>${esc(e)}</option>`).join('')}</select></label>
      <div class="two"><label>kg<input name="kg" type="number" step="0.5" min="0" max="400" required inputmode="decimal"></label><label>${tx('Errepikapenak', 'Repeticiones')}<input name="r" type="number" min="1" max="30" value="1" required></label></div>
      <label>${tx('Eguna', 'Día')}<input name="d" type="date" value="${isoDay()}" max="${isoDay()}"></label><p class="fine" id="rm-p"></p><button class="btn">${tx('Gorde', 'Guardar')}</button></form>` : ''}
    <section class="card"><h3>${tx('Historia', 'Historial')}</h3>${rmTable(list, editable)}<p class="fine">1RM = kg × (1 + ${tx('errep.', 'reps')} / 30) · Epley</p></section>`;
  // v17: la persona deportista puede borrar un RM que haya metido mal
  view.querySelectorAll('[data-rm-del]').forEach((b) => { b.onclick = async (ev) => { ev.preventDefault();
    const x = list.find((r) => r.id === b.dataset.rmDel);
    if (!(await confirmSheet({ titulo: tx('RMa ezabatu', 'Borrar el RM'), borra: [`${x.ejercicio} · ${dmy(x.dia)} · ${x.kg} kg × ${x.reps}`] }))) return;
    try { await api().colDel('ctgnRM', x.id); C.toast(tx('Ezabatuta', 'Borrado'), 'ok'); rmView(view, alive, uid, editable, backHref); } catch (err) { toastErr(err); } }; });
  const f = view.querySelector('#rmf'); if (!f) return;
  const prev = () => { const kg = +f.kg.value; const r = +f.r.value; view.querySelector('#rm-p').textContent = kg && r ? `1RM ≈ ${r1(epley(kg, r))} kg` : ''; };
  f.kg.oninput = prev; f.r.oninput = prev;
  f.onsubmit = async (e) => { e.preventDefault();
    try { await api().colAdd('ctgnRM', { uid, dia: f.d.value, ejercicio: f.e.value, kg: +f.kg.value, reps: +f.r.value, rm: epley(+f.kg.value, +f.r.value) }); C.toast(C.t('saved'), 'ok'); rmView(view, alive, uid, editable, backHref); } catch (err) { toastErr(err); } };
}

// ---------------------------------------------------------------------
//  Gráficas: líneas antes (azul claro) / después (morado claro); zona verde
//  si la persona termina mejor que empieza y roja si termina peor.
//  v16: Semana = lunes a domingo · Mes = mes natural · Año = temporada (1/10 → 30/9)
//       + ciclo (franja y «Sensaciones según el ciclo») para las deportistas
// ---------------------------------------------------------------------
const PERIODOS = ['sem', 'mes', 'ano'];
/** Rango del periodo que contiene la fecha ref */
function rango(per, ref) {
  if (per === 'dia') return [ref, ref];
  if (per === 'sem') { const d = lunes(ref); return [d, addDays(d, 6)]; }
  const y = Number(ref.slice(0, 4)); const m = Number(ref.slice(5, 7));
  if (per === 'mes') { const last = new Date(y, m, 0).getDate(); const mm = String(m).padStart(2, '0'); return [`${y}-${mm}-01`, `${y}-${mm}-${String(last).padStart(2, '0')}`]; }
  const y0 = m >= 10 ? y : y - 1; return [`${y0}-10-01`, `${y0 + 1}-09-30`];
}
function moverRef(per, ref, k) {
  if (per === 'dia') return addDays(ref, k);
  if (per === 'sem') return addDays(lunes(ref), 7 * k);
  if (per === 'mes') { const d = new Date(Number(ref.slice(0, 4)), Number(ref.slice(5, 7)) - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; }
  return `${Number(ref.slice(0, 4)) + k}${ref.slice(4)}`;
}
function rangoTxt(per, d0, d1) {
  if (per === 'dia') return dmy(d0);
  if (per === 'sem') return `${dmy(d0)} – ${dmy(d1)}`;
  if (per === 'mes') { const M = es() ? ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] : ['urtarrila', 'otsaila', 'martxoa', 'apirila', 'maiatza', 'ekaina', 'uztaila', 'abuztua', 'iraila', 'urria', 'azaroa', 'abendua']; return `${M[Number(d0.slice(5, 7)) - 1]} ${d0.slice(0, 4)}`; }
  return `${tx('Denboraldia', 'Temporada')} ${d0.slice(0, 4)}-${d1.slice(2, 4)}`;
}
/** v17: barra de periodo común (‹ periodo ›) para gráficas e informes */
const perNav = (per, d0, d1) => `<div class="cal-nav per-nav"><button class="link" id="gp-p" aria-label="‹">‹</button><b>${rangoTxt(per, d0, d1)}</b><button class="link" id="gp-n" aria-label="›" ${d1 >= isoDay() ? 'disabled' : ''}>›</button></div>`;
function bindPerNav(view, per, st, redraw) {
  view.querySelector('#gp-p').onclick = () => { st.ref = moverRef(per, st.ref, -1); redraw(); };
  view.querySelector('#gp-n').onclick = () => { st.ref = moverRef(per, st.ref, 1); redraw(); };
}
/** v17: resumen del ciclo en un periodo («Días previos 15/12 · Inicio 16/12 · Final 20/12» o «Regla en curso») */
function novedadesCiclo(dias, d0, d1) {
  const col = cicloColores(dias); const out = [];
  const marcas = (t) => Object.keys(dias).filter((k) => k >= d0 && k <= d1 && dias[k] === t).sort().map((k) => dmy(k).slice(0, 5));
  const pre = Object.keys(col).filter((k) => k >= d0 && k <= d1 && col[k] === 'pre').sort();
  if (pre.length) out.push(tx('Aurreko egunak', 'Días previos') + ' ' + (pre.length > 1 ? dmy(pre[0]).slice(0, 5) + '–' + dmy(pre[pre.length - 1]).slice(0, 5) : dmy(pre[0]).slice(0, 5)));
  const ini = marcas('reg'); if (ini.length) out.push(tx('Hasiera', 'Inicio de la regla') + ' ' + ini.join(', '));
  const fin = marcas('fin'); if (fin.length) out.push(tx('Amaiera', 'Final') + ' ' + fin.join(', '));
  if (!ini.length && !fin.length && Object.keys(col).some((k) => k >= d0 && k <= d1 && col[k] === 'dia')) out.push(tx('Hilekoa abian', 'Regla en curso'));
  return out.join(' · ');
}
function serie(list, f, d0, d1) {
  const by = {}; for (const x of list) if (x.dia >= d0 && x.dia <= d1) (by[x.dia] ||= []).push(x);
  return Object.keys(by).sort().map((d) => ({ d, pre: mean(by[d].map((x) => ini(x, f)).filter(Boolean)), post: mean(by[d].map((x) => x.post?.[f]).filter(Boolean)), carga: by[d].reduce((s, x) => s + (x.post?.carga || 0), 0) }));
}
const xDe = (d0, d1, W, P) => { const n = nDias(d0, d1); return (d) => P + (nDias(d0, d) - 0.5) / n * (W - P - 6); };
function lineChart(pts, d0, d1) {
  const W = 320; const H = 150; const P = 22; const X0 = xDe(d0, d1, W, P); const Y = (v) => H - 16 - (v - 1) / 4 * (H - 30);
  const ok = pts.filter((p) => p.pre != null && p.post != null);
  let areas = '';
  for (let i = 0; i < ok.length - 1; i++) { const a = ok[i]; const b = ok[i + 1]; const good = (a.post - a.pre + b.post - b.pre) >= 0;
    areas += `<path d="M${X0(a.d)},${Y(a.pre)} L${X0(b.d)},${Y(b.pre)} L${X0(b.d)},${Y(b.post)} L${X0(a.d)},${Y(a.post)}Z" fill="${good ? '#3cb371' : '#e0453a'}" opacity=".28"/>`; }
  const line = (k, c) => { const l = pts.filter((p) => p[k] != null); return l.length ? `<polyline points="${l.map((p) => `${X0(p.d)},${Y(p[k])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>${l.length < 40 ? l.map((p) => `<circle cx="${X0(p.d)}" cy="${Y(p[k])}" r="2.4" fill="${c}"/>`).join('') : ''}` : ''; };
  const grid = [1, 2, 3, 4, 5].map((v) => `<line x1="${P}" x2="${W - 4}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6edf3"/><text x="4" y="${Y(v) + 3}" font-size="9" fill="#8796a5">${v}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="ch">${grid}${areas}${line('pre', '#6cbcec')}${line('post', '#a98be0')}</svg>
    <p class="fine"><span class="lg" style="background:#6cbcec"></span> ${tx('Aurretik', 'Antes')} · <span class="lg" style="background:#a98be0"></span> ${tx('Ondoren', 'Después')} · <span class="lg" style="background:#3cb371;opacity:.5"></span> ${tx('Hobeto amaitzen du', 'Termina mejor')} · <span class="lg" style="background:#e0453a;opacity:.5"></span> ${tx('Okerrago', 'Termina peor')}</p>`;
}
function cargaChart(pts, d0, d1) {
  const W = 320; const H = 110; const n = nDias(d0, d1); const mx = Math.max(1, ...pts.map((p) => p.carga)); const bw = Math.max(1.5, (W - 10) / n - (n > 60 ? 0.3 : 2));
  return `<svg viewBox="0 0 ${W} ${H}" class="ch">${pts.filter((p) => p.carga).map((p) => { const hh = p.carga / mx * (H - 18); const i = nDias(d0, p.d) - 1; return `<rect x="${5 + i * (W - 10) / n}" y="${H - 12 - hh}" width="${bw}" height="${hh}" rx="${n > 60 ? 0 : 2}" fill="#0a7fc1"><title>${dmy(p.d)} · ${p.carga} UA</title></rect>`; }).join('')}</svg><p class="fine">${tx('Karga = esfortzua × minutuak (UA)', 'Carga = esfuerzo × minutos (UA)')} · máx. ${mx} UA</p>`;
}
/** v16: fase del ciclo de un día: 'pre' (días previos) · 'reg' (regla) · null */
const faseCiclo = (col, d) => (col[d] === 'pre' ? 'pre' : ['reg', 'dia', 'fin'].includes(col[d]) ? 'reg' : null);
const C_PRE = '#fde68a'; const C_REG = '#f6a5a0';
function cicloFranja(col, d0, d1) {
  const W = 320; const n = nDias(d0, d1); const w = (W - 2) / n; const gap = n > 60 ? 0 : 1.5; let svg = `<svg viewBox="0 0 ${W} 16" class="ch franja">`;
  for (let i = 0; i < n; i++) { const d = addDays(d0, i); const f = faseCiclo(col, d);
    svg += `<rect x="${1 + i * w}" y="2" width="${Math.max(1, w - gap)}" height="12" rx="${n > 60 ? 0 : 3}" fill="${f === 'pre' ? C_PRE : f === 'reg' ? C_REG : '#f2f5f8'}"><title>${dmy(d)}</title></rect>`; }
  return svg + `</svg><p class="fine"><span class="lg" style="background:${C_PRE}"></span> ${tx('Aurreko egunak', 'Días previos')} · <span class="lg" style="background:${C_REG}"></span> ${tx('Hilekoa', 'Regla')}</p>`;
}
/** v16: «Sensaciones según el ciclo»: cansancio y ánimo medios en cada fase */
function cicloSensaciones(list, col, d0, d1) {
  const g = { pre: [], reg: [], resto: [] };
  for (const x of list) if (x.dia >= d0 && x.dia <= d1) g[faseCiclo(col, x.dia) || 'resto'].push(x);
  const F = [['pre', tx('Aurreko egunak', 'Días previos'), C_PRE], ['reg', tx('Hilekoa', 'Regla'), C_REG], ['resto', tx('Zikloaren gainerakoa', 'Resto del ciclo'), '#cfe3f1']];
  const bar = (v, c) => (v == null ? `<span class="cs-none">—</span>` : `<span class="cs-bar"><i style="width:${(v / 5) * 100}%;background:${c}"></i></span><b>${r1(v)}</b>`);
  const rows = F.map(([k, l, c]) => { const L = g[k]; const dias = new Set(L.map((x) => x.dia)).size;
    return `<div class="cs-row"><div class="cs-h"><span class="lg" style="background:${c}"></span> <b>${l}</b> <small>${dias} ${dias === 1 ? tx('egun', 'día') : tx('egun', 'días')}</small></div>
      <div class="cs-m"><small>${tx('Nekea', 'Cansancio')}</small>${bar(mean(L.map((x) => ini(x, 'c')).filter(Boolean)), '#6cbcec')}</div>
      <div class="cs-m"><small>${tx('Aldartea', 'Ánimo')}</small>${bar(mean(L.map((x) => ini(x, 'a')).filter(Boolean)), '#a98be0')}</div></div>`; }).join('');
  return rows + `<p class="fine">${tx('Batez bestekoa 1-5 (5 = primeran). Erregistroa duten egunak bakarrik.', 'Media de 1 a 5 (5 = de maravilla). Solo días con registro.')}</p>`;
}
async function graficas(view, alive, uid, backHref, list, opts) {
  const C = X.C; const st = (C.S.gr ||= { per: 'sem', ref: isoDay() });
  if (!PERIODOS.includes(st.per)) st.per = 'sem'; st.ref ||= isoDay();
  if (!list) {
    view.innerHTML = loading();
    const [l, a, cy] = await Promise.all([bienDe(uid).catch(() => []), uid === C.S.user.uid ? null : api().colGet('ctgnAtletas', uid).catch(() => null), cicloDe(uid)]);
    if (!alive()) return;
    list = l; opts = { fem: (uid === C.S.user.uid ? C.S.profile.sexo : a?.sexo) === 'F', col: cicloColores(cy?.dias || {}) };
  }
  const [d0, d1] = rango(st.per, st.ref);
  view.innerHTML = back(backHref) + `<h1>📈 ${tx('Grafikoak', 'Gráficas')}</h1>
    <div class="seg">${PERIODOS.map((k) => `<button data-p="${k}" class="${st.per === k ? 'on' : ''}">${{ sem: tx('Astea', 'Semana'), mes: tx('Hilabetea', 'Mes'), ano: tx('Denboraldia', 'Temporada') }[k]}</button>`).join('')}</div>
    ${perNav(st.per, d0, d1)}
    <section class="card"><h3>📅 ${tx('Egun mota', 'Tipo de día')}</h3>${franja(list, d0, d1, st.per)}${opts.fem ? `<h3 class="sub-h">🌸 ${tx('Zikloa', 'Ciclo')}</h3>${cicloFranja(opts.col, d0, d1)}` : ''}</section>
    <section class="card"><h3>😮‍💨 ${tx('Nekea', 'Cansancio')}</h3>${lineChart(serie(list, 'c', d0, d1), d0, d1)}</section>
    <section class="card"><h3>🙂 ${tx('Aldartea', 'Estado de ánimo')}</h3>${lineChart(serie(list, 'a', d0, d1), d0, d1)}</section>
    <section class="card"><h3>🔥 ${tx('Entrenamendu-karga', 'Carga de entrenamiento')}</h3>${cargaChart(serie(list, 'c', d0, d1), d0, d1)}</section>
    ${opts.fem ? `<section class="card"><h3>🌸 ${tx('Sentsazioak zikloaren arabera', 'Sensaciones según el ciclo')}</h3>${cicloSensaciones(list, opts.col, d0, d1)}</section>` : ''}`;
  const re = () => graficas(view, alive, uid, backHref, list, opts);
  view.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { st.per = b.dataset.p; st.ref = isoDay(); re(); }; });
  bindPerNav(view, st.per, st, re);
}

// ---------------------------------------------------------------------
//  Entrenamientos (lectura para deportistas; publicar para gestión)
//  v13: diario o semanal · fotos de cámara o galería · foto por ejercicio
//       · documentos (PDF, Word, Excel) en el plan semanal
// ---------------------------------------------------------------------
const lunes = (iso) => { const d = new Date(iso + 'T12:00:00'); const k = (d.getDay() + 6) % 7; return addDays(iso, -k); };
const semTxt = (e) => (e.periodo === 'semanal' ? `${tx('Astea', 'Semana')} ${dmy(e.semana)}–${dmy(addDays(e.semana, 6))}` : dmy(e.dia));
const DOCS = 'application/pdf,.doc,.docx,.xls,.xlsx,.odt,.ods,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
async function entrenos(view, alive, id) {
  const C = X.C; view.innerHTML = loading();
  if (id) {
    // v18: la deportista ve el peso que le toca según el % y su mejor 1RM de cada ejercicio
    const [e, tipos, misRM] = await Promise.all([api().colGet('ctgnEntrenos', id).catch(() => null), bloquesTipos(),
      C.hasRole('ctgn') ? api().colList('ctgnRM', [['uid', '==', C.S.user.uid]], null, 2000).catch(() => []) : []]); if (!alive()) return;
    const mejor = {}; for (const r of misRM) mejor[r.ejercicio] = Math.max(mejor[r.ejercicio] || 0, r.rm || epley(r.kg, r.reps));
    if (!e) { view.innerHTML = notice(C.t('notFound')); return; }
    const ref = { col: 'ctgnEntrenos', id };
    const sem = e.periodo === 'semanal';
    if (sem) compsSemana(e.semana).then((x) => { const el = view.querySelector('#plan-comps'); if (el && alive()) el.innerHTML = x; });   // v27
    view.innerHTML = back(h('entrenos')) + `<h1>${sem ? '🗓️ ' + tx('Asteko plana', 'Plan semanal') : e.tipo === 'seco' ? '🏋️ ' + tx('Lehorrean', 'En seco') : '🏊 ' + tx('Uretan', 'En agua')}</h1>
      <p><b>${semTxt(e)}</b> · <span class="fine">${esc(e.autor)}</span>${C.isCTGNMgr() && sem ? ` · <a href="${h('publicar')}" data-edit-sem>✏️ ${tx('Aldatu', 'Modificar')}</a>` : ''}</p>
      <div class="actions dl-bar"><button class="btn small secondary" id="dl-pdf">⬇ ${tx('Deskargatu PDFa', 'Descargar PDF')}</button><button class="btn small secondary" id="dl-jpg">⬇ ${tx('Deskargatu JPGa', 'Descargar JPG')}</button>
        ${C.isCTGNMgr() ? `<button class="btn small secondary" id="ed-txt">✏️ ${tx('Testua aldatu', 'Modificar el texto')}</button><button class="btn small danger" id="del-ent">🗑️ ${tx('Ezabatu', 'Borrar')}</button>` : ''}</div>
      ${sem && sinNada(e.bloques).length ? `<section class="card">${planGrid(e.bloques, tipos, e.semana, false)}</section>` : ''}
      ${sem ? '<div id="plan-comps"></div>' : ''}
      ${e.tipo === 'seco' && (e.ejercicios || []).length ? `<section class="card">${e.ejercicios.map((x, i) => `<div class="ent-ex"><b>${esc(x.e)}</b>${seriesHtml(x, mejor)}${x.txt ? `<small>${esc(x.txt)}</small>` : ''}${x.foto ? galeria([{ ...x.foto, nombre: x.e }], { del: C.isCTGNMgr(), key: 'x' + i, small: true }) : ''}</div>`).join('')}</section>` : ''}
      ${e.texto ? `<section class="card"><p>${esc(e.texto).replace(/\n/g, '<br>')}</p></section>` : ''}
      ${(e.fotos || []).length ? `<section class="card"><h3>${tx('Argazkiak eta bideoak', 'Fotos y vídeos')}</h3>${galeria(e.fotos, { del: C.isCTGNMgr(), key: 'f' })}</section>` : ''}
      ${(e.docs || []).length ? `<section class="card"><h3>${tx('Dokumentuak', 'Documentos')}</h3>${(e.docs || []).map((f, i) => `<span class="media-item"><button class="btn small secondary" data-d="${i}">📄 ${esc(f.nombre.slice(0, 28))}</button>${C.isCTGNMgr() ? `<button class="link del-x" data-rd="${i}" title="${tx('Ezabatu', 'Borrar')}">✕</button>` : ''}</span>`).join('')}</section>` : ''}`;
    // v18: fotos y vídeos visibles directamente (miniaturas + visor); la ✕ solo para la gestión
    let quitarF = null;
    const bindFotos = () => { bindGaleria(view, e.fotos || [], ref, { key: 'f', onDel: quitarF ? (i) => quitarF('fotos', i) : null });
      (e.ejercicios || []).forEach((x, i) => { if (x.foto) bindGaleria(view, [{ ...x.foto, nombre: x.e }], ref, { key: 'x' + i, onDel: quitarF ? () => quitarF('ej', i) : null }); }); };
    view.querySelector('[data-edit-sem]')?.addEventListener('click', () => { C.S.pubP = 'semanal'; });
    view.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { const f = e.docs[+b.dataset.d]; openPrivate(f.id, ref, f.nombre); }; });
    // v15: descargar en PDF o JPG
    const nombre = `CTGN-${sem ? 'plan-' + e.semana : e.dia + '-' + e.tipo}`;
    view.querySelector('#dl-pdf').onclick = async () => { try { descargar(new Blob([await entrenoPdf(e, tipos)], { type: 'application/pdf' }), nombre + '.pdf'); } catch (err) { toastErr(err); } };
    view.querySelector('#dl-jpg').onclick = async () => { try { descargar(await entrenoJpg(e, tipos), nombre + '.jpg'); } catch (err) { toastErr(err); } };
    // v15: borrar (todo o archivos sueltos); los archivos van a la papelera de Drive
    if (C.isCTGNMgr()) {
      // v17: el texto (también el sacado de una foto) se puede corregir después de publicar
      view.querySelector('#ed-txt').onclick = () => {
        const m = modal(`<h3>✏️ ${tx('Testua aldatu', 'Modificar el texto')}</h3><form class="form" id="et"><textarea name="t" rows="12" maxlength="4000">${esc(e.texto || '')}</textarea>
          <div class="actions"><button class="btn" id="et-s">${tx('Gorde', 'Guardar')}</button><button type="button" class="btn secondary" data-close>${tx('Utzi', 'Cancelar')}</button></div></form>`);
        const fm = m.querySelector('#et'); const ss = saveState(fm, m.querySelector('#et-s'));
        fm.onsubmit = async (ev) => { ev.preventDefault(); ss.saving();
          try { await api().colUpdate('ctgnEntrenos', id, { texto: fm.t.value.trim() }); ss.saved(); m.remove(); C.toast(C.t('saved'), 'ok'); entrenos(view, alive, id); } catch (err) { ss.failed(); toastErr(err); } };
      };
      const papelera = (ids) => api().callScript('papelera', { ids: ids.filter(Boolean), ref }).catch((err) => console.warn('Papelera', err));
      view.querySelector('#del-ent').onclick = async () => {
        if (!(await confirmSheet({ titulo: e.periodo === 'semanal' ? tx('Asteko plana ezabatu', 'Borrar el plan semanal') : tx('Entrenamendua ezabatu', 'Borrar el entrenamiento'),
          borra: [tx('Testua, blokeak eta ariketak', 'El texto, los bloques y los ejercicios'), tx('Argazki, bideo eta dokumentu guztiak', 'Todas sus fotos, vídeos y documentos')] }))) return;
        try { await papelera([e.pdfId, ...(e.fotos || []).map((x) => x.id), ...(e.docs || []).map((x) => x.id), ...(e.ejercicios || []).map((x) => x.foto?.id)]);
          await api().colDel('ctgnEntrenos', id); C.toast(tx('Ezabatuta', 'Borrado'), 'ok'); location.hash = h('entrenos'); } catch (err) { toastErr(err); }
      };
      const quitar = async (campo, i) => {
        if (!(await confirmSheet({ titulo: tx('Fitxategia ezabatu', 'Borrar el archivo'), borra: [tx('Fitxategi hau', 'Este archivo')], conserva: [tx('Gainerako entrenamendua', 'El resto del entrenamiento')] }))) return;
        try {
          if (campo === 'ej') { const ej = e.ejercicios.map((x) => ({ ...x })); const fid = ej[i].foto?.id; ej[i].foto = null; await papelera([fid]); await api().colUpdate('ctgnEntrenos', id, { ejercicios: ej }); }
          else { const l = [...(e[campo] || [])]; const [x] = l.splice(i, 1); await papelera([x?.id]); await api().colUpdate('ctgnEntrenos', id, { [campo]: l }); }
          C.toast(tx('Ezabatuta', 'Borrado'), 'ok'); entrenos(view, alive, id);
        } catch (err) { toastErr(err); }
      };
      quitarF = quitar;
      view.querySelectorAll('[data-rd]').forEach((b) => { b.onclick = () => quitar('docs', +b.dataset.rd); });
    }
    bindFotos();
    return;
  }
  const st = (C.S.entF ||= { p: 'diario' });
  // v17: por temporada, con los filtros comunes (pestañas Diarios / Planes semanales + buscador)
  const list = await api().colList('ctgnEntrenos', [], ['dia', 'desc'], 3000).catch(() => []); if (!alive()) return;
  st.tab ||= st.p || 'diario';
  const draw = () => { const ls = list.filter((e) => (e.periodo || 'diario') === st.tab && enTemporada(st, e.dia || e.semana) && coincide(st, e.texto, e.autor, e.tipo));
  view.innerHTML = back(h('')) + `<h1>🏋️ ${tx('Entrenamenduak', 'Entrenamientos')}</h1>${C.isCTGNMgr() ? `<a class="btn" href="${h('publicar')}">＋ ${tx('Argitaratu', 'Publicar')}</a>` : ''}
    ${seasonBar(st)}${filtros({ st, tabs: [{ k: 'diario', label: tx('Egunekoak', 'Diarios') }, { k: 'semanal', label: tx('Asteko planak', 'Planes semanales') }] })}
    <div class="card">${ls.length ? ls.map((e) => `<a class="msg-row" href="${h('entrenos/' + e.id)}"><span class="msg-t"><span class="tipo-tag">${e.periodo === 'semanal' ? tx('Plana', 'Plan') : e.tipo === 'seco' ? tx('Lehorrean', 'Seco') : tx('Uretan', 'Agua')}</span><strong>${semTxt(e)}</strong><small>${esc(e.autor)}${e.tipo === 'seco' && (e.ejercicios || []).length ? ' · ' + e.ejercicios.length + ' ' + tx('ariketa', 'ejercicios') : ''}${(e.docs || []).length ? ' · 📄 ' + e.docs.length : ''}</small></span><span class="mi-go">›</span></a>`).join('') : `<p class="muted">${tx('Oraindik ez dago bat ere.', 'Todavía no hay ninguno.')}</p>`}</div>`;
  bindSeason(view, st, draw); bindFiltros(view, st, draw); };
  draw();
}
async function publicar(view, alive) {
  const C = X.C; const [ejs, tipos] = await Promise.all([ejercicios(), bloquesTipos()]); if (!alive()) return;
  const nuevaFila = () => ({ e: ejs[0], sr: [{ r: 10, p: null }, { r: 10, p: null }, { r: 10, p: null }], txt: '', foto: null });   // v27.13
  const rows = [nuevaFila()]; const docs = [];
  let tipo = 'seco'; let periodo = (C.S.pubP || 'diario'); let dia = isoDay();
  // v16: texto y fotos SEPARADOS por sección (plan semanal · diario seco · diario agua)
  const textos = {}; const fotosM = {}; const sk = () => (periodo === 'semanal' ? 'semanal' : 'diario-' + tipo);
  let bloques = []; let planId = null; let planSem = null; const planPrev = { fotos: [], docs: [] };
  const mediaBtns = (id, multi, video) => `<span class="foto-btns"><label class="btn small secondary file-btn">📷 ${tx('Kamera', 'Cámara')}<input type="file" id="${id}-c" accept="image/*" capture="environment" hidden></label>
    <label class="btn small secondary file-btn">🖼️ ${tx('Galeria', 'Galería')}<input type="file" id="${id}-g" accept="${video ? 'image/*,video/*' : 'image/*'}" ${multi ? 'multiple' : ''} hidden></label></span>`;
  /** Carga el plan ya publicado de esa semana (para modificarlo) */
  const cargarPlan = async () => {
    const sem = lunes(dia); if (planSem === sem) return; planSem = sem;
    const l = await api().colList('ctgnEntrenos', [['semana', '==', sem]]).catch(() => []);
    const p = l.find((x) => x.periodo === 'semanal');
    planId = p?.id || null; bloques = (p?.bloques || []).map((b) => ({ ...b })); textos.semanal = p ? p.texto || '' : (textos.semanal || '');
    planPrev.fotos = p?.fotos || []; planPrev.docs = p?.docs || [];
  };
  const draw = async () => {
    const semanal = periodo === 'semanal';
    if (semanal) await cargarPlan();
    const K = sk(); const fotos = (fotosM[K] ||= []);
    const ed = semanal ? planEditor(bloques, tipos, lunes(dia)) : null;
    view.innerHTML = back(h('')) + `<h1>📣 ${tx('Argitaratu entrenamendua', 'Publicar entrenamiento')}</h1>
      <div class="seg"><button data-pp="diario" class="${!semanal ? 'on' : ''}">📅 ${tx('Egunekoa', 'Diario')}</button><button data-pp="semanal" class="${semanal ? 'on' : ''}">🗓️ ${tx('Asteko plana', 'Plan semanal')}</button></div>
      ${!semanal ? `<div class="seg"><button data-t="seco" class="${tipo === 'seco' ? 'on' : ''}">🏋️ ${tx('Lehorrean', 'En seco')}</button><button data-t="agua" class="${tipo === 'agua' ? 'on' : ''}">🏊 ${tx('Uretan', 'En agua')}</button></div>` : ''}
      <form class="card form" id="pf">
        ${semanal ? `<div class="week-nav"><button type="button" class="link" id="wk-p">‹</button><b>${tx('Astea', 'Semana')} ${dmy(lunes(dia))} – ${dmy(addDays(lunes(dia), 6))}</b><button type="button" class="link" id="wk-n">›</button></div>
          ${planId ? `<p class="notice card">✏️ ${tx('Aste honetako plana dagoeneko argitaratuta dago: hemen alda dezakezu.', 'El plan de esta semana ya está publicado: aquí puedes modificarlo.')}</p>` : ''}
          <div id="plan-wrap">${ed.html()}</div>`
        : `<label>${tx('Entrenamenduaren eguna', 'Día del entrenamiento')}<input type="date" name="dia" value="${dia}"></label>`}
        ${tipo === 'seco' && !semanal ? `<div id="rows">${rows.map((r, i) => `<div class="ent-blk"><div class="ent-h"><select data-i="${i}" data-k="e">${ejs.map((e) => `<option ${r.e === e ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select><button type="button" class="link" data-rm="${i}" aria-label="✕">✕</button></div>
          <table class="ser-t"><thead><tr><th>${tx('Seriea', 'Serie')}</th><th>${tx('Errep.', 'Reps')}</th><th title="${tx('1RMaren ehunekoa (0-200)', 'Porcentaje del 1RM (0-200)')}">% RM</th><th></th></tr></thead><tbody>
          ${r.sr.map((z, j) => `<tr><td class="n">${j + 1}</td><td><input data-i="${i}" data-j="${j}" data-k="r" type="number" min="1" max="100" inputmode="numeric" value="${z.r ?? ''}"></td><td><span class="pc"><input data-i="${i}" data-j="${j}" data-k="p" type="number" min="0" max="200" step="1" inputmode="numeric" value="${z.p ?? ''}" placeholder="—"><small>%</small></span></td><td>${r.sr.length > 1 ? `<button type="button" class="link" data-rs="${i}-${j}" aria-label="✕">✕</button>` : ''}</td></tr>`).join('')}</tbody></table>
          <button type="button" class="btn small secondary" data-adds="${i}">＋ ${tx('Seriea (aurrekoa kopiatu)', 'Serie (copia la anterior)')}</button>
          <input class="ent-nota" data-i="${i}" data-k="txt" maxlength="120" placeholder="${tx('Oharra (aukerakoa)', 'Nota (opcional)')}" value="${esc(r.txt)}">
          <span class="ent-foto">${r.foto ? `📷 ${esc(r.foto.name.slice(0, 16))} <button type="button" class="link" data-rf="${i}">✕</button>` : mediaBtns('xf' + i, false, false)}</span></div>`).join('')}</div>
          <button type="button" class="btn small secondary" id="add">＋ ${tx('Ariketa', 'Ejercicio')}</button>` : ''}
        <label>${semanal ? tx('Asteko oharrak (aukerakoa)', 'Notas de la semana (opcional)') : tx('Testua (aukerakoa)', 'Texto (opcional)')}<textarea name="texto" rows="${semanal || tipo === 'seco' ? 3 : 6}" maxlength="4000">${esc(textos[K] || '')}</textarea></label>
        <label class="btn small secondary file-btn ocr-btn">📷 ${tx('Argazkia testura pasatu', 'Pasar foto a texto')}<input type="file" id="pf-ocr" accept="image/*" capture="environment" hidden></label>
        <p class="fine ocr-help">${tx('Atera orri idatziaren argazkia: aplikazioak irakurri eta goiko koadroan jartzen du. Berrikusi argitaratu aurretik.', 'Saca una foto de la hoja escrita: la app la lee y lo pone en el cuadro de arriba. Revísalo antes de publicar.')}</p>
        <p class="fine">${tx('Argazkiak eta bideoak (aukerakoa)', 'Fotos y vídeos (opcional)')}</p>${mediaBtns('pf', true, true)}
        <div class="att-list">${planPrev.fotos.length && semanal ? `<span class="att">📎 ${planPrev.fotos.length} ${tx('lehendik', 'ya publicadas')}</span>` : ''}${fotos.map((f, i) => `<span class="att">${f.type.startsWith('video/') ? '🎬' : '📷'} ${esc(f.name.slice(0, 18))} <button type="button" data-rph="${i}">✕</button></span>`).join('')}</div>
        ${semanal ? `<label class="btn small secondary file-btn">📄 ${tx('Dokumentuak (PDF, Word, Excel)', 'Documentos (PDF, Word, Excel)')}<input type="file" id="pf-d" accept="${DOCS}" multiple hidden></label>
          <div class="att-list">${planPrev.docs.length ? `<span class="att">📎 ${planPrev.docs.length} ${tx('lehendik', 'ya publicados')}</span>` : ''}${docs.map((f, i) => `<span class="att">📄 ${esc(f.name.slice(0, 22))} <button type="button" data-rd="${i}">✕</button></span>`).join('')}</div>` : ''}
        <p class="fine">${planId ? tx('Aldaketak gordetzean ez da berriro abisatzen.', 'Al guardar los cambios no se vuelve a avisar.') : tx('Kirolariei mugikorrean abisatuko zaie. PDF kopia bat jasoko duzu posta elektronikoz.', 'Se avisará al móvil a las y los deportistas. Recibirás una copia en PDF por correo.')}</p>
        <button class="btn" id="pf-b">${planId ? tx('Gorde aldaketak', 'Guardar cambios') : tx('Argitaratu', 'Publicar')}</button></form>`;
    const f = view.querySelector('#pf');
    const keep = () => { if (f.dia) dia = f.dia.value || dia; textos[K] = f.texto.value; };
    // v17: foto de la hoja del entrenamiento → texto (reconocimiento de texto de Google Drive, en el Apps Script)
    view.querySelector('#pf-ocr').onchange = async (ev) => {
      const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
      const lbl = view.querySelector('.ocr-btn'); const old = lbl.firstChild.textContent; lbl.firstChild.textContent = '⏳ ' + tx('Irakurtzen…', 'Leyendo…');
      try {
        const img = await prepareFile(file);
        const datos = await blobToBase64(img);
        const r = await api().callScript('ocr', { datos, mime: img.type || 'image/jpeg', idioma: X.C.S.lang });
        if (!r?.texto) X.C.toast(tx('Ez da testurik aurkitu argazkian.', 'No se ha encontrado texto en la foto.'), 'error');
        else { f.texto.value = (f.texto.value ? f.texto.value + '\n\n' : '') + r.texto; keep(); X.C.toast(tx('Testua jarrita. Berrikusi.', 'Texto puesto. Revísalo.'), 'ok'); }
      } catch (err) { X.C.toast(/Acción desconocida/.test(err.message || '') ? tx('Apps Script-eko web aplikazioa ez dago eguneratuta (1.6 urratsa).', 'La aplicación web de Apps Script no está actualizada (paso 1.6).') : (err.message || X.C.errMsg(err)), 'error'); }
      finally { lbl.firstChild.textContent = old; }
    };
    view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { keep(); tipo = b.dataset.t; draw(); }; });
    view.querySelectorAll('[data-pp]').forEach((b) => { b.onclick = () => { keep(); periodo = b.dataset.pp; C.S.pubP = periodo; draw(); }; });
    if (semanal) {
      ed.bind(view);
      view.querySelector('#wk-p').onclick = () => { keep(); dia = addDays(lunes(dia), -7); textos.semanal = ''; draw(); };
      view.querySelector('#wk-n').onclick = () => { keep(); dia = addDays(lunes(dia), 7); textos.semanal = ''; draw(); };
    }
    view.querySelectorAll('[data-k]').forEach((inp) => { inp.onchange = () => { const r = rows[+inp.dataset.i]; const k = inp.dataset.k;
      if (inp.dataset.j != null) { const z = r.sr[+inp.dataset.j]; if (k === 'p') { const v = inp.value === '' ? null : Math.max(0, Math.min(200, Math.round(+inp.value))); z.p = v; if (v != null) inp.value = v; } else z.r = Math.max(1, Math.round(+inp.value || 1)); return; }   // v27.13: por serie
      // v18: % del 1RM entre 0 y 200 (vacío = sin porcentaje)
      if (k === 'p') { const v = inp.value === '' ? null : Math.max(0, Math.min(200, Math.round(+inp.value))); r.p = v; if (v != null) inp.value = v; return; }
      r[k] = k === 's' || k === 'r' ? +inp.value : inp.value; }; });
    view.querySelectorAll('[data-adds]').forEach((b) => { b.onclick = () => { keep(); const sr = rows[+b.dataset.adds].sr; sr.push({ ...sr[sr.length - 1] }); draw(); }; });
    view.querySelectorAll('[data-rs]').forEach((b) => { b.onclick = () => { keep(); const [i, j] = b.dataset.rs.split('-').map(Number); if (rows[i].sr.length > 1) rows[i].sr.splice(j, 1); draw(); }; });
    view.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { keep(); rows.splice(+b.dataset.rm, 1); draw(); }; });
    view.querySelectorAll('[data-rf]').forEach((b) => { b.onclick = () => { keep(); rows[+b.dataset.rf].foto = null; draw(); }; });
    view.querySelectorAll('[data-rph]').forEach((b) => { b.onclick = () => { keep(); fotos.splice(+b.dataset.rph, 1); draw(); }; });
    view.querySelectorAll('[data-rd]').forEach((b) => { b.onclick = () => { keep(); docs.splice(+b.dataset.rd, 1); draw(); }; });
    view.querySelector('#add')?.addEventListener('click', () => { keep(); rows.push(nuevaFila()); draw(); });
    const addMedia = async (e) => { keep(); for (const x of e.target.files) { try { fotos.push(await prepareFile(x, { sinLimiteVideo: true })); } catch (err) { C.toast(err.message, 'error'); } } draw(); };
    view.querySelector('#pf-c').onchange = addMedia; view.querySelector('#pf-g').onchange = addMedia;
    rows.forEach((r, i) => { ['c', 'g'].forEach((k) => { const inp = view.querySelector(`#xf${i}-${k}`); if (inp) inp.onchange = async (e) => { keep(); try { if (e.target.files[0]) r.foto = await prepareFile(e.target.files[0]); } catch (err) { C.toast(err.message, 'error'); } draw(); }; }); });
    view.querySelector('#pf-d')?.addEventListener('change', (e) => { keep(); for (const x of e.target.files) { if (x.size > 20 * 1024 * 1024) C.toast(tx('Fitxategia handiegia da.', 'El archivo es demasiado grande.'), 'error'); else docs.push(x); } draw(); });
    f.onsubmit = async (e) => {
      e.preventDefault(); keep(); const btn = view.querySelector('#pf-b'); const texto = textos[K] || '';
      // v14: el texto es opcional; basta con cualquier contenido
      const algo = texto.trim() || fotos.length || docs.length || (semanal ? bloques.length || planPrev.fotos.length || planPrev.docs.length : tipo === 'seco' && rows.length);
      if (!algo) return C.toast(tx('Gehitu zerbait: blokeak, testua, argazkiak, bideoak edo dokumentuak.', 'Añade algo: bloques, texto, fotos, vídeos o documentos.'), 'error');
      btn.disabled = true; btn.textContent = tx('Igotzen…', 'Subiendo…');
      try {
        const autor = C.fullName(C.S.profile);
        const fs = semanal ? [...planPrev.fotos] : []; for (const ph of fotos) fs.push(await upload(ph, { tipo: 'ctgn' }));
        const ds = semanal ? [...planPrev.docs] : []; for (const d of docs) ds.push(await upload(d, { tipo: 'ctgn' }));
        const ejercicios = tipo === 'seco' && !semanal ? [] : null;
        if (ejercicios) for (const r of rows) ejercicios.push({ e: r.e, sr: r.sr.map((z) => ({ r: z.r, p: z.p ?? null })), s: r.sr.length, r: r.sr[0].r, ...(r.sr[0].p != null ? { p: r.sr[0].p } : {}), txt: r.txt, foto: r.foto ? await upload(r.foto, { tipo: 'ctgn' }) : null });
        const d = { tipo: semanal ? 'plan' : tipo, periodo, dia: semanal ? lunes(dia) : dia, semana: semanal ? lunes(dia) : '', autor, uid: C.S.user.uid, email: C.S.user.email,
          ejercicios: ejercicios || [], bloques: semanal ? bloques : [], texto: texto.trim(), fotos: fs, docs: ds };
        const pdf = await entrenoPdf(d, tipos); const up = await upload(new File([pdf], `CTGN-${d.dia}-${periodo}.pdf`, { type: 'application/pdf' }), { tipo: 'ctgn' });
        if (planId) await api().colUpdate('ctgnEntrenos', planId, { ...d, pdfId: up.id, editadoPor: autor });
        else await api().colAdd('ctgnEntrenos', { ...d, pdfId: up.id, avisado: false });
        C.S.entF = { p: periodo };
        C.toast(planId ? tx('Gordeta.', 'Guardado.') : tx('Argitaratuta.', 'Publicado.'), 'ok'); location.hash = h('entrenos');
      } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Argitaratu', 'Publicar'); }
    };
  };
  draw();
}
async function entrenoPdf(d, tipos = BLOQUES_BASE) {
  const { PDFDocument, StandardFonts, rgb } = await pdfLib(); const doc = await PDFDocument.create(); const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold);
  const sem = d.periodo === 'semanal'; const W = sem ? 841.89 : 595.28; const H = sem ? 595.28 : 841.89;
  let page = doc.addPage([W, H]); let y = H - 50; const M = 40;
  try { const logo = await doc.embedPng(await fetchBytes('logo-gif-completo.png')); page.drawImage(logo, { x: M, y: H - 72, width: 44 * logo.width / logo.height, height: 44 }); } catch {}
  const t = (s, x, size, f = F, c = rgb(0.1, 0.15, 0.2)) => { page.drawText(pdfSafe(s), { x, y, size, font: f, color: c }); };
  t('GITZ / CTGN', W - 230, 14, B, rgb(0.04, 0.5, 0.76)); y -= 16;
  t(sem ? 'Asteko plana / Plan semanal' : (d.tipo === 'seco' ? 'Lehorrean / En seco' : 'Uretan / En agua'), W - 230, 9); y -= 13;
  t(sem ? `${dmy(d.semana)} - ${dmy(addDays(d.semana, 6))}` : dmy(d.dia), W - 230, 9, B); y -= 13; t(d.autor, W - 230, 8, F, rgb(0.4, 0.45, 0.5)); y = H - 100;
  if (sem && sinNada(d.bloques).length) {
    // Cuadrícula: columnas = días, filas = mañana / tarde
    const cw = (W - 2 * M - 60) / 7; const hex = (c) => { const n = parseInt(String(c).slice(1), 16); return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
    const tp = (id) => tipos.find((x) => x.id === id) || { es: '?', c: '#888888' };
    DIAS_ES.forEach((dn, i) => t(`${DIAS_EU[i].slice(0, 3)} / ${dn.slice(0, 3)} ${Number(addDays(d.semana, i).slice(8))}`, M + 60 + i * cw + 4, 8, B));
    let yy = y - 14; const rowH = 150;
    for (const [f, eu, esn] of FRANJAS) {
      page.drawText(pdfSafe(`${eu} /`), { x: M, y: yy - 14, size: 8, font: B }); page.drawText(pdfSafe(esn), { x: M, y: yy - 25, size: 8, font: B });
      for (let i = 0; i < 7; i++) {
        page.drawRectangle({ x: M + 60 + i * cw, y: yy - rowH, width: cw - 4, height: rowH - 4, borderColor: rgb(0.85, 0.88, 0.92), borderWidth: 0.8 });
        let by = yy - 8;
        sinNada(d.bloques).filter((b) => b.d === i && b.f === f).sort((a, b) => (a.ini || '').localeCompare(b.ini || '')).forEach((b) => {
          const tt = tp(b.tipo); page.drawRectangle({ x: M + 62 + i * cw, y: by - 28, width: cw - 8, height: 26, color: hex(tt.c) });
          const fg = claroC(tt.c) ? rgb(0.15, 0.15, 0.15) : rgb(1, 1, 1);
          page.drawText(pdfSafe((tt.es || tt.n || '').slice(0, 16)), { x: M + 65 + i * cw, y: by - 13, size: 8, font: B, color: fg });
          if (b.ini) page.drawText(`${b.ini}-${b.fin}`, { x: M + 65 + i * cw, y: by - 24, size: 7.5, font: F, color: fg });
          by -= 30;
        });
      }
      yy -= rowH;
    }
    y = yy - 16;
  }
  const np = () => { if (y < 60) { page = doc.addPage([W, H]); y = H - 50; } };
  for (const x of d.ejercicios || []) { np(); t(`${x.e}`, M, 11, B); { const st = seriesTxt(x).replace(/×/g, 'x'); if (serIguales(serDe(x))) { t(st, 330, 10, B); y -= 14; } else { y -= 13; np(); t(st, M + 10, 9.5, B); y -= 13; } }   /* v27.13 */ if (x.txt) { t(x.txt, M + 10, 9); y -= 13; } if (x.foto) { t('Argazkia / Foto: app', M + 10, 8, F, rgb(0.4, 0.45, 0.5)); y -= 12; } y -= 4; }
  if (d.texto) for (const l of wrap(F, d.texto, 10, W - 2 * M)) { np(); t(l, M, 10); y -= 14; }
  if (d.docs?.length) { y -= 6; np(); t('Dokumentuak / Documentos:', M, 9, B); y -= 13; for (const f of d.docs) { np(); t('- ' + f.nombre, M + 8, 9); y -= 12; } }
  if (d.fotos?.length) { np(); t(`Argazkiak eta bideoak / Fotos y videos: ${d.fotos.length} (app)`, M, 9, F, rgb(0.4, 0.45, 0.5)); }
  return doc.save();
}

// ---------------------------------------------------------------------
//  v14 · PLAN SEMANAL INTERACTIVO (cuadrícula días × mañana/tarde)
//  Bloques: Agua (azul) · Gimnasio (rojo) · Nada (gris) · Competición (dorado)
//  + bloques nuevos del entrenador/a (config/bloquesCTGN). Cada bloque: tipo + inicio + fin.
// ---------------------------------------------------------------------
export const BLOQUES_BASE = [
  { id: 'agua', eu: 'Ura', es: 'Agua', c: '#0a7fc1' }, { id: 'gim', eu: 'Gimnasioa', es: 'Gimnasio', c: '#d9342b' },
  { id: 'comp', eu: 'Txapelketa', es: 'Competición', c: '#d4a017' },   // v15: sin «Nada» (hueco vacío = sin sesión)
];
const DIAS_EU = ['Astelehena', 'Asteartea', 'Asteazkena', 'Osteguna', 'Ostirala', 'Larunbata', 'Igandea'];
const DIAS_ES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const FRANJAS = [['m', 'Goiza', 'Mañana'], ['t', 'Arratsaldea', 'Tarde']];
const DEF_H = { m: ['07:00', '08:30'], t: ['17:30', '19:00'] };
async function bloquesTipos() { const d = await api().colGet('config', 'bloquesCTGN').catch(() => null); return [...BLOQUES_BASE, ...(d?.lista || [])]; }
const activos = (tipos) => tipos.filter((t) => !t.borrado);
const sinNada = (bl) => (bl || []).filter((b) => b.tipo !== 'nada');   // v15: los «Nada» antiguos = sin sesión
const claroC = (c) => { const n = parseInt(String(c).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170; };
const bNom = (t) => (es() ? t.es || t.n : t.eu || t.n || t.es);
const sumMin = (hh, m) => { const [h, mi] = hh.split(':').map(Number); const d = h * 60 + mi + m; return `${String(Math.floor(d / 60) % 24).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };
/** Cuadrícula del plan (solo lectura o editable) */
function planGrid(bloques, tipos, lunesIso, editable, hoyIso = isoDay()) {
  const tp = (id) => tipos.find((t) => t.id === id) || { es: '?', eu: '?', c: '#888' };
  let h = `<div class="plan-grid ${editable ? 'editar' : ''}"><div></div>${FRANJAS.map((f) => `<div class="pg-h">${es() ? f[2] : f[1]}</div>`).join('')}`;
  for (let d = 0; d < 7; d++) {
    const dia = addDays(lunesIso, d);
    h += `<div class="pg-day ${dia === hoyIso ? 'hoy' : ''}">${(es() ? DIAS_ES : DIAS_EU)[d].slice(0, 3)}<small>${Number(dia.slice(8))}</small></div>`;
    for (const [f] of FRANJAS) {
      const l = bloques.map((b, i) => ({ ...b, i })).filter((b) => b.tipo !== 'nada' && b.d === d && b.f === f).sort((a, b) => (a.ini || '').localeCompare(b.ini || ''));
      h += `<div class="pg-slot ${l.length ? '' : 'vacio'}" data-slot="${d}${f}">${l.map((b) => { const t = tp(b.tipo);
        return `<div class="pg-blk ${claroC(t.c) ? 'claro' : ''}" style="background:${t.c}" data-bi="${b.i}">${esc(bNom(t))}${b.ini ? `<small>${b.ini}–${b.fin}</small>` : ''}</div>`; }).join('')}</div>`;
    }
  }
  const usados = new Set(sinNada(bloques).map((b) => b.tipo));
  return h + `</div><p class="fine leyenda">${tipos.filter((t) => !t.borrado || usados.has(t.id)).map((t) => `<span class="lg" style="background:${t.c}"></span> ${esc(bNom(t))}`).join(' · ')} · <span class="lg rayas"></span> ${tx('Saiorik gabe', 'Sin sesión')}</p>`;
}
/** Editor: devuelve { html, bind(root, onChange) } sobre la lista `bloques` (se modifica en el sitio) */
/** v16: nombre del bloque en euskera y castellano (el primero que se escribe se copia al otro hasta que se cambie) */
const nombresBloque = (t) => `<div class="two"><label>${tx('Izena euskaraz', 'Nombre en euskera')}<input id="n-eu" maxlength="18" value="${esc(t?.eu || '')}" placeholder="Prepull, Fisio…"></label>
  <label>${tx('Izena gaztelaniaz', 'Nombre en castellano')}<input id="n-es" maxlength="18" value="${esc(t?.es || '')}" placeholder="Prepull, Fisio…"></label></div>
  <p class="fine">${tx('Ez da automatikoki itzultzen: idatzi duzun bezala geratzen da bi hizkuntzetan.', 'No se traduce automáticamente: se queda tal cual lo escribes en los dos idiomas.')}</p>`;
function bindNombres(m) {
  const a = m.querySelector('#n-eu'); const b = m.querySelector('#n-es'); let ta = !!a.value; let tb = !!b.value;
  a.oninput = () => { ta = true; if (!tb) b.value = a.value; }; b.oninput = () => { tb = true; if (!ta) a.value = b.value; };
  b.onchange = () => { tb = !!b.value; }; a.onchange = () => { ta = !!a.value; };
  return () => { const eu = a.value.trim() || b.value.trim(); const esn = b.value.trim() || a.value.trim(); return eu ? { eu, es: esn } : null; };
}
function planEditor(bloques, tipos, lunesIso) {
  let sel = null;
  const pal = () => `<div class="plan-paleta"><p class="fine">${tx('Arrastatu bloke bat hutsune batera · edo sakatu blokea eta gero hutsunea', 'Arrastra un bloque a un hueco · o tócalo y luego toca el hueco')}</p>
    <div class="plan-chips">${activos(tipos).map((t) => `<button type="button" class="plan-chip ${sel === t.id ? 'on' : ''} ${claroC(t.c) ? 'claro' : ''}" style="background:${t.c}" data-pt="${t.id}">${esc(bNom(t))}</button>`).join('')}
    <button type="button" class="plan-chip nuevo" data-pnew>＋ ${tx('Berria', 'Nuevo')}</button><button type="button" class="plan-chip nuevo" data-pman title="${tx('Nire blokeak', 'Mis bloques')}">⚙️</button></div></div>`;
  const html = () => `<div id="plan-box">${planGrid(bloques, tipos, lunesIso, true)}</div>${pal()}`;
  const bind = (root, onChange) => {
    const redraw = () => { root.querySelector('#plan-wrap').innerHTML = html(); wire(); onChange?.(); };
    const lugar = (k) => `${(es() ? DIAS_ES : DIAS_EU)[+k[0]]} · ${k[1] === 'm' ? tx('goiza', 'mañana') : tx('arratsaldea', 'tarde')}`;
    const hoja = (titulo, k, b, borrar, guardar) => {
      let t = b.tipo;
      const m = modal(`<h3>${titulo}</h3><p class="fine">${lugar(k)}</p>
        <div class="plan-tipos">${activos(tipos).map((x) => `<button type="button" data-tt="${x.id}" class="${x.id === t ? 'on' : ''} ${claroC(x.c) ? 'claro' : ''}" style="background:${x.c}">${esc(bNom(x))}</button>`).join('')}</div>
        <div class="two" id="ph"><label>${tx('Hasiera-ordua', 'Hora de inicio')}<input type="time" id="hi" value="${b.ini}"></label><label>${tx('Amaiera-ordua', 'Hora de final')}<input type="time" id="hf" value="${b.fin}"></label></div>
        <p class="alert-line" id="er"></p>
        <div class="actions"><button type="button" class="btn" id="ok">${tx('Gorde', 'Guardar')}</button>${borrar ? `<button type="button" class="btn danger" id="del">🗑️ ${tx('Ezabatu', 'Borrar')}</button>` : ''}<button type="button" class="btn secondary" data-close>${tx('Utzi', 'Cancelar')}</button></div>`);
      m.querySelectorAll('[data-tt]').forEach((x) => { x.onclick = () => { t = x.dataset.tt; m.querySelectorAll('[data-tt]').forEach((y) => y.classList.toggle('on', y === x)); }; });
      m.querySelector('#ok').onclick = () => {
        const a = m.querySelector('#hi').value; const f = m.querySelector('#hf').value;
        { if (!a || !f) { m.querySelector('#er').textContent = tx('Jarri hasiera- eta amaiera-ordua.', 'Pon la hora de inicio y la de final.'); return; }
          if (f <= a) { m.querySelector('#er').textContent = tx('Amaiera-orduak hasierakoaren ondoren izan behar du.', 'La hora de final tiene que ser después de la de inicio.'); return; } }
        guardar({ d: +k[0], f: k[1], tipo: t, ini: a, fin: f }); m.remove(); redraw();
      };
      m.querySelector('#del')?.addEventListener('click', () => { borrar(); m.remove(); redraw(); });
    };
    const nuevoEn = (k, tipo) => {
      const ya = bloques.filter((b) => b.d === +k[0] && b.f === k[1] && b.fin).map((b) => b.fin).sort().pop();
      const ini = ya || DEF_H[k[1]][0]; const fin = ya ? sumMin(ya, 60) : DEF_H[k[1]][1];
      hoja(tx('Bloke berria', 'Nuevo bloque'), k, { tipo, ini, fin }, null, (b) => { bloques.push(b); sel = null; });
    };
    const editar = (i) => { const b = bloques[i]; const k = `${b.d}${b.f}`;
      hoja(tx('Blokea aldatu', 'Cambiar bloque'), k, { tipo: b.tipo, ini: b.ini || DEF_H[b.f][0], fin: b.fin || DEF_H[b.f][1] }, () => bloques.splice(i, 1), (nb) => { bloques[i] = nb; }); };
    const crearTipo = () => {
      const cols = ['#7b4fb3', '#3cbcb4', '#e08a1e', '#2fb36b', '#e75480', '#5b6b7a', '#1b4f8a']; let c = cols[0];
      const m = modal(`<h3>${tx('Bloke berria sortu', 'Crear un bloque nuevo')}</h3><p class="fine">${tx('Hurrengo asteetarako gordeko da.', 'Quedará guardado para las siguientes semanas.')}</p>
        ${nombresBloque()}
        <div class="plan-colores">${cols.map((x, i) => `<button type="button" data-c="${x}" class="${i ? '' : 'on'}" style="background:${x}"></button>`).join('')}</div>
        <div class="actions"><button type="button" class="btn" id="ok">${tx('Sortu', 'Crear')}</button><button type="button" class="btn secondary" data-close>${tx('Utzi', 'Cancelar')}</button></div>`);
      m.querySelectorAll('[data-c]').forEach((x) => { x.onclick = () => { c = x.dataset.c; m.querySelectorAll('[data-c]').forEach((y) => y.classList.toggle('on', y === x)); }; });
      const nm = bindNombres(m);
      m.querySelector('#ok').onclick = async () => {
        // v16: sin traducción automática (p. ej. «Prepull» se queda igual); mismo nombre en los dos idiomas salvo que se cambie
        const n = nm(); if (!n) return;
        const t = { id: 'b' + Date.now().toString(36), eu: n.eu, es: n.es, c };
        try { const d = await api().colGet('config', 'bloquesCTGN').catch(() => null); await api().colSet('config', 'bloquesCTGN', { lista: [...(d?.lista || []), t] }, false); } catch (e) { toastErr(e); return; }
        tipos.push(t); sel = t.id; m.remove(); redraw(); X.C.toast(tx('Blokea sortuta: arrastatu hutsune batera', 'Bloque creado: arrástralo a un hueco'), 'ok');
      };
    };
    // v15: borrar los bloques creados por el entrenador/a (quedan marcados como borrados para los planes antiguos)
    // v17: el mismo editor de listas que motivos, ejercicios y carpetas (renombrar EU/ES, ocultar, añadir)
    const gestionarTipos = () => {
      const propios = tipos.filter((t) => !BLOQUES_BASE.find((b) => b.id === t.id)).map((t) => ({ id: t.id, eu: t.eu, es: t.es, c: t.c, oculto: !!t.borrado }));
      const m = editorLista({ titulo: tx('Nire blokeak', 'Mis bloques'), datos: { b: propios },
        nota: tx('Oinarrizkoak (Ura, Gimnasioa, Txapelketa) ezin dira aldatu.', 'Los de base (Agua, Gimnasio, Competición) no se cambian.'),
        nuevo: () => ({ c: '#7b4fb3' }),
        extra: (x, i) => `<label class="check">${tx('Kolorea', 'Color')} <input type="color" data-i="${i}" data-k="c" value="${esc(x.c || '#7b4fb3')}"></label>`,
        onSave: async (D) => {
          const lista = D.b.map((x) => ({ id: x.id, eu: x.eu, es: x.es, c: x.c, ...(x.oculto ? { borrado: true } : {}) }));
          await api().colSet('config', 'bloquesCTGN', { lista }, false);
          for (const x of lista) { const t = tipos.find((y) => y.id === x.id); if (t) Object.assign(t, x, { borrado: !!x.borrado }); else tipos.push(x); }
          if (sel && tipos.find((t) => t.id === sel)?.borrado) sel = null; m.remove(); redraw();
        } });
    };
    const wire = () => {
      const w = root.querySelector('#plan-wrap');
      w.querySelectorAll('.pg-slot').forEach((s) => { s.onclick = (e) => { if (e.target.closest('.pg-blk')) return; if (sel) nuevoEn(s.dataset.slot, sel); else X.C.toast(tx('Aukeratu lehenik bloke bat behean', 'Primero elige un bloque abajo')); }; });
      w.querySelectorAll('.pg-blk').forEach((b) => { b.onclick = () => editar(+b.dataset.bi); });
      w.querySelector('[data-pnew]').onclick = crearTipo;
      w.querySelector('[data-pman]')?.addEventListener('click', gestionarTipos);
      w.querySelectorAll('[data-pt]').forEach((c) => {
        // v16: la fila de bloques se desliza con el dedo (touch-action: pan-x); arrastrar = mover hacia la cuadrícula
        c.onpointerdown = (e) => {
          if (e.pointerType === 'mouse') e.preventDefault(); const id = c.dataset.pt; let g = null; let moved = false; const x0 = e.clientX; const y0 = e.clientY;
          const mv = (ev) => { if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; moved = true;
            if (!g) { g = c.cloneNode(true); g.classList.add('plan-ghost'); document.body.appendChild(g); } g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px';
            w.querySelectorAll('.pg-slot').forEach((s) => s.classList.remove('over')); document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.pg-slot')?.classList.add('over'); };
          const cancel = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); g?.remove(); w.querySelectorAll('.pg-slot').forEach((s) => s.classList.remove('over')); };
          const up = (ev) => { cancel();
            if (!moved) { sel = sel === id ? null : id; redraw(); if (sel) X.C.toast(tx('Orain sakatu hutsunea', 'Ahora toca el hueco')); return; }
            const s = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.pg-slot'); if (s) nuevoEn(s.dataset.slot, id); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
        };
      });
    };
    wire();
  };
  return { html, bind };
}

// ---------------------------------------------------------------------
//  v15 · Descargas (PDF / JPG)
// ---------------------------------------------------------------------
function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const canvasJpg = (cv) => new Promise((r) => cv.toBlob((b) => r(b), 'image/jpeg', 0.92));
function lineas(ctx, txt, w) { const out = []; for (const p of String(txt || '').split('\n')) { let l = ''; for (const w2 of p.split(/\s+/)) { const t = l ? l + ' ' + w2 : w2; if (ctx.measureText(t).width > w && l) { out.push(l); l = w2; } else l = t; } out.push(l); } return out; }
async function cabeceraJpg(ctx, W, titulo, sub) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, 4000);
  await new Promise((r) => { const im = new Image(); im.onload = () => { ctx.drawImage(im, 40, 24, 64 * im.width / im.height, 64); r(); }; im.onerror = r; im.src = 'logo-gif-completo.png'; });
  ctx.fillStyle = '#0a7fc1'; ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('GITZ / CTGN', W - 40, 52);
  ctx.fillStyle = '#0b2f5b'; ctx.font = '700 20px system-ui, sans-serif'; ctx.fillText(titulo, W - 40, 80); ctx.fillStyle = '#5f6b7a'; ctx.font = '16px system-ui, sans-serif'; ctx.fillText(sub, W - 40, 102);
  ctx.textAlign = 'left'; ctx.fillStyle = '#3cbcb4'; ctx.fillRect(40, 118, W - 80, 4);
}
async function entrenoJpg(e, tipos) {
  const sem = e.periodo === 'semanal'; const W = sem ? 1600 : 1200; const cv = document.createElement('canvas'); cv.width = W; cv.height = sem ? 1100 : 1700; const x = cv.getContext('2d');
  await cabeceraJpg(x, W, sem ? tx('Asteko plana', 'Plan semanal') : (e.tipo === 'seco' ? tx('Lehorrean', 'En seco') : tx('Uretan', 'En agua')), `${semTxt(e)} · ${e.autor || ''}`);
  let y = 150;
  if (sem) {
    const bl = sinNada(e.bloques); const tp = (id) => tipos.find((t) => t.id === id) || { es: '?', c: '#888888' };
    const cw = (W - 80 - 130) / 7; const rowH = 360;
    x.font = '700 17px system-ui, sans-serif'; x.fillStyle = '#0b2f5b';
    for (let i = 0; i < 7; i++) { const d = addDays(e.semana, i); x.fillText(`${(es() ? DIAS_ES : DIAS_EU)[i]} ${Number(d.slice(8))}`, 40 + 130 + i * cw + 8, y + 18); }
    y += 32;
    for (const [f, eu, esn] of FRANJAS) {
      x.fillStyle = '#0b2f5b'; x.font = '800 18px system-ui, sans-serif'; x.fillText(es() ? esn : eu, 40, y + 30);
      for (let i = 0; i < 7; i++) {
        const bx = 40 + 130 + i * cw; x.fillStyle = '#f4f7fa'; x.fillRect(bx + 2, y, cw - 6, rowH - 8);
        let by = y + 8;
        bl.filter((b) => b.d === i && b.f === f).sort((a, b) => (a.ini || '').localeCompare(b.ini || '')).forEach((b) => {
          const t = tp(b.tipo); x.fillStyle = t.c; x.fillRect(bx + 8, by, cw - 18, 64);
          x.fillStyle = claroC(t.c) ? '#2b2b2b' : '#fff'; x.font = '800 17px system-ui, sans-serif'; x.fillText(bNom(t).slice(0, 16), bx + 16, by + 26);
          x.font = '600 15px system-ui, sans-serif'; if (b.ini) x.fillText(`${b.ini}–${b.fin}`, bx + 16, by + 50); by += 72;
        });
        if (!bl.some((b) => b.d === i && b.f === f)) { x.fillStyle = '#9aa7b4'; x.font = 'italic 14px system-ui, sans-serif'; x.fillText(tx('Saiorik gabe', 'Sin sesión'), bx + 14, y + 30); }
      }
      y += rowH;
    }
  }
  x.fillStyle = '#14202e';
  for (const ej of e.ejercicios || []) { x.font = '700 24px system-ui, sans-serif'; x.fillText(ej.e, 40, y + 30); if (serIguales(serDe(ej))) { x.textAlign = 'right'; x.fillText(seriesTxt(ej), W - 40, y + 30); x.textAlign = 'left'; y += 40; } else { y += 40; x.font = '600 21px system-ui, sans-serif'; x.fillStyle = '#0a7fc1'; x.fillText(seriesTxt(ej), 60, y + 22); x.fillStyle = '#14202e'; y += 36; }   // v27.13
    if (ej.txt) { x.font = '18px system-ui, sans-serif'; x.fillStyle = '#5f6b7a'; x.fillText(ej.txt, 60, y + 10); x.fillStyle = '#14202e'; y += 32; } }
  if (e.texto) { x.font = '20px system-ui, sans-serif'; for (const l of lineas(x, e.texto, W - 80)) { x.fillText(l, 40, y + 30); y += 30; } y += 10; }
  if ((e.docs || []).length) { x.font = '700 18px system-ui, sans-serif'; x.fillText(tx('Dokumentuak:', 'Documentos:') + ' ' + e.docs.map((d) => d.nombre).join(', ').slice(0, 120), 40, y + 30); y += 34; }
  const out = document.createElement('canvas'); out.width = W; out.height = Math.min(cv.height, Math.max(sem ? 900 : 400, y + 40)); out.getContext('2d').drawImage(cv, 0, 0);
  return canvasJpg(out);
}

async function ejerciciosView(view, alive) {
  // v17: lista con el editor común (añadir, renombrar, ocultar). Los ocultos no se borran: los RM antiguos los mantienen.
  const C = X.C; const d = await api().colGet('config', 'ejerciciosCTGN').catch(() => null); if (!alive()) return;
  const lista = d?.lista?.length ? d.lista : EJ_BASE; const ocultos = d?.ocultos || [];
  view.innerHTML = back(h('')) + `<h1>📝 ${tx('Ariketak', 'Ejercicios')}</h1>
    <button class="btn secondary" id="ej-man">⚙️ ${tx('Ariketak kudeatu', 'Gestionar ejercicios')}</button>
    <section class="card">${lista.map((e) => `<div class="msg-row ${ocultos.includes(e) ? 'oculto' : ''}"><span class="msg-t"><strong>${esc(e)}</strong>${ocultos.includes(e) ? `<small>${tx('ezkutuan', 'oculto')}</small>` : ''}</span></div>`).join('')}</section>`;
  view.querySelector('#ej-man').onclick = () => {
    const m = editorLista({ titulo: tx('Ariketak', 'Ejercicios'), unNombre: true, datos: { e: lista.map((n) => ({ id: n, eu: n, es: n, oculto: ocultos.includes(n) })) },
      nota: tx('Izena aldatzen bada, lehengo RMek lehengo izena gordetzen dute.', 'Si cambias un nombre, los RM antiguos conservan el nombre anterior.'),
      onSave: async (D) => { await api().colSet('config', 'ejerciciosCTGN', { lista: D.e.map((x) => x.eu), ocultos: D.e.filter((x) => x.oculto).map((x) => x.eu) }, false); m.remove(); ejerciciosView(view, alive); } });
  };
}

// ---------------------------------------------------------------------
//  Gestión: deportistas, semáforo, alertas e informes
// ---------------------------------------------------------------------
/** Resumen de una persona en un periodo, comparado con la línea base de los 28 días anteriores */
export function resumen(list, desde, hasta) {
  const per = list.filter((x) => x.dia >= desde && x.dia <= hasta); const base = list.filter((x) => x.dia >= addDays(desde, -28) && x.dia < desde);
  const m = (l, k, f) => mean(l.map((x) => x[k]?.[f]).filter((v) => v != null));
  const mi = (l, f) => mean(l.map((x) => ini(x, f)).filter((v) => v != null));
  const ses = per.filter((x) => x.tipo !== 'descanso');
  const r = { sesiones: ses.length, preC: mi(per, 'c'), preA: mi(per, 'a'), postC: m(ses, 'post', 'c'), postA: m(ses, 'post', 'a'), esf: m(ses, 'post', 'e'), min: ses.reduce((s, x) => s + (x.post?.m || 0), 0), carga: ses.reduce((s, x) => s + (x.post?.carga || 0), 0), baseC: mi(base, 'c'), baseA: mi(base, 'a') };
  // v13: días por tipo (entrenamiento, competición, descanso, sin datos)
  const by = {}; for (const x of per) (by[x.dia] ||= []).push(x);
  r.dias = { entrenamiento: 0, competicion: 0, descanso: 0, sin: 0 };
  for (let d = desde; d <= hasta; d = addDays(d, 1)) r.dias[tipoDia(by[d] || [])]++;
  const d = (v, b) => (v == null || b == null ? 0 : v - b); const worst = Math.min(d(r.preC, r.baseC), d(r.preA, r.baseA));
  r.semaforo = !per.length ? 'gris' : worst < -1 ? 'rojo' : worst < -0.5 ? 'ambar' : 'verde';
  // Índice de carga aguda:crónica (7 días / media semanal de 28 días)
  const ag = list.filter((x) => x.dia > addDays(hasta, -7) && x.dia <= hasta).reduce((s, x) => s + (x.post?.carga || 0), 0);
  const cr = list.filter((x) => x.dia > addDays(hasta, -28) && x.dia <= hasta).reduce((s, x) => s + (x.post?.carga || 0), 0) / 4;
  r.acwr = cr ? ag / cr : null;
  const last7 = list.filter((x) => x.dia > addDays(hasta, -7) && x.dia <= hasta && ini(x, 'c')).sort((a, b) => a.dia.localeCompare(b.dia));
  const half = Math.floor(last7.length / 2); const trend = last7.length >= 4 ? mean(last7.slice(half).map((x) => ini(x, 'c'))) - mean(last7.slice(0, half).map((x) => ini(x, 'c'))) : 0;
  r.alertas = [];
  if (r.acwr && r.acwr > 1.3 && trend < 0) r.alertas.push(tx(`Karga-indizea ${r1(r.acwr)} eta nekea okertzen`, `Índice de carga ${r1(r.acwr)} y cansancio empeorando`));
  if (r.semaforo === 'rojo') r.alertas.push(tx('Ongizatea oinarri-lerroaren azpitik (−1 baino gehiago)', 'Bienestar por debajo de su línea base (más de −1)'));
  if (!per.length && hasta === isoDay()) r.alertas.push(tx('Gaur ez du ezer erregistratu', 'Hoy no ha registrado nada'));
  return r;
}
/** v16: si no se pueden leer los datos, se avisa (antes salían ceros) */
const errorBox = (err) => `<div class="card notice err-box">⚠️ <b>${tx('Ezin izan dira datuak irakurri.', 'No se han podido leer los datos.')}</b><p class="fine">${esc(X.C.errMsg(err) || err?.message || '')}</p><button class="btn small" onclick="location.reload()">${tx('Saiatu berriro', 'Reintentar')}</button></div>`;
const diaIc = (t) => `<span class="dia-mini" style="background:${t === 'sin' ? '' : TIPOS_DIA[t].c}" title="${esc(tdLab(t))}">${t === 'sin' ? '' : TIPOS_DIA[t].ic}</span>`;
const sem = (s) => `<span class="sem ${s}" title="${s}"></span>`;
async function deportistas(view, alive) {
  const C = X.C; view.innerHTML = loading();
  let ath; let bien;
  try { [ath, bien] = await Promise.all([api().colList('ctgnAtletas', [['activo', '==', true]]), api().colList('ctgnBienestar', [['dia', '>=', addDays(isoDay(), -35)]], null, 20000)]); }
  catch (err) { if (alive()) view.innerHTML = back(h('')) + errorBox(err); return; }
  if (!alive()) return;
  const today = isoDay();
  ath.sort((a, b) => a.nombre.localeCompare(b.nombre));
  view.innerHTML = back(h('')) + `<h1>🧑‍🤝‍🧑 ${tx('Kirolariak', 'Deportistas')} (${ath.length})</h1>
    <div class="card">${ath.length ? ath.map((a) => { const r = resumen(bien.filter((x) => x.uid === a.id), today, today);
      const td = Object.keys(r.dias).find((k) => r.dias[k]);
      return `<a class="msg-row" href="${h('deportistas/' + a.id)}">${sem(r.semaforo)}${diaIc(td)}<span class="msg-t"><strong>${esc(a.nombre)}</strong><small>${esc(a.club || '')}${r.alertas.length ? ' · ⚠️ ' + esc(r.alertas[0]) : ''}</small></span><span class="mi-go">›</span></a>`; }).join('') : `<p class="muted">${tx('Ez dago kirolaririk. GITZ rola onartzean agertzen dira.', 'No hay deportistas. Aparecen cuando se aprueba su rol CTGN.')}</p>`}</div>
    <p class="fine"><span class="sem verde"></span> ${tx('Ondo', 'Bien')} · <span class="sem ambar"></span> ${tx('−0,5 oinarritik', '−0,5 respecto a su base')} · <span class="sem rojo"></span> ${tx('−1 oinarritik', '−1 respecto a su base')} · <span class="sem gris"></span> ${tx('Daturik gabe', 'Sin datos')}</p>`;
}
async function ficha(view, alive, uid, sub) {
  const C = X.C; const base = h('deportistas/' + uid);
  if (sub === 'graficas') return graficas(view, alive, uid, base);
  if (sub === 'rm') return rmView(view, alive, uid, false, base);
  if (sub === 'ciclo') return ciclo(view, alive, uid, false, base);
  view.innerHTML = loading();
  const [a, bien] = await Promise.all([api().colGet('ctgnAtletas', uid), bienDe(uid).catch(() => [])]); if (!alive()) return;
  if (!a) { view.innerHTML = notice(C.t('notFound')); return; }
  const t = isoDay(); const rs = { d: resumen(bien, t, t), s: resumen(bien, addDays(t, -6), t), m: resumen(bien, addDays(t, -29), t) };
  view.innerHTML = back(h('deportistas')) + `<h1>${esc(a.nombre)}</h1><p class="fine">${esc(a.club || '')}${a.sexo ? ' · ' + (a.sexo === 'F' ? tx('Emakumea', 'Mujer') : tx('Gizona', 'Hombre')) : ''}</p>
    <section class="card">${[['d', tx('Gaur', 'Hoy')], ['s', tx('7 egun', '7 días')], ['m', tx('30 egun', '30 días')]].map(([k, l]) => { const r = rs[k];
      return `<div class="rep-row">${sem(r.semaforo)}<b>${l}</b><small>${r.sesiones} ${tx('saio', 'ses.')} · ${tx('nekea', 'cans.')} ${r1(r.preC)}→${r1(r.postC)} · ${tx('aldartea', 'ánimo')} ${r1(r.preA)}→${r1(r.postA)} · ${tx('esf.', 'esf.')} ${r1(r.esf)} · ${r.carga} UA${r.acwr ? ` · ACWR ${r1(r.acwr)}` : ''}</small></div>${r.alertas.map((x) => `<p class="alert-line">⚠️ ${esc(x)}</p>`).join('')}`; }).join('')}</section>
    <section class="card"><h3>📅 ${tx('Azken 30 egunak', 'Últimos 30 días')}</h3>${franja(bien, addDays(t, -29), t)}</section>
    <div class="mi-list">${card(base + '/graficas', '📈', tx('Grafikoak', 'Gráficas'), '')}${card(base + '/rm', '💪', 'RM', '')}${a.sexo === 'F' ? card(base + '/ciclo', '🌸', tx('Zikloa', 'Ciclo'), '') : ''}</div>`;
}
async function informes(view, alive) {
  // v17: mismo selector de periodo que las gráficas: Día · Semana (L-D) · Mes natural · Temporada, con ‹ ›
  const C = X.C; const st = (C.S.inf ||= { tipo: 'semanal', ref: isoDay() }); st.ref ||= isoDay();
  const PER = { diario: 'dia', semanal: 'sem', mensual: 'mes', anual: 'ano' };
  const [desde, fin] = rango(PER[st.tipo], st.ref); st.hasta = fin > isoDay() ? isoDay() : fin;
  view.innerHTML = loading();
  let ath; let bien; let ciclos = []; let rms = []; let ents = [];
  // v18: informes visuales → también RM, entrenamientos de seco y 90 días antes (línea base y ciclo)
  try { [ath, bien, ciclos, rms, ents] = await Promise.all([api().colList('ctgnAtletas', [['activo', '==', true]]), api().colList('ctgnBienestar', [['dia', '>=', addDays(desde, st.tipo === 'anual' ? -28 : -90)], ['dia', '<=', st.hasta]], null, 50000), api().colList('ctgnCiclo', [], null, 1000).catch(() => []),
    api().colList('ctgnRM', [], null, 20000).catch(() => []), api().colList('ctgnEntrenos', [['dia', '>=', desde], ['dia', '<=', fin]], null, 500).catch(() => [])]); }
  catch (err) { if (alive()) view.innerHTML = back(h('')) + errorBox(err); return; }
  if (!alive()) return;
  ath.sort((a, b) => a.nombre.localeCompare(b.nombre));
  const rows = ath.map((a) => { const r = resumen(bien.filter((x) => x.uid === a.id && x.dia <= st.hasta), desde, st.hasta);
    // v17: novedades del ciclo de las deportistas en el periodo (solo dentro de la app)
    if (a.sexo === 'F') { const cy = ciclos.find((x) => x.id === a.id); const nv = novedadesCiclo(cy?.dias || {}, desde, st.hasta); if (nv) r.ciclo = nv; }
    return { a, r }; });
  const N = { diario: tx('Egunekoa', 'Diario'), semanal: tx('Astekoa', 'Semanal'), mensual: tx('Hilekoa', 'Mensual'), anual: tx('Urtekoa', 'Anual') };
  view.innerHTML = back(h('')) + `<h1>📊 ${tx('Txostenak', 'Informes')}</h1>
    <div class="seg">${Object.keys(N).map((k) => `<button data-t="${k}" class="${st.tipo === k ? 'on' : ''}">${N[k]}</button>`).join('')}</div>
    ${perNav(PER[st.tipo], desde, fin)}
    <p class="fine">${tx('Oinarri-lerroa: aurreko 28 egunak', 'Línea base: los 28 días anteriores')}</p>
    ${informeVisual({ ath, bien: bien.filter((x) => x.dia <= st.hasta), ciclos, rms, entrenos: ents, tipo: st.tipo, desde, fin, tipoDia, cicloColores })}
    <h3 class="ir-h">${tx('Laburpena kirolariz kirolari', 'Resumen por deportista')}</h3>
    <div class="card table-wrap"><table class="t rep"><thead><tr><th></th><th>${tx('Kirolaria', 'Deportista')}</th><th>${tx('Saioak', 'Ses.')}</th><th>${tx('Nekea', 'Cans.')}</th><th>${tx('Aldartea', 'Ánimo')}</th><th>${tx('Esf.', 'Esf.')}</th><th>min</th><th>UA</th><th>ACWR</th><th title="${esc(tdLab('entrenamiento'))}">${TIPOS_DIA.entrenamiento.ic}</th><th title="${esc(tdLab('competicion'))}">${TIPOS_DIA.competicion.ic}</th><th title="${esc(tdLab('descanso'))}">${TIPOS_DIA.descanso.ic}</th><th title="${esc(tdLab('sin'))}">∅</th></tr></thead>
      <tbody>${rows.map(({ a, r }) => `<tr><td>${sem(r.semaforo)}</td><td><a href="${h('deportistas/' + a.id)}">${esc(a.nombre)}</a>${r.alertas.map((x) => `<div class="alert-line">⚠️ ${esc(x)}</div>`).join('')}${r.ciclo ? `<div class="cy-line">🌸 ${esc(r.ciclo)}</div>` : ''}</td><td>${r.sesiones}</td><td>${r1(r.preC)}→${r1(r.postC)}</td><td>${r1(r.preA)}→${r1(r.postA)}</td><td>${r1(r.esf)}</td><td>${r.min}</td><td>${r.carga}</td><td>${r.acwr ? r1(r.acwr) : '—'}</td><td class="cd e">${r.dias.entrenamiento}</td><td class="cd c">${r.dias.competicion}</td><td class="cd d">${r.dias.descanso}</td><td class="cd s">${r.dias.sin}</td></tr>`).join('')}</tbody></table></div>
    <p class="fine">${Object.keys(TIPOS_DIA).map((k) => `${k === 'sin' ? '∅' : TIPOS_DIA[k].ic} ${esc(tdLab(k))}`).join(' · ')} (${tx('egun kopurua', 'número de días')})</p>
    <div class="actions"><button class="btn secondary" id="i-pdf">📄 ${tx('Deskargatu PDFa', 'Descargar PDF')}</button><button class="btn secondary" id="i-jpg">🖼️ ${tx('Deskargatu JPGa', 'Descargar JPG')}</button></div>
    <p class="fine">${tx('Eskala 1-5 (5 = primeran). Semaforoa: aldea oinarritik −0,5 (horia) edo −1 (gorria). ACWR > 1,3 eta nekea okertzen = abisua.', 'Escala 1-5 (5 = de maravilla). Semáforo: diferencia con la base de −0,5 (ámbar) o −1 (rojo). ACWR > 1,3 con el cansancio empeorando = aviso.')}</p>`;
  view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { st.tipo = b.dataset.t; st.ref = isoDay(); informes(view, alive); }; });
  bindPerNav(view, PER[st.tipo], st, () => informes(view, alive));
  bindInformeVisual(view, { rms });
  view.querySelector('#i-pdf').onclick = async () => {
    const { PDFDocument, StandardFonts, rgb } = await pdfLib(); const doc = await PDFDocument.create(); const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold);
    let p = doc.addPage([841.89, 595.28]); let y = 550; const M = 36;
    const t = (s, x, size = 8, f = F, c = rgb(0.1, 0.15, 0.2)) => p.drawText(pdfSafe(s), { x, y, size, font: f, color: c });
    t(`GITZ / CTGN · ${N[st.tipo]} · ${dmy(desde)} - ${dmy(st.hasta)}`, M, 13, B, rgb(0.04, 0.5, 0.76)); y -= 26;
    // v19: primero las cifras clave y las gráficas (como en la app); después la tabla por deportista
    const btn = view.querySelector('#i-pdf'); btn.disabled = true;
    try { ({ page: p, y } = await graficasPdf(view, { doc, page: p, y, F, B, rgb, safe: pdfSafe, nueva: () => doc.addPage([841.89, 595.28]) })); } catch (e) { console.warn(e); } finally { btn.disabled = false; }
    p = doc.addPage([841.89, 595.28]); y = 550;
    t(tx('Laburpena kirolariz kirolari', 'Resumen por deportista'), M, 12, B, rgb(0.04, 0.18, 0.36)); y -= 22;
    const cols = [[M, 'Kirolaria / Deportista'], [230, 'Ses.'], [262, 'Nekea / Cans.'], [332, 'Aldartea / Animo'], [410, 'Esf.'], [442, 'min'], [480, 'UA'], [520, 'ACWR'], [562, 'Entr.'], [600, 'Txap./Comp.'], [660, 'Atsed./Desc.'], [722, 'Daturik gabe / Sin datos']];
    cols.forEach(([x, s]) => t(s, x, 7.5, B)); y -= 14;
    const SC = { verde: rgb(0.2, 0.7, 0.4), ambar: rgb(0.95, 0.7, 0.1), rojo: rgb(0.88, 0.27, 0.23), gris: rgb(0.6, 0.6, 0.6) };
    for (const { a, r } of rows) {
      if (y < 50) { p = doc.addPage([841.89, 595.28]); y = 550; }
      p.drawCircle({ x: M - 10, y: y + 3, size: 4, color: SC[r.semaforo] });
      t(a.nombre.slice(0, 34), M); t(String(r.sesiones), 230); t(`${r1(r.preC)} > ${r1(r.postC)}`, 262); t(`${r1(r.preA)} > ${r1(r.postA)}`, 332); t(r1(r.esf), 410); t(String(r.min), 442); t(String(r.carga), 480); t(r.acwr ? r1(r.acwr) : '-', 520);
      t(String(r.dias.entrenamiento), 566); t(String(r.dias.competicion), 610); t(String(r.dias.descanso), 670); t(String(r.dias.sin), 735); y -= 12;
      for (const al of r.alertas) { t('  ! ' + al, M + 10, 7.5, F, rgb(0.75, 0.2, 0.15)); y -= 11; }
      if (r.ciclo) { t('  ' + tx('Zikloa', 'Ciclo') + ': ' + r.ciclo, M + 10, 7.5, F, rgb(0.7, 0.25, 0.45)); y -= 11; }
    }
    const bytes = await doc.save(); descargar(new Blob([bytes], { type: 'application/pdf' }), `CTGN-${st.tipo}-${st.hasta}.pdf`);
  };
  // v15: el informe como imagen
  view.querySelector('#i-jpg').onclick = async () => {
    const W = 1500; const cv = document.createElement('canvas'); cv.width = W; cv.height = 220 + rows.length * 70 + 120; const x = cv.getContext('2d');
    await cabeceraJpg(x, W, `${N[st.tipo]} · ${dmy(desde)} – ${dmy(st.hasta)}`, tx('Oinarri-lerroa: aurreko 28 egunak', 'Línea base: los 28 días anteriores'));
    const cols = [[80, tx('Kirolaria', 'Deportista')], [420, tx('Saioak', 'Ses.')], [500, tx('Nekea', 'Cansancio')], [640, tx('Aldartea', 'Ánimo')], [780, tx('Esf.', 'Esf.')], [850, 'min'], [930, 'UA'], [1010, 'ACWR'],
      [1100, TIPOS_DIA.entrenamiento.ic], [1190, TIPOS_DIA.competicion.ic], [1280, TIPOS_DIA.descanso.ic], [1370, '∅']];
    let y = 170; x.font = '700 18px system-ui, sans-serif'; x.fillStyle = '#5f6b7a'; cols.forEach(([cx, t]) => x.fillText(t, cx, y));
    const SC = { verde: '#2fb36b', ambar: '#f2b316', rojo: '#e0453a', gris: '#c3ccd5' };
    y += 20;
    rows.forEach(({ a, r }, i) => {
      if (i % 2 === 0) { x.fillStyle = '#f4f7fa'; x.fillRect(40, y, W - 80, 66); }
      x.fillStyle = SC[r.semaforo]; x.beginPath(); x.arc(58, y + 26, 10, 0, 7); x.fill();
      x.fillStyle = '#14202e'; x.font = '700 20px system-ui, sans-serif'; x.fillText(a.nombre.slice(0, 26), 80, y + 33);
      x.font = '20px system-ui, sans-serif';
      [[420, r.sesiones], [500, `${r1(r.preC)} → ${r1(r.postC)}`], [640, `${r1(r.preA)} → ${r1(r.postA)}`], [780, r1(r.esf)], [850, r.min], [930, r.carga], [1010, r.acwr ? r1(r.acwr) : '—']].forEach(([cx, v]) => x.fillText(String(v), cx, y + 33));
      [[1100, 'entrenamiento', '#0a7fc1'], [1190, 'competicion', '#a77c00'], [1280, 'descanso', '#2e7d32'], [1370, 'sin', '#7a8794']].forEach(([cx, k, c]) => { x.fillStyle = c; x.font = '800 20px system-ui, sans-serif'; x.fillText(String(r.dias[k]), cx + 6, y + 33); });
      if (r.alertas.length) { x.fillStyle = '#a12a1d'; x.font = '15px system-ui, sans-serif'; x.fillText('⚠ ' + r.alertas.join(' · ').slice(0, 120), 80, y + 56); }
      y += 70;
    });
    x.fillStyle = '#5f6b7a'; x.font = '15px system-ui, sans-serif'; x.fillText(tx('Eskala 1-5 (5 = primeran) · egun motak: entrenamendua, txapelketa, atsedena, daturik gabe', 'Escala 1-5 (5 = de maravilla) · días: entrenamiento, competición, descanso, sin datos'), 40, y + 40);
    descargar(await canvasJpg(cv), `CTGN-${st.tipo}-${st.hasta}.jpg`);
  };
}

// ---------------------------------------------------------------------
//  v23 (ítem 89): plan semanal del CTGN, solo lectura (casilla «Ver plan semanal CTGN»)
//  Nada de bienestar, ciclo, RM, informes ni entrenamientos diarios.
// ---------------------------------------------------------------------
async function planSoloLectura(view, alive) {
  const C = X.C; const st = (C.S.planRO ||= { lunes: (() => { const t = isoDay(); const d = new Date(t + 'T12:00:00'); return addDays(t, -((d.getDay() + 6) % 7)); })() });
  view.innerHTML = loading();
  const [ls, tipos] = await Promise.all([api().colList('ctgnEntrenos', [['periodo', '==', 'semanal']], null, 500).catch(() => []), bloquesTipos()]);
  if (!alive()) return;
  const e = ls.filter((x) => x.semana === st.lunes).sort((a, b) => (b.fecha || 0) - (a.fecha || 0))[0];
  if (e) compsSemana(e.semana).then((x) => { const el = view.querySelector('#plan-comps'); if (el && alive()) el.innerHTML = x; });   // v27
  view.innerHTML = back(C.href('home', C.S.lang)) + `<h1>🗓️ ${tx('GITZeko asteko plana', 'Plan semanal del CTGN')}</h1>
    <p><span class="chip on">${tx('Irakurtzeko bakarrik', 'Solo lectura')}</span></p>
    <div class="cal-nav"><button class="link" id="pw-p" aria-label="‹">‹</button><b>${tx('Astea', 'Semana')} ${dmy(st.lunes)}–${dmy(addDays(st.lunes, 6))}</b><button class="link" id="pw-n" aria-label="›">›</button></div>
    ${e ? `${sinNada(e.bloques).length ? `<section class="card">${planGrid(e.bloques, tipos, e.semana, false)}</section>` : ''}<div id="plan-comps"></div>
      ${e.texto ? `<section class="card"><p>${esc(e.texto).replace(/\n/g, '<br>')}</p></section>` : ''}
      ${(e.fotos || []).length || (e.docs || []).length ? `<p class="fine">${tx('Plan honek fitxategiak ditu; GITZeko taldeak bakarrik ikusten ditu.', 'Este plan tiene archivos adjuntos; solo los ve el equipo del CTGN.')}</p>` : ''}`
      : `<p class="muted">${tx('Aste honetarako ez dago planik argitaratuta.', 'No hay plan publicado para esta semana.')}</p>`}`;
  view.querySelector('#pw-p').onclick = () => { st.lunes = addDays(st.lunes, -7); planSoloLectura(view, alive); };
  view.querySelector('#pw-n').onclick = () => { st.lunes = addDays(st.lunes, 7); planSoloLectura(view, alive); };
}
