// =====================================================================
//  v12 · ROLES MÚLTIPLES, INICIO SEGÚN EL ROL Y AVISO DE NOTIFICACIONES
//  · Una persona puede tener varios roles (roles: [...]). El campo "rol"
//    se mantiene como rol principal para lo antiguo.
//  · Personal GIF con la casilla «Gestión CTGN» (gestionCTGN) entra al CTGN.
//  · En la pantalla de inicio, cada rol tiene su tarjeta (con agua), en orden fijo.
// =====================================================================
import { ROLE_ORDER } from './i18n.js';

export const REQUESTABLE = ['ctgn', 'juez', 'club', 'tecnico', 'directivo', 'personal'];
const PRIORITY = ['admin', 'personal', 'directivo', 'club', 'tecnico', 'juez', 'ctgn', 'usuario'];

/** Lista de roles de una ficha (las antiguas solo tienen "rol") */
export function rolesOf(p) {
  if (!p) return ['usuario'];
  const r = Array.isArray(p.roles) && p.roles.length ? p.roles : [p.rol || 'usuario'];
  return [...new Set(r)];
}
/** Rol principal (para textos y para lo que solo admite uno) */
export function mainRole(roles) {
  const r = roles.filter((x) => x !== 'usuario');
  return PRIORITY.find((x) => r.includes(x)) || 'usuario';
}
/** Roles tras aprobar/cambiar: sin "usuario" si hay otros */
export function normRoles(list) {
  const r = [...new Set(list.filter(Boolean))].filter((x) => x !== 'usuario');
  return r.length ? r : ['usuario'];
}

// ---------- Clubes de Gipuzkoa (lista para elegir) ----------
export const CLUBES = [
  'Aloñamendi KE', 'Atletico San Sebastian', 'Bergara IE', 'Buruntzaldea IKT', 'CD Bidasoa XXI', 'CD Fortuna KE', 'CN Easwim',
  'Eibar Igerixan', 'Hernani KE', 'Igartza', 'Izarraitz IE', 'Kairoscore', 'Konporta KE', 'Legazpi ITE', 'Ordizia KE',
  'SP3 Training Team', 'Taosa IK', 'Tolosaldea IKT', 'Urbat IKT', 'Urgara Txingudi', 'Waterpolo Donostia', 'Zarautz Balea', 'Zubiaurre IE',
];
export const CLUB_FUERA = '__fuera__';
/** Identificador estable de un club (para agrupar sus cuentas) */
export const clubKey = (name) => String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const TX = {
  eu: {
    reqTitle: 'Zein kolektibotakoa zara?', reqHelp: 'Aukeratu bat, batzuk edo guztiak. Administratzaileak bakoitza onartuko du.',
    club: 'Kluba', clubPick: 'Aukeratu kluba', clubOut: 'Gipuzkoatik kanpoko kluba', clubOutName: 'Klubaren izena',
    entity: 'Erakundea (aukerakoa)', sexo: 'Sexua (GITZerako derrigorrezkoa)', mujer: 'Emakumea', hombre: 'Gizona',
    salud: 'Baimena ematen dut GITZeko osasun-datuak (nekea, aldartea, esfortzua eta, emakumeen kasuan, hilekoa) tratatzeko, nire jarraipen teknikorako bakarrik. Neuk, GITZeko kudeaketa duten langileek eta administratzaileak bakarrik ikusten dituzte. Edonoiz kendu dezaket baimena.',
    needClub: 'Aukeratu zure kluba.', needSexo: 'GITZerako, adierazi sexua.', needSalud: 'GITZerako, osasun-datuen baimena eman behar duzu.',
    pushT: 'Aktibatu jakinarazpenak', pushTxt: 'Garrantzitsua da abisuak garaiz jasotzeko (jakinarazpenak, erantzunak, zuzeneko emaitzak…).', pushBtn: 'Aktibatu orain',
    pushIOS: 'iPhonen jakinarazpenak aplikazioa hasierako pantailan instalatuta badago bakarrik dabiltza: sakatu Partekatu ⬆️ › «Gehitu hasierako pantailan», eta ireki aplikazioa handik.',
    pushDenied: 'Jakinarazpenak blokeatuta daude nabigatzaile honetan. Desblokeatzeko: sakatu helbide-barrako 🔒 › Baimenak › Jakinarazpenak › Baimendu, eta kargatu berriro.',
    approveSel: 'Onartu aukeratutakoak', rejectAll: 'Ukatu', asksRoles: 'Eskatzen du', gestionCTGN: 'GITZeko kudeaketa',
    gestionHelp: 'GITZeko osasun-datuak ikusi, entrenamenduak argitaratu eta txostenak jaso. Administratzaileak bakarrik.', roles: 'Rolak',
  },
  es: {
    reqTitle: '¿A qué colectivo perteneces?', reqHelp: 'Elige uno, varios o todos. El administrador/a aprobará cada uno.',
    club: 'Club', clubPick: 'Elige el club', clubOut: 'Club de fuera de Gipuzkoa', clubOutName: 'Nombre del club',
    entity: 'Entidad (opcional)', sexo: 'Sexo (obligatorio para el CTGN)', mujer: 'Mujer', hombre: 'Hombre',
    salud: 'Doy mi consentimiento para que se traten mis datos de salud del CTGN (cansancio, ánimo, esfuerzo y, en el caso de las mujeres, el ciclo menstrual) solo para mi seguimiento técnico. Solo los vemos yo, el personal con gestión del CTGN y el administrador/a. Puedo retirarlo cuando quiera.',
    needClub: 'Elige tu club.', needSexo: 'Para el CTGN, indica el sexo.', needSalud: 'Para el CTGN, tienes que dar el consentimiento de datos de salud.',
    pushT: 'Activa las notificaciones', pushTxt: 'Es importante para recibir los avisos a tiempo (comunicaciones, respuestas, resultados en directo…).', pushBtn: 'Activar ahora',
    pushIOS: 'En iPhone las notificaciones solo funcionan con la app instalada en la pantalla de inicio: pulsa Compartir ⬆️ › «Añadir a pantalla de inicio» y abre la app desde ahí.',
    pushDenied: 'Las notificaciones están bloqueadas en este navegador. Para desbloquearlas: pulsa el 🔒 de la barra de direcciones › Permisos › Notificaciones › Permitir, y vuelve a cargar.',
    approveSel: 'Aprobar los marcados', rejectAll: 'Rechazar', asksRoles: 'Solicita', gestionCTGN: 'Gestión CTGN',
    gestionHelp: 'Ve los datos de salud del CTGN, publica entrenos y recibe los informes. Solo el administrador/a.', roles: 'Roles',
  },
};
let C = null;
export function initV12(ctx) { C = ctx; }
const tx = (k) => TX[C.S.lang][k] ?? k;
const esc = (s) => C.esc(s);

