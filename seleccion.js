// =====================================================================
//  v24 (ítem 102) · SELECCIÓN GUIPUZCOANA / GIPUZKOAKO SELEKZIOA
//  · Convocan: quien tenga la casilla «Seleccionador/a» de la disciplina
//    (natación, waterpolo, natación artística). La marca el administrador/a.
//  · Ven las convocatorias: clubes, técnicos/as, personal GIF, «Comunicación
//    y redes» y los seleccionadores/as. Aviso móvil + correo (Apps Script).
//  · Deportistas escritos a mano y guardados para reutilizarlos.
// =====================================================================
import { X, tx, esc, back, loading, notice, toastErr } from './ext-common.js';
import { clubDe, clubNames } from './fed-content.js';

const C = () => X.C;
export const DISC_SEL = [{ id: 'nat', k: 'selNat', eu: 'Igeriketa', es: 'Natación' }, { id: 'wp', k: 'selWp', eu: 'Waterpoloa', es: 'Waterpolo' }, { id: 'art', k: 'selArt', eu: 'Igeriketa artistikoa', es: 'Natación artística' }];
export const CATS_SEL = ['Alebin', 'Infantil', 'Kadete', 'Junior', 'Senior', 'Master'];
const CAT_ES = { Alebin: 'Alevín', Infantil: 'Infantil', Kadete: 'Cadete', Junior: 'Junior', Senior: 'Senior', Master: 'Máster' };
const PRUEBAS = ['50 L', '100 L', '200 L', '400 L', '800 L', '1500 L', '50 E', '100 E', '200 E', '50 B', '100 B', '200 B', '50 M', '100 M', '200 M', '100 X', '200 X', '400 X', '4×50 L', '4×100 L', '4×200 L', '4×50 X', '4×100 X'];
const RUTINAS = ['Solo', 'Dúo', 'Dúo mixto', 'Equipo', 'Acrobática', 'Combinada', 'Figuras'];
export const misDisc = () => DISC_SEL.filter((d) => C().perm(d.k));
export const puedeVerSel = () => { const c = C(); return c.isStaff() || c.hasRole('club') || c.hasRole('tecnico') || c.perm('redes') || misDisc().length > 0; };
const lab = (o) => o[C().S.lang] || o.es;

