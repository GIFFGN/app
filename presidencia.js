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

/** Destinatarios: órgano → rol de la app */
export const ORGANOS = [
  { k: 'asamblea', rol: 'club', eu: 'Batzar Nagusia (klubak)', es: 'Asamblea General (clubes)', main: true },
  { k: 'junta', rol: 'directivo', eu: 'Zuzendaritza Batzordea', es: 'Junta Directiva', main: true },
  { k: 'juez', rol: 'juez', eu: 'Epaile estamentua', es: 'Estamento arbitral' },
  { k: 'ctgn', rol: 'ctgn', eu: 'GITZ kirolariak', es: 'Deportistas CTGN' },
  { k: 'tecnico', rol: 'tecnico', eu: 'Teknikariak', es: 'Personal técnico' },
  { k: 'personal', rol: 'personal', eu: 'GIFeko langileak', es: 'Personal GIF' },
  { k: 'usuario', rol: 'usuario', eu: 'Erabiltzaile guztiak', es: 'Todas las personas usuarias' },
];
const L = () => X.C.S.lang;
const hI = (x) => X.C.href('intranet', L(), x);
const orgLab = (k) => { const o = ORGANOS.find((x) => x.k === k); return o ? o[L()] : k; };
/** Nombre del apartado de Documentación según el colectivo */
export const apartadoPres = (col) => (col === 'club' ? tx('Batzar Nagusia', 'Asamblea General') : col === 'directivo' ? tx('Zuzendaritza Batzordea', 'Junta Directiva') : tx('Lehendakaritza', 'Presidencia'));

export async function viewPresidencia(view, alive, parts) {
  const C = X.C;
  if (!C.hasRole('presidente')) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  if (parts[1] === 'enviar') return enviar(view);
  if (parts[1] === 'enviadas') return enviadas(view, alive);
  view.innerHTML = back(C.href('home', L())) + `<h1>🏛️ ${tx('Lehendakaritza', 'Presidencia')}</h1><div class="mi-list">
    ${card(hI('presidencia/enviar'), '📣', tx('Komunikazioa bidali', 'Enviar comunicación'), tx('Batzar Nagusia · Zuzendaritza Batzordea…', 'Asamblea General · Junta Directiva…'))}
    ${card(hI('presidencia/enviadas'), '📂', tx('Bidalitako komunikazioak', 'Comunicaciones enviadas'), '')}
    ${card(C.href('liquidaciones', L()), '🧾', tx('Likidazioak', 'Liquidaciones'), tx('Likidazio berria · Nireak', 'Nueva liquidación · Mis liquidaciones'))}
    ${card(hI(''), '🏛️', tx('GIF kudeaketa', 'Gestión GIF'), tx('Langileen sarbide berdinak', 'Los mismos accesos que el personal GIF'))}
  </div>`;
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
  <small>${X.C.fmtDate(c.fecha)}${conDest ? ' · ' + esc((c.organos || []).map(orgLab).join(', ')) : ''}${(c.adjuntos || []).length ? ' · 📎 ' + c.adjuntos.length : ''}</small></span><span class="mi-go">›</span></a>`;

/** Lista del apartado de Documentación de un colectivo (ordenada por fecha) */
export async function presDocs(view, alive, col, backHref) {
  const C = X.C; view.innerHTML = back(backHref) + loading();
  let l = [];
  try { l = (await C.api.colList('comunicaciones', [['destinatarios', 'array-contains', col]], ['fecha', 'desc'], 300)).filter((c) => c.presidencia); }
  catch (e) { if (alive()) view.innerHTML = back(backHref) + notice(C.errMsg(e) || e.message); return; }
  if (!alive()) return;
  const st = (C.S.presD ||= {});
  const todo = l; const draw = () => { l = todo.filter((c) => enTemporada(st, c.fecha) && coincide(st, c.titulo_eu, c.titulo_es));
  view.innerHTML = back(backHref) + `<h1>🏛️ ${esc(apartadoPres(col))}</h1>${seasonBar(st)}${filtros({ st })}
    <p class="fine">${col === 'club' ? tx('Lehendakaritzak Batzar Nagusiari (klub guztiei) bidalitakoa: deialdiak, dokumentuak…', 'Lo que la presidencia envía a la Asamblea General (todos los clubes): convocatorias, documentos…')
      : col === 'directivo' ? tx('Lehendakaritzak Zuzendaritza Batzordeari bidalitakoa.', 'Lo que la presidencia envía a la Junta Directiva.') : tx('Lehendakaritzak bidalitakoa.', 'Lo que envía la presidencia.')}</p>
    <div class="card">${l.length ? l.map((c) => fila(c, false)).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
  bindSeason(view, st, draw); bindFiltros(view, st, draw); };
  draw();
}

