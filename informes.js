// =====================================================================
//  v24 (ítems 98 y 99) · INFORMES Y DESCARGAS + MEMORIA DE LA TEMPORADA
//  · Solo administrador/a y personal GIF.
//  · Descargas en Excel (SheetJS) de lo que hay en la app, por temporada.
//  · Memoria 1/10–30/9: se calcula con los datos de Firestore y se ve
//    dentro de la app, se imprime en PDF o se descarga como HTML interactivo.
//  · Solo cifras y totales; ningún dato de salud del CTGN.
// =====================================================================
let C = null;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T2 = (eu, es) => (C.S.lang === 'es' ? es : eu);
const MES = ['Urr/Oct', 'Aza/Nov', 'Abe/Dic', 'Urt/Ene', 'Ots/Feb', 'Mar', 'Api/Abr', 'Mai/May', 'Eka/Jun', 'Uzt/Jul', 'Abu/Ago', 'Ira/Sep'];
const COL = { azul: '#0a7fc1', turq: '#3cbcb4', marino: '#0b2f5b', nar: '#f39200' };
const ms = (v) => (v == null ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : v.seconds ? v.seconds * 1000 : Date.parse(v) || 0);
const r1 = (n) => Math.round(n * 10) / 10;
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const eurTxt = (n) => Number(n || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const fmtN = (n) => Number(n || 0).toLocaleString('es-ES');
const top = (obj, n = 8) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n);
const inc = (o, k, v = 1) => { if (k == null || k === '') return; o[k] = (o[k] || 0) + v; };

export function temporadaActual(d = new Date()) { const y = d.getMonth() >= 9 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String(y + 1).slice(2)}`; }
const rango = (t) => { const y = Number(t.slice(0, 4)); return [Date.parse(`${y}-10-01T00:00:00`), Date.parse(`${y + 1}-10-01T00:00:00`)]; };
const mIdx = (t) => (new Date(t).getMonth() + 3) % 12;   // octubre = 0

async function xlsx() { const mod = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs'); return mod.utils ? mod : mod.default; }
export async function exportXlsx(nombre, hojas) {
  const X = await xlsx(); const wb = X.utils.book_new();
  for (const [h, filas] of hojas) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(filas.length ? filas : [['—']]), h.slice(0, 31));
  const url = URL.createObjectURL(new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/octet-stream' }));
  const a = document.createElement('a'); a.href = url; a.download = `${nombre}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const list = (col, n = 5000) => C.api.colList(col, [], null, n).catch((e) => { console.warn(col, e); return null; });
const enTemp = (arr, t, k = 'fecha') => { const [a, b] = rango(t); return (arr || []).filter((x) => { const v = ms(x[k]); return v >= a && v < b; }); };
const fd = (v) => (ms(v) ? new Date(ms(v)).toLocaleDateString('es-ES') : '');
const nombreU = (u) => [u.nombre, u.apellidos].filter(Boolean).join(' ');
const altaU = (u) => ms(u.consentimiento?.fecha) || ms(u.solicitud?.fecha) || 0;

