// =====================================================================
//  CALENDARIO DE NATACIÓN · 3 vistas (calendario, competiciones, búsqueda)
//  Los datos llegan solos desde el Excel de Drive (Apps Script → Firestore)
// =====================================================================

const L = {
  eu: {
    season: 'Denboraldia', tabCal: 'Egutegia', tabList: 'Lehiaketak', tabSearch: 'Bilatu',
    today: 'Gaur', noData: 'Egutegia oraindik ez da sinkronizatu. Laster egongo da eskuragarri.',
    noComps: 'Ez dago lehiaketarik.', pickDay: 'Sakatu egun bat lehiaketak ikusteko.', next: 'Hurrengo txapelketa', q: 'Izena', qPh: 'Bilatu izenez…',
    updated: 'Azken eguneratzea', crono: 'Kronometrajea', manual: 'Eskuzkoa', electronic: 'Elektronikoa',
    circular: 'Zirkularra', sedes: 'Egoitzak', num: 'Zk.', place: 'Lekua', hour: 'Ordua', referees: 'Epaileen izendapena',
    series: 'Serieak', results: 'Emaitzak', links: 'Estekak', all: 'Guztiak', allSeasons: 'Denboraldi guztiak',
    from: 'Noiztik', to: 'Noiz arte', type: 'Lehiaketa mota', place2: 'Egoitza', round: 'Jardunaldia',
    results2: 'emaitza', clear: 'Garbitu', close: 'Itxi', detail: 'Informazio gehiago',
    days: ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig'],
    months: ['Urtarrila', 'Otsaila', 'Martxoa', 'Apirila', 'Maiatza', 'Ekaina', 'Uztaila', 'Abuztua', 'Iraila', 'Urria', 'Azaroa', 'Abendua'],
    mshort: ['urt', 'ots', 'mar', 'api', 'mai', 'eka', 'uzt', 'abu', 'ira', 'urr', 'aza', 'abe'],
    mgen: ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'],
  },
  es: {
    season: 'Temporada', tabCal: 'Calendario', tabList: 'Competiciones', tabSearch: 'Buscar',
    today: 'Hoy', noData: 'El calendario todavía no se ha sincronizado. Estará disponible en breve.',
    noComps: 'No hay competiciones.', pickDay: 'Pulsa un día para ver sus competiciones.', next: 'Próxima competición', q: 'Nombre', qPh: 'Buscar por nombre…',
    updated: 'Última actualización', crono: 'Cronometraje', manual: 'Manual', electronic: 'Electrónico',
    circular: 'Circular', sedes: 'Sedes', num: 'Nº', place: 'Lugar', hour: 'Hora', referees: 'Designaciones arbitrales',
    series: 'Series', results: 'Resultados', links: 'Enlaces', all: 'Todos', allSeasons: 'Todas las temporadas',
    from: 'Desde', to: 'Hasta', type: 'Tipo de competición', place2: 'Sede', round: 'Jornada',
    results2: 'resultados', clear: 'Limpiar', close: 'Cerrar', detail: 'Más información',
    days: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    mshort: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  },
};

import { nombreEs, circularEs, enlaceEs } from './traducir.js';

const cache = { index: null, seasons: {} };
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const safeUrl = (u) => (/^(https?:\/\/|mailto:)/i.test(u || '') ? u : null);

/** Agrupa jornadas de una misma competición: "Alebin ligako 2. jardunaldia" → "Alebin Liga" */
export function competitionType(name) {
  let s = String(name || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\b\d+\s*\.?\s*jardunaldi(a|ko)?\b/gi, '').replace(/\bjardunaldi(a|ko)?\b/gi, '');
  s = s.replace(/\s*[-–]\s*(eskolarrak|federatuak)\s*$/i, '').trim();
  const w = s.split(' ').filter(Boolean);
  if (w.length > 1 && /ko$/i.test(w[w.length - 1])) {
    let last = w.pop().replace(/ko$/i, '');
    if (/e$/i.test(last)) last = last.replace(/e$/i, 'a');
    else if (/i$/i.test(last)) last += 'a';
    w.push(last);
  }
  const minor = ['eta', 'de', 'la', 'del', 'y', 'e', 'en'];
  return w.map((x, i) => {
    if (/^[IVXLC]+\.?$/.test(x)) return x;
    const lo = x.toLowerCase();
    return i > 0 && minor.includes(lo) ? lo : lo.charAt(0).toUpperCase() + lo.slice(1);
  }).join(' ');
}
export function roundNumber(name) {
  const m = String(name || '').match(/(\d+)\s*\.?\s*jardunaldi/i);
  return m ? Number(m[1]) : null;
}
const circularKey = (c) => {
  const t = (c.circular?.t || '').trim();
  const n = t.match(/(\d+)/);
  return n ? `${n[1]}. ZIRKULARRA` : (t ? `${t.toUpperCase()} · ${c.nombre}` : '');
};
const placeKey = (p) => String(p || '').replace(/\s+/g, ' ').trim().toUpperCase();

