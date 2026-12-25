// =====================================================================
//  v24 (ítem 91) · IMÁGENES PARA REDES con las plantillas de la GIF-FGN
//  · Competiciones: plantillas SVG de la federación (redes/comp-4|5|6.svg),
//    se cambian los textos y el color del día; tipografía Poppins.
//  · Convocatorias (CTGN, FVN y Selección guipuzcoana) y mejor marca/récord:
//    fondo sacado de las plantillas + textos dibujados en canvas.
//  · Recorte de la persona (mejor marca): en el propio dispositivo con
//    MediaPipe (Apache 2.0); la foto no sale del dispositivo.
// =====================================================================
const NAVY = '#004289';
const FONTS = { 700: 'Poppins-Bold.ttf', 500: 'Poppins-Medium.ttf', 300: 'Poppins-Light.ttf' };
let fontsReady = null; const fontData = {};
const b64 = async (url) => { const b = await (await fetch(url)).blob(); return await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); }); };
export function cargarFuentes() {
  return (fontsReady ||= Promise.all(Object.entries(FONTS).map(async ([w, f]) => {
    fontData[w] = await b64(f);
    const ff = new FontFace('PopGIF', `url(${fontData[w]})`, { weight: w === '300' ? '100 399' : w === '500' ? '400 599' : '600 900' });
    document.fonts.add(ff); await ff.load();
  })));
}
const img = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const IMGS = {}; const cargarImg = (src) => (IMGS[src] ||= img(src));
export const descargar = (cv, nombre) => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); };
function fit(g, txt, max, size, w) { let s = size; do { g.font = `${w} ${s}px PopGIF`; if (g.measureText(txt).width <= max) break; s -= 1; } while (s > 10); return s; }
const HIL = ['URTARRILA', 'OTSAILA', 'MARTXOA', 'APIRILA', 'MAIATZA', 'EKAINA', 'UZTAILA', 'ABUZTUA', 'IRAILA', 'URRIA', 'AZAROA', 'ABENDUA'];
const HILG = ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'];
const AST = ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'];
export const fechaEu = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}ko ${HILG[m - 1]} ${d}a, ${AST[new Date(y, m - 1, d).getDay()]}`; };

// ---------------------------------------------------------------------
//  1) COMPETICIONES (equipo arbitral de la jornada)
// ---------------------------------------------------------------------
export const PUESTOS_R = [
  { id: 'nagusia', eu: 'Epaile nagusia', es: 'Juez/a árbitro/a' }, { id: 'irteera', eu: 'Irteeretako epailea', es: 'Juez/a de salidas' },
  { id: 'estilo', eu: 'Estiloko epailea', es: 'Juez/a de estilo' }, { id: 'crono', eu: 'Kronometrai elektronikoa', es: 'Crono electrónico' },
  { id: 'zuzendari', eu: 'Txapelketa zuzendaria', es: 'Director/a de competición' }];
// Colores por tipo de competición (aprobados 24/12)
export function colorComp(nombre) {
  const n = String(nombre || '').toLowerCase();
  const C = (bg, fg) => ({ bg, fg });
  if (/neguko liga/.test(n)) return C('#36a9e1', '#fff');
  if (/benjamin/.test(n)) return C('#3aaa35', '#fff');
  if (/alebin/.test(n)) return C('#f39200', '#fff');
  if (/euskal herri|euskadi/.test(n)) return C('#004289', '#fff');
  if (/teknifikazio saria|udaberri saria|igerilari osoa|gipuzkoa open|udako saria/.test(n)) return C('#3cbcb4', '#000048');
  if (/kluben kopa|neguko txapelketa infantila|neguko saria/.test(n)) return C('#951b81', '#fff');
  if (/txapelketa/.test(n) && !/nazioarteko/.test(n)) return C('#951b81', '#fff');
  return C('#ffed00', '#1d1d1b');   // trofeos (Irun Hiria, Hernani, Lasarte-Oria, Gabon Kopa…)
}
const GUNE = ['', 'LEHENENGO GUNEA / ZONA 1', 'BIGARREN GUNEA / ZONA 2', 'HIRUGARREN GUNEA / ZONA 3', 'LAUGARREN GUNEA / ZONA 4'];
const tcase = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia');
function lineas(txt, max = 14) { const out = []; let cur = ''; for (const w of String(txt).toUpperCase().split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (t.length > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out.slice(0, 4); }
const svgCache = {};
/** comp: {nombre, inicio, fin}; sede: {num, lugar, kiroldegia, organizador, hora}; personas: [{puesto, nombre}]; last: sin «Hurrengo sedea» */
export async function imagenCompeticion(comp, sede, personas, { last = true, organizador = '' } = {}) {
  await cargarFuentes();
  const dir = personas.filter((p) => p.puesto === 'zuzendari');
  const resto = personas.filter((p) => p.puesto !== 'zuzendari').sort((a, b) => PUESTOS_R.findIndex((x) => x.id === a.puesto) - PUESTOS_R.findIndex((x) => x.id === b.puesto));
  const lista = [...resto, ...dir].filter((p) => p.nombre?.trim());
  const n = Math.min(6, Math.max(4, lista.length));
  const fondo = (svgCache.fondo ||= b64('redes/comp-fondo.jpg'));
  const src = (svgCache[n] ||= fetch(`redes/comp-${n}.svg`).then((r) => r.text()));
  let txt = (await src).replace('xlink:href="FONDO"', `xlink:href="${await fondo}"`);
  // tipografía: Cocogoose → Poppins (Bold / Light); Calibri → Poppins Medium
  txt = txt.replace(/font-family:\s*COCOGOOSE,\s*COCOGOOSE;?/g, 'font-family: PopGIF; font-weight: 700;')
    .replace(/font-family:\s*CocogooseProTrial[-\w]*,\s*CocogooseProTrial;?/g, 'font-family: PopGIF;')
    .replace(/font-family:\s*Calibri[^;}]*;?/g, 'font-family: PopGIF; font-weight: 500;');
  const doc = new DOMParser().parseFromString(txt, 'image/svg+xml'); const svg = doc.documentElement;
  // se mete en la página (oculto) para medir los textos con la fuente ya cargada
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-99999px;top:0;width:1080px;height:1350px;opacity:0;pointer-events:none';
  host.appendChild(document.importNode(svg, true)); document.body.appendChild(host); const S = host.firstChild;
  try {
    const T = [...S.querySelectorAll('text')].map((t) => { const m = (t.getAttribute('transform') || '').match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/); return { el: t, x: m ? +m[1] : 0, y: m ? +m[2] : 0, s: t.textContent }; });
    const set = (o, v) => { if (!o) return; const sp = o.el.querySelectorAll('tspan'); if (sp.length) { sp[0].textContent = v; [...sp].slice(1).forEach((x) => x.remove()); } else o.el.textContent = v; };
    const near = (x, y, d = 6) => T.find((o) => Math.abs(o.x - x) < d && Math.abs(o.y - y) < d);
    const shrink = (o, max) => { if (!o) return; let fs = parseFloat(getComputedStyle(o.el).fontSize); let k = 0; while (o.el.getComputedTextLength() > max && fs > 10 && k++ < 40) { fs -= 1; o.el.style.fontSize = fs + 'px'; } };
    const [y, m, d] = comp.inicio.split('-').map(Number); const fin = comp.fin || comp.inicio;
    set(T.find((o) => /^\d{4}ko$/.test(o.s.trim())), `${y}ko`);
    set(near(345.03, 165.58), HIL[m - 1]);
    // semana (lunes-domingo) de la competición
    const d0 = new Date(y, m - 1, d); const lun = new Date(d0); lun.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
    const nums = T.filter((o) => o.y > 355 && o.y < 400 && /^\d{1,2}$/.test(o.s.trim())).sort((a, b) => a.x - b.x);
    const marcados = [];
    nums.forEach((o, i) => { const dd = new Date(lun); dd.setDate(lun.getDate() + i); const iso = `${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}-${String(dd.getDate()).padStart(2, '0')}`;
      set(o, String(dd.getDate())); if (iso >= comp.inicio && iso <= fin) marcados.push(i); });
    // recuadro del día (rect + olas) → se colorea y se mueve/clona a cada día de competición
    const col = colorComp(comp.nombre);
    const rect = [...S.querySelectorAll('rect')].find((r) => Math.abs(+r.getAttribute('y') - 326.5) < 3 && Math.abs(+r.getAttribute('width') - 113.14) < 3);
    const labs = T.filter((o) => Math.abs(o.y - 292.9) < 2).sort((p, q) => p.x - q.x);
    if (rect && nums.length === 7 && labs.length === 7) {
      const cen = labs.map((o) => { const bb = o.el.getBBox(); return o.x + bb.x + bb.width / 2; });
      const rx = +rect.getAttribute('x'); const rc = rx + 113.14 / 2;
      const base = cen.reduce((bi, c0, i) => (Math.abs(c0 - rc) < Math.abs(cen[bi] - rc) ? i : bi), 0);
      const olas = [...S.querySelectorAll('path')].filter((pp) => { const mm = (pp.getAttribute('d') || '').match(/^M\s*([\d.]+)[ ,]([\d.]+)/); return mm && +mm[1] >= rx && +mm[1] <= rx + 114 && +mm[2] > 326 && +mm[2] < 420; });
      const grupo = [rect, ...olas]; const parent = rect.parentNode; const ref = nums[0].el;
      grupo.forEach((e) => e.remove());
      for (const i of marcados) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `translate(${(cen[i] - cen[base]).toFixed(2)} 0)`);
        grupo.forEach((e, k) => { const cl = e.cloneNode(true); cl.removeAttribute('class'); cl.setAttribute('fill', k ? col.fg : col.bg); g.appendChild(cl); });
        parent.insertBefore(g, ref);
      }
      const yUp = Math.min(...nums.map((o) => o.y)); const yDown = Math.max(...nums.map((o) => o.y));
      nums.forEach((o, i) => { const on = marcados.includes(i); o.el.setAttribute('transform', `translate(${cen[i].toFixed(2)} ${on ? yUp : yDown})`); o.el.setAttribute('text-anchor', 'middle');
        o.el.querySelectorAll('tspan').forEach((t) => t.removeAttribute('x'));
        o.el.style.fill = on ? col.fg : (i === 6 ? '#1d1d1b' : NAVY); });
    }
    // nombre de la competición (centrado en su recuadro) + zona
    const tn = T.find((o) => (Math.abs(o.x - 128.27) < 2 && Math.abs(o.y - 581.79) < 2) || (Math.abs(o.x - 148.8) < 2 && Math.abs(o.y - 621.79) < 2));
    if (tn) {
      const bb = tn.el.getBBox(); const cx = tn.x + bb.x + bb.width / 2; const fs = parseFloat(getComputedStyle(tn.el.querySelector('tspan tspan') || tn.el.querySelector('tspan') || tn.el).fontSize) || 36;
      const ls = lineas(comp.nombre); const zona = GUNE[Number(sede.num)] || '';
      const f0 = ls.length > 3 ? Math.min(fs, 30) : fs; const lh = f0 * 1.0;
      const top0 = tn.y - (ls.length > 2 ? (ls.length - 2) * lh * 0.6 : 0); tn.el.innerHTML = ''; tn.el.removeAttribute('class');
      tn.el.setAttribute('transform', `translate(${cx.toFixed(2)} ${top0.toFixed(2)})`); tn.el.setAttribute('text-anchor', 'middle');
      tn.el.setAttribute('style', `font-family:PopGIF;font-weight:700;font-size:${f0}px;fill:#fff`);
      ls.forEach((l, i) => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); t.setAttribute('x', '0'); t.setAttribute('y', String(i * lh)); t.textContent = l; tn.el.appendChild(t); });
      if (zona) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); t.setAttribute('x', '0'); t.setAttribute('y', String((ls.length - 1) * lh + f0 * 0.75)); t.setAttribute('style', 'font-size:18px;font-weight:500'); t.textContent = zona; tn.el.appendChild(t); }
      [...tn.el.querySelectorAll('tspan')].forEach((t) => { let f = parseFloat(t.style.fontSize || f0); let k = 0; while (t.getComputedTextLength() > 330 && f > 12 && k++ < 40) { f -= 1; t.style.fontSize = f + 'px'; } });
    }
    // sede
    const tSede = near(156.87, 810.26); set(tSede, String(tcase(sede.lugar)).toUpperCase()); shrink(tSede, 330);
    const tKd = near(158.47, 836.34); set(tKd, tcase(sede.kiroldegia)); shrink(tKd, 330);
    set(near(156.78, 909.15), sede.hora || '—');
    const tOrg = near(157.44, 988.17); set(tOrg, organizador || tcase(sede.organizador)); shrink(tOrg, 330);
    // nombres y puestos (pares de la columna derecha, de arriba abajo; la última fila es la dirección de competición)
    const der = T.filter((o) => o.x > 660 && o.y > 770 && o.y < 1210).sort((a, b) => a.y - b.y);
    const pares = []; for (let i = 0; i < der.length - 1; i++) if (Math.abs(der[i + 1].y - der[i].y - 18.45) < 2) { pares.push([der[i], der[i + 1]]); i++; }
    const filas = [...lista.slice(0, n)]; while (filas.length < n) filas.splice(Math.max(0, filas.length - (dir.length ? 1 : 0)), 0, { puesto: '', nombre: '' });
    pares.forEach(([a, b], i) => { const p = filas[i] || { puesto: '', nombre: '' }; const pu = PUESTOS_R.find((x) => x.id === p.puesto);
      set(a, String(p.nombre || '').toUpperCase()); set(b, pu ? pu.eu : ''); shrink(a, 360);
      if (p.puesto === 'crono') { a.el.style.fill = '#36a9e1'; b.el.style.fill = '#36a9e1'; } });
    // última sede: sin «Hurrengo sedea» ni flechas
    if (last) {
      T.filter((o) => /HURRENGO SEDEA|SIGUIENTE SEDE/.test(o.s)).forEach((o) => o.el.remove());
      [...S.querySelectorAll('path,polygon,polyline')].forEach((p) => { try { const bb = p.getBBox(); if (bb.y > 1262 && bb.x > 930 && bb.height < 70 && bb.width < 140) p.remove(); } catch {} });
    }
    // fuentes dentro del SVG para pintarlo en un canvas
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.textContent = Object.entries(fontData).map(([w, u]) => `@font-face{font-family:PopGIF;src:url(${u});font-weight:${w === '300' ? '100 399' : w === '500' ? '400 599' : '600 900'}}`).join('');
    S.insertBefore(st, S.firstChild);
    S.setAttribute('width', '1080'); S.setAttribute('height', '1350');
    const out = new XMLSerializer().serializeToString(S);
    const url = URL.createObjectURL(new Blob([out], { type: 'image/svg+xml' }));
    const im = await img(url); const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 1080, 1350); URL.revokeObjectURL(url);
    // las plantillas de 4 y 5 personas no traen «Hurrengo sedea»: se dibuja igual que en la de 6
    if (!last && !T.some((o) => /HURRENGO SEDEA/.test(o.s))) {
      g.fillStyle = '#1d1d1b'; g.textAlign = 'left'; g.font = '700 16px PopGIF'; g.fillText('HURRENGO SEDEA', 826, 1292); g.font = '300 11px PopGIF'; g.fillText('SIGUIENTE SEDE', 889, 1305);
      g.strokeStyle = '#1d1d1b'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      [0, 14, 28].forEach((dx) => { g.beginPath(); g.moveTo(976 + dx, 1278); g.lineTo(988 + dx, 1290); g.lineTo(976 + dx, 1302); g.stroke(); });
    }
    return cv;
  } finally { host.remove(); }
}

