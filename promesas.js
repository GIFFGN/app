// =====================================================================
//  v21 · DEPORTISTAS PROMESA / ETORKIZUNEZKO KIROLARIAK (ítem 81)
//  El club (cuentas de club y su personal técnico) rellena una ficha por
//  deportista, con los campos de KirolData (Diputación Foral de Gipuzkoa,
//  sin fax) y méritos ilimitados, dentro del plazo que abre la federación.
//  La federación ve las fichas de todos los clubes, descarga el Excel para
//  KirolData, hace la solicitud FUERA de la app y contesta a cada ficha
//  «Solicitada» o «No solicitada + motivo» (aviso al club: app + correo).
//  Datos personales de menores: solo los ven el club y la federación.
//  Firestore: config/promesas (temporada, plazo), promesas/{id}.
// =====================================================================
import { X, tx, esc, back, card, loading, notice, toastErr, dmy, isoDay, filtros, bindFiltros, coincide, confirmSheet } from './ext-common.js';

const MODS = [['natacion', 'Igeriketa', 'Natación'], ['artistica', 'Igeriketa artistikoa', 'Natación artística'], ['waterpolo', 'Waterpoloa', 'Waterpolo'], ['salvamento', 'Salbamendua eta sorospena', 'Salvamento y socorrismo']];
const modNom = (k) => { const m = MODS.find((x) => x[0] === k); return m ? tx(m[1], m[2]) : k; };
const EST = { pendiente: ['Zain', 'Pendiente', 'wait'], solicitada: ['Eskatua', 'Solicitada', 'ok'], no: ['Ez da eskatu', 'No solicitada', 'bad'] };
const pill = (p) => `<span class="st-pill ${EST[p.estado][2]}">${esc(tx(EST[p.estado][0], EST[p.estado][1]))}</span>`;
const h = (x = '') => X.C.href('promesas', X.C.S.lang, x);
const tsIni = (iso) => new Date(iso + 'T00:00:00').getTime();
const tsFin = (iso) => new Date(iso + 'T23:59:59').getTime();
const abierto = (c) => !!c?.abreTs && Date.now() >= c.abreTs && Date.now() <= c.cierraTs;
const plazoTxt = (c) => (!c?.abre ? tx('Federazioak ez du eperik ireki oraindik.', 'La federación aún no ha abierto el plazo.')
  : abierto(c) ? tx(`Epea irekita ${dmy(c.cierra)} arte.`, `Plazo abierto hasta el ${dmy(c.cierra)}.`)
  : Date.now() < c.abreTs ? tx(`Epea ${dmy(c.abre)}an irekiko da.`, `El plazo se abre el ${dmy(c.abre)}.`) : tx(`Epea itxita (${dmy(c.cierra)}).`, `Plazo cerrado (${dmy(c.cierra)}).`));
const miClub = () => { const C = X.C; return (C.hasRole('club') || C.hasRole('tecnico')) && C.S.profile?.clubId ? C.S.profile.clubId : ''; };
const nomDep = (p) => [p.dep?.nombre, p.dep?.ap1, p.dep?.ap2].filter(Boolean).join(' ');
const cfgGet = async () => { try { return (await X.C.api.colGet('config', 'promesas')) || {}; } catch { return {}; } };

export async function viewPromesas(view, alive, extra) {
  const C = X.C; const staff = C.isStaff(); const clubish = C.hasRole('club') || C.hasRole('tecnico');
  if (!staff && !clubish) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  const p = String(extra || '').split('/').filter(Boolean);
  if (staff && (p[0] === 'federacion' || !clubish)) return p[1] ? fedDetail(view, alive, p[1]) : fedList(view, alive);
  if (p[0] === 'nueva') return form(view, alive, null);
  if (p[0] === 'editar' && p[1]) return form(view, alive, p[1]);
  return clubList(view, alive, p[0]);
}

