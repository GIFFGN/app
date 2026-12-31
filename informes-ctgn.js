// =====================================================================
//  v18 · INFORMES VISUALES DEL CTGN (diario, semanal, mensual, anual)
//  Gráficas SVG propias (sin librerías). Cada persona se compara con su
//  propia línea base (los 28 días anteriores al periodo).
//  Colores: antes = azul, después = naranja (se distinguen con daltonismo).
// =====================================================================
import { tx, esc, addDays, isoDay, es } from './ext-common.js';

const mean = (l) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null);
const sd = (l) => { const m = mean(l); return l.length > 1 ? Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1)) : 0; };
const r1 = (v) => (v == null || Number.isNaN(v) ? '—' : (Math.round(v * 10) / 10).toLocaleString('es-ES'));
const pct = (v) => (v == null ? '—' : Math.round(v * 100) + ' %');
const dow = (s) => (new Date(s + 'T12:00:00').getDay() + 6) % 7;
const MES = () => (es() ? ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] : ['urt', 'ots', 'mar', 'api', 'mai', 'eka', 'uzt', 'abu', 'ira', 'urr', 'aza', 'abe']);
const DIAS = () => (es() ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['Al', 'Ar', 'Az', 'Og', 'Or', 'Lr', 'Ig']);
const dm = (s) => `${+s.slice(8)} ${MES()[+s.slice(5, 7) - 1]}`;
const epley = (kg, reps) => (reps <= 1 ? kg : kg * (1 + reps / 30));
const TD = () => ({ entrenamiento: ['#2a7fd4', '🏊', tx('Entrenamendua', 'Entrenamiento')], competicion: ['#d4a017', '🏅', tx('Txapelketa', 'Competición')],
  descanso: ['#8fd19e', '🌿', tx('Atsedena', 'Descanso')], sin: ['url(#ir-hz)', '', tx('Daturik gabe', 'Sin datos')] });

// ---------------------------------------------------------------------
//  Datos: un registro por deportista y día (medias si hubo varias sesiones)
// ---------------------------------------------------------------------
function preparar({ ath, bien, ciclos, tipoDia, cicloColores }) {
  const by = {}; for (const x of bien) (by[x.uid + '|' + x.dia] ||= []).push(x);
  const fases = {}; for (const a of ath) if (a.sexo === 'F') { const cy = ciclos.find((c) => c.id === a.id); fases[a.id] = cicloColores(cy?.dias || {}); }
  const REC = [];
  for (const k of Object.keys(by)) {
    const l = by[k]; const [u, d] = k.split('|');
    const pre = (f) => mean(l.map((x) => x.pre?.[f] ?? x.rest?.[f]).filter((v) => v != null));
    const post = (f) => mean(l.map((x) => x.post?.[f]).filter((v) => v != null));
    const carga = l.reduce((s, x) => s + (x.post?.carga || 0), 0); const fz = fases[u]?.[d];
    REC.push({ u, d, tipo: tipoDia(l), pc: pre('c'), pa: pre('a'), qc: post('c'), qa: post('a'), e: post('e'), m: l.reduce((s, x) => s + (x.post?.m || 0), 0) || null, carga: carga || null,
      fase: fz === 'pre' ? 'previos' : ['reg', 'dia', 'fin'].includes(fz) ? 'regla' : 'resto', ses: l.filter((x) => x.post).length });
  }
  return REC;
}

