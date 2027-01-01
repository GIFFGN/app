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
    tabKd: 'Kiroldegiak', pool: 'Igerilekua', org: 'Antolatzailea', kd: 'Kiroldegia', hourPend: 'Ordua zehazteke', howTo: 'Nola iritsi', addCal: 'Gehitu nire egutegira',
    icsOk: 'Gertaera deskargatzen da: irekitzean, mugikorrak bere egutegira gehitzen du', loc: 'Herria', allf: 'Guztiak', allPools: 'Igerileku guztiak', onlyNext: 'Hurrengoak bakarrik',
    nComps: 'lehiaketa', upcoming: 'hurrengoak', orgsHere: 'Hemen antolatzen duten klubak', seasonComps: 'Denboraldiko lehiaketak', kdCount: 'kiroldegi lehiaketekin denboraldi honetan', jornadas: 'jardunaldi', back: 'Itzuli', in: '', by: '',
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
    tabKd: 'Polideportivos', pool: 'Piscina', org: 'Organiza', kd: 'Polideportivo', hourPend: 'Hora por confirmar', howTo: 'Cómo llegar', addCal: 'Añadir a mi calendario',
    icsOk: 'Se descarga el evento: al abrirlo, el móvil lo añade a su calendario', loc: 'Localidad', allf: 'Todas', allPools: 'Todas las piscinas', onlyNext: 'Solo las próximas',
    nComps: 'competiciones', upcoming: 'próximas', orgsHere: 'Clubes que organizan aquí', seasonComps: 'Competiciones de la temporada', kdCount: 'polideportivos con competiciones esta temporada', jornadas: 'jornadas', back: 'Volver', in: ' en ', by: ' · organiza ',
  },
};

