// =====================================================================
//  v24 · REDES SOCIALES (ítem 91)
//  Quién: personal GIF, administrador/a y la casilla «Comunicación y redes».
//  · Competiciones: una imagen por sede con el equipo arbitral (plantilla SVG
//    de la federación) + texto en euskera y castellano.
//  · Convocatorias: CTGN, Euskal Selekzioa (FVN) y Selección guipuzcoana.
//  · Récords y mejores marcas: foto recortada en el dispositivo.
//  La app no publica en las redes: se descargan las imágenes y se copia el texto.
// =====================================================================
import { X, tx, esc, back, loading, notice, compsCalendario, toastErr } from './ext-common.js';
import { imagenCompeticion, imagenesConvocatoria, imagenMarca, quitarFondo, fotoTal, descargar, PUESTOS_R, fechaEu } from './redes-img.js';
import { clubDe, clubNames } from './fed-content.js';

const C = () => X.C;
export const puedeRedes = () => C().isStaff() || C().perm('redes');
const tcase = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia');
const MESG = ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'];
const AST = ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dd = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d, w: new Date(y, m - 1, d).getDay() }; };
const euFecha = (iso) => { const f = dd(iso); return `${MESG[f.m - 1][0].toUpperCase() + MESG[f.m - 1].slice(1)} ${f.d}an, ${AST[f.w]}`; };
const esFecha = (iso) => { const f = dd(iso); return `${DIA[f.w]} ${f.d} de ${MES[f.m - 1]}`; };
const NUM_EU = ['', 'egoitza bakarrean', 'bi egoitzatan', 'hiru egoitzatan', 'lau egoitzatan', 'bost egoitzatan', 'sei egoitzatan'];
const NUM_ES = ['', 'en una sede', 'en dos sedes', 'en tres sedes', 'en cuatro sedes', 'en cinco sedes', 'en seis sedes'];
const ZONA_EU = ['', '1. gunea', '2. gunea', '3. gunea', '4. gunea'];

function tarjetaSalida(view, canvases, nombre, textos) {
  let i = 0;
  const box = view.querySelector('#out');
  box.innerHTML = `<div class="red-car"><div id="rc-cv"></div>${canvases.length > 1 ? `<div class="red-nav"><button type="button" data-mv="-1">‹</button><span id="rc-n"></span><button type="button" data-mv="1">›</button></div>` : ''}
    <div class="two"><button type="button" class="btn secondary" id="rc-one">⬇ ${tx('Hau deskargatu', 'Descargar esta')}</button><button type="button" class="btn" id="rc-all">⬇ ${tx('Guztiak deskargatu', 'Descargar todas')} (${canvases.length})</button></div></div>
    <div class="red-tx"><label>${tx('Testua (euskaraz)', 'Texto (euskera)')}<textarea rows="10" id="t-eu">${esc(textos[0])}</textarea></label><button type="button" class="btn small secondary" data-cp="t-eu">📋 ${tx('Kopiatu', 'Copiar')}</button>
    <label>${tx('Testua (gaztelaniaz)', 'Texto (castellano)')}<textarea rows="10" id="t-es">${esc(textos[1])}</textarea></label><button type="button" class="btn small secondary" data-cp="t-es">📋 ${tx('Kopiatu', 'Copiar')}</button></div>`;
  const show = () => { const h = box.querySelector('#rc-cv'); h.innerHTML = ''; const cv = canvases[i]; cv.className = 'red-cv'; h.appendChild(cv); const n = box.querySelector('#rc-n'); if (n) n.textContent = `${i + 1} / ${canvases.length}`; };
  box.querySelectorAll('[data-mv]').forEach((b) => { b.onclick = () => { i = (i + Number(b.dataset.mv) + canvases.length) % canvases.length; show(); }; });
  box.querySelector('#rc-one').onclick = () => descargar(canvases[i], `${nombre}-${i + 1}.png`);
  box.querySelector('#rc-all').onclick = () => canvases.forEach((cv, k) => setTimeout(() => descargar(cv, `${nombre}-${k + 1}.png`), k * 450));
  box.querySelectorAll('[data-cp]').forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(box.querySelector('#' + b.dataset.cp).value); C().toast(tx('Kopiatuta', 'Copiado'), 'ok'); } catch (err) { toastErr(err); } }; });
  show(); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const autCheck = () => `<label class="check aut-box"><input type="checkbox" id="aut"> ${tx('Deitutako guztien irudi-baimena daukat (adingabeen kasuan, familiena).', 'Tengo la autorización de imagen de todas las personas que salen (las familias, en el caso de menores).')}</label>`;