// ---------------------------------------------------------------------
//  2) CONVOCATORIAS (CTGN · FVN · Selección guipuzcoana)
// ---------------------------------------------------------------------
/** o: { tipo: 'ctgn'|'fvn'|'gif', l1, l2, l3, fecha (iso), hora, grupos: [{ head, items: [[nombre, club]] }] } → canvas[] */
export async function imagenesConvocatoria(o) {
  await cargarFuentes();
  const bg = await cargarImg(`redes/conv-${o.tipo}.png`);
  const pages = [];
  for (const g of o.grupos) {
    const it = [...g.items].sort((a, b) => a[0].localeCompare(b[0], 'eu'));
    const np = Math.max(1, Math.ceil(it.length / 8)); const per = Math.ceil(it.length / np);
    for (let k = 0; k < np; k++) pages.push({ head: g.head, items: it.slice(k * per, (k + 1) * per), mismo: k < np - 1 });
  }
  return pages.map((p, i) => convPage(o, bg, p, i === pages.length - 1));
}
function convPage(o, bg, p, last) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.drawImage(bg, 0, 0, 1080, 1350); x.textAlign = 'center'; x.fillStyle = NAVY; x.textBaseline = 'alphabetic';
  const L = [o.l1, o.l2, o.l3].map((s) => String(s || '').trim());
  if (o.tipo === 'ctgn') {
    fit(x, L[0].toUpperCase(), 980, 46, 700); x.fillText(L[0].toUpperCase(), 540, 186);
    fit(x, L[1].toUpperCase(), 1000, 38, 700); x.fillText(L[1].toUpperCase(), 540, 230);
    if (L[2]) { fit(x, L[2], 980, 28, 300); x.fillText(L[2], 540, 266); }
    if (o.fecha) { fit(x, 'x', 980, 25, 500); x.fillText(`${fechaEu(o.fecha)}${o.hora ? ' · ' + o.hora : ''}`, 540, 300); }
  } else {
    fit(x, L[0].toUpperCase(), 960, 44, 700); x.fillText(L[0].toUpperCase(), 540, 190);
    fit(x, L[1].toUpperCase(), 980, 44, 700); x.fillText(L[1].toUpperCase(), 540, 238);
    if (L[2]) { fit(x, L[2].toUpperCase(), 990, 32, 700); x.fillText(L[2].toUpperCase(), 540, 276); }
    if (o.fecha) { fit(x, 'x', 980, 24, 500); x.fillText(`${fechaEu(o.fecha)}${o.hora ? ' · ' + o.hora : ''}${o.lugar ? ' · ' + o.lugar : ''}`, 540, 310); }
  }
  // cabecera del recuadro: se tapa la línea superior y se vuelve a trazar con el hueco justo
  const T = 564, Lb = 81, R = 999; x.fillStyle = NAVY; x.fillRect(Lb + 30, T - 4, R - Lb - 60, 9);
  x.font = '700 34px PopGIF'; const hw = x.measureText(p.head).width + 40;
  x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(Lb + 30, T); x.lineTo(540 - hw / 2, T); x.moveTo(540 + hw / 2, T); x.lineTo(R - 30, T); x.stroke();
  x.fillStyle = '#fff'; x.fillText(p.head, 540, T + 12);
  const n = p.items.length; const two = n > 4;
  if (!two) { x.fillStyle = NAVY; x.fillRect(536, 585, 10, 450); }
  const ys = [639, 736, 839, 936]; const nl = two ? Math.ceil(n / 2) : n;
  p.items.forEach((a, i) => { const col = two && i >= nl ? 1 : 0; const y = ys[col ? i - nl : i];
    x.textAlign = two ? 'left' : 'center'; const cx = two ? (col ? 590 : 122) : 540; const nm = String(a[0]).toUpperCase();
    fit(x, nm, two ? 380 : 820, 30, 700); x.fillStyle = '#fff'; x.fillText(nm, cx, y);
    x.font = '300 22px PopGIF'; x.fillStyle = 'rgba(255,255,255,.9)'; x.fillText(a[1] || '', cx + (two ? 2 : 0), y + 31); });
  // pie: siguiente categoría / continúa (o nada en la última)
  x.textAlign = 'right';
  if (last) { x.fillStyle = NAVY; x.fillRect(380, 1050, 330, 60); }
  else { x.fillStyle = NAVY; x.fillRect(380, 1050, 232, 60); const sig = p.mismo ? ['JARRAITZEN DU', 'CONTINÚA'] : ['HURRENGO KATEGORIA', 'SIGUIENTE CATEGORÍA']; x.fillStyle = '#fff'; x.font = '700 21px PopGIF'; x.fillText(sig[0], 607, 1084); x.font = '300 13px PopGIF'; x.fillText(sig[1], 607, 1099); }
  redesPie(x, 1323);
  return c;
}
function redesPie(x, y) { x.textAlign = 'left'; x.fillStyle = '#fff'; [['@GIF_FGN', 72, 74], ['@GIF_FGN', 210, 74], ['@GIPUZKOAIGERIKETA', 333, 160]].forEach(([t, xx, w]) => { fit(x, t, w, 18, 300); x.fillText(t, xx, y); }); }

