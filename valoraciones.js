// =====================================================================
//  v24 (ítem 103) · VALORACIÓN DE LAS SEDES (cuestionario de satisfacción)
//  · Tras cada competición, cualquier persona usuaria valora la sede (7 días).
//  · ANÓNIMO: la respuesta no guarda quién la ha enviado; aparte se guarda una
//    marca «ya ha respondido» (valoracionesHechas) para que sea una por cuenta.
//  · Resultados: personal GIF (todas) y el club organizador (las de sus sedes).
//  · Basado en el formulario «Igerilekuen balorazioa · Valoración de piscinas».
// =====================================================================
import { X, tx, esc, back, loading, notice, compsCalendario, toastErr } from './ext-common.js';
import { clubDe } from './fed-content.js';

const C = () => X.C;
export const PREG_VAL = [
  { id: 'acc', eu: 'Sarbideak eta aparkalekua', es: 'Accesos y aparcamiento' }, { id: 'grad', eu: 'Harmailak (erosotasuna eta ikuspena)', es: 'Gradas (comodidad y visibilidad)' },
  { id: 'comp', eu: 'Lehiaketa-eremua (igerilekua eta ura)', es: 'Zona de competición (piscina y agua)' }, { id: 'cal', eu: 'Berotze-eremua', es: 'Zona de calentamiento' },
  { id: 'vest', eu: 'Aldagelak eta dutxak', es: 'Vestuarios y duchas' }, { id: 'wc', eu: 'Komunak eta garbitasuna', es: 'Baños y limpieza' },
  { id: 'temp', eu: 'Giro-tenperatura eta aireztapena', es: 'Temperatura ambiente y ventilación' }, { id: 'cafe', eu: 'Kafetegia eta jatekoak', es: 'Cafetería y comida' },
  { id: 'hor', eu: 'Ordutegiak betetzea', es: 'Cumplimiento de horarios' }, { id: 'mega', eu: 'Megafonia eta informazioa (pantaila, emaitzak)', es: 'Megafonía e información (pantalla, resultados)' },
  { id: 'org', eu: 'Antolaketa orokorra', es: 'Organización general' }, { id: 'general', eu: 'Balorazio orokorra', es: 'Valoración general' }];
export const GRUPOS_VAL = [{ id: 'deportista', eu: 'Kirolaria', es: 'Deportista' }, { id: 'familia', eu: 'Familia / ikuslea', es: 'Familia / público' }, { id: 'tecnico', eu: 'Teknikaria', es: 'Técnico/a' }, { id: 'arbitro', eu: 'Epailea', es: 'Árbitro/a' }, { id: 'otros', eu: 'Besteak', es: 'Otros' }];
const CARAS = ['😞', '🙁', '😐', '🙂', '😍'];
const DIAS = 7;
const slug = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tcase = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia');
const hoy = () => new Date().toISOString().slice(0, 10);
const masDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
/** Competiciones terminadas hace ≤ 7 días (ayer incluido) */
export async function abiertas() {
  const h = hoy();
  return (await compsCalendario()).filter((c) => (c.fin || c.inicio) < h && masDias(c.fin || c.inicio, DIAS) >= h && (c.sedes || []).length);
}
const ck = (c) => slug(c.id).slice(0, 80);
async function hecha(c) { try { return !!(await C().api.colGet('valoracionesHechas', `${ck(c)}__${C().S.user.uid}`)); } catch { return false; } }
/** Tarjeta «Valora la sede» para el inicio (vacía si no hay nada pendiente) */
export async function tarjetaValorar(el) {
  const c = C(); if (!el || !c.S.user || !c.S.profile) return;
  try {
    const ab = await abiertas(); const pend = []; for (const x of ab) if (!(await hecha(x))) pend.push(x);
    if (!pend.length) return;
    el.innerHTML = `<a class="card mi-row val-card" href="${c.href('valoraciones', c.S.lang)}"><span class="mi-ic">⭐</span><span class="mi-t"><strong>${tx('Baloratu egoitza', 'Valora la sede')}</strong><small>${esc(pend.map((x) => (c.S.lang === 'es' ? x.nombre_es : x.nombre)).slice(0, 2).join(' · '))}</small></span><span class="mi-go">›</span></a>`;
  } catch (e) { console.warn(e); }
}

