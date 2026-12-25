// =====================================================================
//  v12 · SOLICITUDES A LA FEDERACIÓN («casos») — v17: para TODOS los roles
//  · Conversación con varios mensajes: texto, audio (3 min), fotos, vídeo
//    (1 min) y documentos PDF/Excel/Word.
//  · Motivos: Sedes y horarios · Licencias · Certificados · Competición
//    (Reclamación / Solicitud, antes o después de la competición, elegida del calendario).
//  · Estados: pendiente → resuelta → cerrada (una cerrada no se reabre).
//  · Todas las cuentas del mismo club (club y técnicos/as) ven sus casos.
//  · Avisos (los envía el Apps Script): móvil + correo a los dos lados.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, compsCalendario, compName, es, confirmSheet, editorLista, seasonBar, bindSeason, enTemporada, filtros, bindFiltros, coincide } from './ext-common.js';
import { upload, openPrivate, fileIcon, galeria, bindGaleria, isMedia, borrarPropioBtn, bindBorrarPropio } from './gestiones.js';
import { composer } from './mensaje.js';
import { WP_CAL } from './waterpolo.js';

/** v23: competiciones de la temporada de TODOS los calendarios publicados, agrupadas por disciplina */
async function compsTodas() {
  const nat = (await compsCalendario()).map((c) => ({ ...c, disc: 'nat' }));
  const wp = WP_CAL.map((j) => ({ id: 'wp-j' + j.jornada, inicio: j.sabado, fin: j.domingo, disc: 'wp',
    nombre: `Eskola Liga · ${j.jornada}. jardunaldia`, nombre_es: `Liga escolar · jornada ${j.jornada}` }));
  return [{ k: 'nat', eu: 'Igeriketa', es: 'Natación', l: nat }, { k: 'wp', eu: 'Waterpoloa', es: 'Waterpolo', l: wp }].filter((g) => g.l.length);
}

