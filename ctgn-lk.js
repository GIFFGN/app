// =====================================================================
//  v27 (ítem 110) · CTGN + COMPETICIONES
//  1 · La deportista une su ficha de nadador/a (lo hace ella misma).
//  2 · Panel e informe de competición del grupo para el equipo técnico.
//  3 · Notas compartidas con el entrenador/a (solo si la persona quiere) y respuesta.
//  4 · Objetivos y mínimas puestos por el técnico/a (aviso al conseguirlos: V26.gs).
//  5 · Bienestar: sugiere «Competición» el día que nada · sensaciones ↔ marcas.
//  6 · Plan semanal: competiciones del calendario de esa semana.
//  Firestore: ctgnAtletas.nadK/nadNom · ctgnObjetivos · misNotas (comparte, resp).
// =====================================================================
import { X, tx, esc, back, loading, notice, toastErr, dmy, isoDay, confirmSheet, compsCalendario, compName } from './ext-common.js';
import { openPrivate } from './gestiones.js';
import { LK, fmt, parseT, slug } from './lehiaketak.js';

const C = () => X.C;
const h = (x = '') => C().href('ctgn', C().S.lang, x);
const FACES = ['😣', '😕', '😐', '🙂', '🤩'];
const evLab = (d, s) => `${d} m ${LK.lab(LK.ST[s] || [s, s])}`;

async function miFicha() { return (await C().api.colGet('ctgnAtletas', C().S.user.uid).catch(() => null)) || {}; }
async function linkedAthletes() { return (await C().api.colList('ctgnAtletas', [['activo', '==', true]])).filter((a) => a.nadK).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '')); }

export function cardsDeportista(card) {
  return card(h('competiciones'), '🏊', tx('Nire lehiaketak', 'Mis competiciones'), tx('Zure markak, berez', 'Tus marcas, solas'))
    + card(h('objetivos'), '🎯', tx('Nire helburuak eta minimoak', 'Mis objetivos y mínimas'), tx('Zure entrenatzaileak jarriak', 'Puestos por tu entrenador/a'))
    + card(h('notas'), '💬', tx('Partekatutako oharrak', 'Notas compartidas'), tx('Zure entrenatzailearekin', 'Con tu entrenador/a'));
}
export function cardsTecnico(card) {
  return card(h('grupo'), '🏊', tx('Taldearen lehiaketak', 'Competiciones del grupo'), tx('Txostena eta zuzenekoa', 'Informe y en directo'))
    + card(h('objetivos'), '🎯', tx('Helburuak eta minimoak', 'Objetivos y mínimas'), tx('Kirolari bakoitzari', 'Para cada deportista'))
    + card(h('notas'), '💬', tx('Partekatutako oharrak', 'Notas compartidas'), tx('Kirolariek partekatzen dituztenak', 'Las que comparten los deportistas'))
    + card(h('sensaciones'), '😊', tx('Sentsazioak eta errendimendua', 'Sensaciones y rendimiento'), tx('Ongizatea ↔ markak', 'Bienestar ↔ marcas'));
}

export async function viewCtgnLk(view, alive, p, mgr, ath) {
  view.innerHTML = loading();
  try {
    switch (p[0]) {
      case 'competiciones': return ath ? await misCompeticiones(view, alive) : null;
      case 'grupo': return mgr ? await grupo(view, alive, p[1]) : null;
      case 'objetivos': return await objetivos(view, alive, mgr);
      case 'notas': return await notas(view, alive, mgr);
      case 'sensaciones': return await sensaciones(view, alive, mgr ? null : C().S.user.uid);
    }
  } catch (e) { toastErr(e); view.innerHTML = back(h('')) + notice(esc(e.message || String(e))); }
}

