// =====================================================================
//  v16 · PRESIDENCIA
//  El presidente/a envía comunicaciones a la Asamblea General (todos los
//  clubes) y a la Junta Directiva (directivos/as), y si quiere también a
//  otros roles o a todas las personas usuarias.
//  · Texto opcional, documentos (PDF, Word, PowerPoint, Excel), fotos,
//    audio grabado y dictado. Si se escribe en un idioma, se traduce al otro.
//  · Lo reciben en su Documentación (apartado «Asamblea General», «Junta
//    Directiva» o «Presidencia», por fecha) + aviso al móvil y por correo
//    (las personas usuarias, solo al móvil). No se puede responder.
//  · Solo el presidente/a puede enviarlas (reglas de Firestore).
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, traducirPares, seasonBar, bindSeason, enTemporada, filtros, bindFiltros, coincide } from './ext-common.js';
import { upload } from './gestiones.js';
import { composer } from './mensaje.js';
import { CLUBES, clubKey } from './v12.js';

/** Destinatarios: órgano → rol de la app
 *  v20: «Asamblea General» = correo a la lista de asamblearios (config/asamblea) + copias fijas, y en la app
 *       a todas las cuentas de club (Documentación › Asamblea General). «Clubes» = cuentas de club de la app:
 *       todas o las elegidas (destinatario «club:<id>»). Sin «Deportistas CTGN». */
export const ORGANOS = [
  { k: 'asamblea', rol: 'club', eu: 'Batzar Nagusia', es: 'Asamblea General', main: true },
  { k: 'junta', rol: 'directivo', eu: 'Zuzendaritza Batzordea', es: 'Junta Directiva', main: true },
  { k: 'clubes', rol: 'club', eu: 'Klubak', es: 'Clubes' },
  { k: 'juez', rol: 'juez', eu: 'Epaile estamentua', es: 'Estamento arbitral' },
  { k: 'tecnico', rol: 'tecnico', eu: 'Teknikariak', es: 'Personal técnico' },
  { k: 'personal', rol: 'personal', eu: 'GIFeko langileak', es: 'Personal GIF' },
  { k: 'usuario', rol: 'usuario', eu: 'Erabiltzaile guztiak', es: 'Todas las personas usuarias' },
];
const L = () => X.C.S.lang;
const hI = (x) => X.C.href('intranet', L(), x);
// v20: «Deportistas CTGN» ya no es destinatario; se conserva el nombre para las comunicaciones antiguas
const ORG_OLD = { ctgn: { eu: 'GITZ kirolariak', es: 'Deportistas CTGN' } };
const orgLab = (k) => { const o = ORGANOS.find((x) => x.k === k) || ORG_OLD[k]; return o ? o[L()] : k; };
/** Nombre del apartado de Documentación según el colectivo */
export const apartadoPres = (col) => (col === 'asamblea' ? tx('Batzarrera bidalia', 'Enviado a la Asamblea') : col === 'directivo' ? tx('Zuzendaritza Batzordea', 'Junta Directiva') : tx('Lehendakaritza', 'Presidencia'));

export async function viewPresidencia(view, alive, parts) {
  const C = X.C;
  if (!C.hasRole('presidente')) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  if (parts[1] === 'enviar') return enviar(view);
  if (parts[1] === 'enviadas') return enviadas(view, alive);
  view.innerHTML = back(C.href('home', L())) + `<h1>🏛️ ${tx('Lehendakaritza', 'Presidencia')}</h1><div class="mi-list">
    ${card(hI('presidencia/enviar'), '📣', tx('Komunikazioa bidali', 'Enviar comunicación'), tx('Batzar Nagusia · Zuzendaritza Batzordea…', 'Asamblea General · Junta Directiva…'))}
    ${card(hI('presidencia/enviadas'), '📂', tx('Bidalitako komunikazioak', 'Comunicaciones enviadas'), '')}
    ${card(C.href('liquidaciones', L()), '🧾', tx('Likidazioak', 'Liquidaciones'), tx('Likidazio berria · Nireak', 'Nueva liquidación · Mis liquidaciones'))}
    ${card(hI('asamblea'), '🗳️', tx('Batzar Nagusia · helbideak eta botoak', 'Asamblea General · correos y votos'), tx('Batzarrera bidaltzen dena nork jasotzen duen', 'Quién recibe lo que se envía a la Asamblea'))}
    ${card(hI('zona/asamblea/docs'), '📚', tx('Batzar Nagusia · dokumentazioa', 'Asamblea General · documentación'), tx('Aktak, kontuak, aurrekontuak, deialdiak…', 'Actas, cuentas, presupuestos, convocatorias…'))}
    ${card(hI('zona/junta/docs'), '🏛️', tx('Zuzendaritza Batzordea · dokumentazioa', 'Junta Directiva · documentación'), tx('Zuk bakarrik argitaratzen duzu; Zuzendaritza Batzordeak bakarrik ikusten du', 'Solo tú publicas; solo la Junta Directiva lo ve'))}
  </div>`;   // v20: sin «Gestión GIF» (el presidente/a ya no tiene los accesos del personal GIF)
}

