// =====================================================================
//  v22 · PANTALLA EMERGENTE DE AVISOS Y PUBLICIDAD (ítem 84)
//  - Sale al abrir la app (una vez por apertura) a quien le corresponda.
//    La ✕ la cierra solo esta vez; «No volver a mostrar» la quita para siempre
//    (se guarda en la ficha de la persona: vale en todos sus dispositivos).
//  - La gestionan el administrador/a y el personal GIF: imagen o cartel, título y
//    texto EU/ES (traducción automática si falta uno), botón a una zona de la app o
//    a una web externa, público (todo el mundo o colectivos), interruptor y
//    fechas opcionales (se apaga sola).
//  Firestore: avisosApp/{id}. La imagen va dentro del documento, comprimida (JPEG).
// =====================================================================
import { X, esc, back, loading, notice, toastErr, dmy, isoDay, confirmSheet, traducirPares } from './ext-common.js';
import { MENU } from './routes.js';

const tx = (eu, es) => (X.C.S.lang === 'es' ? es : eu);
const h = (x = '') => X.C.href('avisos-app', X.C.S.lang, x);
const COLS = [['usuario', 'Erabiltzaileak', 'Usuarios/as'], ['club', 'Klubak', 'Clubes'], ['tecnico', 'Teknikariak', 'Técnicos/as'], ['directivo', 'Zuzendaritza', 'Directivos/as'],
  ['juez', 'Epaileak', 'Arbitral'], ['ctgn', 'GITZ', 'CTGN'], ['tecnicoCTGN', 'GITZeko teknikariak', 'Técnicos/as CTGN'], ['externo', 'Kanpoko erakundeak', 'Entidades externas'], ['personal', 'GIFeko langileak', 'Personal GIF']];
const tsIni = (iso) => (iso ? new Date(iso + 'T00:00:00').getTime() : 0);
const tsFin = (iso) => (iso ? new Date(iso + 'T23:59:59').getTime() : 0);
const vigente = (a, now = Date.now()) => !!a.activo && (!a.desdeTs || now >= a.desdeTs) && (!a.hastaTs || now <= a.hastaTs);
const estado = (a) => (!a.activo ? [tx('Desaktibatuta', 'Desactivado'), 'off'] : a.hastaTs && Date.now() > a.hastaTs ? [tx('Amaituta', 'Terminado'), 'off']
  : a.desdeTs && Date.now() < a.desdeTs ? [tx('Programatuta', 'Programado'), 'wait'] : [tx('Aktibo', 'Activo'), 'ok']);
const publicoTxt = (a) => (!a.colectivos?.length ? tx('Mundu guztia', 'Todo el mundo') : a.colectivos.map((k) => { const c = COLS.find((x) => x[0] === k); return c ? tx(c[1], c[2]) : k; }).join(', '));
const fechasTxt = (a) => (a.desde || a.hasta ? `${a.desde ? dmy(a.desde) : '…'} – ${a.hasta ? dmy(a.hasta) : '…'}` : tx('datarik gabe', 'sin fechas'));
/** ¿Le toca a esta persona? «usuario» = cualquier persona con sesión */
function leToca(a) {
  const C = X.C; if (!a.colectivos?.length) return true;
  return a.colectivos.some((k) => k === 'usuario' || C.hasRole(k));
}
/** Zonas de la app que se pueden elegir como destino del botón */
function zonas(L) {
  const out = []; const walk = (ns, pre) => ns.forEach((n) => { if (n.hidden || n.access === 'admin' || n.access === 'staff') return; const t = (pre ? pre + ' › ' : '') + n.t[L]; out.push([n.id, t]); if (n.children) walk(n.children, t); });
  walk(MENU, ''); return out;
}
/** Hash de un enlace pegado de la propia app (https://…/#/es/… o #/es/…) */
const hashDe = (s) => { const i = String(s || '').indexOf('#/'); return i >= 0 ? String(s).slice(i) : ''; };