export async function viewValoraciones(view, alive, extra) {
  const c = C();
  if (!c.S.user) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  const parts = String(extra || '').split('/').filter(Boolean);
  if (parts[0] === 'resultados') return resultados(view, alive);
  view.innerHTML = loading();
  const ab = await abiertas(); const est = await Promise.all(ab.map(hecha)); if (!alive()) return;
  const ver = c.isStaff() || c.hasRole('club') || c.hasRole('tecnico');
  if (parts[0]) { const x = ab.find((y) => ck(y) === parts[0]); if (x && !est[ab.indexOf(x)]) return formulario(view, alive, x); }
  view.innerHTML = back(c.href('home', c.S.lang)) + `<h1>⭐ ${tx('Egoitzen balorazioa', 'Valoración de sedes')}</h1>
    <p class="fine">${tx('Erantzunak anonimoak dira: inork ez du ikusten nork erantzun duen. Txapelketa bakoitza 7 egunez baloratu daiteke.', 'Las respuestas son anónimas: nadie ve quién ha respondido. Cada competición se puede valorar durante 7 días.')}</p>
    ${ab.length ? `<div class="mi-list">${ab.map((x, i) => `<a class="card mi-row" ${est[i] ? '' : `href="${c.href('valoraciones', c.S.lang, ck(x))}"`}><span class="mi-ic">${est[i] ? '✅' : '⭐'}</span><span class="mi-t"><strong>${esc(c.S.lang === 'es' ? x.nombre_es : x.nombre)}</strong><small>${x.inicio.split('-').reverse().join('/')} · ${esc(x.sedes.map((s) => tcase(s.lugar)).join(' · '))}${est[i] ? ' · ' + tx('Baloratuta. Eskerrik asko!', 'Valorada. ¡Gracias!') : ''}</small></span>${est[i] ? '' : '<span class="mi-go">›</span>'}</a>`).join('')}</div>`
      : `<p class="muted">${tx('Orain ez dago baloratzeko txapelketarik.', 'Ahora no hay competiciones para valorar.')}</p>`}
    ${ver ? `<p><a class="btn secondary" href="${c.href('valoraciones', c.S.lang, 'resultados')}">📊 ${tx('Emaitzak ikusi', 'Ver resultados')}</a></p>` : ''}`;
}
function formulario(view, alive, x) {
  const c = C(); const L = c.S.lang;
  view.innerHTML = back(c.href('valoraciones', L)) + `<h1>⭐ ${tx('Baloratu egoitza', 'Valora la sede')}</h1><p><b>${esc(L === 'es' ? x.nombre_es : x.nombre)}</b> · ${x.inicio.split('-').reverse().join('/')}</p>
    <form class="card form" id="vf">
      ${x.sedes.length > 1 ? `<label>${tx('Zein egoitzatan egon zinen?', '¿En qué sede estuviste?')}<select name="sede">${x.sedes.map((s, i) => `<option value="${i}">${esc(tcase(s.lugar))}${s.kiroldegia ? ' · ' + esc(tcase(s.kiroldegia)) : ''}</option>`).join('')}</select></label>` : `<p class="pills"><span>📍 ${esc(tcase(x.sedes[0].lugar))}${x.sedes[0].kiroldegia ? ' · ' + esc(tcase(x.sedes[0].kiroldegia)) : ''}</span></p>`}
      <fieldset><legend>${tx('Zein taldetakoa zara?', '¿A qué grupo perteneces?')}</legend><div class="chips">${GRUPOS_VAL.map((g) => `<label class="chip-r"><input type="radio" name="grupo" value="${g.id}"> ${esc(g[L])}</label>`).join('')}</div></fieldset>
      ${PREG_VAL.map((p) => `<fieldset class="val-q ${p.id === 'general' ? 'gen' : ''}"><legend>${esc(p[L])}</legend><div class="val-caras">${CARAS.map((cara, i) => `<label title="${i + 1}"><input type="radio" name="${p.id}" value="${i + 1}"><span>${cara}</span></label>`).join('')}
        ${p.id !== 'general' ? `<label class="val-na"><input type="radio" name="${p.id}" value="0"><span>${tx('Ez dut erabili', 'No lo he usado')}</span></label>` : ''}</div></fieldset>`).join('')}
      <label>${tx('Iruzkina (aukerakoa)', 'Comentario (opcional)')}<textarea name="coment" maxlength="600" rows="3"></textarea></label>
      <p class="fine">🔒 ${tx('Anonimoa: ez da zure izenik gordetzen. Iruzkina antolatzaileak eta federazioak ikusiko dute.', 'Anónimo: no se guarda tu nombre. El comentario lo verán la organización y la federación.')}</p>
      <button class="btn" id="vs">${tx('Bidali', 'Enviar')}</button></form>`;
  const f = view.querySelector('#vf');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f); const r = {}; PREG_VAL.forEach((p) => { const v = fd.get(p.id); if (v !== null) r[p.id] = Number(v); });
    if (!fd.get('grupo')) return c.toast(tx('Aukeratu zure taldea.', 'Elige tu grupo.'), 'error');
    if (!r.general) return c.toast(tx('Eman balorazio orokorra.', 'Da la valoración general.'), 'error');
    const s = x.sedes[Number(fd.get('sede') || 0)]; const o = clubDe(s.organizador);
    const btn = view.querySelector('#vs'); btn.disabled = true;
    try {
      await c.api.valorar(`${ck(x)}__${c.S.user.uid}`, { ck: ck(x), comp: x.nombre, compId: x.id, fecha: Date.parse(hoy() + 'T00:00:00'), lugar: tcase(s.lugar), kd: tcase(s.kiroldegia), org: o?.n || tcase(s.organizador), orgClubId: slug(o?.n || s.organizador),
        grupo: fd.get('grupo'), r, coment: String(fd.get('coment') || '').trim().slice(0, 600), oculto: false });
      c.toast(tx('Eskerrik asko!', '¡Gracias!'), 'ok'); location.hash = c.href('valoraciones', c.S.lang);
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
}
async function resultados(view, alive) {
  const c = C(); const staff = c.isStaff();
  if (!staff && !c.hasRole('club') && !c.hasRole('tecnico')) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  view.innerHTML = loading();
  let V = [];
  try { V = staff ? await c.api.colList('valoraciones', [], null, 5000) : await c.api.colList('valoraciones', [['orgClubId', '==', c.S.profile.clubId || '__']], null, 5000); } catch (e) { console.warn(e); }
  if (!alive()) return;
  const by = {}; V.forEach((v) => { const k = `${v.kd || '—'}|${v.lugar || ''}`; (by[k] ||= []).push(v); });
  const med = (arr, id) => { const a = arr.map((v) => v.r?.[id]).filter((n) => n > 0); return a.length ? (a.reduce((s, n) => s + n, 0) / a.length) : 0; };
  const f1 = (n) => (n ? n.toFixed(1).replace('.', ',') : '—');
  const L = c.S.lang;
  view.innerHTML = back(staff ? c.href('intranet', L, 'g/tramites') : c.href('valoraciones', L)) + `<h1>📊 ${tx('Egoitzen balorazioa', 'Valoración de sedes')}</h1>
    <p class="fine">${staff ? tx('Erantzun guztiak (anonimoak).', 'Todas las respuestas (anónimas).') : tx('Zure klubak antolatutako egoitzen erantzunak (anonimoak).', 'Respuestas de las sedes que organiza tu club (anónimas).')} ${V.length} ${tx('erantzun', 'respuestas')}.</p>
    ${staff ? `<p><button class="btn small secondary" id="vx">⬇ Excel</button></p>` : ''}
    ${Object.entries(by).sort((a, b) => med(b[1], 'general') - med(a[1], 'general')).map(([k, arr]) => { const [kd, lug] = k.split('|');
      return `<details class="card val-res"><summary><b>${esc(kd)}</b> · ${esc(lug)} <span class="val-m">${f1(med(arr, 'general'))}/5</span> <small>(${arr.length})</small></summary>
        <table class="tbl"><tr><th>${tx('Galdera', 'Pregunta')}</th><th class="n">${tx('Batez bestekoa', 'Media')}</th></tr>${PREG_VAL.map((p) => `<tr><td>${esc(p[L])}</td><td class="n">${f1(med(arr, p.id))}</td></tr>`).join('')}</table>
        <h4>${tx('Iruzkinak', 'Comentarios')}</h4>${arr.filter((v) => v.coment && (!v.oculto || staff)).map((v) => `<p class="val-c ${v.oculto ? 'oculto' : ''}">“${esc(v.coment)}” <small>${esc(GRUPOS_VAL.find((g) => g.id === v.grupo)?.[L] || '')} · ${esc(v.comp || '')}</small>${staff ? ` <button class="link small-link" data-oc="${esc(v.id)}" data-v="${v.oculto ? '0' : '1'}">${v.oculto ? tx('Erakutsi', 'Mostrar') : tx('Ezkutatu', 'Ocultar')}</button>` : ''}</p>`).join('') || `<p class="muted">—</p>`}</details>`; }).join('') || `<p class="muted">${tx('Oraindik ez dago erantzunik.', 'Todavía no hay respuestas.')}</p>`}`;
  view.querySelectorAll('[data-oc]').forEach((b) => { b.onclick = async () => { try { await c.api.colUpdate('valoraciones', b.dataset.oc, { oculto: b.dataset.v === '1' }); resultados(view, alive); } catch (err) { toastErr(err); } }; });
  view.querySelector('#vx')?.addEventListener('click', async () => { const { exportXlsx } = await import('./informes.js');
    await exportXlsx('Valoracion-de-sedes', [['Respuestas', [['Fecha', 'Competición', 'Localidad', 'Polideportivo', 'Organizador', 'Grupo', ...PREG_VAL.map((p) => p.es), 'Comentario']]
      .concat(V.map((v) => [new Date(v.fecha).toLocaleDateString('es-ES'), v.comp || '', v.lugar || '', v.kd || '', v.org || '', v.grupo || '', ...PREG_VAL.map((p) => v.r?.[p.id] || ''), v.coment || '']))]]); });
}