// v16: motivos editables por la federación (config/motivosCasos). «comp» = pide la competición del calendario.
// v17: «Solicitudes» para TODOS los roles (sustituye a «Comunicaciones con la federación»).
//      Cada persona elige como qué actúa; las «como club» las ve todo el club, el resto solo quien las envía.
const GEN = () => [
  { id: 'pregunta', eu: 'Galdera', es: 'Pregunta' }, { id: 'duda', eu: 'Zalantza', es: 'Duda' }, { id: 'consulta', eu: 'Kontsulta', es: 'Consulta' },
  { id: 'sugerencia', eu: 'Iradokizuna', es: 'Sugerencia' }, { id: 'reclamacion', eu: 'Erreklamazioa', es: 'Reclamación' },
];
// v23 (ítem 94): una sola lista para clubes y técnicos/as; la competición se pregunta con cualquier motivo
const CLUBTEC = () => [
  { id: 'sedes', eu: 'Egoitzak eta ordutegiak', es: 'Sedes y horarios' },
  { id: 'licencias', eu: 'Lizentziak', es: 'Licencias' },
  { id: 'certificados', eu: 'Ziurtagiriak', es: 'Certificados' },
  { id: 'competiciones', eu: 'Txapelketak', es: 'Competiciones' },
  { id: 'promesa', eu: 'Kirolari promesak', es: 'Deportistas promesa' },
  { id: 'comite', eu: 'Batzorde teknikoa', es: 'Comité técnico' },
  { id: 'deportistas', eu: 'Kirolariak', es: 'Deportistas' },
  { id: 'aspectos', eu: 'Alderdi teknikoak', es: 'Aspectos técnicos' },
  { id: 'seleccion', eu: 'Gipuzkoako selekzioa', es: 'Selección guipuzcoana' },
  { id: 'tecnificacion', eu: 'Teknifikazioa', es: 'Tecnificación' },
  { id: 'ctgn', eu: 'GITZ', es: 'CTGN' },
];
const MOTIVOS_BASE = {
  clubtec: CLUBTEC(),
  // v20: entidades externas: cesión de material (abre la solicitud de material) y contratación de servicios
  externo: [
    { id: 'cesion', eu: 'Materialaren lagapena', es: 'Cesión de material', cesion: true },
    { id: 'servicios', eu: 'Zerbitzuen kontratazioa', es: 'Contratación de servicios', servicio: true },
  ],
  juez: GEN(), directivo: GEN(), ctgn: GEN(), tecnicoCTGN: GEN(), usuario: GEN(),
};
const GRUPOS = ['club', 'externo', 'tecnico', 'juez', 'directivo', 'ctgn', 'tecnicoCTGN', 'usuario'];
const GRUPOS_MOT = ['clubtec', 'externo', 'juez', 'directivo', 'ctgn', 'tecnicoCTGN', 'usuario'];   // v23: club y técnico/a comparten lista
const grupoMot = (g) => (g === 'club' || g === 'tecnico' ? 'clubtec' : g);
// v23: antiguos (para mostrar solicitudes de antes)
const ANTIGUOS = [{ id: 'competicion', eu: 'Txapelketa', es: 'Competición' }];
const COMO = {
  club: { eu: 'Klub gisa', es: 'Como club', ic: '🏢', g: { eu: 'Klubak', es: 'Clubes' } },
  externo: { eu: 'Kanpoko erakunde gisa', es: 'Como entidad externa', ic: '🤝', g: { eu: 'Kanpoko erakundeak', es: 'Entidades externas' } },
  tecnico: { eu: 'Teknikari gisa', es: 'Como técnico/a', ic: '🧑‍🏫', g: { eu: 'Teknikariak', es: 'Técnicos/as' } },
  juez: { eu: 'Epaile gisa', es: 'Como estamento arbitral', ic: '⚖️', g: { eu: 'Epaileak', es: 'Arbitral' } },
  directivo: { eu: 'Zuzendaritzako kide gisa', es: 'Como directivo/a', ic: '👔', g: { eu: 'Zuzendaritza', es: 'Directivos/as' } },
  ctgn: { eu: 'GITZeko kirolari gisa', es: 'Como deportista CTGN', ic: '🏅', g: { eu: 'GITZ', es: 'CTGN' } },
  tecnicoCTGN: { eu: 'GITZeko teknikari gisa', es: 'Como técnico/a CTGN', ic: '🏋️', g: { eu: 'GITZeko teknikariak', es: 'Técnicos/as CTGN' } },
  usuario: { eu: 'Erabiltzaile gisa', es: 'Como persona usuaria', ic: '👤', g: { eu: 'Erabiltzaileak', es: 'Personas usuarias' } },
};
let MOT = null;
async function motivos(force) {
  if (MOT && !force) return MOT;
  const d = await X.C.api.colGet('config', 'motivosCasos').catch(() => null);
  MOT = {}; for (const g of GRUPOS_MOT) MOT[g] = d?.[g]?.length ? d[g] : MOTIVOS_BASE[g];
  MOT.club = MOT.tecnico = MOT.clubtec;
  return MOT;
}
const allMot = () => [...GRUPOS_MOT.flatMap((g) => (MOT?.[g] || MOTIVOS_BASE[g])), ...ANTIGUOS];
const motDe = (id) => allMot().find((m) => m.id === id);
/** Como qué puede actuar esta persona */
function comoOpts() {
  const C = X.C; const P = C.S.profile; const out = [];
  if ((C.hasRole('club') || C.hasRole('tecnico')) && P.clubId) out.push('club');
  for (const r of ['externo', 'tecnico', 'juez', 'directivo', 'tecnicoCTGN']) if (C.hasRole(r)) out.push(r);   // v20: + entidad externa   // v19: sin «como deportista CTGN»
  if (!out.length && !C.hasRole('ctgn')) out.push('usuario');   // v19: deportistas CTGN no escriben a la federación
  return out;
}
const SUB = {
  'recl-pre': { eu: 'Erreklamazioa · txapelketa aurretik', es: 'Reclamación · antes de la competición' },
  'recl-post': { eu: 'Erreklamazioa · txapelketa ondoren', es: 'Reclamación · después de la competición' },
  'sol-pre': { eu: 'Eskaera · txapelketa aurretik', es: 'Solicitud · antes de la competición' },
  'sol-post': { eu: 'Eskaera · txapelketa ondoren', es: 'Solicitud · después de la competición' },
};
const EST = { pendiente: { eu: 'Zain', es: 'Pendiente' }, resuelta: { eu: 'Ebatzita', es: 'Resuelta' }, cerrada: { eu: 'Itxita', es: 'Cerrada' } };
const lab = (o) => o?.[X.C.S.lang] || '';
const pill = (c) => `<span class="st-pill ${c.estado === 'pendiente' ? 'wait' : c.estado === 'resuelta' ? 'ok' : 'off'}">${esc(lab(EST[c.estado]))}</span>`;
const h = (x) => X.C.href('casos', X.C.S.lang, x);
const motivoTxt = (c) => (c.motivoTxt?.[X.C.S.lang] || lab(motDe(c.motivo)) || c.motivo) + (c.sub ? ' · ' + lab(SUB[c.sub]) : '');