// ---------- 1 · vincular y «Mis competiciones» ----------
async function misCompeticiones(view, alive) {
  const f = await miFicha(); if (!alive()) return;
  if (!f.nadK) return vincular(view, alive);
  const hst = await LK.historial(f.nadK); if (!alive()) return;
  const by = {}; hst.forEach((x) => (by[x.comp] ||= { nom: x.compNom, fecha: x.fecha, l: [] }).l.push(x));
  const best = {}; [...hst].sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((x) => { const kk = x.ev + '|' + x.pool; x.pb = !!best[kk] && x.t < best[kk]; if (!best[kk] || x.t < best[kk]) best[kk] = x.t; });   // mejor marca = mejora una marca anterior de la app
  view.innerHTML = back(h('')) + `<h1>🏊 ${tx('Nire lehiaketak', 'Mis competiciones')}</h1><p class="fine">🏊 ${esc(f.nadNom || '')} · <button class="link" data-unlink>${tx('Ez naiz ni / desegin', 'No soy yo / deshacer')}</button></p>`
    + (hst.length ? Object.entries(by).sort((a, b) => b[1].fecha.localeCompare(a[1].fecha)).map(([cid, g]) => `<h2 class="lk-grp">${esc(g.nom)} · ${dmy(g.fecha)}</h2>` + g.l.map((x) => { const d = x.seed ? x.t - x.seed : null;
      return `<a class="lk-res" href="${LK.H(cid + '/r/' + x.pid + '/' + f.nadK)}"><span class="pl ${x.pos && x.pos <= 3 ? 'm' + x.pos : ''}">${x.pos || '—'}</span><span class="tx"><b>${esc(x.evNom)}${x.pb ? `<span class="lk-b pb">${tx('MARKA ONENA', 'MEJOR MARCA')}</span>` : ''}</b><small>${x.seed ? tx('egiaztatua', 'acreditada') + ' ' + fmt(x.seed) : ''} · ${x.pool} m</small></span><span class="lkt">${fmt(x.t)}${d != null ? `<small class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d.toFixed(2)}</small>` : ''}</span></a>`; }).join('')).join('')
      + `<p><a class="btn secondary small" href="${LK.H('markak/' + f.nadK)}">📈 ${tx('Bilakaera ikusi', 'Ver la evolución')}</a></p>`
      : notice(tx('Oraindik ez dago zure markarik aplikazioan.', 'Todavía no hay marcas tuyas en la app.')));
  view.querySelector('[data-unlink]').onclick = async () => {
    if (!(await confirmSheet({ titulo: tx('Fitxa askatu?', '¿Desvincular la ficha?'), conserva: [tx('Zure oharrak eta emaitzak', 'Tus notas y resultados')], boton: tx('Askatu', 'Desvincular'), suave: true }))) return;
    try { await C().api.colSet('ctgnAtletas', C().S.user.uid, { nadK: null, nadNom: null }); C().render(); } catch (e) { toastErr(e); }
  };
}
async function vincular(view, alive) {
  const pr = C().S.profile || {}; const st0 = (C().S.lkv ||= { q: (pr.apellidos || '').split(' ')[0] || '' });
  view.innerHTML = back(h('')) + `<h1>🏊 ${tx('Zein zara zu?', '¿Cuál eres tú?')}</h1><p class="muted">${tx('Aplikazioko txapelketetan bilatzen dugu zure lehen abizenarekin. Aukeratu zure fitxa: zuk bakarrik lot zaitezke.', 'Buscamos en las competiciones de la app por tu primer apellido. Elige tu ficha: solo tú puedes vincularte.')}</p>
    <input type="search" class="search" id="v-q" value="${esc(st0.q)}" placeholder="${tx('Lehen abizena', 'Primer apellido')}"><div id="v-l">${loading()}</div>
    <div class="card fine">🔒 ${tx('Zure entrenatzaileak zure emaitzak ikusiko ditu (jada publikoak dira). Zure oharrak pribatuak dira, partekatzen dituzunak izan ezik.', 'Tu entrenador/a verá tus resultados (ya son públicos). Tus notas siguen siendo privadas salvo las que compartas.')}</div>`;
  const draw = async () => {
    const p = slug(st0.q); const box = view.querySelector('#v-l'); if (!p || p.length < 3) { box.innerHTML = `<p class="fine">${tx('Idatzi gutxienez 3 letra.', 'Escribe al menos 3 letras.')}</p>`; return; }
    const l = await C().api.colList('lehNad', [['__name__', '>=', p], ['__name__', '<', p + '\uf8ff']], null, 40).catch(() => []); if (!alive()) return;
    box.innerHTML = l.length ? l.map((x) => `<button class="card mi-row" data-k="${esc(x.id)}" data-n="${esc(x.n || x.id)}" style="width:100%;text-align:left;border:0;font:inherit;cursor:pointer"><span class="mi-ic">🏊</span><span class="mi-t"><strong>${esc(x.n || x.id)}</strong><small>${esc(x.cl || '')}${x.y ? ' · ' + x.y : ''} · ${(x.c || []).length} ${tx('proba', 'pruebas')}</small></span><span class="mi-go">✓</span></button>`).join('')
      : notice(tx('Ez da aurkitu. Zure lehen txapelketaren emaitzak igotzen direnean agertuko zara.', 'No se ha encontrado. Aparecerás cuando se suban los resultados de tu primera competición.'));
    box.querySelectorAll('[data-k]').forEach((b) => (b.onclick = async () => {
      if (!(await confirmSheet({ titulo: tx('Hau zara zu?', '¿Eres tú?') + ' ' + b.dataset.n, texto: tx('Zure markak «Nire lehiaketak» atalean agertuko dira, eta zure entrenatzaileak ikusiko ditu.', 'Tus marcas aparecerán en «Mis competiciones» y las verá tu entrenador/a.'), boton: tx('Bai, ni naiz', 'Sí, soy yo'), suave: true }))) return;
      try { await C().api.colSet('ctgnAtletas', C().S.user.uid, { nadK: b.dataset.k, nadNom: b.dataset.n }); C().toast(tx('Fitxa lotuta.', 'Ficha vinculada.'), 'ok'); C().render(); } catch (e) { toastErr(e); }
    }));
  };
  let tm; view.querySelector('#v-q').oninput = (e) => { st0.q = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 350); }; draw();
}