// ---------------------------------------------------------------------
//  Club
// ---------------------------------------------------------------------
async function clubList(view, alive, tSel) {
  const C = X.C; const zona = C.hasRole('club') ? 'club' : 'tecnico'; const up = C.href('intranet', C.S.lang, `zona/${zona}/gestiones`);
  if (!miClub()) { view.innerHTML = back(up) + notice(tx('Zure kontuak ez du klubik esleituta. Idatzi administratzaileari.', 'Tu cuenta no tiene club asignado. Escribe al administrador/a.')); return; }
  view.innerHTML = back(up) + loading();
  const cfg = await cfgGet(); const t = tSel || cfg.temporada || String(new Date().getFullYear() + 1);
  let l = []; try { l = await C.api.colList('promesas', [['clubId', '==', miClub()]]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  const ab = abierto(cfg) && t === cfg.temporada;
  l = l.filter((p) => p.temporada === t).sort((a, b) => nomDep(a).localeCompare(nomDep(b)));
  view.innerHTML = back(up) + `<h1>⭐ ${tx('Etorkizunezko kirolariak', 'Deportistas promesa')}</h1>
    <div class="cal-nav per-nav season-nav"><a class="link" href="${h(String(+t - 1))}">‹</a><b>${tx('Denboraldia', 'Temporada')} ${esc(t)}</b>${t < (cfg.temporada || t) ? `<a class="link" href="${h(String(+t + 1))}">›</a>` : '<span></span>'}</div>
    <div class="card"><p class="plazo">🗓️ ${esc(t === cfg.temporada ? plazoTxt(cfg) : tx('Aurreko denboraldia', 'Temporada anterior'))}</p>
      <p class="fine">🔒 ${tx('Klubak eta federazioak bakarrik ikusten dituzte datu hauek, eta Gipuzkoako Foru Aldundiaren aurreko eskaerarako bakarrik erabiltzen dira.', 'Estos datos solo los ven el club y la federación, y solo se usan para la solicitud ante la Diputación Foral de Gipuzkoa.')}</p></div>
    ${l.map((p) => `<div class="card prom-row"><div class="prom-h"><div><b>${esc(nomDep(p))}</b><small>${esc(modNom(p.modalidad))} · ${p.dep?.tipo === 'renovacion' ? tx('Berritzea', 'Renovación') : tx('Alta', 'Alta')} · ${tx('bidali du', 'envió')} ${esc(p.autorNombre || '')}</small></div>${pill(p)}</div>
      ${p.estado === 'no' && p.motivo ? `<p class="motivo">${tx('Arrazoia', 'Motivo')}: ${esc(p.motivo)}</p>` : ''}
      ${p.estado === 'pendiente' && ab ? `<div class="actions"><a class="btn small secondary" href="${h('editar/' + p.id)}">✏️ ${tx('Aldatu', 'Cambiar')}</a><button class="btn small secondary" data-del="${esc(p.id)}">🗑️ ${tx('Ezabatu', 'Borrar')}</button></div>` : ''}</div>`).join('')
      || `<div class="card"><p class="muted">${tx('Ez dago fitxarik denboraldi honetan.', 'No hay fichas en esta temporada.')}</p></div>`}
    ${ab ? `<a class="btn" href="${h('nueva')}">＋ ${tx('Etorkizunezko kirolari berria', 'Nuevo/a deportista promesa')}</a><p class="fine">${tx('Zain dagoen bitartean eta epea irekita dagoen bitartean, alda edo ezaba daiteke.', 'Mientras está pendiente y el plazo abierto, se puede cambiar o borrar.')}</p>` : ''}`;
  view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => {
    const p = l.find((x) => x.id === b.dataset.del);
    if (!await confirmSheet({ titulo: tx('Fitxa ezabatu?', '¿Borrar la ficha?'), borra: [nomDep(p) + ' · ' + tx('fitxa eta merituak', 'ficha y méritos')], boton: tx('Ezabatu', 'Borrar') })) return;
    try { await C.api.colDel('promesas', p.id); C.toast(tx('Ezabatuta.', 'Borrada.'), 'ok'); clubList(view, alive, t); } catch (e) { toastErr(e); }
  }; });
}

const F = (name, label, v, extra = '') => `<label>${label}<input name="${name}" value="${esc(v ?? '')}" ${extra}></label>`;
const SEX = (name, v) => `<label>${tx('Sexua', 'Sexo')}<select name="${name}" required><option value=""></option><option value="F" ${v === 'F' ? 'selected' : ''}>${tx('Emakumea', 'Mujer')}</option><option value="M" ${v === 'M' ? 'selected' : ''}>${tx('Gizona', 'Hombre')}</option></select></label>`;