// ---------------------------------------------------------------------
//  Mostrar al abrir la app
// ---------------------------------------------------------------------
let mostrado = false;
export async function mostrarAvisoApp() {
  const C = X.C; if (mostrado || !C.S.profile) return; mostrado = true;
  let l = []; try { l = await C.api.colList('avisosApp', [['activo', '==', true]]); } catch { return; }
  const ocultos = new Set(C.S.profile.avisosOcultos || []);
  const a = l.filter((x) => vigente(x) && leToca(x) && !ocultos.has(x.id)).sort((x, y) => (y.creado || 0) - (x.creado || 0))[0];
  if (!a || document.querySelector('.aviso-app')) return;
  abrir(a, false);
}

function abrir(a, prueba) {
  const C = X.C; const L = C.S.lang;
  const t = a['titulo_' + L] || a.titulo_es || a.titulo_eu || ''; const x = a['texto_' + L] || a.texto_es || a.texto_eu || '';
  const ov = document.createElement('div'); ov.className = 'aviso-app'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t);
  ov.innerHTML = `<div class="aa-box">
    <button type="button" class="aa-x" aria-label="${tx('Itxi', 'Cerrar')}">✕</button>
    ${a.imagen ? `<img class="aa-img" src="${esc(a.imagen)}" alt="">` : ''}
    <div class="aa-body">${prueba ? `<span class="aa-tag">${tx('Aurrebista', 'Vista previa')}</span>` : ''}
      <h2>${esc(t)}</h2>${x ? `<p>${esc(x).replace(/\n/g, '<br>')}</p>` : ''}
      ${a.destino ? `<button type="button" class="btn aa-go">${tx('Informazio gehiago', 'Más información')} ›</button>` : ''}
      ${prueba ? '' : `<button type="button" class="link aa-never">${tx('Ez erakutsi berriro', 'No volver a mostrar')}</button>`}</div></div>`;
  document.body.appendChild(ov);
  const cerrar = () => { ov.remove(); document.removeEventListener('keydown', esc_); };
  const esc_ = (e) => { if (e.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', esc_);
  ov.querySelector('.aa-x').onclick = cerrar;
  ov.addEventListener('click', (e) => { if (e.target === ov) cerrar(); });
  ov.querySelector('.aa-go')?.addEventListener('click', () => {
    if (a.destino?.tipo === 'web') { window.open(a.destino.url, '_blank', 'noopener'); }
    else if (a.destino?.hash) location.hash = a.destino.hash.replace(/^#\/(eu|es)\//, `#/${L}/`).replace(/^#\/(eu|es)$/, `#/${L}`);
    else if (a.destino?.ruta) location.hash = C.href(a.destino.ruta, L);
    if (!prueba) cerrar(); else if (a.destino?.tipo !== 'web') cerrar();
  });
  ov.querySelector('.aa-never')?.addEventListener('click', async () => {
    cerrar(); (C.S.profile.avisosOcultos ||= []).push(a.id);
    try { await C.api.colPush('usuarios', C.S.user.uid, 'avisosOcultos', a.id); } catch {}
  });
  setTimeout(() => ov.querySelector('.aa-go, .aa-x')?.focus(), 50);
}

// ---------------------------------------------------------------------
//  Gestión (administrador/a y personal GIF)
// ---------------------------------------------------------------------
export async function viewAvisosApp(view, alive, extra) {
  const C = X.C; if (!C.isStaff()) { view.innerHTML = notice('🔒 ' + C.t('noAccess')); return; }
  const p = String(extra || '').split('/').filter(Boolean);
  if (p[0]) return form(view, alive, p[0] === 'nuevo' ? null : p[0]);
  view.innerHTML = back(C.href('intranet', C.S.lang)) + loading();
  let l = []; try { l = await C.api.colList('avisosApp', []); } catch (e) { toastErr(e); }
  if (!alive()) return;
  l.sort((a, b) => (b.creado || 0) - (a.creado || 0));
  view.innerHTML = back(C.href('intranet', C.S.lang)) + `<h1>${tx('Leiho gainerakorra', 'Pantalla emergente')}</h1>
    <p class="muted">${tx('Aplikazioa irekitzean ateratzen diren abisuak eta publizitatea.', 'Avisos y publicidad que salen al abrir la app.')}</p>
    <a class="btn" href="${h('nuevo')}">＋ ${tx('Abisu berria', 'Nuevo aviso')}</a>
    ${l.map((a) => { const [et, cls] = estado(a); return `<div class="card aa-row">
      ${a.imagen ? `<img src="${esc(a.imagen)}" alt="">` : '<span class="aa-ph" aria-hidden="true"></span>'}
      <a class="aa-info" href="${h(a.id)}"><b>${esc(a['titulo_' + C.S.lang] || a.titulo_es || a.titulo_eu)}</b><small>${esc(publicoTxt(a))} · ${esc(fechasTxt(a))}</small><span class="st-pill ${cls}">${esc(et)}</span></a>
      <button type="button" class="aa-sw ${a.activo ? 'on' : ''}" role="switch" aria-checked="${a.activo ? 'true' : 'false'}" aria-label="${tx('Aktibatu edo desaktibatu', 'Activar o desactivar')}" data-sw="${esc(a.id)}"><span></span></button></div>`; }).join('')
      || `<div class="card"><p class="muted">${tx('Ez dago abisurik oraindik.', 'Todavía no hay avisos.')}</p></div>`}`;
  view.querySelectorAll('[data-sw]').forEach((b) => { b.onclick = async () => {
    const a = l.find((x) => x.id === b.dataset.sw); b.disabled = true;
    try { await C.api.colUpdate('avisosApp', a.id, { activo: !a.activo }); C.toast(C.t('saved'), 'ok'); viewAvisosApp(view, alive, ''); } catch (e) { toastErr(e); b.disabled = false; }
  }; });
}

/** Comprime la imagen a JPEG (máx. 1000 px de ancho) para guardarla dentro del aviso */
function comprimir(file) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const w = Math.min(1000, img.naturalWidth); const hh = Math.round(img.naturalHeight * w / img.naturalWidth);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; cv.getContext('2d').drawImage(img, 0, 0, w, hh); URL.revokeObjectURL(url);
      let q = 0.82; let d = cv.toDataURL('image/jpeg', q); while (d.length > 600000 && q > 0.4) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); } res(d); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(tx('Ezin izan da irudia ireki.', 'No se ha podido abrir la imagen.'))); };
    img.src = url;
  });
}