// ---------------------------------------------------------------------
//  DESCARGAS (Excel)
// ---------------------------------------------------------------------
function descargas(t) {
  const roleLbl = (r) => C.ROLE_ONE?.[r]?.es || r;
  return [
    { g: T2('Izapideak eta kontabilitatea', 'Trámites y contabilidad'), items: [
      ['🧾', T2('Likidazioak', 'Liquidaciones'), T2('Kontzeptua eta egoera, kontabilitaterako', 'Por concepto y estado, para contabilidad'), async () => {
        const L = enTemp(await list('liquidaciones'), t);
        await exportXlsx(`Liquidaciones-${t}`, [['Liquidaciones', [['Nº', 'Fecha', 'Nombre', 'Estamento', 'Lugar', 'Motivo', 'Km', 'Km €', 'Autopista', 'Transp. colectivo', 'Taxi', 'Alojamiento', 'Dietas', 'Arbitraje', 'Otros', 'Compra de material', 'Total', 'Estado']]
          .concat(L.map((l) => { const s = (k) => (l.dias || []).reduce((a, d) => a + (Number(d[k]) || 0), 0); const kmE = (l.dias || []).reduce((a, d) => a + (Number(d.km) || 0) * (d.kmEur ?? (d.modo ? { propio: 0.3, ajeno: 0.12, publico: 0 }[d.modo] : 0.25)), 0);
            return [l.numero, fd(l.fecha), l.nombre, l.estamento, l.lugar?.loc || '', l.motivo || '', s('km'), Math.round(kmE * 100) / 100, s('auto'), s('colec'), s('taxi'), s('aloj'), s('diet'), s('arb'), s('otros'), l.tipo === 'compra' ? l.total : 0, l.total, l.estado]; }))],
          ['Compras de material', [['Nº', 'Fecha liquidación', 'Nombre', 'Estamento', 'Fecha compra', 'Tienda', 'Concepto', 'Para qué', 'Importe', 'Estado']]
            .concat(L.filter((l) => l.tipo === 'compra').flatMap((l) => (l.compras || []).map((c) => [l.numero, fd(l.fecha), l.nombre, l.estamento, c.fecha, c.tienda, c.concepto, c.para || '', c.importe, l.estado])))]]);
      }],
      ['📦', T2('Lagapenak eta zerbitzuak', 'Cesiones y servicios'), T2('Kontratuak, materiala eta zenbatekoak', 'Contratos, material e importes'), async () => {
        const { byId } = await import('./cesion-catalogo.js');
        const L = (await list('cesiones') || []).filter((c) => !c.temporada || c.temporada === t || enTemp([c], t).length);
        await exportXlsx(`Cesiones-${t}`, [['Cesiones', [['Nº', 'Tipo', 'Entidad', 'Evento', 'Lugar', 'Desde', 'Hasta', 'Estado', 'Material', 'Importe factura']]
          .concat(L.map((c) => [c.numero || '', c.servicio ? 'Servicio' : 'Cesión', c.club || c.entidad?.nom || '', c.evento || '', c.lugar || '', c.ini || '', c.fin || '', c.estado || '',
            Object.entries(c.items || {}).map(([k, q]) => `${q} × ${byId(k).es}`).join('; '), c.factura?.importe || '']))]]);
      }],
      ['🗂️', T2('Eskaerak', 'Solicitudes'), T2('Arrazoia, txapelketa, egoera, erantzun-egunak', 'Motivo, competición, estado, días de respuesta'), async () => {
        const L = enTemp(await list('casos'), t);
        await exportXlsx(`Solicitudes-${t}`, [['Solicitudes', [['Fecha', 'Como', 'Club', 'Motivo', 'Tipo', 'Competición', 'Asunto', 'Estado', 'Tema de la queja', 'Mensajes', 'Días hasta la 1.ª respuesta']]
          .concat(L.map((c) => { const r = respDias(c); return [fd(c.fecha), c.como || 'club', c.club || '', c.motivo || '', c.sub || '', c.competicion?.nombre || '', c.asunto || '', c.estado, c.temaQueja || '', (c.mensajes || []).length, r == null ? '' : r1(r)]; }))]]);
      }],
      ['<img class="ico-pool" src="piscina.svg" alt="">', T2('Egoitza eskaerak', 'Solicitudes de sede'), T2('Klub eta txapelketa bakoitzeko', 'Por club y competición'), async () => {
        const L = await list('sedesSolicitudes') || []; const M = await import('./sedes.js'); let cfg = null; try { cfg = await C.api.colGet('config', 'sedes'); } catch {}
        await M.excelSedes('todas', cfg?.v25 && cfg.comps?.length ? cfg.comps : M.COMPS_BASE.concat(cfg?.comps || []), L);
      }],
    ] },
    { g: T2('Pertsonak eta kolektiboak', 'Personas y colectivos'), items: [
      ['👥', T2('Pertsonak eta rolak', 'Personas y roles'), T2('Datuak, rolak, kluba eta alta', 'Datos, roles, club y alta'), async () => {
        const U = await list('usuarios', 10000) || [];
        await exportXlsx(`Personas-y-roles-${new Date().toISOString().slice(0, 10)}`, [['Personas', [['Nombre', 'Apellidos', 'Correo', 'Teléfono', 'Roles', 'Club', 'Idioma', 'Alta']]
          .concat(U.map((u) => [u.nombre || '', u.apellidos || '', u.email || '', u.telefono || '', (u.roles || [u.rol]).filter(Boolean).map(roleLbl).join(', '), u.club || '', u.idioma || '', fd(altaU(u))]))]]);
      }],
      ['🪪', T2('Epaileen fitxak', 'Fichas arbitrales'), T2('Zona, aktibo, funtzioak', 'Zona, activo, funciones'), async () => {
        const L = await list('arbFichas') || [];
        await exportXlsx('Fichas-arbitrales', [['Fichas', [['Nombre', 'Zona', 'Activo/a', 'Funciones']].concat(L.map((f) => [f.nombre || '', f.zona || '', f.activo ? 'Sí' : 'No', (f.funciones || []).join(', ')]))]]);
      }],
      ['⚠️', T2('Epaileen gorabeherak', 'Incidencias arbitrales'), T2('Mota, txapelketa eta egoera', 'Tipo, competición y estado'), async () => {
        const L = enTemp(await list('arbIncidencias'), t);
        await exportXlsx(`Incidencias-arbitrales-${t}`, [['Incidencias', [['Fecha', 'Competición', 'Prueba', 'Serie', 'Tipo', 'Estado', 'Texto']].concat(L.map((i) => [fd(i.fecha), i.comp?.nombre || '', i.prueba || '', i.serie || '', i.tipo || '', i.estado || '', i.texto || '']))]]);
      }],
      ['🏛️', T2('Batzar Nagusia', 'Asamblea General'), T2('Klubak, helbideak eta botoak', 'Clubes, correos y votos'), async () => {
        const a = await C.api.colGet('config', 'asamblea').catch(() => null);
        await exportXlsx('Asamblea-General', [['Asamblea', [['Club', 'Disciplina', 'Votos', 'Correo 1', 'Correo 2', 'Correo 3']].concat((a?.clubes || []).map((c) => [c.nombre || c.club || '', (c.disc || []).join?.(', ') || c.disc || '', c.votos || 0, ...(c.correos || []).slice(0, 3)]))]]);
      }],
      ['🇪🇺', T2('Gipuzkoako selekzioa', 'Selección guipuzcoana'), T2('Deialdiak eta deitutakoak', 'Convocatorias y convocados'), async () => {
        const L = enTemp(await list('selecciones'), t);
        await exportXlsx(`Seleccion-guipuzcoana-${t}`, [['Convocatorias', [['Fecha', 'Disciplina', 'Competición', 'Categorías', 'Deportista', 'Club', 'Sexo', 'Pruebas / partidos']]
          .concat(L.flatMap((s) => (s.deportistas || []).map((d) => [s.fechaComp || '', s.disc || '', s.comp || '', (s.categorias || []).join(', '), d.nombre, d.club || '', d.sexo || '', (d.pruebas || []).join(', ')])))]]);
      }],
    ] },
    { g: T2('Lehiaketa', 'Competición'), items: [
      ['📅', T2('Denboraldiko egutegia', 'Calendario de la temporada'), T2('Txapelketak, egoitzak, kiroldegiak eta antolatzaileak', 'Competiciones, sedes, polideportivos y organizadores'), async () => {
        const cal = await C.api.getCalendar(t.slice(2)).catch(() => null) || await C.api.getCalendar(t).catch(() => null);
        await exportXlsx(`Calendario-${t}`, [['Calendario', [['Inicio', 'Fin', 'Competición', 'Crono', 'Nº', 'Localidad', 'Polideportivo', 'Organizador', 'Piscina', 'Hora']]
          .concat((cal?.competiciones || []).flatMap((c) => (c.sedes?.length ? c.sedes : [{}]).map((s) => [c.inicio, c.fin, c.nombre, c.crono || '', s.num || '', s.lugar || '', s.kiroldegia || '', s.organizador || '', s.piscina || '', s.hora || ''])))]]);
      }],
      ['🏆', T2('Errekorrak eta marka onenak', 'Récords y mejores marcas'), T2('Taula osoa', 'Tabla completa'), async () => {
        const R = (await C.api.getRecords().catch(() => null))?.lista || [];
        await exportXlsx('Records-y-mejores-marcas', [['Récords', [['Tipo', 'Piscina', 'Sexo', 'Prueba', 'Edad', 'Tiempo', 'Nombre', 'Club', 'Fecha', 'Lugar']]
          .concat(R.map((r) => [r.age === 'ABS' ? 'Récord' : 'Mejor marca', r.pool, r.sex, r.ev, r.age, r.t, r.n || '', r.c || '', r.d || '', r.p || '']))]]);
      }],
      ['⭐', T2('Egoitzen balorazioa', 'Valoración de sedes'), T2('Batez bestekoak egoitza eta galdera bakoitzeko (anonimoa)', 'Medias por sede y pregunta (anónimo)'), async () => {
        const V = enTemp(await list('valoraciones'), t); const { PREG_VAL } = await import('./valoraciones.js');
        await exportXlsx(`Valoracion-de-sedes-${t}`, [['Respuestas', [['Fecha', 'Competición', 'Localidad', 'Polideportivo', 'Organizador', 'Grupo', ...PREG_VAL.map((p) => p.es), 'Comentario']]
          .concat(V.map((v) => [fd(v.fecha), v.comp || '', v.lugar || '', v.kd || '', v.org || '', v.grupo || '', ...PREG_VAL.map((p) => v.r?.[p.id] || ''), v.coment || '']))]]);
      }],
    ] },
    { g: T2('Komunikazioa eta dokumentazioa', 'Comunicación y documentación'), items: [
      ['✉️', T2('Bidalitako komunikazioak', 'Comunicaciones enviadas'), T2('Data, gaia eta hartzaileak', 'Fecha, tema y destinatarios'), async () => {
        const L = enTemp(await list('comunicaciones'), t);
        await exportXlsx(`Comunicaciones-${t}`, [['Comunicaciones', [['Fecha', 'Título', 'Tema', 'Destinatarios', 'Presidencia']].concat(L.map((c) => [fd(c.fecha), c.titulo_es || c.titulo_eu || '', c.tema || 'general', (c.destinatarios || []).filter((d) => d !== 'admin').join(', '), c.presidencia ? 'Sí' : '']))]]);
      }],
      ['📚', T2('Argitaratutako dokumentazioa', 'Documentación publicada'), T2('Kolektibo eta karpeta bakoitzeko', 'Por colectivo y carpeta'), async () => {
        const L = await list('intranetDocs') || [];
        await exportXlsx(`Documentacion-${t}`, [['Documentos', [['Fecha', 'Temporada', 'Colectivo', 'Nombre', 'Designación']].concat(L.filter((d) => !d.temporada || d.temporada.startsWith(t.slice(0, 4))).map((d) => [fd(d.fecha), d.temporada || '', d.colectivo || '', d.nombre || '', d.designacion ? `${d.designacion.comp} · ${d.designacion.sede}` : '']))]]);
      }],
    ] },
  ];
}
const respDias = (c) => { const f = (c.mensajes || []).find((m) => m.lado === 'fed'); return f && ms(c.fecha) ? (ms(f.fecha) - ms(c.fecha)) / 864e5 : null; };

