// =====================================================================
//  RÉCORDS DE NATACIÓN (v11)
//  Los datos llegan solos desde la hoja "GIF RECORD" (Apps Script → Firestore).
//  Batidos esta temporada = en azul en la hoja o con fecha desde el 1 de octubre.
// =====================================================================
import { temporadaDe } from './traducir.js';

const L = {
  eu: { all: 'Guztiak', nw: 'Denboraldi honetan hautsiak', pool: 'Igerilekua', sex: 'Sexua', age: 'Adina', sty: 'Estiloa', ev: 'Proba', any: 'Guztiak',
    sexes: { M: 'Gizonezkoak', F: 'Emakumezkoak', X: 'Mistoa' }, ages: { ABS: 'Absolutua', 17: '17 urte', 16: '16 urte', 15: '15 urte', 14: '14 urte', 13: '13 urte' },
    st: { L: 'Librea', M: 'Tximeleta', B: 'Bularra', E: 'Bizkarra', X: 'Estiloak', R: 'Erreleboak' }, res: (n) => `${n} errekor`, clear: 'Garbitu iragazkiak',
    none: 'Ez dago errekorrik iragazki hauekin.', noneNew: 'Denboraldi honetan ez da errekorrik hautsi iragazki hauekin.', badge: 'BERRIA',
    noData: 'Errekorrak oraindik ez dira sinkronizatu. Laster egongo dira eskuragarri.', updated: 'Azken eguneratzea' },
  es: { all: 'Todos', nw: 'Batidos esta temporada', pool: 'Piscina', sex: 'Sexo', age: 'Edad', sty: 'Estilo', ev: 'Prueba', any: 'Todas',
    sexes: { M: 'Masculino', F: 'Femenino', X: 'Mixto' }, ages: { ABS: 'Absoluta', 17: '17 años', 16: '16 años', 15: '15 años', 14: '14 años', 13: '13 años' },
    st: { L: 'Libre', M: 'Mariposa', B: 'Braza', E: 'Espalda', X: 'Estilos', R: 'Relevos' }, res: (n) => `${n} ${n === 1 ? 'récord' : 'récords'}`, clear: 'Limpiar filtros',
    none: 'No hay récords con estos filtros.', noneNew: 'Esta temporada todavía no se ha batido ningún récord con estos filtros.', badge: 'NUEVO',
    noData: 'Los récords todavía no se han sincronizado. Estarán disponibles en breve.', updated: 'Última actualización' },
};
const ORD = ['50L', '100L', '200L', '400L', '800L', '1500L', '50M', '100M', '200M', '50E', '100E', '200E', '50B', '100B', '200B', '100X', '200X', '400X', '4X50L', '4X100L', '4X200L', '4X50X', '4X100X', '4X200X'];
const AGES = ['ABS', '17', '16', '15', '14', '13'];
const styleOf = (r) => (r.ev.startsWith('4X') ? 'R' : r.ev.slice(-1));