// ---------------------------------------------------------------------
//  Gráficas
// ---------------------------------------------------------------------
const tipD = (t) => ` data-tip="${String(t).replace(/"/g, '&quot;')}"`;
function axisY(W, H, L, T, min, max, step, fmt = r1) { let s = ''; for (let v = min; v <= max + 1e-9; v += step) { const y = T + H - (v - min) / (max - min) * H; s += `<line x1="${L}" x2="${L + W}" y1="${y}" y2="${y}" stroke="#e8edf2"/><text x="${L - 6}" y="${y + 3.5}" text-anchor="end">${fmt(v)}</text>`; } return s; }
function line({ labels, series, min, max, step, band, marks = [], h = 190, fmt, endLab = true, tipLab }) {
  const L = 38; const R = endLab ? 78 : 10; const T = 10; const B = 26; const W = 640 - L - R; const H = h - T - B; const n = labels.length;
  const X = (i) => L + (n === 1 ? W / 2 : i * W / (n - 1)); const Y = (v) => T + H - (Math.max(min, Math.min(max, v)) - min) / (max - min) * H;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg">` + axisY(W, H, L, T, min, max, step, fmt);
  marks.forEach((m) => { s += `<line x1="${X(m.i)}" x2="${X(m.i)}" y1="${T}" y2="${T + H}" stroke="${m.c || '#c9a227'}" stroke-dasharray="3 3"/><text x="${X(m.i)}" y="${T + 8}" text-anchor="middle" style="font-size:12px">${m.t}</text>`; });
  if (band) { const up = band.hi.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean); const lo = band.lo.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean).reverse(); if (up.length > 1) s += `<path d="M${up.concat(lo).map((p) => p.join(',')).join('L')}Z" fill="${band.c}" opacity=".16"/>`; }
  const sk = Math.max(1, Math.ceil(n / 12)); labels.forEach((l, i) => { if (i % sk === 0 || (i === n - 1 && (n - 1) % sk >= sk / 2)) s += `<text x="${X(i)}" y="${h - 8}" text-anchor="middle">${l}</text>`; });
  const usados = [];
  series.forEach((se) => {
    let d = ''; se.v.forEach((v, i) => { if (v == null) return; d += (d && (se.join || se.v[i - 1] != null) ? 'L' : 'M') + X(i) + ',' + Y(v); });
    s += `<path d="${d}" fill="none" stroke="${se.c}" stroke-width="2" ${se.dash ? 'stroke-dasharray="6 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
    if (n <= 31) se.v.forEach((v, i) => { if (v != null) s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${n <= 13 ? 4 : 2.6}" fill="${se.c}" stroke="#fff" stroke-width="1.5"/>`; });
    const li = se.v.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0).pop();
    if (endLab && li != null && li >= 0) { let ly = Y(se.v[li]) + 4; usados.forEach((u) => { if (Math.abs(u - ly) < 13) ly = u + (ly < u ? -13 : 13); }); usados.push(ly); s += `<text x="${X(li) + 8}" y="${ly}" class="lab">${esc(se.n)}</text>`; }
  });
  const cw = W / Math.max(1, n - 1);
  labels.forEach((l, i) => { s += `<rect class="hit" x="${X(i) - cw / 2}" y="${T}" width="${cw}" height="${H}"${tipD(`<b>${tipLab ? tipLab[i] : l}</b><br>` + series.map((se) => `${esc(se.n)}: ${(fmt || r1)(se.v[i])}`).join('<br>') + (band && band.lo[i] != null ? `<br>${esc(band.n)}: ${r1(band.lo[i])}–${r1(band.hi[i])}` : ''))}/>`; });
  return s + '</svg>';
}
function hbars({ rows, max, fmt = r1, zone, ref, unit = '' }) {
  const L = 96; const W = 640 - L - 70; const rh = 22; const h = rows.length * rh + 18; const X = (v) => L + Math.min(v, max) / max * W;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg">`;
  if (zone) s += `<rect x="${X(zone[0])}" y="0" width="${X(zone[1]) - X(zone[0])}" height="${h - 16}" fill="#2e8b57" opacity=".1"/><text x="${(X(zone[0]) + X(zone[1])) / 2}" y="${h - 4}" text-anchor="middle">${zone[2]}</text>`;
  if (ref != null) s += `<line x1="${X(ref)}" x2="${X(ref)}" y1="0" y2="${h - 16}" stroke="#5f6b7a" stroke-dasharray="3 3"/>`;
  rows.forEach((r, i) => {
    const y = i * rh + 3; s += `<text x="${L - 8}" y="${y + 12}" text-anchor="end" class="lab">${esc(r.l)}</text>`;
    if (r.rng) s += `<rect x="${X(r.rng[0])}" y="${y + 2}" width="${Math.max(2, X(r.rng[1]) - X(r.rng[0]))}" height="${rh - 8}" rx="3" fill="#cfd8e3"/>`;
    s += `<rect x="${L}" y="${y + (r.rng ? 6 : 3)}" width="${Math.max(2, X(r.v) - L)}" height="${r.rng ? rh - 16 : rh - 10}" rx="4" fill="${r.c || '#257de0'}"/>`
      + `<text x="${Math.max(X(r.v), r.rng ? X(r.rng[1]) : 0) + 5}" y="${y + 12}">${r.txt || fmt(r.v) + unit}${r.ic || ''}</text><rect class="hit" x="0" y="${y - 2}" width="640" height="${rh}"${tipD(r.tip || `${esc(r.l)}: ${fmt(r.v)}${unit}`)}/>`;
  });
  return s + '</svg>';
}
function diverg({ rows, lim = 2, fmt = (v) => (v > 0 ? '+' : '') + r1(v) }) {
  const L = 96; const W = 640 - L - 40; const rh = 22; const h = rows.length * rh + 20; const X0 = L + W / 2; const X = (v) => X0 + Math.max(-lim, Math.min(lim, v)) / lim * W / 2;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg"><line x1="${X0}" x2="${X0}" y1="0" y2="${h - 18}" stroke="#5f6b7a"/>`;
  [-lim, -lim / 2, lim / 2, lim].forEach((v) => { s += `<text x="${X(v)}" y="${h - 4}" text-anchor="middle">${fmt(v)}</text>`; });
  rows.forEach((r, i) => {
    const y = i * rh + 3; s += `<text x="${L - 8}" y="${y + 12}" text-anchor="end" class="lab">${esc(r.l)}</text>`;
    if (r.v == null) { s += `<text x="${X0 + 6}" y="${y + 12}">${tx('daturik gabe', 'sin datos')}</text>`; return; }
    const x = X(r.v); s += `<rect x="${Math.min(x, X0)}" y="${y + 3}" width="${Math.max(2, Math.abs(x - X0))}" height="${rh - 10}" rx="4" fill="${r.v < 0 ? '#e0612b' : '#2a7fd4'}"/><text x="${r.v < 0 ? Math.min(x, X0) - 4 : x + 4}" y="${y + 12}" text-anchor="${r.v < 0 ? 'end' : 'start'}">${fmt(r.v)}</text><rect class="hit" x="0" y="${y - 2}" width="640" height="${rh}"${tipD(r.tip || esc(r.l) + ': ' + fmt(r.v))}/>`;
  });
  return s + '</svg>';
}
function dumbbell({ rows, min = 1, max = 5 }) {
  const L = 96; const W = 640 - L - 30; const rh = 24; const h = rows.length * rh + 20; const X = (v) => L + (v - min) / (max - min) * W;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg">`;
  for (let v = min; v <= max; v++) s += `<line x1="${X(v)}" x2="${X(v)}" y1="0" y2="${h - 18}" stroke="#e8edf2"/><text x="${X(v)}" y="${h - 4}" text-anchor="middle">${v}</text>`;
  rows.forEach((r, i) => {
    const y = i * rh + 11; s += `<text x="${L - 8}" y="${y + 4}" text-anchor="end" class="lab">${esc(r.l)}</text>`;
    if (r.a == null || r.b == null) { s += `<text x="${L}" y="${y + 4}">${r.why || tx('daturik gabe', 'sin datos')}</text>`; return; }
    s += `<line x1="${X(r.a)}" x2="${X(r.b)}" y1="${y}" y2="${y}" stroke="${r.b < r.a ? '#e0612b' : '#2a7fd4'}" stroke-width="3" stroke-linecap="round"/><circle cx="${X(r.a)}" cy="${y}" r="7" fill="#257de0" stroke="#fff" stroke-width="2"/><rect x="${X(r.b) - 4}" y="${y - 4}" width="8" height="8" rx="2" fill="#f47230" stroke="#fff" stroke-width="2"/><rect class="hit" x="0" y="${y - 11}" width="640" height="${rh}"${tipD(`${esc(r.l)}: ${tx('aurretik', 'antes')} ${r1(r.a)} → ${tx('ondoren', 'después')} ${r1(r.b)}`)}/>`;
  });
  return s + '</svg>';
}
function divColor(v) { const t = Math.max(-1, Math.min(1, v / 1.5)); const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k)); const m = [233, 236, 239]; return `rgb(${t < 0 ? mix(m, [224, 97, 43], -t) : mix(m, [42, 127, 212], t)})`; }
function heat({ rows, cols, cell }) {
  const L = 96; const cw = (640 - L) / cols.length; const rh = 24; const h = rows.length * rh + 22;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg"><defs><pattern id="ir-hz" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#f3f5f7"/><line x1="0" y1="0" x2="0" y2="6" stroke="#cfd6de" stroke-width="2"/></pattern></defs>`;
  cols.forEach((c, j) => { s += `<text x="${L + j * cw + cw / 2}" y="12" text-anchor="middle">${c}</text>`; });
  rows.forEach((r, i) => { const y = 18 + i * rh; s += `<text x="${L - 8}" y="${y + 15}" text-anchor="end" class="lab">${esc(r.l)}</text>`;
    cols.forEach((c, j) => { const k = cell(r, j); s += `<rect x="${L + j * cw + 1}" y="${y + 1}" width="${cw - 2}" height="${rh - 2}" rx="4" fill="${k.fill}"/>` + (k.t ? `<text x="${L + j * cw + cw / 2}" y="${y + 15}" text-anchor="middle" style="font-size:${cw < 26 ? 9 : 11}px;fill:#1d2b3a">${k.t}</text>` : '') + `<rect class="hit" x="${L + j * cw}" y="${y}" width="${cw}" height="${rh}"${tipD(k.tip)}/>`; }); });
  return s + '</svg>';
}
function cols({ labels, stacks, h = 180, max, step, fmt = (v) => Math.round(v) }) {
  const L = 38; const W = 640 - L - 8; const T = 8; const B = 24; const H = h - T - B; const n = labels.length; const bw = W / Math.max(1, n); const Y = (v) => T + H - Math.min(v, max) / max * H;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg">` + axisY(W, H, L, T, 0, max, step, fmt);
  labels.forEach((l, i) => {
    let acc = 0; const x = L + i * bw + bw * 0.18; const w = bw * 0.64; const parts = stacks.map((st) => ({ ...st, v: st.v[i] || 0 })); const tot = parts.reduce((t, p) => t + p.v, 0);
    const top = parts.map((q) => q.v > 0).lastIndexOf(true);
    parts.forEach((p, k) => { if (!p.v) return; const y0 = Y(acc); const y1 = Y(acc + p.v); s += `<rect x="${x}" y="${y1 + (acc ? 1 : 0)}" width="${w}" height="${Math.max(1, y0 - y1 - (acc ? 1 : 0))}" ${k === top ? 'rx="4"' : ''} fill="${p.c}"/>`; acc += p.v; });
    s += `<text x="${x + w / 2}" y="${h - 7}" text-anchor="middle">${l}</text><rect class="hit" x="${L + i * bw}" y="${T}" width="${bw}" height="${H}"${tipD(`<b>${l}</b><br>` + parts.map((p) => `${esc(p.n)}: ${fmt(p.v)}`).join('<br>') + (parts.length > 1 ? `<br>${tx('Guztira', 'Total')}: ${fmt(tot)}` : ''))}/>`;
  });
  return s + '</svg>';
}
function scatter({ pts, xl, xmax, r }) {
  const L = 38; const W = 640 - L - 10; const T = 8; const H = 190; const h = H + T + 30; const X = (v) => L + Math.min(v, xmax) / xmax * W; const Y = (v) => T + H - (v - 1) / 4 * H;
  let s = `<svg viewBox="0 0 640 ${h}" class="ir-svg">` + axisY(W, H, L, T, 1, 5, 1);
  [0, 0.25, 0.5, 0.75, 1].forEach((k) => { s += `<text x="${X(k * xmax)}" y="${T + H + 14}" text-anchor="middle">${Math.round(k * xmax)}</text>`; });
  s += `<text x="${L + W}" y="${h - 2}" text-anchor="end">${xl}</text>`;
  pts.forEach((p) => { s += `<circle cx="${X(p.x)}" cy="${Y(Math.max(1, Math.min(5, p.y + p.j)))}" r="4" fill="#257de0" opacity=".45"/>`; });
  if (pts.length > 2 && r != null) { const mx = mean(pts.map((p) => p.x)); const my = mean(pts.map((p) => p.y)); const den = pts.reduce((t, p) => t + (p.x - mx) ** 2, 0);
    if (den) { const b = pts.reduce((t, p) => t + (p.x - mx) * (p.y - my), 0) / den; const a = my - b * mx;
      s += `<line x1="${X(0)}" y1="${Y(a)}" x2="${X(xmax)}" y2="${Y(a + b * xmax)}" stroke="#f47230" stroke-width="2"/><text x="${X(xmax) - 4}" y="${Y(a + b * xmax) - 6}" text-anchor="end" class="lab">${tx('joera', 'tendencia')} (r = ${r1(r)})</text>`; } }
  return s + '</svg>';
}
function corr(xs, ys) { if (xs.length < 3) return null; const mx = mean(xs); const my = mean(ys); let n = 0; let a = 0; let b = 0; xs.forEach((x, i) => { n += (x - mx) * (ys[i] - my); a += (x - mx) ** 2; b += (ys[i] - my) ** 2; }); return a && b ? n / Math.sqrt(a * b) : null; }
const leg = (items) => `<div class="ir-leg">${items.map(([c, t, k]) => `<span><i class="ir-sw ${k || ''}" style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const tbl = (hd, rows) => `<table class="t ir-t"><tr>${hd.map((x) => `<th>${x}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
const card = (t, q, body, take, table) => `<section class="card ir-card">${table ? `<button type="button" class="ir-tb" data-ir-tb>${tx('Taula ikusi', 'Ver tabla')}</button>` : ''}<h3>${t}</h3><p class="ir-q">${q}</p>${body}${take ? `<p class="ir-take">👉 ${take}</p>` : ''}${table ? `<div class="ir-tbl" hidden>${table}</div>` : ''}</section>`;
const tile = (l, v, s) => `<div class="ir-tile"><small>${l}</small><b>${v}</b>${s ? `<i>${s}</i>` : ''}</div>`;
const how = (t, items) => `<details class="card ir-how"><summary>🧮 ${tx('Nola kalkulatzen da?', '¿Cómo se calcula?')} (${t})</summary><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></details>`;
const SEMI = () => ({ verde: ['✓', tx('Ondo', 'Bien')], ambar: ['!', tx('Bere oinarria baino okerrago', 'Algo peor que su base')], rojo: ['!!', tx('Bere oinarria baino askoz okerrago', 'Bastante peor que su base')], gris: ['–', tx('Daturik gabe', 'Sin datos')] });
const stIc = (s) => `<span class="ir-st ${s}" title="${SEMI()[s][1]}">${SEMI()[s][0]}</span>`;