export async function viewRedes(view, alive, extra) {
  const c = C();
  const tab = String(extra || '').split('/')[0] || 'comp';
  // v24: los técnicos/as CTGN hacen la convocatoria de tecnificación con las fichas del CTGN
  if (tab === 'ctgn' && c.S.user && (puedeRedes() || c.isCTGNMgr())) {
    view.innerHTML = back(c.href('ctgn', c.S.lang)) + `<h1>📣 ${tx('Teknifikazio deialdia', 'Convocatoria de tecnificación')}</h1><div id="red-body">${loading()}</div>`;
    let at = []; try { at = (await c.api.colList('ctgnAtletas', [['activo', '==', true]], null, 500)).map((a) => ({ nombre: a.nombre, club: clubDe(a.club)?.n || a.club || '', sexo: a.sexo })); } catch (e) { console.warn(e); }
    return redesConv(view.querySelector('#red-body'), alive, { tipo: 'ctgn', fijo: true, atletas: at });
  }
  if (!c.S.user || !puedeRedes()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  const tabs = [['comp', '📅', tx('Txapelketak', 'Competiciones')], ['conv', '📣', tx('Deialdiak', 'Convocatorias')], ['marca', '🏆', tx('Errekorrak eta markak', 'Récords y marcas')]];
  view.innerHTML = back(c.href('intranet', c.S.lang, 'g/comunicar')) + `<h1>📱 ${tx('Sare sozialak', 'Redes sociales')}</h1>
    <div class="seg red-tabs">${tabs.map(([k, ic, t]) => `<a class="${k === tab ? 'on' : ''}" href="${c.href('redes', c.S.lang, k)}">${ic} ${t}</a>`).join('')}</div><div id="red-body">${loading()}</div>`;
  const body = view.querySelector('#red-body');
  if (tab === 'conv') return redesConv(body, alive, { tipo: 'fvn' });
  if (tab === 'marca') return redesMarca(body, alive);
  return redesComp(body, alive);
}

// ---------- 1) competiciones ----------
async function redesComp(body, alive) {
  const c = C();
  const [comps, fichas] = await Promise.all([compsCalendario(), c.api.colList('arbFichas', [], null, 1000).catch(() => [])]);
  if (!alive()) return;
  const hoy = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const prox = comps.filter((x) => (x.fin || x.inicio) >= hoy && (x.sedes || []).length).slice(0, 40);
  const st = (c.S.redesComp ||= {});
  body.innerHTML = `<form class="card form" id="rf"><label>${tx('Txapelketa', 'Competición')}<select name="comp">${prox.map((x, i) => `<option value="${i}" ${st.id === x.id ? 'selected' : ''}>${x.inicio.split('-').reverse().join('/')} · ${esc(c.S.lang === 'es' ? x.nombre_es : x.nombre)}</option>`).join('')}</select></label>
    <div id="sedes"></div><datalist id="arb-n">${fichas.map((f) => `<option value="${esc(f.nombre)}">`).join('')}</datalist>
    <p class="fine">${tx('Datuak egutegitik datoz (egoitza, kiroldegia, antolatzailea, ordua). Izendapena: idatzi izenak edo aukeratu zerrendatik. Bi postu dituena bi aldiz ateratzen da.', 'Los datos salen del calendario (sede, polideportivo, organizador, hora). Designación: escribe los nombres o elígelos de la lista. Quien tiene dos puestos sale dos veces.')}</p>
    <button class="btn" id="rgen">🖼️ ${tx('Irudiak sortu', 'Generar imágenes')}</button></form><div id="out"></div>`;
  if (!prox.length) { body.querySelector('#rf').innerHTML = notice(tx('Ez dago txapelketarik egutegian.', 'No hay competiciones en el calendario.')); return; }
  const f = body.querySelector('#rf');
  const def = () => [{ puesto: 'nagusia', nombre: '' }, { puesto: 'irteera', nombre: '' }, { puesto: 'estilo', nombre: '' }, { puesto: 'zuzendari', nombre: '' }];
  const draw = () => {
    const x = prox[f.comp.value]; st.id = x.id; st.per ||= {};
    body.querySelector('#sedes').innerHTML = x.sedes.map((s, si) => { const k = x.id + '|' + si; const per = (st.per[k] ||= def());
      return `<fieldset class="red-sede"><legend>${s.num ? s.num + '. ' : ''}${esc(tcase(s.lugar))} · ${esc(tcase(s.kiroldegia) || '—')} · ${esc(s.hora || '—')}</legend>
        ${per.map((p, pi) => `<div class="red-per"><select data-k="${esc(k)}" data-i="${pi}" data-f="puesto">${PUESTOS_R.map((q) => `<option value="${q.id}" ${p.puesto === q.id ? 'selected' : ''}>${esc(q[c.S.lang])}</option>`).join('')}</select>
          <input list="arb-n" data-k="${esc(k)}" data-i="${pi}" data-f="nombre" value="${esc(p.nombre)}" placeholder="${tx('Izen-abizenak', 'Nombre y apellidos')}"><button type="button" class="x" data-rm="${esc(k)}|${pi}" aria-label="✕">✕</button></div>`).join('')}
        <button type="button" class="link" data-add="${esc(k)}">＋ ${tx('Pertsona gehitu', 'Añadir persona')}</button></fieldset>`; }).join('');
  };
  f.comp.onchange = draw; draw();
  f.addEventListener('input', (e) => { const t = e.target; if (!t.dataset.k) return; st.per[t.dataset.k][+t.dataset.i][t.dataset.f] = t.value; });
  f.addEventListener('change', (e) => { const t = e.target; if (!t.dataset.k) return; st.per[t.dataset.k][+t.dataset.i][t.dataset.f] = t.value; });
  f.addEventListener('click', (e) => { const a = e.target.closest('[data-add]'); const r = e.target.closest('[data-rm]');
    if (a) { st.per[a.dataset.add].splice(st.per[a.dataset.add].length - 1, 0, { puesto: 'estilo', nombre: '' }); draw(); }
    if (r) { const [k1, k2, i] = r.dataset.rm.split('|'); const k = k1 + '|' + k2; st.per[k].splice(+i, 1); draw(); } });
  f.onsubmit = async (e) => {
    e.preventDefault(); const x = prox[f.comp.value]; const btn = body.querySelector('#rgen'); btn.disabled = true; btn.textContent = tx('Sortzen…', 'Generando…');
    try {
      const cvs = [];
      for (let si = 0; si < x.sedes.length; si++) { const s = x.sedes[si]; const o = clubDe(s.organizador);
        cvs.push(await imagenCompeticion(x, s, st.per[x.id + '|' + si] || [], { last: si === x.sedes.length - 1, organizador: o?.n || tcase(s.organizador) })); }
      tarjetaSalida(body, cvs, `txapelketa-${x.inicio}`, textosComp(x));
    } catch (err) { console.error(err); toastErr(err); }
    btn.disabled = false; btn.textContent = '🖼️ ' + tx('Irudiak sortu', 'Generar imágenes');
  };
}
function textosComp(x) {
  const n = x.sedes.length; const one = n === 1; const s0 = x.sedes[0] || {};
  const lin = (l) => x.sedes.map((s) => `➡️ ${s.num ? (l === 'eu' ? ZONA_EU[+s.num] : 'Zona ' + s.num) + ': ' : ''}${tcase(s.lugar)}${one && s.kiroldegia ? ` (${tcase(s.kiroldegia)})` : ''}${s.hora ? ' - ' + s.hora : ''}`).join('\n');
  const eu = `📅 ${x.nombre.toUpperCase()} 📅\n\n${euFecha(x.inicio)}, ${x.nombre} izango da${one ? '' : ', ' + (NUM_EU[n] || n + ' egoitzatan')}. 🏊\n\n${lin('eu')}\n\nZorte on guztioi! 💙`;
  const es = `📅 ${String(x.nombre_es || x.nombre).toUpperCase()} 📅\n\nEl ${esFecha(x.inicio)} se celebra ${/^(trofeo|campeonato|festival|gala|open)/i.test(x.nombre_es || '') ? 'el' : 'la'} ${x.nombre_es || x.nombre}${one ? '' : ', ' + (NUM_ES[n] || 'en ' + n + ' sedes')}. 🏊\n\n${lin('es')}\n\nZorte on guztioi! 💙`;
  return [eu, es];
}

// ---------- 2) convocatorias (también se usa desde el CTGN y la Selección) ----------
const CATS = ['Alebin', 'Infantil', 'Kadete', 'Junior', 'Senior', 'Absolutu', 'Master'];
const SEXH = { gizonak: 'GIZONAK', emakumeak: 'EMAKUMEAK', mistoa: 'MISTOA' };
/** opts: { tipo: 'ctgn'|'fvn'|'gif', atletas: [{nombre, club, sexo}] (si viene, se elige de la lista), datos: {...} (prerrelleno), fijo: bool } */
export async function redesConv(body, alive, opts = {}) {
  const c = C();
  const st = { tipo: opts.tipo || 'fvn', l1: '', l2: '', l3: '', fecha: '', hora: '', lugar: '', grupos: [{ cat: 'Junior', sex: 'gizonak', items: [] }], ...(opts.datos || {}) };
  let lista = opts.atletas || null;
  if (!lista) { try { lista = (await c.api.colList('seleccionDeportistas', [], null, 2000)).map((d) => ({ nombre: [d.nombre, d.apellidos].filter(Boolean).join(' '), club: d.club || '', sexo: d.sexo || '' })); } catch { lista = []; } }
  if (!alive()) return;
  const defs = { ctgn: ['', 'GIPUZKOAKO IGERIKETA TEKNIFIKAZIO ZENTROA'], fvn: ['', 'EUSKAL SELEKZIOKO DEIALDIA'], gif: ['', 'GIPUZKOAKO SELEKZIOA'] };
  const draw = () => {
    body.innerHTML = `<form class="card form" id="cf">
      ${opts.fijo ? '' : `<div class="chips">${[['fvn', 'Euskal Selekzioa (FVN)'], ['gif', tx('Gipuzkoako selekzioa', 'Selección guipuzcoana')], ['ctgn', 'GITZ · CTGN']].map(([k, l]) => `<button type="button" class="chip ${st.tipo === k ? 'on' : ''}" data-tipo="${k}">${l}</button>`).join('')}</div>`}
      <label>${tx('1. lerroa (izenburua)', 'Línea 1 (título)')}<input name="l1" value="${esc(st.l1)}" placeholder="${st.tipo === 'ctgn' ? 'INFANTIL ETA JUNIOR MAILAKO TEKNIFIKAZIOA' : 'HAUR ETA JUNIOR MAILAKO'}"></label>
      <label>${tx('2. lerroa', 'Línea 2')}<input name="l2" value="${esc(st.l2 || defs[st.tipo][1])}"></label>
      <label>${st.tipo === 'ctgn' ? tx('Kiroldegia (herria)', 'Polideportivo (localidad)') : tx('3. lerroa (txapelketa)', 'Línea 3 (competición)')}<input name="l3" value="${esc(st.l3)}" placeholder="${st.tipo === 'ctgn' ? 'Paco Yoldi kiroldegia (Donostia)' : 'AUTONOMIEN ARTEKO ESPAINIAKO TXAPELKETA'}"></label>
      <div class="two"><label>${tx('Data', 'Fecha')}<input type="date" name="fecha" value="${esc(st.fecha)}"></label><label>${tx('Ordua', 'Hora')}<input type="time" name="hora" value="${esc(st.hora)}"></label></div>
      ${st.tipo !== 'ctgn' ? `<label>${tx('Lekua (aukerakoa)', 'Lugar (opcional)')}<input name="lugar" value="${esc(st.lugar)}"></label>` : ''}
      <h3>${tx('Taldeak (kategoria eta sexua)', 'Grupos (categoría y sexo)')}</h3>
      ${st.grupos.map((g, gi) => `<fieldset class="red-sede"><div class="two"><label>${tx('Kategoria', 'Categoría')}<select data-g="${gi}" data-f="cat">${CATS.map((k) => `<option ${g.cat === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label>${tx('Sexua', 'Sexo')}<select data-g="${gi}" data-f="sex">${Object.keys(SEXH).map((k) => `<option value="${k}" ${g.sex === k ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label></div>
        <p class="fine">${tx('Goiburua', 'Cabecera')}: <b>${esc(`${g.cat} ${SEXH[g.sex]}`.toUpperCase())}</b> · ${g.items.length} ${tx('pertsona', 'personas')}${g.items.length > 8 ? ` · ${Math.ceil(g.items.length / 8)} ${tx('irudi', 'imágenes')}` : ''}</p>
        <div class="red-list">${g.items.map((it, ii) => `<span class="att">${esc(it[0])} · <small>${esc(it[1])}</small> <button type="button" data-rmi="${gi}|${ii}">✕</button></span>`).join('')}</div>
        <div class="red-per"><input list="dl-at" data-addn="${gi}" placeholder="${tx('Izen-abizenak', 'Nombre y apellidos')}"><input list="dl-club" data-addc="${gi}" placeholder="${tx('Kluba', 'Club')}"><button type="button" class="btn small" data-addi="${gi}">＋</button></div>
        ${st.grupos.length > 1 ? `<button type="button" class="link danger" data-rmg="${gi}">${tx('Taldea kendu', 'Quitar grupo')}</button>` : ''}</fieldset>`).join('')}
      <button type="button" class="btn secondary" id="addg">＋ ${tx('Taldea gehitu', 'Añadir grupo')}</button>
      <datalist id="dl-at">${lista.map((a) => `<option value="${esc(a.nombre)}">${esc(a.club)}</option>`).join('')}</datalist><datalist id="dl-club">${clubNames().map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      ${autCheck()}<button class="btn" id="cgen">🖼️ ${tx('Irudiak sortu', 'Generar imágenes')}</button></form><div id="out"></div>`;
  };
  draw();
  const keep = () => { const f = body.querySelector('#cf'); ['l1', 'l2', 'l3', 'fecha', 'hora', 'lugar'].forEach((k) => { if (f[k]) st[k] = f[k].value; }); };
  body.addEventListener('change', (e) => { const t = e.target; if (t.dataset.g !== undefined) { keep(); st.grupos[+t.dataset.g][t.dataset.f] = t.value; draw(); } });
  body.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !body.contains(t)) return;
    if (t.dataset.tipo) { keep(); st.tipo = t.dataset.tipo; st.l2 = ''; draw(); }
    else if (t.id === 'addg') { keep(); st.grupos.push({ cat: 'Junior', sex: 'emakumeak', items: [] }); draw(); }
    else if (t.dataset.rmg) { keep(); st.grupos.splice(+t.dataset.rmg, 1); draw(); }
    else if (t.dataset.rmi) { keep(); const [g, i] = t.dataset.rmi.split('|').map(Number); st.grupos[g].items.splice(i, 1); draw(); }
    else if (t.dataset.addi) { keep(); const gi = +t.dataset.addi; const n = body.querySelector(`[data-addn="${gi}"]`).value.trim(); let cl = body.querySelector(`[data-addc="${gi}"]`).value.trim();
      if (!n) return; if (!cl) cl = lista.find((a) => a.nombre === n)?.club || ''; st.grupos[gi].items.push([n, clubDe(cl)?.n || cl]); draw(); body.querySelector(`[data-addn="${gi}"]`)?.focus(); }
  });
  body.addEventListener('submit', async (e) => {
    e.preventDefault(); keep();
    if (!body.querySelector('#aut').checked) return C().toast(tx('Markatu irudi-baimena lehenik.', 'Marca primero la autorización de imagen.'), 'error');
    const grupos = st.grupos.filter((g) => g.items.length).map((g) => ({ head: `${g.cat} ${SEXH[g.sex]}`.toUpperCase(), items: g.items }));
    if (!grupos.length) return C().toast(tx('Gehitu pertsona bat gutxienez.', 'Añade al menos una persona.'), 'error');
    const btn = body.querySelector('#cgen'); btn.disabled = true;
    try { const cvs = await imagenesConvocatoria({ ...st, grupos }); tarjetaSalida(body, cvs, `deialdia-${st.fecha || 'gif'}`, textosConv(st, grupos)); } catch (err) { console.error(err); toastErr(err); }
    btn.disabled = false;
  });
}
function textosConv(st, grupos) {
  const n = grupos.reduce((a, g) => a + g.items.length, 0); const todos = grupos.flatMap((g) => g.items);
  const lista = n <= 12 ? '\n\n' + todos.map(([a, b]) => `➡️ ${a} - ${b}`).join('\n') : '';
  const cuando = (l) => (st.fecha ? (l === 'eu' ? `${euFecha(st.fecha)}${st.hora ? ', ' + st.hora + 'etan' : ''}` : `El ${esFecha(st.fecha)}${st.hora ? ', a las ' + st.hora : ''}`) : '');
  const tit = [st.l1, st.l2, st.l3].filter(Boolean).join(' ');
  if (st.tipo === 'ctgn') return [
    `⚠️ TEKNIFIKAZIO DEIALDIA ⚠️\n\nGipuzkoako Igeriketa Teknifikazio Zentroak (GITZ) ${st.l1 ? st.l1.toLowerCase() : 'teknifikazio saio'}rako deialdia egin du. 💪🏻\n\n${cuando('eu')}${st.l3 ? ', ' + st.l3 : ''}. 📍${lista || '\n\nDeitutako igerilarien zerrenda osoa irudietan duzue. 👀'}\n\nZorte on guztioi! 💙`,
    `⚠️ CONVOCATORIA DE TECNIFICACIÓN ⚠️\n\nEl Centro de Tecnificación Guipuzcoana de Natación (CTGN) ha convocado una sesión de tecnificación. 💪🏻\n\n${cuando('es')}${st.l3 ? ', ' + st.l3 : ''}. 📍${lista || '\n\nTenéis en las imágenes la lista completa de las personas convocadas. 👀'}\n\nZorte on guztioi! 💙`];
  const [tEu, tEs, quien] = st.tipo === 'gif' ? ['GIPUZKOAKO SELEKZIOAREN DEIALDIA', 'CONVOCATORIA DE LA SELECCIÓN GUIPUZCOANA', 'la Selección guipuzcoana'] : ['EUSKAL SELEKZIOKO DEIALDIA', 'CONVOCATORIA DE LA EUSKAL SELEKZIOA', 'la Euskal Selekzioa'];
  return [`⚠️ ${tEu} ⚠️\n\n${tit}${st.fecha ? ' · ' + cuando('eu') : ''}${st.lugar ? ' · ' + st.lugar : ''}. 🏊\n\nDeialdian ${n} kirolari gipuzkoar daude.${lista || ' Zerrenda osoa irudietan. 👀'}\n\nZorte on guztioi! 💙`,
    `⚠️ ${tEs} ⚠️\n\n${tit}${st.fecha ? ' · ' + cuando('es') : ''}${st.lugar ? ' · ' + st.lugar : ''}. 🏊\n\nEn la convocatoria de ${quien} hay ${n} deportistas de Gipuzkoa.${lista || ' Lista completa en las imágenes. 👀'}\n\nZorte on guztioi! 💙`];
}

// ---------- 3) récords y mejores marcas ----------
const EST = { L: ['metro libre', 'libre'], M: ['metro tximeleta', 'mariposa'], B: ['metro bular', 'braza'], E: ['metro bizkar', 'espalda'], X: ['metro estiloak', 'estilos'] };
const SEXO = { M: ['gizonak', 'masculino'], F: ['emakumeak', 'femenino'], X: ['mistoa', 'mixto'] };
async function redesMarca(body, alive) {
  const c = C();
  const [data, comps] = await Promise.all([c.api.getRecords().catch(() => null), compsCalendario()]);
  if (!alive()) return;
  const R = (data?.lista || []).filter((r) => r.d).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 60);
  const ant = data?.anteriores || {};
  if (!R.length) { body.innerHTML = notice(tx('Ez dago errekorrik.', 'No hay récords.')); return; }
  body.innerHTML = `<form class="card form" id="mf"><label>${tx('Errekorra / marka', 'Récord / marca')}<select name="r">${R.map((r, i) => `<option value="${i}">${r.d.split('-').reverse().join('/')} · ${esc(r.t)} · ${esc(r.ev)} ${r.pool} m · ${r.age === 'ABS' ? 'ABS' : r.age + ' urte'} · ${esc(r.n || r.c)}</option>`).join('')}</select></label><div id="mfields"></div>
    <label>${tx('Argazkia (pertsona edo taldea)', 'Foto (persona o equipo)')}<input type="file" accept="image/*" name="foto"></label>
    <label class="check"><input type="checkbox" name="recortada"> ${tx('Argazkia jada mozketa eginda dago (PNG fondorik gabe)', 'La foto ya está recortada (PNG sin fondo)')}</label>
    <p class="fine">🔒 ${tx('Fondoa gailuan bertan kentzen da; argazkia ez da inora bidaltzen. Lehen aldian pixka bat gehiago behar du.', 'El fondo se quita en el propio dispositivo; la foto no se envía a ningún sitio. La primera vez tarda un poco más.')}</p>
    ${autCheck()}<button class="btn" id="mgen">🖼️ ${tx('Irudia sortu', 'Generar imagen')}</button></form><div id="out"></div>`;
  const f = body.querySelector('#mf'); let o = null;
  const fill = () => {
    const r = R[f.r.value]; const k = [r.pool, r.sex, r.ev, r.age].join('|'); const p = ant[k] && ant[k].nueva === r.t ? ant[k] : null;
    const comp = comps.find((x) => x.inicio <= r.d && (x.fin || x.inicio) >= r.d); const sd = comp?.sedes?.find((s) => r.p && String(s.lugar).toLowerCase().includes(String(r.p).split(' ')[0].toLowerCase())) || comp?.sedes?.[0];
    const m = String(r.ev).match(/^(4X)?(\d+)(\w)$/) || []; const relevo = !!m[1]; const st = EST[m[3]] || ['', ''];
    const corto = (n) => String(n || '').split(/\s+/).slice(0, 2).join(' ');
    o = { record: r.age === 'ABS', fecha: r.d, compAbr: abreviar(comp?.nombre || ''), lugar: tcase(sd?.lugar || r.p || ''), kd: tcase(sd?.kiroldegia || ''), piscina: 'P' + r.pool,
      nombre: relevo ? (r.c || '') : (r.n || ''), club: relevo ? '' : (r.c || ''), dist: relevo ? `4×${m[2]}` : m[2], estilo: st[0], sexo: SEXO[r.sex]?.[0] || '', edad: r.age === 'ABS' ? 'absolutua' : `${r.age} urte`,
      tiempo: r.t, quien: relevo ? (r.c || '') : corto(r.n), anio: r.d.slice(0, 4), prevT: p?.t || '', prevQuien: p ? corto(p.n || p.c) : '', prevAnio: p?.d ? p.d.slice(0, 4) : '', _r: r, _es: st[1] };
    const L = [['compAbr', tx('Txapelketa (laburdura)', 'Competición (abreviada)')], ['lugar', tx('Herria', 'Localidad')], ['kd', tx('Kiroldegia', 'Polideportivo')], ['nombre', tx('Izen osoa', 'Nombre completo')], ['club', tx('Kluba', 'Club')],
      ['estilo', tx('Proba', 'Prueba')], ['tiempo', tx('Denbora', 'Tiempo')], ['quien', tx('Izen laburra', 'Nombre corto')], ['prevT', tx('Aurreko denbora', 'Tiempo anterior')], ['prevQuien', tx('Aurrekoa nork', 'Anterior de quién')], ['prevAnio', tx('Aurrekoaren urtea', 'Año del anterior')]];
    body.querySelector('#mfields').innerHTML = `<p class="fine">${o.record ? '🏆 GIPUZKOAKO ERREKORRA' : '🥇 GIPUZKOAKO MARKA ONENA'}</p><div class="two">${L.map(([k, l]) => `<label>${l}<input data-o="${k}" value="${esc(o[k])}"></label>`).join('')}</div>`;
  };
  f.r.onchange = fill; fill();
  body.querySelector('#mfields').addEventListener('input', (e) => { if (e.target.dataset.o) o[e.target.dataset.o] = e.target.value; });
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!body.querySelector('#aut').checked) return C().toast(tx('Markatu irudi-baimena lehenik.', 'Marca primero la autorización de imagen.'), 'error');
    const btn = body.querySelector('#mgen'); btn.disabled = true; btn.textContent = tx('Sortzen…', 'Generando…');
    try {
      let foto = null; const file = f.foto.files[0];
      if (file) { if (f.recortada.checked || /relevo|4×/.test(o.dist)) foto = await fotoTal(file); else { const q = await quitarFondo(file); foto = q.cv; if (!q.ok) C().toast(tx('Ezin izan da fondoa kendu: argazkia osorik doa.', 'No se ha podido quitar el fondo: va la foto entera.'), 'error'); } }
      const cv = await imagenMarca({ ...o, foto });
      tarjetaSalida(body, [cv], `marka-${o.fecha}`, textosMarca(o));
    } catch (err) { console.error(err); toastErr(err); }
    btn.disabled = false; btn.textContent = '🖼️ ' + tx('Irudia sortu', 'Generar imagen');
  };
}
function abreviar(n) {
  const s = String(n || ''); const j = (s.match(/(\d+)\s*\.?\s*jardunaldi/i) || [])[1];
  if (/neguko liga/i.test(s)) return `NLP${j ? ' J' + j : ''}`; if (/alebin/i.test(s)) return `ALEBIN${j ? ' J' + j : ''}`; if (/benjamin/i.test(s)) return `BENJAMIN${j ? ' J' + j : ''}`;
  return s.split(/\s+/).filter((w) => w.length > 2 && !/^(eta|de|la|del)$/i.test(w)).map((w) => w[0].toUpperCase()).join('').slice(0, 6);
}
function textosMarca(o) {
  const tEu = o.record ? 'GIPUZKOAKO ERREKOR BERRIA' : 'GIPUZKOAKO MARKA ONEN BERRIA'; const tEs = o.record ? 'NUEVO RÉCORD DE GIPUZKOA' : 'NUEVA MEJOR MARCA DE GIPUZKOA';
  const prueba = `${o.dist} ${o.estilo}`; const pruebaEs = `${o.dist} ${o._es}`;
  return [`🚨 ${tEu} 🚨\n\n${fechaEu(o.fecha)}, ${o.kd ? o.kd + ' (' + o.lugar + ')' : o.lugar}: ${o.nombre}${o.club ? ' (' + o.club + ')' : ''} igerilariak ${prueba} proban ${o.tiempo} egin zuen (${o.edad}). 🤩${o.prevT ? `\n\nAurreko marka: ${o.prevQuien}, ${o.prevAnio}: ${o.prevT}.` : ''}\n\nZorionak ${o.quien}! 💙`,
    `🚨 ${tEs} 🚨\n\nEl ${esFecha(o.fecha)}, en ${o.kd ? o.kd + ' (' + o.lugar + ')' : o.lugar}, ${o.nombre}${o.club ? ' (' + o.club + ')' : ''} hizo ${o.tiempo} en ${pruebaEs} (${o.edad.replace('urte', 'años').replace('absolutua', 'absoluta')}). 🤩${o.prevT ? `\n\nMarca anterior: ${o.prevQuien}, ${o.prevAnio}: ${o.prevT}.` : ''}\n\nZorionak ${o.quien}! 💙`];
}