export async function viewRecords(view, alive, { lang, api, header, esc, state }) {
  const T = L[lang];
  const st = state;
  st.tab ||= 'all'; st.f ||= { pool: '25', sex: '', age: '', sty: '', ev: '' };
  view.innerHTML = header() + `<p class="muted">…</p>`;
  let data = null; try { data = await api.getRecords(); } catch (e) { console.error(e); }
  if (!alive()) return;
  const R = data?.lista || [];
  if (!R.length) { view.innerHTML = header() + `<div class="card notice">🏆 ${T.noData}</div>`; return; }
  const start = temporadaDe().slice(0, 4) + '-10-01';
  const isNew = (r) => r.b || (r.d && r.d >= start);
  const evName = (c) => { if (c.startsWith('4X')) { const m = c.match(/4X(\d+)(\w)/); return `4×${m[1]} ${T.st[m[2]].toLowerCase()}`; } const m = c.match(/(\d+)(\w)/); return `${m[1]} ${T.st[m[2]].toLowerCase()}`; };
  const fmtD = (d) => (d ? d.split('-').reverse().join('/') : '');
  const nNew = R.filter(isNew).length;

  const chips = (key, opts, label, allLabel) => `<div class="rec-seg"><span>${label}</span>${allLabel ? `<button class="chip ${st.f[key] === '' ? 'on' : ''}" data-k="${key}" data-v="">${allLabel}</button>` : ''}${opts.map(([v, l]) => `<button class="chip ${st.f[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  function draw() {
    const F = st.f;
    const evs = ORD.filter((e) => R.some((r) => r.ev === e && (!F.pool || r.pool === F.pool) && (!F.sex || r.sex === F.sex) && (!F.sty || styleOf(r) === F.sty)));
    if (F.ev && !evs.includes(F.ev)) F.ev = '';
    const ls = R.filter((r) => (!F.pool || r.pool === F.pool) && (!F.sex || r.sex === F.sex) && (!F.age || r.age === F.age) && (!F.sty || styleOf(r) === F.sty) && (!F.ev || r.ev === F.ev) && (st.tab === 'all' || isNew(r)))
      .sort((a, b) => a.pool.localeCompare(b.pool) || 'MFX'.indexOf(a.sex) - 'MFX'.indexOf(b.sex) || ORD.indexOf(a.ev) - ORD.indexOf(b.ev) || AGES.indexOf(a.age) - AGES.indexOf(b.age));
    let html = ''; let g = '';
    ls.forEach((r) => {
      const k = `${r.pool} m · ${T.sexes[r.sex]}`;
      if (k !== g) { g = k; html += `<h3 class="grp-h">${k}</h3>`; }
      const nw = isNew(r);
      html += `<div class="recd ${nw ? 'new' : ''}"><div class="rec-ev">${evName(r.ev)}<span class="rec-age">${T.ages[r.age]}</span>${nw ? `<span class="rec-badge">${T.badge}</span>` : ''}</div>
        <div class="rec-tm">${esc(r.t)}</div><div class="rec-who">${r.n ? `<b>${esc(r.n)}</b> · ` : ''}${esc(r.c)}</div><div class="rec-meta">📅 ${fmtD(r.d)} · 📍 ${esc(r.p)}</div></div>`;
    });
    view.innerHTML = header() + `
      <div class="seg rec-tabs"><button data-tab="all" class="${st.tab === 'all' ? 'on' : ''}">${T.all}</button><button data-tab="new" class="${st.tab === 'new' ? 'on' : ''}">${T.nw} <span class="rec-n">${nNew}</span></button></div>
      <div class="card rec-filters">
        ${chips('pool', [['25', '25 m'], ['50', '50 m']], T.pool, T.any)}
        ${chips('sex', Object.entries(T.sexes), T.sex, T.all)}
        ${chips('age', AGES.map((a) => [a, T.ages[a]]), T.age, T.any)}
        ${chips('sty', Object.entries(T.st), T.sty, T.all)}
        <label class="rec-ev-sel">${T.ev}<select id="rec-ev"><option value="">${T.any}</option>${evs.map((e) => `<option value="${e}" ${F.ev === e ? 'selected' : ''}>${evName(e)}</option>`).join('')}</select></label>
      </div>
      <p class="rec-count"><span>${T.res(ls.length)}</span><button class="link" data-clear>✕ ${T.clear}</button></p>
      <div class="rec-list">${html || `<p class="muted">${st.tab === 'new' ? T.noneNew : T.none}</p>`}</div>
      ${data.actualizado ? `<p class="fine">${T.updated}: ${new Date(data.actualizado).toLocaleString(lang === 'eu' ? 'eu-ES' : 'es-ES')}</p>` : ''}`;
    view.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => {
      F[b.dataset.k] = b.dataset.v;
      if (b.dataset.k === 'sex' && b.dataset.v === 'X') { F.sty = 'R'; F.age = ''; }
      draw();
    }; });
    view.querySelector('#rec-ev').onchange = (e) => { F.ev = e.target.value; draw(); };
    view.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.tab; if (st.tab === 'new') F.pool = ''; draw(); }; });
    view.querySelector('[data-clear]').onclick = () => { st.f = { pool: st.tab === 'new' ? '' : '25', sex: '', age: '', sty: '', ev: '' }; draw(); };
  }
  draw();
}