export async function viewCalendar(view, alive, ctx) {
  const { lang, esc, api, header, state } = ctx;
  const T = L[lang];
  const st = state;
  view.innerHTML = header() + `<p class="muted">${ctx.t('loading')}</p>`;

  try { cache.index = cache.index || await api.getCalendarIndex(); } catch (e) { console.error(e); }
  if (!alive()) return;
  const idx = cache.index;
  if (!idx || !idx.temporadas?.length) { view.innerHTML = header() + `<div class="card notice">📅 ${T.noData}</div>`; return; }
  const seasons = [...idx.temporadas].sort((a, b) => b.id.localeCompare(a.id));
  st.season = st.season || idx.actual || seasons[0].id;
  st.tab = st.tab || 'cal';
  st.f = st.f || {};

  async function load(id) {
    if (!cache.seasons[id]) cache.seasons[id] = await api.getCalendar(id);
    return cache.seasons[id];
  }
  // v11: nombre en euskera (1.ª línea) y en castellano (del Excel o traducido)
  const comps = (doc, id) => (doc?.competiciones || []).map((c) => {
    const eu = String(c.nombre || '').split('\n')[0].trim();
    const es = (c.nombre_es || String(c.nombre || '').split('\n')[1] || '').trim() || nombreEs(eu);
    const tipo = c.tipo || competitionType(eu);
    return { ...c, nombre: eu, nombre_es: es, nm: lang === 'es' ? es : eu, temporada: id, tipo, tipoNm: lang === 'es' ? nombreEs(tipo) : tipo, jornada: c.jornada ?? roundNumber(eu) };
  });
  // v11: próxima competición (la primera que no ha terminado; el mismo día sigue marcada)
  const todayKey = iso(new Date());
  let nextStart = null;
  const markNext = (list) => {
    const up = list.filter((c) => (c.fin || c.inicio) >= todayKey).sort((a, b) => a.inicio.localeCompare(b.inicio));
    nextStart = up.length ? up[0].inicio : null;
    return list;
  };
  const isNext = (c) => nextStart && c.inicio === nextStart && c.temporada === (idx.actual || c.temporada);
  const tLink = (t) => (lang === 'es' ? enlaceEs(t) : t);
  const tCirc = (t) => (lang === 'es' ? circularEs(t) : t);

  // ---------- formatos ----------
  function fullDate(c) {
    const a = parse(c.inicio); const b = parse(c.fin || c.inicio);
    const same = a.getTime() === b.getTime();
    const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    if (lang === 'eu') {
      if (same) return `${a.getFullYear()}ko ${T.mgen[a.getMonth()]} ${a.getDate()}a`;
      if (sameMonth) return `${a.getFullYear()}ko ${T.mgen[a.getMonth()]} ${a.getDate()}-${b.getDate()}a`;
      return `${a.getFullYear()}ko ${T.mgen[a.getMonth()]} ${a.getDate()}a – ${T.mgen[b.getMonth()]} ${b.getDate()}a`;
    }
    const M = (d) => T.months[d.getMonth()].toLowerCase();
    if (same) return `${a.getDate()} de ${M(a)} de ${a.getFullYear()}`;
    if (sameMonth) return `${a.getDate()}-${b.getDate()} de ${M(a)} de ${a.getFullYear()}`;
    return `${a.getDate()} de ${M(a)} – ${b.getDate()} de ${M(b)} de ${b.getFullYear()}`;
  }
  const cronoTxt = (k) => (k === 'E' ? T.electronic : k === 'M' ? T.manual : '');
  const links = (arr) => (arr || []).map((l) => {
    const u = safeUrl(l.u);
    return u ? `<a class="chip-link" href="${esc(u)}" target="_blank" rel="noopener">↗ ${esc(tLink(l.t || u))}</a>` : `<span class="chip-text">${esc(tLink(l.t))}</span>`;
  }).join('');
  const badge = (c) => {
    const a = parse(c.inicio); const b = parse(c.fin || c.inicio);
    const days = a.getTime() === b.getTime() ? a.getDate() : `${a.getDate()}-${b.getDate()}`;
    return `<span class="date-badge ${typeof days === 'string' ? 'range' : ''}"><b>${days}</b><small>${T.mshort[a.getMonth()]}</small></span>`;
  };
  const cronoChip = (c) => (c.crono ? `<span class="crono crono-${esc(c.crono)}" title="${T.crono}">⏱ ${cronoTxt(c.crono)}</span>` : '');

  function detail(c) {
    const hasSedeLinks = (c.sedes || []).some((s) => s.series?.length || s.resultados?.length);
    return `<div class="comp-detail">
      <p class="comp-date">📅 ${fullDate(c)}${c.crono ? ` · ${cronoChip(c)}` : ''}</p>
      ${c.circular ? `<p><strong>${T.circular}:</strong> ${links([{ ...c.circular, t: tCirc(c.circular.t) }])}</p>` : ''}
      ${(c.sedes || []).length ? `<div class="sedes">
        <h4>📍 ${T.sedes}</h4>
        ${c.sedes.map((s) => `<div class="sede">
          <div class="sede-head">${s.num ? `<span class="sede-num">${esc(s.num)}</span>` : ''}<strong>${esc(s.lugar || '—')}</strong>${s.hora ? `<span class="sede-hora">🕒 ${esc(s.hora)}</span>` : ''}</div>
          ${hasSedeLinks ? `<div class="sede-links">
            ${s.series?.length ? `<div><small>${T.series}</small>${links(s.series)}</div>` : ''}
            ${s.resultados?.length ? `<div><small>${T.results}</small>${links(s.resultados)}</div>` : ''}
          </div>` : ''}
        </div>`).join('')}
      </div>` : ''}
      ${c.arbitros?.length ? `<p><strong>⚖️ ${T.referees}:</strong> ${links(c.arbitros)}</p>` : ''}
      ${c.enlaces?.length ? `<p><strong>${T.links}:</strong> ${links(c.enlaces)}</p>` : ''}
    </div>`;
  }
  const compCard = (c, open) => `
    <article class="card comp ${open ? 'open' : ''} ${isNext(c) ? 'next' : ''}" data-comp="${esc(c.temporada + '|' + c.id)}">
      ${isNext(c) ? `<span class="next-tag">⭐ ${T.next}</span>` : ''}
      <button class="comp-head" data-toggle aria-expanded="${open ? 'true' : 'false'}">
        ${badge(c)}
        <span class="comp-title"><strong>${esc(c.nm)}</strong>
          <small>${[cronoTxt(c.crono), c.circular?.t && tCirc(c.circular.t), (c.sedes || []).map((s) => s.lugar).filter(Boolean).slice(0, 4).join(' · ')].filter(Boolean).map(esc).join(' — ')}</small></span>
        <span class="chev">›</span>
      </button>
      ${open ? detail(c) : ''}
    </article>`;

  // ---------- estructura ----------
  async function draw() {
    const seasonDoc = await load(st.season).catch(() => null);
    if (!alive()) return;
    const list = markNext(comps(seasonDoc, st.season).sort((a, b) => a.inicio.localeCompare(b.inicio)));
    view.innerHTML = header() + `
      <div class="cal-top">
        <label class="season-pick">${T.season}
          <select id="cal-season">${seasons.map((s) => `<option value="${esc(s.id)}" ${s.id === st.season ? 'selected' : ''}>${esc(s.nombre || s.id)}</option>`).join('')}</select></label>
        <div class="seg" role="tablist">
          <button role="tab" data-tab="cal" class="${st.tab === 'cal' ? 'on' : ''}">📅 ${T.tabCal}</button>
          <button role="tab" data-tab="list" class="${st.tab === 'list' ? 'on' : ''}">🏁 ${T.tabList}</button>
          <button role="tab" data-tab="search" class="${st.tab === 'search' ? 'on' : ''}">🔍 ${T.tabSearch}</button>
        </div>
      </div>
      <div id="cal-body"></div>
      ${seasonDoc?.actualizado ? `<p class="fine">${T.updated}: ${new Date(seasonDoc.actualizado).toLocaleString(lang === 'eu' ? 'eu-ES' : 'es-ES')}</p>` : ''}`;
    const body = view.querySelector('#cal-body');
    if (st.tab === 'cal') drawMonth(body, list);
    else if (st.tab === 'list') drawList(body, list);
    else await drawSearch(body);

    view.querySelector('#cal-season').onchange = (e) => { st.season = e.target.value; st.month = null; st.day = null; st.open = null; draw(); };
    view.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.tab; st.open = null; draw(); }; });
  }

  function bindToggles(root, lookup) {
    root.querySelectorAll('[data-toggle]').forEach((btn) => {
      btn.onclick = () => {
        const art = btn.closest('[data-comp]'); const key = art.dataset.comp;
        st.open = st.open === key ? null : key;
        const c = lookup(key);
        art.outerHTML = compCard(c, st.open === key);
        const fresh = root.querySelector(`[data-comp="${CSS.escape(key)}"]`);
        bindToggles(fresh.parentElement, lookup);
      };
    });
  }
  const finder = (list) => (key) => list.find((c) => `${c.temporada}|${c.id}` === key);

  // 1) Vista calendario (mes)
  function drawMonth(body, list) {
    const byDay = {};
    for (const c of list) {
      for (let d = parse(c.inicio); d <= parse(c.fin || c.inicio); d.setDate(d.getDate() + 1)) (byDay[iso(d)] ||= []).push(c);
    }
    const todayIso = iso(new Date());
    if (!st.month) {
      const first = list[0]?.inicio; const last = list[list.length - 1]?.inicio;
      const ym = todayIso.slice(0, 7);
      st.month = first && ym >= first.slice(0, 7) && ym <= last.slice(0, 7) ? ym : (first || todayIso).slice(0, 7);
    }
    const [y, m] = st.month.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysIn = new Date(y, m, 0).getDate();
    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<span class="day empty"></span>';
    for (let d = 1; d <= daysIn; d++) {
      const k = `${y}-${pad(m)}-${pad(d)}`; const ev = byDay[k] || [];
      const cr = ev.some((c) => c.crono === 'E') ? 'E' : ev.length ? 'M' : '';
      cells += `<button class="day ${ev.length ? 'has has-' + cr : ''} ${ev.some(isNext) ? 'next' : ''} ${k === todayIso ? 'today' : ''} ${k === st.day ? 'sel' : ''}" data-day="${k}" ${ev.length ? '' : 'tabindex="-1"'}>
        <span>${d}</span>${ev.length ? `<i>${ev.length > 1 ? ev.length : ''}</i>` : ''}</button>`;
    }
    const sel = st.day && byDay[st.day] ? byDay[st.day] : null;
    body.innerHTML = `
      <div class="card month">
        <div class="month-nav">
          <button data-mv="-1" aria-label="‹">‹</button>
          <strong>${T.months[m - 1]} ${y}</strong>
          <button data-mv="1" aria-label="›">›</button>
        </div>
        <div class="wk">${T.days.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="days">${cells}</div>
        <div class="legend"><span class="lg lg-E"></span>${T.electronic} <span class="lg lg-M"></span>${T.manual} ${nextStart ? `<span class="lg lg-next"></span>${T.next}` : ''}
          <button class="link small-link" data-today>${T.today}</button></div>
      </div>
      <div id="day-list">${sel ? sel.map((c) => compCard(c, true)).join('') : `<p class="muted">${T.pickDay}</p>`}</div>`;
    body.querySelectorAll('[data-mv]').forEach((b) => { b.onclick = () => {
      const d = new Date(y, m - 1 + Number(b.dataset.mv), 1); st.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; st.day = null; drawMonth(body, list);
    }; });
    body.querySelector('[data-today]').onclick = () => { st.month = todayIso.slice(0, 7); st.day = byDay[todayIso] ? todayIso : null; drawMonth(body, list); };
    body.querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => {
      if (!byDay[b.dataset.day]) return;
      st.day = b.dataset.day; drawMonth(body, list);
      body.querySelector('#day-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }; });
    // en la lista del día, los detalles se ven abiertos; permitir cerrarlos
    bindToggles(body.querySelector('#day-list'), finder(list));
  }

  // 2) Vista por competición
  function drawList(body, list, empty = T.noComps) {
    if (!list.length) { body.innerHTML = `<p class="muted">${empty}</p>`; return; }
    let html = ''; let cur = '';
    for (const c of list) {
      const a = parse(c.inicio); const k = `${a.getFullYear()}-${a.getMonth()}`;
      if (k !== cur) { cur = k; html += `<h3 class="month-h">${T.months[a.getMonth()]} ${a.getFullYear()}</h3>`; }
      html += compCard(c, st.open === `${c.temporada}|${c.id}`);
    }
    body.innerHTML = `<div class="comp-list">${html}</div>`;
    bindToggles(body, finder(list));
  }

  // 3) Búsqueda
  async function drawSearch(body) {
    const f = st.f;
    f.season = f.season ?? st.season;
    const ids = f.season === 'all' ? seasons.map((s) => s.id) : [f.season];
    const docs = await Promise.all(ids.map((id) => load(id).then((d) => comps(d, id)).catch(() => [])));
    if (!alive()) return;
    const all = docs.flat().sort((a, b) => a.inicio.localeCompare(b.inicio));
    markNext(all);
    const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'eu', { numeric: true }));
    const tipos = uniq(all.map((c) => c.tipo));
    const tipoNm = (v) => (lang === 'es' ? nombreEs(v) : v);
    const circs = uniq(all.map(circularKey));
    const qn = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const sedes = uniq(all.flatMap((c) => (c.sedes || []).map((s) => placeKey(s.lugar))));
    const rounds = uniq(all.map((c) => c.jornada && String(c.jornada)));
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(cur ?? '') === String(v) ? 'selected' : ''}>${esc(label)}</option>`;
    const sel = (name, label, values, labels) => `<label>${label}<select name="${name}">${opt('', T.all, f[name])}${values.map((v, i) => opt(v, labels ? labels[i] : v, f[name])).join('')}</select></label>`;

    const res = all.filter((c) =>
      (!f.from || (c.fin || c.inicio) >= f.from) && (!f.to || c.inicio <= f.to) &&
      (!f.crono || c.crono === f.crono) && (!f.tipo || c.tipo === f.tipo) &&
      (!f.circ || circularKey(c) === f.circ) &&
      (!f.q || qn(c.nombre + ' ' + c.nombre_es).includes(qn(f.q))) &&
      (!f.sede || (c.sedes || []).some((s) => placeKey(s.lugar) === f.sede)) &&
      (!f.round || String(c.jornada) === f.round));

    body.innerHTML = `
      <form class="card form search-form" id="cal-search">
        <div class="filters">
          <label class="wide">${T.q}<input type="search" name="q" value="${esc(f.q || '')}" placeholder="${T.qPh}"></label>
          <label>${T.season}<select name="season">${opt('all', T.allSeasons, f.season)}${seasons.map((s) => opt(s.id, s.nombre || s.id, f.season)).join('')}</select></label>
          <label>${T.from}<input type="date" name="from" value="${esc(f.from || '')}"></label>
          <label>${T.to}<input type="date" name="to" value="${esc(f.to || '')}"></label>
          ${sel('crono', T.crono, ['M', 'E'], [T.manual, T.electronic])}
          ${sel('tipo', T.type, tipos, tipos.map(tipoNm))}
          ${sel('circ', T.circular, circs, circs.map((v) => (lang === 'es' ? (/^\d+\. ZIRKULARRA$/.test(v) ? circularEs(v) : v.replace(/^ZIRKULARRA · /, '').replace(/^ZIRKULARRA/, 'Circular')) : v)))}
          ${sel('sede', T.place2, sedes)}
          ${sel('round', T.round, rounds)}
        </div>
        <button type="button" class="link" data-clear>✕ ${T.clear}</button>
      </form>
      <p class="muted"><strong>${res.length}</strong> ${T.tabList.toLowerCase()}</p>
      <div id="search-res"></div>`;
    drawList(body.querySelector('#search-res'), res);
    const form = body.querySelector('#cal-search');
    form.onchange = () => { Object.assign(f, Object.fromEntries(new FormData(form))); drawSearch(body); };
    const qi = form.querySelector('[name=q]'); let qt;
    qi.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { f.q = qi.value; drawSearch(body).then(() => { const n = body.querySelector('[name=q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 350); };
    form.querySelector('[data-clear]').onclick = () => { st.f = { season: st.season }; drawSearch(body); };
  }

  await draw();
}