// ---------------------------------------------------------------------
//  Informe
// ---------------------------------------------------------------------
export function informeVisual(o) {
  const { ath, rms, entrenos, tipo, desde, fin } = o; const HOY = isoDay(); const hasta = fin > HOY ? HOY : fin;
  const REC = preparar(o);
  const N = (u) => ath.find((a) => a.id === u)?.nombre || '—';
  const recs = (u, a, b) => REC.filter((r) => (u == null || r.u === u) && r.d >= a && r.d <= b);
  const base = (u, d0) => { const l = recs(u, addDays(d0, -28), addDays(d0, -1)); const c = l.map((x) => x.pc).filter((v) => v != null); const a = l.map((x) => x.pa).filter((v) => v != null); return { c: mean(c), a: mean(a) }; };
  const semaf = (u, a, b) => { const l = recs(u, a, b).filter((x) => x.pc != null); if (!l.length) return 'gris'; const B = base(u, a); if (B.c == null) return 'gris';
    const w = Math.min(mean(l.map((x) => x.pc)) - B.c, (mean(l.map((x) => x.pa).filter((v) => v != null)) ?? B.a) - B.a); return w < -1 ? 'rojo' : w < -0.5 ? 'ambar' : 'verde'; };
  const acwr = (u, d) => { const g = (a, b) => recs(u, a, b).reduce((s, x) => s + (x.carga || 0), 0); const cr = g(addDays(d, -27), d) / 4; return cr ? g(addDays(d, -6), d) / cr : null; };
  const nDias = (a, b) => { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) n++; return n; };
  const comps = new Set(REC.filter((r) => r.tipo === 'competicion').map((r) => r.d));
  const best = (u, x, hastaD) => Math.max(0, ...rms.filter((r) => r.uid === u && r.ejercicio === x && r.dia <= hastaD).map((r) => r.rm || epley(r.kg, r.reps)));
  if (!ath.length) return `<div class="card notice">${tx('Ez dago kirolaririk.', 'No hay deportistas.')}</div>`;
  let h = '';

  // ============================ DIARIO ============================
  if (tipo === 'diario') {
    const d = desde;
    const rows = ath.map((a) => ({ a, r: REC.find((x) => x.u === a.id && x.d === d), B: base(a.id, d), s: semaf(a.id, d, d) }));
    const reg = rows.filter((x) => x.r).length;
    const al = [];
    rows.forEach(({ a, r, B, s }) => {
      if (!r) { if (d === HOY) al.push(['gris', `${esc(a.nombre)}: ${tx('gaur ez du ezer erregistratu', 'hoy no ha registrado nada')}`]); return; }
      if (s === 'rojo') al.push(['rojo', `${esc(a.nombre)}: ${tx('ongizatea bere oinarritik askoz behera', 'bienestar bastante por debajo de su base')} (${tx('nekea', 'cansancio')} ${r1(r.pc)} / ${r1(B.c)})`]);
      if (r.pc != null && r.pc <= 2) al.push(['ambar', `${esc(a.nombre)}: ${tx('nekea', 'cansancio')} ${r1(r.pc)} ${tx('entrenatu aurretik', 'antes de entrenar')}`]);
      const w = acwr(a.id, d); if (w && w > 1.3) al.push(['ambar', `${esc(a.nombre)}: ${tx('karga-indizea', 'índice de carga')} ${r1(w)} (> 1,3)`]);
    });
    const rmn = rms.filter((x) => x.dia === d);
    const cyc = rows.filter((x) => x.a.sexo === 'F' && x.r && x.r.fase !== 'resto');
    h += `<div class="ir-tiles">${tile(tx('Erregistratu dute', 'Han registrado'), `${reg}/${ath.length}`, pct(reg / ath.length))}${tile(tx('Abisuak', 'Avisos'), al.length, al.length ? tx('behean', 'revisar abajo') : tx('dena ondo', 'todo bien'))}${tile(tx('RM berriak', 'RM nuevas'), rmn.length, '')}${tile(tx('Zikloaren berriak', 'Novedades del ciclo'), cyc.length, tx('kirolari', 'deportistas'))}</div>`;
    h += card(tx('Nola datoz gaur?', '¿Cómo llegan hoy?'), tx('Entrenatu aurreko nekea, bere aurreko 4 asteetako batez bestekoarekin alderatuta. Ezkerrera = ohi baino okerrago.', 'Cansancio antes de entrenar comparado con su propia media de las 4 semanas anteriores. Hacia la izquierda = peor de lo habitual en esa persona.'),
      diverg({ rows: rows.map(({ a, r, B }) => ({ l: a.nombre, v: r?.pc != null && B.c != null ? r.pc - B.c : null, tip: r?.pc != null ? `${esc(a.nombre)}: ${r1(r.pc)} · ${tx('oinarria', 'su base')} ${r1(B.c)}` : `${esc(a.nombre)}: ${tx('daturik gabe', 'sin datos')}` })) }) + leg([['#e0612b', tx('Oinarria baino okerrago', 'Peor que su base'), 'box'], ['#2a7fd4', tx('Oinarria baino hobeto', 'Mejor que su base'), 'box']]),
      tx('Pertsona bakoitza bere buruarekin alderatzen da.', 'Cada persona se compara consigo misma: un 3 puede ser bueno para una y malo para otra.'),
      tbl([tx('Kirolaria', 'Deportista'), tx('Gaur', 'Hoy'), tx('Oinarria', 'Su base'), tx('Aldea', 'Diferencia')], rows.map(({ a, r, B }) => [esc(a.nombre), r1(r?.pc), r1(B.c), r?.pc != null && B.c != null ? r1(r.pc - B.c) : '—'])));
    h += card(tx('Saioaren aurretik eta ondoren', 'Antes y después de la sesión'), tx('Nekea (1 = oso nekatuta · 5 = primeran). Zati gorriak: sartu baino nekatuago atera da.', 'Cansancio (1 = muy cansado/a · 5 = de maravilla). El tramo naranja indica que ha salido más cansado/a de lo que entró.'),
      leg([['#257de0', tx('Aurretik', 'Antes')], ['#f47230', tx('Ondoren', 'Después')]]) + dumbbell({ rows: rows.map(({ a, r }) => ({ l: a.nombre, a: r?.qc != null ? r.pc : null, b: r?.qc ?? null, why: r?.tipo === 'descanso' ? tx('atsedena', 'descanso') : null })) }), null,
      tbl([tx('Kirolaria', 'Deportista'), tx('Aurretik', 'Antes'), tx('Ondoren', 'Después'), tx('Esfortzua', 'Esfuerzo'), 'min'], rows.map(({ a, r }) => [esc(a.nombre), r1(r?.pc), r1(r?.qc), r1(r?.e), r?.m ?? '—'])));
    h += card(tx('Gaurko karga, ohikoarekin alderatuta', 'Carga de hoy frente a lo habitual'), tx('Karga = esfortzua (0-10) × minutuak. Banda grisa: bere karga arrunta (aurreko 4 asteetako egunen erdiko zatia).', 'Carga = esfuerzo (0-10) × minutos. La franja gris es su carga normal (la mitad central de sus días de las 4 semanas anteriores).'),
      hbars({ rows: rows.map(({ a, r }) => { const l = recs(a.id, addDays(d, -28), addDays(d, -1)).filter((x) => x.carga).map((x) => x.carga).sort((p, q) => p - q); const q = (k) => l[Math.floor(k * (l.length - 1))] || 0;
        return { l: a.nombre, v: r?.carga || 0, txt: !r ? tx('daturik gabe', 'sin datos') : r.tipo === 'descanso' ? tx('atsedena', 'descanso') : null, rng: l.length ? [q(0.25), q(0.75)] : null, tip: `${esc(a.nombre)}: ${r?.carga || 0} UA${l.length ? ` · ${tx('arrunta', 'normal')} ${q(0.25)}–${q(0.75)}` : ''}` }; }),
      max: Math.max(600, ...REC.filter((x) => x.d >= addDays(d, -28) && x.d <= d).map((x) => x.carga || 0)) * 1.05, fmt: (v) => Math.round(v), unit: ' UA' }), null);
    h += `<section class="card ir-card"><h3>${tx('Abisuak', 'Avisos')}</h3>${al.length ? al.map(([s, t]) => `<div class="ir-al">${stIc(s)}<span>${t}</span></div>`).join('') : `<p class="ir-q">${tx('Abisurik ez.', 'Sin avisos.')}</p>`}</section>`;
    if (rmn.length) h += `<section class="card ir-card"><h3>💪 ${tx('RM berriak', 'RM nuevas')}</h3>${rmn.map((x) => `<div class="ir-al">💪<span>${esc(N(x.uid))}: ${esc(x.ejercicio)} ${r1(x.kg)} kg × ${x.reps} → 1RM <b>${r1(x.rm || epley(x.kg, x.reps))} kg</b></span></div>`).join('')}</section>`;
    if (cyc.length) h += `<section class="card ir-card"><h3>🌸 ${tx('Zikloaren berriak', 'Novedades del ciclo')}</h3>${cyc.map((x) => `<div class="ir-al">🌸<span>${esc(x.a.nombre)}: ${x.r.fase === 'regla' ? tx('hilekoa', 'días de regla') : tx('aurreko egunak', 'días previos')}</span></div>`).join('')}</section>`;
    h += how(tx('egunekoa', 'diario'), [tx('<b>Oinarri-lerroa</b>: aurreko 28 egunetako bere erregistroen batez bestekoa.', '<b>Línea base</b> de cada persona: media de sus registros de los 28 días anteriores.'),
      tx('<b>Semaforoa</b>: oinarritik aldea (nekea edo aldartea, okerrena). Horia −0,5etik behera; gorria −1etik behera.', '<b>Semáforo</b>: la peor diferencia (cansancio o ánimo) con su base. Ámbar si baja más de 0,5; rojo si baja más de 1.'),
      tx('<b>Karga (UA)</b> = esfortzua 0-10 × minutuak (Foster-en sRPE metodoa).', '<b>Carga (UA, unidades arbitrarias)</b> = esfuerzo percibido 0-10 × minutos (método sRPE de Foster).'),
      tx('<b>Karga arrunta</b>: aurreko 28 egunetako eguneko kargaren 25. eta 75. pertzentilak.', '<b>Carga normal</b>: percentiles 25 y 75 de su carga diaria en los 28 días anteriores.'),
      tx('<b>Karga-indizea (ACWR)</b> = azken 7 egunetako karga ÷ azken 28 egunetako asteko batez bestekoa. Abisua 1,3tik gora.', '<b>Índice de carga (ACWR)</b> = carga de los últimos 7 días ÷ media semanal de los últimos 28 días. Aviso si pasa de 1,3.')]);
  }

  // ============================ SEMANAL ============================
  if (tipo === 'semanal') {
    const days = [...Array(7)].map((_, i) => addDays(desde, i)); const L = recs(null, desde, hasta); const prev = recs(null, addDays(desde, -7), addDays(desde, -1));
    const nd = days.filter((d) => d <= HOY).length; const cumpl = nd ? L.length / (ath.length * nd) : null;
    const carga = L.reduce((s, x) => s + (x.carga || 0), 0); const mC = mean(L.map((x) => x.pc).filter((v) => v != null)); const dC = mC != null && prev.length ? mC - mean(prev.map((x) => x.pc).filter((v) => v != null)) : null;
    h += `<div class="ir-tiles">${tile(tx('Betetzea', 'Cumplimiento'), pct(cumpl), tx('erregistroa duten egunak', 'días con registro'))}${tile(tx('Saioak', 'Sesiones'), L.reduce((s, x) => s + (x.ses || 0), 0), '')}${tile(tx('Taldearen karga', 'Carga del grupo'), Math.round(carga).toLocaleString('es-ES'), 'UA')}${tile(tx('Batez besteko nekea', 'Cansancio medio'), r1(mC), dC == null ? '' : `${dC >= 0 ? '▲' : '▼'} ${r1(Math.abs(dC))} ${tx('aurreko astearekiko', 'vs semana anterior')}`)}</div>`;
    h += card(tx('Astearen mapa', 'Mapa de la semana'), tx('Laukitxo bakoitza egun bat da. Koloreak oinarriarekiko nola iritsi zen (laranja = okerrago, urdina = hobeto); ikonoak, egun mota.', 'Cada casilla es un día. El color dice cómo llegó respecto a su base (naranja = peor, azul = mejor); el icono, qué tipo de día fue.'),
      leg([[divColor(-1.5), tx('Oinarria baino okerrago', 'Peor que su base'), 'box'], [divColor(0), tx('Ohi bezala', 'Como siempre'), 'box'], [divColor(1.5), tx('Oinarria baino hobeto', 'Mejor que su base'), 'box']])
      + heat({ rows: ath.map((a) => ({ l: a.nombre, a })), cols: days.map((d, i) => DIAS()[i] + ' ' + (+d.slice(8))), cell: (r, j) => {
        const d = days[j]; if (d > HOY) return { fill: '#fff', tip: dm(d) }; const x = REC.find((q) => q.u === r.a.id && q.d === d);
        if (!x) return { fill: 'url(#ir-hz)', tip: `${esc(r.l)} · ${dm(d)}: ${tx('daturik gabe', 'sin datos')}` };
        const B = base(r.a.id, desde); const v = x.pc != null && B.c != null ? ((x.pc + (x.pa ?? x.pc)) / 2) - ((B.c + (B.a ?? B.c)) / 2) : 0;
        return { fill: divColor(v), t: TD()[x.tipo][1], tip: `${esc(r.l)} · ${dm(d)}<br>${TD()[x.tipo][2]}<br>${tx('Nekea', 'Cansancio')} ${r1(x.pc)} · ${tx('aldartea', 'ánimo')} ${r1(x.pa)}<br>${tx('Oinarritik', 'Diferencia con su base')} ${r1(v)}` }; } })
      + `<div class="ir-leg">${Object.values(TD()).map((t) => `<span>${t[1] || '▨'} ${t[2]}</span>`).join('')}</div>`,
      tx('Begirada batean: nork ez duen erregistratzen (marratuak) eta nork dituen egun laranjak segidan.', 'Se ve de un vistazo quién falla en los registros (rayado) y quién encadena días en naranja.'));
    const gm = (k) => days.map((d) => { const l = L.filter((x) => x.d === d && x[k] != null); return l.length ? mean(l.map((x) => x[k])) : null; });
    const gsd = (k) => days.map((d) => { const l = L.filter((x) => x.d === d && x[k] != null).map((x) => x[k]); return l.length ? sd(l) : null; });
    const mc = gm('pc'); const sc = gsd('pc');
    h += card(tx('Taldearen nekea, egunez egun', 'Cansancio del grupo, día a día'), tx('Taldearen batez bestekoa entrenatu aurretik. Bandak zenbat desberdin dauden erakusten du (± desbideratze tipiko bat).', 'Media del grupo antes de entrenar. La franja muestra lo dispares que están (± una desviación típica).'),
      line({ labels: DIAS(), series: [{ n: tx('Nekea', 'Cansancio'), c: '#257de0', v: mc }], min: 1, max: 5, step: 1, band: { n: tx('Ohiko tartea', 'Rango habitual'), c: '#257de0', lo: mc.map((v, i) => (v == null ? null : Math.max(1, v - sc[i]))), hi: mc.map((v, i) => (v == null ? null : Math.min(5, v + sc[i]))) }, marks: days.map((d, i) => (comps.has(d) ? { i, t: '🏅' } : null)).filter(Boolean) }), null);
    h += card(tx('Taldearen aldartea, egunez egun', 'Ánimo del grupo, día a día'), tx('Taldearen batez bestekoa entrenatu aurretik (5 = primeran).', 'Media del grupo antes de entrenar (5 = de maravilla).'), line({ labels: DIAS(), series: [{ n: tx('Aldartea', 'Ánimo'), c: '#f47230', v: gm('pa') }], min: 1, max: 5, step: 1 }), null);
    h += card(tx('Karga-indizea (ACWR)', 'Índice de carga (ACWR)'), tx('Aste honetako karga, azken 4 asteetako batez bestekoarekin alderatuta. Banda berdea (0,8–1,3) eremu segurua da.', 'Carga de esta semana comparada con su media de las 4 últimas. La franja verde (0,8–1,3) es la zona segura.'),
      hbars({ rows: ath.map((a) => { const w = acwr(a.id, hasta); return { l: a.nombre, v: w || 0, txt: w == null ? tx('daturik gabe', 'sin datos') : null, c: w > 1.3 ? '#d64541' : w < 0.8 ? '#9aa5b1' : '#257de0', ic: w > 1.3 ? ' ⚠️' : '', tip: `${esc(a.nombre)}: ${r1(w)}` }; }), max: 2, zone: [0.8, 1.3, tx('eremu segurua 0,8–1,3', 'zona segura 0,8–1,3')], ref: 1 }),
      tx('1,3tik gora gainkarga arriskua handitzen da, batez ere nekea ere okertzen bada.', 'Por encima de 1,3 el riesgo de sobrecarga sube, sobre todo si el cansancio también empeora.'));
    const vol = {}; for (const e of entrenos) if (e.tipo === 'seco' && e.dia >= desde && e.dia <= fin) for (const x of e.ejercicios || []) vol[x.e] = (vol[x.e] || 0) + (Array.isArray(x.sr) && x.sr.length ? x.sr.reduce((s2, z) => s2 + (+z.r || 0), 0) : (x.s || 0) * (x.r || 0));   // v27.13: series con distintas repeticiones
    const vr = Object.entries(vol).map(([l, v]) => ({ l, v })).sort((p, q) => q.v - p.v);
    h += card(tx('Lehorreko bolumena ariketaka', 'Volumen en seco por ejercicio'), tx('Aste honetan argitaratutako lehorreko entrenamenduetako serieak × errepikapenak.', 'Series × repeticiones publicadas esta semana en los entrenamientos de seco.'),
      vr.length ? hbars({ rows: vr, max: Math.max(...vr.map((x) => x.v)) * 1.1, fmt: (v) => Math.round(v), unit: tx(' errep.', ' reps') }) : `<p class="ir-q">${tx('Ez dago lehorreko entrenamendurik aste honetan.', 'No hay entrenamientos de seco esta semana.')}</p>`, null);
    h += card(tx('Aurretik eta ondoren, asteko batez bestekoa', 'Antes y después, media de la semana'), tx('Kirolari bakoitzaren batez besteko nekea saioak hastean eta amaitzean.', 'Cansancio medio de cada deportista al empezar y al acabar sus sesiones.'),
      leg([['#257de0', tx('Aurretik', 'Antes')], ['#f47230', tx('Ondoren', 'Después')]]) + dumbbell({ rows: ath.map((a) => { const l = L.filter((r) => r.u === a.id && r.qc != null && r.pc != null); return { l: a.nombre, a: l.length ? mean(l.map((r) => r.pc)) : null, b: l.length ? mean(l.map((r) => r.qc)) : null }; }) }), null);
    h += how(tx('astekoa', 'semanal'), [tx('<b>Betetzea</b> = erregistroa duten egunak ÷ (kirolariak × egunak). %80tik behera, ondorioak ez dira hain fidagarriak.', '<b>Cumplimiento</b> = días con registro ÷ (deportistas × días). Si baja del 80 %, las conclusiones son menos fiables.'),
      tx('<b>Mapa</b>: eguneko (nekea + aldartea)/2 ken bere 28 eguneko oinarria.', '<b>Mapa</b>: (cansancio + ánimo)/2 del día menos su base de 28 días.'),
      tx('<b>Taldearen banda</b>: egun horretako batez bestekoa ± kirolarien arteko desbideratze tipikoa.', '<b>Franja del grupo</b>: media ± desviación típica de ese día entre deportistas.'),
      tx('<b>ACWR</b> = 7 eguneko karga ÷ (28 eguneko karga ÷ 4).', '<b>ACWR</b> = carga 7 días ÷ (carga 28 días ÷ 4).'),
      tx('<b>Bolumena</b> = argitaratutako ariketen serie guztien errepikapenen batura.', '<b>Volumen</b> = Σ repeticiones de todas las series de los ejercicios publicados.')]);
  }

  // ============================ MENSUAL ============================
  if (tipo === 'mensual') {
    const days = []; for (let d = desde; d <= fin; d = addDays(d, 1)) days.push(d);
    const mm = days.map((d) => { if (d > HOY) return null; const l = recs(null, addDays(d, -6), d).map((x) => x.pc).filter((v) => v != null); return l.length ? mean(l) : null; });
    const sdv = days.map((d) => { if (d > HOY) return null; const l = recs(null, addDays(d, -27), d).map((x) => x.pc).filter((v) => v != null); return l.length > 1 ? sd(l) : null; });
    const L = recs(null, desde, hasta);
    h += `<div class="ir-tiles">${tile(tx('Betetzea', 'Cumplimiento'), pct(L.length / (ath.length * Math.max(1, nDias(desde, hasta)))), '')}${tile(tx('Batez besteko nekea', 'Cansancio medio'), r1(mean(L.map((x) => x.pc).filter((v) => v != null))), '')}${tile(tx('Batez besteko aldartea', 'Ánimo medio'), r1(mean(L.map((x) => x.pa).filter((v) => v != null))), '')}${tile(tx('Txapelketa egunak', 'Días de competición'), days.filter((d) => comps.has(d)).length, '')}</div>`;
    h += card(tx('Nekearen joera (7 eguneko batez besteko mugikorra)', 'Tendencia del cansancio (media móvil de 7 días)'), tx('Egun txar solteen zarata kentzen du. Banda: taldearen ohiko aldakortasuna.', 'Quita el ruido de un día malo suelto. La franja es la variabilidad normal del grupo.'),
      line({ labels: days.map((d) => +d.slice(8)), tipLab: days.map(dm), series: [{ n: tx('Nekea', 'Cansancio'), c: '#257de0', v: mm }], min: 1, max: 5, step: 1, band: { n: tx('Aldakortasuna', 'Variabilidad'), c: '#257de0', lo: mm.map((v, i) => (v == null || sdv[i] == null ? null : Math.max(1, v - sdv[i]))), hi: mm.map((v, i) => (v == null || sdv[i] == null ? null : Math.min(5, v + sdv[i]))) }, marks: days.map((d, i) => (comps.has(d) ? { i, t: '🏅' } : null)).filter(Boolean) }), null);
    const dl = ath.map((a) => { const l = recs(a.id, desde, hasta).filter((x) => x.pc != null); const B = base(a.id, desde); return { l: a.nombre, v: l.length && B.c != null ? mean(l.map((r) => (r.pc + (r.pa ?? r.pc)) / 2)) - (B.c + (B.a ?? B.c)) / 2 : null }; }).sort((p, q) => (q.v ?? -9) - (p.v ?? -9));
    h += card(tx('Nor hobetzen da eta nor okertzen?', '¿Quién mejora y quién empeora?'), tx('Hilabeteko batez besteko ongizatea (nekea eta aldartea), aurreko 4 asteetako oinarriarekin alderatuta.', 'Bienestar medio del mes (cansancio y ánimo) frente a su base de las 4 semanas anteriores.'), diverg({ rows: dl, lim: 1.5 }), tx('Begiratu batez ere barra laranja luzeei.', 'Fíjate sobre todo en las barras naranjas largas.'));
    const weeks = []; for (let d = addDays(desde, -dow(desde)); d <= hasta; d = addDays(d, 7)) weeks.push(d);
    const wk = (w, t) => recs(null, w, addDays(w, 6)).filter((x) => x.tipo === t).reduce((s, x) => s + (x.carga || 0), 0);
    const mxW = Math.max(1, ...weeks.map((w) => wk(w, 'entrenamiento') + wk(w, 'competicion')));
    const stp = Math.pow(10, Math.floor(Math.log10(mxW))); const top = Math.ceil(mxW * 1.1 / stp) * stp;
    h += card(tx('Karga astez aste', 'Carga por semana'), tx('Talde osoaren kargaren batura.', 'Suma de la carga de todo el grupo.'),
      cols({ labels: weeks.map(dm), stacks: [{ n: tx('Entrenamendua', 'Entrenamiento'), c: '#2a7fd4', v: weeks.map((w) => wk(w, 'entrenamiento')) }, { n: tx('Txapelketa', 'Competición'), c: '#d4a017', v: weeks.map((w) => wk(w, 'competicion')) }], max: top, step: top / 4, fmt: (v) => Math.round(v).toLocaleString('es-ES') }) + leg([['#2a7fd4', tx('Entrenamendua', 'Entrenamiento'), 'box'], ['#d4a017', tx('Txapelketa', 'Competición'), 'box']]), null);
    const W = ath.filter((a) => a.sexo === 'F').map((a) => a.id); const LF = recs(null, addDays(desde, -60), hasta).filter((x) => W.includes(x.u) && x.pc != null);
    if (W.length) { const ph = ['previos', 'regla', 'resto']; const PN = { previos: tx('Aurreko egunak', 'Días previos'), regla: tx('Hilekoa', 'Regla'), resto: tx('Zikloaren gainerakoa', 'Resto del ciclo') };
      h += card('🌸 ' + tx('Sentsazioak zikloaren arabera (kirolariak)', 'Sensaciones según el ciclo (deportistas)'), tx('Kirolarien batez bestekoa fase bakoitzean (azken 90 egunak, datu nahikoa izateko).', 'Media de las deportistas en cada fase (últimos 90 días para tener datos suficientes).'),
        cols({ labels: ph.map((p) => PN[p]), stacks: [{ n: tx('Nekea', 'Cansancio'), c: '#257de0', v: ph.map((p) => mean(LF.filter((x) => x.fase === p).map((x) => x.pc))) }], max: 5, step: 1, h: 150, fmt: r1 })
        + cols({ labels: ph.map((p) => PN[p]), stacks: [{ n: tx('Aldartea', 'Ánimo'), c: '#f47230', v: ph.map((p) => mean(LF.filter((x) => x.fase === p && x.pa != null).map((x) => x.pa))) }], max: 5, step: 1, h: 150, fmt: r1 })
        + leg([['#257de0', tx('Nekea (goian)', 'Cansancio (arriba)'), 'box'], ['#f47230', tx('Aldartea (behean)', 'Ánimo (abajo)'), 'box']]),
        `n = ${LF.length} ${tx('erregistro', 'registros')} · ${W.length} ${tx('kirolari', 'deportistas')}.`); }
    const pts = []; ath.forEach((a) => recs(a.id, addDays(desde, -60), hasta).forEach((r) => { if (r.carga) { const nx = REC.find((q) => q.u === a.id && q.d === addDays(r.d, 1)); if (nx?.pc != null) pts.push({ x: r.carga, y: nx.pc, j: ((r.d.charCodeAt(9) % 7) - 3) * 0.05 }); } }));
    const rr = corr(pts.map((p) => p.x), pts.map((p) => p.y)); const xmax = Math.max(400, ...pts.map((p) => p.x));
    h += card(tx('Gaurko karga bihar nabaritzen da?', '¿La carga de hoy se nota mañana?'), tx('Puntu bakoitza saio bat da: bere karga eta hurrengo eguneko nekea.', 'Cada punto es una sesión: su carga y el cansancio con el que llegó al día siguiente.'),
      pts.length > 2 ? scatter({ pts, xl: tx('karga (UA)', 'carga (UA)'), xmax: Math.ceil(xmax / 100) * 100, r: rr }) : `<p class="ir-q">${tx('Datu gutxiegi.', 'Pocos datos todavía.')}</p>`,
      rr == null ? null : `${tx('Korrelazioa', 'Correlación')} r = ${r1(rr)}. ${tx('Zenbat eta negatiboagoa, orduan eta gehiago nabaritzen da karga hurrengo egunean. Erlazio batek ez du kausa frogatzen.', 'Cuanto más negativa, más se nota la carga al día siguiente. Una relación no prueba la causa.')}`);
    const ejs = [...new Set(rms.map((r) => r.ejercicio))].map((x) => ({ x, n: rms.filter((r) => r.ejercicio === x).length })).sort((p, q) => q.n - p.n).slice(0, 4).map((o2) => o2.x);
    const meses = []; for (let k = 4; k >= 0; k--) { const d = new Date(desde + 'T12:00:00'); d.setMonth(d.getMonth() - k); meses.push(d.toISOString().slice(0, 7)); }
    const fz = ejs.map((x) => ({ x, v: meses.map((m) => { const l = rms.filter((r) => r.ejercicio === x && r.dia.startsWith(m)); return l.length ? mean(l.map((r) => r.rm || epley(r.kg, r.reps))) : null; }) })).filter((f) => f.v.some((v) => v != null));
    h += card(tx('Indarra: taldearen 1RM estimatua', 'Fuerza: 1RM estimado del grupo'), tx('Erregistratutako RMetatik kalkulatutako 1RMaren batez bestekoa (azken 5 hilabeteak).', 'Media del 1RM estimado a partir de las RM registradas (últimos 5 meses).'),
      fz.length ? fz.map((f) => { const vs = f.v.filter((v) => v != null); const lo = Math.floor(Math.min(...vs) / 5) * 5 - 5; const hi = Math.ceil(Math.max(...vs) / 5) * 5 + 5;
        return `<div class="ir-sub">${esc(f.x)}</div>` + line({ labels: meses.map((m) => MES()[+m.slice(5) - 1]), series: [{ n: 'kg', c: '#257de0', v: f.v, join: true }], min: lo, max: hi, step: Math.max(5, Math.ceil((hi - lo) / 4 / 5) * 5), h: 110, fmt: (v) => Math.round(v), endLab: false }); }).join('') : `<p class="ir-q">${tx('Oraindik ez dago RMrik.', 'Todavía no hay RM registradas.')}</p>`, null);
    h += how(tx('hilekoa', 'mensual'), [tx('<b>7 eguneko batez besteko mugikorra</b>: egun bakoitzean, taldearen batez bestekoa egun horretan eta aurreko 6etan.', '<b>Media móvil 7 días</b>: para cada día, media del grupo de ese día y los 6 anteriores.'),
      tx('<b>Aldakortasuna</b>: azken 28 egunetako erregistroen desbideratze tipikoa.', '<b>Variabilidad</b>: desviación típica de los registros de los últimos 28 días.'),
      tx('<b>Hobetu/okertu</b>: hilabeteko batez bestekoa − hilabetea baino lehenagoko 28 egunetako oinarria.', '<b>Mejora/empeora</b>: media del mes − base de los 28 días anteriores al mes.'),
      tx('<b>1RM estimatua (Epley)</b> = pisua × (1 + errepikapenak ÷ 30).', '<b>1RM estimado (Epley)</b> = peso × (1 + repeticiones ÷ 30).'),
      tx('<b>r korrelazioa</b> (Pearson) saio baten kargaren eta hurrengo eguneko nekearen artean: −1etik 1era.', '<b>Correlación r</b> (Pearson) entre la carga de una sesión y el cansancio del día siguiente: de −1 a 1.'),
      tx('<b>Zikloa</b>: fase bakoitzeko batez bestekoa (aurreko egunak, hilekoa, gainerakoa), azken 90 egunekin.', '<b>Ciclo</b>: media por fase (días previos, regla, resto) con los últimos 90 días.')]);
  }

  // ============================ ANUAL ============================
  if (tipo === 'anual') {
    const ms = []; for (let d = desde; d <= fin;) { ms.push(d.slice(0, 7)); const x = new Date(d + 'T12:00:00'); x.setMonth(x.getMonth() + 1); x.setDate(1); d = x.toISOString().slice(0, 10); }
    const L = recs(null, desde, hasta); const byM = (m) => L.filter((x) => x.d.startsWith(m));
    const ejs = [...new Set(rms.map((r) => r.ejercicio))];
    const mej = ejs.map((x) => { const l = rms.filter((r) => r.ejercicio === x && r.dia >= desde && r.dia <= hasta); const f = l.filter((r) => r.dia < addDays(desde, 45)); const g = l.filter((r) => r.dia > addDays(hasta, -45));
      return f.length && g.length ? { l: x, v: (mean(g.map((r) => r.rm || epley(r.kg, r.reps))) / mean(f.map((r) => r.rm || epley(r.kg, r.reps))) - 1) * 100 } : null; }).filter(Boolean).sort((p, q) => q.v - p.v);
    h += `<div class="ir-tiles">${tile(tx('Erregistroak', 'Registros'), L.length.toLocaleString('es-ES'), '')}${tile(tx('Betetzea', 'Cumplimiento'), pct(L.length / (ath.length * Math.max(1, nDias(desde, hasta)))), '')}${tile(tx('Txapelketa egunak', 'Días de competición'), [...comps].filter((d) => d >= desde && d <= hasta).length, '')}${tile(tx('Indarraren hobekuntza', 'Mejora de fuerza'), mej.length ? (mean(mej.map((m) => m.v)) >= 0 ? '+' : '') + r1(mean(mej.map((m) => m.v))) + ' %' : '—', tx('ariketen batez bestekoa', 'media de ejercicios'))}</div>`;
    const ml = ms.map((m) => MES()[+m.slice(5) - 1]);
    h += card(tx('Hilabetez hilabeteko bilakaera', 'Evolución mes a mes'), tx('Taldearen hileko batez bestekoa entrenatu aurretik. Banderek txapelketa duten hilabeteak markatzen dituzte.', 'Media mensual del grupo antes de entrenar. Las banderas marcan los meses con competición.'),
      leg([['#257de0', tx('Nekea', 'Cansancio')], ['#f47230', tx('Aldartea', 'Ánimo')]]) + line({ labels: ml, series: [{ n: tx('Nekea', 'Cansancio'), c: '#257de0', v: ms.map((m) => mean(byM(m).map((x) => x.pc).filter((v) => v != null))) }, { n: tx('Aldartea', 'Ánimo'), c: '#f47230', dash: true, v: ms.map((m) => mean(byM(m).map((x) => x.pa).filter((v) => v != null))) }], min: 1, max: 5, step: 1, marks: ms.map((m, i) => ([...comps].some((d) => d.startsWith(m)) ? { i, t: '🏅' } : null)).filter(Boolean) }), null);
    const dIn = (m) => { let n = 0; for (let d = m + '-01'; d.startsWith(m); d = addDays(d, 1)) if (d >= desde && d <= hasta) n++; return n; };
    const tipos = ['entrenamiento', 'competicion', 'descanso', 'sin']; const val = (m, t) => (t === 'sin' ? Math.max(0, ath.length * dIn(m) - byM(m).length) : byM(m).filter((x) => x.tipo === t).length);
    const mxT = Math.max(10, ...ms.map((m) => tipos.reduce((s, t) => s + val(m, t), 0))); const stT = Math.pow(10, Math.floor(Math.log10(mxT))); const topT = Math.ceil(mxT / stT) * stT;
    h += card(tx('Egun motak hilabeteka', 'Tipo de días por mes'), tx('Talde osoaren egunak.', 'Días de todo el grupo.'),
      cols({ labels: ml, stacks: tipos.map((t) => ({ n: TD()[t][2], c: t === 'sin' ? '#c3ccd6' : TD()[t][0], v: ms.map((m) => val(m, t)) })), max: topT, step: topT / 5 }) + leg(tipos.map((t) => [t === 'sin' ? '#c3ccd6' : TD()[t][0], TD()[t][2], 'box'])),
      tx('Zati grisa handitzen bada, erregistroak falta dira eta txostena ez da hain fidagarria.', 'Si la parte gris crece, faltan registros y el informe es menos fiable.'));
    h += card(tx('Indarraren hobekuntza ariketaka', 'Mejora de fuerza por ejercicio'), tx('1RM estimatuaren batez bestekoa: denboraldiaren hasiera eta azken 6 asteak.', '1RM estimado medio: inicio de temporada frente a las últimas 6 semanas.'),
      mej.length ? hbars({ rows: mej.map((m) => ({ ...m, c: m.v < 0 ? '#e0612b' : '#257de0' })), max: Math.max(5, ...mej.map((m) => Math.abs(m.v))) * 1.15, fmt: (v) => (v >= 0 ? '+' : '') + r1(v), unit: ' %' }) : `<p class="ir-q">${tx('Datu gutxiegi (RMak behar dira hasieran eta amaieran).', 'Faltan datos (hacen falta RM al principio y al final).')}</p>`, null);
    h += `<section class="card ir-card"><h3>${tx('Indarraren aurreikuspena 4 astera', 'Previsión de fuerza a 4 semanas')}</h3><p class="ir-q">${tx('Bere azken 8 asteetako lerro zuzena, beste 4 aste proiektatuta, tarte batekin. Orientagarria da.', 'Línea recta de sus últimas 8 semanas proyectada 4 más, con un margen. Es orientativa.')}</p>
      <div class="ir-sel">${tx('Kirolaria', 'Deportista')} <select id="ir-pa">${ath.map((a) => `<option value="${esc(a.id)}">${esc(a.nombre)}</option>`).join('')}</select> ${tx('Ariketa', 'Ejercicio')} <select id="ir-pe">${ejs.map((x) => `<option>${esc(x)}</option>`).join('')}</select></div><div id="ir-pc"></div></section>`;
    const wks = []; for (let d = addDays(desde, -dow(desde)); d <= hasta; d = addDays(d, 7)) wks.push(d);
    const cron = wks.map((w) => recs(null, addDays(w, -21), addDays(w, 6)).reduce((s, x) => s + (x.carga || 0), 0) / 4 / ath.length);
    const mxC = Math.max(500, ...cron); const stC = Math.pow(10, Math.floor(Math.log10(mxC))); const topC = Math.ceil(mxC * 1.15 / stC) * stC;
    h += card(tx('Karga kronikoa eta gainkargak', 'Carga crónica y sobrecargas'), tx('Kirolari bakoitzaren asteko karga 28 egunetan (lerroa). Puntu gorriak: bi kirolarik edo gehiagok 1,4tik gorako indizea izan zuten asteak.', 'Media semanal de la carga por deportista en 28 días (línea). Los puntos rojos son semanas en las que dos o más deportistas pasaron de 1,4 de índice de carga.'),
      line({ labels: wks.map(dm), series: [{ n: tx('Karga kronikoa', 'Carga crónica'), c: '#257de0', v: cron }], min: 0, max: topC, step: topC / 4, fmt: (v) => Math.round(v).toLocaleString('es-ES'), marks: wks.map((w, i) => (ath.filter((a) => (acwr(a.id, addDays(w, 6)) || 0) > 1.4).length >= 2 ? { i, t: '🔴', c: '#d6454155' } : null)).filter(Boolean) }),
      tx('Gainkarga asteak txapelketekin bat datozen ikusteko balio du.', 'Ayuda a ver si las semanas de sobrecarga coinciden con las competiciones.'));
    h += how(tx('urtekoa', 'anual'), [tx('<b>Denboraldia</b>: urriaren 1etik irailaren 30era.', '<b>Temporada</b>: del 1 de octubre al 30 de septiembre.'),
      tx('<b>Indarraren hobekuntza</b> = (azken 6 asteetako 1RM ÷ lehen 6 asteetako 1RM − 1) × 100.', '<b>Mejora de fuerza</b> = (1RM medio últimas 6 semanas ÷ 1RM medio primeras 6 semanas − 1) × 100.'),
      tx('<b>Aurreikuspena</b>: azken 8 asteetako 1RM estimatuaren erregresio lineala; tartea = ± 2 × zuzenaren errore tipikoa. 3 RM baino gutxiagorekin ez da kalkulatzen.', '<b>Previsión</b>: regresión lineal del 1RM estimado de las últimas 8 semanas; margen = ± 2 × error típico de la recta. Con menos de 3 RM no se calcula.'),
      tx('<b>Karga kronikoa</b> = 28 eguneko karga ÷ 4 (kirolari bakoitzeko).', '<b>Carga crónica</b> = carga de 28 días ÷ 4 (por deportista).')]);
  }
  return h;
}