export async function viewCasos(view, alive, extra) {
  const C = X.C; const staff = C.isStaff();
  const parts = String(extra || '').split('/').filter(Boolean);
  if (!C.S.user) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  await motivos();
  if (!staff && !comoOpts().length) { view.innerHTML = notice('🔒 ' + tx('Atal hau ez dago erabilgarri zure rolarentzat.', 'Este apartado no está disponible para tu rol.')); return; }
  if (parts[0] === 'nueva' && !staff) return newCaso(view, null);
  if (parts[0] === 'nueva') return newCaso(view, null);
  if (parts[0] && parts[0] !== 'federacion') return casoDetail(view, alive, parts[0]);
  if (staff) return listFed(view, alive, parts[1] || '');
  return listMias(view, alive);
}

/** Mis solicitudes (por temporada), con pestañas por «como» si hay varias, y el historial de comunicaciones antiguas */
async function listMias(view, alive) {
  const C = X.C; const P = C.S.profile; const uid = C.S.user.uid;
  const ops = comoOpts();
  const st = (C.S.casosC ||= { como: ops[0], tab: 'pendiente', q: '' }); if (!ops.includes(st.como)) st.como = ops[0];
  const zonas = ['club', 'externo', 'tecnico', 'juez', 'directivo'].filter((r) => C.hasRole(r));
  const bk = back(zonas.length ? C.href('intranet', C.S.lang, `zona/${st.como === 'club' && C.hasRole('club') ? 'club' : zonas.includes(st.como) ? st.como : zonas[0]}/gestiones`) : st.como === 'ctgn' ? C.href('ctgn', C.S.lang) : C.href('home', C.S.lang));
  view.innerHTML = bk + `<h1>🗂️ ${tx('Eskaerak federazioari', 'Solicitudes a la federación')}</h1>${loading()}`;
  let list = []; let viejas = [];
  try {
    [list, viejas] = await Promise.all([
      st.como === 'club' ? C.api.colList('casos', [['clubId', '==', P.clubId], ['como', '==', 'club']]) : C.api.colList('casos', [['uid', '==', uid], ['como', '==', st.como]]),
      C.api.listMyConsultas(uid).catch(() => []),
    ]);
  } catch (e) { toastErr(e); }
  if (!alive()) return;
  const draw = () => {
    const delTemp = list.filter((c) => enTemporada(st, c.fecha || c.mensajes?.[0]?.fecha));
    const ls = delTemp.filter((c) => c.estado === st.tab && coincide(st, c.asunto, motivoTxt(c), c.autorNombre)).sort((a, b) => (b.ultimo || b.fecha || 0) - (a.ultimo || a.fecha || 0));
    const hist = viejas.filter((c) => enTemporada(st, c.fecha)).sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
    view.innerHTML = bk + `<h1>🗂️ ${tx('Eskaerak federazioari', 'Solicitudes a la federación')}</h1>
      ${ops.length > 1 ? `<div class="seg seg-wrap">${ops.map((k) => `<button data-como="${k}" class="${st.como === k ? 'on' : ''}">${COMO[k].ic} ${esc(lab(COMO[k]))}</button>`).join('')}</div>` : ''}
      <p class="fine">${st.como === 'club' ? `🏢 ${esc(P.club)} · ${tx('Klubeko kontu guztiek ikusten dituzte.', 'Las ven todas las cuentas del club.')}` : `🔒 ${tx('Zuk eta federazioak bakarrik ikusten dituzue.', 'Solo las ves tú y la federación.')}`}</p>
      <a class="btn" href="${h('nueva')}">＋ ${tx('Eskaera berria', 'Nueva solicitud')}</a>
      ${seasonBar(st)}
      ${filtros({ st, tabs: Object.keys(EST).map((e) => ({ k: e, label: lab(EST[e]), n: delTemp.filter((c) => c.estado === e).length })) })}
      <div class="card">${ls.length ? ls.map(row).join('') : `<p class="muted">${tx('Ez dago eskaerarik.', 'No hay solicitudes.')}</p>`}</div>
      ${hist.length ? `<details class="card hist"><summary>📜 ${tx('Lehengo komunikazioak (historia)', 'Comunicaciones anteriores (historial)')} (${hist.length})</summary>
        ${hist.map((c) => `<a class="msg-row" href="${X.C.href('consultas', C.S.lang, c.id)}"><span class="msg-t"><span class="tipo-tag">${esc(lab(motDe(c.tipo) || { eu: c.tipo, es: c.tipo }))}</span><span>${esc((c.texto || '📎').slice(0, 80))}</span><small>${C.fmtDate(c.fecha)}</small></span>
          <span class="st-pill ${c.estado === 'respondida' ? 'ok' : 'wait'}">${c.estado === 'respondida' ? tx('Erantzunda', 'Respondida') : tx('Bidalita', 'Enviada')}</span></a>`).join('')}</details>` : ''}`;
    view.querySelectorAll('[data-como]').forEach((b) => { b.onclick = () => { st.como = b.dataset.como; listMias(view, alive); }; });
    bindSeason(view, st, draw); bindFiltros(view, st, draw);
  };
  draw();
}
const row = (c) => `<a class="msg-row ${c.leidoClub === false && !X.C.isStaff() ? 'unread' : ''}" href="${h(c.id)}"><span class="msg-t"><span class="tipo-tag">${(COMO[c.como || 'club'] || COMO.usuario).ic} ${esc(motivoTxt(c))}</span><strong>${esc(c.asunto || '—')}</strong>
  <small>${X.C.isStaff() ? esc((c.como || 'club') === 'club' ? c.club : lab(COMO[c.como]?.g) + (c.club && c.como === 'tecnico' ? ' · ' + c.club : '')) + ' · ' : ''}${esc(c.autorNombre || '')} · ${X.C.fmtDate(c.ultimo || c.fecha)} · 💬 ${(c.mensajes || []).length}</small></span>${pill(c)}</a>`;