// ---------- 2 · panel e informe del grupo ----------
async function grupo(view, alive, cid) {
  const [ath, l] = await Promise.all([linkedAthletes(), LK.comps()]); if (!alive()) return;
  if (!cid) {
    const rows = []; for (const cp of l.slice(0, 30)) { const I = await LK.idx(cp.id); const n = ath.filter((a) => I.nad?.[a.nadK]).length; if (n) rows.push([cp, n]); if (!alive()) return; }
    view.innerHTML = back(h('')) + `<h1>🏊 ${tx('Taldearen lehiaketak', 'Competiciones del grupo')}</h1><p class="fine">${ath.length} ${tx('kirolari lotuta', 'deportistas vinculados')}. ${tx('Kirolari bakoitzak bere fitxa lotzen du GITZen («Nire lehiaketak»).', 'Cada deportista vincula su ficha en el CTGN («Mis competiciones»).')}</p>`
      + (rows.length ? rows.map(([cp, n]) => `<a class="card mi-row" href="${h('grupo/' + cp.id)}"><span class="mi-ic">${LK.estado(cp) === 'live' ? '🔴' : '📊'}</span><span class="mi-t"><strong>${esc(LK.cName(cp))}</strong><small>${dmy(cp.fecha)} · ${n} ${tx('kirolari', 'deportistas')}</small></span><span class="mi-go">›</span></a>`).join('') : notice(tx('Oraindik ez dago taldeko emaitzarik.', 'Todavía no hay resultados del grupo.')));
    return;
  }
  const cp = await LK.comp(cid); const I = await LK.idx(cid); if (!alive()) return;
  const mine = ath.filter((a) => I.nad?.[a.nadK]); const filas = []; let mejoran = 0; let total = 0;
  for (const a of mine) {
    const pids = LK.pidsDe(I.nad[a.nadK]); const hst = await LK.historial(a.nadK); const out = [];
    for (const pid of pids) {
      const p = (cp.pruebas || []).find((x) => String(x.id) === String(pid)); if (!p) continue; const d = await LK.prueba(cid, pid);
      const res = LK.ordenRes(d.res); const r = res.find((x) => x.k === a.nadK); const e = (d.ent || []).find((x) => x.k === a.nadK);
      if (!r) { const H = LK.heatsDe(d); const hi = H.findIndex((hh) => hh.some((y) => y.k === a.nadK)); out.push({ p, pend: true, hora: p.hora, serie: hi + 1, calle: hi >= 0 ? H[hi].find((y) => y.k === a.nadK).l : null, seed: e?.t }); continue; }
      const prevBest = hst.filter((x) => x.ev === LK.evCode(p) && x.pool === (cp.piscina || 25) && x.fecha < cp.fecha).reduce((m, x) => Math.min(m, x.t), Infinity);
      const pb = !!r.t && isFinite(prevBest) && r.t < prevBest; total++; if (r.t && e?.t && r.t < e.t) mejoran++;
      out.push({ p, r, pos: r.st ? '—' : res.filter((x) => !x.st).indexOf(r) + 1, seed: e?.t, pb, prevBest: isFinite(prevBest) ? prevBest : null });
    }
    if (!alive()) return; filas.push({ a, out });
  }
  view.innerHTML = back(h('grupo')) + `<h1>📊 ${esc(LK.cName(cp))}</h1><p class="fine">${dmy(cp.fecha)} · ${esc(cp.lugar || '')}${LK.estado(cp) === 'live' ? ' · 🔴 ' + tx('zuzenean', 'en directo') : ''}</p>
    <div class="lk-kpis"><div><b>${total}</b><small>${tx('Emaitza', 'Resultados')}</small></div><div><b class="dn">${mejoran}</b><small>${tx('Egiaztatua hobetu', 'Mejoran la acreditada')}</small></div><div><b>${filas.reduce((s, f) => s + f.out.filter((x) => x.pb).length, 0)}</b><small>${tx('Marka onenak', 'Mejores marcas')}</small></div></div>`
    + filas.map(({ a, out }) => `<div class="card"><b>${esc(a.nombre || a.nadNom)}</b> <small class="muted">${esc(a.club || '')}</small>${out.map((x) => x.pend
      ? `<div class="lk-row2"><span>${esc(LK.pShort(x.p))} <small class="muted">${x.hora || ''}${x.serie > 0 ? ` · ${tx('seriea', 'serie')} ${x.serie}, ${tx('kalea', 'calle')} ${x.calle}` : ''}</small></span><span class="muted">⏳ ${fmt(x.seed)}</span></div>`
      : `<a class="lk-row2" href="${LK.H(cid + '/r/' + x.p.id + '/' + a.nadK)}"><span>${x.pos}. ${esc(LK.pShort(x.p))}${x.pb ? ` <span class="lk-b pb">${tx('ONENA', 'MEJOR')}</span>` : ''}</span><span><b>${x.r.st ? esc(x.r.st) : fmt(x.r.t)}</b>${x.seed && x.r.t ? ` <small class="${x.r.t - x.seed > 0 ? 'up' : 'dn'}">${(x.r.t - x.seed > 0 ? '+' : '') + (x.r.t - x.seed).toFixed(2)}</small>` : ''}</span></a>`).join('')}</div>`).join('')
    + `<button class="btn secondary small" data-xls>⬇ Excel</button>`;
  view.querySelector('[data-xls]').onclick = async () => {
    try { const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.18.5/package/xlsx.mjs').catch(() => import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm'));
      const rows = []; filas.forEach(({ a, out }) => out.forEach((x) => rows.push({ [tx('Kirolaria', 'Deportista')]: a.nombre || a.nadNom, [tx('Proba', 'Prueba')]: LK.pShort(x.p), [tx('Postua', 'Puesto')]: x.pos || '', [tx('Marka', 'Marca')]: x.r ? (x.r.st || fmt(x.r.t)) : '', [tx('Egiaztatua', 'Acreditada')]: fmt(x.seed), [tx('Aldea', 'Diferencia')]: x.r?.t && x.seed ? +(x.r.t - x.seed).toFixed(2) : '', [tx('Aurreko onena', 'Mejor anterior')]: x.prevBest ? fmt(x.prevBest) : '', [tx('Marka onena', 'Mejor marca')]: x.pb ? '✓' : '' })));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'GITZ'); XLSX.writeFile(wb, `GITZ-${slug(LK.cName(cp))}.xlsx`);
    } catch (e) { toastErr(e); }
  };
}

