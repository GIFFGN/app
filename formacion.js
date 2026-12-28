// =====================================================================
//  v25 · FORMACIÓN / PRESTAKUNTZA (ítem 106)
//  En Disciplinas, como la Gala (no sale en el inicio). Cinco secciones:
//  formación de natación, waterpolo, natación artística, salvamento y
//  socorrismo, y Promoción escolar / Sustapen kanpaina (programa de la
//  Diputación Foral de Gipuzkoa).
//  · Cursos: los crea el personal GIF; inscripción en la app con plazas y
//    lista de espera. Firestore: formCursos, formInscripciones/{curso}_{uid}.
//  · Promoción escolar: las entidades externas (centros) piden sesiones en
//    un calendario compartido; confirma el personal GIF o quien tenga la
//    casilla «Gestión de formación», con presupuesto en PDF.
//    Firestore: formEscolar (lo ven todos los centros: centro, clases,
//    estado) y formEscolarPriv (contacto y presupuesto: el centro y la gestión).
// =====================================================================
import { X, tx, esc, back, loading, notice, toastErr, dmy, isoDay, confirmSheet, traducirPares, temporadaActual } from './ext-common.js';
import { upload, openPrivate, prepareFile } from './gestiones.js';
import { catalogoInst, instNombre } from './instalaciones.js';
import { exportXlsx } from './informes.js';

const SECS = [
  { id: 'nat', em: '🏊', cls: 'fm-nat', eu: 'Igeriketa prestakuntza', es: 'Formación de natación' },
  { id: 'wp', em: '🤽', cls: 'fm-wp', eu: 'Waterpolo prestakuntza', es: 'Formación de waterpolo' },
  { id: 'art', em: '🩰', cls: 'fm-art', eu: 'Igeriketa artistikoko prestakuntza', es: 'Formación de natación artística' },
  { id: 'sos', em: '🛟', cls: 'fm-sos', eu: 'Salbamendu eta sorospen prestakuntza', es: 'Formación de salvamento y socorrismo' },
];
const ESC_T = ['Sustapen kanpaina', 'Promoción escolar']; const ESC_S = ['Gipuzkoako Foru Aldundiaren programa', 'Programa de la Diputación Foral de Gipuzkoa'];
const PUB = { todos: ['Publiko orokorra', 'Público en general'], tec: ['Teknikariak', 'Personal técnico'], arb: ['Epaile taldea', 'Equipo arbitral'], dep: ['Kirolariak', 'Deportistas'], fam: ['Familiak', 'Familias'], club: ['Klubak', 'Clubes'] };
const TIPOS = { curso: ['Ikastaroa', 'Curso'], jornada: ['Jardunaldia', 'Jornada'], clinic: ['Clinic-a', 'Clinic'], tit: ['Titulazio ofiziala', 'Titulación oficial'] };
const MODAL = { pres: ['Aurrez aurre', 'Presencial'], online: ['Online', 'Online'], mixta: ['Mistoa', 'Mixta'] };
const ETAPAS = { lh: ['Lehen Hezkuntza', 'Primaria', ['1.', '2.', '3.', '4.', '5.', '6.']], dbh: ['DBH', 'ESO', ['1.', '2.', '3.', '4.']], bach: ['Batxilergoa', 'Bachillerato', ['1.', '2.']], fp: ['Lanbide Heziketa', 'FP', ['basico', 'medio', 'superior']] };
const GR = { basico: ['Oinarrizko gradua', 'Grado básico'], medio: ['Erdi-maila', 'Grado medio'], superior: ['Goi-maila', 'Grado superior'] };
const EST = { pend: ['Berretsi gabe', 'Sin confirmar', 'c-pend', 'a'], prop: ['Beste data bat proposatuta', 'Otra fecha propuesta', 'c-prop', 'p'], conf: ['Berretsita', 'Confirmada', 'c-conf', 'g'], rech: ['Ezetsita', 'Rechazada', '', 'r'] };
const TOK = { curso: ['ikastaroa', 'curso'], escolar: ['sustapena', 'escolar'], gestion: ['kudeaketa', 'gestion'], nueva: ['berria', 'nueva'], inscribirse: ['izena-eman', 'inscribirse'], inscritos: ['izen-emateak', 'inscritos'], mias: ['nireak', 'mis-solicitudes'] };
const NORM = Object.fromEntries(Object.entries(TOK).flatMap(([k, [a, b]]) => [[a, k], [b, k]]));
const T = (pair) => tx(pair[0], pair[1]);
const lg = () => X.C.S.lang;
const tok = (k) => (TOK[k] ? TOK[k][lg() === 'es' ? 1 : 0] : k);
const hF = (...p) => X.C.href('formacion', lg(), p.filter(Boolean).map(tok).join('/'));
const eur = (n) => (Number(n) ? `${Number(n).toLocaleString('es-ES')} €` : tx('Doan', 'Gratis'));
const titulo = (c) => (lg() === 'es' ? c.titulo_es || c.titulo_eu : c.titulo_eu || c.titulo_es) || '—';
const txt = (c, k) => (lg() === 'es' ? c[k + '_es'] || c[k + '_eu'] : c[k + '_eu'] || c[k + '_es']) || '';
const etapa = (k) => (ETAPAS[k] ? T(ETAPAS[k]) : k);
const curso = (c) => (GR[c] ? T(GR[c]) : String(c || '').replace(/\.$/, '') + (lg() === 'es' ? '.º' : '.'));
const est = (k) => T(EST[k] || EST.pend);
const mins = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
const horas = (ses) => Math.round((ses || []).reduce((s, x) => s + Math.max(0, mins(x.f) - mins(x.i)), 0) / 6) / 10;
const ini = (c) => (c.sesiones || [])[0]?.d || '';
const fin = (c) => (c.sesiones || []).at(-1)?.d || ini(c);
const gestorEsc = () => X.C.isStaff() || X.C.perm('formacion');
const esCentro = () => X.C.hasRole('externo');
const centroNom = () => { const P = X.C.S.profile || {}; return P.entidad || P.club || X.C.fullName(P); };
const mapsUrl = (l) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l);
const lugarTxt = (c) => (c.modalidad === 'online' && !c.lugar ? 'Online' : c.lugar ? instNombre(c.lugar) : c.lugarTxt || '—');
const plazoAbierto = (c) => { const h = isoDay(); return (!c.insDesde || h >= c.insDesde) && (!c.insHasta || h <= c.insHasta); };

export async function viewFormacion(view, alive, extra) {
  const p = String(extra || '').split('/').filter(Boolean).map((x) => NORM[x] || x);
  const C = X.C;
  if (!p.length) return home(view);
  if (SECS.some((s) => s.id === p[0])) return seccion(view, alive, p[0]);
  if (p[0] === 'curso' && p[1]) return p[2] === 'inscribirse' ? inscribirse(view, alive, p[1]) : ficha(view, alive, p[1]);
  if (p[0] === 'gestion') {
    if (!C.isStaff()) { view.innerHTML = back(hF()) + notice('🔒 ' + C.t('noAccess')); return; }
    if (p[1] === 'nueva') return formCurso(view, alive, null);
    if (p[1] && p[2] === 'inscritos') return inscritos(view, alive, p[1]);
    if (p[1]) return formCurso(view, alive, p[1]);
    return gestion(view, alive);
  }
  if (p[0] === 'escolar') {
    if (p[1] === 'gestion' && gestorEsc()) return escGestion(view, alive);
    if (esCentro()) return escCentro(view, alive, p[1] || 'cal');
    if (gestorEsc()) return escGestion(view, alive);
    return escInfo(view);
  }
  return home(view);
}

// ---------------------------------------------------------------------
//  Portada y cursos
// ---------------------------------------------------------------------
async function home(view) {
  const C = X.C;
  view.innerHTML = `<nav class="crumbs"><a href="${C.href('disciplinas', lg())}">${tx('Diziplinak', 'Disciplinas')}</a></nav><h1>🎓 ${tx('Prestakuntza', 'Formación')}</h1>
    <p class="muted">${tx('Federazioaren ikastaroak, jardunaldiak eta titulazioak. Sakatu atal bat.', 'Cursos, jornadas y titulaciones de la federación. Toca una sección.')}</p>
    <div class="fm-tiles">${SECS.map((s) => `<a class="fm-tile ${s.cls}" href="${hF(s.id)}"><span class="fm-em">${s.em}</span><b>${esc(T([s.eu, s.es]))}</b><small data-n="${s.id}"></small></a>`).join('')}
      <a class="fm-tile fm-esc wide" href="${hF('escolar')}"><span class="fm-em">🏫</span><b>${esc(T(ESC_T))}</b><small>(${esc(T(ESC_S))})</small></a></div>
    ${C.isStaff() || gestorEsc() ? `<div class="mi-list fm-adm">${C.isStaff() ? `<a class="card mi-row" href="${hF('gestion')}"><span class="mi-ic">⚙️</span><span class="mi-t"><strong>${tx('Prestakuntza kudeatu', 'Gestionar formaciones')}</strong><small>${tx('Sortu ikastaroak eta ikusi izen-emateak', 'Crear cursos y ver inscripciones')}</small></span><span class="mi-go">›</span></a>` : ''}
      <a class="card mi-row" href="${hF('escolar', 'gestion')}"><span class="mi-ic">✅</span><span class="mi-t"><strong>${tx('Sustapen kanpaina · kudeaketa', 'Promoción escolar · gestión')}</strong><small>${tx('Berretsi, beste data bat edo ezetsi', 'Confirmar, otra fecha o rechazar')}</small></span><span class="mi-go">›</span></a></div>` : ''}`;
  try {
    const L = (await C.api.colList('formCursos', [['estado', '==', 'publicado']])) || [];
    SECS.forEach((s) => { const n = L.filter((c) => c.sec === s.id && fin(c) >= isoDay()).length; const el = view.querySelector(`[data-n="${s.id}"]`); if (el) el.textContent = n === 1 ? tx('Prestakuntza 1', '1 formación') : `${n} ${tx('prestakuntza', 'formaciones')}`; });
  } catch (e) { console.warn(e); }
}

