// =====================================================================
//  v12 · Utilidades compartidas por los módulos nuevos
//  (CTGN, cesión de material, solicitudes de clubes, waterpolo, directos)
// =====================================================================
export const X = { C: null };
export const C = () => X.C;
export const L = () => X.C.S.lang;
export const es = () => X.C.S.lang === 'es';
/** Texto bilingüe rápido: tx('euskera', 'castellano') */
export const tx = (eu, esTxt) => (X.C.S.lang === 'es' ? esTxt : eu);
export const esc = (s) => X.C.esc(s);
export const pad = (n) => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDay(d); };
export const dmy = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');
export const back = (href) => `<a class="back" href="${href}">‹ ${X.C.t('back')}</a>`;
export const card = (href, icon, title, sub, badge = '') => `<a class="card mi-row" href="${href}"><span class="mi-ic">${icon}</span><span class="mi-t"><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${badge}<span class="mi-go">›</span></a>`;
export const loading = () => `<p class="muted">${X.C.t('loading')}</p>`;
export const notice = (t) => `<div class="card notice">${t}</div>`;
export const toastErr = (e) => { console.error(e); X.C.toast(e?.message && !e.code ? e.message : X.C.errMsg(e), 'error'); };
/** Temporada deportiva 1 oct → 30 sep, formato 2026/27 */
export function temporadaCorta(d = new Date()) { const y = d.getMonth() >= 9 ? d.getFullYear() : d.getFullYear() - 1; return `${y}/${String(y + 1).slice(2)}`; }
/** Modal sencillo (usa .sheet-modal/.sheet de styles.css) */
export function modal(html) {
  const m = document.createElement('div'); m.className = 'sheet-modal'; m.innerHTML = `<div class="sheet">${html}</div>`;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m); return m;
}
/** Competiciones del calendario de natación (temporada actual) */
export async function compsCalendario() {
  try {
    const idx = await X.C.api.getCalendarIndex(); if (!idx?.actual) return [];
    const cal = await X.C.api.getCalendar(idx.actual);
    return (cal?.competiciones || []).map((c) => ({ id: c.id, inicio: c.inicio, fin: c.fin || c.inicio, sedes: c.sedes || [], crono: c.crono || '', tipo: c.tipo || '', nombre: String(c.nombre || '').split('\n')[0].trim(),
      nombre_es: (c.nombre_es || String(c.nombre || '').split('\n')[1] || '').trim() || X.C.nombreEs(String(c.nombre || '').split('\n')[0].trim()) }))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  } catch (e) { console.warn(e); return []; }
}
export const compName = (c) => (es() ? c.nombre_es || c.nombre : c.nombre || c.nombre_es);
/** pdf-lib (se carga solo cuando hace falta) */
export const pdfLib = () => import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm');
export async function fetchBytes(url) { return (await fetch(url)).arrayBuffer(); }
export const dataUrlBytes = (u) => Uint8Array.from(atob(String(u).split(',')[1]), (c) => c.charCodeAt(0));
/** Texto seguro para las fuentes estándar del PDF (WinAnsi) */
export const pdfSafe = (s) => String(s ?? '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
/** Parte un texto en líneas que caben en un ancho */
export function wrap(font, text, size, width) {
  const out = [];
  for (const para of pdfSafe(text).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      const t = line ? line + ' ' + w : w;
      if (font.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

/**
 * v14 · Traducción automática (euskera ⇄ castellano) con Apps Script (LanguageApp).
 * obj: datos del formulario · pares: [['titulo_eu', 'titulo_es'], …]
 * Si en un par solo hay texto en un idioma, rellena el otro con una traducción literal.
 * Si la traducción falla, deja el mismo texto en los dos idiomas (no se pierde nada).
 */
export async function traducirPares(api, obj, pares) {
  const tareas = [];
  for (const [eu, es] of pares) {
    const a = String(obj[eu] || '').trim(); const b = String(obj[es] || '').trim();
    if (a && !b) tareas.push({ de: 'eu', a: 'es', texto: a, campo: es });
    else if (b && !a) tareas.push({ de: 'es', a: 'eu', texto: b, campo: eu });
  }
  if (!tareas.length) return { obj, traducidos: 0 };
  for (const de of ['eu', 'es']) {
    const lote = tareas.filter((t) => t.de === de); if (!lote.length) continue;
    try {
      const r = await api.callScript('traducir', { de, a: de === 'eu' ? 'es' : 'eu', textos: lote.map((t) => t.texto) });
      lote.forEach((t, i) => { obj[t.campo] = (r.textos && r.textos[i]) || t.texto; });
    } catch (e) { console.warn('Traducción', e); lote.forEach((t) => { obj[t.campo] = t.texto; }); }
  }
  return { obj, traducidos: tareas.length };
}

/** v16: botón Guardar con estado. Verde «✓ Guardado» si no hay nada pendiente; rojo «Guardar cambios»
 *  en cuanto se cambia algo (vuelve a verde si se deshace el cambio). Devuelve { saving, saved, failed, check, dirty }. */
export function saveState(form, btn) {
  if (!form || !btn) return null;
  const T = () => (X.C.S.lang === 'es' ? { ok: '✓ Guardado', dirty: 'Guardar cambios', saving: 'Guardando…' } : { ok: '✓ Gordeta', dirty: 'Gorde aldaketak', saving: 'Gordetzen…' });
  const snap = () => JSON.stringify([...new FormData(form)].map(([k, v]) => [k, typeof v === 'string' ? v : v.name]));
  let base = snap(); let extra = false;
  const set = (st) => { btn.classList.add('save-btn'); btn.classList.toggle('save-ok', st === 'ok'); btn.classList.toggle('save-dirty', st !== 'ok');
    btn.textContent = T()[st]; btn.disabled = st === 'saving'; btn.dataset.state = st; };
  const check = () => set(!extra && snap() === base ? 'ok' : 'dirty');
  form.addEventListener('input', check); form.addEventListener('change', check);
  set('ok');
  return { saving: () => set('saving'), saved: () => { base = snap(); extra = false; set('ok'); }, failed: () => set('dirty'), check,
    dirty: () => { extra = true; set('dirty'); }, isDirty: () => btn.dataset.state !== 'ok' };
}

/** v17: hoja de confirmación ÚNICA para borrar en toda la app («Se borra / Se conserva»).
 *  confirmSheet({ titulo, texto, borra: [..], conserva: [..], boton }) → Promise<boolean> */
export function confirmSheet({ titulo, texto = '', borra = [], conserva = [], boton, suave = false } = {}) {   // v27: suave = confirmación normal (no es borrar)
  return new Promise((resolve) => {
    const m = document.createElement('div'); m.className = 'sheet-modal';
    m.innerHTML = `<div class="sheet ${suave ? '' : 'del-sheet'}"><h3>${suave ? '' : '🗑️ '}${esc(titulo || tx('Ezabatu', 'Borrar'))}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}
      ${borra.length ? `<div class="box-rm"><b>${tx('Ezabatzen da', 'Se borra')}:</b><ul>${borra.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${conserva.length ? `<div class="box-keep"><b>${tx('Gordetzen da', 'Se conserva')}:</b><ul>${conserva.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${suave ? '' : `<p class="fine">${tx('Ezin da desegin.', 'No se puede deshacer.')}</p>`}
      <div class="actions"><button class="btn secondary" data-no>${tx('Utzi', 'Cancelar')}</button><button class="btn ${suave ? '' : 'danger'}" data-yes>${esc(boton || tx('Ezabatu', 'Borrar'))}</button></div></div>`;
    const done = (v) => { m.remove(); resolve(v); };
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
    document.body.appendChild(m);
  });
}

// ---------------------------------------------------------------------
//  v17 · PIEZAS COMUNES para que toda la app funcione igual
// ---------------------------------------------------------------------
/** Temporada (1 oct → 30 sep) de una fecha (ms, Date o 'AAAA-MM-DD') → '2026-27' */
export function temporadaDeFecha(f) {
  const d = f == null ? new Date() : typeof f === 'string' ? new Date(f.length === 10 ? f + 'T12:00:00' : f) : new Date(f?.toMillis ? f.toMillis() : f);
  if (isNaN(d)) return '';
  const y = d.getMonth() >= 9 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String(y + 1).slice(2)}`;
}
export const temporadaActual = () => temporadaDeFecha(new Date());
/** Barra «‹ Temporada 2026-27 ›» (la actual por defecto). st.temp guarda la elegida. */
export function seasonBar(st) {
  st.temp ||= temporadaActual();
  const cur = temporadaActual();
  return `<div class="cal-nav per-nav season-nav"><button class="link" data-season="-1" aria-label="‹">‹</button><b>${tx('Denboraldia', 'Temporada')} ${esc(st.temp)}</b><button class="link" data-season="1" aria-label="›" ${st.temp >= cur ? 'disabled' : ''}>›</button></div>`;
}
export function bindSeason(root, st, redraw) {
  root.querySelectorAll('[data-season]').forEach((b) => { b.onclick = () => { const y = Number(st.temp.slice(0, 4)) + Number(b.dataset.season); if (y < 2026 && b.dataset.season === '-1') return; st.temp = `${y}-${String(y + 1).slice(2)}`; redraw(); }; });
}
export const enTemporada = (st, f) => temporadaDeFecha(f) === (st.temp || temporadaActual());

/** Filtros de lista iguales en toda la app: pestañas de estado + buscador + etiquetas.
 *  filtros({ st, tabs:[{k,label,n}], chips:[{k,label}], buscar:true }) → html; bindFiltros(root, st, redraw) */
export function filtros({ st, tabs = [], chips = [], buscar = true }) {
  return `${tabs.length ? `<div class="seg">${tabs.map((t) => `<button type="button" data-ftab="${esc(t.k)}" class="${st.tab === t.k ? 'on' : ''}">${esc(t.label)}${t.n != null ? ` (${t.n})` : ''}</button>`).join('')}</div>` : ''}
    ${buscar ? `<input type="search" class="search" data-fq placeholder="🔍 ${tx('Bilatu', 'Buscar')}" value="${esc(st.q || '')}">` : ''}
    ${chips.length ? `<div class="chips-row">${[{ k: '', label: tx('Guztiak', 'Todos') }, ...chips].map((c) => `<button type="button" class="chip ${(st.chip || '') === c.k ? 'on' : ''}" data-fchip="${esc(c.k)}">${esc(c.label)}</button>`).join('')}</div>` : ''}`;
}
export function bindFiltros(root, st, redraw) {
  root.querySelectorAll('[data-ftab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.ftab; redraw(); }; });
  root.querySelectorAll('[data-fchip]').forEach((b) => { b.onclick = () => { st.chip = b.dataset.fchip; redraw(); }; });
  const q = root.querySelector('[data-fq]');
  if (q) q.oninput = () => { st.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { const pos = q.selectionStart; redraw(); const n = root.querySelector('[data-fq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); };
}
export const coincide = (st, ...textos) => !st.q || textos.join(' ').toLowerCase().includes(st.q.toLowerCase().trim());

/** Editor ÚNICO de listas que gestiona la federación (motivos, bloques, ejercicios, carpetas):
 *  renombrar en euskera y castellano, ocultar y añadir, con el botón Guardar verde/rojo.
 *  editorLista({ titulo, grupos:[{k,label}]|null, datos:{k:[{id,eu,es,oculto,...}]}, unNombre, extra(item,i)→html, nuevo()→item, nota, onSave(datos) }) */
export function editorLista({ titulo, grupos = null, datos, unNombre = false, extra = null, nuevo = null, nota = '', onSave }) {
  const D = JSON.parse(JSON.stringify(datos)); let g = grupos ? grupos[0].k : Object.keys(D)[0]; let ss = null; let sucio = false;
  const m = modal('<div class="ed-lista"></div>'); const box = m.querySelector('.ed-lista');
  const draw = () => {
    const L = D[g] ||= [];
    box.innerHTML = `<h3>⚙️ ${esc(titulo)}</h3>
      ${grupos && grupos.length > 1 ? `<div class="seg seg-wrap">${grupos.map((x) => `<button type="button" data-eg="${esc(x.k)}" class="${g === x.k ? 'on' : ''}">${esc(x.label)}</button>`).join('')}</div>` : ''}
      <form class="form" id="ed-f">${L.map((x, i) => `<div class="mot-row ${x.oculto ? 'oculto' : ''} ${unNombre ? 'uno' : ''}">
          ${unNombre ? `<input data-i="${i}" data-k="eu" value="${esc(x.eu)}" maxlength="60" placeholder="${tx('Izena', 'Nombre')}">`
            : `<input data-i="${i}" data-k="eu" value="${esc(x.eu)}" maxlength="80" placeholder="Euskaraz"><input data-i="${i}" data-k="es" value="${esc(x.es)}" maxlength="80" placeholder="Castellano">`}
          <label class="check"><input type="checkbox" data-i="${i}" data-k="oculto" ${x.oculto ? 'checked' : ''}> ${tx('Ezkutatu', 'Ocultar')}</label>${extra ? extra(x, i) : ''}</div>`).join('') || `<p class="muted">—</p>`}
        <button type="button" class="btn small secondary" id="ed-add">＋ ${tx('Gehitu', 'Añadir')}</button>
        <p class="fine">${tx('Ezkutatutakoak ez dira ezabatzen: lehengo erregistroetan ikusten jarraitzen dute. Ez da automatikoki itzultzen: hizkuntza bakarra idazten baduzu, bera erabiltzen da bietan.', 'Lo oculto no se borra: se sigue viendo en lo que ya existe. No se traduce automáticamente: si escribes un solo idioma, se usa en los dos.')}${nota ? ' ' + esc(nota) : ''}</p>
        <div class="actions"><button class="btn" id="ed-save">${tx('Gorde', 'Guardar')}</button><button type="button" class="btn secondary" data-close>${tx('Itxi', 'Cerrar')}</button></div></form>`;
    const f = box.querySelector('#ed-f'); ss = saveState(f, box.querySelector('#ed-save')); if (sucio) ss.dirty();
    box.querySelectorAll('[data-eg]').forEach((b) => { b.onclick = () => { g = b.dataset.eg; draw(); }; });
    f.querySelectorAll('[data-i]').forEach((inp) => { inp.oninput = inp.onchange = () => { sucio = true; const x = L[+inp.dataset.i]; x[inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value; if (unNombre && inp.dataset.k === 'eu') x.es = inp.value; }; });
    box.querySelector('#ed-add').onclick = () => { L.push({ id: 'n' + Date.now().toString(36), eu: '', es: '', ...(nuevo ? nuevo(g) : {}) }); sucio = true; draw(); box.querySelector(`[data-i="${L.length - 1}"][data-k="${unNombre ? 'eu' : X.C.S.lang}"]`)?.focus(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      for (const k of Object.keys(D)) D[k] = D[k].filter((x) => (x.eu || '').trim() || (x.es || '').trim()).map((x) => ({ ...x, eu: (x.eu || x.es).trim(), es: (x.es || x.eu).trim() }));
      ss.saving();
      try { await onSave(JSON.parse(JSON.stringify(D))); sucio = false; ss.saved(); X.C.toast(X.C.t('saved'), 'ok'); draw(); }
      catch (err) { ss.failed(); toastErr(err); }
    };
  };
  draw(); return m;
}