// ---------- 4 · objetivos y mínimas ----------
async function objetivos(view, alive, mgr) {
  const me = C().S.user.uid;
  const [l, ath] = await Promise.all([C().api.colList('ctgnObjetivos', mgr ? [] : [['uid', '==', me]], null, 500), mgr ? linkedAthletes() : Promise.resolve([])]); if (!alive()) return;
  const hs = {}; for (const o of l) if (o.k && !hs[o.k]) hs[o.k] = await LK.historial(o.k).catch(() => []); if (!alive()) return;
  const item = (o) => { const best = (hs[o.k] || []).filter((x) => x.ev === o.ev && x.pool === Number(o.pool)).reduce((m, x) => Math.min(m, x.t), Infinity); const ok = o.logrado || best <= o.t;
    const ini = (hs[o.k] || []).filter((x) => x.ev === o.ev && x.pool === Number(o.pool))[0]?.t; const pc = ok ? 100 : isFinite(best) && ini && ini > o.t ? Math.max(4, Math.min(99, Math.round(100 * (ini - best) / (ini - o.t)))) : 4;
    return `<div class="lk-note"><b>${esc(evLab(o.d, o.s))} · ${o.pool} m</b>${mgr ? ` · ${esc(o.nom || '')}` : ''}<div class="priv">${esc(o.titulo || '')} · ${tx('jarria', 'puesto por')} ${esc(o.porNom || '')}</div>
      <div class="lk-row2"><span>${tx('Helburua', 'Objetivo')} <b>${fmt(o.t)}</b></span><span>${tx('Onena', 'Mejor')} <b>${isFinite(best) ? fmt(best) : '—'}</b></span></div><div class="lk-prog"><i style="width:${pc}%"></i></div>
      <div class="fine">${ok ? `<b class="dn">✅ ${tx('Lortuta!', '¡Conseguido!')}</b>${o.logrado ? ` · ${esc(o.logrado.comp || '')} ${dmy(o.logrado.fecha || '')}` : ''}` : isFinite(best) ? `${tx('Falta', 'Faltan')} <b>${(best - o.t).toFixed(2)} s</b>` : tx('Oraindik markarik ez', 'Todavía sin marca')}</div>
      ${mgr ? `<button class="link danger-link" data-del="${esc(o.id)}">🗑️ ${tx('Ezabatu', 'Borrar')}</button>` : ''}</div>`; };
  view.innerHTML = back(h('')) + `<h1>🎯 ${tx('Helburuak eta minimoak', 'Objetivos y mínimas')}</h1>`
    + (mgr ? `<details class="card"><summary><b>＋ ${tx('Helburu edo minimo berria', 'Nuevo objetivo o mínima')}</b></summary><form id="o-f" class="form">
      <label>${tx('Kirolaria', 'Deportista')}<select name="a" required>${ath.map((a) => `<option value="${esc(a.id)}">${esc(a.nombre || a.nadNom)}</option>`).join('')}</select></label>
      <div class="two"><label>${tx('Distantzia', 'Distancia')}<select name="d">${[50, 100, 200, 400, 800, 1500].map((d) => `<option>${d}</option>`).join('')}</select></label><label>${tx('Estiloa', 'Estilo')}<select name="s">${Object.keys(LK.ST).map((s) => `<option value="${s}">${esc(LK.lab(LK.ST[s]))}</option>`).join('')}</select></label></div>
      <div class="two"><label>${tx('Igerilekua', 'Piscina')}<select name="pool"><option value="25">25 m</option><option value="50">50 m</option></select></label><label>${tx('Denbora', 'Tiempo')}<input name="t" required placeholder="1:01.50" inputmode="decimal"></label></div>
      <label>${tx('Izenburua', 'Título')}<input name="titulo" placeholder="${tx('adib. Espainiako Haur Txapelketako minimoa', 'p. ej. Mínima Cto. de España Infantil')}" maxlength="80"></label>
      <button class="btn">${tx('Gorde', 'Guardar')}</button></form></details>${ath.length ? '' : notice(tx('Kirolariek beren fitxa lotu behar dute lehenengo.', 'Los deportistas tienen que vincular su ficha primero.'))}` : '')
    + (l.length ? l.sort((a, b) => (a.nom || '').localeCompare(b.nom || '')).map(item).join('') : notice(tx('Oraindik helbururik ez.', 'Todavía no hay objetivos.')));
  view.querySelector('#o-f')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; const a = ath.find((x) => x.id === f.a.value); const t = parseT(f.t.value) ?? parseT(f.t.value + '.00');
    if (!a || !t) return C().toast(tx('Idatzi denbora, adib. 1:01.50', 'Escribe el tiempo, p. ej. 1:01.50'), 'error');
    const pr = C().S.profile || {};
    try { await C().api.colAdd('ctgnObjetivos', { uid: a.id, k: a.nadK, nom: a.nombre || a.nadNom, d: +f.d.value, s: f.s.value, ev: `${f.d.value}${f.s.value}`, pool: +f.pool.value, t, titulo: f.titulo.value.trim(), por: me, porNom: `${pr.nombre || ''} ${pr.apellidos || ''}`.trim(), logrado: null }); C().toast(tx('Gordeta.', 'Guardado.'), 'ok'); C().render(); } catch (err) { toastErr(err); }
  });
  view.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { try { await C().api.colDel('ctgnObjetivos', b.dataset.del); C().render(); } catch (e) { toastErr(e); } }));
}