async function form(view, alive, id) {
  const C = X.C; const P = C.S.profile || {};
  if (!miClub()) { location.hash = h(''); return; }
  view.innerHTML = back(h('')) + loading();
  const [cfg, old, LOC] = await Promise.all([cfgGet(), id ? C.api.colGet('promesas', id).catch(() => null) : null, import('./localidades.js').then((m) => m.LOCALIDADES).catch(() => ({ Gipuzkoa: [] }))]);
  if (!alive()) return;
  if (!abierto(cfg) || (old && old.estado !== 'pendiente')) { view.innerHTML = back(h('')) + notice(esc(plazoTxt(cfg))); return; }
  const tec = !C.hasRole('club') || C.hasRole('tecnico');
  const [a1, ...aR] = String(P.apellidos || '').trim().split(/\s+/);
  const d = old || { modalidad: 'natacion', dep: { tipo: 'alta', provincia: 'Gipuzkoa' }, ent: tec ? { nombre: P.nombre || '', ap1: a1 || '', ap2: aR.join(' '), movil: P.telefono || '', email: P.email || C.S.user.email || '' } : {},
    clubProv: 'Gipuzkoa', clubMuni: '', meritos: [] };
  const M = JSON.parse(JSON.stringify(d.meritos || []));
  const provs = Object.keys(LOC);
  const muniList = (pv) => (LOC[pv] || []).map((m) => `<option value="${esc(m)}">`).join('');
  view.innerHTML = back(h('')) + `<h1>⭐ ${tx('Etorkizunezko kirolaria', 'Deportista promesa')}</h1>
    <p class="plazo">🗓️ ${esc(plazoTxt(cfg))}</p>
    <form class="form" id="pf">
    <div class="card"><h3>${tx('Denboraldia eta modalitatea', 'Temporada y modalidad')}</h3><div class="grid2">
      <label>${tx('Denboraldia', 'Temporada')}<input value="${esc(cfg.temporada)}" disabled></label>
      <label>${tx('Modalitatea', 'Modalidad')}<select name="modalidad">${MODS.map((m) => `<option value="${m[0]}" ${d.modalidad === m[0] ? 'selected' : ''}>${esc(tx(m[1], m[2]))}</option>`).join('')}</select></label></div></div>
    <div class="card"><h3>${tx('Kirolaria', 'Deportista')}</h3>
      <div class="grid2">${F('d_dni', 'NAN / DNI', d.dep.dni, 'maxlength="12" autocomplete="off"')}
        <label>${tx('Mota', 'Tipo')}<select name="d_tipo"><option value="alta" ${d.dep.tipo !== 'renovacion' ? 'selected' : ''}>${tx('Alta', 'Alta')}</option><option value="renovacion" ${d.dep.tipo === 'renovacion' ? 'selected' : ''}>${tx('Berritzea', 'Renovación')}</option></select></label></div>
      <div class="grid3">${F('d_ap1', tx('1. abizena', '1.er apellido'), d.dep.ap1, 'required maxlength="60"')}${F('d_ap2', tx('2. abizena', '2.º apellido'), d.dep.ap2, 'maxlength="60"')}${F('d_nombre', tx('Izena', 'Nombre'), d.dep.nombre, 'required maxlength="60"')}</div>
      <div class="grid2">${SEX('d_sexo', d.dep.sexo)}${F('d_nac', tx('Jaiotze-data', 'Fecha de nacimiento'), d.dep.nac, 'type="date" required')}</div>
      ${F('d_dom', tx('Helbidea', 'Domicilio'), d.dep.domicilio, 'maxlength="120"')}
      <div class="grid3"><label>${tx('Probintzia', 'Provincia')}<select name="d_prov">${provs.map((pv) => `<option ${pv === (d.dep.provincia || 'Gipuzkoa') ? 'selected' : ''}>${esc(pv)}</option>`).join('')}</select></label>
        <label>${tx('Udalerria', 'Municipio')}<input name="d_muni" list="dl-muni" value="${esc(d.dep.municipio || '')}" maxlength="80"></label>${F('d_cp', tx('Posta-kodea', 'C. postal'), d.dep.cp, 'maxlength="5" inputmode="numeric"')}</div>
      <datalist id="dl-muni">${muniList(d.dep.provincia || 'Gipuzkoa')}</datalist>
      <div class="grid3">${F('d_tel', tx('Telefono finkoa', 'Tel. fijo'), d.dep.tel, 'type="tel" maxlength="20"')}${F('d_mov', tx('Mugikorra', 'Tel. móvil'), d.dep.movil, 'type="tel" maxlength="20"')}${F('d_email', 'Email', d.dep.email, 'type="email" maxlength="100"')}</div></div>
    <div class="card"><h3>${tx('Entrenatzailea', 'Entrenador/a')}${tec ? ` <small class="muted">· ${tx('zure datuak, beteta', 'tus datos, ya rellenos')}</small>` : ''}</h3>
      <div class="grid3">${F('e_ap1', tx('1. abizena', '1.er apellido'), d.ent.ap1, 'required maxlength="60"')}${F('e_ap2', tx('2. abizena', '2.º apellido'), d.ent.ap2, 'maxlength="60"')}${F('e_nombre', tx('Izena', 'Nombre'), d.ent.nombre, 'required maxlength="60"')}</div>
      <div class="grid2">${SEX('e_sexo', d.ent.sexo)}${F('e_mov', tx('Mugikorra', 'Tel. móvil'), d.ent.movil, 'type="tel" maxlength="20"')}</div>
      <div class="grid2">${F('e_tel', tx('Telefono finkoa', 'Tel. fijo'), d.ent.tel, 'type="tel" maxlength="20"')}${F('e_email', 'Email', d.ent.email, 'type="email" maxlength="100"')}</div></div>
    <div class="card"><h3>${tx('Kluba', 'Club')}</h3><div class="grid3"><label>${tx('Kluba', 'Club')}<input value="${esc(P.club || '')}" disabled></label>
      ${F('c_prov', tx('Probintzia', 'Provincia'), d.clubProv, 'maxlength="40"')}<label>${tx('Udalerria', 'Municipio')}<input name="c_muni" list="dl-gip" value="${esc(d.clubMuni || '')}" maxlength="80"></label></div>
      <datalist id="dl-gip">${muniList('Gipuzkoa')}</datalist></div>
    <div class="card"><h3>${tx('Merituak', 'Méritos')}</h3><div id="mer"></div><button type="button" class="btn small secondary" id="m-add">＋ ${tx('Gehitu meritua', 'Añadir mérito')}</button></div>
    <div class="card"><h3>${tx('Beste datu batzuk (aukerakoa)', 'Otros datos (opcional)')}</h3>
      <label>${tx('Adinari buruzko irizpide osagarriak', 'Criterios supletorios relativos a la edad')}<textarea name="edad" rows="2" maxlength="1000">${esc(d.edad || '')}</textarea></label>
      <label>${tx('Mailari buruzko irizpide osagarriak', 'Criterios supletorios relativos al nivel')}<textarea name="nivel" rows="2" maxlength="1000">${esc(d.nivel || '')}</textarea></label>
      <label>${tx('Interesgarriak diren beste merezimendu batzuk', 'Otros méritos de interés')}<textarea name="otros" rows="2" maxlength="1000">${esc(d.otros || '')}</textarea></label>
      <label>${tx('Oharrak', 'Observaciones')}<textarea name="obs" rows="2" maxlength="1000">${esc(d.obs || '')}</textarea></label></div>
    <button class="btn" id="p-send">${old ? tx('Gorde aldaketak', 'Guardar cambios') : tx('Bidali federazioari', 'Enviar a la federación')}</button>
    ${old ? '' : `<button type="button" class="btn secondary" id="p-otro">${tx('Bidali eta beste kirolari bat gehitu', 'Enviar y añadir otro/a deportista')}</button>`}
    <p class="fine">🔒 ${tx('Adingabeen datu pertsonalak: klubak eta federazioak bakarrik ikusten dituzte, eta Gipuzkoako Foru Aldundiaren aurreko eskaerarako bakarrik erabiltzen dira. Klubak gurasoen edo tutoreen baimena izan behar du.', 'Datos personales de menores: solo los ven el club y la federación, y se usan solo para la solicitud ante la Diputación Foral de Gipuzkoa. El club debe contar con la autorización de los padres, madres o tutores.')}</p></form>`;
  const f = view.querySelector('#pf');
  const drawM = () => {
    view.querySelector('#mer').innerHTML = M.length ? `<div class="scroll"><table class="tbl mer"><thead><tr><th>${tx('Postua', 'Puesto')}</th><th>${tx('Proba', 'Prueba')}</th><th>${tx('Kategoria', 'Categoría')}</th><th>${tx('Txapelketa', 'Competición')}</th><th>${tx('Data', 'Fecha')}</th><th>${tx('Lekua', 'Lugar')}</th><th></th></tr></thead><tbody>
      ${M.map((m, i) => `<tr>${['puesto', 'prueba', 'cat', 'comp', 'fecha', 'lugar'].map((k) => `<td><input data-m="${i}" data-k="${k}" value="${esc(m[k] || '')}" ${k === 'fecha' ? 'type="date"' : k === 'puesto' ? 'size="3" maxlength="6"' : 'maxlength="100"'}></td>`).join('')}<td><button type="button" class="link danger" data-mdel="${i}" aria-label="${tx('Ezabatu', 'Borrar')}">🗑️</button></td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted">${tx('Meriturik ez oraindik.', 'Sin méritos todavía.')}</p>`;
    view.querySelectorAll('[data-m]').forEach((inp) => { inp.oninput = () => { M[+inp.dataset.m][inp.dataset.k] = inp.value; }; });
    view.querySelectorAll('[data-mdel]').forEach((b) => { b.onclick = () => { M.splice(+b.dataset.mdel, 1); drawM(); }; });
  };
  drawM();
  view.querySelector('#m-add').onclick = () => { M.push({}); drawM(); view.querySelector(`[data-m="${M.length - 1}"][data-k="puesto"]`)?.focus(); };
  f.d_prov.onchange = () => { view.querySelector('#dl-muni').innerHTML = muniList(f.d_prov.value); f.d_muni.value = ''; };
  const enviar = async (otro) => {
    if (!f.reportValidity()) return;
    const dni = f.d_dni.value.trim().toUpperCase().replace(/[\s-]/g, '');
    if (dni && !/^[0-9XYZ][0-9]{7}[A-Z]$/.test(dni)) return C.toast(tx('NANak ez du formatu egokia (adib. 12345678Z).', 'El DNI no tiene el formato correcto (p. ej. 12345678Z).'), 'error');
    const v = (n) => f[n].value.trim();
    const data = { temporada: cfg.temporada, clubId: miClub(), club: P.club || '', uid: C.S.user.uid, autorNombre: C.fullName(P), como: C.hasRole('club') ? 'club' : 'tecnico',
      modalidad: f.modalidad.value, estado: 'pendiente', motivo: '',
      dep: { dni, tipo: f.d_tipo.value, ap1: v('d_ap1'), ap2: v('d_ap2'), nombre: v('d_nombre'), sexo: f.d_sexo.value, nac: f.d_nac.value, domicilio: v('d_dom'), provincia: f.d_prov.value, municipio: v('d_muni'), cp: v('d_cp'), tel: v('d_tel'), movil: v('d_mov'), email: v('d_email') },
      ent: { ap1: v('e_ap1'), ap2: v('e_ap2'), nombre: v('e_nombre'), sexo: f.e_sexo.value, movil: v('e_mov'), tel: v('e_tel'), email: v('e_email') },
      clubProv: v('c_prov'), clubMuni: v('c_muni'),
      meritos: M.map((m) => ({ puesto: String(m.puesto || '').trim(), prueba: String(m.prueba || '').trim(), cat: String(m.cat || '').trim(), comp: String(m.comp || '').trim(), fecha: m.fecha || '', lugar: String(m.lugar || '').trim() })).filter((m) => m.prueba || m.comp || m.puesto),
      edad: v('edad'), nivel: v('nivel'), otros: v('otros'), obs: v('obs'), avisoFed: true, cambiada: !!old };
    view.querySelectorAll('#p-send, #p-otro').forEach((b) => { b.disabled = true; });
    try {
      if (old) await C.api.colSet('promesas', old.id, { ...data, enviada: old.enviada || Date.now() }, false);
      else await C.api.colAdd('promesas', { ...data, enviada: Date.now() });
      C.toast(tx('Bidalita.', 'Enviada.'), 'ok');
      if (otro) form(view, alive, null); else location.hash = h('');
    } catch (e) { toastErr(e); view.querySelectorAll('#p-send, #p-otro').forEach((b) => { b.disabled = false; }); }
  };
  f.onsubmit = (e) => { e.preventDefault(); enviar(false); };
  view.querySelector('#p-otro')?.addEventListener('click', () => enviar(true));
}