/** Eventos: «Ver tabla», tooltips y la previsión del informe anual */
export function bindInformeVisual(view, { rms }) {
  view.querySelectorAll('[data-ir-tb]').forEach((b) => { b.onclick = () => { const d = b.parentElement.querySelector('.ir-tbl'); d.hidden = !d.hidden; b.textContent = d.hidden ? tx('Taula ikusi', 'Ver tabla') : tx('Taula ezkutatu', 'Ocultar tabla'); }; });
  let tip = document.getElementById('ir-tip'); if (!tip) { tip = document.createElement('div'); tip.id = 'ir-tip'; document.body.appendChild(tip); }
  const show = (e) => { const t = e.target.closest?.('[data-tip]'); if (!t || !view.contains(t)) { tip.style.display = 'none'; return; } tip.innerHTML = t.dataset.tip; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 6) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; };
  view.onpointermove = show; view.onpointerdown = show; view.onpointerleave = () => { tip.style.display = 'none'; };
  const pa = view.querySelector('#ir-pa'); const pe = view.querySelector('#ir-pe'); const pc = view.querySelector('#ir-pc');
  if (!pa || !pe || !pc) return;
  const draw = () => {
    const HOY = isoDay(); const l = rms.filter((r) => r.uid === pa.value && r.ejercicio === pe.value && r.dia <= HOY && r.dia > addDays(HOY, -56)).map((r) => ({ t: (new Date(r.dia + 'T12:00:00') - new Date(HOY + 'T12:00:00')) / 864e5 / 7, v: r.rm || epley(r.kg, r.reps) }));
    if (l.length < 3) { pc.innerHTML = `<p class="ir-q">${tx('RM gutxiegi azken 8 asteetan (gutxienez 3 behar dira).', 'Pocas RM en las últimas 8 semanas (hacen falta al menos 3).')}</p>`; return; }
    const mt = mean(l.map((p) => p.t)); const mv = mean(l.map((p) => p.v)); const den = l.reduce((s, p) => s + (p.t - mt) ** 2, 0) || 1; const b = l.reduce((s, p) => s + (p.t - mt) * (p.v - mv), 0) / den; const a = mv - b * mt;
    const se = Math.sqrt(l.reduce((s, p) => s + (p.v - a - b * p.t) ** 2, 0) / Math.max(1, l.length - 2));
    const T = [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4]; const obs = T.map((t) => { const q = l.filter((p) => Math.round(p.t) === t); return q.length ? mean(q.map((p) => p.v)) : null; });
    const lo = Math.floor((Math.min(...l.map((p) => p.v), a + b * 4 - 2 * se) - 5) / 5) * 5; const hi = Math.ceil((Math.max(...l.map((p) => p.v), a + b * 4 + 2 * se) + 5) / 5) * 5;
    pc.innerHTML = leg([['#257de0', tx('Erregistratua', 'Registrado')], ['#f47230', tx('Aurreikuspena', 'Previsión')]]) + line({ labels: T.map((t) => (t === 0 ? tx('gaur', 'hoy') : (t > 0 ? '+' : '') + t + tx(' ast', ' sem'))), series: [{ n: tx('Erregistratua', 'Registrado'), c: '#257de0', v: obs, join: true }, { n: tx('Aurreikuspena', 'Previsión'), c: '#f47230', dash: true, v: T.map((t) => (t >= 0 ? a + b * t : null)) }], min: lo, max: hi, step: Math.max(5, Math.ceil((hi - lo) / 4 / 5) * 5), fmt: (v) => Math.round(v), band: { n: tx('Tartea', 'Margen'), c: '#f47230', lo: T.map((t) => (t >= 0 ? a + b * t - 2 * se : null)), hi: T.map((t) => (t >= 0 ? a + b * t + 2 * se : null)) }, endLab: false })
      + `<p class="ir-take">👉 ${tx('4 aste barru', 'Dentro de 4 semanas')}: ${tx('gutxi gorabehera', 'unos')} <b>${Math.round(a + b * 4)} kg</b> 1RM (${Math.round(a + b * 4 - 2 * se)}–${Math.round(a + b * 4 + 2 * se)}).</p>`;
  };
  pa.onchange = draw; pe.onchange = draw; draw();
}