// ---------- 3 · notas compartidas ----------
async function notas(view, alive, mgr) {
  const me = C().S.user.uid;
  const l = (await C().api.colList('misNotas', mgr ? [['comparte', '==', true]] : [['uid', '==', me]], null, 500)).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  if (!alive()) return;
  const item = (n) => `<div class="lk-note"><h3>${esc(n.pNom || '')} · ${n.t ? fmt(n.t) : ''}</h3><div class="priv">${mgr ? esc(n.autorNom || n.nom || '') + ' · ' : ''}${esc(n.compNom || '')} · ${dmy(n.fecha || '')}</div>
    ${n.f ? `<div style="font-size:1.5rem">${FACES[n.f - 1]}</div>` : ''}${(n.tags || []).length ? `<div class="chips-row">${n.tags.map((t) => `<span class="chip on">${esc(t)}</span>`).join('')}</div>` : ''}
    ${n.txt ? `<p>${esc(n.txt)}</p>` : ''}${n.video ? `<button class="btn secondary small" data-v="${esc(n.id)}">▶ ${tx('Probaren bideoa', 'Vídeo de la prueba')}</button>` : ''}
    ${mgr ? '' : `<label class="lk-share"><input type="checkbox" data-c="${esc(n.id)}" ${n.comparte ? 'checked' : ''}> 👩‍🏫 ${tx('Nire entrenatzailearekin partekatu', 'Compartir con mi entrenador/a')}</label>`}
    ${(n.resp || []).map((x) => `<div class="lk-resp"><b>👩‍🏫 ${esc(x.nom || '')}</b><p>${esc(x.txt)}</p></div>`).join('')}
    ${mgr ? `<textarea data-r="${esc(n.id)}" maxlength="1000" placeholder="${tx('Erantzun…', 'Responder…')}" style="width:100%;min-height:60px;border:1px solid #dde4ec;border-radius:12px;padding:8px;font:inherit"></textarea><button class="btn small" data-send="${esc(n.id)}">${tx('Iruzkina bidali', 'Enviar comentario')}</button>` : ''}
    ${mgr ? '' : `<a class="link" href="${LK.H(n.comp + '/r/' + n.p + '/' + n.k)}">${tx('Ohar osoa ireki', 'Abrir la nota completa')} ›</a>`}</div>`;
  view.innerHTML = back(h('')) + `<h1>💬 ${tx('Partekatutako oharrak', 'Notas compartidas')}</h1><p class="fine">${mgr ? tx('Kirolariek zurekin partekatzea erabakitako oharrak bakarrik.', 'Solo las notas que los deportistas han decidido compartir.') : tx('Zure oharrak. Markatzen dituzunak bakarrik ikusten ditu zure entrenatzaileak.', 'Tus notas. Tu entrenador/a solo ve las que marques.')}</p>`
    + (l.length ? l.map(item).join('') : notice(mgr ? tx('Oraindik inork ez du oharrik partekatu.', 'Todavía nadie ha compartido notas.') : tx('Oraindik ez duzu oharrik. Idatzi bat zure emaitza batean (Lehiaketak).', 'Todavía no tienes notas. Escribe una en uno de tus resultados (Competiciones).')));
  view.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { const n = l.find((x) => x.id === b.dataset.v); openPrivate(n.video.id, { col: 'misNotas', id: n.id }, n.video.nombre); }));
  view.querySelectorAll('[data-c]').forEach((b) => (b.onchange = async () => { const n = l.find((x) => x.id === b.dataset.c); const pr = C().S.profile || {};
    try { await C().api.colSet('misNotas', n.id, { comparte: b.checked, autorNom: `${pr.nombre || ''} ${pr.apellidos || ''}`.trim(), ...(b.checked ? { avisoTec: true } : {}) }); const s = C().S.lk?.notas; if (s?.[n.id]) s[n.id].comparte = b.checked; C().toast(b.checked ? tx('Zure entrenatzailearekin partekatua', 'Compartida con tu entrenador/a') : tx('Jada ez da partekatzen', 'Ya no se comparte'), 'ok'); } catch (e) { toastErr(e); } }));
  view.querySelectorAll('[data-send]').forEach((b) => (b.onclick = async () => { const n = l.find((x) => x.id === b.dataset.send); const txt = view.querySelector(`[data-r="${CSS.escape(n.id)}"]`).value.trim(); if (!txt) return; const pr = C().S.profile || {};
    try { await C().api.colSet('misNotas', n.id, { resp: [...(n.resp || []), { nom: `${pr.nombre || ''} ${pr.apellidos || ''}`.trim(), txt: txt.slice(0, 1000), ts: Date.now() }], avisoDep: true }); C().toast(tx('Iruzkina bidalia', 'Comentario enviado'), 'ok'); C().render(); } catch (e) { toastErr(e); } }));
}