async function listFed(view, alive, grupo) {
  const C = X.C; const st = (C.S.casosF ||= { tab: 'pendiente', q: '', chip: '' });
  if (grupo) st.chip = grupo;
  view.innerHTML = loading();
  let list = []; try { list = await C.api.colList('casos', []); } catch (e) { view.innerHTML = notice(C.errMsg(e)); return; }
  if (!alive()) return;
  const draw = () => {
    const delTemp = list.filter((c) => enTemporada(st, c.fecha || c.mensajes?.[0]?.fecha) && (!st.chip || (c.como || 'club') === st.chip));
    const ls = delTemp.filter((c) => c.estado === st.tab && coincide(st, c.asunto, c.club, c.autorNombre, motivoTxt(c))).sort((a, b) => (b.ultimo || b.fecha || 0) - (a.ultimo || a.fecha || 0));
    view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>🗂️ ${tx('Eskaerak', 'Solicitudes')}</h1>
      <div class="actions"><button class="btn small secondary" id="mot-man">⚙️ ${tx('Arrazoiak kudeatu', 'Gestionar motivos')}</button>
        <a class="btn small secondary" href="${C.href('consultas', C.S.lang, 'recibidas')}">📜 ${tx('Lehengo komunikazioak', 'Comunicaciones anteriores')}</a></div>
      ${seasonBar(st)}
      ${filtros({ st, tabs: Object.keys(EST).map((e) => ({ k: e, label: lab(EST[e]), n: delTemp.filter((c) => c.estado === e).length })), chips: GRUPOS.map((g) => ({ k: g, label: lab(COMO[g].g) })) })}
      <div class="card">${ls.length ? ls.map(row).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    bindSeason(view, st, draw); bindFiltros(view, st, draw);
    view.querySelector('#mot-man').onclick = () => gestionarMotivos(draw);
  };
  draw();
}

async function uploadAll(files, meta) { const out = []; for (const f of files) out.push(await upload(f, { tipo: 'caso', ...meta })); return out; }

async function newCaso(view, como) {
  const C = X.C; const P = C.S.profile;
  // v17: cada persona elige primero como qué actúa (si puede de varias formas)
  const ops = comoOpts();
  if (!como) {
    if (ops.length > 1) {
      view.innerHTML = back(h('')) + `<h1>＋ ${tx('Eskaera berria', 'Nueva solicitud')}</h1><section class="card"><h3>${tx('Nola jarduten duzu?', '¿Cómo actúas?')}</h3>
        <div class="dia-tipos">${ops.map((k) => `<button type="button" class="dia-tipo" data-como="${k}" style="--c:${k === 'club' ? '#0a7fc1' : '#3cbcb4'}"><span>${COMO[k].ic}</span><b>${esc(lab(COMO[k]))}</b><small>${k === 'club' ? esc(P.club) : tx('Zuk bakarrik ikusiko duzu', 'Solo la verás tú')}</small></button>`).join('')}</div></section>`;
      view.querySelectorAll('[data-como]').forEach((b) => { b.onclick = () => newCaso(view, b.dataset.como); });
      return;
    }
    como = ops[0];
  }
  if (como === 'club' && !P.clubId) { view.innerHTML = back(h('')) + notice(tx('Zure kontuak ez du klubik esleituta.', 'Tu cuenta no tiene club asignado.')); return; }
  const lista = (await motivos())[grupoMot(como)].filter((m) => !m.oculto);
  const siempreComp = como === 'club' || como === 'tecnico';   // v23 (ítem 94)
  const comp = composer('nc');
  const radios = (name, ops) => `<div class="seg seg-wrap">${ops.map(([v, t], i) => `<label class="radio-pill"><input type="radio" name="${name}" value="${v}" ${i ? '' : 'checked'}> ${t}</label>`).join('')}</div>`;
  view.innerHTML = back(h('')) + `<h1>＋ ${tx('Eskaera berria', 'Nueva solicitud')}</h1>
    <form class="card form" id="nc"><p class="fine">${como === 'club' ? `🏢 ${esc(P.club)} · ${esc(lab(COMO.club))}` : `${COMO[como].ic} ${esc(lab(COMO[como]))} · ${esc(C.fullName(P))}`}</p>
      <label>${siempreComp ? '1 · ' : ''}${tx('Arrazoia', 'Motivo')}<select name="motivo" required><option value="">—</option>${lista.map((m) => `<option value="${esc(m.id)}">${esc(lab(m))}</option>`).join('')}</select></label>
      <div id="nc-compwrap" ${siempreComp ? '' : 'hidden'}>
        <label>${siempreComp ? '2 · ' : ''}${tx('Txapelketaren bati buruzkoa da?', '¿Es sobre alguna competición?')}<select name="comp"><option value="no">${C.t('loading')}</option></select>
          <small class="fine">${tx('Argitaratutako egutegietako denboraldiko txapelketak.', 'Las competiciones de la temporada de los calendarios publicados.')}</small></label>
        <label data-otra hidden>${tx('Txapelketaren izena', 'Nombre de la competición')}<input name="compOtra" maxlength="120"></label>
        <div id="nc-sub" hidden class="sub-box">
          <fieldset><legend>${siempreComp ? '3 · ' : ''}${tx('Mota', 'Tipo')}</legend>${radios('tipo', [['sol', tx('Eskaera', 'Solicitud')], ['recl', tx('Erreklamazioa', 'Reclamación')]])}</fieldset>
          <fieldset><legend>${siempreComp ? '4 · ' : ''}${tx('Noiz', 'Momento')}</legend>${radios('mom', [['pre', tx('Txapelketa aurretik', 'Pre-competición')], ['post', tx('Txapelketa ondoren', 'Post-competición')]])}</fieldset>
        </div>
      </div>
      <label>${tx('Gaia', 'Asunto')}<input name="asunto" maxlength="120" required></label>
      ${comp.html}
      <button class="btn" id="nc-send">${tx('Bidali', 'Enviar')}</button></form>`;
  const f = view.querySelector('#nc'); const cm = comp.bind(view);
  const grupos = await compsTodas(); const flat = grupos.flatMap((g) => g.l);
  f.comp.innerHTML = `<option value="no">${tx('Ez da txapelketa bati buruzkoa', 'Ninguna competición')}</option>` + grupos.map((g) => `<optgroup label="${esc(lab(g))}">${g.l.map((c) => `<option value="${flat.indexOf(c)}">${c.inicio.split('-').reverse().join('/')} · ${esc(compName(c))}</option>`).join('')}</optgroup>`).join('') + `<option value="otra">${tx('Beste bat (idatzi)', 'Otra (escribir)')}</option>`;
  const esComp = () => (siempreComp ? f.comp.value !== 'no' : !!lista.find((m) => m.id === f.motivo.value)?.comp);
  const sync = () => { view.querySelector('#nc-compwrap').hidden = !siempreComp && !lista.find((m) => m.id === f.motivo.value)?.comp;
    view.querySelector('#nc-sub').hidden = f.comp.value === 'no'; view.querySelector('[data-otra]').hidden = f.comp.value !== 'otra'; };
  f.motivo.onchange = () => {
    // v20: «Cesión de material» va al formulario de cesión (con contrato)
    if (lista.find((m) => m.id === f.motivo.value)?.cesion) { location.hash = C.href('cesiones', C.S.lang, 'nueva'); return; }
    if (como === 'externo' && (f.motivo.value === 'servicios' || lista.find((m) => m.id === f.motivo.value)?.servicio)) { location.hash = C.href('cesiones', C.S.lang, 'servicio'); return; }   // v23 (ítem 87)
    if (!siempreComp && !lista.find((m) => m.id === f.motivo.value)?.comp) f.comp.value = 'no';
    sync();
  };
  f.comp.onchange = sync; sync();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!cm.text() && !cm.files().length) return C.toast(tx('Idatzi mezu bat edo gehitu fitxategi bat.', 'Escribe un mensaje o añade un archivo.'), 'error');
    if (!siempreComp && lista.find((m) => m.id === f.motivo.value)?.comp && f.comp.value === 'no') return C.toast(tx('Aukeratu txapelketa.', 'Elige la competición.'), 'error');
    if (f.comp.value === 'otra' && !f.compOtra.value.trim()) return C.toast(tx('Idatzi txapelketaren izena.', 'Escribe el nombre de la competición.'), 'error');
    const btn = view.querySelector('#nc-send'); btn.disabled = true; btn.textContent = tx('Igotzen…', 'Subiendo…');
    try {
      const adj = await uploadAll(cm.files(), { club: P.club || C.fullName(P), como });
      const otra = f.comp.value === 'otra' ? f.compOtra.value.trim() : '';
      const c = !otra && esComp() && flat[+f.comp.value];
      const m = lista.find((x) => x.id === f.motivo.value);
      const sub = esComp() ? `${f.tipo.value}-${f.mom.value}` : '';
      const msg = { uid: C.S.user.uid, nombre: C.fullName(P), lado: 'club', texto: cm.text(), adjuntos: adj, fecha: Date.now() };
      const id = await C.api.colAdd('casos', { como, clubId: P.clubId || '', club: P.club || '', uid: C.S.user.uid, autorNombre: C.fullName(P), email: C.S.user.email, idioma: C.S.lang,
        motivo: m.id, motivoTxt: { eu: m.eu, es: m.es }, sub,
        competicion: c ? { id: c.id, nombre: c.nombre, nombre_es: c.nombre_es, inicio: c.inicio, disc: c.disc } : otra ? { id: '', nombre: otra, nombre_es: otra, inicio: '' } : null,
        asunto: f.asunto.value.trim(), estado: 'pendiente', mensajes: [msg], ultimo: Date.now(), avisoFed: true, avisoClub: false, leidoClub: true });
      C.toast(tx('Bidalita. Federazioari abisatu zaio.', 'Enviada. Se ha avisado a la federación.'), 'ok'); location.hash = h(id);
    } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Bidali', 'Enviar'); }
  };
}