async function enviadas(view, alive) {
  const C = X.C; view.innerHTML = back(hI('presidencia')) + loading();
  let l = []; try { l = await C.api.colList('comunicaciones', [['presidencia', '==', true]], null, 300); } catch (e) { toastErr(e); }
  if (!alive()) return;
  l.sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  const st = (C.S.presE ||= {});
  const draw = () => { const ls = l.filter((c) => enTemporada(st, c.fecha) && coincide(st, c.titulo_eu, c.titulo_es));
    view.innerHTML = back(hI('presidencia')) + `<h1>📂 ${tx('Bidalitako komunikazioak', 'Comunicaciones enviadas')}</h1>${seasonBar(st)}${filtros({ st })}
      <div class="card">${ls.length ? ls.map((c) => fila(c, true)).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    bindSeason(view, st, draw); bindFiltros(view, st, draw); };
  draw();
}
const fila = (c, conDest) => `<a class="msg-row" href="${X.C.href('avisos', L(), c.id)}"><span class="msg-t"><strong>${esc(c['titulo_' + L()] || '—')}</strong>
  <small>${X.C.fmtDate(c.fecha)}${conDest ? ' · ' + esc((c.organos || []).map((k) => (k === 'clubes' && (c.clubesNom || []).length ? c.clubesNom.join(', ') : orgLab(k))).join(', ')) : ''}${(c.adjuntos || []).length ? ' · 📎 ' + c.adjuntos.length : ''}</small></span><span class="mi-go">›</span></a>`;

/** Lista del apartado de Documentación de un colectivo (ordenada por fecha)
 *  v20: club → lo que la presidencia envía a «Clubes» (todos o ese club); asamblea → lo enviado a la Asamblea */
export async function presDocs(view, alive, col, backHref) {
  const C = X.C; view.innerHTML = back(backHref) + loading();
  let l = [];
  try {
    const q = async (tok) => C.api.colList('comunicaciones', [['destinatarios', 'array-contains', tok]], ['fecha', 'desc'], 300);
    if (col === 'asamblea') l = (await q('club')).filter((c) => (c.organos || []).includes('asamblea'));
    else if (col === 'club') {
      const P = C.S.profile; const mine = !C.isStaff() && P?.clubId ? await q('club:' + P.clubId) : [];
      const todos = (await q('club')).filter((c) => (c.organos || []).includes('clubes'));
      const sel = C.isStaff() ? (await C.api.colList('comunicaciones', [['presidencia', '==', true]], null, 300)).filter((c) => (c.clubIds || []).length) : [];
      const m = new Map(); [...todos, ...mine, ...sel].forEach((c) => m.set(c.id, c)); l = [...m.values()];
    } else l = await q(col);
    l = l.filter((c) => c.presidencia || (col === 'asamblea' && c.asamblea)).sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  } catch (e) { if (alive()) view.innerHTML = back(backHref) + notice(C.errMsg(e) || e.message); return; }
  if (!alive()) return;
  const st = (C.S.presD ||= {});
  const todo = l; const draw = () => { l = todo.filter((c) => enTemporada(st, c.fecha) && coincide(st, c.titulo_eu, c.titulo_es));
  view.innerHTML = back(backHref) + `<h1>🏛️ ${esc(apartadoPres(col))}</h1>${seasonBar(st)}${filtros({ st })}
    <p class="fine">${col === 'asamblea' ? tx('Lehendakaritzak Batzar Nagusiari bidalitakoa: deialdiak, dokumentuak…', 'Lo que la presidencia envía a la Asamblea General: convocatorias, documentos…')
      : col === 'club' ? tx('Lehendakaritzak klubei (guztiei edo zuri bakarrik) bidalitakoa.', 'Lo que la presidencia envía a los clubes (a todos o solo al tuyo).')
      : col === 'directivo' ? tx('Lehendakaritzak Zuzendaritza Batzordeari bidalitakoa.', 'Lo que la presidencia envía a la Junta Directiva.') : tx('Lehendakaritzak bidalitakoa.', 'Lo que envía la presidencia.')}</p>
    <div class="card">${l.length ? l.map((c) => fila(c, C.isStaff())).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
  bindSeason(view, st, draw); bindFiltros(view, st, draw); };
  draw();
}

const D = { org: ['asamblea'], titulo: '', texto: '', clubSel: false, clubs: [] };
const orgOk = (k) => ORGANOS.some((o) => o.k === k);
const CLUB_IDS = () => CLUBES.map((n) => ({ id: clubKey(n), n }));
function enviar(view) {
  const C = X.C; const comp = composer('pr', { opcional: true, rows: 6 });
  const orgChk = (o) => `<label class="check ${o.main ? 'org-big' : ''}"><input type="checkbox" name="org" value="${o.k}" ${D.org.includes(o.k) ? 'checked' : ''}> ${o.main ? `<b>${esc(o[L()])}</b>` : esc(o[L()])}</label>`;
  view.innerHTML = back(hI('presidencia')) + `<h1>📣 ${tx('Komunikazioa bidali', 'Enviar comunicación')}</h1>
    <form class="card form" id="pres-form">
      <fieldset class="aud-pick"><legend>${tx('Norentzat', 'Para')}</legend>
        <div class="org-main">${ORGANOS.filter((o) => o.main).map(orgChk).join('')}</div>
        <p class="fine">🗳️ ${tx('Batzar Nagusia: posta elektronikoz batzarkideen zerrendara (+ kopia info@gif.eus eta presidentea@gif.eus) eta aplikazioan klubei.', 'Asamblea General: por correo a la lista de asamblearios (+ copia a info@gif.eus y presidentea@gif.eus) y en la app de los clubes.')}</p>
        <div class="org-rest">${ORGANOS.filter((o) => !o.main).map((o) => orgChk(o) + (o.k === 'clubes' ? `<div class="club-pick" id="pr-cp" ${D.org.includes('clubes') ? '' : 'hidden'}>
            <div class="seg"><button type="button" data-cs="0" class="${D.clubSel ? '' : 'on'}">${tx('Guztiak', 'Todos')}</button><button type="button" data-cs="1" class="${D.clubSel ? 'on' : ''}">${tx('Klubak aukeratu', 'Elegir clubes')}</button></div>
            <div class="club-list" ${D.clubSel ? '' : 'hidden'}>${CLUB_IDS().map((c) => `<label class="check"><input type="checkbox" name="club" value="${esc(c.id)}" data-n="${esc(c.n)}" ${D.clubs.includes(c.id) ? 'checked' : ''}> ${esc(c.n)}</label>`).join('')}</div></div>` : '')).join('')}</div>
        <button type="button" class="chip" id="pr-all">${tx('Guztiak markatu / kendu', 'Marcar / desmarcar todos')}</button>
      </fieldset>
      <p class="pres-dest" id="pr-dest"></p>
      <label>${tx('Gaia', 'Asunto')}<input name="titulo" maxlength="140" value="${esc(D.titulo)}" required></label>
      ${comp.html}
      <p class="fine">${tx('Idazten ez den hizkuntzara automatikoki itzultzen da. Mugikorrean eta posta elektronikoz abisatzen da (erabiltzaileei, mugikorrean bakarrik). Ezin zaio erantzun.', 'Se traduce automáticamente al otro idioma. Se avisa al móvil y por correo (a las personas usuarias, solo al móvil). No se puede responder.')}</p>
      <button class="btn" id="pr-send">${tx('Bidali', 'Enviar')}</button>
    </form>`;
  const f = view.querySelector('#pres-form');
  const selClubs = () => [...f.querySelectorAll('[name=club]:checked')];
  const dest = () => { const o = [...f.querySelectorAll('[name=org]:checked')].map((x) => x.value); D.org = o; D.clubs = selClubs().map((x) => x.value);
    view.querySelector('#pr-cp').hidden = !o.includes('clubes');
    const txt = o.map((k) => (k === 'clubes' && D.clubSel ? (D.clubs.length ? selClubs().map((x) => x.dataset.n).join(', ') : tx('(aukeratu klubak)', '(elige los clubes)')) : orgLab(k)));
    view.querySelector('#pr-dest').innerHTML = o.length ? `➜ ${tx('Bidaliko zaie', 'Se enviará a')}: <b>${esc(txt.join(' · '))}</b>` : `<span class="alert-line">${tx('Aukeratu norentzat den.', 'Elige a quién va dirigida.')}</span>`; };
  f.addEventListener('change', dest); dest();
  view.querySelectorAll('[data-cs]').forEach((b) => { b.onclick = () => { D.clubSel = b.dataset.cs === '1'; view.querySelectorAll('[data-cs]').forEach((x) => x.classList.toggle('on', x === b)); view.querySelector('.club-list').hidden = !D.clubSel; dest(); }; });
  view.querySelector('#pr-all').onclick = () => { const all = [...f.querySelectorAll('[name=org]')]; const on = !all.every((x) => x.checked); all.forEach((x) => { x.checked = on; }); dest(); };
  f.titulo.oninput = () => { D.titulo = f.titulo.value; };
  const cm = comp.bind(view); cm.textarea.value = D.texto; cm.textarea.addEventListener('input', () => { D.texto = cm.textarea.value; });
  f.onsubmit = async (e) => {
    e.preventDefault(); dest();
    if (!D.org.length) return C.toast(tx('Aukeratu norentzat den.', 'Elige a quién va dirigida.'), 'error');
    const soloSel = D.org.includes('clubes') && D.clubSel;
    if (soloSel && !D.clubs.length) return C.toast(tx('Aukeratu klubak.', 'Elige los clubes.'), 'error');
    if (!f.titulo.value.trim()) return C.toast(tx('Idatzi gaia.', 'Escribe el asunto.'), 'error');
    const btn = view.querySelector('#pr-send'); btn.disabled = true; btn.textContent = tx('Igotzen…', 'Subiendo…');
    try {
      const adjuntos = []; for (const x of cm.files()) adjuntos.push(await upload(x, { tipo: 'presidencia' }));
      const d = { titulo_eu: '', titulo_es: '', texto_eu: '', texto_es: '' };
      d['titulo_' + L()] = f.titulo.value.trim(); d['texto_' + L()] = cm.text();
      await traducirPares(C.api, d, [['titulo_eu', 'titulo_es'], ['texto_eu', 'texto_es']]);
      // Clubes elegidos: «club:<id>» (si además va a la Asamblea o a todos los clubes, basta con «club»)
      const todosClubs = D.org.includes('asamblea') || (D.org.includes('clubes') && !soloSel);
      const roles = new Set(D.org.filter(orgOk).filter((k) => !(k === 'clubes' && soloSel)).map((k) => ORGANOS.find((o) => o.k === k).rol));
      const extra = soloSel && !todosClubs ? D.clubs.map((id) => 'club:' + id) : [];
      const clubesNom = soloSel ? selClubs().map((x) => x.dataset.n) : [];
      await C.api.addComm({ ...d, enlace: '', presidencia: true, organos: D.org, adjuntos, destinatarios: [...roles, ...extra, 'presidente', 'admin'],
        asamblea: D.org.includes('asamblea'), clubIds: soloSel ? D.clubs : [], clubesNom, avisarEmail: true, avisarPush: true }, C.S.user.uid);
      Object.assign(D, { titulo: '', texto: '', org: ['asamblea'], clubSel: false, clubs: [] });
      C.toast(tx('Bidalita.', 'Enviada.'), 'ok'); location.hash = hI('presidencia/enviadas');
    } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Bidali', 'Enviar'); }
  };
}

// ---------------------------------------------------------------------
//  v20 · ASAMBLEA GENERAL: correos (hasta 3 por club) y votos
//  Los editan el personal GIF, el administrador/a y el presidente/a (config/asamblea).
// ---------------------------------------------------------------------
export const ASAMBLEA_BASE = {
  copias: ['info@gif.eus', 'presidentea@gif.eus'],
  clubes: [
    ['Aloña Mendi K.E.', 'N', 5, ['igeriketa.alona@gmail.com']],
    ['Atlético San Sebastián', 'N', 3, ['administracion@atletico-ss.org']],
    ['Buruntzaldea IKT', 'N', 3, ['info@buruntzaldeaikt.eus']],
    ['C.D. Fortuna', 'N', 4, ['igeriketa@cdfortunake.com']],
    ['C.D.N. Bidasoa XXI', 'N', 5, ['info@bidasoa21.org']],
    ['C.D.N. Urpolozaleak (Waterpolo Donostia)', 'W', 5, ['wpolodonostia@gmail.com']],
    ['C.N. Bergara', 'N', 5, ['bergaraie@gmail.com']],
    ['C.N. Easwim', 'N A W', 5, ['easwim@easwim.com']],
    ['C.N. Izarraitz', 'N', 5, ['izarraitz.ie@hotmail.com']],
    ['C.N. Legazpi', 'N', 1, ['legazpiigerielkartea@gmail.com']],
    ['C.N. Zubi-Aurre', 'N', 5, ['info@zubiaurreigerielkartea.eus']],
    ['CD Esepetres (SP3)', 'N', 1, ['sp3swim@gmail.com']],
    ['CD WP Urgara Txingudi', 'N W', 3, ['urgaratxingudi@gmail.com']],
    ['Eibar Igerixan', 'N A', 5, ['eibarigerixan@gmail.com']],
    ['Hernani Kirol E.', 'N', 3, ['info@igeriketahernani.eus']],
    ['Igartza I.K.E.', 'N', 4, ['igartza@igartzaigeriketa.com']],
    ['Kairoscore', 'N', 3, ['info@kairoscore.com']],
    ['Konporta', 'N', 1, ['administracion@konporta.com']],
    ['Ordizia K.E.', 'N', 5, ['ordizia@ordiziaigeri.com', 'komunikazioa@ordiziaigeri.com']],
    ['Taosa Igeriketa Kluba', 'N', 3, ['taosaigeritaldea@gmail.com']],
    ['Tolosaldea Usabal Igeri Kirol Taldea', 'N', 5, ['info@tolosaldeaikt.eus']],
    ['Urbat IKE', 'W', 4, ['eibarko.urbat.ike@gmail.com']],
    ['Zarautz Balea I.K.', 'N', 5, ['info@zarautzigeriketa.com']],
  ].map(([nombre, disc, votos, correos]) => ({ nombre, disc: disc.split(' '), votos, correos })),
};
const DISC_TXT = { N: ['Igeriketa', 'Natación'], A: ['Igeriketa artistikoa', 'Natación artística'], W: ['Waterpoloa', 'Waterpolo'] };
const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
export async function viewAsamblea(view, alive) {
  const C = X.C;
  if (!C.isStaff() && !C.hasRole('presidente')) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  const up = C.isStaff() ? hI('') : hI('presidencia');
  view.innerHTML = back(up) + loading();
  let A = null; try { A = await C.api.colGet('config', 'asamblea'); } catch (e) { toastErr(e); }
  if (!alive()) return;
  if (!A?.clubes?.length) A = JSON.parse(JSON.stringify(ASAMBLEA_BASE));
  if (!A.copias?.length) A.copias = [...ASAMBLEA_BASE.copias];
  const guardado = JSON.stringify(A);
  const draw = () => {
    const tot = A.clubes.reduce((s, c) => s + (+c.votos || 0), 0);
    view.innerHTML = back(up) + `<h1>🗳️ ${tx('Batzar Nagusia', 'Asamblea General')}</h1>
      <p class="fine">${tx('Batzarrera bidaltzen dena jasotzen duten helbideak (gehienez 3 klub bakoitzeko). GIFeko langileek eta lehendakaritzak alda ditzakete.', 'Correos que reciben lo que se envía a la Asamblea (hasta 3 por club). Lo pueden cambiar el personal GIF y la presidencia.')}</p>
      <div class="card asam">
        <div class="asam-h"><span>${tx('Kluba', 'Club')}</span><span>${tx('Botoak', 'Votos')}</span></div>
        ${A.clubes.map((c, i) => `<div class="asam-c" data-i="${i}">
          <div class="asam-top"><input class="asam-n" data-k="nombre" value="${esc(c.nombre)}" maxlength="80" aria-label="${tx('Kluba', 'Club')}">
            <input class="asam-v" data-k="votos" type="number" min="0" max="20" value="${+c.votos || 0}" aria-label="${tx('Botoak', 'Votos')}">
            <button type="button" class="icon-btn" data-del-c="${i}" title="${tx('Kendu', 'Quitar')}">🗑️</button></div>
          <div class="asam-d">${Object.keys(DISC_TXT).map((d) => `<label class="check"><input type="checkbox" data-d="${d}" ${(c.disc || []).includes(d) ? 'checked' : ''}> ${tx(...DISC_TXT[d])}</label>`).join('')}</div>
          <div class="asam-m">${(c.correos || []).map((m, j) => `<span class="mail-chip">${esc(m)} <button type="button" data-del-m="${i}:${j}" aria-label="✕">✕</button></span>`).join('')}
            ${(c.correos || []).length < 3 ? `<span class="mail-add"><input type="email" placeholder="${tx('helbide berria', 'correo nuevo')}" data-new="${i}"><button type="button" class="chip" data-add="${i}">＋</button></span>` : ''}</div></div>`).join('')}
        <div class="asam-tot"><b>${tx('Guztira', 'Total')} · ${A.clubes.length} ${tx('klub', 'clubes')}</b><b>${tot} ${tx('boto', 'votos')}</b></div>
        <button type="button" class="btn secondary" id="as-addc">＋ ${tx('Kluba gehitu', 'Añadir club')}</button></div>
      <div class="card"><h3>${tx('Kopia finkoak', 'Copias fijas')}</h3><p class="fine">${tx('Batzarrera bidaltzen den guztian kopia jasotzen dute.', 'Reciben copia de todo lo que se envía a la Asamblea.')}</p>
        <div class="asam-m">${A.copias.map((m) => `<span class="mail-chip">🔒 ${esc(m)}</span>`).join('')}</div></div>
      <button class="btn" id="as-save"></button>`;
    const btn = view.querySelector('#as-save');
    const est = () => { const dirty = JSON.stringify(A) !== guardado0; btn.className = 'btn ' + (dirty ? 'save-dirty' : 'save-ok'); btn.textContent = dirty ? tx('Aldaketak gorde', 'Guardar cambios') : '✓ ' + tx('Gordeta', 'Guardado'); btn.disabled = !dirty; };
    est();
    view.querySelectorAll('.asam-c').forEach((row) => { const c = A.clubes[+row.dataset.i];
      row.querySelectorAll('[data-k]').forEach((inp) => { inp.oninput = () => { c[inp.dataset.k] = inp.dataset.k === 'votos' ? Math.max(0, +inp.value || 0) : inp.value; est(); }; inp.onchange = draw; });
      row.querySelectorAll('[data-d]').forEach((cb) => { cb.onchange = () => { c.disc = Object.keys(DISC_TXT).filter((d) => row.querySelector(`[data-d="${d}"]`).checked); est(); }; }); });
    view.querySelectorAll('[data-del-m]').forEach((b) => { b.onclick = () => { const [i, j] = b.dataset.delM.split(':').map(Number); A.clubes[i].correos.splice(j, 1); draw(); }; });
    view.querySelectorAll('[data-add]').forEach((b) => { const i = +b.dataset.add; const inp = view.querySelector(`[data-new="${i}"]`);
      const add = () => { const m = inp.value.trim().toLowerCase(); if (!mailOk(m)) return C.toast(tx('Helbide hori ez da zuzena.', 'Ese correo no es correcto.'), 'error');
        const c = A.clubes[i]; c.correos = [...new Set([...(c.correos || []), m])].slice(0, 3); draw(); };
      b.onclick = add; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; });
    view.querySelectorAll('[data-del-c]').forEach((b) => { b.onclick = () => { A.clubes.splice(+b.dataset.delC, 1); draw(); }; });
    view.querySelector('#as-addc').onclick = () => { A.clubes.push({ nombre: '', disc: ['N'], votos: 1, correos: [] }); draw(); view.querySelector('.asam-c:last-of-type .asam-n')?.focus(); };
    btn.onclick = async () => { btn.disabled = true; btn.textContent = tx('Gordetzen…', 'Guardando…');
      try { A.clubes = A.clubes.filter((c) => c.nombre.trim()); await C.api.colSet('config', 'asamblea', { clubes: A.clubes, copias: A.copias, actualizado: Date.now(), por: C.S.user.uid }, false);
        guardado0 = JSON.stringify(A); C.toast(tx('Gordeta.', 'Guardado.'), 'ok'); draw(); } catch (e) { toastErr(e); est(); } };
  };
  let guardado0 = guardado;
  draw();
}
