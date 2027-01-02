// =====================================================================
//  v26 · LEHIAKETAK / COMPETICIONES (ítem 108)
//  Sección propia de resultados (como SplashMe, con el estilo GIF):
//  · Antes: la dirección de competición sube el LENEX de inscripciones y
//    series de Splash Meet Manager → pruebas, horario, series y calles,
//    nadadores/as, clubes y marcas acreditadas.
//  · Durante: el Apps Script lee cada minuto lastHeat.txt / lastEvent.txt de
//    gif.eus/resultados/<carpeta>/ y guarda cada serie (V26.gs).
//  · Al terminar: se puede subir el LENEX de resultados (oficiales).
//  · Para cada persona (privado): seguir nadadores/as y clubes, avisos,
//    notas por marca (caritas, etiquetas, texto, vídeo), objetivos y
//    «Mis marcas» con gráfica. Todo gratis.
//  Firestore: lehiaketak/{id} (ligero) · lehiaketak/{id}/datos/idx (nadadores
//  y clubes) · lehiaketak/{id}/pruebak/{pid} · lehNad/{k} (en qué competiciones
//  sale cada nadador/a) · lehSeguir/{uid} · misNotas/{uid}_… (solo su autor/a).
// =====================================================================
import { X, tx, esc, back, loading, notice, toastErr, dmy, isoDay, modal, confirmSheet, compsCalendario, compName } from './ext-common.js';
import { upload, prepareFile, openPrivate } from './gestiones.js';

const C = () => X.C;
const L = () => C().S.lang;
const H = (x = '') => C().href('nat-lehiaketak', L(), x);
// v27: suben resultados el personal GIF, la «Dirección de competición» y la «Gestión arbitral»
const dir = () => C().isStaff() || C().perm('direccion') || C().perm('arbitral');
const ST = { L: ['librea', 'libre'], E: ['bizkarra', 'espalda'], B: ['bularra', 'braza'], M: ['tximeleta', 'mariposa'], X: ['estiloak', 'estilos'] };
const STROKE = { FREE: 'L', BACK: 'E', BREAST: 'B', FLY: 'M', MEDLEY: 'X' };
const SX = { F: ['Emakumeak', 'Femenino'], M: ['Gizonak', 'Masculino'], X: ['Mistoa', 'Mixto'] };
const lab = (a) => (L() === 'es' ? a[1] : a[0]);
const FACES = ['😣', '😕', '😐', '🙂', '🤩'];
const TAGS0 = [['Irteera ona', 'Buena salida'], ['Biraketa txarra', 'Mal viraje'], ['Amaiera falta', 'Me faltó final'], ['Erritmo ona', 'Buen ritmo'], ['Urduri', 'Nervios'], ['Indartsu', 'Con fuerza']];

// ---------- utilidades ----------
export const fmt = (t) => { if (t == null || isNaN(t)) return '—'; const m = Math.floor(t / 60); const s = (t - m * 60).toFixed(2); return m ? `${m}:${s.padStart(5, '0')}` : s; };
export const parseT = (s) => { const m = String(s || '').trim().match(/^(?:(\d+):)?(?:(\d+):)?(\d+)[.,](\d{1,2})$/); if (!m) return null; const parts = [m[1], m[2]].filter((x) => x != null).map(Number); const h = parts.length === 2 ? parts[0] : 0; const mi = parts.length === 2 ? parts[1] : parts[0] || 0; return Math.round((h * 3600 + mi * 60 + Number(m[3]) + Number(m[4].padEnd(2, '0')) / 100) * 100) / 100; };
export const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export const nkey = (ap, nom, yob) => `${slug(ap)}_${slug(nom)}_${yob || 0}`;
const evCode = (p) => `${p.rc > 1 ? p.rc + 'X' : ''}${p.d}${p.s}`;
// v27.13 (ítem 112): tiempo de inscripción frente a tiempo final. Solo se compara si la inscripción es de la misma piscina (25/50 m).
const cursoDe = (cp) => (+cp.piscina === 50 ? 'LCM' : 'SCM');
function seedDe(cp, d, k) {
  const r = (d.res || []).find((x) => x.k === k); const e = (d.ent || []).find((x) => x.k === k);
  const t = r?.e || e?.t || null; const c = r?.ec || e?.c || '';
  return t ? { t, c, ok: !c || c === cursoDe(cp) } : null;
}
const pctD = (t, s) => (t - s) / s * 100;
const n1 = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',');
function chipIns(r, s) {
  if (!s || !r.t) return '';
  if (!s.ok) return `<small class="lk-ch na">${tx(`Izen-em. ${s.c === 'LCM' ? 50 : 25} m-n`, `Inscr. en ${s.c === 'LCM' ? 50 : 25} m`)}</small>`;
  const d = r.t - s.t; if (Math.abs(d) < 0.005) return `<small class="lk-ch na">= ${tx('izen-ematea', 'inscripción')}</small>`;
  return `<small class="lk-ch ${d < 0 ? 'dn' : 'up'}">${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)} s ${d < 0 ? '▲' : '▼'}</small>`;
}
/** puesto que tendría con su tiempo de inscripción, entre quienes tienen resultado */
function puestoIns(d, k) { const l = (d.res || []).filter((x) => !x.st && x.t && (x.e || (d.ent || []).find((y) => y.k === x.k)?.t)).map((x) => ({ k: x.k, s: x.e || (d.ent || []).find((y) => y.k === x.k).t })).sort((a, b) => a.s - b.s); const i = l.findIndex((x) => x.k === k); return i < 0 ? null : i + 1; }
const pName = (p) => `${p.n}. ${lab(SX[p.sx] || ['', ''])}, ${p.rc > 1 ? p.rc + '×' : ''}${p.d} m ${lab(ST[p.s] || [p.s, p.s])}${p.fin ? ' · ' + tx('Finala', 'Final') : ''}`;
const pShort = (p) => `${p.rc > 1 ? p.rc + '×' : ''}${p.d} m ${lab(ST[p.s] || [p.s, p.s])}`;
const cName = (c) => (L() === 'es' ? c.nombre_es || c.nombre_eu : c.nombre_eu || c.nombre_es) || '—';
const estado = (c) => { const h = isoDay(); return h < c.fecha ? 'prox' : h > (c.fechaFin || c.fecha) ? 'fin' : 'live'; };
const ini = (s) => String(s || '').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

// ---------- datos (con caché en memoria) ----------
const st = () => (C().S.lk ||= { comps: null, comp: {}, idx: {}, pr: {}, rec: null, seg: null, notas: null, hist: {} });
async function comps(force) {
  const s = st(); if (s.comps && !force) return s.comps;
  s.comps = (await C().api.colList('lehiaketak', [], null, 300)).filter((c) => c.pub !== false || dir()).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  return s.comps;
}
async function comp(id, force) { const s = st(); if (!s.comp[id] || force) s.comp[id] = await C().api.colGet('lehiaketak', id); return s.comp[id]; }
async function idx(id, force) { const s = st(); if (!s.idx[id] || force) s.idx[id] = (await C().api.colGet(`lehiaketak/${id}/datos`, 'idx')) || { nad: {}, clubs: {} }; return s.idx[id]; }
async function prueba(id, pid, force) { const s = st(); const k = id + '|' + pid; if (!s.pr[k] || force) s.pr[k] = (await C().api.colGet(`lehiaketak/${id}/pruebak`, String(pid))) || { ent: [], heats: [], res: [] }; return s.pr[k]; }
async function seguir() {
  const s = st();
  if (!s.seg) {   // v27.9: rellenar lo que falte (si solo se ha seguido a un nadador, no existe la lista de clubes, etc.)
    const d = (await C().api.colGet('lehSeguir', C().S.user.uid).catch(() => null)) || {};
    s.seg = { ...d, sw: d.sw || [], swNom: d.swNom || {}, cl: d.cl || [], clNom: d.clNom || {}, avisos: { serie: true, res: true, rec: true, ...(d.avisos || {}) }, goals: d.goals || {}, tags: d.tags || [] };
  }
  return s.seg;
}
async function guardarSeguir(d) { const s = st(); Object.assign(s.seg, d); await C().api.colSet('lehSeguir', C().S.user.uid, d); }
async function records() { const s = st(); if (!s.rec) s.rec = ((await C().api.getRecords().catch(() => null)) || {}).lista || []; if (!s.gip) s.gip = ((await C().api.colGet('config', 'lkClubesGip').catch(() => null)) || {}).c || {}; return s.rec; }
const notaId = (cid, pid, k) => `${C().S.user.uid}_${cid}_${pid}_${k}`.slice(0, 700);
async function misNotas(force) { const s = st(); if (!s.notas || force) { const l = await C().api.colList('misNotas', [['uid', '==', C().S.user.uid]], null, 2000).catch(() => []); s.notas = Object.fromEntries(l.map((n) => [n.id, n])); } return s.notas; }

const nomDe = (I, k) => { const n = I.nad?.[k]; if (!n) return k.startsWith('r_') ? (I.clubs?.[k.split('_')[1]]?.[0] || k) : k; return n[1] ? `${n[0]} ${n[1]}` : n[0]; };
const clubDe = (I, k) => { const n = I.nad?.[k]; const code = n ? n[3] : k.split('_')[1]; return { code, name: I.clubs?.[code]?.[0] || code || '' }; };
const yobDe = (I, k) => I.nad?.[k]?.[2] || '';

// v27.4: solo cuentan como récord o mejor marca de Gipuzkoa los clubes de Gipuzkoa y la nacionalidad española.
// El club se reconoce por el nombre; el personal puede corregirlo (config/lkClubesGip, por código de club del LENEX).
const GIP_ALIAS = ['alonamendi', 'alona mendi', 'atletico san sebastian', 'atletico ss', 'bergara', 'buruntzaldea', 'bidasoa', 'fortuna', 'easwim', 'eibar igerixan', 'hernani', 'igartza', 'izarraitz', 'kairoscore', 'konporta', 'legazpi', 'ordizia', 'sp3', 'pol swim', 'polswim', 'taosa', 'tolosaldea', 'urbat', 'urgara', 'waterpolo donostia', 'wp donostia', 'urpolozaleak', 'zarautz', 'zubi aurre', 'zubiaurre'];
const normN = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const gipAuto = (I, code) => { const c = I.clubs?.[code]; if (c?.[2] && c[2] !== 'ESP') return false; const n = ` ${normN(c?.[0] || code)} `; return GIP_ALIAS.some((a) => n.includes(` ${a} `)); };
const gipClub = (I, code) => { const ov = st().gip?.[code]; return ov != null ? !!ov : gipAuto(I, code); };
const elegible = (I, k) => { if (!gipClub(I, clubDe(I, k).code)) return false; if (k.startsWith('r_')) return true; const nat = I.nad?.[k]?.[5]; return !nat || nat === 'ESP'; };

/** récord / mejor marca de Gipuzkoa (base de récords de la app) */
function recordDe(R, cp, p, I, k, t) {
  if (!t || !R.length || !elegible(I, k)) return null;
  const yob = Number(yobDe(I, k)); const age = yob ? Number(String(cp.fecha).slice(0, 4)) - yob : 0;
  const ev = evCode(p); const sx = p.sx || 'M'; const pool = String(cp.piscina || 25);
  const rt = (a) => { const r = R.find((x) => x.pool === pool && x.sex === sx && x.ev === ev && x.age === a); return r ? parseT(String(r.t).replace(/^(\d+)\.(\d{2})\.(\d{2})$/, '$1:$2.$3')) : null; };
  const abs = rt('ABS'); if (abs && t < abs) return { k: 'rec', ant: abs };
  if (age >= 13 && age <= 17) { const m = rt(String(age)); if (m && t < m) return { k: 'mm', ant: m }; }
  return null;
}
// Firestore no admite listas dentro de listas: series como [{ c: [...] }] y pruebas de cada nadador/a como texto «1,2,3F»
const heatsDe = (d) => (d?.heats || []).map((h) => (Array.isArray(h) ? h : h?.c || []));
const pidsDe = (n) => (typeof n?.[4] === 'string' ? n[4].split(',').filter(Boolean) : (n?.[4] || []).map(String));
const ordenRes = (res) => [...(res || [])].filter((r) => r.t || r.st).sort((a, b) => (a.st ? 1 : 0) - (b.st ? 1 : 0) || (a.t || 9e9) - (b.t || 9e9));

// =====================================================================
//  ENTRADA
// =====================================================================
export async function viewLehiaketak(view, alive, extra) {
  const c = C(); if (!c.S.user) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  const p = String(extra || '').split('/').filter(Boolean).map(decodeURIComponent);
  view.innerHTML = loading();
  try {
    if (!p[0]) return await vHome(view, alive, 'comp');
    if (['nireak', 'markak', 'ezarpenak'].includes(p[0])) return await vHome(view, alive, p[0], p[1]);
    if (p[0] === 'igo') { if (!dir()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; } return await vIgo(view, alive); }   // v27 (ítem 111)
    if (p[0] === 'kudeatu') { if (!dir()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; } return p[1] ? await vEditar(view, alive, p[1] === 'berria' ? null : p[1]) : await vKudeatu(view, alive); }
    const id = p[0]; const cp = await comp(id); if (!alive()) return;
    if (!cp) { view.innerHTML = back(H()) + notice(tx('Ez da txapelketa aurkitu.', 'No se ha encontrado la competición.')); return; }
    const I = await idx(id); if (!alive()) return;
    switch (p[1]) {
      case undefined: return vComp(view, alive, cp, I);
      case 'pruebak': return vPruebas(view, cp, p[2] || 'est');
      case 'p': return await vPrueba(view, alive, cp, I, p[2], p[3]);
      case 'r': return await vResultado(view, alive, cp, I, p[2], p[3]);
      case 'n': return p[2] ? await vNadador(view, alive, cp, I, p[2]) : vNadadores(view, cp, I);
      case 'k': return p[2] ? await vClub(view, alive, cp, I, p[2]) : vClubes(view, cp, I);
      case 'domina': return await vMedallero(view, alive, cp, I);
      case 'rec': return await vRecords(view, alive, cp, I);
      case 'hob': return await vMejoras(view, alive, cp, I, p[2] || 'top');   // v27.13
      default: view.innerHTML = back(H(id)) + notice('?');
    }
  } catch (e) { console.error(e); toastErr(e); view.innerHTML = notice(esc(e.message || String(e)) + (dir() ? `<pre class="fine" style="white-space:pre-wrap;font-size:11px">${esc(location.hash)}\n${esc(String(e.stack || '').split('\n').slice(0, 6).join('\n').replace(/https?:\/\/[^/]+\//g, ''))}</pre>` : '')); }   // v27.8: detalle técnico para localizar errores (solo gestión)
}

const tabsTop = (on) => `<div class="seg lk-seg">${[['comp', '🏊', tx('Lehiaketak', 'Competiciones'), ''], ['nireak', '♥', tx('Nireak', 'Mis nadadores'), 'nireak'], ['markak', '📈', tx('Nire markak', 'Mis marcas'), 'markak'], ['ezarpenak', '⚙️', tx('Ezarpenak', 'Ajustes'), 'ezarpenak']]
  .map(([k, i, l, x]) => `<a class="${on === k ? 'on' : ''}" href="${H(x)}">${i} ${esc(l)}</a>`).join('')}</div>`;