const D = { org: ['asamblea'], titulo: '', texto: '' };
function enviar(view) {
  const C = X.C; const comp = composer('pr', { opcional: true, rows: 6 });
  view.innerHTML = back(hI('presidencia')) + `<h1>📣 ${tx('Komunikazioa bidali', 'Enviar comunicación')}</h1>
    <form class="card form" id="pr-f">
      <fieldset class="aud-pick"><legend>${tx('Norentzat', 'Para')}</legend>
        <div class="org-main">${ORGANOS.filter((o) => o.main).map((o) => `<label class="check org-big"><input type="checkbox" name="org" value="${o.k}" ${D.org.includes(o.k) ? 'checked' : ''}> <b>${esc(o[L()])}</b></label>`).join('')}</div>
        <div class="org-rest">${ORGANOS.filter((o) => !o.main).map((o) => `<label class="check"><input type="checkbox" name="org" value="${o.k}" ${D.org.includes(o.k) ? 'checked' : ''}> ${esc(o[L()])}</label>`).join('')}</div>
        <button type="button" class="chip" id="pr-all">${tx('Guztiak markatu / kendu', 'Marcar / desmarcar todos')}</button>
      </fieldset>
      <p class="pres-dest" id="pr-dest"></p>
      <label>${tx('Gaia', 'Asunto')}<input name="titulo" maxlength="140" value="${esc(D.titulo)}" required></label>
      ${comp.html}
      <p class="fine">${tx('Idazten ez den hizkuntzara automatikoki itzultzen da. Mugikorrean eta posta elektronikoz abisatzen da (erabiltzaileei, mugikorrean bakarrik). Ezin zaio erantzun.', 'Se traduce automáticamente al otro idioma. Se avisa al móvil y por correo (a las personas usuarias, solo al móvil). No se puede responder.')}</p>
      <button class="btn" id="pr-send">${tx('Bidali', 'Enviar')}</button>
    </form>`;
  const f = view.querySelector('#pr-f');
  const dest = () => { const o = [...f.querySelectorAll('[name=org]:checked')].map((x) => x.value); D.org = o;
    view.querySelector('#pr-dest').innerHTML = o.length ? `➜ ${tx('Bidaliko zaie', 'Se enviará a')}: <b>${esc(o.map(orgLab).join(' · '))}</b>` : `<span class="alert-line">${tx('Aukeratu norentzat den.', 'Elige a quién va dirigida.')}</span>`; };
  f.addEventListener('change', dest); dest();
  view.querySelector('#pr-all').onclick = () => { const all = [...f.querySelectorAll('[name=org]')]; const on = !all.every((x) => x.checked); all.forEach((x) => { x.checked = on; }); dest(); };
  f.titulo.oninput = () => { D.titulo = f.titulo.value; };
  const cm = comp.bind(view); cm.textarea.value = D.texto; cm.textarea.addEventListener('input', () => { D.texto = cm.textarea.value; });
  f.onsubmit = async (e) => {
    e.preventDefault(); dest();
    if (!D.org.length) return C.toast(tx('Aukeratu norentzat den.', 'Elige a quién va dirigida.'), 'error');
    if (!f.titulo.value.trim()) return C.toast(tx('Idatzi gaia.', 'Escribe el asunto.'), 'error');
    const btn = view.querySelector('#pr-send'); btn.disabled = true; btn.textContent = tx('Igotzen…', 'Subiendo…');
    try {
      const adjuntos = []; for (const x of cm.files()) adjuntos.push(await upload(x, { tipo: 'presidencia' }));
      const d = { titulo_eu: '', titulo_es: '', texto_eu: '', texto_es: '' };
      d['titulo_' + L()] = f.titulo.value.trim(); d['texto_' + L()] = cm.text();
      await traducirPares(C.api, d, [['titulo_eu', 'titulo_es'], ['texto_eu', 'texto_es']]);
      const roles = [...new Set(D.org.map((k) => ORGANOS.find((o) => o.k === k).rol))];
      await C.api.addComm({ ...d, enlace: '', presidencia: true, organos: D.org, adjuntos, destinatarios: [...roles, 'presidente', 'admin'], avisarEmail: true, avisarPush: true }, C.S.user.uid);
      D.titulo = ''; D.texto = ''; D.org = ['asamblea'];
      C.toast(tx('Bidalita.', 'Enviada.'), 'ok'); location.hash = hI('presidencia/enviadas');
    } catch (err) { toastErr(err); btn.disabled = false; btn.textContent = tx('Bidali', 'Enviar'); }
  };
}