// ---------------------------------------------------------------------
//  Federación
// ---------------------------------------------------------------------
async function fedList(view, alive) {
  const C = X.C; const st = (C.S.promF ||= { tab: 'pendiente' }); view.innerHTML = back(C.href('intranet', C.S.lang)) + loading();
  const cfg = await cfgGet(); st.temp ||= cfg.temporada || String(new Date().getFullYear() + 1);
  let l = []; try { l = await C.api.colList('promesas', [['temporada', '==', st.temp]]); } catch (e) { toastErr(e); }
  if (!alive()) return;
  const TABS = { pendiente: ['pendiente'], hechas: ['solicitada', 'no'], todas: ['pendiente', 'solicitada', 'no'] };
  const draw = () => {
    const ls = l.filter((p) => TABS[st.tab].includes(p.estado) && (!st.chip || p.modalidad === st.chip) && coincide(st, nomDep(p), p.club, p.dep?.dni))
      .sort((a, b) => (a.club || '').localeCompare(b.club || '') || nomDep(a).localeCompare(nomDep(b)));
    view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>⭐ ${tx('Etorkizunezko kirolariak', 'Deportistas promesa')} ${esc(st.temp)}</h1>
      <div class="card"><b>${tx('Epea', 'Plazo')}</b><form class="form" id="pl-f"><div class="grid3">
        <label>${tx('Denboraldia', 'Temporada')}<input name="temp" value="${esc(cfg.temporada || st.temp)}" required pattern="[0-9]{4}" maxlength="4"></label>
        <label>${tx('Irekitzen da', 'Abre')}<input type="date" name="abre" value="${esc(cfg.abre || '')}" required></label><label>${tx('Ixten da', 'Cierra')}<input type="date" name="cierra" value="${esc(cfg.cierra || '')}" required></label></div>
        <p class="plazo">🗓️ ${esc(plazoTxt(cfg))}</p><button class="btn small">${tx('Gorde epea', 'Guardar plazo')}</button></form></div>
      <div class="cal-nav per-nav season-nav"><button class="link" data-y="-1">‹</button><b>${tx('Fitxak', 'Fichas')} ${esc(st.temp)}</b><button class="link" data-y="1">›</button></div>
      ${filtros({ st, tabs: [{ k: 'pendiente', label: tx('Zain', 'Pendientes') }, { k: 'hechas', label: tx('Erantzunak', 'Contestadas') }, { k: 'todas', label: tx('Guztiak', 'Todas') }].map((x) => ({ ...x, n: l.filter((p) => TABS[x.k].includes(p.estado)).length })),
        chips: MODS.map((m) => ({ k: m[0], label: tx(m[1], m[2]) })) })}
      <div class="actions"><button class="btn secondary" id="xl">📊 ${tx('Deskargatu Excel (KirolData)', 'Descargar Excel (KirolData)')} (${ls.length})</button></div>
      <div class="card">${ls.map((p) => `<a class="msg-row" href="${h('federacion/' + p.id)}"><span class="msg-t"><strong>${esc(nomDep(p))}</strong><small>${esc(p.club)} · ${esc(modNom(p.modalidad))} · ${p.dep?.tipo === 'renovacion' ? tx('Berritzea', 'Renovación') : 'Alta'} · ${(p.meritos || []).length} ${tx('meritu', 'méritos')}</small></span>${pill(p)}</a>`).join('')
        || `<p class="muted">${tx('Ez dago bat ere.', 'No hay ninguna.')}</p>`}</div>`;
    bindFiltros(view, st, draw);
    view.querySelectorAll('[data-y]').forEach((b) => { b.onclick = () => { st.temp = String(+st.temp + +b.dataset.y); fedList(view, alive); }; });
    view.querySelector('#xl').onclick = () => excel(ls, st.temp).catch(toastErr);
    view.querySelector('#pl-f').onsubmit = async (e) => {
      e.preventDefault(); const fm = e.target; if (fm.cierra.value < fm.abre.value) return C.toast(tx('Itxiera-data irekierakoaren ondoren.', 'La fecha de cierre tiene que ser posterior a la de apertura.'), 'error');
      try { await C.api.colSet('config', 'promesas', { temporada: fm.temp.value.trim(), abre: fm.abre.value, cierra: fm.cierra.value, abreTs: tsIni(fm.abre.value), cierraTs: tsFin(fm.cierra.value) }, true);
        st.temp = fm.temp.value.trim(); C.toast(C.t('saved'), 'ok'); fedList(view, alive); } catch (err) { toastErr(err); }
    };
  };
  draw();
}

async function fedDetail(view, alive, id) {
  const C = X.C; view.innerHTML = back(h('federacion')) + loading();
  let p = null; try { p = await C.api.colGet('promesas', id); } catch (e) { toastErr(e); }
  if (!alive()) return; if (!p) { view.innerHTML = back(h('federacion')) + notice(tx('Ez da aurkitu.', 'No se ha encontrado.')); return; }
  const r = (k, v) => (v ? `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>` : '');
  const sx = (v) => (v === 'F' ? tx('Emakumea', 'Mujer') : v === 'M' ? tx('Gizona', 'Hombre') : '');
  view.innerHTML = back(h('federacion')) + `<h1>⭐ ${esc(nomDep(p))}</h1><p>${pill(p)} <small class="muted">${esc(p.club)} · ${tx('bidali du', 'envió')} ${esc(p.autorNombre || '')} · ${esc(C.fmtDate(p.enviada))}${p.cambiada ? ' · ' + tx('aldatua', 'modificada') : ''}</small></p>
    <div class="card"><h3>${tx('Kirolaria', 'Deportista')}</h3>${r(tx('Modalitatea', 'Modalidad'), modNom(p.modalidad))}${r(tx('Mota', 'Tipo'), p.dep.tipo === 'renovacion' ? tx('Berritzea', 'Renovación') : 'Alta')}
      ${r('DNI', p.dep.dni)}${r(tx('Sexua', 'Sexo'), sx(p.dep.sexo))}${r(tx('Jaiotze-data', 'Fecha de nacimiento'), dmy(p.dep.nac))}${r(tx('Helbidea', 'Domicilio'), [p.dep.domicilio, p.dep.cp, p.dep.municipio, p.dep.provincia].filter(Boolean).join(', '))}
      ${r(tx('Telefonoak', 'Teléfonos'), [p.dep.tel, p.dep.movil].filter(Boolean).join(' · '))}${r('Email', p.dep.email)}</div>
    <div class="card"><h3>${tx('Entrenatzailea', 'Entrenador/a')}</h3>${r(tx('Izena', 'Nombre'), [p.ent.nombre, p.ent.ap1, p.ent.ap2].filter(Boolean).join(' '))}${r(tx('Sexua', 'Sexo'), sx(p.ent.sexo))}
      ${r(tx('Telefonoak', 'Teléfonos'), [p.ent.tel, p.ent.movil].filter(Boolean).join(' · '))}${r('Email', p.ent.email)}</div>
    <div class="card"><h3>${tx('Kluba', 'Club')}</h3>${r(tx('Kluba', 'Club'), p.club)}${r(tx('Udalerria', 'Municipio'), [p.clubMuni, p.clubProv].filter(Boolean).join(', '))}</div>
    <div class="card"><h3>${tx('Merituak', 'Méritos')}</h3>${(p.meritos || []).length ? `<div class="scroll"><table class="tbl"><thead><tr><th>${tx('Postua', 'Puesto')}</th><th>${tx('Proba', 'Prueba')}</th><th>${tx('Kategoria', 'Categoría')}</th><th>${tx('Txapelketa', 'Competición')}</th><th>${tx('Data', 'Fecha')}</th><th>${tx('Lekua', 'Lugar')}</th></tr></thead><tbody>
      ${p.meritos.map((m) => `<tr><td>${esc(m.puesto)}</td><td>${esc(m.prueba)}</td><td>${esc(m.cat)}</td><td>${esc(m.comp)}</td><td>${esc(dmy(m.fecha))}</td><td>${esc(m.lugar)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">—</p>`}
      ${r(tx('Adina (irizpide osagarriak)', 'Edad (criterios supletorios)'), p.edad)}${r(tx('Maila (irizpide osagarriak)', 'Nivel (criterios supletorios)'), p.nivel)}${r(tx('Beste merezimendu batzuk', 'Otros méritos'), p.otros)}${r(tx('Oharrak', 'Observaciones'), p.obs)}</div>
    <div class="card"><h3>${tx('Erantzuna klubari', 'Respuesta al club')}</h3><form class="form" id="rf">
      <div class="seg"><label class="check"><input type="radio" name="est" value="solicitada" ${p.estado === 'solicitada' ? 'checked' : ''}> ✅ ${tx('Eskatua', 'Solicitada')}</label>
        <label class="check"><input type="radio" name="est" value="no" ${p.estado === 'no' ? 'checked' : ''}> ✕ ${tx('Ez da eskatu', 'No solicitada')}</label></div>
      <label>${tx('Arrazoia (ez bada eskatu)', 'Motivo (si no se ha solicitado)')}<textarea name="motivo" rows="2" maxlength="500">${esc(p.motivo || '')}</textarea></label>
      <button class="btn">${tx('Bidali erantzuna', 'Enviar respuesta')}</button><p class="fine">${tx('Klubari abisua: aplikazioa + posta elektronikoa.', 'Aviso al club: app + correo.')}</p></form></div>`;
  view.querySelector('#rf').onsubmit = async (e) => {
    e.preventDefault(); const fm = e.target; const est = fm.est.value;
    if (!est) return C.toast(tx('Aukeratu erantzuna.', 'Elige la respuesta.'), 'error');
    if (est === 'no' && !fm.motivo.value.trim()) return C.toast(tx('Idatzi arrazoia.', 'Escribe el motivo.'), 'error');
    try { await C.api.colUpdate('promesas', id, { estado: est, motivo: est === 'no' ? fm.motivo.value.trim() : '', respondidoPor: C.S.user.uid, respondidoEn: Date.now(), avisoClub: true });
      C.toast(tx('Bidalita.', 'Enviada.'), 'ok'); location.hash = h('federacion'); } catch (err) { toastErr(err); }
  };
}

/** Excel para KirolData: hoja «Deportistas» (una fila por ficha) + hoja «Méritos» */
async function excel(list, temp) {
  const mod = await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/xlsx.mjs'); const XLSX = mod.utils ? mod : mod.default;
  const sx = (v) => (v === 'F' ? 'Mujer' : v === 'M' ? 'Hombre' : '');
  const dep = list.map((p) => ({ Temporada: p.temporada, Modalidad: MODS.find((m) => m[0] === p.modalidad)?.[2] || p.modalidad, DNI: p.dep.dni, 'Primer apellido': p.dep.ap1, 'Segundo apellido': p.dep.ap2, Nombre: p.dep.nombre,
    Sexo: sx(p.dep.sexo), 'Fecha de nacimiento': dmy(p.dep.nac), Tipo: p.dep.tipo === 'renovacion' ? 'Renovación' : 'Alta', Domicilio: p.dep.domicilio, Provincia: p.dep.provincia, Municipio: p.dep.municipio, 'Código postal': p.dep.cp,
    'Teléfono fijo': p.dep.tel, 'Teléfono móvil': p.dep.movil, Email: p.dep.email,
    'Entrenador/a 1.er apellido': p.ent.ap1, 'Entrenador/a 2.º apellido': p.ent.ap2, 'Entrenador/a nombre': p.ent.nombre, 'Entrenador/a sexo': sx(p.ent.sexo), 'Entrenador/a tel. fijo': p.ent.tel, 'Entrenador/a tel. móvil': p.ent.movil, 'Entrenador/a email': p.ent.email,
    Club: p.club, 'Club provincia': p.clubProv, 'Club municipio': p.clubMuni, 'Criterios supletorios edad': p.edad, 'Criterios supletorios nivel': p.nivel, 'Otros méritos de interés': p.otros, Observaciones: p.obs,
    'Respuesta GIF': { pendiente: 'Pendiente', solicitada: 'Solicitada', no: 'No solicitada' }[p.estado], Motivo: p.motivo }));
  const mer = list.flatMap((p) => (p.meritos || []).map((m) => ({ DNI: p.dep.dni, Deportista: nomDep(p), Club: p.club, Puesto: m.puesto, Prueba: m.prueba, Categoría: m.cat, Competición: m.comp, Fecha: dmy(m.fecha), Lugar: m.lugar })));
  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(dep); ws1['!cols'] = Object.keys(dep[0] || { a: 1 }).map(() => ({ wch: 18 }));
  XLSX.utils.book_append_sheet(wb, ws1, 'Deportistas');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mer.length ? mer : [{ DNI: '', Deportista: '', Club: '', Puesto: '', Prueba: '', Categoría: '', Competición: '', Fecha: '', Lugar: '' }]), 'Méritos');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const url = URL.createObjectURL(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = `Deportistas-promesa-${temp}-KirolData-${isoDay()}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