const coverStyle = (c) => (c.cartel ? `background-image:url('${String(c.cartel).replace(/'/g, '')}');background-size:cover;background-position:center` : '');
function crsRow(c) {
  const libres = Math.max(0, (Number(c.plazas) || 0) - (Number(c.inscritos) || 0)); const lleno = Number(c.plazas) && !libres; const pas = fin(c) < isoDay();
  return `<a class="card fm-crs ${pas ? 'past' : ''}" href="${hF('curso', c.id)}"><span class="fm-cv ${SECS.find((s) => s.id === c.sec)?.cls || ''}" style="${coverStyle(c)}"></span><span class="fm-ct"><b>${esc(titulo(c))}</b>
    <small>📅 ${dmy(ini(c))}${(c.sesiones || []).length > 1 ? ` · ${c.sesiones.length} ${tx('saio', 'sesiones')}` : ''} · ${esc((c.sesiones || [])[0]?.i || '')}</small><small>📍 ${esc(lugarTxt(c))}</small>
    <span class="fm-tags"><span class="tag b">${esc(T(TIPOS[c.tipo] || TIPOS.curso))}</span>${pas ? `<span class="tag">${tx('Amaituta', 'Terminada')}</span>` : c.estado === 'cancelado' ? `<span class="tag r">${tx('Bertan behera', 'Cancelada')}</span>` : lleno ? `<span class="tag r">${tx('Beteta', 'Completo')}${c.espera ? ' · ' + tx('itxaron zerrenda', 'lista de espera') : ''}</span>` : Number(c.plazas) ? `<span class="tag g">${libres} ${tx('plaza libre', 'plazas libres')}</span>` : ''}<span class="tag">${eur(c.precio)}</span></span></span></a>`;
}
async function seccion(view, alive, sec) {
  const C = X.C; const s = SECS.find((x) => x.id === sec);
  view.innerHTML = back(hF()) + `<h1>${s.em} ${esc(T([s.eu, s.es]))}</h1>` + loading();
  let L = []; try { L = (await C.api.colList('formCursos', [['estado', '==', 'publicado']])) || []; } catch (e) { toastErr(e); }
  if (!alive()) return;
  L = L.filter((c) => c.sec === sec).sort((a, b) => ini(a).localeCompare(ini(b)));
  const prox = L.filter((c) => fin(c) >= isoDay()); const pas = L.filter((c) => fin(c) < isoDay()).reverse();
  view.innerHTML = back(hF()) + `<h1>${s.em} ${esc(T([s.eu, s.es]))}</h1>
    ${prox.length ? prox.map(crsRow).join('') : notice(tx('Oraingoz ez dago prestakuntzarik atal honetan. Argitaratzen denean, hemen agertuko da.', 'De momento no hay formaciones en esta sección. Cuando se publiquen, aparecerán aquí.'))}
    ${pas.length ? `<h2>${tx('Amaitutakoak', 'Terminadas')}</h2>${pas.slice(0, 10).map(crsRow).join('')}` : ''}`;
}
async function ficha(view, alive, id) {
  const C = X.C; view.innerHTML = back(hF()) + loading();
  let c = null; let mia = null;
  try { c = await C.api.colGet('formCursos', id); } catch (e) { console.warn(e); }
  if (C.S.user) try { mia = await C.api.colGet('formInscripciones', `${id}_${C.S.user.uid}`); } catch {}
  if (!alive()) return;
  if (!c || (c.estado === 'borrador' && !C.isStaff())) { view.innerHTML = back(hF()) + notice(C.t('notFound')); return; }
  const libres = Math.max(0, (Number(c.plazas) || 0) - (Number(c.inscritos) || 0)); const lleno = Number(c.plazas) && !libres; const pas = fin(c) < isoDay();
  const kv = (ic, k, v) => (v ? `<span>${ic}</span><div><b>${k}</b>${v}</div>` : '');
  const btn = c.estado === 'cancelado' ? `<div class="card notice">${tx('Prestakuntza hau bertan behera geratu da.', 'Esta formación se ha cancelado.')}</div>`
    : mia && mia.estado !== 'cancelada' ? `<div class="card notice ok">✅ ${mia.estado === 'espera' ? tx('Itxaron zerrendan zaude.', 'Estás en la lista de espera.') : tx('Izena emanda zaude.', 'Estás inscrito/a.')}</div><button class="btn secondary danger" id="f-baja">${tx('Izen-ematea ezeztatu', 'Cancelar mi inscripción')}</button>`
    : pas ? '' : !plazoAbierto(c) ? `<div class="card notice">${c.insDesde && isoDay() < c.insDesde ? tx(`Izen-ematea ${dmy(c.insDesde)}an irekiko da.`, `La inscripción se abre el ${dmy(c.insDesde)}.`) : tx('Izen-emate epea itxita dago.', 'El plazo de inscripción está cerrado.')}</div>`
    : lleno && !c.espera ? `<div class="card notice">${tx('Ikastaroa beteta dago.', 'El curso está completo.')}</div>`
    : `<a class="btn" href="${hF('curso', id, 'inscribirse')}">${lleno ? tx('Itxaron zerrendan izena eman', 'Apuntarme a la lista de espera') : tx('Izena eman', 'Inscribirme')}</a>`;
  view.innerHTML = back(hF(c.sec)) + `<div class="fm-poster ${SECS.find((s) => s.id === c.sec)?.cls || ''}" style="${coverStyle(c)}"><span><small>${esc(T(TIPOS[c.tipo] || TIPOS.curso))} · GIF-FGN</small><b>${esc(titulo(c))}</b><small>${dmy(ini(c))} · ${esc(lugarTxt(c))}</small></span></div>
    ${c.estado === 'borrador' ? `<div class="card notice">📝 ${tx('Zirriborroa: oraindik ez da argitaratu.', 'Borrador: todavía no se ha publicado.')}</div>` : ''}
    ${txt(c, 'desc') ? `<div class="card fm-desc">${esc(txt(c, 'desc')).replace(/\n/g, '<br>')}</div>` : ''}
    <div class="card"><div class="fm-kv">
      ${kv('👥', tx('Norentzat', 'A quién va dirigido'), (c.publico || []).map((k) => esc(T(PUB[k] || [k, k]))).join(' · '))}
      ${kv('✔️', tx('Baldintzak', 'Requisitos'), esc(txt(c, 'req')))}
      ${kv('📅', tx('Datak eta ordutegia', 'Fechas y horario'), (c.sesiones || []).map((x) => `${dmy(x.d)} · ${esc(x.i)}–${esc(x.f)}`).join('<br>') + `<br><small class="muted">${tx('Guztira', 'Total')}: ${String(horas(c.sesiones)).replace('.', ',')} h</small>`)}
      ${kv('💻', tx('Modalitatea', 'Modalidad'), esc(T(MODAL[c.modalidad] || MODAL.pres)))}
      ${kv('📍', tx('Lekua', 'Lugar'), esc(lugarTxt(c)) + (c.lugar || c.lugarTxt ? `<br><a href="${esc(mapsUrl(lugarTxt(c)))}" target="_blank" rel="noopener">🧭 ${tx('Nola iritsi', 'Cómo llegar')}</a>` : '') + (c.online && /^https:\/\//.test(c.online) && mia?.estado === 'admitida' ? `<br><a href="${esc(c.online)}" target="_blank" rel="noopener">🔗 ${tx('Saiora sartu', 'Entrar a la sesión')}</a>` : ''))}
      ${Number(c.plazas) ? kv('🎟️', tx('Plazak', 'Plazas'), `${Number(c.inscritos) || 0} / ${c.plazas}<div class="fm-bar"><i style="width:${Math.min(100, 100 * (Number(c.inscritos) || 0) / c.plazas)}%"></i></div>`) : ''}
      ${kv('💶', tx('Prezioa', 'Precio'), eur(c.precio))}
      ${kv('⏳', tx('Izen-emate epea', 'Plazo de inscripción'), c.insDesde || c.insHasta ? `${dmy(c.insDesde)} – ${dmy(c.insHasta)}` : '')}
      ${kv('🧑‍🏫', tx('Irakasleak', 'Profesorado'), esc(c.prof || ''))}
      ${kv('📜', tx('Diploma edo ziurtagiria', 'Diploma o certificado'), c.diploma ? tx('Bai, amaitzean', 'Sí, al terminar') : '')}
      ${kv('✉️', tx('Harremana', 'Contacto'), [c.mail ? `<a href="mailto:${esc(c.mail)}">${esc(c.mail)}</a>` : '', c.tel ? `<a href="tel:${esc(String(c.tel).replace(/\s/g, ''))}">${esc(c.tel)}</a>` : ''].filter(Boolean).join(' · '))}</div>
      ${c.programa?.id ? `<a class="btn small secondary" href="https://drive.google.com/file/d/${encodeURIComponent(c.programa.id)}/view" target="_blank" rel="noopener">📄 ${tx('Ikastaroaren egitaraua (PDF)', 'Programa del curso (PDF)')}</a>` : ''}</div>
    ${btn}${C.isStaff() ? `<div class="actions"><a class="btn small secondary" href="${hF('gestion', id)}">✏️ ${tx('Aldatu', 'Modificar')}</a><a class="btn small secondary" href="${hF('gestion', id, 'inscritos')}">👥 ${tx('Izen-emateak', 'Inscripciones')}</a></div>` : ''}`;
  view.querySelector('#f-baja')?.addEventListener('click', async () => {
    if (!await confirmSheet({ titulo: tx('Izen-ematea ezeztatu?', '¿Cancelar la inscripción?'), borra: [titulo(c)], boton: tx('Ezeztatu', 'Cancelar inscripción') })) return;
    try { await C.api.colUpdate('formInscripciones', mia.id, { estado: 'cancelada', aviso: true }); C.toast(tx('Ezeztatuta.', 'Cancelada.'), 'ok'); ficha(view, alive, id); } catch (e) { toastErr(e); }
  });
}
async function inscribirse(view, alive, id) {
  const C = X.C; const P = C.S.profile || {};
  if (!C.S.user) { view.innerHTML = back(hF('curso', id)) + notice(tx('Izena emateko, hasi saioa.', 'Para inscribirte, inicia sesión.')); return; }
  view.innerHTML = back(hF('curso', id)) + loading();
  let c = null; try { c = await C.api.colGet('formCursos', id); } catch {}
  if (!alive()) return;
  if (!c || c.estado !== 'publicado' || !plazoAbierto(c)) { view.innerHTML = back(hF('curso', id)) + notice(tx('Ezin da izena eman.', 'No se puede hacer la inscripción.')); return; }
  const lleno = Number(c.plazas) && (Number(c.inscritos) || 0) >= Number(c.plazas);
  const extraQ = txt(c, 'extra');
  view.innerHTML = back(hF('curso', id)) + `<h1>${tx('Izen-ematea', 'Inscripción')}</h1><p class="muted">${esc(titulo(c))}</p>
    ${lleno ? `<div class="card notice">${tx('Ikastaroa beteta dago: itxaron zerrendan sartzen zara eta plaza bat libratzen bada abisatuko dizugu.', 'El curso está completo: entras en la lista de espera y te avisamos si queda una plaza.')}</div>` : ''}
    <form class="card form" id="fi"><label>${tx('Izen-abizenak', 'Nombre y apellidos')}<input value="${esc(C.fullName(P))}" readonly class="ro"><small>${tx('Zure profiletik dator.', 'Sale de tu perfil.')}</small></label>
      <div class="grid2"><label>${tx('Posta', 'Correo')}<input value="${esc(P.email || C.S.user.email || '')}" readonly class="ro"></label><label>${tx('Telefonoa', 'Teléfono')}<input name="tel" value="${esc(P.telefono || '')}" maxlength="20" required></label></div>
      <label>${tx('Jaiotze data', 'Fecha de nacimiento')}<input type="date" name="nac" required></label>
      <div id="tutor" hidden class="fm-tutor"><p class="fine">${tx('Adingabea zara: ama, aita edo tutorearen datuak.', 'Eres menor de edad: datos de tu madre, padre o tutor/a.')}</p>
        <div class="grid2"><label>${tx('Tutorearen izena', 'Nombre del tutor/a')}<input name="tn" maxlength="100"></label><label>${tx('Tutorearen telefonoa', 'Teléfono del tutor/a')}<input name="tt" maxlength="20"></label></div>
        <label class="check"><input type="checkbox" name="ta"> ${tx('Tutoreak izen-ematea baimentzen du', 'El tutor/a autoriza la inscripción')}</label></div>
      <label>${tx('Kluba edo erakundea (aukerakoa)', 'Club o entidad (opcional)')}<input name="club" value="${esc(P.club || P.entidad || '')}" maxlength="100"></label>
      <label>${tx('Federazio lizentzia indarrean duzu?', '¿Tienes licencia federativa en vigor?')}<select name="lic"><option value="si">${tx('Bai', 'Sí')}</option><option value="no">${tx('Ez', 'No')}</option></select></label>
      ${extraQ ? `<label>${esc(extraQ)}<input name="extra" maxlength="200" required></label>` : ''}
      <label>${tx('Oharrak', 'Observaciones')}<textarea name="obs" rows="2" maxlength="600" placeholder="${tx('Alergiak, behar bereziak…', 'Alergias, necesidades especiales…')}"></textarea></label>
      <label class="check"><input type="checkbox" name="priv" required> ${tx('Pribatutasun politika irakurri dut eta federazioak nire datuak ikastaroa kudeatzeko erabiltzea onartzen dut.', 'He leído la política de privacidad y acepto que la federación trate mis datos para gestionar el curso.')}</label>
      <button class="btn">${tx('Izen-ematea bidali', 'Enviar inscripción')}</button></form>`;
  const f = view.querySelector('#fi');
  const menor = () => { const v = f.nac.value; if (!v) return false; const d = new Date(v + 'T12:00:00'); const h = new Date(); let a = h.getFullYear() - d.getFullYear(); if (h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) a--; return a < 18; };
  f.nac.onchange = () => { view.querySelector('#tutor').hidden = !menor(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); const m = menor();
    if (m && (!f.tn.value.trim() || !f.tt.value.trim() || !f.ta.checked)) return C.toast(tx('Tutorearen datuak eta baimena behar dira.', 'Faltan los datos y la autorización del tutor/a.'), 'error');
    const b = f.querySelector('button'); b.disabled = true;
    try {
      await C.api.colSet('formInscripciones', `${id}_${C.S.user.uid}`, { cursoId: id, cursoTitulo: c.titulo_es || c.titulo_eu || '', uid: C.S.user.uid, nombre: C.fullName(P), email: P.email || C.S.user.email || '', tel: f.tel.value.trim(), nacimiento: f.nac.value,
        menor: m, tutor: m ? { nombre: f.tn.value.trim(), tel: f.tt.value.trim(), autoriza: true } : null, club: f.club.value.trim(), licencia: f.lic.value === 'si', extra: f.extra?.value.trim() || '', obs: f.obs.value.trim(),
        estado: lleno ? 'espera' : 'admitida', aviso: true, fechaIns: Date.now() }, false);
      C.toast(lleno ? tx('Itxaron zerrendan zaude.', 'Estás en la lista de espera.') : tx('Izen-ematea bidalita. Berrespena mugikorrera eta postara iristen zaizu.', 'Inscripción enviada. Te llega la confirmación al móvil y al correo.'), 'ok');
      location.hash = hF('curso', id);
    } catch (err) { toastErr(err); b.disabled = false; }
  };
}