export async function viewSeleccion(view, alive, extra) {
  const c = C();
  if (!c.S.user || !puedeVerSel()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  const parts = String(extra || '').split('/').filter(Boolean);
  if (parts[0] === 'nueva' && misDisc().length) return formulario(view, alive);
  if (parts[0]) return detalle(view, alive, parts[0]);
  view.innerHTML = loading();
  let L = []; try { L = await c.api.colList('selecciones', [], ['fecha', 'desc'], 300); } catch (e) { console.warn(e); }
  if (!alive()) return;
  view.innerHTML = back(c.href('home', c.S.lang)) + `<h1>🏅 ${tx('Gipuzkoako selekzioa', 'Selección guipuzcoana')}</h1>
    ${misDisc().length ? `<p><a class="btn" href="${c.href('seleccion', c.S.lang, 'nueva')}">＋ ${tx('Deialdi berria', 'Nueva convocatoria')}</a></p>` : ''}
    ${L.length ? `<div class="mi-list">${L.map((s) => `<a class="card mi-row" href="${c.href('seleccion', c.S.lang, s.id)}"><span class="mi-ic">${s.disc === 'wp' ? '🤽' : s.disc === 'art' ? '🩰' : '🏊'}</span><span class="mi-t"><strong>${esc(s.comp)}</strong><small>${esc(lab(DISC_SEL.find((d) => d.id === s.disc) || {}))} · ${esc((s.categorias || []).map((k) => (c.S.lang === 'es' ? CAT_ES[k] : k)).join(', '))} · ${esc(String(s.fechaComp || '').split('-').reverse().join('/'))} · ${(s.deportistas || []).length} ${tx('deitu', 'convocados/as')}</small></span><span class="mi-go">›</span></a>`).join('')}</div>`
      : `<p class="muted">${tx('Oraindik ez dago deialdirik.', 'Todavía no hay convocatorias.')}</p>`}`;
}

async function formulario(view, alive) {
  const c = C(); const L = c.S.lang;
  let roster = []; try { roster = await c.api.colList('seleccionDeportistas', [], null, 3000); } catch {}
  if (!alive()) return;
  const D = { disc: misDisc()[0].id, cats: [], dep: [], partidos: [] };
  const nombreR = (d) => [d.nombre, d.apellidos].filter(Boolean).join(' ');
  const draw = () => {
    view.innerHTML = back(c.href('seleccion', L)) + `<h1>＋ ${tx('Deialdi berria', 'Nueva convocatoria')}</h1>
    <form class="card form" id="sf">
      <label>${tx('Diziplina', 'Disciplina')}<select name="disc">${misDisc().map((d) => `<option value="${d.id}" ${D.disc === d.id ? 'selected' : ''}>${esc(lab(d))}</option>`).join('')}</select></label>
      <label>${tx('Txapelketa', 'Competición')}<input name="comp" maxlength="140" required value="${esc(D.comp || '')}"></label>
      <div class="two"><label>${tx('Data', 'Fecha')}<input type="date" name="fechaComp" required value="${esc(D.fechaComp || '')}"></label><label>${tx('Amaiera (aukerakoa)', 'Fin (opcional)')}<input type="date" name="fechaFin" value="${esc(D.fechaFin || '')}"></label></div>
      <label>${tx('Lekua', 'Lugar')}<input name="lugar" maxlength="140" value="${esc(D.lugar || '')}"></label>
      <fieldset><legend>${tx('Kategoriak', 'Categorías')}</legend><div class="chips">${CATS_SEL.map((k) => `<label class="chip-r"><input type="checkbox" name="cat" value="${k}" ${D.cats.includes(k) ? 'checked' : ''}> ${esc(L === 'es' ? CAT_ES[k] : k)}</label>`).join('')}</div></fieldset>
      ${D.disc === 'wp' ? `<fieldset><legend>${tx('Partidak', 'Partidos')}</legend>${D.partidos.map((p, i) => `<div class="red-per"><input data-p="${i}" data-f="rival" placeholder="${tx('Aurkaria', 'Rival')}" value="${esc(p.rival)}"><input type="date" data-p="${i}" data-f="fecha" value="${esc(p.fecha)}"><input type="time" data-p="${i}" data-f="hora" value="${esc(p.hora)}"><button type="button" class="x" data-rmp="${i}">✕</button></div>`).join('')}<button type="button" class="link" id="addp">＋ ${tx('Partida gehitu', 'Añadir partido')}</button></fieldset>` : ''}
      <fieldset><legend>${tx('Deitutako kirolariak', 'Deportistas convocados')}</legend>
        ${['M', 'F'].map((sx) => `<h4>${sx === 'M' ? tx('Gizonak', 'Masculino') : tx('Emakumeak', 'Femenino')}</h4>${D.dep.map((d, i) => [d, i]).filter(([d]) => d.sexo === sx).map(([d, i]) => `<div class="sel-dep"><b>${esc(d.nombre)}</b> <small>${esc(d.club)}${d.nac ? ' · ' + esc(d.nac) : ''}</small> <button type="button" class="x" data-rmd="${i}">✕</button>
          <div class="chips">${(D.disc === 'wp' ? D.partidos.map((p, k) => [String(k), `${p.rival || '?'} ${p.fecha ? p.fecha.slice(5).split('-').reverse().join('/') : ''}`]) : (D.disc === 'art' ? RUTINAS : PRUEBAS).map((p) => [p, p])).map(([v, t]) => `<label class="chip-r small"><input type="checkbox" data-pr="${i}" value="${esc(v)}" ${(d.pruebas || []).includes(v) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div></div>`).join('') || '<p class="fine">—</p>'}`).join('')}
        <div class="sel-add"><input list="dl-ros" id="a-n" placeholder="${tx('Izen-abizenak', 'Nombre y apellidos')}"><input list="dl-club" id="a-c" placeholder="${tx('Kluba', 'Club')}"><input id="a-y" inputmode="numeric" maxlength="4" placeholder="${tx('Jaiotza urtea', 'Año nac.')}">
          <select id="a-s"><option value="M">${tx('Gizona', 'Masculino')}</option><option value="F">${tx('Emakumea', 'Femenino')}</option></select><button type="button" class="btn small" id="a-ok">＋</button></div>
        <datalist id="dl-ros">${roster.filter((r) => !r.disc || r.disc === D.disc).map((r) => `<option value="${esc(nombreR(r))}">${esc(r.club || '')}</option>`).join('')}</datalist><datalist id="dl-club">${clubNames().map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      </fieldset>
      <fieldset><legend>${tx('Kontzentrazioa eta bidaia', 'Concentración y viaje')}</legend><div class="two"><label>${tx('Ordua', 'Hora')}<input type="time" name="cHora" value="${esc(D.cHora || '')}"></label><label>${tx('Lekua', 'Lugar')}<input name="cLugar" value="${esc(D.cLugar || '')}"></label></div>
        <label>${tx('Garraioa', 'Transporte')}<input name="cTrans" value="${esc(D.cTrans || '')}" placeholder="${tx('Autobusa, auto partikularrak…', 'Autobús, coches particulares…')}"></label></fieldset>
      <label>${tx('Dokumentua (aukerakoa, PDF)', 'Documento (opcional, PDF)')}<input type="file" name="doc" accept="application/pdf,image/*"></label>
      <label>${tx('Oharrak', 'Observaciones')}<textarea name="obs" rows="3" maxlength="1500">${esc(D.obs || '')}</textarea></label>
      <p class="fine">📣 ${tx('Klubek, teknikariek, GIFeko langileek eta sareen arduradunak jasoko dute (mugikorra + posta).', 'Lo recibirán los clubes, el personal técnico, el personal GIF y la persona de redes (móvil + correo).')}</p>
      <button class="btn" id="s-ok">${tx('Deialdia bidali', 'Enviar convocatoria')}</button></form>`;
  };
  const keep = () => { const f = view.querySelector('#sf'); if (!f) return; ['comp', 'fechaComp', 'fechaFin', 'lugar', 'cHora', 'cLugar', 'cTrans', 'obs'].forEach((k) => { D[k] = f[k].value; }); D.cats = [...f.querySelectorAll('[name=cat]:checked')].map((x) => x.value); };
  draw();
  view.addEventListener('change', (e) => { const t = e.target;
    if (t.name === 'disc') { keep(); D.disc = t.value; D.dep.forEach((d) => { d.pruebas = []; }); draw(); }
    else if (t.dataset.pr !== undefined) { const d = D.dep[+t.dataset.pr]; d.pruebas = t.checked ? [...(d.pruebas || []), t.value] : (d.pruebas || []).filter((x) => x !== t.value); }
    else if (t.dataset.p !== undefined) D.partidos[+t.dataset.p][t.dataset.f] = t.value; });
  view.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'addp') { keep(); D.partidos.push({ rival: '', fecha: '', hora: '' }); draw(); }
    else if (t.dataset.rmp) { keep(); D.partidos.splice(+t.dataset.rmp, 1); draw(); }
    else if (t.dataset.rmd) { keep(); D.dep.splice(+t.dataset.rmd, 1); draw(); }
    else if (t.id === 'a-ok') { keep(); const n = view.querySelector('#a-n').value.trim(); if (!n) return; const r = roster.find((x) => nombreR(x) === n);
      const club = view.querySelector('#a-c').value.trim() || r?.club || ''; D.dep.push({ nombre: n, club: clubDe(club)?.n || club, nac: view.querySelector('#a-y').value.trim() || r?.nac || '', sexo: r?.sexo || view.querySelector('#a-s').value, pruebas: [] }); draw(); view.querySelector('#a-n')?.focus(); } });
  view.addEventListener('submit', async (e) => {
    e.preventDefault(); keep();
    if (!D.comp || !D.fechaComp) return c.toast(tx('Idatzi txapelketa eta data.', 'Escribe la competición y la fecha.'), 'error');
    if (!D.cats.length) return c.toast(tx('Aukeratu kategoria bat gutxienez.', 'Elige al menos una categoría.'), 'error');
    if (!D.dep.length) return c.toast(tx('Gehitu kirolari bat gutxienez.', 'Añade al menos un/a deportista.'), 'error');
    const btn = view.querySelector('#s-ok'); btn.disabled = true;
    try {
      const f = view.querySelector('#sf'); let adjunto = null; const file = f.doc.files[0];
      if (file) { const { upload } = await import('./gestiones.js'); const r = await upload(file, { tipo: 'seleccion' }); adjunto = { id: r.id, nombre: file.name, mime: r.mime || file.type }; }
      // deportistas nuevos → lista guardada
      for (const d of D.dep) if (!roster.some((r) => nombreR(r) === d.nombre)) { try { await c.api.colAdd('seleccionDeportistas', { nombre: d.nombre, apellidos: '', club: d.club, nac: d.nac, sexo: d.sexo, disc: D.disc }); } catch {} }
      const id = await c.api.colAdd('selecciones', { disc: D.disc, comp: D.comp, fechaComp: D.fechaComp, fechaFin: D.fechaFin || '', lugar: D.lugar || '', categorias: D.cats, deportistas: D.dep, partidos: D.disc === 'wp' ? D.partidos : [],
        concentracion: { hora: D.cHora || '', lugar: D.cLugar || '', transporte: D.cTrans || '' }, obs: D.obs || '', adjunto, autor: c.S.user.uid, autorNombre: c.fullName(c.S.profile), notificado: false });
      c.toast(tx('Deialdia bidalita.', 'Convocatoria enviada.'), 'ok'); location.hash = c.href('seleccion', L, id);
    } catch (err) { console.error(err); toastErr(err); btn.disabled = false; }
  });
}

async function detalle(view, alive, id) {
  const c = C(); const L = c.S.lang;
  view.innerHTML = loading();
  let s = null; try { s = await c.api.colGet('selecciones', id); } catch (e) { console.warn(e); }
  if (!alive()) return;
  if (!s) { view.innerHTML = notice(c.t('notFound')); return; }
  const prue = (d) => (s.disc === 'wp' ? (d.pruebas || []).map((k) => { const p = s.partidos?.[+k]; return p ? `${p.rival} ${p.fecha ? p.fecha.slice(5).split('-').reverse().join('/') : ''}` : ''; }) : (d.pruebas || [])).filter(Boolean).join(' · ');
  const lst = (sx) => (s.deportistas || []).filter((d) => d.sexo === sx).sort((a, b) => a.nombre.localeCompare(b.nombre, 'eu'));
  const puedeImg = c.isStaff() || c.perm('redes') || misDisc().some((d) => d.id === s.disc);
  view.innerHTML = back(c.href('seleccion', L)) + `<h1>🏅 ${esc(s.comp)}</h1>
    <p class="pills"><span>${esc(lab(DISC_SEL.find((d) => d.id === s.disc) || {}))}</span><span>📅 ${esc(String(s.fechaComp).split('-').reverse().join('/'))}${s.fechaFin ? ' – ' + esc(s.fechaFin.split('-').reverse().join('/')) : ''}</span>${s.lugar ? `<span>📍 ${esc(s.lugar)}</span>` : ''}<span>${esc((s.categorias || []).map((k) => (L === 'es' ? CAT_ES[k] : k)).join(', '))}</span></p>
    ${s.disc === 'wp' && s.partidos?.length ? `<section class="card"><h3>${tx('Partidak', 'Partidos')}</h3>${s.partidos.map((p) => `<p>🤽 ${esc(p.rival)} · ${esc(String(p.fecha || '').split('-').reverse().join('/'))} ${esc(p.hora || '')}</p>`).join('')}</section>` : ''}
    ${['M', 'F'].map((sx) => (lst(sx).length ? `<section class="card"><h3>${sx === 'M' ? tx('Gizonak', 'Masculino') : tx('Emakumeak', 'Femenino')} (${lst(sx).length})</h3>${lst(sx).map((d) => `<p class="sel-row"><b>${esc(d.nombre)}</b> · ${esc(d.club)}${prue(d) ? `<br><small>${esc(prue(d))}</small>` : ''}</p>`).join('')}</section>` : '')).join('')}
    ${s.concentracion?.hora || s.concentracion?.lugar || s.concentracion?.transporte ? `<section class="card"><h3>${tx('Kontzentrazioa eta bidaia', 'Concentración y viaje')}</h3><p>${[s.concentracion.hora && '🕒 ' + esc(s.concentracion.hora), s.concentracion.lugar && '📍 ' + esc(s.concentracion.lugar), s.concentracion.transporte && '🚌 ' + esc(s.concentracion.transporte)].filter(Boolean).join(' · ')}</p></section>` : ''}
    ${s.obs ? `<section class="card"><p>${esc(s.obs).replace(/\n/g, '<br>')}</p></section>` : ''}
    ${s.adjunto ? `<p><button class="btn secondary" id="s-doc">📄 ${esc(s.adjunto.nombre)}</button></p>` : ''}
    ${puedeImg ? `<section class="card"><h3>📱 ${tx('Sare sozialetarako irudia', 'Imagen para redes')}</h3><div id="s-red"></div></section>` : ''}
    <p class="fine">${tx('Deialdia egin du', 'Convoca')}: ${esc(s.autorNombre || '')}</p>`;
  view.querySelector('#s-doc')?.addEventListener('click', async () => { try { const { openPrivate } = await import('./gestiones.js'); openPrivate(s.adjunto.id, { col: 'selecciones', id }, s.adjunto.nombre); } catch (err) { toastErr(err); } });
  if (puedeImg) {
    const { redesConv } = await import('./redes.js');
    const g = {}; (s.deportistas || []).forEach((d) => (s.categorias || []).slice(0, 1).forEach((k) => { const key = `${k}|${d.sexo === 'F' ? 'emakumeak' : 'gizonak'}`; (g[key] ||= []).push([d.nombre, d.club]); }));
    redesConv(view.querySelector('#s-red'), () => true, { tipo: 'gif', fijo: true, datos: { l1: (s.categorias || []).map((k) => k.toUpperCase()).join(' ETA ') + ' MAILAKO DEIALDIA', l2: 'GIPUZKOAKO SELEKZIOA', l3: s.comp.toUpperCase(), fecha: s.fechaComp, lugar: s.lugar || '',
      grupos: Object.entries(g).map(([k, items]) => ({ cat: k.split('|')[0], sex: k.split('|')[1], items })) } });
  }
}
