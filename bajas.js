// =====================================================================
//  v23 · BAJAS Y RELEVOS EN COMPETICIONES (ítem 90)
//  · La dirección de competición (casilla «Dirección de competición», el
//    personal GIF o el administrador/a) sube el LENEX exportado de Splash
//    Meet Manager (.lxf o .lef), empareja los clubes y pone el cierre.
//  · En Firestore se guarda la estructura (pruebas y series, sin datos de
//    nadie) en bajasMeets/{id}, y en bajasMeets/{id}/clubes/{clubId} solo los
//    nadadores/as de cada club (nombre y apellidos, sexo): cada club ve solo
//    los suyos. Nada de fechas de nacimiento ni licencias.
//  · Bajas (con «¿en todas sus pruebas de la jornada?») y relevistas (tantas
//    filas como relevistas tenga la prueba: 4 u 8). Al cerrar, no se acepta nada.
//  · Excel de bajas y de relevos para rehacer las series.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, dmy, confirmSheet } from './ext-common.js';
import { CLUBES, clubKey } from './v12.js';

const C = () => X.C;
const h = (x) => C().href('bajas', C().S.lang, x);
const dir = () => C().isStaff() || C().perm('direccion');
const lab = (o) => o?.[C().S.lang] || '';
const ESTILO = { FREE: { eu: 'librea', es: 'libre' }, BACK: { eu: 'bizkarra', es: 'espalda' }, BREAST: { eu: 'bularra', es: 'braza' }, FLY: { eu: 'tximeleta', es: 'mariposa' }, MEDLEY: { eu: 'estiloak', es: 'estilos' } };
const GEN = { M: { eu: 'gizonezkoak', es: 'masculino' }, F: { eu: 'emakumezkoak', es: 'femenino' }, X: { eu: 'mistoa', es: 'mixto' } };
export const nombrePrueba = (e) => `${tx('Proba', 'Prueba')} ${e.n} · ${e.rc > 1 ? e.rc + '×' : ''}${e.dist} ${lab(ESTILO[e.estilo]) || e.estilo}${e.gen && GEN[e.gen] ? ' ' + lab(GEN[e.gen]) : ''}`;
const fh = (ms) => (ms ? new Date(ms).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const abierto = (m) => m.activo !== false && Date.now() < (m.cierreTs || 0);
const miClub = () => { const P = C().S.profile || {}; return (C().hasRole('club') || C().hasRole('tecnico')) && P.clubId ? P.clubId : ''; };

export async function viewBajas(view, alive, extra) {
  const c = C(); const p = String(extra || '').split('/').filter(Boolean);
  if (!c.S.user) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  if (!dir() && !miClub()) { view.innerHTML = notice('🔒 ' + tx('Atal hau klubentzat eta teknikarientzat da (klub bat esleituta).', 'Este apartado es para clubes y técnicos/as (con club asignado).')); return; }
  if (p[0] === 'federacion' && dir()) return p[1] === 'nueva' ? subirLenex(view, alive) : p[1] ? meetDir(view, alive, p[1]) : listDir(view, alive);
  if (p[0]) return meetClub(view, alive, p[0], p[1] || 'baja');
  if (dir() && !miClub()) return listDir(view, alive);
  return listClub(view, alive);
}

// ---------------------------------------------------------------------
//  LENEX: lectura en el navegador (zip .lxf o XML .lef)
// ---------------------------------------------------------------------
async function leerLenex(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  let xml;
  if (buf[0] === 0x50 && buf[1] === 0x4b) {   // zip
    const { unzipSync, strFromU8 } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js');
    const files = unzipSync(buf); const k = Object.keys(files).find((n) => /\.lef$/i.test(n)) || Object.keys(files)[0];
    if (!k) throw new Error(tx('Fitxategia hutsik dago.', 'El archivo está vacío.'));
    xml = strFromU8(files[k]);
  } else xml = new TextDecoder('utf-8').decode(buf);
  const d = new DOMParser().parseFromString(xml, 'application/xml');
  if (d.querySelector('parsererror') || !d.querySelector('MEET')) throw new Error(tx('Ez da LENEX fitxategi zuzena.', 'No es un archivo LENEX válido.'));
  const m = d.querySelector('MEET'); const A = (el, k) => el?.getAttribute(k) || '';
  const sesiones = []; const eventos = [];
  d.querySelectorAll('SESSION').forEach((s) => {
    const hora = A(s, 'daytime') || (A(m, 'city').match(/\b(\d{1,2}:\d{2})\b/) || [])[1] || '';
    sesiones.push({ n: +A(s, 'number') || sesiones.length + 1, fecha: A(s, 'date'), hora });
    s.querySelectorAll('EVENT').forEach((e) => {
      const sw = e.querySelector('SWIMSTYLE');
      eventos.push({ id: A(e, 'eventid'), n: +A(e, 'number'), ses: +A(s, 'number') || 1, gen: A(e, 'gender') || '', dist: +A(sw, 'distance'), rc: +A(sw, 'relaycount') || 1, estilo: A(sw, 'stroke'),
        heats: [...e.querySelectorAll('HEAT')].map((x) => ({ id: A(x, 'heatid'), n: +A(x, 'number') })).sort((a, b) => a.n - b.n) });
    });
  });
  const clubes = [...d.querySelectorAll('CLUB')].map((cl) => {
    const atletas = []; const entries = [];
    cl.querySelectorAll(':scope > ATHLETES > ATHLETE').forEach((a) => {
      atletas.push({ id: A(a, 'athleteid'), nom: A(a, 'firstname'), ap: A(a, 'lastname'), gen: A(a, 'gender') });
      a.querySelectorAll('ENTRY').forEach((en) => { if (A(en, 'heatid') && A(en, 'status') !== 'WDR') entries.push({ a: A(a, 'athleteid'), e: A(en, 'eventid'), hh: A(en, 'heatid'), l: +A(en, 'lane') }); });
    });
    const relevos = [];
    cl.querySelectorAll(':scope > RELAYS > RELAY').forEach((r) => r.querySelectorAll('ENTRY').forEach((en) => {
      if (A(en, 'heatid') && A(en, 'status') !== 'WDR') relevos.push({ e: A(en, 'eventid'), hh: A(en, 'heatid'), l: +A(en, 'lane'), gen: A(r, 'gender'), num: A(r, 'number'),
        pos: [...en.querySelectorAll('RELAYPOSITION')].map((x) => ({ a: A(x, 'athleteid'), n: +A(x, 'number') })) });
    }));
    return { lenex: A(cl, 'clubid'), code: A(cl, 'code'), name: A(cl, 'name'), atletas, entries, relevos };
  });
  return { nombre: A(m, 'name'), lugar: A(m, 'city').replace(/\s*\d{1,2}:\d{2}\s*/, '').trim() || A(m, 'state'), piscina: A(m, 'course'), sesiones, eventos, clubes };
}

// ---------------------------------------------------------------------
//  Dirección de competición
// ---------------------------------------------------------------------
async function listDir(view, alive) {
  const c = C(); view.innerHTML = loading();
  const ls = await c.api.colList('bajasMeets', []).catch(() => []); if (!alive()) return;
  ls.sort((a, b) => (b.fechaIni || '').localeCompare(a.fechaIni || ''));
  view.innerHTML = back(c.isStaff() ? c.href('intranet', c.S.lang, 'g/tramites') : c.href('home', c.S.lang)) + `<h1>🏊 ${tx('Bajak eta erreleboak', 'Bajas y relevos')}</h1>
    <a class="btn" href="${h('federacion/nueva')}">＋ ${tx('LENEXa igo', 'Subir LENEX')}</a>
    ${miClub() ? `<p><a href="${h('')}">${tx('Nire klubaren bajak eta erreleboak', 'Bajas y relevos de mi club')} ›</a></p>` : ''}
    <div class="card">${ls.map((m) => `<a class="msg-row" href="${h('federacion/' + m.id)}"><span class="msg-t"><strong>${esc(m.nombre)}</strong><small>${esc(m.lugar || '')} · ${dmy(m.fechaIni)} · ${tx('Itxiera', 'Cierre')}: ${fh(m.cierreTs)}</small></span>
      <span class="st-pill ${abierto(m) ? 'ok' : 'off'}">${abierto(m) ? tx('Irekita', 'Abierto') : tx('Itxita', 'Cerrado')}</span></a>`).join('') || `<p class="muted">${tx('Ez dago txapelketarik.', 'No hay competiciones.')}</p>`}</div>`;
}

async function subirLenex(view, alive) {
  const c = C();
  view.innerHTML = back(h('federacion')) + `<h1>＋ ${tx('LENEXa igo', 'Subir LENEX')}</h1>
    <section class="card form"><p class="fine">${tx('Splash Meet Manager-etik esportatutako fitxategia (.lxf edo .lef), serieekin. Proben eta serieen egitura eta klub bakoitzaren igerilariak bakarrik gordetzen dira (izena eta abizenak); ez jaiotze-datarik ez lizentziarik.', 'El archivo exportado de Splash Meet Manager (.lxf o .lef), con las series. Solo se guardan las pruebas y series y los nadadores/as de cada club (nombre y apellidos); ni fechas de nacimiento ni licencias.')}</p>
      <label class="btn secondary file-btn">📎 ${tx('Aukeratu fitxategia', 'Elegir archivo')}<input type="file" id="lx" accept=".lxf,.lef,.xml,.zip" hidden></label></section><div id="lx-out"></div>`;
  const map = (await c.api.colGet('config', 'bajasClubes').catch(() => null))?.map || {};
  view.querySelector('#lx').onchange = async (e) => {
    const out = view.querySelector('#lx-out'); const file = e.target.files[0]; if (!file) return;
    out.innerHTML = loading();
    let L; try { L = await leerLenex(file); } catch (err) { out.innerHTML = notice('⚠️ ' + esc(err.message)); return; }
    const ses = L.sesiones[0] || {}; const fechaIni = L.sesiones.map((s) => s.fecha).sort()[0] || ''; const hora = ses.hora || '';
    const def = (cl) => map[cl.code || cl.name] || CLUBES.find((n) => clubKey(n) === clubKey(cl.name)) || CLUBES.find((n) => clubKey(n).includes(clubKey(cl.name).split('-')[0])) || '';
    const nSer = L.eventos.reduce((s, x) => s + x.heats.length, 0); const nRel = L.clubes.reduce((s, x) => s + x.relevos.length, 0);
    out.innerHTML = `<form class="card form" id="lf"><div class="ok-note">✔ ${esc(L.nombre)} · ${L.sesiones.length} ${tx('jardunaldi', 'jornada(s)')} · ${L.eventos.length} ${tx('proba', 'pruebas')} · ${nSer} ${tx('serie', 'series')} · ${L.clubes.length} ${tx('klub', 'clubes')} · ${nRel} ${tx('errelebo', 'relevos')}</div>
      <label>${tx('Izena', 'Nombre')}<input name="nom" value="${esc(L.nombre)}" maxlength="140" required></label>
      <label>${tx('Lekua', 'Lugar')}<input name="lugar" value="${esc(L.lugar)}" maxlength="80"></label>
      <div class="two"><label>${tx('Jardunaldiaren hasiera', 'Inicio de la jornada')}<input type="datetime-local" name="ini" required value="${fechaIni && hora ? fechaIni + 'T' + hora.padStart(5, '0') : fechaIni ? fechaIni + 'T09:00' : ''}"></label>
        <label>${tx('Epearen itxiera', 'Cierre del plazo')}<input type="datetime-local" name="cierre" required></label></div>
      <p class="fine">${tx('Lehenetsia: hasiera baino 30 minutu lehenago. Itxi ondoren formularioa itxita geratzen da.', 'Por defecto, 30 minutos antes del inicio. Después del cierre el formulario queda cerrado.')}</p>
      <h3>${tx('Fitxategiko klubak → aplikazioko klubak', 'Clubes del archivo → clubes de la app')}</h3>
      ${L.clubes.map((cl, i) => `<div class="two"><span>${esc(cl.name)} <small class="fine">(${cl.atletas.length})</small></span><select data-cl="${i}"><option value="">— ${tx('Ez erakutsi', 'No mostrar')} —</option>${CLUBES.map((n) => `<option ${def(cl) === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`).join('')}
      <p class="fine">${tx('Gogoratu egiten da hurrengo txapelketetarako.', 'Se recuerda para las siguientes competiciones.')}</p>
      <button class="btn" id="lf-save">${tx('Gorde eta ireki epea', 'Guardar y abrir el plazo')}</button></form>`;
    const f = out.querySelector('#lf');
    const setCierre = () => { if (!f.ini.value) return; const d = new Date(new Date(f.ini.value).getTime() - 30 * 60000); f.cierre.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
    setCierre(); f.ini.onchange = setCierre;
    f.onsubmit = async (ev) => { ev.preventDefault();
      const btn = out.querySelector('#lf-save'); btn.disabled = true;
      try {
        const asign = L.clubes.map((cl, i) => ({ cl, app: f.querySelector(`[data-cl="${i}"]`).value })).filter((x) => x.app);
        if (!asign.length) throw new Error(tx('Lotu klub bat gutxienez.', 'Empareja al menos un club.'));
        const nuevoMap = { ...map }; asign.forEach(({ cl, app }) => { nuevoMap[cl.code || cl.name] = app; });
        const id = await c.api.colAdd('bajasMeets', { nombre: f.nom.value.trim(), lugar: f.lugar.value.trim(), piscina: L.piscina, fechaIni, inicio: f.ini.value, cierreTs: new Date(f.cierre.value).getTime(), activo: true,
          sesiones: L.sesiones, eventos: L.eventos, clubes: asign.map(({ cl, app }) => ({ lenex: cl.lenex, nombreLenex: cl.name, club: app, clubId: clubKey(app) })), autor: c.S.user.uid });
        for (const { cl, app } of asign) await c.api.colSet(`bajasMeets/${id}/clubes`, clubKey(app), { clubId: clubKey(app), club: app, atletas: cl.atletas, entries: cl.entries, relevos: cl.relevos }, false);
        await c.api.colSet('config', 'bajasClubes', { map: nuevoMap }, true).catch(() => {});
        c.toast(tx('Gordeta. Klubek bajak eta erreleboak bidal ditzakete.', 'Guardado. Los clubes ya pueden enviar bajas y relevos.'), 'ok'); location.hash = h('federacion/' + id);
      } catch (err) { toastErr(err); btn.disabled = false; }
    };
  };
}

async function excel(m, envios) {
  const mod = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs'); const XLSX = mod.utils ? mod : mod.default;
  const ev = Object.fromEntries((m.eventos || []).map((e) => [e.id, e])); const ht = (e, hh) => e?.heats?.find((x) => x.id === hh)?.n || '';
  const P = tx('Proba', 'Prueba'); const S = tx('Seriea', 'Serie'); const K = tx('Kalea', 'Calle');
  const bajas = []; const rel = [];
  for (const x of envios) {
    if (x.tipo === 'baja') for (const b of [x.baja, ...(x.baja.otras || [])]) { const e = ev[b.e]; bajas.push({ [P]: e?.n || '', [tx('Proba (izena)', 'Prueba (nombre)')]: e ? nombrePrueba(e) : '', [S]: ht(e, b.hh), [K]: b.l, [tx('Igerilaria', 'Nadador/a')]: x.baja.nombre, Club: x.club, [tx('Jardunaldi osoa', 'Toda la jornada')]: x.baja.todas ? tx('Bai', 'Sí') : 'No', [tx('Bidalia', 'Enviada')]: c2(x.fecha) }); }
    else { const e = ev[x.relevo.e]; const r = { [P]: e?.n || '', [tx('Proba (izena)', 'Prueba (nombre)')]: e ? nombrePrueba(e) : '', [S]: ht(e, x.relevo.hh), [K]: x.relevo.l, Club: x.club };
      (x.relevo.relevistas || []).forEach((p) => { r[`${p.pos}.º`] = p.nombre; }); r[tx('Bidalia', 'Enviada')] = c2(x.fecha); rel.push(r); }
  }
  const sort = (a, b) => (a[P] - b[P]) || (a[S] - b[S]) || (a[K] - b[K]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bajas.sort(sort).length ? bajas : [{ [P]: '' }]), tx('Bajak', 'Bajas'));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rel.sort(sort).length ? rel : [{ [P]: '' }]), tx('Erreleboak', 'Relevos'));
  const url = URL.createObjectURL(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/octet-stream' }));
  const a = document.createElement('a'); a.href = url; a.download = `Bajas-relevos-${(m.nombre || '').replace(/[^\w-]+/g, '_').slice(0, 40)}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const c2 = (f) => (f ? new Date(f).toLocaleString('es-ES') : '');

async function meetDir(view, alive, id) {
  const c = C(); view.innerHTML = loading();
  const [m, envios] = await Promise.all([c.api.colGet('bajasMeets', id), c.api.colList('bajasRelevos', [['mid', '==', id]]).catch(() => [])]);
  if (!alive()) return; if (!m) { view.innerHTML = notice(c.t('notFound')); return; }
  const ev = Object.fromEntries((m.eventos || []).map((e) => [e.id, e]));
  envios.filter((x) => x.visto === false).forEach((x) => c.api.colUpdate('bajasRelevos', x.id, { visto: true }).catch(() => {}));
  const B = envios.filter((x) => x.tipo === 'baja'); const R = envios.filter((x) => x.tipo === 'relevo');
  const loc = (ms) => { const d = new Date(ms); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  view.innerHTML = back(h('federacion')) + `<h1>${esc(m.nombre)}</h1>
    <p>${esc(m.lugar || '')} · ${dmy(m.fechaIni)} <span class="st-pill ${abierto(m) ? 'ok' : 'off'}">${abierto(m) ? tx('Irekita', 'Abierto') : tx('Itxita', 'Cerrado')}</span></p>
    <form class="card form" id="mc"><div class="two"><label>${tx('Epearen itxiera', 'Cierre del plazo')}<input type="datetime-local" name="cierre" value="${loc(m.cierreTs)}"></label>
      <label class="check"><input type="checkbox" name="act" ${m.activo !== false ? 'checked' : ''}> ${tx('Klubentzat ikusgai', 'Visible para los clubes')}</label></div><button class="btn small">${c.t('save')}</button></form>
    <div class="actions"><button class="btn" id="xls">⬇ ${tx('Bajen eta erreleboen Excela', 'Excel de bajas y relevos')}</button><button class="btn small danger" id="del">🗑️ ${tx('Txapelketa ezabatu', 'Borrar la competición')}</button></div>
    <h2>${tx('Bajak', 'Bajas')} (${B.length})</h2><div class="card">${B.map((x) => `<div class="msg-row"><span class="msg-t"><strong>${esc(x.baja.nombre)} · ${esc(x.club)}</strong><small>${[x.baja, ...(x.baja.otras || [])].map((b) => `${ev[b.e]?.n || '?'}/${ev[b.e]?.heats?.find((y) => y.id === b.hh)?.n || '?'}/${b.l}`).join(' · ')}${x.baja.todas ? ' · ' + tx('jardunaldi osoa', 'toda la jornada') : ''}</small></span></div>`).join('') || `<p class="muted">—</p>`}</div>
    <h2>${tx('Erreleboak', 'Relevos')} (${R.length})</h2><div class="card">${R.map((x) => `<div class="msg-row"><span class="msg-t"><strong>${esc(x.club)} · ${esc(ev[x.relevo.e] ? nombrePrueba(ev[x.relevo.e]) : '')}</strong><small>${tx('Seriea', 'Serie')} ${ev[x.relevo.e]?.heats?.find((y) => y.id === x.relevo.hh)?.n || '?'} · ${tx('kalea', 'calle')} ${x.relevo.l} · ${(x.relevo.relevistas || []).map((p) => esc(p.nombre)).join(', ')}</small></span></div>`).join('') || `<p class="muted">—</p>`}</div>`;
  view.querySelector('#xls').onclick = () => excel(m, envios).catch(toastErr);
  view.querySelector('#mc').onsubmit = async (e) => { e.preventDefault(); try { await c.api.colUpdate('bajasMeets', id, { cierreTs: new Date(e.target.cierre.value).getTime(), activo: e.target.act.checked }); c.toast(c.t('saved'), 'ok'); meetDir(view, alive, id); } catch (err) { toastErr(err); } };
  view.querySelector('#del').onclick = async () => {
    if (!(await confirmSheet({ titulo: tx('Txapelketa ezabatu', 'Borrar la competición'), borra: [tx('Serieak, klubetako igerilariak eta jasotako bajak eta erreleboak', 'Las series, los nadadores/as de los clubes y las bajas y relevos recibidos')], conserva: [tx('Deskargatu duzun Excela', 'El Excel que hayas descargado')], boton: tx('Ezabatu', 'Borrar') }))) return;
    try { for (const x of envios) await c.api.colDel('bajasRelevos', x.id); for (const cl of m.clubes || []) await c.api.colDel(`bajasMeets/${id}/clubes`, cl.clubId).catch(() => {}); await c.api.colDel('bajasMeets', id); location.hash = h('federacion'); } catch (err) { toastErr(err); } };
}

// ---------------------------------------------------------------------
//  Clubes y técnicos/as
// ---------------------------------------------------------------------
async function listClub(view, alive) {
  const c = C(); view.innerHTML = loading();
  const ls = (await c.api.colList('bajasMeets', [['activo', '==', true]]).catch(() => [])).filter((m) => (m.clubes || []).some((x) => x.clubId === miClub()));
  if (!alive()) return;
  ls.sort((a, b) => (a.fechaIni || '').localeCompare(b.fechaIni || ''));
  view.innerHTML = back(c.href('intranet', c.S.lang, `zona/${c.hasRole('club') ? 'club' : 'tecnico'}/gestiones`)) + `<h1>🏊 ${tx('Bajak eta erreleboak', 'Bajas y relevos')}</h1>
    ${dir() ? `<p><a href="${h('federacion')}">${tx('Txapelketaren zuzendaritza', 'Dirección de competición')} ›</a></p>` : ''}
    <div class="card">${ls.map((m) => `<a class="msg-row" href="${h(m.id)}"><span class="msg-t"><strong>${esc(m.nombre)}</strong><small>${esc(m.lugar || '')} · ${dmy(m.fechaIni)} · ${tx('Epea', 'Plazo')}: ${fh(m.cierreTs)}</small></span>
      <span class="st-pill ${abierto(m) ? 'ok' : 'off'}">${abierto(m) ? tx('Irekita', 'Abierto') : tx('Itxita', 'Cerrado')}</span></a>`).join('') || `<p class="muted">${tx('Une honetan ez dago txapelketarik zure klubarentzat.', 'Ahora mismo no hay competiciones para tu club.')}</p>`}</div>`;
}

async function meetClub(view, alive, id, tab) {
  const c = C(); const cid = miClub(); const P = c.S.profile; view.innerHTML = loading();
  if (!cid) { location.hash = h('federacion'); return; }
  const [m, cd, mios] = await Promise.all([c.api.colGet('bajasMeets', id), c.api.colGet(`bajasMeets/${id}/clubes`, cid).catch(() => null), c.api.colList('bajasRelevos', [['mid', '==', id], ['clubId', '==', cid]]).catch(() => [])]);
  if (!alive()) return; if (!m || !cd) { view.innerHTML = back(h('')) + notice(tx('Zure klubak ez du daturik txapelketa honetan.', 'Tu club no tiene datos en esta competición.')); return; }
  const open = abierto(m); const ev = Object.fromEntries((m.eventos || []).map((e) => [e.id, e]));
  const atl = Object.fromEntries((cd.atletas || []).map((a) => [a.id, a])); const nom = (a) => (a ? `${a.nom} ${a.ap}` : '—');
  const tabs = [['baja', tx('Bajak', 'Bajas')], ['relevo', tx('Erreleboak', 'Relevos')], ['mios', tx('Bidalitakoak', 'Enviados') + ` (${mios.length})`]];
  const head = back(h('')) + `<h1>${esc(m.nombre)}</h1><p class="fine">${esc(m.lugar || '')} · ${esc(m.inicio ? m.inicio.replace('T', ' · ') : dmy(m.fechaIni))}</p>
    <p class="${open ? 'warn-note' : 'bad-note'}"><b>${open ? tx('Epea: ', 'Plazo hasta: ') + fh(m.cierreTs) + tx(' · gero formularioa itxi egiten da', ' · después el formulario se cierra') : tx('Epea itxita dago: ez da ezer gehiago onartzen.', 'El plazo está cerrado: no se acepta nada más.')}</b></p>
    <div class="seg seg-wrap" role="tablist">${tabs.map(([k, t]) => `<a role="tab" class="${tab === k ? 'on' : ''}" href="${h(id + '/' + k)}">${t}</a>`).join('')}</div>`;
  const misEnt = (cd.entries || []); const misRel = (cd.relevos || []);
  if (tab === 'mios') {
    view.innerHTML = head + `<div class="card">${mios.sort((a, b) => (b.fecha || 0) - (a.fecha || 0)).map((x) => `<div class="msg-row"><span class="msg-t"><strong>${x.tipo === 'baja' ? '🚫 ' + esc(x.baja.nombre) : '🔁 ' + esc(ev[x.relevo.e] ? nombrePrueba(ev[x.relevo.e]) : '')}</strong>
      <small>${x.tipo === 'baja' ? [x.baja, ...(x.baja.otras || [])].map((b) => `${tx('Proba', 'Prueba')} ${ev[b.e]?.n || '?'}`).join(', ') : (x.relevo.relevistas || []).map((p) => esc(p.nombre)).join(', ')} · ${esc(x.autorNombre || '')}</small></span>
      ${open ? `<button class="btn small danger" data-del="${x.id}">✕</button>` : ''}</div>`).join('') || `<p class="muted">—</p>`}</div>`;
    view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => { try { await c.api.colDel('bajasRelevos', b.dataset.del); meetClub(view, alive, id, tab); } catch (err) { toastErr(err); } }; });
    return;
  }
  if (!open) { view.innerHTML = head + notice('🔒 ' + tx('Formularioa itxita dago.', 'El formulario está cerrado.')); return; }
  const st = { e: '', hh: '' };
  if (tab === 'baja') {
    const evs = (m.eventos || []).filter((e) => e.rc === 1 && misEnt.some((x) => x.e === e.id)).sort((a, b) => a.n - b.n);
    const draw = () => {
      const e = ev[st.e]; const enSerie = misEnt.filter((x) => x.e === st.e && x.hh === st.hh).sort((a, b) => a.l - b.l);
      view.innerHTML = head + `<form class="card form" id="bf"><h2>${tx('Baja eman', 'Dar de baja')}</h2>
        <label>1 · ${tx('Proba', 'Prueba')}<select name="e"><option value="">—</option>${evs.map((x) => `<option value="${x.id}" ${st.e === x.id ? 'selected' : ''}>${esc(nombrePrueba(x))}</option>`).join('')}</select></label>
        ${e ? `<div><b class="fine">2 · ${tx('Seriea', 'Serie')}</b><div class="serie-btns">${e.heats.map((x) => `<button type="button" class="${st.hh === x.id ? 'on' : ''}" data-hh="${x.id}" ${misEnt.some((y) => y.e === e.id && y.hh === x.id) ? '' : 'disabled'}>${x.n}</button>`).join('')}</div>
          <p class="fine">${tx('Zure klubeko igerilariak dituzten serieak bakarrik daude gaituta.', 'Solo están activas las series con nadadores/as de tu club.')}</p></div>` : ''}
        ${st.hh ? `<label>3 · ${tx('Igerilaria (zure klubekoa)', 'Nadador/a (de tu club)')}<select name="a">${enSerie.map((x) => `<option value="${x.a}|${x.l}">${tx('Kalea', 'Calle')} ${x.l} · ${esc(nom(atl[x.a]))}</option>`).join('')}</select></label>
          <button class="btn">${tx('Baja berretsi', 'Confirmar baja')}</button>` : ''}</form><div id="b-q"></div>`;
      const f = view.querySelector('#bf');
      f.e.onchange = () => { st.e = f.e.value; st.hh = ''; draw(); };
      view.querySelectorAll('[data-hh]').forEach((b) => { b.onclick = () => { st.hh = b.dataset.hh; draw(); }; });
      f.onsubmit = (ev2) => { ev2.preventDefault(); if (!f.a) return;
        const [aid, l] = f.a.value.split('|'); const a = atl[aid];
        const otras = misEnt.filter((x) => x.a === aid && !(x.e === st.e && x.hh === st.hh) && (ev[x.e]?.ses || 1) === (e.ses || 1));
        const enviar = async (todas) => {
          try { await c.api.colAdd('bajasRelevos', { mid: id, clubId: cid, club: cd.club, tipo: 'baja', uid: c.S.user.uid, autorNombre: c.fullName(P), visto: false,
              baja: { e: st.e, hh: st.hh, l: +l, a: aid, nombre: nom(a), todas, otras: todas ? otras.map((x) => ({ e: x.e, hh: x.hh, l: x.l })) : [] } });
            c.toast(tx('Baja bidalita', 'Baja enviada'), 'ok'); location.hash = h(id + '/mios'); } catch (err) { toastErr(err); } };
        if (!otras.length) return enviar(false);
        view.querySelector('#b-q').innerHTML = `<div class="card warn"><b>${esc(nom(a))} ${tx('jardunaldi honetan proba gehiago ditu:', 'tiene más pruebas en esta jornada:')}</b>
          <ul>${otras.map((x) => `<li>${esc(nombrePrueba(ev[x.e]))} · ${tx('seriea', 'serie')} ${ev[x.e].heats.find((y) => y.id === x.hh)?.n} · ${tx('kalea', 'calle')} ${x.l}</li>`).join('')}</ul>
          <b>${tx('Guztietan baja ematen diogu?', '¿Le damos de baja en todas?')}</b><div class="two"><button type="button" class="btn" id="q-all">${tx('Bai, guztietan', 'Sí, en todas')}</button><button type="button" class="btn secondary" id="q-one">${tx('Honetan bakarrik', 'Solo en esta')}</button></div></div>`;
        view.querySelector('#q-all').onclick = () => enviar(true); view.querySelector('#q-one').onclick = () => enviar(false);
        view.querySelector('#b-q').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    };
    draw(); return;
  }
  // Relevos
  const evs = (m.eventos || []).filter((e) => e.rc > 1 && misRel.some((x) => x.e === e.id)).sort((a, b) => a.n - b.n);
  const draw = () => {
    const e = ev[st.e]; const calles = misRel.filter((x) => x.e === st.e && x.hh === st.hh).sort((a, b) => a.l - b.l);
    const gen = e?.gen || ''; const aptos = (cd.atletas || []).filter((a) => !gen || gen === 'X' || a.gen === gen).sort((a, b) => nom(a).localeCompare(nom(b)));
    const r0 = calles.find((x) => String(x.l) === String(st.l)) || calles[0];
    view.innerHTML = head + `<form class="card form" id="rf"><h2>${tx('Erreleboak', 'Relevistas')}</h2>
      <label>1 · ${tx('Errelebo proba', 'Prueba de relevo')}<select name="e"><option value="">—</option>${evs.map((x) => `<option value="${x.id}" ${st.e === x.id ? 'selected' : ''}>${esc(nombrePrueba(x))}</option>`).join('')}</select></label>
      ${e ? `<div><b class="fine">2 · ${tx('Seriea', 'Serie')}</b><div class="serie-btns">${e.heats.map((x) => `<button type="button" class="${st.hh === x.id ? 'on' : ''}" data-hh="${x.id}" ${misRel.some((y) => y.e === e.id && y.hh === x.id) ? '' : 'disabled'}>${x.n}</button>`).join('')}</div></div>` : ''}
      ${st.hh ? `<label>3 · ${tx('Kalea', 'Calle')}<select name="l">${calles.map((x) => `<option value="${x.l}" ${r0 === x ? 'selected' : ''}>${tx('Kalea', 'Calle')} ${x.l}</option>`).join('')}</select></label>
        <fieldset><legend>4 · ${tx('Ordena', 'Orden')} (${e.rc} ${tx('erreleboko', 'relevistas')})</legend>
        ${Array.from({ length: e.rc }, (_, i) => { const pre = r0?.pos?.find((p) => p.n === i + 1)?.a || '';
          return `<label class="rel-row"><b>${i + 1}.º</b><select name="p${i + 1}" required aria-label="${tx('Erreleboko', 'Relevista')} ${i + 1}"><option value="">—</option>${aptos.map((a) => `<option value="${a.id}" ${pre === a.id ? 'selected' : ''}>${esc(nom(a))}</option>`).join('')}</select></label>`; }).join('')}
        </fieldset><p class="fine">${tx('Zure klubak txapelketan izena emandako igerilariak.', 'Los nadadores/as inscritos por tu club en el campeonato.')}</p>
        <button class="btn">${tx('Erreleboak bidali', 'Enviar relevistas')}</button>` : ''}</form>`;
    const f = view.querySelector('#rf');
    f.e.onchange = () => { st.e = f.e.value; st.hh = ''; st.l = ''; draw(); };
    view.querySelectorAll('[data-hh]').forEach((b) => { b.onclick = () => { st.hh = b.dataset.hh; st.l = ''; draw(); }; });
    if (f.l) f.l.onchange = () => { st.l = f.l.value; draw(); };
    f.onsubmit = async (ev2) => { ev2.preventDefault(); if (!f.l) return;
      const ids = Array.from({ length: e.rc }, (_, i) => f['p' + (i + 1)].value);
      if (ids.some((x) => !x)) return c.toast(tx('Bete ordena osoa.', 'Completa todo el orden.'), 'error');
      if (new Set(ids).size !== ids.length) return c.toast(tx('Igerilari bera bi aldiz dago.', 'Hay un nadador/a repetido.'), 'error');
      try { await c.api.colAdd('bajasRelevos', { mid: id, clubId: cid, club: cd.club, tipo: 'relevo', uid: c.S.user.uid, autorNombre: c.fullName(P), visto: false,
          relevo: { e: st.e, hh: st.hh, l: +f.l.value, relevistas: ids.map((a, i) => ({ pos: i + 1, a, nombre: nom(atl[a]) })) } });
        c.toast(tx('Erreleboak bidalita', 'Relevistas enviados'), 'ok'); location.hash = h(id + '/mios'); } catch (err) { toastErr(err); } };
  };
  draw();
}