// ---------------------------------------------------------------------
//  Solicitud de roles (alta y perfil)
// ---------------------------------------------------------------------
export function requestFieldsV12() {
  const L = C.S.lang;
  return `<fieldset class="request-box"><legend>🔒 ${tx('reqTitle')}</legend>
    <p class="fine">${tx('reqHelp')}</p>
    <div class="role-checks">${REQUESTABLE.filter((r) => !(C.S.profile && C.hasRole(r))).map((r) => `<label class="check"><input type="checkbox" name="sol_roles" value="${r}"> ${esc(C.ROLE_ONE[r][L])}</label>`).join('')}</div>
    <div data-if="club" hidden>
      <label>${tx('club')}<select name="sol_club"><option value="">${tx('clubPick')}</option>${CLUBES.map((c) => `<option>${esc(c)}</option>`).join('')}<option value="${CLUB_FUERA}">${tx('clubOut')}</option></select></label>
      <label data-if="fuera" hidden>${tx('clubOutName')}<input name="sol_club_otro" maxlength="80"></label>
    </div>
    <label data-if="entidad">${tx('entity')}<input name="sol_entidad" maxlength="80"></label>
    <div data-if="ctgn" hidden>
      <label>${tx('sexo')}<select name="sol_sexo"><option value="">—</option><option value="F">${tx('mujer')}</option><option value="M">${tx('hombre')}</option></select></label>
      <label class="check consent-health"><input type="checkbox" name="sol_salud"> ${tx('salud')}</label>
    </div>
  </fieldset>`;
}
/** Muestra/oculta los campos según los roles marcados */
export function bindRequestFields(form) {
  const upd = () => {
    const r = [...form.querySelectorAll('[name=sol_roles]:checked')].map((x) => x.value);
    const show = (k, v) => form.querySelectorAll(`[data-if="${k}"]`).forEach((el) => { el.hidden = !v; });
    show('club', r.includes('club') || r.includes('tecnico'));
    show('fuera', form.sol_club?.value === CLUB_FUERA && (r.includes('club') || r.includes('tecnico')));
    show('ctgn', r.includes('ctgn'));
  };
  form.addEventListener('change', upd); upd();
}
/** Lee la solicitud (null si no marca nada). Lanza Error con el texto si falta algo. */
export function readRequestV12(f) {
  const roles = f.getAll('sol_roles').filter((r) => REQUESTABLE.includes(r));
  if (!roles.length) return null;
  const sol = { roles, rol: roles[0], entidad: (f.get('sol_entidad') || '').trim(), estado: 'pendiente' };
  if (roles.includes('club') || roles.includes('tecnico')) {
    const c = f.get('sol_club');
    if (!c) throw new Error(tx('needClub'));
    if (c === CLUB_FUERA) {
      const o = (f.get('sol_club_otro') || '').trim(); if (!o) throw new Error(tx('needClub'));
      sol.club = o; sol.clubFuera = true;
    } else sol.club = c;
    if (!sol.entidad) sol.entidad = sol.club;
  }
  if (roles.includes('ctgn')) {
    const s = f.get('sol_sexo'); if (!s) throw new Error(tx('needSexo'));
    if (!f.get('sol_salud')) throw new Error(tx('needSalud'));
    sol.sexo = s; sol.consentSalud = true;
  }
  return sol;
}
export const solRoles = (sol) => (sol?.roles?.length ? sol.roles : sol?.rol ? [sol.rol] : []);

