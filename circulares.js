// =====================================================================
//  CIRCULARES DE NATACIÓN (v11)
//  Se leen solas de Drive: App GIF-FGN › <temporada> › 02 Natación › Circulares
//  (Circulares generales / Circulares de competición). Ordenadas por número.
//  El título se traduce del nombre del archivo; sin avisos al publicar.
// =====================================================================
import { circularDeArchivo, temporadaDe } from './traducir.js';

const L = {
  eu: { season: 'Denboraldia', gen: 'Zirkular orokorrak', comp: 'Txapelketen zirkularrak', none: 'Oraindik ez dago zirkularrik.',
    noData: 'Zirkularrak oraindik ez dira sinkronizatu. Laster egongo dira eskuragarri.', updated: 'Azken eguneratzea' },
  es: { season: 'Temporada', gen: 'Circulares generales', comp: 'Circulares de competición', none: 'Todavía no hay circulares.',
    noData: 'Las circulares todavía no se han sincronizado. Estarán disponibles en breve.', updated: 'Última actualización' },
};

export async function viewCirculares(view, alive, { lang, api, header, esc, state, openPdf }) {
  const T = L[lang];
  view.innerHTML = header() + `<p class="muted">…</p>`;
  let idx = null; try { idx = await api.getCircularesIndex(); } catch (e) { console.error(e); }
  if (!alive()) return;
  const seasons = (idx?.temporadas || []).slice().sort().reverse();
  if (!seasons.length) { view.innerHTML = header() + `<div class="card notice">📄 ${T.noData}</div>`; return; }
  state.season = state.season && seasons.includes(state.season) ? state.season : (seasons.includes(temporadaDe()) ? temporadaDe() : seasons[0]);
  let data = null; try { data = await api.getCirculares(state.season); } catch (e) { console.error(e); }
  if (!alive()) return;
  const items = (list) => (list || []).map((f) => ({ ...f, ...circularDeArchivo(f.nombre) }))
    .sort((a, b) => (a.num ?? 999) - (b.num ?? 999) || (a.fecha || '').localeCompare(b.fecha || ''));
  const block = (title, list) => `<h2>${title}</h2><div class="card circ-list">${list.length ? list.map((c) => `
      <button class="circ-row" data-id="${esc(c.id)}" data-title="${esc(c[lang])}">
        <span class="circ-num">${c.num ?? '·'}</span>
        <span class="circ-t"><strong>${esc(c[lang])}</strong>${c.fecha ? `<small>📅 ${c.fecha.split('-').reverse().join('/')}</small>` : ''}</span>
        <span class="mi-go">›</span></button>`).join('') : `<p class="muted">${T.none}</p>`}</div>`;
  view.innerHTML = header() + `
    <label class="season-pick">${T.season}<select id="circ-season">${seasons.map((s) => `<option ${s === state.season ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
    ${block(T.gen, items(data?.generales))}
    ${block(T.comp, items(data?.competicion))}
    ${data?.actualizado ? `<p class="fine">${T.updated}: ${new Date(data.actualizado).toLocaleString(lang === 'eu' ? 'eu-ES' : 'es-ES')}</p>` : ''}`;
  view.querySelector('#circ-season').onchange = (e) => { state.season = e.target.value; viewCirculares(view, alive, { lang, api, header, esc, state, openPdf }); };
  view.querySelectorAll('.circ-row').forEach((b) => { b.onclick = () => openPdf(b.dataset.id, b.dataset.title); });
}