// ---------- 5 · sensaciones ↔ marcas ----------
async function sensaciones(view, alive, soloUid) {
  const ath = soloUid ? [await miFicha().then((f) => ({ ...f, id: soloUid }))] : await linkedAthletes(); if (!alive()) return;
  const desde = new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10);
  const bien = await C().api.colList('ctgnBienestar', soloUid ? [['uid', '==', soloUid]] : [['dia', '>=', desde]], null, 10000).catch(() => []); if (!alive()) return;
  const pts = [];
  for (const a of ath.filter((x) => x.nadK)) { const hst = await LK.historial(a.nadK).catch(() => []);
    hst.filter((x) => x.fecha >= desde && x.seed).forEach((x) => { const b = bien.find((y) => y.uid === a.id && y.dia === x.fecha && y.pre?.a); if (b) pts.push({ a: b.pre.a, d: +(x.t - x.seed).toFixed(2), nom: a.nombre || a.nadNom, ev: x.evNom }); }); }
  if (!alive()) return;
  let r = null; if (pts.length > 2) { const mx = pts.reduce((s, p) => s + p.a, 0) / pts.length; const my = pts.reduce((s, p) => s + p.d, 0) / pts.length; const sxy = pts.reduce((s, p) => s + (p.a - mx) * (p.d - my), 0); const sx = Math.sqrt(pts.reduce((s, p) => s + (p.a - mx) ** 2, 0)); const sy = Math.sqrt(pts.reduce((s, p) => s + (p.d - my) ** 2, 0)); r = sx && sy ? sxy / (sx * sy) : null; }
  const md = Math.max(0.5, ...pts.map((p) => Math.abs(p.d)));
  view.innerHTML = back(h('')) + `<h1>😊 ${tx('Sentsazioak eta errendimendua', 'Sensaciones y rendimiento')}</h1>
    <p class="fine">${tx('Txapelketa egunean, igeri egin aurreko aldartea (1–5) eta marka egiaztatuarekiko aldea (azken 6 hilabeteak).', 'El día de la competición: ánimo antes de nadar (1–5) y diferencia con la marca acreditada (últimos 6 meses).')}</p>
    ${pts.length ? `<div class="lk-chart"><svg viewBox="0 0 330 190" role="img" aria-label="${tx('Sentsazioak eta markak', 'Sensaciones y marcas')}"><line x1="40" y1="20" x2="40" y2="160" stroke="#dde4ec"/><line x1="40" y1="90" x2="320" y2="90" stroke="#dde4ec" stroke-dasharray="3 3"/>
      ${[1, 2, 3, 4, 5].map((v) => `<text x="${40 + (v - 1) * 68}" y="176" font-size="10" text-anchor="middle" fill="#5f6b7a">${v}</text>`).join('')}
      ${pts.map((p, i) => `<circle cx="${40 + (p.a - 1) * 68 + ((i % 5) - 2) * 3}" cy="${90 + (p.d / md) * 65}" r="6" fill="${p.d < 0 ? '#1f8a4c' : '#c0392b'}" opacity=".8"><title>${esc(p.nom)} · ${esc(p.ev)} · ${p.d > 0 ? '+' : ''}${p.d}</title></circle>`).join('')}
      <text x="180" y="188" font-size="10" text-anchor="middle" fill="#5f6b7a">${tx('Aldartea igeri egin aurretik', 'Ánimo antes de nadar')}</text></svg>
      <small class="muted">${tx('Berdea = egiaztatua hobetu zuen (gorago = azkarrago).', 'Verde = mejoró la acreditada (más arriba = más rápido).')} ${r != null ? `r = ${r.toFixed(2).replace('.', ',')} (${pts.length} ${tx('proba', 'pruebas')})${pts.length < 10 ? ' · ' + tx('datu gutxi: kontuz', 'pocos datos: con cautela') : ''}` : ''}</small></div>`
      : notice(tx('Oraindik ez dago daturik: ongizatea txapelketa egunean erregistratu behar da eta fitxa lotuta egon.', 'Todavía no hay datos: hace falta registrar el bienestar el día de la competición y tener la ficha vinculada.'))}`;
}