async function vHome(view, alive, tab, sub) {
  const c = C();
  const top = c.header('nat-lehiaketak') + tabsTop(tab);
  if (tab === 'nireak') { view.innerHTML = top + loading(); return vNireak(view, alive, top); }
  if (tab === 'markak') { view.innerHTML = top + loading(); return vMarkak(view, alive, top, sub); }
  if (tab === 'ezarpenak') { view.innerHTML = top + loading(); return vAjustes(view, alive, top); }
  const l = await comps(true); if (!alive()) return;
  const row = (cp) => { const e = estado(cp); return `<a class="card mi-row" href="${H(cp.id)}"><span class="mi-ic">${e === 'live' ? '🔴' : e === 'prox' ? '📅' : '🏅'}</span><span class="mi-t"><strong>${esc(cName(cp))}</strong><small>${dmy(cp.fecha)}${cp.fechaFin && cp.fechaFin !== cp.fecha ? ' – ' + dmy(cp.fechaFin) : ''} · ${esc(cp.lugar || '')} · ${cp.piscina || 25} m${cp.pub === false ? ' · 🙈 ' + tx('ezkutuan', 'oculta') : ''}</small></span><span class="mi-go">›</span></a>`; };
  const g = (k, t) => { const x = l.filter((cp) => estado(cp) === k); if (k === 'prox') x.reverse(); return x.length ? `<h2 class="lk-grp">${t}</h2>${x.map(row).join('')}` : ''; };
  view.innerHTML = top + `<p class="muted">${tx('Federazioaren txapelketak: izen-emateak, serieak eta emaitzak zuzenean. Sakatu bat.', 'Las competiciones de la federación: inscripciones, series y resultados en directo. Toca una.')}</p>`
    + (dir() ? `<a class="card mi-row lk-up-card" href="${H('igo')}"><span class="mi-ic">⬆️</span><span class="mi-t"><strong>${tx('Emaitzak igo (LENEX)', 'Subir resultados (LENEX)')}</strong><small>${tx('Meet Manager-etik esportatutako fitxategia', 'El archivo exportado de Meet Manager')}</small></span><span class="mi-go">›</span></a>` : '')
    + (dir() ? `<a class="card mi-row" href="${H('kudeatu')}"><span class="mi-ic">⚙️</span><span class="mi-t"><strong>${tx('Txapelketak kudeatu', 'Gestionar competiciones')}</strong><small>${tx('LENEX igo, zuzeneko irakurketa…', 'Subir LENEX, lectura en directo…')}</small></span><span class="mi-go">›</span></a>` : '')
    + (l.length ? g('live', tx('🔴 Zuzenean', '🔴 En directo')) + g('prox', tx('Hurrengoak', 'Próximas')) + g('fin', tx('Amaituak', 'Terminadas')) : notice(tx('Oraindik ez dago txapelketarik.', 'Todavía no hay competiciones.')));
}

// =====================================================================
//  COMPETICIÓN
// =====================================================================
function vComp(view, alive, cp, I) {
  const e = estado(cp); const P = cp.pruebas || []; const ah = cp.ahora; const pa = ah && P.find((x) => String(x.id) === String(ah.pid));
  const sig = pa ? P[P.indexOf(pa) + 1] : null;
  const pdf = cp.carpeta ? `https://gif.eus/resultados/${encodeURIComponent(cp.carpeta)}/` : '';
  view.innerHTML = back(H()) + `<div class="lk-hero"><small>${dmy(cp.fecha)} · ${cp.piscina || 25} m · ${esc(cp.lugar || '')}</small><b>${esc(cName(cp))}</b>
      <small>${cp.actualizado ? tx('Azken eguneraketa', 'Última actualización') + ' ' + new Date(cp.actualizado).toLocaleTimeString(L() === 'es' ? 'es-ES' : 'eu-ES', { hour: '2-digit', minute: '2-digit' }) : ''}${e === 'live' && cp.lectura ? ' · ' + tx('minuturo eguneratzen da', 'se actualiza cada minuto') : ''}</small>
      <button class="lk-refresh" data-refresh aria-label="↻">↻</button></div>
    ${pa && e === 'live' ? `<a class="lk-live" href="${H(cp.id + '/p/' + pa.id)}"><span class="dot"></span><span><b>${tx('Orain', 'Ahora')}: ${esc(pName(pa))}${ah.h ? ' · ' + tx('Seriea', 'Serie') + ' ' + ah.h : ''}</b>${sig ? `<small>${tx('Hurrengoa', 'Siguiente')}: ${esc(pName(sig))}${sig.hora ? ' · ' + sig.hora : ''}</small>` : ''}</span></a>` : ''}
    <div class="lk-kpis"><a href="${H(cp.id + '/pruebak')}"><b>${P.length}</b><small>${tx('Probak', 'Pruebas')}</small></a><a href="${H(cp.id + '/n')}"><b>${Object.keys(I.nad || {}).filter((k) => !k.startsWith('r_')).length}</b><small>${tx('Igerilariak', 'Nadadores')}</small></a><a href="${H(cp.id + '/k')}"><b>${Object.keys(I.clubs || {}).length}</b><small>${tx('Klubak', 'Clubes')}</small></a></div>
    <a class="card mi-row" href="${H(cp.id + '/pruebak')}"><span class="mi-ic">🏊</span><span class="mi-t"><strong>${tx('Probak eta ordutegia', 'Pruebas y horario')}</strong><small>${tx('Estiloka edo saioka', 'Por estilo o por sesión')}</small></span><span class="mi-go">›</span></a>
    <a class="card mi-row" href="${H(cp.id + '/domina')}"><span class="mi-ic">🏅</span><span class="mi-t"><strong>${tx('Klubetako domina-taula', 'Medallero por clubes')}</strong><small>${tx('Emaitzekin kalkulatzen da', 'Se calcula con los resultados')}</small></span><span class="mi-go">›</span></a>
    <a class="card mi-row" href="${H(cp.id + '/hob')}"><span class="mi-ic">📈</span><span class="mi-t"><strong>${tx('Izen-ematearekiko hobekuntzak', 'Mejoras sobre la inscripción')}</strong><small>${tx('Hobekuntza onenak, klubka, probaka eta irabazitako postuak', 'Top mejoras, por club, por prueba y puestos ganados')}</small></span><span class="mi-go">›</span></a>
    <a class="card mi-row" href="${H(cp.id + '/rec')}"><span class="mi-ic">⭐</span><span class="mi-t"><strong>${tx('Gipuzkoako errekorrak eta marka onenak', 'Récords y mejores marcas de Gipuzkoa')}</strong><small>${tx('Txapelketa honetan', 'En esta competición')}</small></span><span class="mi-go">›</span></a>
    ${pdf ? `<a class="card mi-row" href="${pdf}" target="_blank" rel="noopener"><span class="mi-ic">📄</span><span class="mi-t"><strong>${tx('PDF ofizialak', 'PDF oficiales')}</strong><small>${tx('Izen-emateak, irteerak, emaitzak (Meet Manager)', 'Inscripciones, salidas, resultados (Meet Manager)')}</small></span><span class="mi-go">↗</span></a>` : ''}
    ${dir() ? `<p><a class="btn secondary small" href="${H('kudeatu/' + cp.id)}">⚙️ ${tx('Kudeatu', 'Gestionar')}</a></p>` : ''}
    ${!P.length ? notice(tx('Federazioak oraindik ez du izen-emateen LENEX fitxategia igo.', 'La federación aún no ha subido el LENEX de inscripciones.')) : ''}`;
  view.querySelector('[data-refresh]').onclick = async () => { const s = st(); delete s.comp[cp.id]; delete s.idx[cp.id]; Object.keys(s.pr).forEach((k) => k.startsWith(cp.id + '|') && delete s.pr[k]); C().render(); };
}

function vPruebas(view, cp, mode) {
  const P = cp.pruebas || [];
  const ic = (p) => (p.est === 'ofi' || p.est === 'res' ? '✅' : p.est === 'live' ? '🔴' : '⏳');
  const row = (p) => `<a class="card mi-row" href="${H(cp.id + '/p/' + p.id)}"><span class="mi-ic">${ic(p)}</span><span class="mi-t"><strong>${esc(pName(p))}</strong><small>${p.hora || ''}${p.hora ? ' · ' : ''}${p.nh || 0} ${tx('serie', 'series')} · ${p.ne || 0} ${tx('izen-emate', 'inscritos')}</small></span><span class="mi-go">›</span></a>`;
  const tabs = `<div class="seg"><a class="${mode === 'est' ? 'on' : ''}" href="${H(cp.id + '/pruebak/est')}">${tx('Probak', 'Pruebas')}</a><a class="${mode === 'hor' ? 'on' : ''}" href="${H(cp.id + '/pruebak/hor')}">${tx('Ordutegia', 'Horario')}</a></div>`;
  let body = '';
  if (mode === 'hor') {
    (cp.sesiones || [{ n: 1 }]).forEach((s) => { const l = P.filter((p) => (p.ses || 1) === s.n); if (l.length) body += `<h2 class="lk-grp">${s.n}. ${tx('saioa', 'sesión')}${s.fecha ? ' · ' + dmy(s.fecha) : ''}${s.hora ? ' · ' + s.hora : ''}</h2>` + l.map(row).join(''); });
  } else {
    const by = {}; P.forEach((p) => { const k = `${lab(SX[p.sx] || ['', ''])} – ${lab(ST[p.s] || [p.s, p.s])}`; (by[k] ||= []).push(p); });
    body = Object.entries(by).map(([k, l]) => `<h2 class="lk-grp">${esc(k)}</h2>${l.map(row).join('')}`).join('');
  }
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">${tx('Probak', 'Pruebas')}</h1>` + tabs + (body || notice(tx('Probarik ez.', 'Sin pruebas.')));
}

async function vPrueba(view, alive, cp, I, pid, tabQ) {
  const p = (cp.pruebas || []).find((x) => String(x.id) === String(pid)); if (!p) { view.innerHTML = back(H(cp.id + '/pruebak')) + notice('?'); return; }
  const [d, R, seg] = await Promise.all([prueba(cp.id, pid), records(), seguir()]); if (!alive()) return;
  const notas = await misNotas(); if (!alive()) return;
  const res = ordenRes(d.res); const tab = tabQ || (res.length ? 'res' : 'ser');
  const fav = (k) => (seg.sw.includes(k) ? ' <span class="lk-fav">♥</span>' : '');
  const seedOf = (k) => seedDe(cp, d, k)?.t;
  const entL = (d.ent || []).length ? d.ent : (d.res || []).filter((x) => x.e).map((x) => ({ k: x.k, t: x.e }));   // v27.13: con un LENEX de resultados, las inscripciones salen de cada resultado
  let body = '';
  if (tab === 'ins') body = entL.slice().sort((a, b) => (a.t || 9e9) - (b.t || 9e9)).map((x, i) => `<a class="lk-res" href="${H(cp.id + '/n/' + x.k)}"><span class="pl">${i + 1}</span><span class="tx"><b>${esc(nomDe(I, x.k))}${fav(x.k)}</b><small>${esc(clubDe(I, x.k).name)}${yobDe(I, x.k) ? ' · ' + yobDe(I, x.k) : ''}</small></span><span class="lkt">${fmt(x.t)}<small>${tx('egiaztatua', 'acreditada')}</small></span></a>`).join('') || notice(tx('Izen-ematerik ez.', 'Sin inscripciones.'));
  if (tab === 'ser') body = heatsDe(d).map((h, hi) => `<h2 class="lk-grp">${tx('Seriea', 'Serie')} ${hi + 1}/${heatsDe(d).length}${cp.ahora && String(cp.ahora.pid) === String(pid) && cp.ahora.h === hi + 1 ? ' · 🔴 ' + tx('orain', 'ahora') : ''}</h2>` + [...h].sort((a, b) => a.l - b.l).map((x) => { const r = (d.res || []).find((y) => y.k === x.k); return `<div class="lk-lane"><span class="ln">${x.l}</span><span class="tx"><b>${esc(nomDe(I, x.k))}${fav(x.k)}</b><small>${esc(clubDe(I, x.k).name)}</small></span><span class="lkt">${r?.t ? fmt(r.t) : r?.st ? esc(r.st) : fmt(seedOf(x.k))}</span></div>`; }).join('')).join('') || notice(tx('Serierik ez oraindik.', 'Todavía no hay series.'));
  if (tab === 'res') {
    if (!res.length) body = notice(tx('Oraindik ez dago emaitzarik.', 'Todavía no hay resultados.'));
    else {
      const grupos = [['Open', res]];
      (d.ag || []).forEach((g) => { const yr = Number(String(cp.fecha).slice(0, 4)); const l = res.filter((r) => { const y = Number(yobDe(I, r.k)); if (!y) return false; const a = yr - y; return (g.min < 0 || a >= g.min) && (g.max < 0 || a <= g.max); }); if (l.length && l.length !== res.length) grupos.push([g.n || `${g.min}-${g.max}`, l]); });
      body = (d.est === 'ofi' ? `<div class="lk-off">✓ ${tx('Emaitza ofizialak', 'Resultados oficiales')}</div>` : `<div class="lk-off prov">${tx('Behin-behinekoak', 'Provisionales')}</div>`)
        + grupos.map(([g, l]) => `<h2 class="lk-grp">${esc(g)}</h2>` + l.map((r, i) => resRow(cp, p, I, R, r, r.st ? '—' : i + 1, seedDe(cp, d, r.k), fav(r.k), notas)).join('')).join('');
    }
  }
  view.innerHTML = back(H(cp.id + '/pruebak')) + `<div class="lk-evh"><b>${esc(pName(p))}</b><small>${p.hora || ''}</small></div>
    <div class="seg">${[['ins', tx('Izen-emateak', 'Inscripciones')], ['ser', tx('Serieak', 'Series')], ['res', tx('Emaitzak', 'Resultados')]].map(([k, l]) => `<a class="${tab === k ? 'on' : ''}" href="${H(cp.id + '/p/' + pid + '/' + k)}">${l}</a>`).join('')}</div>` + body;
}
function resRow(cp, p, I, R, r, pos, sd, favH, notas) { const rc = recordDe(R, cp, p, I, r.k, r.t); const n = notas?.[notaId(cp.id, p.id, r.k)];
  return `<a class="lk-res" href="${H(cp.id + '/r/' + p.id + '/' + r.k)}"><span class="pl ${pos <= 3 ? 'm' + pos : ''}">${pos}</span><span class="tx"><b>${esc(nomDe(I, r.k))}${favH}${rc ? `<span class="lk-b ${rc.k}">${rc.k === 'rec' ? tx('GIP ERREKORRA', 'RÉCORD GIP') : tx('GIP MARKA ONENA', 'MEJOR MARCA GIP')}</span>` : ''}</b><small>${esc(clubDe(I, r.k).code)}${yobDe(I, r.k) ? ' · ' + yobDe(I, r.k) : ''}${r.pts ? ' · ' + r.pts + ' pt' : ''}${sd ? ` · ${tx('izen-em.', 'inscr.')} ${fmt(sd.t)}` : ''}${r.q ? ` <span class="lk-b q">${esc(r.q)}</span>` : ''}</small>${n ? notaMini(n) : ''}</span><span class="lkt">${r.st ? esc(r.st) : fmt(r.t)}${chipIns(r, sd)}</span></a>`;
}
const notaMini = (n) => `<span class="lk-mini">${n.f ? FACES[n.f - 1] : '📝'} ${esc((n.tags || []).join(' · '))}${n.video ? ' · 🎬' : ''}${n.txt ? ' · ' + esc(String(n.txt).slice(0, 40)) : ''}</span>`;