// ---------------------------------------------------------------------
//  Panel del administrador/a: solicitud (aprobación rol a rol) y ficha
// ---------------------------------------------------------------------
export function requestRowV12(u, avatarHtml, fullName, fmtDate) {
  const s = u.solicitud; const L = C.S.lang; const rs = solRoles(s);
  return `<div class="card request-row" data-req="${esc(u.uid)}">
    <div class="user-id with-av">${avatarHtml(u, 'sm')}<div><strong>${esc(fullName(u) || '—')}</strong><small>${esc(u.email)} · ${esc(u.telefono || '')}</small></div></div>
    <p class="fine">${tx('asksRoles')} <small class="muted">(${fmtDate(s.fecha)})</small>${s.club ? ` · 🏢 ${esc(s.club)}${s.clubFuera ? ' (' + tx('clubOut') + ')' : ''}` : ''}${s.entidad && s.entidad !== s.club ? ' · ' + esc(s.entidad) : ''}${s.sexo ? ' · ' + (s.sexo === 'F' ? tx('mujer') : tx('hombre')) : ''}</p>
    <div class="role-checks">${rs.map((r) => `<label class="check"><input type="checkbox" data-ok-role="${r}" checked> ${esc(C.ROLE_ONE[r][L])}</label>`).join('')}</div>
    <div class="actions">
      <button class="btn small" data-act="approve" data-uid="${esc(u.uid)}">✓ ${tx('approveSel')}</button>
      <button class="btn small danger" data-act="reject" data-uid="${esc(u.uid)}">✕ ${tx('rejectAll')}</button>
    </div></div>`;
}
export function userRowV12(u, me, avatarHtml, fullName) {
  const L = C.S.lang; const rs = rolesOf(u);
  const all = ['ctgn', 'juez', 'club', 'tecnico', 'directivo', 'personal', 'admin'];
  const clubSel = `<label>${tx('club')}<select name="club"><option value="">—</option>${CLUBES.map((c) => `<option ${u.club === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}${u.club && !CLUBES.includes(u.club) ? `<option selected>${esc(u.club)}</option>` : ''}</select></label>`;
  return `
    <form class="card user-row" data-uid="${esc(u.uid)}" data-search="${esc([fullName(u), u.email, u.telefono, u.entidad, u.club].join(' ').toLowerCase())}">
      <div class="user-id with-av">${avatarHtml(u, 'sm')}<div><strong>${esc(fullName(u) || '—')}${me ? ` <small>(${C.t('you')})</small>` : ''}</strong>
        <small>${esc(u.email)}</small><small>${u.telefono ? `<a href="tel:${esc(u.telefono.replace(/\s/g, ''))}">${esc(u.telefono)}</a>` : ''}</small></div></div>
      <fieldset class="role-checks"><legend>${tx('roles')}</legend>${all.map((r) => `<label class="check"><input type="checkbox" name="roles" value="${r}" ${rs.includes(r) ? 'checked' : ''} ${me && r === 'admin' ? 'disabled' : ''}> ${esc(C.ROLE_ONE[r][L])}</label>`).join('')}</fieldset>
      <label class="check gest-ctgn" ${rs.includes('personal') ? '' : 'hidden'}><input type="checkbox" name="gestionCTGN" ${u.gestionCTGN ? 'checked' : ''}> 🏅 <b>${tx('gestionCTGN')}</b><small class="fine"> · ${tx('gestionHelp')}</small></label>
      <label class="sexo-ctgn" ${rs.includes('ctgn') ? '' : 'hidden'}>${tx('sexo')}<select name="sexo"><option value="">—</option><option value="F" ${u.sexo === 'F' ? 'selected' : ''}>${tx('mujer')}</option><option value="M" ${u.sexo === 'M' ? 'selected' : ''}>${tx('hombre')}</option></select></label>
      ${clubSel}
      <label>${C.t('entity')}<input name="entidad" value="${esc(u.entidad || '')}" maxlength="80"></label>
      <button class="btn small">${C.t('save')}</button>
    </form>`;
}

// ---------------------------------------------------------------------
//  Inicio: tarjetas de rol (mismo tamaño y agua que las demás)
// ---------------------------------------------------------------------
const TILE = {
  ctgn: { route: 'ctgn', short: { eu: ['GITZ'], es: ['CTGN'] }, lab: { eu: 'GITZ', es: 'CTGN' } },
  juez: { route: 'intranet', x: 'zona/juez', short: { eu: ['epaile', 'taldea'], es: ['estamento', 'arbitral'] }, lab: { eu: 'Epaile taldea', es: 'Estamento arbitral' } },
  club: { route: 'intranet', x: 'zona/club', short: { eu: ['kluba'], es: ['club'] }, lab: { eu: 'Kluba', es: 'Club' } },
  tecnico: { route: 'intranet', x: 'zona/tecnico', short: { eu: ['teknikariak'], es: ['personal', 'técnico'] }, lab: { eu: 'Teknikariak', es: 'Personal técnico' } },
  directivo: { route: 'intranet', x: 'zona/directivo', short: { eu: ['zuzendaritza'], es: ['directivos/as'] }, lab: { eu: 'Zuzendaritza', es: 'Directivos/as' } },
  personal: { route: 'intranet', x: '', short: { eu: ['GIFeko', 'langileak'], es: ['personal', 'GIF'] }, lab: { eu: 'GIF kudeaketa', es: 'Gestión GIF' } },
  admin: { route: 'admin', short: { eu: ['administra-', 'tzailea'], es: ['administrador/a'] }, lab: { eu: 'Administrazio panela', es: 'Panel de administración' } },
};
/** Roles con tarjeta en el inicio, en orden fijo */
export function homeRoles(p) {
  const rs = rolesOf(p); const out = ROLE_ORDER.filter((r) => rs.includes(r));
  if (p?.gestionCTGN && rs.includes('personal') && !out.includes('ctgn')) out.unshift('ctgn');
  return out;
}
export function roleTileHtml(r) {
  const T = TILE[r]; const L = C.S.lang;
  const href = C.href(T.route, L, T.x || undefined);
  return `<a class="disc wtile role-tile" href="${href}" data-disc data-surf="0" data-k="0.6" data-role-tile="${r}">
    <span class="lock">🔒</span><div class="wpic"><img alt="" width="480" height="480"><canvas aria-hidden="true"></canvas></div>
    <span>${esc(T.lab[L])}</span></a>`;
}
const WOLF = (L) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 2 72 80" width="480" height="533"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3cbcb4"/><stop offset=".55" stop-color="#1a9fd0"/><stop offset="1" stop-color="#0a6fae"/></linearGradient></defs><path d="M50 80 L18 47 L28 35 L31 6 L45 25 L55 25 L69 6 L72 35 L82 47 Z" fill="url(#g)"/><path d="M33 13 L35 31 L41 27 Z M67 13 L65 31 L59 27 Z" fill="#fff"/><path d="M22 49 L35 40 L45 43 L41 48 L48 52 L43 56 L48 61 L42 64 L44 70 Z" fill="#fff"/><path d="M33 45 Q38 41 44 44 Q38 46 33 45 Z" fill="#1a9fd0"/><path d="M57 46 Q62 40 69 41 Q64 46 57 46 Z" fill="#fff"/></svg>`;
export const wolfSvg = WOLF;
const cache = {};
let fontReady = null;
function loadFont() {
  if (fontReady) return fontReady;
  try { const f = new FontFace('GIFRound', 'url(Poppins-Bold.ttf)', { weight: '700' }); document.fonts.add(f); fontReady = f.load().catch(() => null); }
  catch { fontReady = Promise.resolve(null); }
  return fontReady;
}
/** Dibuja la imagen de la tarjeta (rotulado con degradado y ondas; lobo en el CTGN) */
export async function roleImage(r, L) {
  const key = r + L; if (cache[key]) return cache[key];
  await loadFont();
  const cv = document.createElement('canvas'); cv.width = cv.height = 480; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480);
  const wolf = r === 'ctgn';
  if (wolf) {
    await new Promise((res) => { const im = new Image(); im.onload = () => { x.drawImage(im, 95, 8, 290, 322); res(); }; im.onerror = res; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WOLF(L)); });
  }
  const lines = TILE[r].short[L]; let fs = wolf ? 104 : 150; const fam = 'GIFRound, "Arial Rounded MT Bold", system-ui, sans-serif';
  x.font = `700 ${fs}px ${fam}`;
  const w = () => Math.max(...lines.map((s) => x.measureText(s).width));
  while (w() > 420 && fs > 40) { fs -= 4; x.font = `700 ${fs}px ${fam}`; }
  const lh = fs * 1.02; const top = wolf ? 452 : 240 - lh * lines.length / 2 + fs * 0.78;
  const tc = document.createElement('canvas'); tc.width = tc.height = 480; const y = tc.getContext('2d');
  y.font = x.font; y.textAlign = 'center'; lines.forEach((s, i) => y.fillText(s, 240, top + i * lh));
  y.globalCompositeOperation = 'source-in';
  const g = y.createLinearGradient(0, top - fs, 0, top + lh * (lines.length - 1) + fs * 0.3);
  g.addColorStop(0, '#3cbcb4'); g.addColorStop(0.55, '#1a9fd0'); g.addColorStop(1, '#0a6fae'); y.fillStyle = g; y.fillRect(0, 0, 480, 480);
  y.globalCompositeOperation = 'source-atop'; y.strokeStyle = 'rgba(170,232,245,.55)'; y.lineWidth = Math.max(3, fs * 0.05);
  for (let yy = -20; yy < 500; yy += fs * 0.3) { y.beginPath(); for (let xx = 0; xx <= 480; xx += 8) { const v = yy + Math.sin(xx / 26 + yy / 40) * fs * 0.05; if (xx) y.lineTo(xx, v); else y.moveTo(xx, v); } y.stroke(); }
  x.drawImage(tc, 0, 0);
  return (cache[key] = cv.toDataURL('image/png'));
}
/** Rellena las imágenes de las tarjetas de rol ya pintadas */
export async function fillRoleTiles(container) {
  const els = [...container.querySelectorAll('[data-role-tile]')];
  await Promise.all(els.map(async (el) => { el.querySelector('img').src = await roleImage(el.dataset.roleTile, C.S.lang); }));
}

// ---------------------------------------------------------------------
//  Aviso fijo para activar las notificaciones
// ---------------------------------------------------------------------
export function pushBannerHtml(isIOS, isStandalone) {
  if (C.api.pushHere()) return '';
  const hasN = 'Notification' in window && 'serviceWorker' in navigator;
  if (isIOS && !isStandalone) return `<div class="card push-banner"><strong>🔔 ${tx('pushT')}</strong><p>${tx('pushTxt')}</p><p class="fine">${tx('pushIOS')}</p></div>`;
  if (!hasN) return '';
  if (Notification.permission === 'denied') return `<div class="card push-banner"><strong>🔔 ${tx('pushT')}</strong><p>${tx('pushTxt')}</p><p class="fine">${tx('pushDenied')}</p></div>`;
  return `<div class="card push-banner"><strong>🔔 ${tx('pushT')}</strong><p>${tx('pushTxt')}</p><button class="btn" data-act="push-on">${tx('pushBtn')}</button></div>`;
}