// ---------- 5 · ¿hoy has nadado una competición? (para el bienestar) ----------
export async function compDelDia(dia) {
  try { const f = await miFicha(); if (!f.nadK) return null; const hst = await LK.historial(f.nadK); const x = hst.find((y) => y.fecha === dia); if (x) return x.compNom;
    const l = await LK.comps(); const cp = l.find((c) => c.fecha <= dia && (c.fechaFin || c.fecha) >= dia); if (!cp) return null; const I = await LK.idx(cp.id); return I.nad?.[f.nadK] ? LK.cName(cp) : null; }
  catch { return null; }
}

// ---------- 6 · competiciones de la semana en el plan ----------
export async function compsSemana(lunesIso) {
  try {
    const fin = new Date(new Date(lunesIso + 'T12:00:00').getTime() + 6 * 864e5).toISOString().slice(0, 10);
    const cal = (await compsCalendario()).filter((c) => c.inicio <= fin && (c.fin || c.inicio) >= lunesIso);
    if (!cal.length) return '';
    return `<div class="lk-note"><b>🏆 ${tx('Aste honetako txapelketak', 'Competiciones de esta semana')}</b>${cal.map((c) => `<div class="fine">${dmy(c.inicio)} · ${esc(compName(c))}${c.sedes?.length ? ' · ' + esc(c.sedes.map((s) => s.lugar || s.sede || '').filter(Boolean).join(', ')) : ''}</div>`).join('')}<div class="priv">${tx('Egutegitik berez', 'Del calendario, automáticamente')}</div></div>`;
  } catch { return ''; }
}
