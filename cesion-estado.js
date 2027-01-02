// =====================================================================
//  v27.20 · PDF «Eskaeren egoera / Estado de solicitudes» (cesión y contratación)
//  Para el personal GIF, desde «Disponibilidad y bloqueos». Un solo PDF con:
//  resumen (cifras y barra por estado), cada solicitud (estado, pasos,
//  material y personal), material comprometido por fechas y personal por día.
//  Imagen GIF-FGN: azul #0a7fc1, turquesa #3cbcb4, marino #0b2f5b, logo completo.
// =====================================================================
import { X, pdfLib, fetchBytes, pdfSafe, wrap, dmy, isoDay, temporadaCorta } from './ext-common.js';
import { CATALOGO, byId, persDia, POOL_ID } from './cesion-catalogo.js';

const ORD = ['pendiente', 'aceptada', 'firma', 'firmada', 'entregada', 'cerrada'];
const EST = {
  pendiente: ['Berrikusteko', 'Por revisar', [0.95, 0.61, 0.07]],
  aceptada: ['Onartua', 'Aceptada', [0.04, 0.5, 0.76]],
  firma: ['Sinatzeko', 'Para firmar', [0.36, 0.42, 0.85]],
  firmada: ['Sinatuta', 'Firmada', [0.24, 0.74, 0.71]],
  entregada: ['Emanda', 'Entregada', [0.12, 0.6, 0.45]],
  cerrada: ['Itxita', 'Cerrada', [0.45, 0.5, 0.56]],
  rechazada: ['Ukatua', 'Rechazada', [0.75, 0.22, 0.17]],
};
const PASOS = [['Eskaera', 'Solicitud'], ['Onartua', 'Aceptada'], ['Kontratua', 'Contrato'], ['Sinatua', 'Firmado'], ['Entrega', 'Entrega'], ['Itzulita', 'Devuelto']];
const TIPO = { cesion: ['Lagapena', 'Cesión'], contratacion: ['Kontratazioa', 'Contratación'], patrocinio: ['Babesletza', 'Patrocinio'] };
const tipoDe = (c) => c.tipo || (c.servicio ? 'contratacion' : 'cesion');
const GRUPOS_PDF = [['pendiente', ['pendiente'], 'Berrikusteko zain', 'Pendientes de revisar'], ['curso', ['aceptada', 'firma', 'firmada', 'entregada'], 'Martxan', 'En curso'], ['fin', ['cerrada', 'rechazada'], 'Amaituak', 'Terminadas']];
const solapa = (a1, a2, b1, b2) => !(a2 < b1 || b2 < a1);

