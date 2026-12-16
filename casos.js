// =====================================================================
//  v12 · SOLICITUDES DE CLUBES Y PERSONAL TÉCNICO A LA FEDERACIÓN («casos»)
//  · Conversación con varios mensajes: texto, audio (3 min), fotos, vídeo
//    (1 min) y documentos PDF/Excel/Word.
//  · Motivos: Sedes y horarios · Licencias · Certificados · Competición
//    (Reclamación / Solicitud, antes o después de la competición, elegida del calendario).
//  · Estados: pendiente → resuelta → cerrada (una cerrada no se reabre).
//  · Todas las cuentas del mismo club (club y técnicos/as) ven sus casos.
//  · Avisos (los envía el Apps Script): móvil + correo a los dos lados.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, compsCalendario, compName, es } from './ext-common.js';
import { prepareFile, upload, openPrivate, fileIcon } from './gestiones.js';

const MOTIVOS = {
  sedes: { eu: 'Egoitzak eta ordutegiak', es: 'Sedes y horarios' },
  licencias: { eu: 'Lizentziak', es: 'Licencias' },
  certificados: { eu: 'Ziurtagiriak', es: 'Certificados' },
  competicion: { eu: 'Txapelketa', es: 'Competición' },
};
const SUB = {
  'recl-pre': { eu: 'Erreklamazioa · txapelketa aurretik', es: 'Reclamación · antes de la competición' },
  'recl-post': { eu: 'Erreklamazioa · txapelketa ondoren', es: 'Reclamación · después de la competición' },
  'sol-pre': { eu: 'Eskaera · txapelketa aurretik', es: 'Solicitud · antes de la competición' },
  'sol-post': { eu: 'Eskaera · txapelketa ondoren', es: 'Solicitud · después de la competición' },
};
const EST = { pendiente: { eu: 'Zain', es: 'Pendiente' }, resuelta: { eu: 'Ebatzita', es: 'Resuelta' }, cerrada: { eu: 'Itxita', es: 'Cerrada' } };
const ACCEPT = 'image/*,video/*,audio/*,application/pdf,.doc,.docx,.xls,.xlsx,.odt,.ods,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const lab = (o) => o?.[X.C.S.lang] || '';
const pill = (c) => `<span class="st-pill ${c.estado === 'pendiente' ? 'wait' : c.estado === 'resuelta' ? 'ok' : 'off'}">${esc(lab(EST[c.estado]))}</span>`;
const h = (x) => X.C.href('casos', X.C.S.lang, x);
const motivoTxt = (c) => lab(MOTIVOS[c.motivo]) + (c.sub ? ' · ' + lab(SUB[c.sub]) : '');

export async function viewCasos(view, alive, extra) {
  const C = X.C; const staff = C.isStaff();
  const parts = String(extra || '').split('/').filter(Boolean);
  const clubish = C.hasRole('club') || C.hasRole('tecnico');
  if (!staff && !clubish) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  if (parts[0] === 'nueva' && clubish) return newCaso(view);
  if (parts[0] && parts[0] !== 'federacion') return casoDetail(view, alive, parts[0]);
  if (staff && (parts[0] === 'federacion' || !clubish)) return listFed(view, alive);
  return listClub(view, alive);
}