// ---------------------------------------------------------------------
//  PANTALLA «Informes y descargas»
// ---------------------------------------------------------------------
export async function viewInformes(view, alive, extra, ctx) {
  C = ctx;
  if (!C.isStaff()) { view.innerHTML = `<div class="card notice">🔒 ${C.t('noAccess')}</div>`; return; }
  const st = (C.S.inf ||= { t: temporadaActual() });
  const temps = []; for (let y = 2026; y <= Number(temporadaActual().slice(0, 4)); y++) temps.push(`${y}-${String(y + 1).slice(2)}`);
  if (String(extra || '').startsWith('memoria')) return viewMemoria(view, alive, st.t);
  const D = descargas(st.t);
  view.innerHTML = `<p><a class="link" href="${C.href('intranet', C.S.lang, 'g/informes')}">‹ ${T2('Itzuli', 'Volver')}</a></p><h1>📊 ${T2('Txostenak eta deskargak', 'Informes y descargas')}</h1>
    <section class="card inf-mem"><div class="inf-mem-h"><span>📘</span><div><b>${T2('Denboraldiko memoria', 'Memoria de la temporada')}</b><small>${T2('Urriaren 1etik irailaren 30era · euskaraz eta gaztelaniaz', 'Del 1 de octubre al 30 de septiembre · en euskera y castellano')}</small></div></div>
      <label>${T2('Denboraldia', 'Temporada')}<select id="inf-t">${temps.reverse().map((x) => `<option ${x === st.t ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="two"><button class="btn" id="inf-pdf">⬇ PDF</button><button class="btn secondary" id="inf-html">⬇ HTML</button></div>
      <a class="btn turq" href="${C.href('informes', C.S.lang, 'memoria')}">${T2('Memoria hemen ikusi', 'Ver la memoria aquí')} ›</a></section>
    ${D.map((g, gi) => `<h3 class="inf-g">${esc(g.g)}</h3><section class="card inf-list">${g.items.map(([ic, tt, sub], ii) => `<div class="inf-row"><span class="inf-ic">${ic}</span><span class="inf-t"><b>${esc(tt)}</b><small>${esc(sub)}</small></span><button class="btn small secondary" data-dl="${gi}.${ii}">⬇ Excel</button></div>`).join('')}</section>`).join('')}
    <p class="fine inf-priv">🔒 ${T2('Datu pertsonalak dituzten deskargak federazioaren barne-erabilerarako dira. Ez partekatu eta ezabatu erabili ondoren. GITZeko osasun-daturik ez dago hemen.', 'Las descargas con datos personales son para uso interno de la federación. No las compartas y bórralas después de usarlas. Aquí no hay datos de salud del CTGN.')}</p>`;
  view.querySelector('#inf-t').onchange = (e) => { st.t = e.target.value; viewInformes(view, alive, '', ctx); };
  view.querySelectorAll('[data-dl]').forEach((b) => { b.onclick = async () => { const [g, i] = b.dataset.dl.split('.').map(Number); b.disabled = true; const tx = b.textContent; b.textContent = '…';
    try { await D[g].items[i][3](); } catch (e) { console.error(e); C.toast(C.errMsg(e), 'error'); } b.disabled = false; b.textContent = tx; }; });
  const mk = async (b, fn) => { b.disabled = true; const tx = b.textContent; b.textContent = T2('Sortzen…', 'Generando…'); try { await fn(await memoriaHtml(st.t)); } catch (e) { console.error(e); C.toast(C.errMsg(e), 'error'); } b.disabled = false; b.textContent = tx; };
  view.querySelector('#inf-html').onclick = (e) => mk(e.target, (html) => bajar(html, st.t));
  view.querySelector('#inf-pdf').onclick = (e) => mk(e.target, (html) => imprimir(html));
}
function bajar(html, t) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = `Memoria-GIF-FGN-${t}.html`; document.body.appendChild(a); a.click(); a.remove(); }
function imprimir(html) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.srcdoc = html; f.onload = () => { setTimeout(() => { try { f.contentWindow.imprimir(); } catch (e) { console.error(e); } setTimeout(() => f.remove(), 60000); }, 400); };
}
async function viewMemoria(view, alive, t) {
  view.innerHTML = `<p><a class="link" href="${C.href('informes', C.S.lang)}">‹ ${T2('Itzuli', 'Volver')}</a></p><p class="muted">${T2('Memoria sortzen…', 'Generando la memoria…')}</p>`;
  let html; try { html = await memoriaHtml(t); } catch (e) { console.error(e); view.innerHTML += `<div class="card notice">${esc(C.errMsg(e))}</div>`; return; }
  if (!alive()) return;
  view.innerHTML = `<p><a class="link" href="${C.href('informes', C.S.lang)}">‹ ${T2('Itzuli', 'Volver')}</a></p>
    <div class="two"><button class="btn" id="m-pdf">⬇ PDF</button><button class="btn secondary" id="m-html">⬇ HTML</button></div>
    <iframe id="m-if" class="mem-frame" title="Memoria"></iframe>`;
  const f = view.querySelector('#m-if'); f.srcdoc = html;
  f.onload = () => { try { const fit = () => { f.style.height = f.contentDocument.documentElement.scrollHeight + 40 + 'px'; }; fit(); new ResizeObserver(fit).observe(f.contentDocument.body); } catch {} };
  view.querySelector('#m-pdf').onclick = () => { try { f.contentWindow.imprimir(); } catch { imprimir(html); } };
  view.querySelector('#m-html').onclick = () => bajar(html, t);
}

// ---------------------------------------------------------------------
//  CÁLCULO DE LA MEMORIA
// ---------------------------------------------------------------------
async function memoriaHtml(t) {
  const [tpl, data] = await Promise.all([fetch('memoria-tpl.html').then((r) => r.text()), memoriaData(t)]);
  return tpl.replace('/*MEMORIA*/null', JSON.stringify(data).replace(/</g, '\\u003c'));
}
async function memoriaData(t) {
  const [U, COM, CAS, LIQ, CES, FIC, ENC, RES, INC, TEM, BAJ, PROM, SED, AVA, DIR, DOCS, ATL, ENT, VAL, SEL, recs, asam, calIdx] = await Promise.all([
    list('usuarios', 10000), list('comunicaciones'), list('casos'), list('liquidaciones'), list('cesiones'), list('arbFichas'), list('arbEncuestas'), list('arbRespuestas'),
    list('arbIncidencias'), list('arbTemas'), list('bajasRelevos'), list('promesas'), list('sedesSolicitudes'), list('avisosApp'), list('directos'), list('intranetDocs'),
    list('ctgnAtletas'), list('ctgnEntrenos'), list('valoraciones'), list('selecciones'), C.api.getRecords().catch(() => null), C.api.colGet('config', 'asamblea').catch(() => null), C.api.getCalendarIndex().catch(() => null)]);
  const [a0, a1] = rango(t);
  let cal = null; try { const id = (calIdx?.temporadas || []).map((x) => x.id).find((x) => t.endsWith(x.slice(-2)) || x === t.slice(2)) || t.slice(2, 4) + '-' + t.slice(5); cal = await C.api.getCalendar(id); } catch {}
  const users = U || []; const z12 = () => Array(12).fill(0);
  // ---------- personas
  const altas = z12(); let previas = 0;
  users.forEach((u) => { const a = altaU(u); if (a >= a0 && a < a1) altas[mIdx(a)]++; else if (a && a < a0) previas++; });
  let acc = previas; const acum = altas.map((v) => (acc += v));
  const porRol = {}; users.forEach((u) => (u.roles || [u.rol]).filter((r) => r && r !== 'usuario').forEach((r) => inc(porRol, C.ROLE_ONE?.[r]?.es || r)));
  const idioma = { Euskara: users.filter((u) => u.idioma === 'eu').length, Castellano: users.filter((u) => u.idioma !== 'eu').length };
  const mailOn = users.filter((u) => u.avisos?.email).length;
  const temasOff = {}; users.forEach((u) => (u.avisos?.temasOff || []).forEach((k) => inc(temasOff, k)));
  // ---------- comunicaciones
  const com = enTemp(COM, t); const comMes = z12(); com.forEach((c) => comMes[mIdx(ms(c.fecha))]++);
  const comTema = {}; com.forEach((c) => inc(comTema, c.tema || 'general'));
  const comDest = {}; com.forEach((c) => (c.destinatarios || []).filter((d) => d !== 'admin').forEach((d) => inc(comDest, C.ROLE_LABELS?.[d]?.es || d)));
  const ocult = {}; users.forEach((u) => (u.avisosOcultos || []).forEach((k) => inc(ocult, k)));
  // ---------- solicitudes y voz
  const cas = enTemp(CAS, t);
  const MOT = { clubtec: 'Club/técnico', club: 'Club', tecnico: 'Técnico/a', usuario: 'Persona usuaria', juez: 'Estamento arbitral', directivo: 'Directivo/a', externo: 'Entidad externa', tecnicoCTGN: 'Técnico/a CTGN' };
  const porComo = {}; cas.forEach((c) => inc(porComo, MOT[c.como || 'club'] || c.como));
  const porMot = {}; cas.forEach((c) => inc(porMot, c.motivo || '—'));
  const queja = (c) => String(c.sub || '').startsWith('recl') || c.motivo === 'reclamacion';
  const solMes = z12(); const recMes = z12(); cas.forEach((c) => { (queja(c) ? recMes : solMes)[mIdx(ms(c.fecha))]++; });
  const compN = {}; const compR = {}; cas.forEach((c) => { const n = c.competicion?.nombre_es || c.competicion?.nombre; if (n) { inc(compN, n); if (queja(c)) inc(compR, n); } });
  const { TEMAS_QUEJA } = await import('./casos.js');
  const tq = {}; const tqComp = {}; cas.filter(queja).forEach((c) => { const k = c.temaQueja || 'sin'; inc(tq, k); const n = c.competicion?.nombre_es || c.competicion?.nombre; if (n) (tqComp[k] ||= {}), inc(tqComp[k], n); });
  const tqLbl = (k) => { const x = TEMAS_QUEJA.find((y) => y.id === k); return x ? [x.eu, x.es] : ['Sailkatu gabe', 'Sin clasificar']; };
  const motTop = top(porMot, 6).map((x) => x[0]);
  const heatData = motTop.map((m) => { const r = z12(); cas.filter((c) => (c.motivo || '—') === m).forEach((c) => r[mIdx(ms(c.fecha))]++); return r; });
  const resp = cas.map(respDias).filter((x) => x != null);
  const respMot = {}; cas.forEach((c) => { const r = respDias(c); if (r != null) (respMot[c.motivo || '—'] ||= []).push(r); });
  const respMotRows = Object.entries(respMot).map(([k, v]) => [k, r1(v.reduce((a, b) => a + b, 0) / v.length)]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const primera = cas.filter((c) => c.estado !== 'pendiente' && (c.mensajes || []).filter((m) => m.lado === 'fed').length === 1 && (c.mensajes || []).filter((m) => m.lado !== 'fed').length === 1).length;
  const msgMedia = cas.length ? r1(cas.reduce((a, c) => a + (c.mensajes || []).length, 0) / cas.length) : 0;
  // ---------- clubes (actividad)
  const clubAct = {}; const addC = (n, k) => { if (!n) return; (clubAct[n] ||= { sol: 0, rec: 0, ces: 0, baj: 0, prom: 0 })[k]++; };
  cas.forEach((c) => { addC(c.club, 'sol'); if (queja(c)) addC(c.club, 'rec'); });
  const ces = (CES || []).filter((c) => c.temporada === t || (c.ini && Date.parse(c.ini) >= a0 && Date.parse(c.ini) < a1));
  ces.forEach((c) => addC(c.club, 'ces')); enTemp(BAJ, t).forEach((b) => addC(b.club || b.clubNombre, 'baj')); (PROM || []).filter((p) => String(p.temporada || '').startsWith(t.slice(0, 4)) || enTemp([p], t).length).forEach((p) => addC(p.club, 'prom'));
  // ---------- liquidaciones
  const liq = enTemp(LIQ, t); const liqMes = z12(); liq.forEach((l) => { liqMes[mIdx(ms(l.fecha))] += Number(l.total) || 0; });
  const liqEst = {}; const liqEstN = {}; liq.forEach((l) => { const e = { juez: 'Estamento arbitral', directivo: 'Directivos/as', personal: 'Personal GIF', presidente: 'Presidencia', tecnicoCTGN: 'Técnicos/as CTGN' }[l.estamento] || l.estamento; inc(liqEst, e, Number(l.total) || 0); inc(liqEstN, e); });
  const sumK = (k) => liq.reduce((a, l) => a + (l.dias || []).reduce((b, d) => b + (Number(d[k]) || 0), 0), 0);
  const liqTot = liq.reduce((a, l) => a + (Number(l.total) || 0), 0);
  const jorN = liq.reduce((a, l) => a + (l.dias || []).reduce((b, d) => b + ((d.jornadas || []).length || (Number(d.arb) ? 1 : 0)), 0), 0);
  const acepD = liq.filter((l) => l.aceptadaEn && l.fecha).map((l) => (ms(l.aceptadaEn) - ms(l.fecha)) / 864e5);
  // ---------- material
  const { byId } = await import('./cesion-catalogo.js');
  const matN = {}; ces.forEach((c) => Object.entries(c.items || {}).forEach(([k, q]) => inc(matN, byId(k).es, Number(q) || 0)));
  const entN = {}; ces.forEach((c) => inc(entN, c.club || c.entidad?.nom || '—'));
  const facturas = ces.reduce((a, c) => a + (parseFloat(String(c.factura?.importe || '0').replace(',', '.')) || 0), 0);
  // ---------- competición
  const comps = cal?.competiciones || [];
  const compMes = z12(); const compTipo = {}; comps.forEach((c) => { compMes[mIdx(Date.parse(c.inicio))]++; inc(compTipo, c.tipo || '—'); });
  const kdN = {}; const orgN = {}; comps.forEach((c) => (c.sedes || []).forEach((s) => { if (s.kiroldegia) inc(kdN, `${tcase(s.kiroldegia)} (${tcase(s.lugar)})`); if (s.organizador) inc(orgN, tcase(s.organizador)); }));
  const sedesN = comps.reduce((a, c) => a + (c.sedes || []).length, 0);
  const baj = enTemp(BAJ, t); const bajN = baj.filter((b) => b.tipo !== 'relevo').length;
  const val = enTemp(VAL, t); const { PREG_VAL } = await import('./valoraciones.js');
  const valKd = {}; val.forEach((v) => { const k = v.kd ? `${v.kd} (${v.lugar || ''})` : v.lugar || '—'; const g = v.r?.general; if (g) (valKd[k] ||= []).push(g); });
  const valKdRows = Object.entries(valKd).map(([k, a]) => [k, r1(a.reduce((x, y) => x + y, 0) / a.length), a.length]).sort((a, b) => b[1] - a[1]);
  const valPreg = PREG_VAL.map((p) => { const a = val.map((v) => v.r?.[p.id]).filter((x) => x > 0); return [p.es, a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : 0]; }).filter((x) => x[1]);
  // ---------- récords
  const R = (recs?.lista || []).filter((r) => r.d && Date.parse(r.d) >= a0 && Date.parse(r.d) < a1 || r.b);
  // ---------- arbitral
  const fic = FIC || []; const zonas = {}; fic.filter((f) => f.activo !== false).forEach((f) => inc(zonas, f.zona ? `Zona ${f.zona}` : 'Sin zona'));
  const enc = enTemp(ENC, t); const resN = (RES || []).filter((r) => enc.some((e) => String(r.id || '').startsWith(e.id + '_'))).length;
  const incA = enTemp(INC, t); const incTipo = {}; incA.forEach((i) => inc(incTipo, i.tipo || '—'));
  // ---------- otros
  const docs = (DOCS || []).filter((d) => !d.temporada || String(d.temporada).startsWith(t.slice(0, 4))); const docCol = {}; docs.forEach((d) => inc(docCol, C.ROLE_LABELS?.[d.colectivo]?.es || d.colectivo));
  const prom = (PROM || []).filter((p) => String(p.temporada || '').startsWith(t.slice(0, 4)) || enTemp([p], t).length);
  const sel = enTemp(SEL, t);
  const ent = enTemp(ENT, t);

  // ---------- conclusiones automáticas
  const concl = [];
  const tAltas = altas.reduce((a, b) => a + b, 0);
  if (tAltas) { const p3 = pct(altas[0] + altas[1] + altas[2], tAltas); concl.push({ eu: `Denboraldiko alten %${p3} lehen hiru hilabeteetan egin zen (${fmtN(tAltas)} alta guztira).`, es: `El ${p3} % de las altas de la temporada se hizo en los tres primeros meses (${fmtN(tAltas)} altas en total).` }); }
  const nQ = cas.filter(queja).length;
  if (nQ) { const [k, n] = top(tq, 1)[0]; const [eu, es] = tqLbl(k); const tc = top(compR, 2).map((x) => x[0]); concl.push({ warn: true, eu: `Erreklamazioen %${pct(n, nQ)} «${eu}» gaiari buruzkoak izan ziren${tc.length ? ` (batez ere ${tc.join(' eta ')})` : ''}.`, es: `El ${pct(n, nQ)} % de las reclamaciones fueron sobre «${es}»${tc.length ? ` (sobre todo ${tc.join(' y ')})` : ''}.` }); }
  if (resp.length) { const p2 = pct(resp.filter((x) => x <= 2).length, resp.length); const slow = respMotRows[0]; concl.push({ eu: `Eskaeren %${p2}ri bi egun baino lehen erantzun zitzaion${slow ? `; motelenak: ${slow[0]} (${String(slow[1]).replace('.', ',')} egun)` : ''}.`, es: `El ${p2} % de las solicitudes se respondió en menos de dos días${slow ? `; las más lentas: ${slow[0]} (${String(slow[1]).replace('.', ',')} días)` : ''}.` }); }
  const topClubs = Object.entries(clubAct).map(([k, v]) => [k, v.sol + v.ces + v.baj + v.prom]).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
  if (topClubs.length) concl.push({ eu: `Klub aktiboenak: ${topClubs.join(' eta ')} (eskaerak, lagapenak, bajak eta promesak batuta).`, es: `Clubes más activos: ${topClubs.join(' y ')} (sumando solicitudes, cesiones, bajas y promesas).` });
  const off = top(temasOff, 1)[0]; if (off && users.length) concl.push({ eu: `Interes gutxien pizten duen gaia «${off[0]}» da: %${pct(off[1], users.length)}k abisuak kendu ditu.`, es: `El tema que menos interesa es «${off[0]}»: el ${pct(off[1], users.length)} % ha quitado sus avisos.` });
  if (liq.length) concl.push({ eu: `Likidazio bakoitzeko batez besteko kostua ${eurTxt(liqTot / liq.length)}${jorN ? `; epaitza-jardunaldi bakoitzeko ${eurTxt(sumK('arb') / jorN)}` : ''}.`, es: `Coste medio por liquidación ${eurTxt(liqTot / liq.length)}${jorN ? `; por jornada arbitral ${eurTxt(sumK('arb') / jorN)}` : ''}.` });
  if (valKdRows.length > 1) concl.push({ eu: `Balorazio onena: ${valKdRows[0][0]} (${String(valKdRows[0][1]).replace('.', ',')}/5); txarrena: ${valKdRows.at(-1)[0]} (${String(valKdRows.at(-1)[1]).replace('.', ',')}/5).`, es: `Sede mejor valorada: ${valKdRows[0][0]} (${String(valKdRows[0][1]).replace('.', ',')}/5); peor valorada: ${valKdRows.at(-1)[0]} (${String(valKdRows.at(-1)[1]).replace('.', ',')}/5).`, warn: valKdRows.at(-1)[1] < 3 });
  if (!concl.length) concl.push({ eu: 'Oraindik ez dago konklusioak ateratzeko adina daturik.', es: 'Todavía no hay datos suficientes para sacar conclusiones.' });

  const H = (eu, es, o = {}) => ({ eu, es, ...o });
  const mesRows = (v, eurF) => MES.map((m, i) => [m, eurF ? eurTxt(v[i]) : v[i]]);
  const na = (x) => (x == null ? '—' : fmtN(x.length));
  const secs = [
    { id: 'resumen', ic: 'star', eu: 'Laburpena eta ondorioak', es: 'Resumen y conclusiones', items: [{ t: 'concl', ...H('Denboraldiaren ondorio nagusiak', 'Conclusiones principales (calculadas con los datos)'), items: concl, how: 'Hurrengo denboraldietan, aurrekoarekin alderatuko da. · En las próximas temporadas se comparará con la anterior.' }] },
    { id: 'personas', ic: 'users', eu: 'Pertsona erabiltzaileak', es: 'Personas usuarias', items: [
      { t: 'bars', ...H('Altak hilabeteka', 'Altas por mes'), labels: MES, series: [{ v: altas, c: COL.azul }], head: ['Mes', 'Altas'], rows: mesRows(altas), nums: [1] },
      { t: 'line', ...H('Erabiltzaileak guztira', 'Personas usuarias acumuladas'), labels: MES, v: acum },
      { t: 'hbar', ...H('Onartutako rolak', 'Roles aprobados'), rows: top(porRol, 10), color: COL.turq },
      { t: 'txt', ...H('Hizkuntza eta abisuak', 'Idioma y avisos'), p: [[`Euskara ${pct(idioma.Euskara, users.length)} % · gaztelania ${pct(idioma.Castellano, users.length)} %`, `Euskera ${pct(idioma.Euskara, users.length)} % · castellano ${pct(idioma.Castellano, users.length)} %`], [`Posta elektronikoko abisuak: ${pct(mailOn, users.length)} %`, `Avisos por correo activados: ${pct(mailOn, users.length)} %`]] }] },
    { id: 'comunicacion', ic: 'msg', eu: 'Komunikazioak', es: 'Comunicaciones', items: [
      { t: 'bars', ...H('Bidalitakoak hilabeteka', 'Enviadas por mes'), labels: MES, series: [{ v: comMes, c: COL.azul }], head: ['Mes', 'Comunicaciones'], rows: mesRows(comMes), nums: [1] },
      { t: 'hbar', ...H('Gaika', 'Por tema'), rows: top(comTema, 10) },
      { t: 'hbar', ...H('Hartzaileak', 'Destinatarios'), rows: top(comDest, 10), color: COL.turq },
      { t: 'table', ...H('Leiho gainerakorra', 'Pantalla emergente: «No volver a mostrar»'), head: ['Aviso', 'Personas'], rows: (AVA || []).map((a) => [a.titulo_es || a.titulo_eu || a.id, ocult[a.id] || 0]), nums: [1] }] },
    { id: 'solicitudes', ic: 'doc', eu: 'Eskaerak', es: 'Solicitudes', items: [
      { t: 'hbar', ...H('Nork', 'Quién las envía'), rows: top(porComo) },
      { t: 'hbar', ...H('Arrazoiak', 'Motivos'), rows: top(porMot, 10), color: COL.turq },
      { t: 'txt', ...H('Erantzunak', 'Respuestas'), p: [[`${cas.length} eskaera · erantzuteko batez beste ${resp.length ? String(r1(resp.reduce((a, b) => a + b, 0) / resp.length)).replace('.', ',') : '—'} egun`, `${cas.length} solicitudes · media de ${resp.length ? String(r1(resp.reduce((a, b) => a + b, 0) / resp.length)).replace('.', ',') : '—'} días para responder`]] }] },
    { id: 'voz', ic: 'msg', eu: 'Erabiltzaileen ahotsa', es: 'La voz de las personas usuarias', items: [
      { t: 'bars', ...H('Eskaerak eta erreklamazioak, hilabeteka', 'Solicitudes y reclamaciones por mes'), labels: MES, series: [{ v: solMes, c: COL.azul, n: 'Solicitudes' }, { v: recMes, c: COL.nar, n: 'Reclamaciones' }], head: ['Mes', 'Solicitudes', 'Reclamaciones'], rows: MES.map((m, i) => [m, solMes[i], recMes[i]]), nums: [1, 2] },
      { t: 'table', ...H('Txapelketa aipatuenak', 'Competiciones más nombradas'), head: ['Competición', 'Solicitudes', 'Reclamaciones'], rows: top(compN, 10).map(([k, n]) => [k, n, compR[k] || 0]), nums: [1, 2] },
      { t: 'quejas', ...H('Kexa nagusiak', 'Principales quejas (por tema)'), items: top(tq, 8).map(([k, n]) => { const [eu, es] = tqLbl(k); return [n, eu, es, top(tqComp[k] || {}, 2).map((x) => x[0]).join(' · ')]; }), how: 'Federazioak eskaera ixtean aukeratzen du gaia; ez da izenik erakusten. · El tema lo elige la federación al cerrar; no se muestra ningún nombre.' },
      ...(motTop.length ? [{ t: 'heat', ...H('Arrazoiak × hilabetea', 'Motivos por mes'), rows: motTop, cols: MES.map((m) => m.split('/').pop().slice(0, 1)), data: heatData }] : []),
      { t: 'hbar', ...H('Erantzuteko egunak arrazoika', 'Días de respuesta por motivo (media)'), rows: respMotRows, color: COL.marino },
      { t: 'txt', ...H('Elkarrizketak', 'Cómo se resuelven'), p: [[`%${pct(primera, cas.length)} lehen erantzunarekin itxi zen · batez beste ${String(msgMedia).replace('.', ',')} mezu kasu bakoitzeko`, `El ${pct(primera, cas.length)} % se cerró con la primera respuesta · media de ${String(msgMedia).replace('.', ',')} mensajes por caso`]] },
      { t: 'hbar', ...H('Abisuak kentzen dituzten gaiak', 'Temas de aviso que más se quitan (personas)'), rows: top(temasOff), color: COL.nar },
      { t: 'table', wide: true, ...H('Klubak, jardueraren arabera', 'Clubes según su actividad en la app'), head: ['Club', 'Solicitudes', 'Reclamaciones', 'Cesiones', 'Bajas y relevos', 'Promesas'], rows: Object.entries(clubAct).sort((a, b) => (b[1].sol + b[1].ces + b[1].baj) - (a[1].sol + a[1].ces + a[1].baj)).slice(0, 25).map(([k, v]) => [k, v.sol, v.rec, v.ces, v.baj, v.prom]), nums: [1, 2, 3, 4, 5] }] },
    { id: 'liquidaciones', ic: 'euro', eu: 'Likidazioak', es: 'Liquidaciones', items: [
      { t: 'hbar', ...H('Zenbatekoa estamentuka', 'Importe por estamento'), rows: top(liqEst).map(([k, v]) => [k, Math.round(v * 100) / 100]), eur: true },
      { t: 'bars', ...H('Gastua hilabeteka', 'Gasto por mes'), labels: MES, series: [{ v: liqMes.map((x) => Math.round(x * 100) / 100), c: COL.marino }], eur: true, head: ['Mes', 'Importe'], rows: mesRows(liqMes, true), nums: [1] },
      { t: 'table', ...H('Kontzeptuak', 'Conceptos'), head: ['Concepto', 'Importe'], rows: [['Km', fmtN(sumK('km')) + ' km'], ['Autopista', eurTxt(sumK('auto'))], ['Transporte colectivo', eurTxt(sumK('colec'))], ['Taxi', eurTxt(sumK('taxi'))], ['Alojamiento', eurTxt(sumK('aloj'))], ['Dietas', eurTxt(sumK('diet'))], ['Arbitraje', eurTxt(sumK('arb'))], ['Otros', eurTxt(sumK('otros'))], ['Total', eurTxt(liqTot)]], nums: [1] },
      { t: 'txt', ...H('Izapidetzea', 'Tramitación'), p: [[`${liq.length} likidazio · ${liq.filter((l) => l.estado === 'aceptada').length} onartuta · onartzeko batez beste ${acepD.length ? String(r1(acepD.reduce((a, b) => a + b, 0) / acepD.length)).replace('.', ',') : '—'} egun`, `${liq.length} liquidaciones · ${liq.filter((l) => l.estado === 'aceptada').length} aceptadas · media de ${acepD.length ? String(r1(acepD.reduce((a, b) => a + b, 0) / acepD.length)).replace('.', ',') : '—'} días hasta aceptarlas`]] }] },
    { id: 'material', ic: 'box', eu: 'Materialaren lagapena eta zerbitzuak', es: 'Cesión de material y servicios', items: [
      { t: 'txt', ...H('Kontratuak', 'Contratos'), p: [[`${ces.filter((c) => !c.servicio).length} lagapen · ${ces.filter((c) => c.servicio).length} zerbitzu · fakturak: ${eurTxt(facturas)}`, `${ces.filter((c) => !c.servicio).length} cesiones · ${ces.filter((c) => c.servicio).length} servicios · facturas: ${eurTxt(facturas)}`]] },
      { t: 'hbar', ...H('Material eskatuena', 'Material más pedido (unidades)'), rows: top(matN) },
      { t: 'hbar', ...H('Erakundeak', 'Entidades'), rows: top(entN), color: COL.turq }] },
    { id: 'competicion', ic: 'pool', eu: 'Txapelketak', es: 'Competición', items: [
      { t: 'bars', ...H('Txapelketak hilabeteka', 'Competiciones por mes'), labels: MES, series: [{ v: compMes, c: COL.azul }], head: ['Mes', 'Competiciones'], rows: mesRows(compMes), nums: [1] },
      { t: 'hbar', ...H('Motak', 'Tipos'), rows: top(compTipo, 10), color: COL.turq },
      { t: 'hbar', ...H('Kiroldegi erabilienak', 'Polideportivos más usados (jornadas)'), rows: top(kdN, 10) },
      { t: 'hbar', ...H('Klub antolatzaileak', 'Clubes organizadores (jornadas)'), rows: top(orgN, 10), color: COL.turq },
      { t: 'txt', ...H('Datuak', 'Datos'), p: [[`${comps.length} txapelketa · ${sedesN} egoitza · ${bajN} baja · ${baj.length - bajN} errelebo · ${(DIR || []).length} zuzeneko`, `${comps.length} competiciones · ${sedesN} sedes · ${bajN} bajas · ${baj.length - bajN} relevos · ${(DIR || []).length} directos`]] },
      { t: 'table', ...H('Egoitzen balorazioa', 'Valoración de sedes (media general /5)'), head: ['Sede', 'Media', 'Respuestas'], rows: valKdRows, nums: [1, 2] },
      { t: 'hbar', ...H('Balorazioa galderaka', 'Valoración por pregunta (media /5)'), rows: valPreg, color: COL.turq }] },
    { id: 'records', ic: 'medal', eu: 'Errekorrak eta marka onenak', es: 'Récords y mejores marcas', items: [
      { t: 'recs', ...H(`${R.filter((r) => r.age === 'ABS').length} errekor · ${R.filter((r) => r.age !== 'ABS').length} marka onen`, `${R.filter((r) => r.age === 'ABS').length} récords · ${R.filter((r) => r.age !== 'ABS').length} mejores marcas batidos`), items: R.map((r) => [r.t, `${r.ev} · ${r.pool} m · ${r.sex}`, `${r.n || ''} · ${r.c || ''} · ${r.d || ''}`, r.age !== 'ABS', r.age === 'ABS' ? 'Récord' : `MM ${r.age}`]) }] },
    { id: 'arbitral', ic: 'whistle', eu: 'Epaile estamentua', es: 'Estamento arbitral', items: [
      { t: 'hbar', ...H('Fitxa aktiboak zonaka', 'Fichas activas por zona'), rows: top(zonas) },
      { t: 'txt', ...H('Inkestak eta komunitatea', 'Encuestas y comunidad'), p: [[`${enc.length} inkesta · ${resN} erantzun · ${(TEM || []).length} gai komunitatean`, `${enc.length} encuestas · ${resN} respuestas · ${(TEM || []).length} temas en la comunidad`]] },
      { t: 'hbar', ...H('Gorabeherak motaka', 'Incidencias por tipo'), rows: top(incTipo), color: COL.nar }] },
    { id: 'otros', ic: 'star', eu: 'Federazioa, GITZ eta dokumentazioa', es: 'Federación, CTGN y documentación', items: [
      { t: 'txt', ...H('Federazioa', 'Federación'), p: [[`Egoitza eskaerak: ${na(SED)} · Batzar Nagusia: ${(asam?.clubes || []).length} klub, ${(asam?.clubes || []).reduce((a, c) => a + (Number(c.votos) || 0), 0)} boto`, `Solicitudes de sede: ${na(SED)} · Asamblea General: ${(asam?.clubes || []).length} clubes, ${(asam?.clubes || []).reduce((a, c) => a + (Number(c.votos) || 0), 0)} votos`]] },
      { t: 'txt', ...H('Etorkizunezko kirolariak eta selekzioa', 'Deportistas promesa y selección'), p: [[`${prom.length} fitxa · ${prom.filter((p) => p.respuesta === 'si' || p.estado === 'solicitada').length} eskatuta · Gipuzkoako selekzioa: ${sel.length} deialdi`, `${prom.length} fichas · ${prom.filter((p) => p.respuesta === 'si' || p.estado === 'solicitada').length} solicitadas · Selección guipuzcoana: ${sel.length} convocatorias`]] },
      { t: 'txt', ...H('GITZ', 'CTGN (solo cifras, sin datos de salud)'), p: [[`${ATL ? ATL.length : '—'} kirolari · ${ENT ? ent.filter((e) => e.periodo !== 'semanal').length : '—'} entrenamendu eta ${ENT ? ent.filter((e) => e.periodo === 'semanal').length : '—'} asteko plan`, `${ATL ? ATL.length : '—'} deportistas · ${ENT ? ent.filter((e) => e.periodo !== 'semanal').length : '—'} entrenamientos y ${ENT ? ent.filter((e) => e.periodo === 'semanal').length : '—'} planes semanales`]] },
      { t: 'hbar', ...H('Dokumentazioa', 'Documentos publicados por colectivo'), rows: top(docCol, 10), color: COL.turq }] },
  ];
  const kpis = [[fmtN(acum[11] || users.length), 'Erabiltzaileak', 'Personas usuarias', tAltas ? `+${fmtN(tAltas)} denboraldian · en la temporada` : ''],
    [fmtN(Object.values(porRol).reduce((a, b) => a + b, 0)), 'Rolak onartuta', 'Roles aprobados', ''], [fmtN(com.length), 'Komunikazioak', 'Comunicaciones', ''],
    [fmtN(cas.length), 'Eskaerak', 'Solicitudes', nQ ? `${nQ} erreklamazio · reclamaciones` : ''], [fmtN(liq.length), 'Likidazioak', 'Liquidaciones', eurTxt(liqTot)],
    [fmtN(ces.length), 'Lagapenak eta zerbitzuak', 'Cesiones y servicios', ''], [fmtN(comps.length), 'Txapelketak', 'Competiciones', ''], [fmtN(R.length), 'Errekor eta marka onenak', 'Récords y mejores marcas', '']];
  const y = Number(t.slice(0, 4));
  return { titulo: `Memoria ${t} · GIF-FGN`, temporada: t, rango: `${y}/10/01 – ${y + 1}/09/30`, generada: new Date().toLocaleDateString('es-ES'), kpis, secs };
}
const tcase = (s) => String(s || '').toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia');
