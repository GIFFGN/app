// =====================================================================
//  v12 · WATERPOLO · Liga escolar gipuzkoana 2026-27
//  · Calendario: transcrito del PDF (años corregidos), por partidos y
//    «fin de semana del…» (sin sede ni hora: cada equipo juega sábado o domingo).
//  · Resultados: los lee el Apps Script de las actas (Drive › JORNADA X) y los
//    guarda en Firestore (waterpolo/liga-26-27). Aquí se calculan tantos y clasificación.
//  Reglamento 5.2: 1 tanto por tiempo ganado (empate en un tiempo = 1 tanto a cada uno);
//  si empatan a tantos, decide el total de goles; si sigue empate, 3 penaltis.
//  Ganador/a: 2 puntos · perdedor/a: 1 punto.
// =====================================================================
import { X, tx, esc, isoDay, addDays, back, loading, notice, es } from './ext-common.js';

export const WP_TEAMS = ['WP Donostia Txuria', 'WP Donostia Urdina', 'C.N. Easwim', 'Lautada', 'Urgara Txingudi', 'Urbat IKE'];
const T = { TX: 'WP Donostia Txuria', UR: 'WP Donostia Urdina', EA: 'C.N. Easwim', LA: 'Lautada', UG: 'Urgara Txingudi', UB: 'Urbat IKE' };
// [jornada, domingo del fin de semana, [[local, visitante]…]]
const J = [
  [1, '2026-11-15', [['TX', 'EA'], ['UR', 'LA'], ['UG', 'UB']]],
  [2, '2026-11-22', [['UB', 'LA'], ['EA', 'UG'], ['TX', 'UR']]],
  [3, '2026-12-13', [['LA', 'TX'], ['UB', 'EA'], ['UG', 'UR']]],
  [4, '2026-12-20', [['EA', 'UR'], ['LA', 'UG'], ['TX', 'UB']]],
  [5, '2027-01-17', [['UR', 'UB'], ['TX', 'UG'], ['EA', 'LA']]],
  [6, '2027-02-14', [['EA', 'TX'], ['LA', 'UR'], ['UB', 'UG']]],
  [7, '2027-02-28', [['LA', 'UB'], ['UG', 'EA'], ['UR', 'TX']]],
  [8, '2027-03-14', [['TX', 'LA'], ['EA', 'UB'], ['UR', 'UG']]],
  [9, '2027-04-11', [['UR', 'EA'], ['UG', 'LA'], ['UB', 'TX']]],
  [10, '2027-04-25', [['UB', 'UR'], ['UG', 'TX'], ['LA', 'EA']]],
];
export const WP_CAL = J.map(([j, dom, ps]) => ({ jornada: j, domingo: dom, sabado: addDays(dom, -1), partidos: ps.map(([a, b]) => ({ local: T[a], visitante: T[b] })) }));
const EXTRA = [
  { domingo: '2027-05-16', eu: 'Play-offa: 1.a-2.a, 3.a-4.a eta 5.a-6.a postuak', es: 'Play-off: puestos 1º-2º, 3º-4º y 5º-6º' },
  { domingo: '2027-05-30', eu: 'Gipuzkoako Kopa eskolarra (maiatzaren 30ean edo 31n)', es: 'Copa de Gipuzkoa escolar (30 o 31 de mayo)' },
];
const M = { eu: ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] };
/** «Fin de semana del 14 y 15 de noviembre» / «Azaroaren 14 eta 15eko asteburua» */
function finde(dom) {
  const s = new Date(addDays(dom, -1) + 'T12:00'); const d = new Date(dom + 'T12:00'); const L = X.C.S.lang;
  if (L === 'es') return s.getMonth() === d.getMonth() ? `Fin de semana del ${s.getDate()} y ${d.getDate()} de ${M.es[d.getMonth()]}` : `Fin de semana del ${s.getDate()} de ${M.es[s.getMonth()]} y ${d.getDate()} de ${M.es[d.getMonth()]}`;
  return s.getMonth() === d.getMonth() ? `${M.eu[d.getMonth()]} ${s.getDate()} eta ${d.getDate()}ko asteburua` : `${M.eu[s.getMonth()]} ${s.getDate()} eta ${M.eu[d.getMonth()]} ${d.getDate()}ko asteburua`;
}
// v14: escudos de los clubes (Lautada no tiene en la app: iniciales)
const ESCUDO = { 'WP Donostia Txuria': 'club-waterpolo-donostia.webp', 'WP Donostia Urdina': 'club-waterpolo-donostia.webp', 'C.N. Easwim': 'club-easwim.webp', 'Urbat IKE': 'club-urbat.webp', 'Urgara Txingudi': 'club-urgara-txingudi.webp' };
const COLOR_EQ = { 'WP Donostia Txuria': '#1b4f8a', 'WP Donostia Urdina': '#0a7fc1', 'C.N. Easwim': '#3cbcb4', Lautada: '#7b4fb3', 'Urgara Txingudi': '#d9534f', 'Urbat IKE': '#e08a1e' };
const iniciales = (n) => n.replace(/^(WP|C\.N\.)\s*/, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
function escudo(eq, cls = '') { const f = ESCUDO[eq];
  return f ? `<span class="wp-esc img ${cls}"><img src="${f}" alt="" loading="lazy"></span>` : `<span class="wp-esc ${cls}" style="background:${COLOR_EQ[eq] || '#5f6b7a'}">${esc(iniciales(eq))}</span>`; }
const fechaLarga = (iso) => { const d = new Date(iso + 'T12:00'); return X.C.S.lang === 'es' ? `${d.getDate()} de ${M.es[d.getMonth()]} de ${d.getFullYear()}` : `${d.getFullYear()}ko ${M.eu[d.getMonth()]} ${d.getDate()}`; };

// ---------- Cálculo de un partido a partir del acta ----------
export function calcPartido(p) {
  const tiempos = p.tiempos || [];
  let tl = 0; let tv = 0;
  tiempos.forEach(([a, b]) => { if (a > b) tl++; else if (b > a) tv++; else { tl++; tv++; } });
  const gl = p.golesL ?? tiempos.reduce((s, t) => s + t[0], 0); const gv = p.golesV ?? tiempos.reduce((s, t) => s + t[1], 0);
  let gana = null; let decide = 'tantos';
  if (tl !== tv) gana = tl > tv ? 'L' : 'V';
  else if (gl !== gv) { gana = gl > gv ? 'L' : 'V'; decide = 'goles'; }
  else if (p.penaltis && p.penaltis[0] !== p.penaltis[1]) { gana = p.penaltis[0] > p.penaltis[1] ? 'L' : 'V'; decide = 'penaltis'; }
  else decide = 'pendiente';
  return { tl, tv, gl, gv, gana, decide };
}
export function clasificacion(partidos) {
  const tab = Object.fromEntries(WP_TEAMS.map((t) => [t, { equipo: t, pj: 0, pg: 0, pp: 0, pts: 0, tf: 0, tc: 0, gf: 0, gc: 0 }]));
  for (const p of partidos) {
    const r = calcPartido(p); const a = tab[p.local]; const b = tab[p.visitante]; if (!a || !b || !r.gana) continue;
    a.pj++; b.pj++; a.tf += r.tl; a.tc += r.tv; b.tf += r.tv; b.tc += r.tl; a.gf += r.gl; a.gc += r.gv; b.gf += r.gv; b.gc += r.gl;
    if (r.gana === 'L') { a.pg++; b.pp++; a.pts += 2; b.pts += 1; } else { b.pg++; a.pp++; b.pts += 2; a.pts += 1; }
  }
  return Object.values(tab).sort((x, y) => y.pts - x.pts || (y.tf - y.tc) - (x.tf - x.tc) || (y.gf - y.gc) - (x.gf - x.gc) || x.equipo.localeCompare(y.equipo));
}

export async function viewWaterpolo(view, alive, mode) {
  const C = X.C; const st = (C.S.wp ||= { team: '' });
  const id = mode === 'cal' ? 'wp-calendario' : 'wp-resultados';
  view.innerHTML = C.header(id) + loading();
  let res = null; try { res = await C.api.colGet('waterpolo', 'liga-26-27'); } catch (e) { console.warn(e); }
  if (!alive()) return;
  const partidos = res?.partidos || [];
  const key = (j, l, v) => `${j}|${l}|${v}`;
  const byKey = Object.fromEntries(partidos.map((p) => [key(p.jornada, p.local, p.visitante), p]));
  const today = isoDay();
  const next = WP_CAL.find((j) => j.domingo >= today);
  const filt = `<label class="wp-filter">${tx('Taldea', 'Equipo')}<select id="wp-team"><option value="">${tx('Talde guztiak', 'Todos los equipos')}</option>${WP_TEAMS.map((t) => `<option ${st.team === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const show = (p) => !st.team || p.local === st.team || p.visitante === st.team;
  const marcador = (p) => {
    const r = byKey[key(p.jornada, p.local, p.visitante)]; if (!r) return '';
    const c = calcPartido(r);
    return `<div class="wp-score"><b class="${c.gana === 'L' ? 'win' : ''}">${c.tl}</b><span>–</span><b class="${c.gana === 'V' ? 'win' : ''}">${c.tv}</b></div>
      <small class="wp-sub">${tx('Golak', 'Goles')} ${c.gl}-${c.gv} · ${r.tiempos?.map((t) => t.join('-')).join(' · ') || ''}${c.decide === 'goles' ? ' · ' + tx('golek erabaki dute', 'deciden los goles') : c.decide === 'penaltis' ? ` · ${tx('penaltiak', 'penaltis')} ${r.penaltis.join('-')}` : c.decide === 'pendiente' ? ' · ' + tx('penalti txandak erabakiko du', 'decide la tanda de penaltis') : ''}${r.fecha ? ' · ' + esc(fechaLarga(r.fecha)) : ''}</small>`;
  };
  if (mode === 'cal') {
    view.innerHTML = C.header(id) + `<p class="lead">${tx('Gipuzkoako eskola liga 2026-27. Talde bakoitzak larunbatean edo igandean joka dezake.', 'Liga escolar gipuzkoana 2026-27. Cada equipo puede jugar el sábado o el domingo.')}</p>${filt}
      ${WP_CAL.map((j) => { const ps = j.partidos.map((p) => ({ ...p, jornada: j.jornada })).filter(show); if (!ps.length) return '';
        return `<section class="card wp-j ${next === j ? 'next' : ''}"><div class="wp-jh"><b>${j.jornada}. ${tx('jardunaldia', 'jornada')}</b>${next === j ? `<span class="tipo-tag">${tx('Hurrengoa', 'Próxima')}</span>` : ''}<small>${esc(finde(j.domingo))}</small></div>
          ${ps.map((p) => `<div class="wp-match"><span class="wp-l">${esc(p.local)}</span><span class="wp-vs">${byKey[key(p.jornada, p.local, p.visitante)] ? marcador(p) : 'vs'}</span><span class="wp-v">${esc(p.visitante)}</span></div>`).join('')}</section>`; }).join('')}
      ${EXTRA.map((e) => `<section class="card wp-j"><div class="wp-jh"><b>${esc(e[X.C.S.lang])}</b><small>${esc(finde(e.domingo))}</small></div></section>`).join('')}
      <p class="fine">${tx('Iturria: liga eskolarreko egutegia (PDF).', 'Fuente: calendario de la liga escolar (PDF).')} <a href="${C.href('wp-resultados', X.C.S.lang)}">${tx('Ikusi emaitzak eta sailkapena', 'Ver resultados y clasificación')} ›</a></p>`;
  } else {
    // v14 · diseño visual aprobado: pestañas Clasificación / Partidos, podio, tarjetas por equipo
    const cl = clasificacion(partidos);
    const tab = (C.S.wpTab ||= 'cla');
    const jugadas = WP_CAL.map((j) => ({ ...j, ps: j.partidos.map((p) => ({ ...p, jornada: j.jornada })).filter((p) => byKey[key(p.jornada, p.local, p.visitante)] && show(p)) })).filter((j) => j.ps.length).reverse();
    const forma = (eq) => { const out = []; WP_CAL.forEach((j) => j.partidos.forEach((p) => { const r = byKey[key(j.jornada, p.local, p.visitante)]; if (!r || (p.local !== eq && p.visitante !== eq)) return;
      const c = calcPartido(r); if (!c.gana) return; out.push((c.gana === 'L') === (p.local === eq) ? 'g' : 'p'); })); return out.slice(-5); };
    const partidosDe = (eq) => { const out = []; WP_CAL.forEach((j) => j.partidos.forEach((p) => { const r = byKey[key(j.jornada, p.local, p.visitante)]; if (!r || (p.local !== eq && p.visitante !== eq)) return;
      const c = calcPartido(r); const L = p.local === eq; out.push({ j: j.jornada, rival: L ? p.visitante : p.local, tf: L ? c.tl : c.tv, tc: L ? c.tv : c.tl, gf: L ? c.gl : c.gv, gc: L ? c.gv : c.gl, gana: c.gana && ((c.gana === 'L') === L) }); })); return out; };
    const dual = (lab, f, c) => `<div class="wp-dual"><div class="lbl"><span>${lab}: <b class="f">${f}</b> ${tx('alde', 'a favor')}</span><span><b class="c">${c}</b> ${tx('kontra', 'en contra')}</span></div><div class="trk"><div class="f" style="width:${f / ((f + c) || 1) * 100}%"></div><div class="c" style="width:${c / ((f + c) || 1) * 100}%"></div></div></div>`;
    const podio = cl.slice(0, 3);
    const claHtml = !partidos.length ? notice(tx('Oraindik ez dago emaitzarik. Aktak irakurtzen direnean agertuko da sailkapena.', 'Todavía no hay resultados. La clasificación aparecerá cuando se lean las actas.')) : `
      <div class="wp-podio">${[1, 0, 2].map((i) => { const e = podio[i]; if (!e) return '<div></div>';
        return `<div class="pod p${i + 1}">${escudo(e.equipo, 'lg')}<div class="nm">${esc(e.equipo)}</div><div class="pts">${e.pts} ${tx('puntu', 'puntos')}</div><div class="peana">${i + 1}</div></div>`; }).join('')}</div>
      ${cl.map((e, i) => `<div class="wp-team ${i === 0 ? 'lider' : ''} ${st.team === e.equipo ? 'me' : ''}" data-eq="${i}"><div class="pos">${i + 1}</div>${escudo(e.equipo)}
        <div><div class="tn">${esc(e.equipo)}</div><div class="forma">${forma(e.equipo).map((x) => `<span class="${x}">${x === 'g' ? tx('I', 'G') : tx('G', 'P')}</span>`).join('') || '<span class="x">–</span>'}</div></div>
        <div class="ptsbox"><b>${e.pts}</b><small>${tx('PUNTU', 'PUNTOS')}</small></div>
        <div class="det"><div class="stats"><div><b>${e.pj}</b><small>${tx('Jokatuak', 'Jugados')}</small></div><div><b>${e.pg}</b><small>${tx('Irabaziak', 'Ganados')}</small></div><div><b>${e.pp}</b><small>${tx('Galduak', 'Perdidos')}</small></div></div>
          ${dual(tx('Tantoak', 'Tantos'), e.tf, e.tc)}${dual(tx('Golak', 'Goles'), e.gf, e.gc)}
          ${partidosDe(e.equipo).map((p) => `<div class="wp-pr"><span>J${p.j} · ${tx('aurka', 'vs')} ${esc(p.rival)}</span><b class="${p.gana ? 'g' : 'p'}">${p.tf}-${p.tc} <small>(${p.gf}-${p.gc} ${tx('gol', 'goles')})</small></b></div>`).join('')}</div></div>`).join('')}
      <p class="fine center">${tx('Sakatu talde bat xehetasunak ikusteko. Irabazleak 2 puntu, galtzaileak 1; denbora bakoitza irabazteak tanto bat (berdinketan, bana).', 'Toca un equipo para ver el detalle. Ganador/a 2 puntos, perdedor/a 1; cada tiempo ganado da un tanto (en empate, uno a cada equipo).')}</p>`;
    const parHtml = `${filt}${jugadas.length ? jugadas.map((j) => `<div class="wp-jor">${j.jornada}. ${tx('jardunaldia', 'jornada')}</div>` + j.ps.map((p) => { const r = byKey[key(p.jornada, p.local, p.visitante)]; const c = calcPartido(r);
        return `<div class="wp-match2"><div class="mrow"><div class="side ${c.gana === 'L' ? 'win' : ''}">${escudo(p.local, 'sm')}<span>${esc(p.local)}</span></div>
          <div class="score"><span class="${c.gana === 'L' ? 'w' : ''}">${c.tl}</span><i>–</i><span class="${c.gana === 'V' ? 'w' : ''}">${c.tv}</span></div>
          <div class="side v ${c.gana === 'V' ? 'win' : ''}">${escudo(p.visitante, 'sm')}<span>${esc(p.visitante)}</span></div></div>
          ${(r.tiempos || []).length ? `<div class="tiempos">${r.tiempos.map(([a, b2], i) => `<div class="${a !== b2 ? 'w' : ''}" title="${tx('Denbora', 'Tiempo')} ${i + 1}">${a}-${b2}</div>`).join('')}</div>` : ''}
          <div class="mfoot"><span>📅 ${r.fecha ? esc(fechaLarga(r.fecha)) : ''}</span><span>${tx('Golak', 'Goles')} ${c.gl}-${c.gv}${c.decide === 'goles' ? ' · ' + tx('golek erabaki dute', 'decide el total de goles') : c.decide === 'penaltis' ? ` · ${tx('penaltiak', 'penaltis')} ${r.penaltis.join('-')}` : c.decide === 'pendiente' ? ' · ' + tx('penalti txandak erabakiko du', 'decide la tanda de penaltis') : ''}</span></div></div>`; }).join('')).join('')
      : notice(tx('Oraindik ez dago emaitzarik.', 'Todavía no hay resultados.'))}`;
    view.innerHTML = C.header(id) + `<div class="seg"><button data-wt="cla" class="${tab === 'cla' ? 'on' : ''}">🏆 ${tx('Sailkapena', 'Clasificación')}</button><button data-wt="par" class="${tab === 'par' ? 'on' : ''}">🤽 ${tx('Partidak', 'Partidos')}</button></div>
      ${tab === 'cla' ? claHtml : parHtml}
      ${res?.actualizado ? `<p class="fine">${tx('Azken eguneratzea', 'Última actualización')}: ${C.fmtDate(res.actualizado)}</p>` : ''}`;
    view.querySelectorAll('[data-wt]').forEach((b) => { b.onclick = () => { C.S.wpTab = b.dataset.wt; viewWaterpolo(view, alive, mode); }; });
    view.querySelectorAll('.wp-team').forEach((t) => { t.onclick = () => t.classList.toggle('open'); });
    if (tab === 'cla') return;
  }
  view.querySelector('#wp-team').onchange = (e) => { st.team = e.target.value; viewWaterpolo(view, alive, mode); };
}

// =====================================================================
//  RESULTADOS EN DIRECTO (natación) · Splash Meet Manager
// =====================================================================
const okUrl = (u) => /^https:\/\/[^\s]+$/i.test(u);
export async function viewDirecto(view, alive) {
  const C = X.C; view.innerHTML = C.header('nat-resultados') + loading();
  let list = []; try { list = await C.api.colList('directos', [['activo', '==', true]]); } catch (e) { console.warn(e); }
  if (!alive()) return;
  const today = isoDay(); list = list.filter((d) => d.dia === today).sort((a, b) => (a.fecha || 0) - (b.fecha || 0));
  if (!list.length) {
    const comps = await (await import('./ext-common.js')).compsCalendario();
    if (!alive()) return;
    const n = comps.find((c) => c.fin >= today);
    view.innerHTML = C.header('nat-resultados') + `<div class="card center"><p class="big-ic">⏱️</p><p>${tx('Une honetan ez dago zuzeneko emaitzarik.', 'Ahora mismo no hay resultados en directo.')}</p>
      ${n ? `<p class="fine">${tx('Hurrengo txapelketa', 'Próxima competición')}: <b>${esc(es() ? n.nombre_es : n.nombre)}</b> · ${n.inicio.split('-').reverse().join('/')}</p>` : ''}
      <p><a class="btn small secondary" href="${C.href('nat-calendario', C.S.lang)}">📅 ${tx('Egutegia', 'Calendario')}</a></p></div>`;
    return;
  }
  view.innerHTML = C.header('nat-resultados') + `${list.length > 1 ? `<div class="chips">${list.map((d, i) => `<button class="chip ${i ? '' : 'on'}" data-dir="${i}">${esc(d.comp)}</button>`).join('')}</div>` : ''}<div id="dir-box"></div>`;
  const show = (i) => { const d = list[i];
    view.querySelector('#dir-box').innerHTML = `<div class="dir-head"><span class="live-dot"></span><b>${esc(d.comp)}</b><a class="btn small secondary" href="${esc(d.url)}" target="_blank" rel="noopener">↗ ${tx('Ireki leiho berrian', 'Abrir en ventana nueva')}</a></div>
      <iframe class="dir-frame" src="${esc(d.url)}" title="${esc(d.comp)}" loading="lazy" referrerpolicy="no-referrer"></iframe>`;
    view.querySelectorAll('[data-dir]').forEach((b) => b.classList.toggle('on', +b.dataset.dir === i)); };
  view.querySelectorAll('[data-dir]').forEach((b) => { b.onclick = () => show(+b.dataset.dir); });
  show(0);
}
export async function viewDirectosAdmin(view, alive) {
  const C = X.C; view.innerHTML = loading();
  const [list, comps] = await Promise.all([C.api.colList('directos', [['activo', '==', true]]).catch(() => []), (await import('./ext-common.js')).compsCalendario()]);
  if (!alive()) return;
  const today = isoDay(); const near = comps.filter((c) => c.fin >= addDays(today, -1) && c.inicio <= addDays(today, 7));
  view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>⏱️ ${tx('Zuzeneko emaitzak', 'Resultados en directo')}</h1>
    <form class="card form" id="dir-f"><p class="fine">${tx('Itsatsi Splash Meet Manager-eko esteka (https). Gaur bakarrik ikusiko da: gauerdian kentzen da bera bakarrik. Argitaratzean, jakinarazpen bat bidaltzen zaie mugikorrean pertsona guztiei.', 'Pega el enlace de Splash Meet Manager (https). Solo se ve hoy: a medianoche se retira solo. Al publicarlo se envía un aviso al móvil a todas las personas.')}</p>
      <label>${tx('Txapelketa', 'Competición')}<select name="pick"><option value="">${tx('Idatzi eskuz…', 'Escribir a mano…')}</option>${near.map((c) => `<option value="${esc(es() ? c.nombre_es : c.nombre)}">${esc(es() ? c.nombre_es : c.nombre)} · ${c.inicio.split('-').reverse().join('/')}</option>`).join('')}</select></label>
      <label>${tx('Izena', 'Nombre')}<input name="comp" maxlength="120" required></label>
      <label>${tx('Esteka', 'Enlace')}<input name="url" type="url" placeholder="https://gif.eus/resultados/…" required></label>
      <label class="check"><input type="checkbox" name="push" checked> ${tx('Abisatu mugikorrean denei', 'Avisar al móvil a todo el mundo')}</label>
      <button class="btn">📡 ${tx('Argitaratu', 'Publicar')}</button></form>
    <h2>${tx('Orain argitaratuta', 'Publicados ahora')}</h2>
    <div class="card">${list.length ? list.map((d) => `<div class="msg-row"><span class="msg-t"><strong>${esc(d.comp)}</strong><small>${esc(d.url)} · ${d.dia.split('-').reverse().join('/')}</small></span><button class="btn small danger" data-off="${d.id}">${tx('Kendu', 'Retirar')}</button></div>`).join('') : `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguno.')}</p>`}</div>`;
  const f = view.querySelector('#dir-f');
  f.pick.onchange = () => { if (f.pick.value) f.comp.value = f.pick.value; };
  f.onsubmit = async (e) => {
    e.preventDefault(); const url = f.url.value.trim();
    if (!okUrl(url)) return C.toast(tx('Estekak https:// -rekin hasi behar du.', 'El enlace tiene que empezar por https://'), 'error');
    try { await C.api.colAdd('directos', { comp: f.comp.value.trim(), url, dia: today, activo: true, notificado: !f.push.checked, autor: C.S.user.uid });
      C.toast(C.t('saved'), 'ok'); viewDirectosAdmin(view, alive); } catch (err) { C.toast(C.errMsg(err), 'error'); }
  };
  view.querySelectorAll('[data-off]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { await C.api.colUpdate('directos', b.dataset.off, { activo: false }); viewDirectosAdmin(view, alive); } catch (err) { C.toast(C.errMsg(err), 'error'); } }; });
}