// ---------- ficha de un resultado + notas privadas ----------
async function vResultado(view, alive, cp, I, pid, k) {
  const p = (cp.pruebas || []).find((x) => String(x.id) === String(pid)); if (!p) { view.innerHTML = notice('?'); return; }
  const [d, R, seg, notas] = await Promise.all([prueba(cp.id, pid), records(), seguir(), misNotas()]); if (!alive()) return;
  const res = ordenRes(d.res); const r = res.find((x) => x.k === k); if (!r) { view.innerHTML = back(H(cp.id + '/p/' + pid)) + notice(tx('Emaitzarik ez.', 'Sin resultado.')); return; }
  const pos = r.st ? '—' : res.filter((x) => !x.st).indexOf(r) + 1; const sd = seedDe(cp, d, k); const seed = sd?.t; const pI = puestoIns(d, k);
  const ds = r.t && seed && sd.ok ? r.t - seed : null; const d1 = r.t && res[0]?.t ? r.t - res[0].t : null; const rc = recordDe(R, cp, p, I, k, r.t);
  const prev = await marcaAnterior(cp, p, k).catch(() => null); if (!alive()) return;
  const sp = r.sp || []; const tot = p.d * (p.rc || 1); const laps = sp.map((v, i) => [Math.round((i + 1) * tot / sp.length), v, i ? v - sp[i - 1] : v]);
  const mx = Math.max(1, ...laps.map((x) => x[2]));
  const prevSp = prev?.sp?.length === sp.length ? prev.sp : null;
  const nid = notaId(cp.id, pid, k); const n = notas[nid] || {};
  const tags = [...TAGS0.map(lab), ...(seg.tags || [])];
  const club = clubDe(I, k); const relevo = k.startsWith('r_');
  view.innerHTML = back(H(cp.id + '/p/' + pid)) + `<div class="lk-sw"><span class="av">${esc(relevo ? '🛡️' : ini(nomDe(I, k)))}</span><span class="tx"><b>${esc(nomDe(I, k))}</b><small>${esc(club.name)}${yobDe(I, k) ? ' · ' + yobDe(I, k) : ''}</small></span>${relevo ? '' : `<button class="lk-follow ${seg.sw.includes(k) ? 'on' : ''}" data-fav>${seg.sw.includes(k) ? '♥ ' + tx('Jarraitzen', 'Siguiendo') : '♡ ' + tx('Jarraitu', 'Seguir')}</button>`}</div>
    <div class="lk-evh"><b>${esc(pName(p))}</b><small>${esc(cName(cp))}</small></div>
    ${rc ? `<div class="lk-recbox">⭐ ${rc.k === 'rec' ? tx('Gipuzkoako errekor berria!', '¡Nuevo récord de Gipuzkoa!') : tx('Gipuzkoako marka onen berria!', '¡Nueva mejor marca de Gipuzkoa!')} ${tx('Aurrekoa', 'Anterior')}: ${fmt(rc.ant)} <small>(${tx('homologatzeko', 'pendiente de homologar')})</small></div>` : ''}
    ${seed && r.t ? `<div class="lk-ins"><div class="cmp"><div><small>${tx('Izen-ematea', 'Inscripción')}${sd.ok ? '' : ` (${sd.c === 'LCM' ? 50 : 25} m)`}</small><b>${fmt(seed)}</b></div><div><small>${tx('Azken denbora', 'Tiempo final')}</small><b>${fmt(r.t)}</b></div></div>
      ${ds == null ? `<p class="fine">${tx('Izen-ematea beste igerileku batekoa da: ezin da zuzenean alderatu.', 'La inscripción es de otra piscina: no se puede comparar directamente.')}</p>` : `<div class="big ${ds > 0.004 ? 'up' : ds < -0.004 ? 'dn' : 'eq'}"><b>${Math.abs(ds) < 0.005 ? '= ' + tx('izen-ematea', 'inscripción') : (ds < 0 ? '−' : '+') + Math.abs(ds).toFixed(2) + ' s'}</b><small>${ds < -0.004 ? tx('izen-ematearekiko hobekuntza', 'mejora sobre la inscripción') : ds > 0.004 ? tx('izen-ematea baino okerrago', 'peor que la inscripción') : ''}${Math.abs(ds) >= 0.005 ? ` · ${n1(pctD(r.t, seed))} %` : ''}${pI && pos !== '—' && pI !== pos ? ` · ${tx('postua', 'puesto')} ${pI}.º → ${pos}.º` : ''}</small></div>`}</div>` : ''}
    <div class="lk-det"><div><span>${tx('Postua', 'Puesto')}</span><b>${pos}${pos !== '—' ? '.' : ''}</b></div><div><span><b>${tx('Marka', 'Marca')}</b></span><b class="big">${r.st ? esc(r.st) : fmt(r.t)}</b></div>
      <div><span>${tx('1.arekiko aldea', 'Diferencia con el 1.º')}</span><b>${pos === 1 || d1 == null ? '—' : '+' + d1.toFixed(2)}</b></div>
      ${pI && pos !== '—' ? `<div><span>${tx('Izen-ematearen araberako postua', 'Puesto según inscripción')}</span><b>${pI}.${pI - pos ? ` <span class="${pI > pos ? 'dn' : 'up'}">(${pI > pos ? '+' : '−'}${Math.abs(pI - pos)})</span>` : ''}</b></div>` : ''}
      ${r.pts ? `<div><span>${tx('AQUA puntuak', 'Puntos AQUA')}</span><b>${r.pts}</b></div>` : ''}
      ${r.h ? `<div><span>${tx('Seriea / kalea', 'Serie / calle')}</span><b>${r.h} / ${r.l || '—'}</b></div>` : ''}</div>
    ${laps.length ? `<div class="lk-det pad"><b>${tx('Partzialak', 'Parciales')}</b><div class="lk-splits">${laps.map(([m, acc, lap], i) => { const dp = prevSp ? acc - prevSp[i] : null; return `<span>${m} m</span><span class="bar"><i style="width:${Math.round(100 * lap / mx)}%"></i></span><span>${fmt(acc)} <small>(${fmt(lap)})</small>${dp != null ? ` <small class="${dp > 0 ? 'up' : 'dn'}">${dp > 0 ? '+' : ''}${dp.toFixed(2)}</small>` : ''}</span>`; }).join('')}</div>${prevSp ? `<small class="muted">${tx('Berdez/gorriz: aurreko markarekin alderatuta', 'En verde/rojo: comparado con su marca anterior')} (${esc(prev.compNom)}, ${dmy(prev.fecha)} · ${fmt(prev.t)})</small>` : ''}</div>` : ''}
    ${relevo ? '' : `<div class="lk-note"><h3>📝 ${tx('Proba honetako nire oharrak', 'Mis notas de esta prueba')}</h3><div class="priv">🔒 ${tx('Zuk bakarrik ikusten dituzu. Ez dira inorekin partekatzen.', 'Solo las ves tú. No se comparten con nadie.')}</div>
      <b class="sm">${tx('Zer sentsazio?', '¿Qué sensaciones?')}</b><div class="lk-faces">${FACES.map((f, i) => `<button type="button" class="${n.f === i + 1 ? 'on' : ''}" data-face="${i + 1}">${f}<small>${[tx('Oso gaizki', 'Muy mal'), tx('Gaizki', 'Mal'), 'Normal', tx('Ondo', 'Bien'), tx('Bikain', 'Genial')][i]}</small></button>`).join('')}</div>
      <div class="chips-row">${tags.map((t) => `<button type="button" class="chip ${(n.tags || []).includes(t) ? 'on' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}<button type="button" class="chip" data-newtag>＋</button></div>
      <textarea id="lk-txt" maxlength="3000" placeholder="${tx('Nola joan da, zer aldatuko zenuke hurrengorako…', 'Cómo ha ido, qué cambiarías para la próxima…')}">${esc(n.txt || '')}</textarea>
      <div id="lk-vid">${n.video ? `<div class="lk-vidrow"><button type="button" class="btn secondary small" data-vplay>▶ ${tx('Probaren bideoa', 'Vídeo de la prueba')}</button><button type="button" class="link danger-link" data-vdel>✕ ${tx('Ezabatu bideoa', 'Borrar vídeo')}</button></div>` : `<label class="btn secondary small lk-up">🎬 ${tx('Bideoa gehitu (gehienez min 1)', 'Añadir vídeo (máx. 1 min)')}<input type="file" accept="video/*" style="display:none" data-vfile></label>`}</div>
      ${C().hasRole('ctgn') ? `<label class="lk-share"><input type="checkbox" id="lk-comp" ${n.comparte ? 'checked' : ''}> 👩‍🏫 ${tx('Nire entrenatzailearekin partekatu (GITZ)', 'Compartir con mi entrenador/a (CTGN)')}</label><div class="priv">${tx('Nahi duzunean utz diezaiokezu partekatzeari.', 'Puedes dejar de compartirla cuando quieras.')}</div>` : ''}
      ${(n.resp || []).map((x) => `<div class="lk-resp"><b>👩‍🏫 ${esc(x.nom || '')}</b> <small>${x.ts ? dmy(new Date(x.ts).toISOString().slice(0, 10)) : ''}</small><p>${esc(x.txt)}</p></div>`).join('')}
      <button class="btn" data-save>${tx('Oharrak gorde', 'Guardar notas')}</button>${n.id ? ` <button class="link danger-link" data-ndel>🗑️ ${tx('Oharrak ezabatu', 'Borrar notas')}</button>` : ''}</div>`}
    ${relevo || r.st ? '' : `<button class="btn secondary" data-share>↗ ${tx('Emaitza partekatu (oharrik gabe)', 'Compartir el resultado (sin las notas)')}</button>`}`;
  const st0 = { f: n.f || 0, tags: [...(n.tags || [])] };
  const q = (s) => view.querySelector(s);
  q('[data-fav]')?.addEventListener('click', () => toggleFav(k, nomDe(I, k)));
  view.querySelectorAll('[data-face]').forEach((b) => (b.onclick = () => { st0.f = st0.f === +b.dataset.face ? 0 : +b.dataset.face; view.querySelectorAll('[data-face]').forEach((x) => x.classList.toggle('on', +x.dataset.face === st0.f)); }));
  view.querySelectorAll('[data-tag]').forEach((b) => (b.onclick = () => { const t = b.dataset.tag; st0.tags = st0.tags.includes(t) ? st0.tags.filter((x) => x !== t) : [...st0.tags, t]; b.classList.toggle('on'); }));
  q('[data-newtag]')?.addEventListener('click', async () => { const t = (prompt(tx('Etiketa berria', 'Etiqueta nueva')) || '').trim().slice(0, 30); if (!t) return; await guardarSeguir({ tags: [...new Set([...(seg.tags || []), t])] }); C().render(); });
  // v27: compartir con el equipo técnico CTGN (solo si la persona lo marca)
  const compartir = () => { const el = q('#lk-comp'); if (!el) return {}; const on = el.checked; const pr = C().S.profile || {};
    return { comparte: on, autorNom: `${pr.nombre || ''} ${pr.apellidos || ''}`.trim(), ...(on && !n.comparte ? { avisoTec: true } : {}) }; };
  const base = () => ({ uid: C().S.user.uid, comp: cp.id, compNom: cName(cp), fecha: cp.fecha, p: String(pid), pNom: pName(p), ev: evCode(p), pool: cp.piscina || 25, k, nom: nomDe(I, k), t: r.t || null });
  q('[data-save]')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { const dd = { ...base(), f: st0.f, tags: st0.tags, txt: q('#lk-txt').value.trim().slice(0, 3000), ...compartir() }; await C().api.colSet('misNotas', nid, dd); notas[nid] = { ...(notas[nid] || {}), id: nid, ...dd }; C().toast(tx('Oharrak gordeta. «Nire markak» atalean ere ikusiko dituzu.', 'Notas guardadas. Las verás también en «Mis marcas».'), 'ok'); C().render(); }
    catch (err) { toastErr(err); e.target.disabled = false; }
  });
  q('[data-ndel]')?.addEventListener('click', async () => {
    if (!(await confirmSheet({ titulo: tx('Ohar hauek ezabatu?', '¿Borrar estas notas?'), borra: [tx('Sentsazioak, etiketak, testua eta bideoa', 'Sensaciones, etiquetas, texto y vídeo')], conserva: [tx('Emaitza', 'El resultado')] }))) return;
    try { if (n.video) await C().api.callScript('notas', { op: 'borrarVideo', fileId: n.video.id }).catch(() => {}); await C().api.colDel('misNotas', nid); delete notas[nid]; C().render(); } catch (err) { toastErr(err); }
  });
  q('[data-vfile]')?.addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return; const box = q('#lk-vid');
    try {
      box.innerHTML = `<p class="muted">⏳ ${tx('Bideoa prestatzen (minutu bat har dezake)…', 'Preparando el vídeo (puede tardar un minuto)…')}</p>`;
      const small = await videoPequeno(f);
      const file = await prepareFile(small);
      box.innerHTML = `<p class="muted">⏳ ${tx('Igotzen…', 'Subiendo…')}</p>`;
      const up = await upload(file, { tipo: 'nota' });
      const dd = { ...base(), f: st0.f, tags: st0.tags, txt: q('#lk-txt')?.value.trim().slice(0, 3000) || '', video: up, ...compartir() };
      await C().api.colSet('misNotas', nid, dd); notas[nid] = { ...(notas[nid] || {}), id: nid, ...dd };
      C().toast(tx('Bideoa pribatuan gordeta.', 'Vídeo guardado en privado.'), 'ok'); C().render();
    } catch (err) { toastErr(err); C().render(); }
  });
  q('[data-vplay]')?.addEventListener('click', () => openPrivate(n.video.id, { col: 'misNotas', id: nid }, n.video.nombre));
  q('[data-vdel]')?.addEventListener('click', async () => {
    if (!(await confirmSheet({ titulo: tx('Bideoa ezabatu?', '¿Borrar el vídeo?'), borra: [tx('Bideoa', 'El vídeo')], conserva: [tx('Gainerako oharrak', 'El resto de notas')] }))) return;
    try { await C().api.callScript('notas', { op: 'borrarVideo', fileId: n.video.id }).catch(() => {}); await C().api.colSet('misNotas', nid, { video: null }); notas[nid].video = null; C().render(); } catch (err) { toastErr(err); }
  });
  q('[data-share]')?.addEventListener('click', () => tarjeta(cp, p, I, r, pos, rc));
}

/** marca anterior de ese nadador/a en la misma prueba (otra competición de la app) */
async function marcaAnterior(cp, p, k) {
  const h = await historial(k); const ev = evCode(p);
  return h.filter((x) => x.ev === ev && x.pool === (cp.piscina || 25) && x.fecha < cp.fecha && x.t).sort((a, b) => b.fecha.localeCompare(a.fecha))[0] || null;
}
/** todas las marcas de un nadador/a en la app: lehNad/{k} → pruebas */
async function historial(k) {
  const s = st(); if (s.hist[k]) return s.hist[k];
  const nd = await C().api.colGet('lehNad', k).catch(() => null); const out = [];
  const l = await comps();
  for (const ref of (nd?.c || [])) {
    const [cid, pid] = ref.split('|'); const cp = l.find((x) => x.id === cid) || await comp(cid); if (!cp) continue;
    const p = (cp.pruebas || []).find((x) => String(x.id) === pid); if (!p) continue;
    const d = await prueba(cid, pid).catch(() => null); const r = d?.res?.find((x) => x.k === k);
    if (r?.t) out.push({ comp: cid, compNom: cName(cp), fecha: cp.fecha, pid, pNom: pName(p), ev: evCode(p), evNom: pShort(p), pool: cp.piscina || 25, t: r.t, sp: r.sp || [], seed: (() => { const z = seedDe(cp, d, k); return z && z.ok ? z.t : null; })(), pos: ordenRes(d.res).filter((x) => !x.st).indexOf(r) + 1 });
  }
  s.hist[k] = out.sort((a, b) => a.fecha.localeCompare(b.fecha)); return s.hist[k];
}

async function toggleFav(k, nombre) {
  const seg = await seguir(); const on = seg.sw.includes(k);
  const sw = on ? seg.sw.filter((x) => x !== k) : [...seg.sw, k].slice(-200);
  const swNom = { ...(seg.swNom || {}) }; if (on) delete swNom[k]; else swNom[k] = nombre;
  try { await guardarSeguir({ sw, swNom }); if (!on) C().toast(tx('Jarraitzen: bere serie eta emaitzen berri emango dizugu.', 'Siguiendo: te avisaremos de sus series y resultados.'), 'ok'); C().render(); } catch (e) { toastErr(e); }
}

// ---------- vídeo en baja resolución (en el propio dispositivo) ----------
async function videoPequeno(file) {
  if (file.size <= 8 * 1024 * 1024 || typeof MediaRecorder === 'undefined') return file;
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement('video'); v.src = url; v.muted = true; v.playsInline = true;
    await new Promise((ok, ko) => { v.onloadedmetadata = ok; v.onerror = () => ko(new Error('video')); });
    if (v.duration > 61) throw new Error(tx('Bideoa luzeegia da (gehienez minutu 1).', 'El vídeo es demasiado largo (máximo 1 minuto).'));
    const sc = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); const cv = document.createElement('canvas');
    cv.width = Math.round(v.videoWidth * sc / 2) * 2; cv.height = Math.round(v.videoHeight * sc / 2) * 2; const g = cv.getContext('2d');
    const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(cv.captureStream(25), { mimeType: mime, videoBitsPerSecond: 700000 }); const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise((ok) => (rec.onstop = ok));
    rec.start(1000); await v.play();
    await new Promise((ok) => { const draw = () => { g.drawImage(v, 0, 0, cv.width, cv.height); if (v.ended || v.paused) ok(); else requestAnimationFrame(draw); }; draw(); v.onended = ok; });
    rec.stop(); await done;
    const type = (mime || 'video/webm').split(';')[0]; const out = new File(chunks, file.name.replace(/\.\w+$/, '') + (type.includes('mp4') ? '.mp4' : '.webm'), { type });
    return out.size && out.size < file.size ? out : file;
  } catch (e) { if (/luzeegia|largo/.test(e.message)) throw e; return file; }
  finally { URL.revokeObjectURL(url); }
}

// ---------- tarjeta para compartir (imagen con el diseño GIF, sin notas) ----------
async function tarjeta(cp, p, I, r, pos, rc) {
  const W = 1080, Hh = 1350; const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d');
  try { const f = new FontFace('Poppins', 'url(Poppins-Bold.ttf)', { weight: '700' }); await f.load(); document.fonts.add(f); } catch {}
  const gr = g.createLinearGradient(0, 0, W, Hh); gr.addColorStop(0, '#0b2f5b'); gr.addColorStop(0.65, '#0a7fc1'); gr.addColorStop(1, '#3cbcb4'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(0, 1050); g.bezierCurveTo(300, 980, 700, 1120, W, 1030); g.lineTo(W, Hh); g.lineTo(0, Hh); g.fill();
  const txt = (s, x, y, size, color = '#fff', align = 'left', w = 960) => { g.fillStyle = color; g.textAlign = align; let fs = size; do { g.font = `700 ${fs}px Poppins, sans-serif`; fs -= 2; } while (g.measureText(s).width > w && fs > 20); g.fillText(s, x, y); };
  try { const img = new Image(); img.src = 'logo-gif-completo.png'; await img.decode(); const h = 150, w = img.width * h / img.height; g.drawImage(img, 60, 60, w, h); } catch { txt('GIF-FGN', 60, 140, 64); }
  txt(cName(cp), 60, 300, 40, 'rgba(255,255,255,.85)');
  txt(dmy(cp.fecha) + ' · ' + (cp.lugar || ''), 60, 350, 32, 'rgba(255,255,255,.75)');
  txt(pShort(p) + ' · ' + lab(SX[p.sx] || ['', '']), 60, 650, 44, 'rgba(255,255,255,.9)');
  txt(nomDe(I, r.k), 60, 730, 72);
  txt(clubDe(I, r.k).name, 60, 790, 38, 'rgba(255,255,255,.85)');
  txt(fmt(r.t), 60, 980, 190);
  txt(pos <= 3 ? ['🥇', '🥈', '🥉'][pos - 1] : pos + '.', 1020, 975, 140, '#fff', 'right', 300);
  if (rc) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(60, 1060, 960, 100, 24); g.fill(); txt('⭐ ' + (rc.k === 'rec' ? tx('GIPUZKOAKO ERREKORRA', 'RÉCORD DE GIPUZKOA') : tx('GIPUZKOAKO MARKA ONENA', 'MEJOR MARCA DE GIPUZKOA')), 540, 1128, 46, '#0b2f5b', 'center', 900); }
  txt('app.gif.eus', 60, 1290, 34, 'rgba(255,255,255,.8)');
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png')); const file = new File([blob], `GIF-${slug(nomDe(I, r.k))}-${p.id}.png`, { type: 'image/png' });
  const url = URL.createObjectURL(blob);
  const m = modal(`<h3>↗ ${tx('Emaitza partekatu', 'Compartir el resultado')}</h3><img src="${url}" alt="" style="width:100%;border-radius:16px"><p class="fine">${tx('Marka bakarrik partekatzen da. Zure oharrak eta bideoak ez dira inoiz aplikaziotik ateratzen.', 'Solo se comparte la marca. Tus notas y vídeos nunca salen de la app.')}</p>
    <button class="btn" data-sh>${navigator.canShare?.({ files: [file] }) ? tx('Partekatu', 'Compartir') : tx('Irudia deskargatu', 'Descargar imagen')}</button> <button class="btn secondary" data-close>${C().t('close')}</button>`);
  m.querySelector('[data-sh]').onclick = async () => {
    try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'GIF-FGN' }); else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); } } catch {}
  };
}

// ---------- nadadores, clubes, medallero, récords ----------
function vNadadores(view, cp, I) {
  const st0 = (st().qn ||= { q: '' });
  const draw = () => {
    const q = slug(st0.q); const l = Object.entries(I.nad || {}).filter(([k]) => !k.startsWith('r_')).filter(([, n]) => !q || slug(n.join(' ')).includes(q) || slug(I.clubs?.[n[3]]?.[0]).includes(q)).sort((a, b) => a[1][1].localeCompare(b[1][1]));
    view.querySelector('#lk-l').innerHTML = l.slice(0, 300).map(([k, n]) => `<a class="card mi-row" href="${H(cp.id + '/n/' + k)}"><span class="mi-t"><strong>${esc(n[0])} <span class="lk-ap">${esc(n[1])}</span></strong><small>${esc(I.clubs?.[n[3]]?.[0] || n[3])} · ${n[2] || ''}</small></span><span class="mi-go">›</span></a>`).join('') || notice(tx('Ez da aurkitu.', 'Sin resultados.'));
  };
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">${tx('Igerilariak', 'Nadadores')}</h1><input type="search" class="search" id="lk-q" placeholder="🔍 ${tx('Bilatu izena edo kluba', 'Buscar nombre o club')}" value="${esc(st0.q)}"><div id="lk-l"></div>`;
  view.querySelector('#lk-q').oninput = (e) => { st0.q = e.target.value; draw(); }; draw();
}
async function vNadador(view, alive, cp, I, k) {
  const n = I.nad?.[k]; const seg = await seguir(); const notas = await misNotas(); if (!alive()) return;
  const P = (cp.pruebas || []).filter((p) => pidsDe(n).includes(String(p.id)));
  const ds = await Promise.all(P.map((p) => prueba(cp.id, p.id))); if (!alive()) return;
  view.innerHTML = back(H(cp.id + '/n')) + `<div class="lk-sw"><span class="av">${esc(ini(nomDe(I, k)))}</span><span class="tx"><b>${esc(nomDe(I, k))}</b><small>${esc(clubDe(I, k).name)} · ${yobDe(I, k)}</small></span><button class="lk-follow ${seg.sw.includes(k) ? 'on' : ''}" data-fav>${seg.sw.includes(k) ? '♥ ' + tx('Jarraitzen', 'Siguiendo') : '♡ ' + tx('Jarraitu', 'Seguir')}</button></div>
    <h2 class="lk-grp">${tx('Bere probak txapelketa honetan', 'Sus pruebas en esta competición')}</h2>` + P.map((p, i) => {
    const d = ds[i]; const r = ordenRes(d.res); const x = r.find((y) => y.k === k); const e = (d.ent || []).find((y) => y.k === k);
    const hi = heatsDe(d).findIndex((h) => h.some((y) => y.k === k)); const lane = hi >= 0 ? heatsDe(d)[hi].find((y) => y.k === k).l : null;
    return x ? `<a class="lk-res" href="${H(cp.id + '/r/' + p.id + '/' + k)}"><span class="pl">${x.st ? '—' : r.filter((y) => !y.st).indexOf(x) + 1}</span><span class="tx"><b>${esc(pName(p))}</b><small>${tx('Egiaztatua', 'Acreditada')} ${fmt(e?.t)}</small>${notas[notaId(cp.id, p.id, k)] ? notaMini(notas[notaId(cp.id, p.id, k)]) : ''}</span><span class="lkt">${x.st ? esc(x.st) : fmt(x.t)}</span></a>`
      : `<a class="lk-res" href="${H(cp.id + '/p/' + p.id + '/ser')}"><span class="pl">⏳</span><span class="tx"><b>${esc(pName(p))}</b><small>${p.hora || ''}${hi >= 0 ? ` · ${tx('Seriea', 'Serie')} ${hi + 1} · ${tx('kalea', 'calle')} ${lane}` : ''}</small></span><span class="lkt">${fmt(e?.t)}</span></a>`;
  }).join('');
  view.querySelector('[data-fav]').onclick = () => toggleFav(k, nomDe(I, k));
}
function vClubes(view, cp, I) {
  const l = Object.entries(I.clubs || {}).sort((a, b) => a[1][0].localeCompare(b[1][0]));
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">${tx('Klubak', 'Clubes')} · ${l.length}</h1>` + l.map(([code, c]) => `<a class="card mi-row" href="${H(cp.id + '/k/' + code)}"><span class="mi-ic">🛡️</span><span class="mi-t"><strong>${esc(c[0])}</strong><small>${esc(code)} · ${c[1] || 0} ${tx('igerilari', 'nadadores')}</small></span><span class="mi-go">›</span></a>`).join('');
}
async function medallas(cp) {
  const out = {}; const P = (cp.pruebas || []).filter((p) => p.est === 'res' || p.est === 'ofi');
  const ds = await Promise.all(P.map((p) => prueba(cp.id, p.id)));
  return { ds, P, out };
}
async function vClub(view, alive, cp, I, code) {
  const seg = await seguir(); const { ds } = await medallas(cp); if (!alive()) return;
  const med = [0, 0, 0]; ds.forEach((d) => ordenRes(d.res).filter((r) => !r.st).slice(0, 3).forEach((r, i) => { if (clubDe(I, r.k).code === code) med[i]++; }));
  const sws = Object.entries(I.nad || {}).filter(([k, n]) => n[3] === code && !k.startsWith('r_')).sort((a, b) => a[1][1].localeCompare(b[1][1]));
  const on = seg.cl.includes(code); const nombre = I.clubs?.[code]?.[0] || code;
  view.innerHTML = back(H(cp.id + '/k')) + `<div class="lk-sw"><span class="av">🛡️</span><span class="tx"><b>${esc(nombre)}</b><small>${esc(code)} · ${sws.length} ${tx('igerilari', 'nadadores')}</small></span><button class="lk-follow ${on ? 'on' : ''}" data-fcl>${on ? '♥ ' + tx('Jarraitzen', 'Siguiendo') : '♡ ' + tx('Jarraitu', 'Seguir')}</button></div>
    <div class="lk-kpis"><div><b>🥇 ${med[0]}</b><small>${tx('Urreak', 'Oros')}</small></div><div><b>🥈 ${med[1]}</b><small>${tx('Zilarrak', 'Platas')}</small></div><div><b>🥉 ${med[2]}</b><small>${tx('Brontzeak', 'Bronces')}</small></div></div>
    <h2 class="lk-grp">${tx('Igerilariak', 'Nadadores')}</h2>` + sws.map(([k, n]) => `<a class="card mi-row" href="${H(cp.id + '/n/' + k)}"><span class="mi-t"><strong>${esc(n[0] + ' ' + n[1])}${seg.sw.includes(k) ? ' <span class="lk-fav">♥</span>' : ''}</strong><small>${n[2] || ''}</small></span><span class="mi-go">›</span></a>`).join('');
  view.querySelector('[data-fcl]').onclick = async () => {
    const cl = on ? seg.cl.filter((x) => x !== code) : [...seg.cl, code]; const clNom = { ...(seg.clNom || {}) }; if (on) delete clNom[code]; else clNom[code] = nombre;
    try { await guardarSeguir({ cl, clNom }); if (!on) C().toast(tx('Bere igerilari guztien berri emango dizugu.', 'Te avisaremos de todos sus nadadores.'), 'ok'); C().render(); } catch (e) { toastErr(e); }
  };
}
async function vMedallero(view, alive, cp, I) {
  const { ds } = await medallas(cp); if (!alive()) return;
  const m = {}; ds.forEach((d) => ordenRes(d.res).filter((r) => !r.st).slice(0, 3).forEach((r, i) => { const c = clubDe(I, r.k); (m[c.code] ||= [c.name, 0, 0, 0])[i + 1]++; }));
  const l = Object.entries(m).sort((a, b) => b[1][1] - a[1][1] || b[1][2] - a[1][2] || b[1][3] - a[1][3]);
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">🏅 ${tx('Domina-taula', 'Medallero')}</h1><p class="muted">${tx('Emaitzak dituzten probekin (Open sailkapena).', 'Con las pruebas que tienen resultados (clasificación Open).')}</p>`
    + (l.length ? l.map(([code, v], i) => `<a class="lk-res" href="${H(cp.id + '/k/' + code)}"><span class="pl ${i < 3 ? 'm' + (i + 1) : ''}">${i + 1}</span><span class="tx"><b>${esc(v[0])}</b></span><span>🥇${v[1]} 🥈${v[2]} 🥉${v[3]}</span></a>`).join('') : notice(tx('Oraindik ez dago emaitzarik.', 'Todavía no hay resultados.')));
}
// v27.13 (ítem 112): pestaña «Mejoras» de la competición
async function vMejoras(view, alive, cp, I, tab) {
  const { ds, P } = await medallas(cp); if (!alive()) return;
  const L = []; const G = [];
  ds.forEach((d, i) => { const p = P[i]; if (!p) return;
    (d.res || []).forEach((r) => { if (r.st || !r.t || r.k.startsWith('r_')) return; const s = seedDe(cp, d, r.k); if (!s || !s.ok) return; L.push({ k: r.k, p, t: r.t, s: s.t, pc: pctD(r.t, s.t) }); });
    const fin = ordenRes(d.res).filter((x) => !x.st && x.t && !x.k.startsWith('r_'));
    fin.forEach((r, j) => { const pi = puestoIns(d, r.k); if (pi && pi - (j + 1) > 0) G.push({ k: r.k, p, de: pi, a: j + 1 }); });
  });
  const mej = L.filter((x) => x.pc < 0); const media = L.length ? L.reduce((a, x) => a + x.pc, 0) / L.length : 0;
  const grupo = (key) => { const m = {}; L.forEach((x) => { const g = key(x); (m[g.id] ||= { n: g.n, l: [] }).l.push(x); }); return Object.entries(m).map(([id, g]) => ({ id, n: g.n, tot: g.l.length, pm: Math.round(100 * g.l.filter((x) => x.pc < 0).length / g.l.length), med: g.l.reduce((a, x) => a + x.pc, 0) / g.l.length })).sort((a, b) => b.pm - a.pm || a.med - b.med); };
  const tabs = [['top', tx('Hobekuntza onenak', 'Top mejoras')], ['klub', tx('Klubka', 'Por club')], ['proba', tx('Probaka', 'Por prueba')], ['post', tx('Irabazitako postuak', 'Puestos ganados')]];
  const barL = (g, href) => `<a class="lk-bar" href="${href}"><span class="h"><b>${esc(g.n)}</b><b class="dn">${g.pm} %</b></span><span class="bar"><i style="width:${g.pm}%"></i></span><small>${tx('izen-ematea hobetzen dute', 'mejoran su inscripción')} · ${tx('batez bestekoa', 'media')} ${n1(g.med)} % · ${g.tot} ${tx('marka', 'marcas')}</small></a>`;
  let body = '';
  if (!L.length) body = notice(tx('Oraindik ez dago izen-ematearekin alderatzeko emaitzarik.', 'Todavía no hay resultados con tiempo de inscripción para comparar.'));
  else if (tab === 'top') body = mej.sort((a, b) => a.pc - b.pc).slice(0, 25).map((x, i) => `<a class="lk-res" href="${H(cp.id + '/r/' + x.p.id + '/' + x.k)}"><span class="pl">${i + 1}</span><span class="tx"><b>${esc(nomDe(I, x.k))}</b><small>${esc(clubDe(I, x.k).code)} · ${esc(pShort(x.p))}${x.p.fin ? ' · ' + tx('Finala', 'Final') : ''} · ${fmt(x.s)} → ${fmt(x.t)}</small></span><span class="lkt dn">${n1(x.pc)} %<small>−${(x.s - x.t).toFixed(2)} s</small></span></a>`).join('') + `<p class="note-sm">${tx('%-ean ordenatuta, proba desberdinak alderatzeko (50 batean segundo bat 400 batean baino gehiago da). Beste igerilekuko izen-emateak ez dira kontuan hartzen.', 'Ordenado en %, para comparar pruebas distintas (1 s en un 50 vale más que en un 400). Las inscripciones de otra piscina no cuentan.')}</p>`;
  else if (tab === 'klub') body = grupo((x) => { const c = clubDe(I, x.k); return { id: c.code, n: c.name }; }).map((g) => barL(g, H(cp.id + '/k/' + g.id))).join('');
  else if (tab === 'proba') body = grupo((x) => ({ id: x.p.id, n: pName(x.p) })).map((g) => barL(g, H(cp.id + '/p/' + g.id + '/res'))).join('');
  else body = (G.length ? G.sort((a, b) => (b.de - b.a) - (a.de - a.a) || a.a - b.a).slice(0, 25).map((x) => `<a class="lk-res" href="${H(cp.id + '/r/' + x.p.id + '/' + x.k)}"><span class="pl up-n">▲${x.de - x.a}</span><span class="tx"><b>${esc(nomDe(I, x.k))}</b><small>${esc(clubDe(I, x.k).code)} · ${esc(pShort(x.p))}${x.p.fin ? ' · ' + tx('Finala', 'Final') : ''} · ${tx('izen-ematez', 'por inscripción')} ${x.de}.º → ${tx('azkenean', 'final')} ${x.a}.º</small></span></a>`).join('') : notice(tx('Inork ez du posturik irabazi.', 'Nadie ha ganado puestos.')))
    + `<p class="note-sm">${tx('Izen-ematearen araberako postua = denek beren izen-emate denbora egingo balute izango luketen postua (proba berean).', 'Puesto según inscripción = el que tendría si todo el mundo nadase su tiempo de inscripción (en la misma prueba).')}</p>`;
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">📈 ${tx('Izen-ematearekiko hobekuntzak', 'Mejoras sobre la inscripción')}</h1><p class="muted">${esc(cName(cp))}</p>
    ${L.length ? `<div class="lk-kpis"><div><b>${Math.round(100 * mej.length / L.length)} %</b><small>${tx('izen-ematea hobetzen dute', 'mejoran su inscripción')}</small></div><div><b class="${media <= 0 ? 'dn' : 'up'}">${n1(media)} %</b><small>${tx('batez besteko aldea', 'diferencia media')}</small></div><div><b>${L.length}</b><small>${tx('marka alderagarriak', 'marcas comparables')}</small></div></div>` : ''}
    <div class="seg wrap">${tabs.map(([k, l]) => `<a class="${tab === k ? 'on' : ''}" href="${H(cp.id + '/hob/' + k)}">${l}</a>`).join('')}</div>${body}`;
}
async function vRecords(view, alive, cp, I) {
  const R = await records(); const P = (cp.pruebas || []).filter((p) => p.est && p.est !== 'pend'); const ds = await Promise.all(P.map((p) => prueba(cp.id, p.id))); if (!alive()) return;
  const l = []; ds.forEach((d, i) => (d.res || []).forEach((r) => { const rc = recordDe(R, cp, P[i], I, r.k, r.t); if (rc) l.push({ p: P[i], r, rc }); }));
  view.innerHTML = back(H(cp.id)) + `<h1 class="lk-h1">⭐ ${tx('Errekorrak eta marka onenak', 'Récords y mejores marcas')}</h1><p class="muted">${tx('Denbora bakoitza aplikazioko Gipuzkoako errekorrekin alderatzen da. Federazioak homologatu behar ditu.', 'Cada tiempo se compara con los récords de Gipuzkoa de la app. La federación tiene que homologarlos.')}</p>`
    + (l.length ? l.map(({ p, r, rc }) => `<a class="lk-res" href="${H(cp.id + '/r/' + p.id + '/' + r.k)}"><span class="pl">⭐</span><span class="tx"><b>${esc(nomDe(I, r.k))} <span class="lk-b ${rc.k}">${rc.k === 'rec' ? tx('ERREKORRA', 'RÉCORD') : tx('MARKA ONENA', 'MEJOR MARCA')}</span></b><small>${esc(pName(p))} · ${tx('aurrekoa', 'anterior')} ${fmt(rc.ant)}</small></span><span class="lkt">${fmt(r.t)}</span></a>`).join('') : notice(tx('Oraindik bat ere ez.', 'De momento, ninguno.')));
}

// =====================================================================
//  PERSONAL: mis nadadores, mis marcas, ajustes
// =====================================================================
async function vNireak(view, alive, top) {
  const seg = await seguir(); const l = await comps(); if (!alive()) return;
  const vivo = l.filter((c) => estado(c) === 'live');
  let prox = '';
  for (const cp of vivo) {
    const I = await idx(cp.id); if (!alive()) return;
    for (const k of seg.sw) { const n = I.nad?.[k]; if (!n) continue; const pend = (cp.pruebas || []).filter((p) => pidsDe(n).includes(String(p.id)) && p.est !== 'res' && p.est !== 'ofi');
      if (pend[0]) { const d = await prueba(cp.id, pend[0].id); const hi = heatsDe(d).findIndex((h) => h.some((y) => y.k === k)); const lane = hi >= 0 ? heatsDe(d)[hi].find((y) => y.k === k).l : null;
        prox += `<a class="card mi-row" href="${H(cp.id + '/n/' + k)}"><span class="mi-ic">⏱</span><span class="mi-t"><strong>${esc(nomDe(I, k))}</strong><small>${esc(pName(pend[0]))}${pend[0].hora ? ' · ' + pend[0].hora : ''}${hi >= 0 ? ` · ${tx('seriea', 'serie')} ${hi + 1}, ${tx('kalea', 'calle')} ${lane}` : ''}</small></span><span class="mi-go">›</span></a>`; } }
  }
  view.innerHTML = top + `<p class="muted">${tx('Bere seriea hurbiltzen denean eta emaitza ateratzen denean abisatzen dizugu, aplikazioko edozein txapelketatan.', 'Te avisamos cuando se acerca su serie y cuando sale su resultado, en cualquier competición de la app.')}</p>`
    + (prox ? `<h2 class="lk-grp">${tx('Gaur', 'Hoy')}</h2>${prox}` : '')
    + `<h2 class="lk-grp">${tx('Jarraitzen ditudan igerilariak', 'Nadadores que sigo')}</h2>` + (seg.sw.length ? seg.sw.map((k) => `<div class="card mi-row"><span class="mi-ic">🏊</span><span class="mi-t"><strong>${esc(seg.swNom?.[k] || k)}</strong></span><a class="link" href="${H('markak/' + k)}">📈</a> <button class="link danger-link" data-unf="${esc(k)}">✕</button></div>`).join('') : notice(tx('Oraindik ez duzu inor jarraitzen. Sakatu ♡ igerilari batean (emaitzetan edo igerilarien zerrendan).', 'Todavía no sigues a nadie. Toca ♡ en un nadador/a (en los resultados o en la lista de nadadores).')))
    + `<h2 class="lk-grp">${tx('Jarraitzen ditudan klubak', 'Clubes que sigo')}</h2>` + (seg.cl.length ? seg.cl.map((c) => `<div class="card mi-row"><span class="mi-ic">🛡️</span><span class="mi-t"><strong>${esc(seg.clNom?.[c] || c)}</strong><small>${tx('Bere igerilari guztien abisuak', 'Avisos de todos sus nadadores')}</small></span><button class="link danger-link" data-uncl="${esc(c)}">✕</button></div>`).join('') : notice(tx('Bat ere ez. Sartu klub batean eta sakatu ♡.', 'Ninguno. Entra en un club y toca ♡.')));
  view.querySelectorAll('[data-unf]').forEach((b) => (b.onclick = () => toggleFav(b.dataset.unf, '')));
  view.querySelectorAll('[data-uncl]').forEach((b) => (b.onclick = async () => { const c = b.dataset.uncl; const clNom = { ...(seg.clNom || {}) }; delete clNom[c]; await guardarSeguir({ cl: seg.cl.filter((x) => x !== c), clNom }); C().render(); }));
}

async function vMarkak(view, alive, top, kSel) {
  const seg = await seguir(); const notas = await misNotas(); if (!alive()) return;
  if (!seg.sw.length) { view.innerHTML = top + notice(tx('Jarraitu igerilari bati (♡) bere marka guztiak hemen ikusteko.', 'Sigue a un nadador/a (♡) para ver aquí todas sus marcas.')); return; }
  const k = seg.sw.includes(kSel) ? kSel : seg.sw[0]; const h = await historial(k); if (!alive()) return;
  const evs = [...new Map(h.map((x) => [x.ev + '|' + x.pool, x])).values()]; const evSel = st().hev?.[k] && evs.find((x) => x.ev + '|' + x.pool === st().hev[k]) ? st().hev[k] : evs[0] && evs[0].ev + '|' + evs[0].pool;
  const pts = h.filter((x) => x.ev + '|' + x.pool === evSel);
  const gk = `${k}|${evSel}`; const goal = seg.goals?.[gk.replace(/\./g, '_')];
  let chart = '';
  if (pts.length) {
    const vals = pts.map((x) => x.t).concat(goal ? [goal] : [], pts.filter((x) => x.seed).map((x) => x.seed)); /* v27.13: también las inscripciones */ const mn = Math.min(...vals) * 0.995; const mx = Math.max(...vals) * 1.005 || mn + 1;
    const X = (i) => (pts.length === 1 ? 165 : 30 + i * (270 / (pts.length - 1))); const Y = (v) => 28 + (v - mn) / (mx - mn || 1) * 100;   // v27.12: menos tiempo = más arriba (el objetivo, arriba)
    chart = `<div class="lk-chart"><svg viewBox="0 0 330 160" role="img" aria-label="${tx('Bilakaera', 'Evolución')}"><line x1="20" y1="140" x2="320" y2="140" stroke="#dde4ec"/>${goal ? `<line x1="20" x2="320" y1="${Y(goal)}" y2="${Y(goal)}" stroke="#1f8a4c" stroke-width="2" stroke-dasharray="6 4"/><text x="22" y="${Y(goal) - 5}" font-size="10" fill="#1f8a4c" font-weight="700">🎯 ${fmt(goal)}</text>` : ''}
      ${pts.map((x, i) => x.seed ? `<line x1="${X(i)}" x2="${X(i)}" y1="${Y(x.seed)}" y2="${Y(x.t)}" stroke="${x.t <= x.seed ? '#7fd0a3' : '#f0a49c'}" stroke-width="7" stroke-linecap="round"/><circle cx="${X(i)}" cy="${Y(x.seed)}" r="4.5" fill="#fff" stroke="#8a97a6" stroke-width="2"><title>${tx('Izen-ematea', 'Inscripción')} ${fmt(x.seed)}</title></circle>` : '').join('')}
      <polyline fill="none" stroke="#0a7fc1" stroke-width="3" points="${pts.map((x, i) => `${X(i)},${Y(x.t)}`).join(' ')}"/>${pts.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.t)}" r="5" fill="${i === pts.length - 1 ? '#3cbcb4' : '#0a7fc1'}"/><text x="${X(i)}" y="${Y(x.t) > 80 ? Y(x.t) - 11 : Y(x.t) + 18}" font-size="10" text-anchor="middle" fill="#14202e" font-weight="700">${fmt(x.t)}</text><text x="${X(i)}" y="155" font-size="9" text-anchor="middle" fill="#5f6b7a">${dmy(x.fecha).slice(0, 5)}</text>`).join('')}</svg>
      ${pts.some((x) => x.seed) ? `<div class="lk-leg"><span><i class="ln"></i>${tx('Azken denbora', 'Tiempo final')}</span><span><i class="ci"></i>${tx('Izen-ematea', 'Inscripción')}</span><span><i class="br"></i>${tx('Hobekuntza', 'Mejora')}</span></div>` : ''}
      <small class="muted">${tx('Gorago = azkarrago', 'Más arriba = más rápido')}${pts.length > 1 ? ` · ${tx('hobekuntza', 'mejora')}: <b class="${pts[0].t - pts[pts.length - 1].t >= 0 ? 'dn' : 'up'}">${(pts[pts.length - 1].t - pts[0].t).toFixed(2)} s</b>` : ''}</small></div>`;
  }
  const last = pts[pts.length - 1]?.t; const best = pts.length ? Math.min(...pts.map((x) => x.t)) : null;
  const cs = pts.filter((x) => x.seed);   // v27.13: resumen frente a la inscripción
  const kIns = cs.length ? `<div class="lk-kpis"><div><b>${cs.filter((x) => x.t < x.seed).length}/${cs.length}</b><small>${tx('izen-ematea hobetuta', 'mejora su inscripción')}</small></div><div><b class="${cs.reduce((a, x) => a + x.t - x.seed, 0) <= 0 ? 'dn' : 'up'}">${(() => { const v = cs.reduce((a, x) => a + x.t - x.seed, 0) / cs.length; return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2).replace('.', ',') + ' s'; })()}</b><small>${tx('batez besteko aldea', 'diferencia media')}</small></div><div><b>${n1(cs.reduce((a, x) => a + pctD(x.t, x.seed), 0) / cs.length)} %</b><small>${tx('batez bestekoa %-ean', 'media en %')}</small></div></div>` : '';
  view.innerHTML = top + `<div class="chips-row">${seg.sw.map((x) => `<a class="chip ${x === k ? 'on' : ''}" href="${H('markak/' + x)}">${esc(seg.swNom?.[x] || x)}</a>`).join('')}</div>`
    + (h.length ? `<div class="chips-row">${evs.map((x) => `<button type="button" class="chip ${x.ev + '|' + x.pool === evSel ? 'on' : ''}" data-ev="${esc(x.ev + '|' + x.pool)}">${esc(x.evNom)} · ${x.pool} m</button>`).join('')}</div>` + chart + kIns
      + `<div class="lk-note"><b>🎯 ${tx('Proba honetako helburua', 'Objetivo en esta prueba')}</b>${goal ? `<p>${fmt(goal)} · ${best != null && best <= goal ? `<b class="dn">${tx('Lortuta!', '¡Conseguido!')} 🎉</b>` : `${tx('Falta zaizkio', 'Le faltan')} <b>${(best - goal).toFixed(2)} s</b>`} <button class="link" data-goaldel>✕</button></p>` : `<div class="lk-goal"><input id="lk-goal" class="search" inputmode="decimal" placeholder="${tx('adib.', 'p. ej.')} ${last ? fmt(Math.max(1, last - 0.5)) : '1:05.00'}"><button class="btn small" data-goal>${tx('Ezarri', 'Fijar')}</button></div>`}<div class="priv">🔒 ${tx('Zuk bakarrik ikusten duzu', 'Solo lo ves tú')}</div></div>`
      + pts.slice().reverse().map((x) => { const n = notas[notaId(x.comp, x.pid, k)]; return `<a class="lk-res" href="${H(x.comp + '/r/' + x.pid + '/' + k)}"><span class="tx"><b>${esc(x.compNom)}</b><small>${dmy(x.fecha)} · ${esc(x.pNom)}</small>${n ? notaMini(n) : ''}</span><span class="lkt">${fmt(x.t)}</span></a>`; }).join('')
      + `<button class="btn secondary small" data-xls>⬇ ${tx('Nire markak deskargatu (Excel)', 'Descargar mis marcas (Excel)')}</button>`
      : notice(tx('Oraindik ez dago markarik aplikazioan igerilari honentzat.', 'Todavía no hay marcas en la app para este nadador/a.')));
  view.querySelectorAll('[data-ev]').forEach((b) => (b.onclick = () => { (st().hev ||= {})[k] = b.dataset.ev; C().render(); }));
  view.querySelector('[data-goal]')?.addEventListener('click', async () => { const v = parseT(view.querySelector('#lk-goal').value) ?? parseT(view.querySelector('#lk-goal').value + '.00'); if (!v) return C().toast(tx('Idatzi denbora, adib. 1:02.50 edo 55.80', 'Escribe el tiempo, p. ej. 1:02.50 o 55.80'), 'error'); await guardarSeguir({ goals: { ...(seg.goals || {}), [gk.replace(/\./g, '_')]: v } }); C().render(); });
  view.querySelector('[data-goaldel]')?.addEventListener('click', async () => { const g = { ...(seg.goals || {}) }; delete g[gk.replace(/\./g, '_')]; await guardarSeguir({ goals: g }); C().render(); });
  view.querySelector('[data-xls]')?.addEventListener('click', async () => {
    try { const XLSX = await import('https://cdn.sheetjs.com/xlsx-0.18.5/package/xlsx.mjs').catch(() => import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm'));
      const rows = h.map((x) => { const n = notas[notaId(x.comp, x.pid, k)] || {}; return { [tx('Data', 'Fecha')]: dmy(x.fecha), [tx('Txapelketa', 'Competición')]: x.compNom, [tx('Proba', 'Prueba')]: x.pNom, [tx('Igerilekua', 'Piscina')]: x.pool, [tx('Marka', 'Marca')]: fmt(x.t), [tx('Sentsazioa', 'Sensación')]: n.f || '', [tx('Etiketak', 'Etiquetas')]: (n.tags || []).join(', '), [tx('Oharrak', 'Notas')]: n.txt || '' }; });
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Markak'); XLSX.writeFile(wb, `markak-${slug(seg.swNom?.[k] || k)}.xlsx`);
    } catch (e) { toastErr(e); }
  });
}

async function vAjustes(view, alive, top) {
  const seg = await seguir(); if (!alive()) return; const a = seg.avisos || {};
  const tg = (k, l) => `<label class="card mi-row" style="cursor:pointer"><span class="mi-t"><strong>${l}</strong></span><input type="checkbox" data-av="${k}" ${a[k] !== false ? 'checked' : ''} style="width:22px;height:22px"></label>`;
  view.innerHTML = top + `<h2 class="lk-grp">${tx('Mugikorrerako abisuak', 'Avisos al móvil')}</h2>${tg('serie', tx('Nire igerilarien seriea hurbiltzen da', 'Se acerca la serie de mis nadadores'))}${tg('res', tx('Nire igerilarien emaitza', 'Resultado de mis nadadores'))}${tg('rec', tx('Gipuzkoako errekorrak eta marka onenak', 'Récords y mejores marcas de Gipuzkoa'))}
    <p class="fine">${tx('Abisuak jasotzeko, jakinarazpenak aktibatuta izan behar dituzu aplikazioan.', 'Para recibirlos, tienes que tener las notificaciones activadas en la app.')}</p>
    <h2 class="lk-grp">${tx('Etiketa azkarrak', 'Etiquetas rápidas')}</h2><div class="chips-row">${(seg.tags || []).map((t) => `<button type="button" class="chip on" data-tdel="${esc(t)}">${esc(t)} ✕</button>`).join('') || `<span class="muted">${tx('Zure etiketak sor ditzakezu oharretan (＋).', 'Puedes crear las tuyas en las notas (＋).')}</span>`}</div>
    <h2 class="lk-grp">${tx('Nire oharrak eta bideoak', 'Mis notas y vídeos')}</h2><div class="card">🔒 ${tx('Pribatuak dira: zuk bakarrik ikusten dituzu, zure kontuarekin edozein gailutatik. Bideoak, gehienez minutu 1. Nahi duzunean ezaba ditzakezu.', 'Son privados: solo los ves tú, desde cualquier dispositivo con tu cuenta. Los vídeos, máximo 1 minuto. Puedes borrarlos cuando quieras.')}</div>
    <button class="btn secondary small" data-exp>⬇ ${tx('Nire ohar guztiak deskargatu', 'Descargar todas mis notas')}</button> <button class="btn secondary small danger" data-delall>🗑️ ${tx('Nire ohar eta bideo guztiak ezabatu', 'Borrar todas mis notas y vídeos')}</button>`;
  view.querySelectorAll('[data-av]').forEach((b) => (b.onchange = () => guardarSeguir({ avisos: { ...(seg.avisos || {}), [b.dataset.av]: b.checked } }).catch(toastErr)));
  view.querySelectorAll('[data-tdel]').forEach((b) => (b.onclick = async () => { await guardarSeguir({ tags: (seg.tags || []).filter((t) => t !== b.dataset.tdel) }); C().render(); }));
  view.querySelector('[data-exp]').onclick = async () => {
    const l = Object.values(await misNotas(true)); const blob = new Blob([JSON.stringify(l.map(({ uid, ...x }) => x), null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(blob); const el = document.createElement('a'); el.href = u; el.download = 'nire-oharrak-mis-notas.json'; el.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  view.querySelector('[data-delall]').onclick = async () => {
    if (!(await confirmSheet({ titulo: tx('Ohar eta bideo guztiak ezabatu?', '¿Borrar todas tus notas y vídeos?'), texto: tx('Ezin da desegin.', 'No se puede deshacer.'), borra: [tx('Ohar guztiak', 'Todas las notas'), tx('Bideo guztiak', 'Todos los vídeos'), tx('Helburuak', 'Los objetivos')], conserva: [tx('Jarraitzen dituzunak', 'A quién sigues')] }))) return;
    try { const l = Object.values(await misNotas(true)); await C().api.callScript('notas', { op: 'borrarTodo' }).catch(() => {}); for (const n of l) await C().api.colDel('misNotas', n.id); await guardarSeguir({ goals: {} }); st().notas = {}; C().toast(tx('Ezabatuta.', 'Borrado.'), 'ok'); } catch (e) { toastErr(e); }
  };
}

// =====================================================================
//  GESTIÓN (personal GIF, administración y «Dirección de competición»)
// =====================================================================
async function vKudeatu(view, alive) {
  const l = await comps(true); if (!alive()) return;
  view.innerHTML = back(H()) + `<h1 class="lk-h1">⚙️ ${tx('Txapelketak kudeatu', 'Gestionar competiciones')}</h1>
    <div class="card fine">${tx('1) Sortu txapelketa (izena, datak, igerilekua eta gif.eus/resultados karpeta). 2) Igo izen-emateen eta serieen LENEXa (Meet Manager: Esportatu › Lenex). 3) Aktibatu «Zuzeneko irakurketa»: aplikazioak minuturo irakurtzen ditu azken seriea eta proba. 4) Amaitzean, igo emaitzen LENEXa (ofizialak).', '1) Crea la competición (nombre, fechas, piscina y carpeta de gif.eus/resultados). 2) Sube el LENEX de inscripciones y series (Meet Manager: Exportar › Lenex). 3) Activa «Lectura en directo»: la app lee cada minuto la última serie y prueba. 4) Al terminar, sube el LENEX de resultados (oficiales).')}</div>
    <a class="btn" href="${H('kudeatu/berria')}">＋ ${tx('Txapelketa berria', 'Nueva competición')}</a>`
    + l.map((cp) => `<a class="card mi-row" href="${H('kudeatu/' + cp.id)}"><span class="mi-ic">${cp.lectura ? '📡' : '🏊'}</span><span class="mi-t"><strong>${esc(cName(cp))}</strong><small>${dmy(cp.fecha)} · ${(cp.pruebas || []).length} ${tx('proba', 'pruebas')} · ${cp.carpeta ? 'resultados/' + esc(cp.carpeta) : tx('karpetarik gabe', 'sin carpeta')}${cp.lectura ? ' · ' + tx('zuzenean', 'en directo') : ''}</small></span><span class="mi-go">›</span></a>`).join('');
}

async function vEditar(view, alive, id) {
  const cp = id ? await comp(id, true) : { piscina: 25, pub: true }; if (!alive()) return; if (!cp) { view.innerHTML = notice('?'); return; }
  const cal = await compsCalendario(); const I = id ? await idx(id, true) : null; if (id) await records(); if (!alive()) return;
  const clG = I ? Object.entries(I.clubs || {}).sort((a, b) => String(a[1][0]).localeCompare(String(b[1][0]))) : [];
  view.innerHTML = back(H('kudeatu')) + `<h1 class="lk-h1">${id ? esc(cName(cp)) : tx('Txapelketa berria', 'Nueva competición')}</h1>
    <form id="lk-f" class="form">
      ${!id && cal.length ? `<label>${tx('Egutegitik hartu (aukerakoa)', 'Tomar del calendario (opcional)')}<select id="lk-cal"><option value="">—</option>${cal.map((c, i) => `<option value="${i}">${dmy(c.inicio)} · ${esc(compName(c))}</option>`).join('')}</select></label>` : ''}
      <label>${tx('Izena euskaraz', 'Nombre en euskera')}<input name="nombre_eu" required value="${esc(cp.nombre_eu || '')}"></label>
      <label>${tx('Izena gaztelaniaz', 'Nombre en castellano')}<input name="nombre_es" value="${esc(cp.nombre_es || '')}"></label>
      <div class="two"><label>${tx('Hasiera', 'Inicio')}<input type="date" name="fecha" required value="${esc(cp.fecha || '')}"></label><label>${tx('Amaiera', 'Fin')}<input type="date" name="fechaFin" value="${esc(cp.fechaFin || '')}"></label></div>
      <div class="two"><label>${tx('Igerilekua', 'Piscina')}<select name="piscina"><option value="25" ${cp.piscina != 50 ? 'selected' : ''}>25 m</option><option value="50" ${cp.piscina == 50 ? 'selected' : ''}>50 m</option></select></label><label>${tx('Lekua', 'Lugar')}<input name="lugar" value="${esc(cp.lugar || '')}" placeholder="Donostia"></label></div>
      <label>${tx('gif.eus/resultados/ karpeta', 'Carpeta de gif.eus/resultados/')}<input name="carpeta" value="${esc(cp.carpeta || '')}" placeholder="Internacional2026"><small class="fine">${tx('Meet Manager-en «Directorio remoto» berbera (adib. /resultados/Internacional2026 → Internacional2026).', 'El mismo «Directorio remoto» de Meet Manager (p. ej. /resultados/Internacional2026 → Internacional2026).')}</small></label>
      <label class="check"><input type="checkbox" name="lectura" ${cp.lectura ? 'checked' : ''}> 📡 ${tx('Zuzeneko irakurketa (minuturo, txapelketa egunetan)', 'Lectura en directo (cada minuto, los días de competición)')}</label>
      <label class="check"><input type="checkbox" name="pub" ${cp.pub !== false ? 'checked' : ''}> ${tx('Denentzat ikusgai', 'Visible para todo el mundo')}</label>
      <button class="btn">${tx('Gorde', 'Guardar')}</button>
    </form>
    ${id ? `<h2 class="lk-grp">LENEX</h2><div class="card fine">${tx('Izen-emateak/serieak', 'Inscripciones/series')}: ${cp.lenex?.ins ? new Date(cp.lenex.ins).toLocaleString() : '—'} · ${tx('Emaitzak', 'Resultados')}: ${cp.lenex?.res ? new Date(cp.lenex.res).toLocaleString() : '—'}</div>
      <label class="btn secondary">⬆ ${tx('LENEX igo (.lxf / .lef)', 'Subir LENEX (.lxf / .lef)')}<input type="file" id="lk-lenex" accept=".lxf,.lef,.xml,.zip" style="display:none"></label>
      <p class="fine">${tx('Izen-emateen LENEXak probak, serieak eta igerilariak sortzen ditu. Emaitzen LENEXak emaitza ofizialak gehitzen ditu (zuzenekoen gainean).', 'El LENEX de inscripciones crea las pruebas, series y nadadores. El de resultados añade los resultados oficiales (sustituye a los del directo).')}</p>
      ${clG.length ? `<h2 class="lk-grp">⭐ ${tx('Gipuzkoako klubak (errekorrak)', 'Clubes de Gipuzkoa (récords)')}</h2><p class="fine">${tx('Gipuzkoako klubetako eta Espainiako nazionalitateko igerilarien markak bakarrik dira errekor edo marka onen. Aplikazioak klubak izenez ezagutzen ditu; zuzendu behar bada, markatu edo kendu eta gorde. Hurrengo txapelketetarako ere balio du.', 'Solo cuentan como récord o mejor marca las marcas de clubes de Gipuzkoa y de nacionalidad española. La app reconoce los clubes por el nombre; si hay que corregir alguno, márcalo o desmárcalo y guarda. Vale también para las próximas competiciones.')}</p>
      <form id="lk-gip" class="card">${clG.map(([code, c]) => `<label class="check"><input type="checkbox" name="${esc(code)}" ${gipClub(I, code) ? 'checked' : ''}> ${esc(c[0])} <small class="fine">${esc(code)}${c[2] && c[2] !== 'ESP' ? ' · ' + esc(c[2]) : ''}</small></label>`).join('')}<button class="btn small">${tx('Gorde', 'Guardar')}</button></form>` : ''}
      <p><a class="btn secondary small" href="${H(id)}">👁 ${tx('Ikusi', 'Ver')}</a> <button class="link danger-link" data-del>🗑️ ${tx('Txapelketa ezabatu', 'Borrar competición')}</button></p>` : ''}`;
  const f = view.querySelector('#lk-f');
  view.querySelector('#lk-cal')?.addEventListener('change', (e) => { const c = cal[+e.target.value]; if (!c) return; f.nombre_eu.value = c.nombre; f.nombre_es.value = c.nombre_es; f.fecha.value = c.inicio; f.fechaFin.value = c.fin || c.inicio; f.lugar.value = (c.sedes?.[0]?.lugar || c.sedes?.[0]?.sede || '').toString(); });
  f.onsubmit = async (e) => {
    e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
    const d = { nombre_eu: f.nombre_eu.value.trim(), nombre_es: f.nombre_es.value.trim() || f.nombre_eu.value.trim(), fecha: f.fecha.value, fechaFin: f.fechaFin.value || f.fecha.value, piscina: +f.piscina.value, lugar: f.lugar.value.trim(), carpeta: f.carpeta.value.trim().replace(/^\/?(resultados\/)?/, '').replace(/\/$/, ''), lectura: f.lectura.checked, pub: f.pub.checked };
    try { const nid = id || `c${d.fecha.replace(/-/g, '')}-${slug(d.nombre_eu).slice(0, 24)}`; await C().api.colSet('lehiaketak', nid, id ? d : { ...d, pruebas: [], creadoPor: C().S.user.uid }); st().comps = null; delete st().comp[nid]; C().toast(tx('Gordeta.', 'Guardado.'), 'ok'); location.hash = H('kudeatu/' + nid); }
    catch (err) { toastErr(err); b.disabled = false; }
  };
  view.querySelector('#lk-lenex')?.addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { C().toast(tx('LENEXa irakurtzen…', 'Leyendo el LENEX…')); const lx = await leerLenex(file); const n = await guardarLenex(cp, lx); C().toast(n, 'ok'); delete st().comp[id]; C().render(); }
    catch (err) { toastErr(err); }
  });
  view.querySelector('#lk-gip')?.addEventListener('submit', async (e) => {   // v27.4
    e.preventDefault(); const c = { ...(st().gip || {}) };
    e.target.querySelectorAll('input[type=checkbox]').forEach((x) => { c[x.name] = x.checked; });
    try { await C().api.colSet('config', 'lkClubesGip', { c }); st().gip = c; C().toast(tx('Gordeta.', 'Guardado.'), 'ok'); } catch (err) { toastErr(err); }
  });
  view.querySelector('[data-del]')?.addEventListener('click', async () => {
    if (!(await confirmSheet({ titulo: tx('Txapelketa ezabatu?', '¿Borrar la competición?'), borra: [tx('Fitxa eta aplikazioko emaitzak', 'La ficha y los resultados de la app')], conserva: [tx('gif.eus-eko PDFak', 'Los PDF de gif.eus'), tx('Pertsonen ohar pribatuak', 'Las notas privadas de cada persona')] }))) return;
    try { await C().api.colDel('lehiaketak', id); st().comps = null; location.hash = H('kudeatu'); } catch (err) { toastErr(err); }
  });
}

// ---------------------------------------------------------------------
//  LENEX de Splash Meet Manager (inscripciones/series o resultados)
// ---------------------------------------------------------------------
export async function leerLenex(file) {
  const buf = new Uint8Array(await file.arrayBuffer()); let xml;
  if (buf[0] === 0x50 && buf[1] === 0x4b) { const { unzipSync, strFromU8 } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js'); const fs = unzipSync(buf); const k = Object.keys(fs).find((n) => /\.lef$/i.test(n)) || Object.keys(fs)[0]; xml = strFromU8(fs[k]); }
  else xml = new TextDecoder('utf-8').decode(buf);
  return parseLenexXml(xml);
}
export function parseLenexXml(xml) {
  const d = new DOMParser().parseFromString(xml, 'application/xml');
  if (d.querySelector('parsererror') || !d.querySelector('MEET')) throw new Error(tx('Ez da LENEX fitxategi zuzena.', 'No es un archivo LENEX válido.'));
  const A = (el, k) => el?.getAttribute(k) || ''; const m = d.querySelector('MEET');
  const ses = []; const pr = []; const byEv = {};
  d.querySelectorAll('SESSION').forEach((s) => {
    const sn = +A(s, 'number') || ses.length + 1; ses.push({ n: sn, fecha: A(s, 'date'), hora: A(s, 'daytime') });
    s.querySelectorAll('EVENT').forEach((e) => {
      const sw = e.querySelector('SWIMSTYLE'); const fin = /FIN/i.test(A(e, 'round'));
      const p = { id: `${A(e, 'number')}${fin ? 'F' : ''}`, n: +A(e, 'number'), sx: A(e, 'gender') && A(e, 'gender') !== 'A' ? A(e, 'gender') : '', d: +A(sw, 'distance'), rc: +A(sw, 'relaycount') || 1, s: STROKE[A(sw, 'stroke')] || A(sw, 'stroke') || 'L', ses: sn, hora: A(e, 'daytime') || '', fin,
        heatsMap: Object.fromEntries([...e.querySelectorAll('HEAT')].map((h) => [A(h, 'heatid'), +A(h, 'number')])),
        ag: [...e.querySelectorAll('AGEGROUP')].map((g) => ({ min: +(A(g, 'agemin') || -1), max: +(A(g, 'agemax') || -1), n: A(g, 'name') })).filter((g) => !(g.min < 0 && g.max < 0)), ent: [], res: [] };
      pr.push(p); byEv[A(e, 'eventid')] = p;
    });
  });
  const nad = {}; const clubs = {}; const sx = {};
  const leerRes = (el, k) => { const p = byEv[A(el, 'eventid')]; if (!p) return; const st = A(el, 'status'); const t = parseT(A(el, 'swimtime'));
    if ((!t && !st) || st === 'RJC' || st === 'WDR') return;   // v27.2: sin nadar (00:00:00.00), rechazada o retirada → no es un resultado; prueba aún sin nadar (00:00:00.00) → no es un resultado; así un LENEX de finales no borra las eliminatorias ya subidas
    const sp = [...el.querySelectorAll('SPLIT')].map((s) => [+A(s, 'distance'), parseT(A(s, 'swimtime'))]).filter((x) => x[1]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (t && sp[sp.length - 1] !== t) sp.push(t);
    p.res.push({ k, t: st ? null : t, sp: st ? [] : sp, pts: +A(el, 'points') || null, h: p.heatsMap[A(el, 'heatid')] || null, l: +A(el, 'lane') || null, st: st && st !== 'EXH' ? st : '', e: parseT(A(el, 'entrytime')) || null, ec: A(el, 'entrycourse') || '' }); };   // v27.13: e/ec = tiempo y piscina de inscripción (vienen en cada RESULT)
  d.querySelectorAll('CLUB').forEach((cl) => {
    const code = (A(cl, 'code') || slug(A(cl, 'shortname') || A(cl, 'name')).slice(0, 8)).toUpperCase(); clubs[code] = [A(cl, 'name') || A(cl, 'shortname') || code, 0, A(cl, 'nation')];
    cl.querySelectorAll(':scope > ATHLETES > ATHLETE').forEach((a) => {
      const yob = +(A(a, 'birthdate').slice(0, 4)) || 0; const k = nkey(A(a, 'lastname'), A(a, 'firstname'), yob);
      nad[k] ||= [A(a, 'firstname'), A(a, 'lastname'), yob, code, [], A(a, 'nation')]; clubs[code][1]++; sx[k] = A(a, 'gender');
      a.querySelectorAll('ENTRY').forEach((en) => { const p = byEv[A(en, 'eventid')]; if (!p || A(en, 'status') === 'WDR') return; p.ent.push({ k, t: parseT(A(en, 'entrytime')), c: A(en, 'entrycourse') || '', h: p.heatsMap[A(en, 'heatid')] || 0, l: +A(en, 'lane') || 0 }); if (!nad[k][4].includes(p.id)) nad[k][4].push(p.id); if (!p.sx) p._g = (p._g || '') + A(a, 'gender'); });
      a.querySelectorAll('RESULT').forEach((r) => { leerRes(r, k); const p = byEv[A(r, 'eventid')]; if (p && !nad[k][4].includes(p.id)) nad[k][4].push(p.id); });
    });
    cl.querySelectorAll(':scope > RELAYS > RELAY').forEach((rl) => {
      const k = `r_${code}_${A(rl, 'number') || 1}${A(rl, 'gender') || ''}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
      nad[k] ||= [`${clubs[code][0]}${A(rl, 'number') && A(rl, 'number') !== '1' ? ' ' + A(rl, 'number') : ''}`, '', 0, code, []];
      rl.querySelectorAll('ENTRY').forEach((en) => { const p = byEv[A(en, 'eventid')]; if (!p || A(en, 'status') === 'WDR') return; p.ent.push({ k, t: parseT(A(en, 'entrytime')), c: A(en, 'entrycourse') || '', h: p.heatsMap[A(en, 'heatid')] || 0, l: +A(en, 'lane') || 0 }); if (!nad[k][4].includes(p.id)) nad[k][4].push(p.id); if (!p.sx) p.sx = A(rl, 'gender'); });
      rl.querySelectorAll('RESULT').forEach((r) => { leerRes(r, k); const p = byEv[A(r, 'eventid')]; if (p && !nad[k][4].includes(p.id)) nad[k][4].push(p.id); });
    });
  });
  pr.forEach((p) => {
    if (!p.sx) { const g = p._g || ''; p.sx = g.includes('F') && g.includes('M') ? 'X' : g.includes('F') ? 'F' : 'M'; } delete p._g;
    const nh = Math.max(0, ...Object.values(p.heatsMap)); p.heats = Array.from({ length: nh }, (_, i) => p.ent.filter((x) => x.h === i + 1).map((x) => ({ k: x.k, l: x.l })));
    delete p.heatsMap;
  });
  const course = A(m, 'course'); const city = A(m, 'city');
  return { nombre: A(m, 'name'), lugar: city.replace(/\s*\d{1,2}:\d{2}\s*/, '').trim(), piscina: /LCM/i.test(course) ? 50 : 25, sesiones: ses, pruebas: pr, nad, clubs, conRes: pr.some((p) => p.res.length) };
}