async function listClub(view, alive) {
  const C = X.C; const P = C.S.profile;
  const zone = C.hasRole('club') ? 'club' : 'tecnico';
  view.innerHTML = back(C.href('intranet', C.S.lang, `zona/${zone}/gestiones`)) + `<h1>🗂️ ${tx('Eskaerak federazioari', 'Solicitudes a la federación')}</h1>${loading()}`;
  if (!P.clubId) { view.innerHTML += notice(tx('Zure kontuak ez du klubik esleituta. Idatzi administratzaileari.', 'Tu cuenta no tiene club asignado. Escribe al administrador/a.')); return; }
  let list = []; try { list = await C.api.colList('casos', [['clubId', '==', P.clubId]]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  list.sort((a, b) => (b.ultimo || b.fecha || 0) - (a.ultimo || a.fecha || 0));
  view.innerHTML = back(C.href('intranet', C.S.lang, `zona/${zone}/gestiones`)) + `<h1>🗂️ ${tx('Eskaerak federazioari', 'Solicitudes a la federación')}</h1>
    <p class="fine">🏢 ${esc(P.club)} · ${tx('Klubeko kontu guztiek ikusten dituzte.', 'Las ven todas las cuentas del club.')}</p>
    <a class="btn" href="${h('nueva')}">＋ ${tx('Eskaera berria', 'Nueva solicitud')}</a>
    <div class="card">${list.length ? list.map(row).join('') : `<p class="muted">${tx('Oraindik ez dago eskaerarik.', 'Todavía no hay solicitudes.')}</p>`}</div>`;
}
const row = (c) => `<a class="msg-row ${c.leidoClub === false && !X.C.isStaff() ? 'unread' : ''}" href="${h(c.id)}"><span class="msg-t"><span class="tipo-tag">${esc(motivoTxt(c))}</span><strong>${esc(c.asunto || '—')}</strong>
  <small>${X.C.isStaff() ? esc(c.club) + ' · ' : ''}${esc(c.autorNombre || '')} · ${X.C.fmtDate(c.ultimo || c.fecha)} · 💬 ${(c.mensajes || []).length}</small></span>${pill(c)}</a>`;

async function listFed(view, alive) {
  const C = X.C; const st = (C.S.casosF ||= { estado: 'pendiente', club: '', motivo: '' });
  view.innerHTML = loading();
  let list = []; try { list = await C.api.colList('casos', []); } catch (e) { view.innerHTML = notice(C.errMsg(e)); return; }
  if (!alive()) return;
  const clubs = [...new Set(list.map((c) => c.club))].sort();
  const draw = () => {
    const ls = list.filter((c) => c.estado === st.estado && (!st.club || c.club === st.club) && (!st.motivo || c.motivo === st.motivo)).sort((a, b) => (b.ultimo || b.fecha || 0) - (a.ultimo || a.fecha || 0));
    const n = (e) => list.filter((c) => c.estado === e).length;
    view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>🗂️ ${tx('Klubetako eskaerak', 'Solicitudes de clubes')}</h1>
      <div class="seg">${Object.keys(EST).map((e) => `<button data-e="${e}" class="${st.estado === e ? 'on' : ''}">${esc(lab(EST[e]))} (${n(e)})</button>`).join('')}</div>
      <div class="two"><label>${tx('Kluba', 'Club')}<select id="f-club"><option value="">${tx('Guztiak', 'Todos')}</option>${clubs.map((c) => `<option ${st.club === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>${tx('Arrazoia', 'Motivo')}<select id="f-mot"><option value="">${tx('Guztiak', 'Todos')}</option>${Object.keys(MOTIVOS).map((k) => `<option value="${k}" ${st.motivo === k ? 'selected' : ''}>${esc(lab(MOTIVOS[k]))}</option>`).join('')}</select></label></div>
      <div class="card">${ls.length ? ls.map(row).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    view.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { st.estado = b.dataset.e; draw(); }; });
    view.querySelector('#f-club').onchange = (e) => { st.club = e.target.value; draw(); };
    view.querySelector('#f-mot').onchange = (e) => { st.motivo = e.target.value; draw(); };
  };
  draw();
}

/** Editor de mensaje (texto + audio + archivos). Devuelve { html, bind(root) → getter } */
function composer(id) {
  const D = { files: [] }; let rec = null; let timer = null;
  const html = `<label>${tx('Mezua', 'Mensaje')}<textarea id="${id}-t" rows="5" maxlength="5000" placeholder="${tx('Idatzi hemen…', 'Escribe aquí…')}"></textarea></label>
    <div class="tools3"><button type="button" class="tool" id="${id}-dic">🎙️ <span>${tx('Diktatu', 'Dictar')}</span></button>
      <button type="button" class="tool" id="${id}-aud">🎧 <span>${tx('Audioa (3 min)', 'Audio (3 min)')}</span></button>
      <label class="tool">📎 <span>${tx('Fitxategiak', 'Archivos')}</span><input type="file" id="${id}-f" accept="${ACCEPT}" multiple hidden></label></div>
    <p class="fine">${tx('Argazkiak, bideoak (gehienez minutu 1), audioak eta PDF/Excel/Word dokumentuak. 20 MB gehienez fitxategiko.', 'Fotos, vídeos (máx. 1 minuto), audios y documentos PDF/Excel/Word. Máximo 20 MB por archivo.')}</p>
    <div class="att-list" id="${id}-l"></div>`;
  const bind = (root) => {
    const ta = root.querySelector(`#${id}-t`);
    const draw = () => { root.querySelector(`#${id}-l`).innerHTML = D.files.map((f, i) => `<span class="att">${fileIcon(f.type)} ${esc(f.name.slice(0, 24))} <button type="button" data-rm="${i}">✕</button></span>`).join('');
      root.querySelectorAll(`#${id}-l [data-rm]`).forEach((b) => { b.onclick = () => { D.files.splice(+b.dataset.rm, 1); draw(); }; }); };
    root.querySelector(`#${id}-f`).onchange = async (e) => {
      for (const f of e.target.files) {
        try { D.files.push(f.type.startsWith('image/') || f.type.startsWith('video/') ? await prepareFile(f) : (f.size > 20 * 1024 * 1024 ? (() => { throw new Error(tx('Fitxategia handiegia da.', 'El archivo es demasiado grande.')); })() : f)); }
        catch (err) { X.C.toast(err.message, 'error'); }
      }
      e.target.value = ''; draw();
    };
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const dic = root.querySelector(`#${id}-dic`);
    if (!SR) dic.hidden = true;
    else dic.onclick = () => { const r = new SR(); r.lang = X.C.S.lang === 'es' ? 'es-ES' : 'eu-ES'; r.interimResults = false;
      r.onresult = (e) => { ta.value += (ta.value ? ' ' : '') + e.results[0][0].transcript; }; r.start(); X.C.toast(tx('Hitz egin…', 'Habla…')); };
    const ab = root.querySelector(`#${id}-aud`);
    ab.onclick = async () => {
      if (rec) { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = []; rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => { clearInterval(timer); stream.getTracks().forEach((t) => t.stop()); const type = rec.mimeType || 'audio/webm';
          D.files.push(new File(chunks, `audio-${Date.now()}.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type })); rec = null; ab.classList.remove('rec'); ab.querySelector('span').textContent = tx('Audioa (3 min)', 'Audio (3 min)'); draw(); };
        rec.start(); let s = 0; ab.classList.add('rec');
        timer = setInterval(() => { s++; ab.querySelector('span').textContent = `⏹ ${s}s`; if (s >= 180) rec?.stop(); }, 1000);
      } catch (e) { X.C.toast(e.message || 'audio', 'error'); }
    };
    return { text: () => ta.value.trim(), files: () => D.files, reset: () => { ta.value = ''; D.files = []; draw(); } };
  };
  return { html, bind };
}
async function uploadAll(files, meta) { const out = []; for (const f of files) out.push(await upload(f, { tipo: 'caso', ...meta })); return out; }

async function newCaso(view) {
  const C = X.C; const P = C.S.profile;
  if (!P.clubId) { view.innerHTML = back(h('')) + notice(tx('Zure kontuak ez du klubik esleituta.', 'Tu cuenta no tiene club asignado.')); return; }
  const comp = composer('nc');
  view.innerHTML = back(h('')) + `<h1>＋ ${tx('Eskaera berria', 'Nueva solicitud')}</h1>
    <form class="card form" id="nc"><p class="fine">🏢 ${esc(P.club)}</p>
      <label>${tx('Arrazoia', 'Motivo')}<select name="motivo" required><option value="">—</option>${Object.keys(MOTIVOS).map((k) => `<option value="${k}">${esc(lab(MOTIVOS[k]))}</option>`).join('')}</select></label>
      <div id="nc-comp" hidden><label>${tx('Mota', 'Tipo')}<select name="sub">${Object.keys(SUB).map((k) => `<option value="${k}">${esc(lab(SUB[k]))}</option>`).join('')}</select></label>
        <label>${tx('Txapelketa (egutegitik)', 'Competición (del calendario)')}<select name="comp"><option value="">${C.t('loading')}</option></select></label></div>
      <label>${tx('Gaia', 'Asunto')}<input name="asunto" maxlength="120" required></label>
      ${comp.html}
      <button class="btn" id="nc-send">${tx('Bidali', 'Enviar')}</button></form>`;
  const f = view.querySelector('#nc'); const cm = comp.bind(view);
  let comps = [];
  f.motivo.onchange = async () => {
    const on = f.motivo.value === 'competicion'; view.querySelector('#nc-comp').hidden = !on;
    if (on && !comps.length) { comps = await compsCalendario();
      f.comp.innerHTML = `<option value="">—</option>` + comps.map((c, i) => `<option value="${i}">${c.inicio.split('-').reverse().join('/')} · ${esc(compName(c))}</option>`).join(''); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!cm.text() && !cm.files().length) return C.toast(tx('Idatzi mezu bat edo gehitu fitxategi bat.', 'Escribe un mensaje o añade un archivo.'), 'error');
    if (f.motivo.value === 'competicion' && !f.comp.value) return C.toast(tx('Aukeratu txapelketa.', 'Elige la competición.'), 'error');
    const btn = view.querySelector('#nc-send'); btn.disabled = true; btn.textContent = tx('Igotzen…', 'Subiendo…');
    try {
      const adj = await uploadAll(cm.files(), { club: P.club });
      const c = f.comp.value !== '' && comps[+f.comp.value];
      const msg = { uid: C.S.user.uid, nombre: C.fullName(P), lado: 'club', texto: cm.text(), adjuntos: adj, fecha: Date.now() };
      const id = await C.api.colAdd('casos', { clubId: P.clubId, club: P.club, uid: C.S.user.uid, autorNombre: C.fullName(P), email: C.S.user.email, idioma: C.S.lang,
        motivo: f.motivo.value, sub: f.motivo.value === 'competicion' ? f.sub.value : '', competicion: c ? { id: c.id, nombre: c.nombre, nombre_es: c.nombre_es, inicio: c.inicio } : null,
        asunto: f.asunto.value.trim(), estado: 'pendiente', mensajes: [msg], ultimo: Date.now(), avisoFed: true, avisoClub: false, leidoClub: true });
      C.toast(tx('Bidalita. Federazioari abisatu zaio.', 'Enviada. Se ha avisado a la federación.'), 'ok'); location.hash = h(id);
    } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Bidali', 'Enviar'); }
  };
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
    ${m.texto ? `<p>${esc(m.texto).replace(/\n/g, '<br>')}</p>` : ''}${(m.adjuntos || []).map((a, j) => `<button class="btn small secondary" data-a="${i}.${j}">${fileIcon(a.mime)} ${esc(a.nombre.slice(0, 26))}</button>`).join('')}</div>`).join('');
  const closed = c.estado === 'cerrada';
  view.innerHTML = back(staff && !(C.hasRole('club') || C.hasRole('tecnico')) ? h('federacion') : h('')) + `<h1>${esc(c.asunto)}</h1>
    <p>${pill(c)} <span class="tipo-tag">${esc(motivoTxt(c))}</span></p>
    <p class="fine">🏢 ${esc(c.club)}${c.competicion ? ` · 🏊 ${esc(compName(c.competicion))} (${c.competicion.inicio.split('-').reverse().join('/')})` : ''}${staff ? ` · ${esc(c.autorNombre)} · ${esc(c.email || '')}` : ''}</p>
    <div class="thread">${msgs}</div>
    ${closed ? notice('🔒 ' + tx('Eskaera hau itxita dago eta ezin da berriro ireki. Behar baduzu, sortu berri bat.', 'Esta solicitud está cerrada y no se puede reabrir. Si lo necesitas, crea una nueva.')) : `
    <form class="card form" id="rp"><h3>${tx('Erantzun', 'Responder')}</h3>${comp.html}
      <button class="btn" id="rp-send">${tx('Bidali erantzuna', 'Enviar respuesta')}</button></form>
    <div class="card actions">${staff && c.estado === 'pendiente' ? `<button class="btn small ok" id="c-res">✔ ${tx('Ebatzitzat jo', 'Marcar como resuelta')}</button>` : ''}
      <button class="btn small danger" id="c-close">🔒 ${tx('Itxi eskaera', 'Cerrar la solicitud')}</button>
      <p class="fine">${tx('Itxitakoan ezin da berriro ireki.', 'Una vez cerrada no se puede reabrir.')}</p></div>`}`;
  view.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const [i, j] = b.dataset.a.split('.').map(Number); const a = c.mensajes[i].adjuntos[j]; openPrivate(a.id, ref, a.nombre); }; });
  if (closed) return;
  const cm = comp.bind(view);
  const lado = staff && !(c.clubId === C.S.profile.clubId) ? 'fed' : 'club';
  view.querySelector('#rp').onsubmit = async (e) => {
    e.preventDefault();
    if (!cm.text() && !cm.files().length) return C.toast(tx('Idatzi mezu bat edo gehitu fitxategi bat.', 'Escribe un mensaje o añade un archivo.'), 'error');
    const btn = view.querySelector('#rp-send'); btn.disabled = true;
    try {
      const adj = await uploadAll(cm.files(), { club: c.club });
      const msg = { uid: C.S.user.uid, nombre: C.fullName(C.S.profile), lado, texto: cm.text(), adjuntos: adj, fecha: Date.now() };
      await C.api.colPush('casos', id, 'mensajes', msg);
      await C.api.colUpdate('casos', id, lado === 'fed' ? { ultimo: Date.now(), avisoClub: true, leidoClub: false } : { ultimo: Date.now(), avisoFed: true, estado: 'pendiente' });
      C.toast(tx('Bidalita', 'Enviada'), 'ok'); casoDetail(view, alive, id);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
  const set = async (estado) => {
    try { await C.api.colUpdate('casos', id, { estado, ultimo: Date.now(), ...(estado === 'cerrada' ? { cerradoPor: lado, cerradoEn: Date.now() } : {}), ...(lado === 'fed' ? { avisoClub: true, leidoClub: false } : { avisoFed: true }) });
      C.toast(C.t('saved'), 'ok'); casoDetail(view, alive, id); } catch (err) { toastErr(err); }
  };
  view.querySelector('#c-res')?.addEventListener('click', () => set('resuelta'));
  view.querySelector('#c-close').onclick = () => { if (confirmBox()) set('cerrada'); };
}
const confirmBox = () => window.confirm(tx('Ziur zaude? Itxitakoan ezin da berriro ireki.', '¿Seguro? Una vez cerrada no se puede reabrir.'));