async function form(view, alive, id) {
  const C = X.C; const L = C.S.lang; view.innerHTML = back(h('')) + loading();
  let a = { activo: true, colectivos: [], destino: { tipo: 'app', ruta: 'home' } };
  if (id) { try { a = (await C.api.colGet('avisosApp', id)) || a; } catch (e) { toastErr(e); } }
  if (!alive()) return;
  let imagen = a.imagen || ''; const col = !!a.colectivos?.length;
  const Z = zonas(L);
  view.innerHTML = back(h('')) + `<h1>${id ? tx('Abisua aldatu', 'Cambiar aviso') : tx('Abisu berria', 'Nuevo aviso')}</h1>
  <form class="form card" id="af">
    <label>${tx('Irudia edo kartela', 'Imagen o cartel')}<input type="file" name="img" accept="image/jpeg,image/png,image/webp"></label>
    <div id="a-prev">${imagen ? `<img class="aa-thumb" src="${esc(imagen)}" alt=""><button type="button" class="link danger" id="a-noimg">${tx('Irudia kendu', 'Quitar la imagen')}</button>` : ''}</div>
    <label>${tx('Izenburua (euskaraz)', 'Título (euskera)')}<input name="titulo_eu" maxlength="90" value="${esc(a.titulo_eu || '')}"></label>
    <label>${tx('Izenburua (gaztelaniaz)', 'Título (castellano)')}<input name="titulo_es" maxlength="90" value="${esc(a.titulo_es || '')}"></label>
    <label>${tx('Testua (euskaraz)', 'Texto (euskera)')}<textarea name="texto_eu" rows="3" maxlength="500">${esc(a.texto_eu || '')}</textarea></label>
    <label>${tx('Testua (gaztelaniaz)', 'Texto (castellano)')}<textarea name="texto_es" rows="3" maxlength="500">${esc(a.texto_es || '')}</textarea></label>
    <p class="fine">${tx('Hizkuntza batean bakarrik idazten baduzu, aplikazioak bestea itzultzen du.', 'Si escribes solo en un idioma, la app traduce el otro.')}</p>
    <fieldset class="request-box"><legend>${tx('«Informazio gehiago» botoia', 'Botón «Más información»')}</legend>
      <label>${tx('Nora darama', 'Lleva a')}<select name="dtipo"><option value="app" ${a.destino?.tipo !== 'web' && a.destino?.tipo !== 'none' ? 'selected' : ''}>${tx('Aplikazioaren gune batera', 'Una zona de la app')}</option>
        <option value="web" ${a.destino?.tipo === 'web' ? 'selected' : ''}>${tx('Kanpoko web batera', 'Una web externa')}</option><option value="none" ${a.destino?.tipo === 'none' ? 'selected' : ''}>${tx('Botoirik gabe', 'Sin botón')}</option></select></label>
      <div data-d="app"><label>${tx('Aplikazioaren gunea', 'Zona de la app')}<select name="ruta">${Z.map(([k, t]) => `<option value="${esc(k)}" ${a.destino?.ruta === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label>${tx('Edo itsatsi aplikazioko esteka bat (aukerakoa)', 'O pega un enlace de la app (opcional)')}<input name="hash" maxlength="300" value="${esc(a.destino?.hash || '')}" placeholder="…/#/es/…"></label>
        <p class="fine">${tx('Adib. komunikazio jakin bat: ireki aplikazioan eta kopiatu helbidea.', 'P. ej. una comunicación concreta: ábrela en la app y copia la dirección.')}</p></div>
      <div data-d="web"><label>${tx('Webgunearen helbidea', 'Dirección de la web')}<input name="url" type="url" maxlength="300" value="${esc(a.destino?.url || '')}" placeholder="https://"></label></div>
    </fieldset>
    <fieldset class="request-box"><legend>${tx('Nori ateratzen zaio?', '¿A quién le sale?')}</legend>
      <div class="seg"><label class="check"><input type="radio" name="pub" value="todos" ${col ? '' : 'checked'}> ${tx('Mundu guztiari', 'Todo el mundo')}</label>
        <label class="check"><input type="radio" name="pub" value="col" ${col ? 'checked' : ''}> ${tx('Kolektiboei', 'Colectivos')}</label></div>
      <div class="role-checks" data-pub ${col ? '' : 'hidden'}>${COLS.map(([k, eu, es]) => `<label class="check"><input type="checkbox" name="cols" value="${k}" ${a.colectivos?.includes(k) ? 'checked' : ''}> ${esc(L === 'es' ? es : eu)}</label>`).join('')}</div>
    </fieldset>
    <div class="grid2"><label>${tx('Noiztik (aukerakoa)', 'Desde (opcional)')}<input type="date" name="desde" value="${esc(a.desde || '')}"></label>
      <label>${tx('Noiz arte (aukerakoa)', 'Hasta (opcional)')}<input type="date" name="hasta" value="${esc(a.hasta || '')}"></label></div>
    <p class="fine">${tx('Datekin, bere kabuz aktibatu eta itzaltzen da. Datarik gabe, etengailuarekin bakarrik.', 'Con fechas, se activa y se apaga sola. Sin fechas, solo con el interruptor.')}</p>
    <label class="check"><input type="checkbox" name="activo" ${a.activo ? 'checked' : ''}> <b>${tx('Aktibatu', 'Activar')}</b></label>
    <button type="button" class="btn secondary" id="a-ver">${tx('Ikusi nola geratzen den', 'Ver cómo queda')}</button>
    <button class="btn" id="a-save">${C.t('save') || tx('Gorde', 'Guardar')}</button>
    ${id ? `<button type="button" class="btn secondary danger" id="a-del">🗑️ ${tx('Abisua ezabatu', 'Borrar el aviso')}</button>` : ''}
  </form>`;
  const f = view.querySelector('#af');
  const sync = () => { const d = f.dtipo.value; f.querySelectorAll('[data-d]').forEach((el) => { el.hidden = el.dataset.d !== d; }); f.querySelector('[data-pub]').hidden = f.pub.value !== 'col'; };
  f.addEventListener('change', sync); sync();
  const drawPrev = () => { view.querySelector('#a-prev').innerHTML = imagen ? `<img class="aa-thumb" src="${esc(imagen)}" alt=""><button type="button" class="link danger" id="a-noimg">${tx('Irudia kendu', 'Quitar la imagen')}</button>` : '';
    view.querySelector('#a-noimg')?.addEventListener('click', () => { imagen = ''; f.img.value = ''; drawPrev(); }); };
  drawPrev();
  f.img.onchange = async () => { const fl = f.img.files[0]; if (!fl) return; try { imagen = await comprimir(fl); drawPrev(); } catch (e) { toastErr(e); } };
  const leer = async () => {
    const v = (n) => f[n].value.trim();
    const o = { te: v('titulo_eu'), ts: v('titulo_es'), xe: v('texto_eu'), xs: v('texto_es') };
    if (!o.te && !o.ts) throw new Error(tx('Idatzi izenburua.', 'Escribe el título.'));
    try { await traducirPares(C.api, o, [['te', 'ts'], ['xe', 'xs']]); } catch {}
    const te = { eu: o.te, es: o.ts }; const xe = { eu: o.xe, es: o.xs };
    const dt = f.dtipo.value; let destino = { tipo: 'none' };
    if (dt === 'app') { const hs = hashDe(v('hash')); destino = hs ? { tipo: 'app', hash: hs } : { tipo: 'app', ruta: f.ruta.value }; }
    if (dt === 'web') { const u = v('url'); if (!/^https:\/\/[^\s]+$/i.test(u)) throw new Error(tx('Webgunearen helbideak https:// -rekin hasi behar du.', 'La dirección de la web tiene que empezar por https://')); destino = { tipo: 'web', url: u }; }
    const cols = f.pub.value === 'col' ? [...f.querySelectorAll('[name=cols]:checked')].map((x) => x.value) : [];
    if (f.pub.value === 'col' && !cols.length) throw new Error(tx('Markatu kolektiboren bat.', 'Marca algún colectivo.'));
    const desde = f.desde.value; const hasta = f.hasta.value; if (desde && hasta && hasta < desde) throw new Error(tx('Amaiera-data hasierakoaren ondoren.', 'La fecha final tiene que ser posterior a la de inicio.'));
    return { titulo_eu: te.eu || te.es, titulo_es: te.es || te.eu, texto_eu: xe.eu || xe.es || '', texto_es: xe.es || xe.eu || '', imagen, destino, colectivos: cols,
      desde, hasta, desdeTs: tsIni(desde), hastaTs: tsFin(hasta), activo: f.activo.checked };
  };
  view.querySelector('#a-ver').onclick = async () => { try { abrir({ id: 'prueba', ...(await leer()) }, true); } catch (e) { toastErr(e); } };
  f.onsubmit = async (e) => {
    e.preventDefault(); const btn = view.querySelector('#a-save'); btn.disabled = true;
    try {
      const d = await leer();
      if (id) await C.api.colSet('avisosApp', id, { ...d, creado: a.creado || Date.now(), autor: a.autor || C.S.user.uid }, false);
      else await C.api.colAdd('avisosApp', { ...d, creado: Date.now(), autor: C.S.user.uid });
      C.toast(C.t('saved'), 'ok'); location.hash = h('');
    } catch (err) { toastErr(err); btn.disabled = false; }
  };
  view.querySelector('#a-del')?.addEventListener('click', async () => {
    if (!await confirmSheet({ titulo: tx('Abisua ezabatu?', '¿Borrar el aviso?'), borra: [a['titulo_' + L] || a.titulo_es || ''], boton: tx('Ezabatu', 'Borrar') })) return;
    try { await C.api.colDel('avisosApp', id); C.toast(tx('Ezabatuta.', 'Borrado.'), 'ok'); location.hash = h(''); } catch (e) { toastErr(e); }
  });
}