async function guardarLenex(cp, lx) {
  const api = C().api; const id = cp.id; const ops = [];
  const prev = Object.fromEntries((cp.pruebas || []).map((p) => [String(p.id), p]));
  const pruebas = lx.pruebas.map((p, i) => ({ id: p.id, n: p.n, sx: p.sx, d: p.d, rc: p.rc, s: p.s, ses: p.ses, ord: i, hora: p.hora || prev[p.id]?.hora || '', fin: p.fin, nh: p.heats.length, ne: p.ent.length,
    est: p.res.length ? 'ofi' : prev[p.id]?.est || 'pend' }));
  for (const p of lx.pruebas) {
    const data = { id: p.id, ag: p.ag };
    if (p.ent.length) { data.ent = p.ent.map(({ k, t, c }) => ({ k, t, ...(c ? { c } : {}) })); data.heats = p.heats.map((c) => ({ c })); }
    if (p.res.length) { data.res = p.res; data.est = 'ofi'; }
    ops.push({ col: `lehiaketak/${id}/pruebak`, id: String(p.id), data });
  }
  ops.push({ col: `lehiaketak/${id}/datos`, id: 'idx', data: { nad: Object.fromEntries(Object.entries(lx.nad).map(([k, n]) => [k, [n[0], n[1], n[2], n[3], n[4].join(','), n[5] || '']])), clubs: lx.clubs }, merge: true });
  Object.entries(lx.nad).forEach(([k, n]) => { if (!k.startsWith('r_')) ops.push({ col: 'lehNad', id: k, data: { n: `${n[0]} ${n[1]}`.trim(), cl: lx.clubs[n[3]]?.[0] || n[3] || '', y: n[2] || 0 }, union: ['c', n[4].map((pid) => `${id}|${pid}`)] }); });   // v27: nombre, club y año para vincular fichas
  await api.colBatch(ops);
  const meta = { pruebas, sesiones: lx.sesiones, lenex: { ...(cp.lenex || {}), [lx.conRes ? 'res' : 'ins']: Date.now() } };
  if (!cp.lugar && lx.lugar) meta.lugar = lx.lugar;
  await api.colSet('lehiaketak', id, meta);
  const s = st(); delete s.idx[id]; Object.keys(s.pr).forEach((k) => k.startsWith(id + '|') && delete s.pr[k]); s.hist = {};
  return tx(`LENEXa igota: ${pruebas.length} proba, ${Object.keys(lx.nad).length} igerilari/erreleboa${lx.conRes ? ', emaitzekin' : ''}.`, `LENEX subido: ${pruebas.length} pruebas, ${Object.keys(lx.nad).length} nadadores/relevos${lx.conRes ? ', con resultados' : ''}.`);
}