/** list: solicitudes (cesiones) · occ: cesionOcupacion · temp: «2026/27» · per: { meses: ['2027-01', …] , eu, es } meses elegidos (v27.21: selección múltiple) */
export async function buildEstadoPdf(list, occ, temp, per) {
  const C = X.C; const L = C.S.lang;
  const { PDFDocument, StandardFonts, rgb } = await pdfLib();
  const doc = await PDFDocument.create();
  doc.setTitle(`Eskaeren egoera - Estado de solicitudes ${per ? per.es : temp}`); doc.setAuthor('GIF-FGN');
  const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold);
  let logo = null; try { logo = await doc.embedPng(await fetchBytes('logo-gif-completo.png')); } catch (e) { console.warn(e); }
  const W = 595.28; const H = 841.89; const M = 36; const CW = W - 2 * M;
  const c3 = (a) => rgb(a[0], a[1], a[2]);
  const K = { azul: rgb(0.04, 0.5, 0.76), turq: rgb(0.24, 0.74, 0.71), marino: rgb(0.04, 0.18, 0.36), gris: rgb(0.42, 0.47, 0.53), txt: rgb(0.11, 0.15, 0.2), claro: rgb(0.95, 0.97, 0.99), linea: rgb(0.87, 0.9, 0.93), blanco: rgb(1, 1, 1) };
  const nm = (it) => (L === 'es' ? it.es : it.eu);
  const hoy = isoDay(); const MES = per?.meses?.length ? per.meses.map((m) => [`${m}-01`, `${m}-31`]) : [['0000-01-01', '9999-12-31']];
  const enPer = (a, b) => MES.some(([x, z]) => solapa(a, b || a, x, z));
  const perTxt = per ? `${per.eu} / ${per.es}` : `Denboraldia / Temporada ${temp}`;
  let pg = null; let y = 0; let nPag = 0;
  const T = (s, x, yy, size, o = {}) => { const f = o.bold ? B : F; const t = pdfSafe(s); pg.drawText(t, { x: o.right ? x - f.widthOfTextAtSize(t, size) : o.center ? x - f.widthOfTextAtSize(t, size) / 2 : x, y: yy, size, font: f, color: o.color || K.txt }); return f.widthOfTextAtSize(t, size); };
  const ancho = (s, size, bold) => (bold ? B : F).widthOfTextAtSize(pdfSafe(s), size);
  const corta = (s, size, w, bold) => { let t = pdfSafe(s); while (t.length > 1 && ancho(t, size, bold) > w) t = t.slice(0, -2); return t === pdfSafe(s) ? t : t + '...'; };
  const R = (x, yy, w, h, color, o = {}) => pg.drawRectangle({ x, y: yy, width: w, height: h, color, borderColor: o.borde, borderWidth: o.borde ? 0.6 : 0, opacity: o.op ?? 1 });
  const pill = (x, yy, s, color, size = 7) => { const w = ancho(s, size, true) + 10; R(x, yy - 3, w, size + 6, color); T(s, x + 5, yy, size, { bold: true, color: K.blanco }); return w; };
  const pie = () => {
    R(0, 0, W, 22, K.marino);
    T(`GIF-FGN · Anoeta pasealekua 5, 20014 Donostia · info@gif.eus · 943 46 95 36`, M, 8, 6.8, { color: K.blanco });
    T(`${nPag}`, W - M, 8, 7, { color: K.blanco, bold: true, right: true });
  };
  const pagina = (titulo) => {
    if (pg) pie();
    pg = doc.addPage([W, H]); nPag++;
    if (nPag === 1) {
      R(0, H - 112, W, 112, K.marino); R(0, H - 116, W, 4, K.turq);
      R(M, H - 96, 132, 74, K.blanco);
      if (logo) { const lh = 60; const lw = Math.min(120, lh * logo.width / logo.height); pg.drawImage(logo, { x: M + (132 - lw) / 2, y: H - 89, width: lw, height: lw * logo.height / logo.width }); }
      T('ESKAEREN EGOERA', M + 150, H - 46, 19, { bold: true, color: K.blanco });
      T('Estado de solicitudes', M + 150, H - 64, 13, { color: K.turq, bold: true });
      T('Materiala eta langileak · Material y personal', M + 150, H - 80, 8.5, { color: K.blanco });
      T(corta(perTxt, 8.5, W - 2 * M - 150), M + 150, H - 94, 8.5, { color: K.blanco }); T(`${L === 'es' ? 'Generado el' : 'Sortua'} ${dmy(hoy)}`, M + 150, H - 105, 7, { color: K.turq });
      y = H - 140;
    } else {
      R(0, H - 40, W, 40, K.marino); R(0, H - 43, W, 3, K.turq);
      T('ESKAEREN EGOERA · Estado de solicitudes', M, H - 25, 10, { bold: true, color: K.blanco });
      T(corta(`${perTxt} · ${dmy(hoy)}`, 8, 230), W - M, H - 25, 8, { color: K.turq, right: true });
      y = H - 66;
    }
    if (titulo) seccion(titulo);
  };
  const need = (h, titulo) => { if (y - h < 40) pagina(titulo); };
  function seccion([eu, es], color = K.azul) {
    need(44); y -= 10; R(M, y - 4, 4, 18, color);
    T(eu, M + 12, y + 4, 12.5, { bold: true, color: K.marino }); const w = ancho(eu, 12.5, true);
    T(' / ' + es, M + 12 + w, y + 4, 10.5, { color: K.gris });
    y -= 22;
  }

  // ---------- 1 · Resumen ----------
  pagina();
  const cuenta = (ks) => list.filter((c) => ks.includes(c.estado)).length;
  const tiles = [
    ['Guztira', 'Total', list.length, K.marino],
    ['Berrikusteko', 'Por revisar', cuenta(['pendiente']), c3(EST.pendiente[2])],
    ['Martxan', 'En curso', cuenta(['aceptada', 'firma', 'firmada', 'entregada']), K.azul],
    ['Amaituak', 'Terminadas', cuenta(['cerrada']), K.turq],
    ['Ukatuak', 'Rechazadas', cuenta(['rechazada']), c3(EST.rechazada[2])],
  ];
  const tw = (CW - 4 * 8) / 5;
  tiles.forEach(([eu, es, n, color], i) => {
    const x = M + i * (tw + 8); R(x, y - 62, tw, 66, color);
    T(String(n), x + tw / 2, y - 30, 26, { bold: true, color: K.blanco, center: true });
    T(eu, x + tw / 2, y - 44, 8, { bold: true, color: K.blanco, center: true });
    T(es, x + tw / 2, y - 55, 7.5, { color: K.blanco, center: true });
  });
  y -= 84;
  // barra por estado
  if (list.length) {
    T('Egoeraren arabera / Por estado', M, y, 8.5, { bold: true, color: K.marino }); y -= 18;
    let x = M;
    for (const k of [...ORD, 'rechazada']) { const n = cuenta([k]); if (!n) continue; const w = CW * n / list.length; R(x, y - 4, w, 16, c3(EST[k][2])); if (w > 18) T(String(n), x + w / 2, y + 1, 8, { bold: true, color: K.blanco, center: true }); x += w; }
    y -= 20; x = M;
    for (const k of [...ORD, 'rechazada']) { const n = cuenta([k]); if (!n) continue; const lab = `${EST[k][0]} / ${EST[k][1]} (${n})`; const w = ancho(lab, 7) + 20; if (x + w > W - M) { x = M; y -= 12; } R(x, y - 1, 8, 8, c3(EST[k][2])); T(lab, x + 11, y, 7, { color: K.txt }); x += w; }
    y -= 20;
  }
  // mini cifras
  const uds = list.filter((c) => ['aceptada', 'firma', 'firmada', 'entregada'].includes(c.estado)).reduce((s, c) => s + Object.values(c.items || {}).reduce((a, q) => a + q, 0), 0);
  const jornadas = list.filter((c) => c.estado !== 'rechazada').reduce((s, c) => s + (c.personal || []).length, 0);
  const porTipo = Object.keys(TIPO).map((k) => [k, list.filter((c) => tipoDe(c) === k).length]).filter(([, n]) => n);
  R(M, y - 40, CW, 44, K.claro, { borde: K.linea });
  T('Martxan dagoen materiala / Material en curso', M + 12, y - 12, 7.5, { color: K.gris }); T(`${uds} ${L === 'es' ? 'unidades' : 'unitate'}`, M + 12, y - 30, 13, { bold: true, color: K.marino });
  T('Langile-egunak / Días con personal', M + 200, y - 12, 7.5, { color: K.gris }); T(String(jornadas), M + 200, y - 30, 13, { bold: true, color: K.marino });
  T('Mota / Tipo', M + 350, y - 12, 7.5, { color: K.gris });
  let tx0 = M + 350; porTipo.forEach(([k, n]) => { tx0 += pill(tx0, y - 30, `${TIPO[k][L === 'es' ? 1 : 0]} ${n}`, k === 'cesion' ? K.turq : k === 'contratacion' ? K.azul : K.marino, 7.5) + 5; });
  y -= 62;

  // ---------- 2 · Solicitudes ----------
  const card = (c) => {
    const e = EST[c.estado] || EST.pendiente; const items = Object.entries(c.items || {});
    const pers = (c.personal || []).map((d) => [d, persDia(d)]).filter(([, l]) => l.length);
    const matTxt = items.map(([k, q]) => `${nm(byId(k))} ×${q}`).join('   ·   ');
    const matL = matTxt ? wrap(F, matTxt, 7.5, CW - 110) : [];
    const persL = pers.map(([d, l]) => `${dmy(d.dia)}${d.horario ? ' (' + d.horario + ')' : ''}: ${l.map(([x, n]) => `${n} ${L === 'es' ? x.es : x.eu}`).join(', ')}`).flatMap((s) => wrap(F, s, 7.5, CW - 110));
    const h = 78 + Math.max(1, matL.length) * 10 + (persL.length ? persL.length * 10 + 4 : 0) + (c.estado === 'rechazada' && c.motivoRechazo ? 10 : 0);
    need(h + 8);
    const top = y;
    R(M, top - h, CW, h, K.blanco, { borde: K.linea }); R(M, top - h, 5, h, c3(e[2]));
    // fila 1: nº, tipo, estado
    let x = M + 14;
    x += T(c.numero || (L === 'es' ? 'Sin número' : 'Zenbakirik gabe'), x, top - 16, 9.5, { bold: true, color: K.marino }) + 8;
    x += pill(x, top - 16, `${TIPO[tipoDe(c)][0]} / ${TIPO[tipoDe(c)][1]}`, tipoDe(c) === 'cesion' ? K.turq : tipoDe(c) === 'contratacion' ? K.azul : K.marino, 6.5) + 6;
    if (c.porFederacion) pill(x, top - 16, 'GIF', K.gris, 6.5);
    const sl = `${e[0]} / ${e[1]}`; const sw = ancho(sl, 7.5, true) + 12; R(W - M - 10 - sw, top - 20, sw, 14, c3(e[2])); T(sl, W - M - 10 - sw / 2, top - 16, 7.5, { bold: true, color: K.blanco, center: true });
    // fila 2: entidad y evento
    T(corta(c.entidad?.nom || c.club || '', 9, CW - 30, true), M + 14, top - 31, 9, { bold: true });
    T(corta(`${c.evento || ''}  ·  ${c.lugar || ''}  ·  ${dmy(c.ini)}${c.fin && c.fin !== c.ini ? ' - ' + dmy(c.fin) : ''}  ·  ${L === 'es' ? 'Recogida' : 'Jasotzea'} ${dmy(c.entrega)} / ${L === 'es' ? 'devolución' : 'itzultzea'} ${dmy(c.devolucion)}`, 7.5, CW - 30), M + 14, top - 42, 7.5, { color: K.gris });
    // pasos
    const k = ORD.indexOf(c.estado); const px = M + 14; const pw = CW - 28; const paso = pw / (PASOS.length - 1); const py = top - 55;
    R(px, py - 1, pw, 2, K.linea);
    if (k > 0) R(px, py - 1, paso * k, 2, c3(e[2]));
    PASOS.forEach(([eu, es], i) => {
      const cx = px + i * paso; const hecho = c.estado !== 'rechazada' && k >= i;
      pg.drawCircle({ x: cx, y: py, size: 4.2, color: hecho ? c3(e[2]) : K.blanco, borderColor: hecho ? c3(e[2]) : K.linea, borderWidth: 1 });
      T(L === 'es' ? es : eu, i === 0 ? cx - 4 : i === PASOS.length - 1 ? cx + 4 : cx, py - 11, 6, { color: hecho ? K.txt : K.gris, center: i > 0 && i < PASOS.length - 1, right: i === PASOS.length - 1 });
    });
    // material y personal
    let yy = top - 78;
    T(L === 'es' ? 'Material' : 'Materiala', M + 14, yy, 7.5, { bold: true, color: K.azul });
    if (matL.length) matL.forEach((l) => { T(l, M + 96, yy, 7.5); yy -= 10; }); else { T('—', M + 96, yy, 7.5, { color: K.gris }); yy -= 10; }
    if (persL.length) { yy -= 4; T(L === 'es' ? 'Personal' : 'Langileak', M + 14, yy, 7.5, { bold: true, color: K.turq }); persL.forEach((l) => { T(l, M + 96, yy, 7.5); yy -= 10; }); }
    if (c.estado === 'rechazada' && c.motivoRechazo) T(corta(`${L === 'es' ? 'Motivo' : 'Arrazoia'}: ${c.motivoRechazo}`, 7, CW - 30), M + 14, top - h + 6, 7, { color: c3(EST.rechazada[2]) });
    y = top - h - 8;
  };
  for (const [, ks, eu, es] of GRUPOS_PDF) {
    const g = list.filter((c) => ks.includes(c.estado)).sort((a, b) => String(a.ini || '').localeCompare(String(b.ini || '')));
    need(70); seccion([`${eu} (${g.length})`, es], ks[0] === 'pendiente' ? c3(EST.pendiente[2]) : ks[0] === 'aceptada' ? K.azul : K.turq);
    if (!g.length) { T(L === 'es' ? 'No hay ninguna.' : 'Ez dago bat ere.', M + 12, y, 8, { color: K.gris }); y -= 20; continue; }
    g.forEach(card); y -= 6;
  }

  // ---------- 3 · Material por fechas ----------
  const activas = list.filter((c) => c.estado !== 'rechazada' && enPer(c.entrega || c.ini, c.devolucion || c.fin || c.ini));
  const bloqs = occ.filter((o) => o.manual && enPer(o.desde, o.hasta));
  const filas = CATALOGO.map((it) => ({ it, usos: [
    ...activas.filter((c) => c.items?.[it.id]).map((c) => ({ q: c.items[it.id], a: c.entrega, b: c.devolucion, quien: c.entidad?.nom || c.club || '', num: c.numero || '', est: c.estado })),
    ...bloqs.filter((o) => o.items?.[it.id]).map((o) => ({ q: o.items[it.id], a: o.desde, b: o.hasta, quien: (L === 'es' ? 'Bloqueo' : 'Blokeoa') + (o.motivo ? ': ' + o.motivo : ''), num: '', est: 'bloq' })),
  ].sort((x, z) => String(x.a).localeCompare(String(z.a))) })).filter((f) => f.usos.length);
  pagina(); seccion(['Materiala dataka', 'Material por fechas'], K.azul);
  T(L === 'es' ? 'Lo pedido, comprometido o bloqueado en este periodo. Las solicitudes por revisar aún no ocupan el material.' : 'Aldi honetan eskatua, konprometitua edo blokeatua. Berrikusteko daudenek ez dute materiala oraindik hartzen.', M, y, 7.5, { color: K.gris }); y -= 18;
  if (!filas.length) { T(L === 'es' ? 'No hay material pedido ni bloqueado en este periodo.' : 'Ez dago materialik eskatuta edo blokeatuta aldi honetan.', M + 12, y, 8, { color: K.gris }); y -= 20; }
  for (const f of filas) {
    const h = 20 + f.usos.length * 12; need(h + 6, ['Materiala dataka', 'Material por fechas']);
    R(M, y - 14, CW, 18, K.claro); T(corta(nm(f.it), 8.5, CW - 110, true), M + 8, y - 9, 8.5, { bold: true, color: K.marino });
    T(`${f.it.q} ${L === 'es' ? 'unidades' : 'unitate'}`, W - M - 8, y - 9, 7.5, { color: K.gris, right: true }); y -= 26;
    for (const u of f.usos) {
      const col = u.est === 'bloq' ? K.gris : c3(EST[u.est][2]);
      R(M + 8, y - 2, 7, 7, col);
      T(`${dmy(u.a)} - ${dmy(u.b)}`, M + 20, y, 7.5, { bold: true });
      T(`×${u.q}`, M + 118, y, 7.5, { bold: true, color: K.azul });
      T(corta(`${u.quien}${u.num ? ' · ' + u.num : ''}`, 7.5, 250), M + 150, y, 7.5);
      T(u.est === 'bloq' ? (L === 'es' ? 'Bloqueado' : 'Blokeatuta') : EST[u.est][L === 'es' ? 1 : 0], W - M - 8, y, 7, { color: col, bold: true, right: true });
      y -= 12;
    }
    y -= 8;
  }

  // ---------- 4 · Personal por día ----------
  const dias = {};
  for (const c of list.filter((x) => x.estado !== 'rechazada')) for (const d of c.personal || []) { if (!enPer(d.dia, d.dia)) continue; const l = persDia(d); if (!l.length) continue; (dias[d.dia] ||= []).push({ c, l, d }); }
  const pool = occ.find((o) => o.id === POOL_ID)?.items?.['p-arb'];
  y -= 6; need(80); seccion(['Langileak egunez egun', 'Personal por día'], K.turq);
  const ks = Object.keys(dias).sort();
  if (!ks.length) { T(L === 'es' ? 'No hay personal pedido en este periodo.' : 'Ez dago langilerik eskatuta aldi honetan.', M + 12, y, 8, { color: K.gris }); y -= 20; }
  for (const dia of ks) {
    const rows = dias[dia]; const h = 22 + rows.reduce((s, r) => s + r.l.length * 10 + 4, 0);
    need(h + 6, ['Langileak egunez egun', 'Personal por día']);
    R(M, y - 14, CW, 18, K.claro); T(dmy(dia), M + 8, y - 9, 9, { bold: true, color: K.marino });
    if (pool) {
      let u = 0; for (const o of occ) if (o.id !== POOL_ID && o.items?.['p-arb'] && solapa(dia, dia, o.desde, o.hasta)) u += o.items['p-arb'];
      const lib = pool - u; const [cl, t] = lib <= 0 ? [c3(EST.rechazada[2]), L === 'es' ? 'Sin árbitros/as libres' : 'Epaile librerik ez'] : lib <= 3 ? [c3(EST.pendiente[2]), L === 'es' ? 'Pocos árbitros/as libres' : 'Epaile gutxi libre'] : [rgb(0.12, 0.6, 0.3), L === 'es' ? 'Árbitros/as disponibles' : 'Badago epailerik'];
      const w = ancho(t, 7, true); pg.drawCircle({ x: W - M - 14 - w, y: y - 6.5, size: 3.5, color: cl }); T(t, W - M - 8, y - 9, 7, { bold: true, color: cl, right: true });
    }
    y -= 26;
    for (const r of rows) {
      const e = EST[r.c.estado]; R(M + 8, y - 2, 7, 7, c3(e[2]));
      T(corta(`${r.c.entidad?.nom || r.c.club || ''} · ${r.c.evento || ''}`, 7.5, 210, true), M + 20, y, 7.5, { bold: true });
      r.l.forEach(([x, n], i) => { T(`${n} × ${L === 'es' ? x.es : x.eu}`, M + 240, y - i * 10, 7.5); });
      T(e[L === 'es' ? 1 : 0], W - M - 8, y, 7, { color: c3(e[2]), bold: true, right: true });
      y -= r.l.length * 10 + 4;
    }
    y -= 8;
  }
  pie();
  return doc.save();
}
/** Temporada actual en el formato de las solicitudes («2026/27») */
export const tempActual = () => temporadaCorta(new Date());