// ---------------------------------------------------------------------
//  3) MEJOR MARCA / RÉCORD
// ---------------------------------------------------------------------
/** o: { record (absoluta), fecha, compAbr, lugar, kd, piscina, nombre, club, dist, estilo, sexo, edad, tiempo, quien, anio, prevT, prevQuien, prevAnio, foto (canvas|img) } */
export async function imagenMarca(o) {
  await cargarFuentes();
  const [bg, fr] = await Promise.all([cargarImg('redes/marca-fondo.png'), cargarImg('redes/marca-frente.png')]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.drawImage(bg, 0, 0, 1080, 1350);
  if (o.foto) { const f = o.foto; const h = 820; const w = (f.width || f.naturalWidth) * h / (f.height || f.naturalHeight); const mw = Math.min(w, 640); const hh = mw === w ? h : h * mw / w; x.drawImage(f, Math.max(-40, 300 - mw / 2), 905 - hh, mw, hh); }
  x.drawImage(fr, 0, 820, 1080, 530);
  x.fillStyle = NAVY; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  const tit = o.record ? ['GIPUZKOAKO', 'ERREKORRA'] : ['GIPUZKOAKO', 'MARKA', 'ONENA'];
  tit.forEach((t, i) => { fit(x, t, 620, 104, 700); x.fillText(t, 1030, 168 + i * 100 + (o.record ? 40 : 0)); });
  fit(x, 'x', 600, 28, 700); x.fillText(`${(o.fecha || '').replace(/-/g, '/')}${o.compAbr ? ' - ' + o.compAbr : ''}`, 933, 447);
  const lug = `${o.lugar || ''}${o.kd ? ` (${o.kd})` : ''}${o.piscina ? ' > ' + o.piscina : ''}`; fit(x, lug, 560, 26, 300); x.fillText(lug, 934, 478);
  x.textAlign = 'left'; x.fillStyle = '#fff'; fit(x, o.nombre || '', 500, 40, 700); x.fillText(o.nombre || '', 540, 650);
  fit(x, o.club || '', 500, 26, 300); x.fillText(o.club || '', 540, 688);
  x.fillStyle = NAVY; x.textAlign = 'right'; fit(x, String(o.dist || ''), 260, 92, 700); x.fillText(String(o.dist || ''), 897, 826);
  x.textAlign = 'left'; fit(x, o.estilo || '', 165, 22, 700); x.fillText(o.estilo || '', 904, 783); fit(x, o.sexo || '', 165, 22, 700); x.fillText(o.sexo || '', 905, 799);
  fit(x, o.edad ? `> ${o.edad}` : '', 165, 18, 300); x.fillText(o.edad ? `> ${o.edad}` : '', 905, 815);
  x.font = '700 46px PopGIF'; x.fillText(o.tiempo || '', 809, 893); fit(x, `${o.quien || ''}${o.anio ? ` (${o.anio})` : ''}`, 255, 20, 700); x.fillText(`${o.quien || ''}${o.anio ? ` (${o.anio})` : ''}`, 809, 912);
  if (o.prevT) { x.font = '700 30px PopGIF'; x.fillText(o.prevT, 837, 1003); x.font = '700 14px PopGIF'; x.fillText(`${o.prevQuien || ''}${o.prevAnio ? ` (${o.prevAnio})` : ''}`, 839, 1014); }
  redesPie(x, 1328);
  return c;
}

// ---------------------------------------------------------------------
//  Recorte de la persona (sin fondo) en el propio dispositivo
// ---------------------------------------------------------------------
let segP = null;
async function segmentador() {
  return (segP ||= (async () => {
    const V = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
    const fs = await V.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    return V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true });
  })());
}
/** File → canvas con la persona recortada (transparente alrededor). Si falla, devuelve la foto tal cual. */
export async function quitarFondo(file) {
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, c.width, c.height);
  try {
    const seg = await segmentador(); const res = seg.segment(c);
    const masks = res.confidenceMasks; const bgMask = masks[0].getAsFloat32Array(); const mw = masks[0].width; const mh = masks[0].height;
    const d = g.getImageData(0, 0, c.width, c.height); const px = d.data;
    for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) {
      const mx = Math.min(mw - 1, Math.floor(xx * mw / c.width)); const my = Math.min(mh - 1, Math.floor(yy * mh / c.height));
      const a = 1 - bgMask[my * mw + mx]; px[(yy * c.width + xx) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (a - 0.35) / 0.3)));
    }
    g.putImageData(d, 0, 0); masks.forEach((m) => m.close?.());
    // recorte al contenido
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let yy = 0; yy < c.height; yy += 2) for (let xx = 0; xx < c.width; xx += 2) if (px[(yy * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    if (x1 > x0 && y1 > y0) { const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return { cv: o, ok: true }; }
    return { cv: c, ok: false };
  } catch (e) { console.warn('quitarFondo', e); return { cv: c, ok: false }; }
}
/** Un PNG ya recortado (con transparencia) */
export async function fotoTal(file) { const bmp = await createImageBitmap(file); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); return c; }