// ---------------------------------------------------------------------
//  Personal GIF: crear cursos e inscripciones
// ---------------------------------------------------------------------
async function gestion(view, alive) {
  const C = X.C; view.innerHTML = back(hF()) + loading();
  let L = []; try { L = (await C.api.colList('formCursos')) || []; } catch (e) { toastErr(e); }
  if (!alive()) return;
  L.sort((a, b) => ini(b).localeCompare(ini(a)));
  const st = { borrador: ['Zirriborroa', 'Borrador', ''], publicado: ['Argitaratuta', 'Publicada', 'g'], cancelado: ['Bertan behera', 'Cancelada', 'r'] };
  view.innerHTML = back(hF()) + `<h1>⚙️ ${tx('Prestakuntza · kudeaketa', 'Formación · gestión')}</h1>
    <a class="btn" href="${hF('gestion', 'nueva')}">＋ ${tx('Prestakuntza berria', 'Nueva formación')}</a>
    <div class="fm-glist">${L.length ? L.map((c) => `<div class="card fm-grow"><a href="${hF('curso', c.id)}"><b>${esc(titulo(c))}</b><small>${esc(T([SECS.find((s) => s.id === c.sec)?.eu || '', SECS.find((s) => s.id === c.sec)?.es || '']))} · ${dmy(ini(c))}</small></a>
      <span class="fm-tags"><span class="tag ${st[c.estado]?.[2] || ''}">${esc(T(st[c.estado] || st.borrador))}</span>${Number(c.plazas) ? `<span class="tag">${Number(c.inscritos) || 0}/${c.plazas}</span>` : ''}${c.espera_n ? `<span class="tag a">+${c.espera_n} ${tx('itxaroten', 'en espera')}</span>` : ''}</span>
      <span class="actions"><a class="btn small secondary" href="${hF('gestion', c.id)}">✏️</a><a class="btn small secondary" href="${hF('gestion', c.id, 'inscritos')}">👥 ${tx('Izen-emateak', 'Inscritos')}</a></span></div>`).join('') : `<p class="muted">${tx('Oraindik ez dago prestakuntzarik.', 'Todavía no hay formaciones.')}</p>`}</div>`;
}

