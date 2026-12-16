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
    return (cal?.competiciones || []).map((c) => ({ id: c.id, inicio: c.inicio, fin: c.fin || c.inicio, nombre: String(c.nombre || '').split('\n')[0].trim(),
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