// ---------------------------------------------------------------------
//  v19 · Las gráficas del informe dentro del PDF (las mismas que en la app)
// ---------------------------------------------------------------------
const SVG_CSS = 'text{font-family:Helvetica,Arial,sans-serif;font-size:10.5px;fill:#5f6b7a}.lab{fill:#14202e;font-size:11px}.hit{fill:transparent}';
async function svgsAPng(svgs, W = 1600) {
  const imgs = [];
  for (const sv of svgs) {
    const c = sv.cloneNode(true); const vb = (sv.getAttribute('viewBox') || '0 0 640 200').split(/\s+/).map(Number);
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', vb[2]); c.setAttribute('height', vb[3]);
    c.querySelectorAll('.hit').forEach((h) => h.remove());
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = SVG_CSS; c.insertBefore(st, c.firstChild);
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    await im.decode(); imgs.push({ im, w: vb[2], h: vb[3] });
  }
  const k = W / 640; const H = imgs.reduce((s, x) => s + x.h * k + 10, 0);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.max(10, Math.round(H)); const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); let y = 0;
  for (const it of imgs) { x.drawImage(it.im, 0, y, it.w * k, it.h * k); y += it.h * k + 10; }
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height };
}
const hexRgb = (c, rgb) => { const m = /rgb\((\d+),\s*(\d+),\s*(\d+)/.exec(c); if (m) return rgb(+m[1] / 255, +m[2] / 255, +m[3] / 255);
  const h = /#([0-9a-f]{6})/i.exec(c); return h ? rgb(parseInt(h[1].slice(0, 2), 16) / 255, parseInt(h[1].slice(2, 4), 16) / 255, parseInt(h[1].slice(4, 6), 16) / 255) : rgb(0.5, 0.5, 0.5); };

/**
 * Dibuja en el PDF las cifras clave y cada gráfica del informe que se ve en pantalla.
 * pg = { doc, page, y, F, B, rgb, safe, nueva } → devuelve { page, y }
 */
export async function graficasPdf(view, pg) {
  const { doc, F, B, rgb, safe, nueva } = pg; let { page, y } = pg; const M = 36; const PW = page.getWidth(); const ancho = Math.min(520, PW - 2 * M);
  const txt = (s, x, size, f = F, c = rgb(0.1, 0.15, 0.2)) => page.drawText(safe(s), { x, y, size, font: f, color: c });
  const tiles = [...view.querySelectorAll('.ir-tile')];
  if (tiles.length) {
    const w = (PW - 2 * M) / tiles.length;
    tiles.forEach((t, i) => { const x = M + i * w;
      page.drawRectangle({ x, y: y - 40, width: w - 8, height: 46, color: rgb(0.95, 0.97, 0.98) });
      page.drawText(safe(t.querySelector('small')?.textContent || ''), { x: x + 6, y: y - 4, size: 7, font: F, color: rgb(0.37, 0.42, 0.48) });
      page.drawText(safe(t.querySelector('b')?.textContent || ''), { x: x + 6, y: y - 22, size: 15, font: B, color: rgb(0.04, 0.18, 0.36) });
      page.drawText(safe(t.querySelector('i')?.textContent || '').slice(0, 40), { x: x + 6, y: y - 34, size: 6.5, font: F, color: rgb(0.37, 0.42, 0.48) }); });
    y -= 58;
  }
  for (const card of view.querySelectorAll('.ir-card')) {
    const svgs = [...card.querySelectorAll('svg.ir-svg')].filter((s) => !s.closest('.ir-tbl'));
    const titulo = card.querySelector('h3')?.textContent || '';
    const lineas = [...card.querySelectorAll(':scope > .ir-al')].map((a) => a.textContent.trim());
    if (!svgs.length && !lineas.length) continue;
    let img = null; let h = 0;
    if (svgs.length) { try { img = await svgsAPng(svgs); h = ancho * img.h / img.w; } catch (e) { console.warn('Gráfica al PDF', e); } }
    const leg = [...card.querySelectorAll('.ir-leg span')];
    const necesita = 18 + h + (leg.length ? 14 : 0) + lineas.length * 11 + 14;
    if (y - necesita < 40) { page = nueva(); y = page.getHeight() - 45; }
    txt(titulo, M, 10.5, B, rgb(0.04, 0.18, 0.36)); y -= 16;
    if (img) { const png = await doc.embedPng(img.bytes); page.drawImage(png, { x: M, y: y - h, width: ancho, height: h }); y -= h + 4; }
    if (leg.length) { let x = M; leg.forEach((s) => { const sw = s.querySelector('i'); const label = safe(s.textContent.trim());
      if (sw) page.drawRectangle({ x, y: y - 6, width: 7, height: 7, color: hexRgb(sw.style.background || '', rgb) });
      page.drawText(label, { x: x + (sw ? 10 : 0), y: y - 6, size: 7, font: F, color: rgb(0.37, 0.42, 0.48) }); x += F.widthOfTextAtSize(label, 7) + 22; }); y -= 14; }
    for (const l of lineas) { txt('· ' + l.slice(0, 150), M + 4, 8); y -= 11; }
    const take = card.querySelector('.ir-take')?.textContent?.trim(); if (take) { txt(take.replace(/^👉\s*/, '> ').slice(0, 160), M + 4, 7.5, F, rgb(0.2, 0.3, 0.4)); y -= 11; }
    y -= 10;
  }
  return { page, y };
}