import { nombreEs, circularEs, enlaceEs } from './traducir.js';
import { clubDe } from './fed-content.js';   // v24
// v24: «USABAL KIROLDEGIA» → «Usabal kiroldegia»; «LASARTE-ORIA» → «Lasarte-Oria»
const tc = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia').replace(/\bIgerilekua\b/g, 'igerilekua');
const kdKey = (s) => `${tc(s.kiroldegia)}|${tc(s.lugar)}`;
const mapsUrl = (s) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${tc(s.kiroldegia)}, ${tc(s.lugar)}, Gipuzkoa`);

const cache = { index: null, seasons: {}, inst: null };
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
  // v25: catálogo de instalaciones (datos de cada piscina e instalaciones nuevas añadidas en las solicitudes de sede)
  if (!cache.inst) { try { cache.inst = (await api.colList?.('instalaciones')) || []; } catch { cache.inst = []; } }
  // v27.10: competiciones de la app (sección Competiciones) para enlazarlas desde cada sede
  if (!cache.lk) { try { cache.lk = ((await api.colList?.('lehiaketak', [], null, 300)) || []).filter((x) => x.pub !== false && x.fecha); } catch { cache.lk = []; } }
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

  // v27.10: la competición de la app que corresponde a una sede (misma fecha; si hay varias sedes, también la misma localidad)
  const nrm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const lkDe = (c, s) => {
    const a = c.inicio; const b = c.fin || c.inicio;
    const cands = (cache.lk || []).filter((x) => x.fecha <= b && (x.fechaFin || x.fecha) >= a);
    if (!cands.length) return null;
    const lu = nrm(tc(s.lugar)); const porLugar = lu ? cands.filter((x) => { const xl = nrm(x.lugar); return xl && (xl.includes(lu) || lu.includes(xl)); }) : [];
    if (porLugar.length === 1) return porLugar[0];
    if ((c.sedes || []).length <= 1 && cands.length === 1) return cands[0];
    return null;
  };
  const lkBtn = (c, s) => { const x = ctx.lkHref && lkDe(c, s); const es = lang === 'es';
    return x ? `<a class="lk-cal" href="${esc(ctx.lkHref(x.id))}"><span class="lk-cal-ic" aria-hidden="true">🏆</span><span class="lk-cal-t"><b>${es ? 'Competición y resultados en la app' : 'Lehiaketa eta emaitzak aplikazioan'}</b><small>${es ? 'Pruebas, series, resultados, nadadores y récords' : 'Probak, serieak, emaitzak, igerilariak eta errekorrak'}</small></span><span class="lk-cal-go" aria-hidden="true">›</span></a>` : ''; };

  function detail(c) {
    const hasSedeLinks = (c.sedes || []).some((s) => s.series?.length || s.resultados?.length);
    return `<div class="comp-detail">
      <p class="comp-date">📅 ${fullDate(c)}${c.crono ? ` · ${cronoChip(c)}` : ''}</p>
      ${c.circular ? `<p><strong>${T.circular}:</strong> ${links([{ ...c.circular, t: tCirc(c.circular.t) }])}</p>` : ''}
      ${(c.sedes || []).length ? `<div class="sedes">
        <h4>📍 ${T.sedes}</h4>
        ${c.sedes.map((s, si) => { const o = clubDe(s.organizador); return `<div class="sede">
          <div class="sede-head">${s.num ? `<span class="sede-num">${esc(s.num)}</span>` : ''}<strong>${esc(tc(s.lugar) || '—')}</strong>${s.hora ? `<span class="sede-hora">🕒 ${esc(s.hora)}</span>` : (s.kiroldegia ? `<span class="sede-pend">${T.hourPend}</span>` : '')}</div>
          ${s.kiroldegia ? `<div class="sede-row"><span class="sede-ico">📍</span><span><small>${T.kd}</small><button class="link" data-kd="${esc(kdKey(s))}">${esc(tc(s.kiroldegia))}</button></span></div>` : ''}
          ${o ? `<div class="sede-row">${o.img ? `<img class="sede-logo" src="${esc(o.img)}" alt="" loading="lazy">` : '<span class="sede-ico">🏊</span>'}<span><small>${T.org}</small>${esc(o.n)}</span></div>` : ''}
          ${s.piscina || c.crono ? `<div class="sede-row"><span class="sede-ico">🏊</span><span><small>${T.pool}</small>${s.piscina ? esc(s.piscina.replace(/^P/, '')) + ' m' : '—'}${c.crono ? ' · ' + T.crono.toLowerCase() + ' ' + cronoTxt(c.crono).toLowerCase() : ''}</span></div>` : ''}
          ${s.kiroldegia ? `<div class="sede-acts"><a class="btn small" href="${esc(mapsUrl(s))}" target="_blank" rel="noopener">🧭 ${T.howTo}</a><button class="btn small primary" data-ics="${esc(c.temporada + '|' + c.id + '|' + si)}">📅 ${T.addCal}</button></div>` : ''}
          ${lkBtn(c, s)}
          ${hasSedeLinks ? `<div class="sede-links">
            ${s.series?.length ? `<div><small>${T.series}</small>${links(s.series)}</div>` : ''}
            ${s.resultados?.length ? `<div><small>${T.results}</small>${links(s.resultados)}</div>` : ''}
          </div>` : ''}
        </div>`; }).join('')}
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
          <small>${[cronoTxt(c.crono), c.circular?.t && tCirc(c.circular.t), (c.sedes || []).map((s) => tc(s.lugar)).filter(Boolean).slice(0, 4).join(' · ')].filter(Boolean).map(esc).join(' — ')}</small></span>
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
          <button role="tab" data-tab="list" class="${st.tab === 'list' ? 'on' : ''}">🏊 ${T.tabList}</button>
          <button role="tab" data-tab="kd" class="${st.tab === 'kd' ? 'on' : ''}">📍 ${T.tabKd}</button>
          <button role="tab" data-tab="search" class="${st.tab === 'search' ? 'on' : ''}">🔍 ${T.tabSearch}</button>
        </div>
      </div>
      <div id="cal-body"></div>
      ${seasonDoc?.actualizado ? `<p class="fine">${T.updated}: ${new Date(seasonDoc.actualizado).toLocaleString(lang === 'eu' ? 'eu-ES' : 'es-ES')}</p>` : ''}`;
    const body = view.querySelector('#cal-body');
    if (st.kd) drawKd(body, list, st.kd);
    else if (st.tab === 'cal') drawMonth(body, list);
    else if (st.tab === 'list') drawFiltered(body, list);
    else if (st.tab === 'kd') drawKds(body, list);
    else await drawSearch(body);
    bindExtra(body, list);

    view.querySelector('#cal-season').onchange = (e) => { st.season = e.target.value; st.month = null; st.day = null; st.open = null; draw(); };
    view.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.tab; st.open = null; st.kd = null; draw(); }; });
  }

  // ---------- v24: polideportivos, filtros, cómo llegar, calendario del móvil ----------
  function bindExtra(body, list) {
    body.onclick = (e) => {
      const k = e.target.closest('[data-kd]'); const ic = e.target.closest('[data-ics]'); const bk = e.target.closest('[data-kdback]');
      if (k) { e.preventDefault(); st.kdFrom = st.tab; st.kd = k.dataset.kd; draw().then(() => view.scrollIntoView({ block: 'start' })); }
      else if (bk) { st.kd = null; draw(); }
      else if (ic) {
        const [tmp, id, si] = ic.dataset.ics.split('|'); const c = list.find((x) => x.temporada === tmp && x.id === id) || cache.seasons[tmp]?.competiciones?.find((x) => x.id === id);
        if (c) icsDownload(c, c.sedes[Number(si)]);
      }
    };
  }
  function icsDownload(c, s) {
    const d = c.inicio.replace(/-/g, ''); const m = String(s.hora || '').match(/(\d{1,2})[:.](\d{2})/);
    const when = m ? `DTSTART;TZID=Europe/Madrid:${d}T${m[1].padStart(2, '0')}${m[2]}00\r\nDURATION:PT4H` : `DTSTART;VALUE=DATE:${d}`;
    const clean = (x) => String(x || '').replace(/[\r\n,;]/g, ' ');
    const o = clubDe(s.organizador);
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GIF-FGN//App//EU', 'BEGIN:VEVENT', `UID:${d}-${clean(c.id)}-${clean(s.num || 0)}@app.gif.eus`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, when, `SUMMARY:${clean(c.nm)} · ${clean(tc(s.lugar))}`,
      `LOCATION:${clean(tc(s.kiroldegia))} ${clean(tc(s.lugar))}`, `DESCRIPTION:${o ? clean(T.org + ': ' + o.n) : ''}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'gif-lehiaketa.ics'; a.click();
    ctx.toast?.(T.icsOk);
  }
  function kdIndex(list) {
    const m = {};
    for (const c of list) for (const s of c.sedes || []) {
      if (!s.kiroldegia) continue; const k = kdKey(s);
      const v = (m[k] ||= { kd: tc(s.kiroldegia), lugar: tc(s.lugar), items: [], orgs: {}, p: new Set(), s });
      if (!v.items.includes(c)) v.items.push(c);
      const o = clubDe(s.organizador); if (o) { v.orgs[o.n] ||= { o, n: 0 }; v.orgs[o.n].n++; }
      if (s.piscina) v.p.add(s.piscina.replace(/^P/, ''));
    }
    for (const d of cache.inst || []) {   // v25
      if (!d.nombre || !d.localidad) continue; const k = kdKey({ kiroldegia: d.nombre, lugar: d.localidad });
      const v = (m[k] ||= { kd: tc(d.nombre), lugar: tc(d.localidad), items: [], orgs: {}, p: new Set(), s: { kiroldegia: d.nombre, lugar: d.localidad }, nueva: true });
      v.doc = d; if (d.largo && !v.p.size) v.p.add(String(d.largo).replace(/^P/, ''));
    }
    return m;
  }
  const kdData = (d) => { if (!d) return ''; const I = lang === 'es'
      ? [['Calles', d.calles], ['Largo', d.largo ? String(d.largo).replace('P', '') + ' m' : ''], ['Aforo de la piscina', d.aforoP], ['Aforo de las gradas', d.aforoG], ['Horario', d.horario]]
      : [['Kaleak', d.calles], ['Luzera', d.largo ? String(d.largo).replace('P', '') + ' m' : ''], ['Igerilekuaren aforoa', d.aforoP], ['Harmailen aforoa', d.aforoG], ['Ordutegia', d.horario]];
    const f = I.filter((x) => x[1]); return f.length ? `<h4>${lang === 'es' ? 'Datos de la instalación' : 'Instalazioaren datuak'}</h4><div class="kd-data">${f.map(([a, b]) => `<div><small>${a}</small>${esc(String(b))}</div>`).join('')}</div>` : ''; };
  function drawKds(body, list) {
    const m = kdIndex(list); const L2 = Object.entries(m).sort((a, b) => a[1].lugar.localeCompare(b[1].lugar, 'es'));
    body.innerHTML = `<p class="muted"><strong>${L2.length}</strong> ${T.kdCount}</p><div class="kd-list">${L2.map(([k, v]) => {
      const up = v.items.filter((c) => (c.fin || c.inicio) >= todayKey).length;
      return `<button class="card kd-item" data-kd="${esc(k)}"><span class="kd-pin">📍</span><span class="kd-tx"><strong>${esc(v.kd)}${v.nueva && !v.items.length ? ` <span class="badge">${lang === 'es' ? 'Nueva' : 'Berria'}</span>` : ''}</strong><small>${esc(v.lugar)}${v.p.size ? ' · ' + [...v.p].join(' / ') + ' m' : ''}</small></span><span class="kd-n"><b>${v.items.length}</b><small>${up} ${T.upcoming}</small></span></button>`; }).join('')}</div>`;
  }
  function drawKd(body, list, key) {
    const v = kdIndex(list)[key];
    if (!v) { st.kd = null; drawKds(body, list); return; }
    const items = [...v.items].sort((a, b) => a.inicio.localeCompare(b.inicio)); const up = items.filter((c) => (c.fin || c.inicio) >= todayKey).length;
    body.innerHTML = `<button class="link" data-kdback>‹ ${T.back}</button>
      <div class="card kd-ficha"><div class="kd-hero"><small>${T.kd}</small><h3>${esc(v.kd)}</h3><p>${esc(v.lugar)} · Gipuzkoa</p></div>
      <div class="kd-stats"><div><b>${items.length}</b><small>${T.nComps}</small></div><div><b>${up}</b><small>${T.upcoming}</small></div><div><b>${[...v.p].join('/') || '—'}</b><small>${T.pool} (m)</small></div></div>
      <div class="kd-sec"><a class="btn primary" href="${esc(mapsUrl(v.s))}" target="_blank" rel="noopener">🧭 ${T.howTo}</a>${kdData(v.doc)}
      ${Object.keys(v.orgs).length ? `<h4>${T.orgsHere}</h4><div class="kd-orgs">${Object.values(v.orgs).sort((a, b) => b.n - a.n).map((x) => `<div>${x.o.img ? `<img src="${esc(x.o.img)}" alt="">` : ''}<span>${esc(x.o.n)}</span><small>${x.n} ${T.jornadas}</small></div>`).join('')}</div>` : ''}
      <h4>${T.seasonComps}</h4></div></div><div class="comp-list" id="kd-comps"></div>`;
    const box = body.querySelector('#kd-comps'); box.innerHTML = items.map((c) => compCard(c, st.open === `${c.temporada}|${c.id}`)).join(''); bindToggles(box, finder(items));
  }
  function drawFiltered(body, list) {
    const f = (st.lf ||= { loc: '', org: '', p: '', next: true });
    const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    const locs = uniq(list.flatMap((c) => (c.sedes || []).map((s) => tc(s.lugar))));
    const orgs = uniq(list.flatMap((c) => (c.sedes || []).map((s) => clubDe(s.organizador)?.n)));
    const pasa = (c) => (!f.p || (c.sedes || []).some((s) => s.piscina === f.p)) && (c.sedes || []).some((s) => (!f.loc || tc(s.lugar) === f.loc) && (!f.org || clubDe(s.organizador)?.n === f.org));
    const res = list.filter((c) => (!f.next || (c.fin || c.inicio) >= todayKey) && pasa(c));
    const past = f.next ? list.filter((c) => (c.fin || c.inicio) < todayKey && pasa(c)).sort((a, b) => b.inicio.localeCompare(a.inicio)) : [];   // v27.16: anteriores, la más reciente primero
    const opt = (v, cur) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`;
    body.innerHTML = `<div class="card form cal-filt">
        <div class="filters"><label>${T.loc}<select data-lf="loc"><option value="">${T.allf}</option>${locs.map((v) => opt(v, f.loc)).join('')}</select></label>
        <label>${T.org}<select data-lf="org"><option value="">${T.all}</option>${orgs.map((v) => opt(v, f.org)).join('')}</select></label></div>
        <div class="chips">${[['', T.allPools], ['P25', '25 m'], ['P50', '50 m']].map(([v, l]) => `<button class="chip ${f.p === v ? 'on' : ''}" data-lp="${v}">${l}</button>`).join('')}<button class="chip ${f.next ? 'on' : ''}" data-ln>${T.onlyNext}</button></div></div>
      <p class="muted"><strong>${res.length}</strong> ${T.tabList.toLowerCase()}${f.loc ? T.in + esc(f.loc) : ''}${f.org ? T.by + esc(f.org) : ''}</p><div id="lf-res"></div>
      ${past.length ? `<button type="button" class="past-tgl ${st.showPast ? 'on' : ''}" data-past aria-expanded="${st.showPast ? 'true' : 'false'}"><span aria-hidden="true">🕘</span><span class="tx"><b>${lang === 'es' ? 'Competiciones anteriores' : 'Aurreko lehiaketak'}</b><small>${past.length} ${lang === 'es' ? 'de esta temporada · la más reciente primero' : 'denboraldi honetan · berriena lehenik'}</small></span><span class="go" aria-hidden="true">${st.showPast ? '▴' : '▾'}</span></button><div id="lf-past"></div>` : ''}`;
    drawList(body.querySelector('#lf-res'), res);
    if (past.length && st.showPast) drawList(body.querySelector('#lf-past'), past);
    body.querySelector('[data-past]')?.addEventListener('click', () => { st.showPast = !st.showPast; drawFiltered(body, list); if (st.showPast) body.querySelector('[data-past]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    body.querySelectorAll('[data-lf]').forEach((x) => { x.onchange = () => { f[x.dataset.lf] = x.value; drawFiltered(body, list); }; });
    body.querySelectorAll('[data-lp]').forEach((x) => { x.onclick = () => { f.p = x.dataset.lp; drawFiltered(body, list); }; });
    body.querySelector('[data-ln]').onclick = () => { f.next = !f.next; drawFiltered(body, list); };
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