/** v17: editor único de listas (crear, renombrar EU/ES, ocultar) */
async function gestionarMotivos(onDone) {
  const C = X.C; const M = await motivos(true);
  const nom = (g) => (g === 'clubtec' ? tx('Klubak eta teknikariak', 'Clubes y técnicos/as') : lab(COMO[g].g));
  const datos = {}; for (const g of GRUPOS_MOT) datos[g] = M[g];
  editorLista({ titulo: tx('Arrazoiak', 'Motivos'), grupos: GRUPOS_MOT.map((g) => ({ k: g, label: nom(g) })), datos,
    extra: (x) => (x.comp ? `<small class="fine">🏊 ${tx('egutegiko txapelketa', 'competición del calendario')}</small>` : ''),
    onSave: async (D) => { await C.api.colSet('config', 'motivosCasos', D, false); MOT = null; await motivos(true); onDone?.(); } });
}

async function casoDetail(view, alive, id) {
  const C = X.C; const staff = C.isStaff(); view.innerHTML = loading();
  let c = null; try { c = await C.api.colGet('casos', id); } catch (e) { console.warn(e); }
  if (!alive()) return;
  if (!c) { view.innerHTML = notice(C.t('notFound')); return; }
  if (!staff && c.leidoClub === false) C.api.colUpdate('casos', id, { leidoClub: true }).catch(() => {});
  const ref = { col: 'casos', id };
  const comp = composer('rp');
  const msgs = (c.mensajes || []).map((m, i) => `<div class="msg-bubble ${m.lado === 'fed' ? 'fed' : 'club'}"><div class="mb-h"><b>${esc(m.lado === 'fed' ? 'GIF-FGN' + (staff ? ' · ' + m.nombre : '') : m.nombre)}</b><small>${C.fmtDate(m.fecha)}</small></div>
    ${m.texto ? `<p>${esc(m.texto).replace(/\n/g, '<br>')}</p>` : ''}${galeria((m.adjuntos || []).filter((a) => isMedia(a.mime)), { key: 'm' + i })}${(m.adjuntos || []).map((a, j) => (isMedia(a.mime) ? '' : `<button class="btn small secondary" data-a="${i}.${j}">${fileIcon(a.mime)} ${esc(a.nombre.slice(0, 26))}</button>`)).join('')}</div>`).join('');
  const closed = c.estado === 'cerrada';
  view.innerHTML = back(staff ? h('federacion') : h('')) + `<h1>${esc(c.asunto)}</h1>
    <p>${pill(c)} <span class="tipo-tag">${esc(motivoTxt(c))}</span></p>
    <p class="fine">${(c.como || 'club') !== 'club' ? `${COMO[c.como]?.ic || ''} ${esc(lab(COMO[c.como]))}${c.club && c.como === 'tecnico' ? ' · ' + esc(c.club) : ''}` : `🏢 ${esc(c.club)}`}${c.competicion ? ` · 🏊 ${esc(compName(c.competicion))} ${c.competicion.inicio ? ` (${c.competicion.inicio.split('-').reverse().join('/')})` : ''}` : ''}${staff ? ` · ${esc(c.autorNombre)} · ${esc(c.email || '')}` : ''}</p>
    <div class="thread">${msgs}</div>
    ${closed ? notice('🔒 ' + tx('Eskaera hau itxita dago eta ezin da berriro ireki. Behar baduzu, sortu berri bat.', 'Esta solicitud está cerrada y no se puede reabrir. Si lo necesitas, crea una nueva.')) : `
    <form class="card form" id="rp"><h3>${tx('Erantzun', 'Responder')}</h3>${comp.html}
      <button class="btn" id="rp-send">${tx('Bidali erantzuna', 'Enviar respuesta')}</button></form>
    <div class="card actions">${staff && c.estado === 'pendiente' ? `<button class="btn small ok" id="c-res">✔ ${tx('Ebatzitzat jo', 'Marcar como resuelta')}</button>` : ''}
      <button class="btn small danger" id="c-close">🔒 ${tx('Itxi eskaera', 'Cerrar la solicitud')}</button>
      <p class="fine">${tx('Itxitakoan ezin da berriro ireki.', 'Una vez cerrada no se puede reabrir.')}</p></div>`}
    ${staff && esQueja(c) ? `<div class="card form" id="tq"><h3>🏷️ ${tx('Kexaren gaia', 'Tema de la queja')}</h3><p class="fine">${tx('Federazioak bakarrik ikusten du; memoriako kexen laburpenerako.', 'Solo lo ve la federación; sirve para el resumen de quejas de la memoria.')}</p><div class="chips" id="tq-chips"></div></div>` : ''}
    ${c.uid === C.S.user.uid ? borrarPropioBtn(tx('Eskaera hau ezabatu', 'Borrar esta solicitud')) : ''}`;
  if (staff && esQueja(c)) {
    temasQueja().then((L) => { const box = view.querySelector('#tq-chips'); if (!box) return;
      box.innerHTML = L.filter((t) => !t.oculto).map((t) => `<button type="button" class="chip ${c.temaQueja === t.id ? 'on' : ''}" data-tq="${esc(t.id)}">${esc(lab(t))}</button>`).join('');
      box.onclick = async (e) => { const b = e.target.closest('[data-tq]'); if (!b) return;
        try { await C.api.colUpdate('casos', id, { temaQueja: b.dataset.tq }); c.temaQueja = b.dataset.tq; box.querySelectorAll('[data-tq]').forEach((x) => x.classList.toggle('on', x === b)); C.toast(C.t('saved'), 'ok'); } catch (err) { toastErr(err); } }; });
  }
  bindBorrarPropio(view, { col: 'casos', id, titulo: tx('Eskaera ezabatu', 'Borrar la solicitud'),   // v19
    borra: [tx('Eskaera eta mezu guztiak, federazioarenak barne', 'La solicitud y todos sus mensajes, también los de la federación'), tx('Bere fitxategiak Driven (zakarrontzira)', 'Sus archivos en Drive (a la papelera)')], despues: () => { location.hash = h(''); } });
  view.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const [i, j] = b.dataset.a.split('.').map(Number); const a = c.mensajes[i].adjuntos[j]; openPrivate(a.id, ref, a.nombre); }; });
  (c.mensajes || []).forEach((m, i) => bindGaleria(view, (m.adjuntos || []).filter((a) => isMedia(a.mime)), ref, { key: 'm' + i }));   // v18: fotos visibles
  if (closed) return;
  const cm = comp.bind(view);
  const lado = staff && c.uid !== C.S.user.uid && !((c.como || 'club') === 'club' && c.clubId && c.clubId === C.S.profile.clubId) ? 'fed' : 'club';
  view.querySelector('#rp').onsubmit = async (e) => {
    e.preventDefault();
    if (!cm.text() && !cm.files().length) return C.toast(tx('Idatzi mezu bat edo gehitu fitxategi bat.', 'Escribe un mensaje o añade un archivo.'), 'error');
    const btn = view.querySelector('#rp-send'); btn.disabled = true;
    try {
      const adj = await uploadAll(cm.files(), { club: c.club || c.autorNombre, como: c.como || 'club' });
      const msg = { uid: C.S.user.uid, nombre: C.fullName(C.S.profile), lado, texto: cm.text(), adjuntos: adj, fecha: Date.now() };
      await C.api.colPush('casos', id, 'mensajes', msg);
      await C.api.colUpdate('casos', id, lado === 'fed' ? { ultimo: Date.now(), avisoClub: true, leidoClub: false } : { ultimo: Date.now(), avisoFed: true, estado: 'pendiente' });
      C.toast(tx('Bidalita', 'Enviada'), 'ok'); casoDetail(view, alive, id);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
  const set = async (estado) => {
    if (lado === 'fed' && esQueja(c) && !c.temaQueja) { C.toast(tx('Aukeratu kexaren gaia lehenik (behean).', 'Elige primero el tema de la queja (abajo).'), 'error'); view.querySelector('#tq')?.scrollIntoView({ behavior: 'smooth' }); return; }
    try { await C.api.colUpdate('casos', id, { estado, ultimo: Date.now(), ...(estado === 'cerrada' ? { cerradoPor: lado, cerradoEn: Date.now() } : {}), ...(lado === 'fed' ? { avisoClub: true, leidoClub: false } : { avisoFed: true }) });
      C.toast(C.t('saved'), 'ok'); casoDetail(view, alive, id); } catch (err) { toastErr(err); }
  };
  view.querySelector('#c-res')?.addEventListener('click', () => set('resuelta'));
  view.querySelector('#c-close').onclick = async () => { if (await confirmBox()) set('cerrada'); };
}
// v24 (ítems 99/103): tema de la queja, lo elige la federación con un clic al cerrar o resolver
export const TEMAS_QUEJA = [
  { id: 'resultados', eu: 'Emaitzak', es: 'Resultados' }, { id: 'horarios', eu: 'Ordutegiak eta beroketa', es: 'Horarios y calentamiento' },
  { id: 'descalif', eu: 'Deskalifikazioak', es: 'Descalificaciones' }, { id: 'licencias', eu: 'Lizentziak eta izapideak', es: 'Licencias y trámites' },
  { id: 'series', eu: 'Serieak', es: 'Series' }, { id: 'instalaciones', eu: 'Instalazioak', es: 'Instalaciones' }, { id: 'otros', eu: 'Besteak', es: 'Otros' }];
export const esQueja = (c) => String(c.sub || '').startsWith('recl') || c.motivo === 'reclamacion' || c.tipo === 'reclamacion';
async function temasQueja() { try { const d = await C.api.colGet('config', 'temasQueja'); if (d?.lista?.length) return d.lista; } catch {} return TEMAS_QUEJA; }
const confirmBox = () => confirmSheet({ titulo: tx('Eskaera itxi', 'Cerrar la solicitud'), texto: tx('Itxitakoan ezin da berriro ireki: beste bat ireki beharko da.', 'Una vez cerrada no se puede reabrir: habrá que abrir otra.'), conserva: [tx('Mezu guztiak, historian', 'Todos los mensajes, en el historial')], boton: tx('Itxi', 'Cerrar') });