// =====================================================================
//  v27 (ítem 111) · SUBIR RESULTADOS EN 2 PASOS
//  Para la dirección de competición, el personal GIF y la gestión arbitral:
//  1) elegir el LENEX exportado de Meet Manager; 2) confirmar la competición
//  (la app la reconoce por la fecha o la crea sola con los datos del archivo).
// =====================================================================
async function vIgo(view, alive) {
  const st0 = (st().igo ||= {});
  const paso1 = () => {
    view.innerHTML = back(H()) + `<h1 class="lk-h1">⬆️ ${tx('Emaitzak igo', 'Subir resultados')}</h1>
      <div class="card lk-steps"><b>${tx('Meet Manager-en:', 'En Meet Manager:')}</b><ol><li>${tx('Esportatu › Lenex › Emaitzak', 'Exportar › Lenex › Resultados')}</li><li>${tx('Gorde fitxategia (.lxf) ordenagailuan edo mugikorrean', 'Guarda el archivo (.lxf) en el ordenador o en el móvil')}</li><li>${tx('Aukeratu hemen', 'Elígelo aquí')} 👇</li></ol></div>
      <label class="lk-drop" id="lk-drop"><span class="big">📄</span><b>${tx('Sakatu LENEX fitxategia aukeratzeko', 'Toca para elegir el archivo LENEX')}</b><small>.lxf · .lef · ${tx("hainbat batera aukera daitezke", "puedes elegir varios a la vez")}</small><input type="file" accept=".lxf,.lef,.xml,.zip" id="lk-file" multiple style="display:none"></label>
      <p class="fine">${tx('Izen-emateen LENEXa ere igo daiteke (txapelketa aurretik): probak, serieak eta igerilariak sortzen ditu.', 'También puedes subir el LENEX de inscripciones (antes de la competición): crea las pruebas, series y nadadores.')}</p>`;
    const inp = view.querySelector('#lk-file'); const drop = view.querySelector('#lk-drop');
    const leer = async (f) => { if (!f) return; drop.innerHTML = `<span class="big">⏳</span><b>${tx('Irakurtzen…', 'Leyendo…')}</b>`; try { st0.lx = await leerLenex(f); st0.nombreArchivo = f.name; await paso2(); } catch (e) { toastErr(e); paso1(); } };
    const elegir = (fs) => { fs = [...(fs || [])]; if (fs.length > 1) masivo(fs); else leer(fs[0]); };   // v27.18: varios archivos = subida masiva
    inp.onchange = (e) => elegir(e.target.files);
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
    drop.addEventListener('drop', (e) => { e.preventDefault(); elegir(e.dataTransfer.files); });
  };
  const paso2 = async () => {
    const lx = st0.lx; const fechas = (lx.sesiones || []).map((s) => s.fecha).filter(Boolean).sort();
    const f0 = fechas[0] || isoDay(); const f1 = fechas[fechas.length - 1] || f0;
    const l = await comps(true); if (!alive()) return;
    const cand = l.filter((c) => c.fecha <= f1 && (c.fechaFin || c.fecha) >= f0);
    const dc = destinoCal(await compsCalendario(), lx, f0, f1); if (!alive()) return;   // v27.18: nombre del calendario
    const nRes = lx.pruebas.reduce((s, p) => s + p.res.length, 0); const nNad = Object.keys(lx.nad).filter((k) => !k.startsWith('r_')).length;
    view.innerHTML = back(H()) + `<h1 class="lk-h1">⬆️ ${tx('Emaitzak igo', 'Subir resultados')}</h1>
      <div class="card"><b>📄 ${esc(lx.nombre || st0.nombreArchivo)}</b><div class="fine">${dmy(f0)}${f1 !== f0 ? ' – ' + dmy(f1) : ''} · ${esc(lx.lugar || '')} · ${lx.piscina} m<br>${lx.pruebas.length} ${tx('proba', 'pruebas')} · ${nNad} ${tx('igerilari', 'nadadores')} · ${nRes ? `<b class="dn">${nRes} ${tx('emaitza', 'resultados')}</b>` : `<b>${tx('emaitzarik gabe (izen-emateak)', 'sin resultados (inscripciones)')}</b>`}</div></div>
      <h2 class="lk-grp">${tx('Zein txapelketatakoa da?', '¿De qué competición es?')}</h2>
      <form id="lk-ig">${cand.map((c, i) => `<label class="card mi-row" style="cursor:pointer"><input type="radio" name="c" value="${esc(c.id)}" ${i === 0 ? 'checked' : ''} style="width:22px;height:22px"><span class="mi-t"><strong>${esc(cName(c))}</strong><small>${dmy(c.fecha)} · ${esc(c.lugar || '')} · ${(c.pruebas || []).length} ${tx('proba', 'pruebas')}${c.lenex?.res ? ' · ' + tx('emaitzak badaude: osatu egingo dira (proba berriak gehitu, besteak mantendu)', 'ya tiene resultados: se completarán (se añaden las pruebas nuevas y se mantienen las demás)') : ''}</small></span></label>`).join('')}
        <label class="card mi-row" style="cursor:pointer"><input type="radio" name="c" value="" ${cand.length ? '' : 'checked'} style="width:22px;height:22px"><span class="mi-t"><strong>＋ ${tx('Txapelketa berria sortu', 'Crear competición nueva')}</strong><small>${tx('Fitxategiko datuekin', 'Con los datos del archivo')}</small></span></label>
        <div id="lk-nueva" ${cand.length ? 'hidden' : ''}>${dc ? `<p class="fine">📅 ${tx('Izenak egutegitik hartuta', 'Nombres tomados del calendario')}</p>` : ''}<label>${tx('Izena euskaraz', 'Nombre en euskera')}<input name="eu" value="${esc(dc?.eu || lx.nombre || '')}"></label><label>${tx('Izena gaztelaniaz', 'Nombre en castellano')}<input name="es" value="${esc(dc?.es || lx.nombre || '')}"></label></div>
        <button class="btn">⬆️ ${tx('Igo', 'Subir')}</button> <button type="button" class="btn secondary" data-otro>${tx('Beste fitxategi bat', 'Otro archivo')}</button></form>`;
    const f = view.querySelector('#lk-ig');
    f.querySelectorAll('[name=c]').forEach((r) => (r.onchange = () => { view.querySelector('#lk-nueva').hidden = !!f.querySelector('[name=c]:checked').value; }));
    view.querySelector('[data-otro]').onclick = () => { st0.lx = null; paso1(); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = f.querySelector('.btn'); b.disabled = true; b.textContent = '⏳ ' + tx('Igotzen…', 'Subiendo…');
      try {
        let id = f.querySelector('[name=c]:checked').value; let cp;
        if (!id) {
          const nom = f.eu.value.trim() || lx.nombre || 'Lehiaketa';
          id = `c${f0.replace(/-/g, '')}-${slug(nom).slice(0, 24)}`;
          cp = { id, nombre_eu: nom, nombre_es: f.es.value.trim() || nom, fecha: f0, fechaFin: f1, piscina: lx.piscina, lugar: dc?.lugar || lx.lugar || '', carpeta: '', lectura: false, pub: true, pruebas: [], creadoPor: C().S.user.uid };
          await C().api.colSet('lehiaketak', id, cp);
        } else cp = await comp(id, true);
        const msg = await guardarLenex(cp, lx); st().comps = null; delete st().comp[id]; st0.lx = null;
        view.innerHTML = back(H()) + `<div class="card lk-ok"><span class="big">✅</span><b>${esc(msg)}</b><p class="fine">${tx('Jada ikusgai daude aplikazioan. Igerilariei jarraitzen dietenek beren marketan ikusiko dituzte.', 'Ya se ven en la app. Quien sigue a esos nadadores los verá en sus marcas.')}</p>
          <a class="btn" href="${H(id)}">👁 ${tx('Txapelketa ikusi', 'Ver la competición')}</a> <button type="button" class="btn secondary" data-otro2>⬆️ ${tx('Beste bat igo', 'Subir otro')}</button></div>`;
        view.querySelector('[data-otro2]').onclick = () => paso1();   // v27.3: el enlace iba a la misma dirección y no hacía nada
      } catch (err) { toastErr(err); b.disabled = false; b.textContent = '⬆️ ' + tx('Igo', 'Subir'); }
    };
  };
  // v27.18: subida masiva. Cada archivo va a su competición: la que ya existe en la app (misma fecha y, si hay varias, mismo lugar)
  // o una nueva con el nombre del calendario en euskera y castellano (y la sede si la jornada tiene varias).
  const masivo = async (files) => {
    view.innerHTML = back(H()) + `<h1 class="lk-h1">⬆️ ${tx('Hainbat fitxategi igo', 'Subir varios archivos')}</h1>${loading()}<p class="muted" id="lk-m-prog"></p>`;
    const [l, cal] = await Promise.all([comps(true), compsCalendario()]); if (!alive()) return;
    const items = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; const pr = view.querySelector('#lk-m-prog'); if (pr) pr.textContent = `${tx('Irakurtzen', 'Leyendo')} ${i + 1}/${files.length}: ${f.name}`;
      try {
        const lx = await leerLenex(f); const fs = (lx.sesiones || []).map((x) => x.fecha).filter(Boolean).sort();
        const f0 = fs[0] || isoDay(); const f1 = fs[fs.length - 1] || f0;
        const ex = l.filter((c) => c.fecha <= f1 && (c.fechaFin || c.fecha) >= f0);
        // si ese día hay varias competiciones o sedes en el calendario, el lugar debe coincidir (cada sede tiene su archivo)
        const varias = ex.length > 1 || cal.filter((c) => c.inicio <= f1 && (c.fin || c.inicio) >= f0).reduce((n, c) => n + Math.max(1, (c.sedes || []).length), 0) > 1;
        const exL = varias ? ex.filter((c) => mismoLugar(c.lugar, lx.lugar)) : ex;
        const dc = destinoCal(cal, lx, f0, f1);
        const nRes = lx.pruebas.reduce((a, p) => a + p.res.length, 0);
        items.push({ f, lx, f0, f1, nRes, ok: true, ex: exL.length === 1 ? exL[0] : null, dc, duda: exL.length > 1 });
      } catch (e) { items.push({ f, err: e.message || String(e), ok: false }); }
      if (!alive()) return;
    }
    items.sort((a, b) => String(a.f0 || '').localeCompare(String(b.f0 || '')) || (a.nRes || 0) - (b.nRes || 0));
    // archivos del mismo día y lugar (eliminatorias + finales) van a la misma competición nueva
    const clave = (it) => it.ex ? 'e:' + it.ex.id : `n:${it.f0}:${slug(it.dc ? it.dc.eu : it.lx.nombre || '').slice(0, 24)}:${slug(it.dc?.sede || '')}`;
    const dest = (it) => it.ex ? `🔁 ${esc(cName(it.ex))} <small>(${tx('badago: osatu egingo da', 'ya existe: se completará')})</small>`
      : it.dc ? `＋ <b>${esc(it.dc.eu)}</b><br><small>${esc(it.dc.es)}</small> <span class="lk-b ok">📅 ${tx('egutegitik', 'del calendario')}</span>`
        : `＋ <b>${esc(it.lx.nombre || it.f.name)}</b> <span class="lk-b warn">⚠ ${tx('ez dago egutegian: fitxategiko izena', 'no está en el calendario: nombre del archivo')}</span>`;
    const pinta = () => {
      view.innerHTML = back(H()) + `<h1 class="lk-h1">⬆️ ${tx('Hainbat fitxategi igo', 'Subir varios archivos')}</h1>
        <p class="muted">${items.length} ${tx('fitxategi. Bakoitza bere txapelketara doa; izenak egutegitik hartzen dira euskaraz eta gaztelaniaz. Kendu marka igo nahi ez duzunari.', 'archivos. Cada uno va a su competición; los nombres se toman del calendario en euskera y castellano. Desmarca el que no quieras subir.')}</p>
        <form id="lk-m">${items.map((it, i) => `<label class="card lk-m-row ${it.ok ? '' : 'bad'}" data-i="${i}"><input type="checkbox" name="i${i}" ${it.ok && !it.duda ? 'checked' : ''} ${it.ok ? '' : 'disabled'}>
          <span class="tx"><small class="fn">📄 ${esc(it.f.name)}</small>${it.ok ? `<span class="d">${dest(it)}</span><small>${dmy(it.f0)}${it.f1 !== it.f0 ? ' – ' + dmy(it.f1) : ''} · ${esc(it.dc?.lugar || it.lx.lugar || '')} · ${it.lx.piscina} m · ${it.lx.pruebas.length} ${tx('proba', 'pruebas')} · ${it.nRes ? `${it.nRes} ${tx('emaitza', 'resultados')}` : tx('izen-emateak', 'inscripciones')}</small>${it.duda ? `<small class="warn">⚠ ${tx('Egun horretan txapelketa bat baino gehiago daude aplikazioan: igo banaka.', 'Ese día hay más de una competición en la app: súbelo suelto.')}</small>` : ''}` : `<small class="warn">❌ ${esc(it.err)}</small>`}</span>
          <span class="st" id="lk-m-st${i}"></span></label>`).join('')}
        <button class="btn">⬆️ ${tx('Markatutakoak igo', 'Subir los marcados')}</button></form>`;
      const fm = view.querySelector('#lk-m');
      fm.onsubmit = async (e) => {
        e.preventDefault(); const b = fm.querySelector('.btn'); b.disabled = true; fm.querySelectorAll('input').forEach((x) => (x.disabled = true));
        const creadas = {}; let bien = 0; let mal = 0;
        for (let i = 0; i < items.length; i++) {
          const it = items[i]; const stEl = view.querySelector('#lk-m-st' + i);
          if (!it.ok || !fm['i' + i]?.checked) { if (stEl) stEl.textContent = '—'; continue; }
          if (stEl) stEl.textContent = '⏳'; b.textContent = `⏳ ${tx('Igotzen', 'Subiendo')} ${i + 1}/${items.length}…`;
          try {
            const k = clave(it); let cp;
            if (it.ex) cp = await comp(it.ex.id, true);
            else if (creadas[k]) cp = await comp(creadas[k], true);
            else {
              const eu = it.dc?.eu || it.lx.nombre || 'Lehiaketa'; const es = it.dc?.es || eu;
              const id = `c${it.f0.replace(/-/g, '')}-${slug(eu).slice(0, 24)}${it.dc?.sede ? '-' + slug(it.dc.sede).slice(0, 12) : ''}`;
              const prev = await comp(id, true).catch(() => null);
              cp = prev || { id, nombre_eu: eu, nombre_es: es, fecha: it.f0, fechaFin: it.f1, piscina: it.lx.piscina, lugar: it.dc?.lugar || it.lx.lugar || '', carpeta: '', lectura: false, pub: true, pruebas: [], creadoPor: C().S.user.uid };
              if (!prev) await C().api.colSet('lehiaketak', id, cp);
              creadas[k] = id;
            }
            const msg = await guardarLenex(cp, it.lx); delete st().comp[cp.id]; bien++;
            if (stEl) { stEl.textContent = '✅'; stEl.title = msg; }
          } catch (err) { mal++; if (stEl) { stEl.textContent = '❌'; stEl.title = err.message || String(err); } }
          if (!alive()) return;
        }
        st().comps = null;
        b.outerHTML = `<div class="card lk-ok"><span class="big">${mal ? '⚠️' : '✅'}</span><b>${bien} ${tx('fitxategi igota', 'archivos subidos')}${mal ? ` · ${mal} ${tx('akatsekin (pasatu ❌ gainetik)', 'con error (toca ❌ para ver por qué)')}` : ''}</b>
          <a class="btn" href="${H()}">👁 ${tx('Txapelketak ikusi', 'Ver las competiciones')}</a> <button type="button" class="btn secondary" data-otro3>⬆️ ${tx('Gehiago igo', 'Subir más')}</button></div>`;
        view.querySelector('[data-otro3]').onclick = () => paso1();
        view.querySelectorAll('.lk-m-row .st').forEach((x) => { if (x.title) x.onclick = (ev) => { ev.preventDefault(); C().toast(x.title, x.textContent === '❌' ? 'error' : 'ok'); }; });
      };
    };
    pinta();
  };
  if (st0.lx) return paso2();
  paso1();
}
// v27.18: ¿qué competición del calendario es este LENEX? Misma fecha; si ese día hay varias o una con varias sedes, por el lugar.
const LUG_ALIAS = [[/san sebastian/g, 'donostia'], [/mondragon/g, 'arrasate'], [/fuenterrabia/g, 'hondarribia'], [/renteria/g, 'errenteria'], [/pasajes/g, 'pasaia'], [/onate/g, 'onati'], [/vergara/g, 'bergara'], [/guetaria/g, 'getaria'], [/motrico/g, 'mutriku'], [/placencia/g, 'soraluze'], [/salinas de leniz/g, 'leintz gatzaga']];
const normL = (x) => LUG_ALIAS.reduce((t, [r, v]) => t.replace(r, v), String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\d{1,2}[:.]\d{2}/g, ' ').replace(/[^a-z]+/g, ' ').trim());
function mismoLugar(a, b) { const x = normL(a); const y = normL(b); if (!x || !y) return false; return x.includes(y) || y.includes(x) || x.split(' ').some((w) => w.length > 3 && y.split(' ').includes(w)); }
function destinoCal(cal, lx, f0, f1) {
  const c1 = (cal || []).filter((c) => c.inicio <= f1 && (c.fin || c.inicio) >= f0);
  const sedeDe = (c) => (c.sedes || []).find((s) => mismoLugar(s.lugar || s.sede, lx.lugar));
  let c = null; let sede = null;
  if (c1.length === 1) { c = c1[0]; sede = sedeDe(c) || (c.sedes?.length === 1 ? c.sedes[0] : null); }
  else if (c1.length > 1) { c = c1.find((x) => sedeDe(x)) || null; sede = c ? sedeDe(c) : null; }
  if (!c) return null;
  const lug = String(sede?.lugar || sede?.sede || '').trim();
  const lugT = lug ? lug.charAt(0).toUpperCase() + lug.slice(1).toLowerCase() : '';
  const varias = (c.sedes || []).length > 1 && lugT;
  return { eu: c.nombre + (varias ? ' · ' + lugT : ''), es: (c.nombre_es || c.nombre) + (varias ? ' · ' + lugT : ''), lugar: lugT || lx.lugar || '', sede: varias ? lugT : '' };
}

// v27: lo que usa la zona CTGN (ctgn-lk.js)
export const LK = { comps, comp, idx, prueba, historial, ordenRes, heatsDe, pidsDe, pName, pShort, cName, estado, nomDe, clubDe, evCode, misNotas, notaId, H, ST, lab };