function comprimir(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const w = Math.min(900, img.naturalWidth); const hh = Math.round(img.naturalHeight * w / img.naturalWidth);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; cv.getContext('2d').drawImage(img, 0, 0, w, hh); URL.revokeObjectURL(url);
      let q = 0.8; let d = cv.toDataURL('image/jpeg', q); while (d.length > 500000 && q > 0.4) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); } res(d); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(tx('Ezin izan da irudia ireki.', 'No se ha podido abrir la imagen.'))); };
    img.src = url;
  });
}
async function formCurso(view, alive, id) {
  const C = X.C; view.innerHTML = back(hF('gestion')) + loading();
  let c = null; let cat = [];
  try { [c, cat] = await Promise.all([id ? C.api.colGet('formCursos', id) : null, catalogoInst()]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  const D = c ? JSON.parse(JSON.stringify(c)) : { sec: 'nat', tipo: 'curso', modalidad: 'pres', publico: ['tec'], sesiones: [{ d: isoDay(), i: '09:00', f: '14:00' }], plazas: 20, precio: 0, espera: true, diploma: false, mail: 'info@gif.eus', avisar: true };
  D.sesiones ||= [{ d: isoDay(), i: '09:00', f: '14:00' }]; D.publico ||= [];
  const L = lg() === 'es' ? 1 : 0; const opt = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(v[L])}</option>`).join('');
  const lugarVal = D.lugar?.id || (D.modalidad === 'online' && !D.lugarTxt ? '__online' : D.lugarTxt ? '__otro' : '');
  const draw = () => {
    view.innerHTML = back(hF('gestion')) + `<h1>${id ? '✏️ ' + tx('Prestakuntza aldatu', 'Modificar formación') : '＋ ' + tx('Prestakuntza berria', 'Nueva formación')}</h1>
    <p class="muted">${tx('Hizkuntza batean idaztea nahikoa da: aplikazioak bestea itzultzen du eta zuzendu dezakezu.', 'Basta con escribir en un idioma: la app traduce el otro y lo puedes corregir.')}</p>
    <form class="card form" id="fc">
      <h3>📌 ${tx('Zer den', 'Qué es')}</h3>
      <label>${tx('Atala', 'Sección')}<select name="sec">${SECS.map((s) => `<option value="${s.id}" ${D.sec === s.id ? 'selected' : ''}>${esc(T([s.eu, s.es]))}</option>`).join('')}</select></label>
      <div class="grid2"><label>${tx('Izenburua (euskaraz)', 'Título (euskera)')}<input name="titulo_eu" maxlength="140" value="${esc(D.titulo_eu || '')}"></label><label>${tx('Izenburua (gaztelaniaz)', 'Título (castellano)')}<input name="titulo_es" maxlength="140" value="${esc(D.titulo_es || '')}"></label></div>
      <div class="grid2"><label>${tx('Mota', 'Tipo')}<select name="tipo">${opt(TIPOS, D.tipo)}</select></label><label>${tx('Modalitatea', 'Modalidad')}<select name="modalidad">${opt(MODAL, D.modalidad)}</select></label></div>
      <div class="grid2"><label>${tx('Deskribapena eta helburuak (EU)', 'Descripción y objetivos (EU)')}<textarea name="desc_eu" rows="3" maxlength="3000">${esc(D.desc_eu || '')}</textarea></label><label>${tx('Deskribapena eta helburuak (ES)', 'Descripción y objetivos (ES)')}<textarea name="desc_es" rows="3" maxlength="3000">${esc(D.desc_es || '')}</textarea></label></div>
      <h3>👥 ${tx('Norentzat', 'Para quién')}</h3>
      <div class="chips">${Object.entries(PUB).map(([k, v]) => `<button type="button" class="chip ${D.publico.includes(k) ? 'on' : ''}" data-pub="${k}">${esc(v[L])}</button>`).join('')}</div>
      <div class="grid2"><label>${tx('Baldintzak (EU)', 'Requisitos (EU)')}<input name="req_eu" maxlength="300" value="${esc(D.req_eu || '')}"></label><label>${tx('Baldintzak (ES)', 'Requisitos (ES)')}<input name="req_es" maxlength="300" value="${esc(D.req_es || '')}" placeholder="${tx('', 'Edad mínima, licencia, nivel…')}"></label></div>
      <h3>📅 ${tx('Noiz eta non', 'Cuándo y dónde')}</h3>
      <div id="ses">${D.sesiones.map((x, i) => `<div class="grid3 fm-ses"><label>${tx('Eguna', 'Día')}<input type="date" data-s="${i}|d" value="${esc(x.d)}"></label><label>${tx('Hasiera', 'Inicio')}<input type="time" data-s="${i}|i" value="${esc(x.i)}"></label><label>${tx('Amaiera', 'Final')}<input type="time" data-s="${i}|f" value="${esc(x.f)}"></label>${D.sesiones.length > 1 ? `<button type="button" class="link danger" data-sdel="${i}">✕</button>` : ''}</div>`).join('')}</div>
      <button type="button" class="btn small secondary" id="s-add">＋ ${tx('Saioa gehitu', 'Añadir sesión')}</button>
      <label>${tx('Lekua', 'Lugar')}<select name="lugar"><option value="">—</option>${cat.map((i) => `<option value="${esc(i.id)}" ${lugarVal === i.id ? 'selected' : ''}>${esc(instNombre(i))}</option>`).join('')}<option value="__otro" ${lugarVal === '__otro' ? 'selected' : ''}>＋ ${tx('Beste leku bat (idatzi)', 'Otro lugar (escribir)')}</option><option value="__online" ${lugarVal === '__online' ? 'selected' : ''}>Online</option></select>
        <small>${tx('Aplikazioko instalazioak (egutegikoak eta egoitza eskaeretakoak).', 'Las instalaciones de la app (las del calendario y las de las solicitudes de sede).')}</small></label>
      <label id="l-otro" ${lugarVal === '__otro' ? '' : 'hidden'}>${tx('Lekua (idatzi)', 'Lugar (escribir)')}<input name="lugarTxt" maxlength="140" value="${esc(D.lugarTxt || '')}"></label>
      <label id="l-online" ${lugarVal === '__online' || D.modalidad !== 'pres' ? '' : 'hidden'}>${tx('Saioaren esteka (izena emandakoek bakarrik ikusten dute)', 'Enlace de la sesión (solo lo ven las personas admitidas)')}<input name="online" maxlength="300" value="${esc(D.online || '')}" placeholder="https://…"></label>
      <h3>🎟️ ${tx('Izen-ematea', 'Inscripción')}</h3>
      <div class="grid2"><label>${tx('Plazak', 'Plazas')}<input type="number" min="0" name="plazas" value="${esc(D.plazas ?? '')}"><small>${tx('0 = mugarik gabe', '0 = sin límite')}</small></label><label>${tx('Prezioa (€)', 'Precio (€)')}<input type="number" min="0" step="0.01" name="precio" value="${esc(D.precio ?? 0)}"><small>${tx('0 = doan', '0 = gratis')}</small></label></div>
      <div class="grid2"><label>${tx('Izen-ematea noiztik', 'Inscripción desde')}<input type="date" name="insDesde" value="${esc(D.insDesde || '')}"></label><label>${tx('Noiz arte', 'Hasta')}<input type="date" name="insHasta" value="${esc(D.insHasta || '')}"></label></div>
      <label class="check"><input type="checkbox" name="espera" ${D.espera ? 'checked' : ''}> ${tx('Itxaron zerrenda betetzen bada', 'Lista de espera si se llena')}</label>
      <div class="grid2"><label>${tx('Galdera gehigarria (EU, aukerakoa)', 'Pregunta extra (EU, opcional)')}<input name="extra_eu" maxlength="160" value="${esc(D.extra_eu || '')}"></label><label>${tx('Galdera gehigarria (ES, aukerakoa)', 'Pregunta extra (ES, opcional)')}<input name="extra_es" maxlength="160" value="${esc(D.extra_es || '')}" placeholder="${tx('', 'Ej.: talla de camiseta')}"></label></div>
      <h3>🧑‍🏫 ${tx('Datu gehiago', 'Más datos')}</h3>
      <label>${tx('Irakasleak', 'Profesorado')}<input name="prof" maxlength="200" value="${esc(D.prof || '')}"></label>
      <div class="grid2"><label>${tx('Harremanetarako posta', 'Correo de contacto')}<input type="email" name="mail" maxlength="120" value="${esc(D.mail || '')}"></label><label>${tx('Telefonoa', 'Teléfono')}<input name="tel" maxlength="20" value="${esc(D.tel || '')}"></label></div>
      <label class="check"><input type="checkbox" name="diploma" ${D.diploma ? 'checked' : ''}> ${tx('Diploma edo ziurtagiria ematen du', 'Da diploma o certificado')}</label>
      <div class="grid2"><label class="btn small secondary file-btn">📄 ${tx('Egitaraua (PDF)', 'Programa (PDF)')}<input type="file" accept="application/pdf" id="f-prog" hidden></label><label class="btn small secondary file-btn">🖼️ ${tx('Kartela', 'Cartel')}<input type="file" accept="image/*" id="f-cart" hidden></label></div>
      <p class="fine" id="f-files">${D.programa?.nombre ? '📄 ' + esc(D.programa.nombre) : ''}${D.cartel ? ' · 🖼️ ✓' : ''}</p>
      ${D.cartel ? `<div class="fm-poster small" style="${coverStyle(D)}"></div>` : ''}
      <label class="check"><input type="checkbox" name="avisar" ${D.avisar !== false && !c?.publicadoEn ? 'checked' : ''}> ${tx('Argitaratzean abisatu (mugikorra) «Prestakuntza» gaia aktibatuta dutenei', 'Avisar al publicar (móvil) a quien tenga activado el tema «Formación»')}</label>
      <div class="sq-nav"><button type="button" class="btn secondary" data-save="borrador">${tx('Zirriborroa gorde', 'Guardar borrador')}</button><button type="button" class="btn" data-save="publicado">${tx('Argitaratu', 'Publicar')}</button></div>
      ${id ? `<button type="button" class="btn secondary danger" data-save="cancelado">${tx('Bertan behera utzi', 'Cancelar la formación')}</button>` : ''}</form>`;
    bind();
  };
  const leer = () => { const f = view.querySelector('#fc'); ['sec', 'titulo_eu', 'titulo_es', 'tipo', 'modalidad', 'desc_eu', 'desc_es', 'req_eu', 'req_es', 'lugarTxt', 'online', 'insDesde', 'insHasta', 'extra_eu', 'extra_es', 'prof', 'mail', 'tel'].forEach((k) => { D[k] = f[k].value.trim(); });
    D.plazas = Number(f.plazas.value) || 0; D.precio = Number(f.precio.value) || 0; D.espera = f.espera.checked; D.diploma = f.diploma.checked; D.avisar = f.avisar.checked;
    const lv = f.lugar.value; const i = cat.find((x) => x.id === lv); D.lugar = i ? { id: i.id, nombre: i.nombre, localidad: i.localidad } : null; if (lv !== '__otro') D.lugarTxt = ''; D._lv = lv; };
  const bind = () => {
    const f = view.querySelector('#fc');
    f.lugar.onchange = () => { view.querySelector('#l-otro').hidden = f.lugar.value !== '__otro'; view.querySelector('#l-online').hidden = !(f.lugar.value === '__online' || f.modalidad.value !== 'pres'); };
    f.modalidad.onchange = f.lugar.onchange;
    view.querySelectorAll('[data-pub]').forEach((b) => { b.onclick = () => { const k = b.dataset.pub; D.publico = D.publico.includes(k) ? D.publico.filter((x) => x !== k) : [...D.publico, k]; b.classList.toggle('on'); }; });
    view.querySelectorAll('[data-s]').forEach((i) => { i.onchange = () => { const [n, k] = i.dataset.s.split('|'); D.sesiones[+n][k] = i.value; }; });
    view.querySelectorAll('[data-sdel]').forEach((b) => { b.onclick = () => { leer(); D.sesiones.splice(+b.dataset.sdel, 1); draw(); }; });
    view.querySelector('#s-add').onclick = () => { leer(); const l = D.sesiones.at(-1); const d = new Date((l?.d || isoDay()) + 'T12:00:00'); d.setDate(d.getDate() + 7); D.sesiones.push({ d: isoDay(d), i: l?.i || '09:00', f: l?.f || '14:00' }); draw(); };
    view.querySelector('#f-prog').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; try { C.toast(tx('Igotzen…', 'Subiendo…')); D.programa = await upload(file, { tipo: 'formacion' }); leer(); draw(); } catch (err) { toastErr(err); } };
    view.querySelector('#f-cart').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; try { D.cartel = await comprimir(file); leer(); draw(); } catch (err) { toastErr(err); } };
    view.querySelectorAll('[data-save]').forEach((b) => { b.onclick = () => guardar(b.dataset.save, b); });
  };
  const guardar = async (estado, b) => {
    leer();
    if (!D.titulo_eu && !D.titulo_es) return C.toast(tx('Idatzi izenburua.', 'Escribe el título.'), 'error');
    if (!D.sesiones.length || D.sesiones.some((x) => !x.d || !x.i || !x.f)) return C.toast(tx('Saio bakoitzean eguna eta orduak.', 'En cada sesión, día y horas.'), 'error');
    if (estado === 'cancelado' && !await confirmSheet({ titulo: tx('Bertan behera utzi?', '¿Cancelar la formación?'), texto: tx('Fitxan «Bertan behera» agertuko da.', 'En la ficha saldrá «Cancelada».'), boton: tx('Bertan behera utzi', 'Cancelar formación') })) return;
    b.disabled = true;
    try {
      await traducirPares(C.api, D, [['titulo_eu', 'titulo_es'], ['desc_eu', 'desc_es'], ['req_eu', 'req_es'], ['extra_eu', 'extra_es']]);
      D.sesiones.sort((x, y) => (x.d + x.i).localeCompare(y.d + y.i));
      const { _lv, id: _i, actualizado, fecha, ...out } = D;
      const pub = estado === 'publicado' && c?.estado !== 'publicado';
      const datos = { ...out, estado, temporada: temporadaActual(), avisoPub: pub && !!D.avisar, ...(pub ? { publicadoEn: Date.now() } : {}), autor: c?.autor || C.S.user.uid };
      if (id) await C.api.colSet('formCursos', id, datos, false); else await C.api.colAdd('formCursos', { ...datos, inscritos: 0 });
      C.toast(estado === 'publicado' ? tx('Argitaratuta.', 'Publicada.') : C.t('saved'), 'ok'); location.hash = hF('gestion');
    } catch (err) { toastErr(err); b.disabled = false; }
  };
  draw();
}
async function inscritos(view, alive, id) {
  const C = X.C; view.innerHTML = back(hF('gestion')) + loading();
  let c = null; let L = [];
  try { [c, L] = await Promise.all([C.api.colGet('formCursos', id), C.api.colList('formInscripciones', [['cursoId', '==', id]])]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  if (!c) { view.innerHTML = back(hF('gestion')) + notice(C.t('notFound')); return; }
  L = (L || []).sort((a, b) => (a.fechaIns || 0) - (b.fechaIns || 0));
  const ES = { admitida: ['Onartuta', 'Admitida', 'g'], espera: ['Itxaron zerrenda', 'Lista de espera', 'a'], cancelada: ['Ezeztatuta', 'Cancelada', 'r'] };
  const adm = L.filter((i) => i.estado === 'admitida').length; const esp = L.filter((i) => i.estado === 'espera').length;
  const correos = L.filter((i) => i.estado !== 'cancelada' && i.email).map((i) => i.email);
  view.innerHTML = back(hF('gestion')) + `<h1>👥 ${esc(titulo(c))}</h1><p class="muted">${adm}${Number(c.plazas) ? ' / ' + c.plazas : ''} ${tx('onartuta', 'admitidas')} · ${esp} ${tx('itxaron zerrendan', 'en lista de espera')}</p>
    <div class="actions"><button class="btn small secondary" id="i-xls">⬇ Excel</button>${correos.length ? `<a class="btn small secondary" href="mailto:?bcc=${encodeURIComponent(correos.join(','))}&subject=${encodeURIComponent(titulo(c))}">✉️ ${tx('Denei idatzi', 'Escribir a todos')}</a>` : ''}</div>
    <div class="card">${L.length ? L.map((i) => `<div class="fm-ins"><div><b>${esc(i.nombre)}</b><small>${esc(i.email)} · ${esc(i.tel || '')}${i.club ? ' · ' + esc(i.club) : ''}${i.menor ? ` · ${tx('adingabea', 'menor')} (${esc(i.tutor?.nombre || '')} ${esc(i.tutor?.tel || '')})` : ''}</small>${i.extra ? `<small>❓ ${esc(i.extra)}</small>` : ''}${i.obs ? `<small>💬 ${esc(i.obs)}</small>` : ''}</div>
      <select data-ins="${esc(i.id)}">${Object.entries(ES).map(([k, v]) => `<option value="${k}" ${i.estado === k ? 'selected' : ''}>${esc(T(v))}</option>`).join('')}</select></div>`).join('') : `<p class="muted">${tx('Oraindik inork ez du izena eman.', 'Todavía no se ha inscrito nadie.')}</p>`}</div>`;
  view.querySelectorAll('[data-ins]').forEach((s) => { s.onchange = async () => {
    try { await C.api.colUpdate('formInscripciones', s.dataset.ins, { estado: s.value, aviso: true }); const x = L.find((i) => i.id === s.dataset.ins); x.estado = s.value;
      await C.api.colUpdate('formCursos', id, { inscritos: L.filter((i) => i.estado === 'admitida').length, espera_n: L.filter((i) => i.estado === 'espera').length }); C.toast(C.t('saved'), 'ok'); inscritos(view, alive, id); } catch (e) { toastErr(e); } }; });
  view.querySelector('#i-xls').onclick = () => exportXlsx(`Inscripciones-${(c.titulo_es || 'curso').slice(0, 40)}`, [['Inscripciones', [['Fecha', 'Nombre', 'Correo', 'Teléfono', 'Nacimiento', 'Menor', 'Tutor/a', 'Teléfono tutor/a', 'Club', 'Licencia', 'Pregunta extra', 'Observaciones', 'Estado']]
    .concat(L.map((i) => [i.fechaIns ? new Date(i.fechaIns).toLocaleDateString('es-ES') : '', i.nombre, i.email, i.tel, i.nacimiento, i.menor ? 'Sí' : 'No', i.tutor?.nombre || '', i.tutor?.tel || '', i.club, i.licencia ? 'Sí' : 'No', i.extra, i.obs, ES[i.estado]?.[1] || i.estado]))]]).catch(toastErr);
}

// ---------------------------------------------------------------------
//  Promoción escolar
// ---------------------------------------------------------------------
const escHead = (sub) => `<h1>🏫 ${esc(T(ESC_T))}</h1><p class="muted">(${esc(T(ESC_S))}) · ${tx('Ikasturtea', 'Curso')} ${esc(temporadaActual())}${sub ? ' · ' + sub : ''}</p>`;
function escInfo(view) {
  view.innerHTML = back(hF()) + escHead() + `<div class="card">${tx('Ikastetxeentzako igeriketa eta salbamendu saioak. Ikastetxeek eskatzen dituzte <b>kanpoko erakunde</b> kontutik.', 'Sesiones de natación y salvamento para centros escolares. Las piden los centros desde su cuenta de <b>entidad externa</b>.')}</div>
    <div class="card notice">${tx('Ikastetxea zara? Eskatu sarbidea «Kanpoko erakundea» gisa Nire profilean.', '¿Eres un centro escolar? Pide el acceso como «Entidad externa» en Mi perfil.')}</div>`;
}
const sesionesDe = (L) => L.filter((s) => s.estado !== 'rech').flatMap((s) => (s.clases || []).map((c) => ({ s, c, d: s.estado === 'prop' && s.prop ? s.prop.d : c.d, i: s.estado === 'prop' && s.prop ? s.prop.i : c.i, f: s.estado === 'prop' && s.prop ? s.prop.f : c.f })));
function calendario(st, L, verContacto, privs) {
  const y = st.y; const m = st.m; const first = new Date(y, m, 1); const off = (first.getDay() + 6) % 7; const nd = new Date(y, m + 1, 0).getDate(); const ses = sesionesDe(L);
  const MES = lg() === 'es' ? ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] : ['urtarrila', 'otsaila', 'martxoa', 'apirila', 'maiatza', 'ekaina', 'uztaila', 'abuztua', 'iraila', 'urria', 'azaroa', 'abendua'];
  const DN = lg() === 'es' ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['Al', 'Ar', 'Az', 'Og', 'Ol', 'Lr', 'Ig'];
  let cells = ''; for (let i = 0; i < off; i++) cells += '<span class="fm-day out"></span>';
  for (let d = 1; d <= nd; d++) { const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; const Ld = ses.filter((x) => x.d === ds); const wd = (off + d - 1) % 7;
    cells += `<button class="fm-day ${wd > 4 ? 'we' : ''} ${st.sel === ds ? 'sel' : ''} ${ds === isoDay() ? 'hoy' : ''}" data-day="${ds}"><span class="n">${d}</span>${Ld.slice(0, 4).map((x) => `<i class="${EST[x.s.estado]?.[2] || ''} ${x.s.uid === X.C.S.user?.uid ? 'mine' : ''}"></i>`).join('')}${Ld.length > 4 ? '<em>+</em>' : ''}</button>`; }
  const sel = st.sel ? ses.filter((x) => x.d === st.sel).sort((a, b) => a.i.localeCompare(b.i)) : [];
  return `<div class="card fm-cal"><div class="fm-cal-h"><button data-mes="-1">‹</button><b>${MES[m]} ${y}</b><button data-mes="1">›</button></div>
    <div class="fm-grid">${DN.map((x) => `<span class="dn">${x}</span>`).join('')}${cells}</div>
    <div class="fm-leg"><span><i class="c-pend"></i>${est('pend')}</span><span><i class="c-prop"></i>${est('prop')}</span><span><i class="c-conf"></i>${est('conf')}</span>${esCentro() ? `<span><i class="mine"></i>${tx('Zure ikastetxea', 'Tu centro')}</span>` : ''}</div></div>
    ${st.sel ? `<div class="card"><h3>${dmy(st.sel)}</h3>${sel.length ? sel.map((x) => `<div class="fm-ses2"><span class="dot ${EST[x.s.estado]?.[2] || ''}"></span><div><b>${esc(x.i)}–${esc(x.f)} · ${esc(x.s.centro)}</b><small>${esc(etapa(x.c.e))} ${esc(curso(x.c.c))} · ${esc(x.c.n || '—')} · ${esc(x.c.a)} ${tx('ikasle', 'alumnos/as')}</small><span class="tag ${EST[x.s.estado]?.[3] || ''}">${esc(est(x.s.estado))}</span>${verContacto && privs?.[x.s.id] ? `<small>👤 ${esc(privs[x.s.id].prof)} · ${esc(privs[x.s.id].tel)}</small>` : ''}</div></div>`).join('') : `<p class="muted">${tx('Egun librea.', 'Día libre.')}</p>`}</div>` : ''}`;
}
function bindCal(view, st, redraw) {
  view.querySelectorAll('[data-mes]').forEach((b) => { b.onclick = () => { st.m += Number(b.dataset.mes); if (st.m < 0) { st.m = 11; st.y--; } if (st.m > 11) { st.m = 0; st.y++; } st.sel = null; redraw(); }; });
  view.querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => { st.sel = st.sel === b.dataset.day ? null : b.dataset.day; redraw(); }; });
}
const calIni = (L) => { const prox = sesionesDe(L).map((x) => x.d).filter((d) => d >= isoDay()).sort()[0] || isoDay(); return { y: Number(prox.slice(0, 4)), m: Number(prox.slice(5, 7)) - 1, sel: null }; };
const tabs = (cur, items) => `<div class="seg fm-seg">${items.map(([k, l, href]) => `<a class="${cur === k ? 'on' : ''}" href="${href}">${l}</a>`).join('')}</div>`;

async function escCentro(view, alive, sub) {
  const C = X.C; const uid = C.S.user.uid; const t = temporadaActual();
  view.innerHTML = back(hF()) + escHead() + loading();
  let L = []; let privs = {};
  try { L = (await C.api.colList('formEscolar', [['curso', '==', t]])) || []; } catch (e) { toastErr(e); }
  const mias = L.filter((s) => s.uid === uid);
  for (const s of mias) { try { privs[s.id] = await C.api.colGet('formEscolarPriv', s.id); } catch {} }
  if (!alive()) return;
  const st = (C.S.fmCal ||= calIni(L));
  const T3 = [['cal', `📅 ${tx('Egutegia', 'Calendario')}`, hF('escolar')], ['nueva', `＋ ${tx('Eskatu', 'Solicitar')}`, hF('escolar', 'nueva')], ['mias', `📋 ${tx('Nire eskaerak', 'Mis solicitudes')}`, hF('escolar', 'mias')]];
  const head = back(hF()) + escHead() + tabs(sub, T3);
  if (sub === 'nueva') return escNueva(view, head, L);
  const draw = () => {
    if (sub === 'mias') { view.innerHTML = head + (mias.length ? mias.map((s) => solCard(s, privs[s.id], false)).join('') : `<p class="muted">${tx('Oraindik ez duzu ezer eskatu.', 'Todavía no has pedido nada.')}</p>`); bindSol(view, mias, privs, false, () => escCentro(view, alive, sub)); return; }
    view.innerHTML = head + `<p class="muted">${tx('Ikastetxe guztiek eskatu eta berretsitakoa. Sakatu egun bat saioak ikusteko.', 'Lo que han pedido y confirmado todos los centros. Toca un día para ver las sesiones.')}</p>` + calendario(st, L, true, privs);
    bindCal(view, st, draw);
  };
  draw();
}
function escNueva(view, head, L) {
  const C = X.C; const P = C.S.profile || {}; const key = 'gif-fesc-' + C.S.user.uid;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch {}
  const D = { prof: saved.prof || C.fullName(P), mail: saved.mail || P.email || C.S.user.email || '', tel: saved.tel || P.telefono || '', guardar: true, clases: [{ e: 'dbh', c: '1.', n: '', a: '', d: isoDay(), i: '09:00', f: '10:30' }] };
  const draw = () => {
    view.innerHTML = head + `<form class="form" id="fe"><div class="card form"><h3>🏫 ${tx('Ikastetxea eta irakasle arduraduna', 'Centro y profesor/a responsable')}</h3>
      <label>${tx('Ikastetxea', 'Centro escolar')}<input value="${esc(centroNom())}" readonly class="ro"><small>${tx('Zure kanpoko erakunde kontutik dator.', 'Sale de tu cuenta de entidad externa.')}</small></label>
      <label>${tx('Irakasle arduraduna', 'Profesor/a responsable')}<input data-k="prof" maxlength="100" value="${esc(D.prof)}" required></label>
      <div class="grid2"><label>${tx('Posta', 'Correo')}<input type="email" data-k="mail" maxlength="120" value="${esc(D.mail)}" required></label><label>${tx('Telefonoa', 'Teléfono')}<input data-k="tel" maxlength="20" value="${esc(D.tel)}" required></label></div>
      <label class="check"><input type="checkbox" id="fe-g" ${D.guardar ? 'checked' : ''}> ${tx('Hurrengorako gorde', 'Guardar para la próxima vez')}</label></div>
      ${D.clases.map((c, k) => `<div class="card form fm-clase"><div class="fm-clase-h"><b>${tx('Taldea', 'Clase')} ${k + 1}</b>${D.clases.length > 1 ? `<button type="button" class="link danger" data-delc="${k}">✕ ${tx('Kendu', 'Quitar')}</button>` : ''}</div>
        <div class="grid2"><label>${tx('Etapa', 'Etapa')}<select data-cl="${k}|e">${Object.keys(ETAPAS).map((x) => `<option value="${x}" ${c.e === x ? 'selected' : ''}>${esc(etapa(x))}</option>`).join('')}</select></label><label>${tx('Maila', 'Curso')}<select data-cl="${k}|c">${ETAPAS[c.e][2].map((x) => `<option value="${x}" ${c.c === x ? 'selected' : ''}>${esc(curso(x))}</option>`).join('')}</select></label></div>
        <div class="grid2"><label>${tx('Taldearen izena', 'Nombre de la clase')}<input data-cl="${k}|n" maxlength="40" value="${esc(c.n)}" placeholder="${tx('Adib.: 3. A', 'Ej.: 3.º A')}"></label><label>${tx('Ikasle kopurua', 'N.º de alumnos/as')}<input type="number" min="1" max="60" data-cl="${k}|a" value="${esc(c.a)}"></label></div>
        <div class="grid3"><label>${tx('Eguna', 'Día')}<input type="date" data-cl="${k}|d" value="${esc(c.d)}"></label><label>${tx('Hasiera', 'Inicio')}<input type="time" data-cl="${k}|i" value="${esc(c.i)}"></label><label>${tx('Amaiera', 'Final')}<input type="time" data-cl="${k}|f" value="${esc(c.f)}"></label></div>
        ${(() => { const ocup = sesionesDe(L).filter((x) => x.d === c.d); return ocup.length ? `<p class="fine">ℹ️ ${tx('Egun horretan', 'Ese día ya hay')}: ${ocup.map((x) => `${esc(x.i)}–${esc(x.f)} ${esc(x.s.centro)}`).join(' · ')}</p>` : ''; })()}</div>`).join('')}
      <button type="button" class="btn secondary" id="fe-add">＋ ${tx('Beste talde bat gehitu', 'Añadir otra clase')}</button>
      <p class="fine">${tx('Edozein egun eta ordu eska dezakezu. Egutegian beste ikastetxeek hartuta dituzten tarteak ikusten dira. Federazioak berretsi eta aurrekontua bidaliko dizu.', 'Puedes pedir cualquier día y hora. En el calendario se ven los huecos que ya tienen otros centros. La federación confirmará y te enviará el presupuesto.')}</p>
      <button class="btn" id="fe-send">${tx('Eskaera bidali', 'Enviar solicitud')}</button></form>`;
    bind();
  };
  const bind = () => {
    view.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { D[i.dataset.k] = i.value; }; });
    view.querySelector('#fe-g').onchange = (e) => { D.guardar = e.target.checked; };
    view.querySelectorAll('[data-cl]').forEach((i) => { const fn = () => { const [k, f] = i.dataset.cl.split('|'); D.clases[+k][f] = i.value; if (f === 'e') { D.clases[+k].c = ETAPAS[i.value][2][0]; draw(); } if (f === 'd') draw(); }; i.onchange = fn; if (i.tagName === 'INPUT' && i.type !== 'date') i.oninput = () => { const [k, f] = i.dataset.cl.split('|'); D.clases[+k][f] = i.value; }; });
    view.querySelectorAll('[data-delc]').forEach((b) => { b.onclick = () => { D.clases.splice(+b.dataset.delc, 1); draw(); }; });
    view.querySelector('#fe-add').onclick = () => { const l = D.clases.at(-1); D.clases.push({ ...l, n: '', a: '', i: l.f, f: `${String(Math.floor((mins(l.f) + 90) / 60)).padStart(2, '0')}:${String((mins(l.f) + 90) % 60).padStart(2, '0')}` }); draw(); };
    view.querySelector('#fe').onsubmit = async (e) => {
      e.preventDefault();
      if (!D.prof.trim() || !D.mail.trim() || !D.tel.trim()) return C.toast(tx('Bete irakaslearen datuak.', 'Rellena los datos del profesor/a.'), 'error');
      for (const [k, c] of D.clases.entries()) { if (!c.d || !c.i || !c.f || !(Number(c.a) > 0) || mins(c.f) <= mins(c.i)) return C.toast(tx(`${k + 1}. taldea: eguna, orduak eta ikasle kopurua.`, `Clase ${k + 1}: día, horas y n.º de alumnos/as.`), 'error'); }
      const b = view.querySelector('#fe-send'); b.disabled = true;
      try {
        if (D.guardar) try { localStorage.setItem(key, JSON.stringify({ prof: D.prof, mail: D.mail, tel: D.tel })); } catch {}
        const clases = D.clases.map((c) => ({ e: c.e, c: c.c, n: String(c.n || '').trim(), a: Number(c.a), d: c.d, i: c.i, f: c.f }));
        const id = await C.api.colAdd('formEscolar', { centro: centroNom(), uid: C.S.user.uid, curso: temporadaActual(), clases, estado: 'pend', acept: false, avisoGest: true, avisoCentro: false, avisoAcept: false });
        await C.api.colSet('formEscolarPriv', id, { uid: C.S.user.uid, prof: D.prof.trim(), mail: D.mail.trim(), tel: D.tel.trim() }, false);
        X.C.S.fmCal = { y: Number(clases[0].d.slice(0, 4)), m: Number(clases[0].d.slice(5, 7)) - 1, sel: clases[0].d };
        C.toast(tx('Eskaera bidalita: egutegian «Berretsi gabe» gisa agertzen da.', 'Solicitud enviada: ya sale en el calendario como «Sin confirmar».'), 'ok'); location.hash = hF('escolar');
      } catch (err) { toastErr(err); b.disabled = false; }
    };
  };
  draw();
}
function solCard(s, pv, gest) {
  const step = s.estado === 'conf' ? (s.acept ? 3 : 2) : 1;
  const pasos = s.estado !== 'rech' ? `<div class="fm-st"><span class="done">${tx('Bidalita', 'Enviada')}</span><span class="${step >= 2 ? 'done' : 'on'}">${tx('Berretsita', 'Confirmada')}</span><span class="${step >= 3 ? 'done' : step === 2 ? 'on' : ''}">${tx('Aurrekontua onartuta', 'Presupuesto aceptado')}</span></div>` : '';
  const alumnos = (s.clases || []).reduce((a, c) => a + (Number(c.a) || 0), 0);
  return `<div class="card fm-sol" data-sol="${esc(s.id)}"><div class="fm-sol-h"><div><b>${esc(s.centro)}</b><small>${(s.clases || []).length} ${tx('talde', 'clase(s)')} · ${alumnos} ${tx('ikasle', 'alumnos/as')}</small></div><span class="tag ${EST[s.estado]?.[3] || ''}">${esc(est(s.estado))}</span></div>${pasos}
    ${(s.clases || []).map((c) => `<div class="fm-ses2"><span class="dot ${EST[s.estado]?.[2] || ''}"></span><div><b>${esc(etapa(c.e))} ${esc(curso(c.c))} · ${esc(c.n || '—')}</b><small>${dmy(c.d)} · ${esc(c.i)}–${esc(c.f)} · ${esc(c.a)} ${tx('ikasle', 'alumnos/as')}</small></div></div>`).join('')}
    ${gest && pv ? `<p class="fine">👤 ${esc(pv.prof)} · ${esc(pv.mail)} · ${esc(pv.tel)}</p>` : ''}
    ${s.estado === 'prop' && s.prop ? `<div class="sq-cum no fm-prop">📅 ${tx('Federazioak proposatzen du', 'La federación propone')}: <b>${dmy(s.prop.d)} · ${esc(s.prop.i)}–${esc(s.prop.f)}</b></div>${!gest ? `<button class="btn ok small" data-acc="${esc(s.id)}">${tx('Data onartzen dut', 'Acepto la fecha')}</button>` : ''}` : ''}
    ${s.mensaje ? `<p class="fine">💬 ${esc(s.mensaje)}</p>` : ''}
    ${s.estado === 'rech' ? `<div class="sq-cum no">✕ ${esc(s.motivo || '')}</div>` : ''}
    ${pv?.presupuesto?.id ? `<button class="btn small secondary" data-pres="${esc(s.id)}">📄 ${tx('Aurrekontua', 'Presupuesto')} · ${esc(pv.presupuesto.nombre || '')}</button>` : ''}
    ${s.estado === 'conf' && !s.acept && !gest ? `<button class="btn ok" data-aceptar="${esc(s.id)}">✓ ${tx('Aurrekontua onartzen dut', 'Acepto el presupuesto')}</button>` : ''}
    ${s.estado === 'conf' && s.acept ? `<div class="sq-cum ok">✓ ${tx('Ikastetxeak aurrekontua onartu du', 'Presupuesto aceptado por el centro')}</div>` : ''}
    ${gest && s.estado === 'pend' ? `<div class="fm-acts"><button class="btn ok small" data-g="conf">${tx('Berretsi', 'Confirmar')}</button><button class="btn secondary small" data-g="prop">${tx('Beste data', 'Otra fecha')}</button><button class="btn secondary danger small" data-g="rech">${tx('Ezetsi', 'Rechazar')}</button></div><div class="fm-gbox"></div>` : ''}
    ${!gest && s.estado === 'pend' ? `<button class="link danger-link" data-borrar="${esc(s.id)}">🗑️ ${tx('Eskaera ezabatu', 'Borrar la solicitud')}</button>` : ''}</div>`;
}
function bindSol(view, L, privs, gest, redraw) {
  const C = X.C;
  view.querySelectorAll('[data-pres]').forEach((b) => { b.onclick = () => { const pv = privs[b.dataset.pres]; openPrivate(pv.presupuesto.id, { col: 'formEscolarPriv', id: b.dataset.pres }, pv.presupuesto.nombre); }; });
  view.querySelectorAll('[data-acc]').forEach((b) => { b.onclick = async () => { const s = L.find((x) => x.id === b.dataset.acc);
    try { await C.api.colUpdate('formEscolar', s.id, { clases: s.clases.map((c) => ({ ...c, d: s.prop.d, i: s.prop.i, f: s.prop.f })), estado: 'pend', prop: null, avisoGest: true });
      C.toast(tx('Data onartuta: «Berretsi gabe» egoerara itzultzen da federazioak berretsi arte.', 'Fecha aceptada: vuelve a «Sin confirmar» hasta que la federación confirme.'), 'ok'); redraw(); } catch (e) { toastErr(e); } }; });
  view.querySelectorAll('[data-aceptar]').forEach((b) => { b.onclick = async () => { try { await C.api.colUpdate('formEscolar', b.dataset.aceptar, { acept: true, avisoAcept: true }); C.toast(tx('Aurrekontua onartuta. Federazioari abisua.', 'Presupuesto aceptado. Aviso a la federación.'), 'ok'); redraw(); } catch (e) { toastErr(e); } }; });
  view.querySelectorAll('[data-borrar]').forEach((b) => { b.onclick = async () => { if (!await confirmSheet({ titulo: tx('Eskaera ezabatu?', '¿Borrar la solicitud?'), boton: tx('Ezabatu', 'Borrar') })) return;
    try { await C.api.colDel('formEscolarPriv', b.dataset.borrar).catch(() => {}); await C.api.colDel('formEscolar', b.dataset.borrar); C.toast(tx('Ezabatuta.', 'Borrada.'), 'ok'); redraw(); } catch (e) { toastErr(e); } }; });
  if (!gest) return;
  view.querySelectorAll('.fm-sol [data-g]').forEach((b) => { b.onclick = () => {
    const card = b.closest('[data-sol]'); const id = card.dataset.sol; const s = L.find((x) => x.id === id); const box = card.querySelector('.fm-gbox'); const k = b.dataset.g;
    box.innerHTML = k === 'conf' ? `<div class="sq-new form"><b>${tx('Berretsi eta aurrekontua erantsi', 'Confirmar y adjuntar el presupuesto')}</b><label class="btn small secondary file-btn">📄 ${tx('Aurrekontua (PDF)', 'Presupuesto (PDF)')}<input type="file" accept="application/pdf" data-pdf hidden></label><p class="fine" data-pdfn></p>
        <label>${tx('Ikastetxeari mezua (aukerakoa)', 'Mensaje al centro (opcional)')}<textarea rows="2" maxlength="600" data-msg></textarea></label><button class="btn ok small" data-ok>${tx('Berretsi eta bidali', 'Confirmar y enviar')}</button></div>`
      : k === 'prop' ? `<div class="sq-new form"><b>${tx('Beste data bat proposatu', 'Proponer otra fecha')}</b><div class="grid3"><label>${tx('Eguna', 'Día')}<input type="date" data-pd value="${esc(s.clases[0]?.d || isoDay())}"></label><label>${tx('Hasiera', 'Inicio')}<input type="time" data-pi value="${esc(s.clases[0]?.i || '09:00')}"></label><label>${tx('Amaiera', 'Final')}<input type="time" data-pf value="${esc(s.clases.at(-1)?.f || '10:30')}"></label></div>
        <label>${tx('Mezua (aukerakoa)', 'Mensaje (opcional)')}<textarea rows="2" maxlength="600" data-msg></textarea></label><button class="btn small" data-ok>${tx('Proposamena bidali', 'Enviar propuesta')}</button></div>`
      : `<div class="sq-new form"><b>${tx('Ezetsi', 'Rechazar')}</b><label>${tx('Arrazoia (ikastetxeak ikusten du)', 'Motivo (lo ve el centro)')}<textarea rows="2" maxlength="600" data-mot required></textarea></label><button class="btn secondary danger small" data-ok>${tx('Ezetsi', 'Rechazar')}</button></div>`;
    let pdf = null;
    box.querySelector('[data-pdf]')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { pdf = await prepareFile(f); box.querySelector('[data-pdfn]').textContent = '📄 ' + f.name; } catch (err) { toastErr(err); } });
    box.querySelector('[data-ok]').onclick = async (ev) => {
      const msg = box.querySelector('[data-msg]')?.value.trim() || '';
      try {
        ev.target.disabled = true;
        if (k === 'conf') {
          if (!pdf) { ev.target.disabled = false; return C.toast(tx('Erantsi aurrekontuaren PDFa.', 'Adjunta el PDF del presupuesto.'), 'error'); }
          const up = await upload(pdf, { tipo: 'formEscolar' });
          await C.api.colSet('formEscolarPriv', id, { presupuesto: up }, true);
          await C.api.colUpdate('formEscolar', id, { estado: 'conf', mensaje: msg, presupuestoNom: up.nombre, acept: false, avisoCentro: true, gestPor: C.S.user.uid });
        } else if (k === 'prop') {
          const pr = { d: box.querySelector('[data-pd]').value, i: box.querySelector('[data-pi]').value, f: box.querySelector('[data-pf]').value };
          if (!pr.d || !pr.i || !pr.f) { ev.target.disabled = false; return C.toast(tx('Eguna eta orduak.', 'Día y horas.'), 'error'); }
          await C.api.colUpdate('formEscolar', id, { estado: 'prop', prop: pr, mensaje: msg, avisoCentro: true, gestPor: C.S.user.uid });
        } else {
          const mot = box.querySelector('[data-mot]').value.trim(); if (!mot) { ev.target.disabled = false; return C.toast(tx('Idatzi arrazoia.', 'Escribe el motivo.'), 'error'); }
          await C.api.colUpdate('formEscolar', id, { estado: 'rech', motivo: mot, avisoCentro: true, gestPor: C.S.user.uid });
        }
        C.toast(tx('Bidalita. Ikastetxeak abisua jasotzen du.', 'Enviado. El centro recibe el aviso.'), 'ok'); redraw();
      } catch (err) { toastErr(err); ev.target.disabled = false; }
    };
  }; });
}
async function escGestion(view, alive) {
  const C = X.C; const t = temporadaActual();
  if (!gestorEsc()) { view.innerHTML = back(hF()) + notice('🔒 ' + C.t('noAccess')); return; }
  view.innerHTML = back(hF()) + escHead(tx('kudeaketa', 'gestión')) + loading();
  let L = []; const privs = {};
  try { L = (await C.api.colList('formEscolar', [['curso', '==', t]])) || []; } catch (e) { toastErr(e); }
  try { ((await C.api.colList('formEscolarPriv')) || []).forEach((p) => { privs[p.id] = p; }); } catch (e) { console.warn(e); }
  if (!alive()) return;
  L.sort((a, b) => ((a.clases || [])[0]?.d || '').localeCompare((b.clases || [])[0]?.d || ''));
  const st = (C.S.fmGest ||= { tab: 'pend', cal: calIni(L) });
  const draw = () => {
    const n = L.filter((s) => s.estado === 'pend').length;
    const seg = `<div class="seg fm-seg">${[['pend', `${tx('Berretsi gabe', 'Sin confirmar')} (${n})`], ['all', tx('Guztiak', 'Todas')], ['cal', '📅 ' + tx('Egutegia', 'Calendario')]].map(([k, l]) => `<button class="${st.tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>`;
    const body = st.tab === 'cal' ? calendario(st.cal, L, true, privs) : (() => { const LL = L.filter((s) => st.tab === 'all' || s.estado === 'pend'); return LL.length ? LL.map((s) => solCard(s, privs[s.id], true)).join('') : `<p class="muted">${tx('Ez dago berretsi gabeko eskaerarik.', 'No hay solicitudes sin confirmar.')}</p>`; })();
    view.innerHTML = back(hF()) + escHead(tx('kudeaketa', 'gestión')) + seg + body + `<button class="btn secondary" id="g-xls">⬇ Excel</button>`;
    view.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.tab; draw(); }; });
    if (st.tab === 'cal') bindCal(view, st.cal, draw); else bindSol(view, L, privs, true, () => escGestion(view, alive));
    view.querySelector('#g-xls').onclick = () => exportXlsx(`Promocion-escolar-${t}`, [['Solicitudes', [['Centro', 'Profesor/a', 'Correo', 'Teléfono', 'Etapa', 'Curso', 'Clase', 'Alumnos/as', 'Día', 'Inicio', 'Final', 'Estado', 'Presupuesto aceptado']]
      .concat(L.flatMap((s) => (s.clases || []).map((c) => [s.centro, privs[s.id]?.prof || '', privs[s.id]?.mail || '', privs[s.id]?.tel || '', etapa(c.e), curso(c.c), c.n, c.a, c.d, c.i, c.f, est(s.estado), s.acept ? 'Sí' : 'No'])))]]).catch(toastErr);
  };
  draw();
}
