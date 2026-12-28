// =====================================================================
//  v12 · ROLES MÚLTIPLES, INICIO SEGÚN EL ROL Y AVISO DE NOTIFICACIONES
//  · Una persona puede tener varios roles (roles: [...]). El campo "rol"
//    se mantiene como rol principal para lo antiguo.
//  · v18: el rol «Técnico/a CTGN» (tecnicoCTGN) entra a la gestión del CTGN (antes: casilla «Gestión CTGN»).
//  · En la pantalla de inicio, cada rol tiene su tarjeta (con agua), en orden fijo.
// =====================================================================
import { ROLE_ORDER, PROTECTED_ROLES } from './i18n.js';
import { confirmSheet } from './ext-common.js';

export const REQUESTABLE = ['ctgn', 'tecnicoCTGN', 'juez', 'club', 'externo', 'tecnico', 'directivo', 'personal'];   // v20: + entidad externa   // v18: + técnico/a CTGN
const PRIORITY = ['admin', 'presidente', 'personal', 'tecnicoCTGN', 'directivo', 'club', 'externo', 'tecnico', 'juez', 'ctgn', 'usuario'];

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
    obFreeT: 'Erabiltzaile gisa sartzen zara', obFree: 'Aplikazioa librea eta doakoa da. Datu hauek bakarrik behar ditugu zure kontua sortzeko.',
    reqFold: 'Klub bateko edo federazioko beste kolektibo bateko kidea zara?', reqFoldSub: 'Eskatu sarbidea (aukerakoa)', reqFoldHelp: 'Markatu zure kasua bada bakarrik. Bitartean erabiltzaile gisa sartzen zara; administratzaileak sarbide bakoitza onartuko du. Geroago ere eska dezakezu Nire profilean.', obEnter: 'Onartu eta sartu',
    reqTitle: 'Zein kolektibotakoa zara?', reqHelp: 'Aukeratu bat, batzuk edo guztiak. Administratzaileak bakoitza onartuko du.',
    club: 'Kluba', clubPick: 'Aukeratu kluba', clubOut: 'Gipuzkoatik kanpoko kluba', clubOutName: 'Klubaren izena',
    entity: 'Erakundea (aukerakoa)', extName: 'Kanpoko erakundearen izena (enpresa, erakundea…)', needExt: 'Idatzi kanpoko erakundearen izena.', sexo: 'Sexua (GITZerako derrigorrezkoa)', mujer: 'Emakumea', hombre: 'Gizona',
    salud: 'Baimena ematen dut GITZeko osasun-datuak (nekea, aldartea, esfortzua eta, emakumeen kasuan, hilekoa) tratatzeko, nire jarraipen teknikorako bakarrik. Neuk eta GITZeko teknikariek bakarrik ikusten ditugu. Edonoiz kendu dezaket baimena.',
    needClub: 'Aukeratu zure kluba.', needSexo: 'GITZerako, adierazi sexua.', needSalud: 'GITZerako, osasun-datuen baimena eman behar duzu.',
    pushT: 'Aktibatu jakinarazpenak', pushTxt: 'Garrantzitsua da abisuak garaiz jasotzeko (jakinarazpenak, erantzunak, zuzeneko emaitzak…).', pushBtn: 'Aktibatu orain',
    pushIOS: 'iPhonen jakinarazpenak aplikazioa hasierako pantailan instalatuta badago bakarrik dabiltza: sakatu Partekatu ⬆️ › «Gehitu hasierako pantailan», eta ireki aplikazioa handik.',
    pushDenied: 'Jakinarazpenak blokeatuta daude nabigatzaile honetan. Desblokeatzeko: sakatu helbide-barrako 🔒 › Baimenak › Jakinarazpenak › Baimendu, eta kargatu berriro.',
    approveSel: 'Onartu aukeratutakoak', rejectAll: 'Ukatu', asksRoles: 'Eskatzen du', gestionCTGN: 'GITZeko teknikaria',
    gestionHelp: 'GITZeko osasun-datuak ikusi, entrenamenduak argitaratu eta txostenak jaso. GITZen entrenatzen duten GIFeko langileentzat bakarrik (inoiz ez administrazio-kontuetan). Administratzaileak markatzen du.', roles: 'Rolak', tecHelp: '«GITZeko teknikaria»: GITZeko osasun-datuak ikusi, entrenamenduak argitaratu eta txostenak jaso. Administratzaileak bakarrik ematen du, eta ezin da izan aldi berean administratzailea edo lehendakaria.',
    onlyAdmin: 'administratzaileak bakarrik', onlyAdminRow: 'Administratzaileak bakarrik alda dezake kontu hau.', delUser: 'Erabiltzailea ezabatu',
    delQ: 'Ziur {n} ezabatu nahi duzula? Ezin da desegin.', delRm: 'Ezabatzen da', delRm1: 'Bere sarbide-kontua eta fitxa', delRm2: 'Bere GITZeko datuak (ongizatea, zikloa eta RMak)',
    delKeep: 'Gordetzen da', delKeep1: 'Bere likidazioak (kontabilitatea)', delKeep2: 'Bere komunikazioak eta eskaerak', delBtn: 'Ezabatu', cancel: 'Utzi', deleted: 'Erabiltzailea ezabatuta',
    delNoAuth: 'Fitxa ezabatuta. Sarbide-kontua ezin izan da ezabatu: berrikusi Apps Script-eko baimenak (GUIA).',
  },
  es: {
    obFreeT: 'Entras como persona usuaria', obFree: 'La app es de acceso libre y gratuita. Solo necesitamos estos datos para crear tu cuenta.',
    reqFold: '¿Perteneces a un club u otro colectivo de la federación?', reqFoldSub: 'Pide acceso (opcional)', reqFoldHelp: 'Marca solo si es tu caso. Mientras tanto entras como persona usuaria; el administrador/a aprobará cada acceso. También puedes pedirlo más tarde en Mi perfil.', obEnter: 'Aceptar y entrar',
    reqTitle: '¿A qué colectivo perteneces?', reqHelp: 'Elige uno, varios o todos. El administrador/a aprobará cada uno.',
    club: 'Club', clubPick: 'Elige el club', clubOut: 'Club de fuera de Gipuzkoa', clubOutName: 'Nombre del club',
    entity: 'Entidad (opcional)', extName: 'Nombre de la entidad externa (empresa, institución…)', needExt: 'Escribe el nombre de la entidad externa.', sexo: 'Sexo (obligatorio para el CTGN)', mujer: 'Mujer', hombre: 'Hombre',
    salud: 'Doy mi consentimiento para que se traten mis datos de salud del CTGN (cansancio, ánimo, esfuerzo y, en el caso de las mujeres, el ciclo menstrual) solo para mi seguimiento técnico. Solo los vemos yo y los técnicos/as CTGN. Puedo retirarlo cuando quiera.',
    needClub: 'Elige tu club.', needSexo: 'Para el CTGN, indica el sexo.', needSalud: 'Para el CTGN, tienes que dar el consentimiento de datos de salud.',
    pushT: 'Activa las notificaciones', pushTxt: 'Es importante para recibir los avisos a tiempo (comunicaciones, respuestas, resultados en directo…).', pushBtn: 'Activar ahora',
    pushIOS: 'En iPhone las notificaciones solo funcionan con la app instalada en la pantalla de inicio: pulsa Compartir ⬆️ › «Añadir a pantalla de inicio» y abre la app desde ahí.',
    pushDenied: 'Las notificaciones están bloqueadas en este navegador. Para desbloquearlas: pulsa el 🔒 de la barra de direcciones › Permisos › Notificaciones › Permitir, y vuelve a cargar.',
    approveSel: 'Aprobar los marcados', rejectAll: 'Rechazar', asksRoles: 'Solicita', gestionCTGN: 'Técnico/a CTGN',
    gestionHelp: 'Ve los datos de salud del CTGN, publica entrenos y recibe los informes. Solo para personal GIF que entrena en el CTGN (nunca en cuentas de administración). La marca el administrador/a.', roles: 'Roles', tecHelp: '«Técnico/a CTGN»: ve los datos de salud del CTGN, publica entrenos y recibe los informes. Solo lo da el administrador/a y no puede ser a la vez administrador/a ni presidente/a.',
    onlyAdmin: 'solo administrador/a', onlyAdminRow: 'Solo el administrador/a puede modificar esta cuenta.', delUser: 'Borrar usuario',
    delQ: '¿Seguro que quieres borrar a {n}? No se puede deshacer.', delRm: 'Se borra', delRm1: 'Su cuenta de acceso y su ficha', delRm2: 'Sus datos del CTGN (bienestar, ciclo y RM)',
    delKeep: 'Se conserva', delKeep1: 'Sus liquidaciones (contabilidad)', delKeep2: 'Sus comunicaciones y solicitudes', delBtn: 'Borrar', cancel: 'Cancelar', deleted: 'Usuario borrado',
    delNoAuth: 'Ficha borrada. No se ha podido borrar la cuenta de acceso: revisa los permisos del Apps Script (GUIA).',
  },
};
let C = null;
export function initV12(ctx) { C = ctx; }
const tx = (k) => TX[C.S.lang][k] ?? k;
const esc = (s) => C.esc(s);

// ---------------------------------------------------------------------
//  Solicitud de roles (alta y perfil)
// ---------------------------------------------------------------------
/** v22 (ítem 82): en el registro, «plegado» = desplegable cerrado y opcional */
export const obTx = (k) => tx(k);
export function requestFieldsV12(opts = {}) {
  const L = C.S.lang;
  const inner = requestInner(L);
  if (opts.plegado) return `<details class="req-fold"><summary><span class="rf-t">${tx('reqFold')}</span><span class="rf-s">${tx('reqFoldSub')}</span></summary>
    <div class="request-box rf-body"><p class="fine">${tx('reqFoldHelp')}</p>${inner}</div></details>`;
  return `<fieldset class="request-box"><legend>🔒 ${tx('reqTitle')}</legend>
    <p class="fine">${tx('reqHelp')}</p>${inner}</fieldset>`;
}
// v24 (ítem 101): el rol de club es solo para quien representa al club
const CLUB_REP = { eu: 'Kluba (ordezkariak soilik)', es: 'Club (solo representantes)' };
const CLUB_REP_NOTE = { eu: 'Klubaren ordezkariontzat bakarrik (lehendakaritza, zuzendaritza, koordinazioa). Kirolariek eta familiek ez dute behar: aplikazioa librea da.',
  es: 'Solo para quien representa al club (presidencia, junta, coordinación). Deportistas y familias no lo necesitan: la app es de acceso libre.' };
function requestInner(L) {
  return `
    <div class="role-checks">${REQUESTABLE.filter((r) => !(C.S.profile && C.hasRole(r))).map((r) => `<label class="check"><input type="checkbox" name="sol_roles" value="${r}"> ${esc(r === 'club' ? CLUB_REP[L] : C.ROLE_ONE[r][L])}</label>`).join('')}</div>
    <div data-if="club" hidden>
      <p class="fine club-rep">ℹ️ ${CLUB_REP_NOTE[L]}</p>
      <label>${tx('club')}<select name="sol_club"><option value="">${tx('clubPick')}</option>${CLUBES.map((c) => `<option>${esc(c)}</option>`).join('')}<option value="${CLUB_FUERA}">${tx('clubOut')}</option></select></label>
      <label data-if="fuera" hidden>${tx('clubOutName')}<input name="sol_club_otro" maxlength="80"></label>
    </div>
    <label data-if="externo" hidden>${tx('extName')}<input name="sol_ext" maxlength="80"></label>
    <label data-if="entidad">${tx('entity')}<input name="sol_entidad" maxlength="80"></label>
    <div data-if="ctgn" hidden>
      <label>${tx('sexo')}<select name="sol_sexo"><option value="">—</option><option value="F">${tx('mujer')}</option><option value="M">${tx('hombre')}</option></select></label>
      <label class="check consent-health"><input type="checkbox" name="sol_salud"> ${tx('salud')}</label>
    </div>`;
}
/** Muestra/oculta los campos según los roles marcados */
export function bindRequestFields(form) {
  const upd = () => {
    const r = [...form.querySelectorAll('[name=sol_roles]:checked')].map((x) => x.value);
    const show = (k, v) => form.querySelectorAll(`[data-if="${k}"]`).forEach((el) => { el.hidden = !v; });
    show('club', r.includes('club') || r.includes('tecnico'));
    show('fuera', form.sol_club?.value === CLUB_FUERA && (r.includes('club') || r.includes('tecnico')));
    show('ctgn', r.includes('ctgn'));
    show('externo', r.includes('externo'));   // v20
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
  if (roles.includes('externo')) {   // v20: entidad externa (empresa, institución…)
    const e = (f.get('sol_ext') || '').trim(); if (!e) throw new Error(tx('needExt'));
    sol.externa = e; if (!sol.entidad) sol.entidad = e;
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
    <p class="fine">${tx('asksRoles')} <small class="muted">(${fmtDate(s.fecha)})</small>${s.club ? ` · 🏢 ${esc(s.club)}${s.clubFuera ? ' (' + tx('clubOut') + ')' : ''}` : ''}${s.externa ? ` · 🤝 ${esc(s.externa)}` : ''}${s.entidad && s.entidad !== s.club ? ' · ' + esc(s.entidad) : ''}${s.sexo ? ' · ' + (s.sexo === 'F' ? tx('mujer') : tx('hombre')) : ''}</p>
    <div class="role-checks">${rs.map((r) => { const lock = PROTECTED_ROLES.includes(r) && !C.isAdmin();   // v16: Personal GIF solo lo aprueba el administrador/a
      return `<label class="check ${lock ? 'dis' : ''}"><input type="checkbox" data-ok-role="${r}" ${lock ? 'disabled' : 'checked'}> ${esc(C.ROLE_ONE[r][L])}${lock ? ` <small>🔒 ${tx('onlyAdmin')}</small>` : ''}</label>`; }).join('')}</div>
    <div class="actions">
      <button class="btn small" data-act="approve" data-uid="${esc(u.uid)}">✓ ${tx('approveSel')}</button>
      <button class="btn small danger" data-act="reject" data-uid="${esc(u.uid)}">✕ ${tx('rejectAll')}</button>
    </div></div>`;
}
/** v16: fila plegada (nombre + roles); al tocarla se despliega la ficha. Papelera o candado al lado. */
const CHIP = { externo: 'ext', admin: 'admin', presidente: 'admin', personal: 'personal', ctgn: 'ctgn', tecnicoCTGN: 'mgr', juez: 'juez', usuario: 'usu' };
const AV_COL = ['#0a7fc1', '#3cbcb4', '#7b4fb3', '#e08a1e', '#2fb36b', '#e75480', '#5b6b7a', '#1b4f8a'];
export const isProtected = (u) => rolesOf(u).some((r) => PROTECTED_ROLES.includes(r));
/** Etiquetas de rol de una fila (también se repintan al guardar) */
export function userChips(u) {
  const L = C.S.lang; const rs = rolesOf(u);
  return (rs.filter((r) => r !== 'usuario').length ? rs.filter((r) => r !== 'usuario') : ['usuario']).map((r) => `<span class="uchip ${CHIP[r] || ''}">${esc(C.ROLE_ONE[r]?.[L] || r)}</span>`).join('');
}
// v23: casillas especiales que solo marca el administrador/a (pueden tenerlas personas que no son personal GIF)
export const PERMISOS = [
  { k: 'arbitral', eu: 'Epaile kudeaketa', es: 'Gestión arbitral', deu: 'inkestak, fitxak, gorabeherak, komunitatea', des: 'encuestas, fichas, incidencias, comunidad' },
  { k: 'direccion', eu: 'Txapelketaren zuzendaritza', es: 'Dirección de competición', deu: 'LENEXa igo, bajak eta erreleboak', des: 'subir el LENEX, bajas y relevos' },
  { k: 'planCTGN', eu: 'GITZeko asteko plana ikusi', es: 'Ver plan semanal CTGN', deu: 'ikusi bakarrik, osasun-daturik gabe', des: 'solo ver, sin datos de salud' },
  { k: 'redes', eu: 'Komunikazioa eta sareak', es: 'Comunicación y redes', deu: 'argitalpenak sortu, marka onenen abisuak', des: 'generar publicaciones, avisos de mejores marcas' },
  // v24 (ítem 102): seleccionadores/as de la Selección guipuzcoana, por disciplina
  { k: 'selNat', eu: 'Hautatzailea · Igeriketa', es: 'Seleccionador/a · Natación', deu: 'Gipuzkoako selekzioaren deialdiak', des: 'convocatorias de la Selección guipuzcoana' },
  { k: 'selWp', eu: 'Hautatzailea · Waterpoloa', es: 'Seleccionador/a · Waterpolo', deu: 'Gipuzkoako selekzioaren deialdiak', des: 'convocatorias de la Selección guipuzcoana' },
  { k: 'selArt', eu: 'Hautatzailea · Igeriketa artistikoa', es: 'Seleccionador/a · Natación artística', deu: 'Gipuzkoako selekzioaren deialdiak', des: 'convocatorias de la Selección guipuzcoana' },
  // v25 (ítem 106)
  { k: 'formacion', eu: 'Prestakuntzaren kudeaketa', es: 'Gestión de formación', deu: 'Sustapen kanpaina: berretsi, beste data bat edo ezetsi', des: 'Promoción escolar: confirmar, otra fecha o rechazar' },
];
export function userRowV12(u, me, avatarHtml, fullName) {
  const L = C.S.lang; const rs = rolesOf(u); const adm = C.isAdmin();
  const prot = isProtected(u) && !adm;              // el personal GIF / presidente/a no toca estas cuentas
  const all = ['ctgn', 'tecnicoCTGN', 'juez', 'club', 'externo', 'tecnico', 'directivo', 'presidente', 'personal', 'admin'];   // v18: rol Técnico/a CTGN (sustituye a la casilla «Gestión CTGN»)
  const clubSel = `<label>${tx('club')}<select name="club"><option value="">—</option>${CLUBES.map((c) => `<option ${u.club === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}${u.club && !CLUBES.includes(u.club) ? `<option selected>${esc(u.club)}</option>` : ''}</select></label>`;
  const chips = userChips(u);
  const ck = (r) => { const lock = (PROTECTED_ROLES.includes(r) && !adm) || (me && r === 'admin');
    return `<label class="check ${lock ? 'dis' : ''}"><input type="checkbox" name="roles" value="${r}" ${rs.includes(r) ? 'checked' : ''} ${lock ? 'disabled' : ''}> ${esc(C.ROLE_ONE[r][L])}${lock && !me ? ` <small>🔒 ${tx('onlyAdmin')}</small>` : ''}</label>`; };
  const col = AV_COL[[...String(u.uid)].reduce((s, c) => s + c.charCodeAt(0), 0) % AV_COL.length];
  return `
    <div class="card user-row u-c" data-uid="${esc(u.uid)}" data-search="${esc([fullName(u), u.email, u.telefono, u.entidad, u.club, ...rs].join(' ').toLowerCase())}" data-roles="${esc(rs.join(' '))}">
      <div class="u-line" data-u-toggle>${u.foto ? avatarHtml(u, 'sm') : `<div class="avatar sm" style="background:${col}">${esc((fullName(u) || u.email || '?').split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase())}</div>`}
        <div class="u-who"><b>${esc(fullName(u) || u.email || '—')}${me ? ` <small>(${C.t('you')})</small>` : ''}</b><div class="u-chips">${chips}</div></div>
        <span class="u-chev">›</span>
        ${me || prot ? '<span class="u-lock" title="🔒">🔒</span>' : `<button type="button" class="u-del" data-u-del="${esc(u.uid)}" title="${tx('delUser')}" aria-label="${tx('delUser')}">🗑️</button>`}</div>
      <div class="u-det" hidden><small class="fine">${esc(u.email)}${u.telefono ? ` · <a href="tel:${esc(u.telefono.replace(/\s/g, ''))}">${esc(u.telefono)}</a>` : ''}</small>
      ${prot ? `<p class="fine">🔒 ${tx('onlyAdminRow')}</p>` : `<form class="user-form" data-uid="${esc(u.uid)}">
        <fieldset class="role-checks"><legend>${tx('roles')}</legend>${all.map(ck).join('')}</fieldset>
        <p class="fine tec-help">🏅 ${tx('tecHelp')}</p>
        ${adm ? `<fieldset class="role-checks perm-checks"><legend>${L === 'es' ? 'Casillas especiales (solo el administrador/a)' : 'Laukitxo bereziak (administratzaileak bakarrik)'}</legend>${PERMISOS.map((p) => `<label class="check"><input type="checkbox" name="perm" value="${p.k}" ${u.permisos?.[p.k] ? 'checked' : ''}> ${esc(p[L])}<small class="fine"> · ${esc(p['d' + L])}</small></label>`).join('')}</fieldset>` : ''}
        ${clubSel}
        <label>${C.t('entity')}<input name="entidad" value="${esc(u.entidad || '')}" maxlength="80"></label>
        <button class="btn small save-btn">${C.t('save')}</button>
      </form>`}</div>
    </div>`;
}
/** v16: hoja de confirmación para borrar un usuario */
export function confirmDeleteUser(u, fullName, hasCTGN) {
  return confirmSheet({ titulo: tx('delUser'), texto: tx('delQ').replace('{n}', fullName(u) || u.email).replace(/ (No se puede deshacer|Ezin da desegin)\.$/, ''),
    borra: [tx('delRm1'), ...(hasCTGN ? [tx('delRm2')] : [])], conserva: [tx('delKeep1'), tx('delKeep2')], boton: tx('delBtn') });
}

// ---------------------------------------------------------------------
//  Inicio: tarjetas de rol (mismo tamaño y agua que las demás)
// ---------------------------------------------------------------------
const TILE = {
  ctgn: { route: 'ctgn', short: { eu: ['GITZ'], es: ['CTGN'] }, lab: { eu: 'GITZ', es: 'CTGN' } },
  juez: { route: 'intranet', x: 'zona/juez', short: { eu: ['epaile', 'taldea'], es: ['estamento', 'arbitral'] }, lab: { eu: 'Epaile taldea', es: 'Estamento arbitral' } },
  club: { route: 'intranet', x: 'zona/club', short: { eu: ['kluba'], es: ['club'] }, lab: { eu: 'Kluba', es: 'Club' } },
  externo: { route: 'intranet', x: 'zona/externo', short: { eu: ['kanpoko', 'erakundea'], es: ['entidad', 'externa'] }, lab: { eu: 'Kanpoko erakundea', es: 'Entidad externa' } },   // v20
  tecnico: { route: 'intranet', x: 'zona/tecnico', short: { eu: ['teknikariak'], es: ['personal', 'técnico'] }, lab: { eu: 'Teknikariak', es: 'Personal técnico' } },
  directivo: { route: 'intranet', x: 'zona/directivo', short: { eu: ['zuzendaritza'], es: ['directivos/as'] }, lab: { eu: 'Zuzendaritza', es: 'Directivos/as' } },
  presidente: { route: 'intranet', x: 'presidencia', short: { eu: ['lehendakaria'], es: ['presidente/a'] }, lab: { eu: 'Lehendakaritza', es: 'Presidencia' } },
  personal: { route: 'intranet', x: '', short: { eu: ['GIFeko', 'langileak'], es: ['personal', 'GIF'] }, lab: { eu: 'GIF kudeaketa', es: 'Gestión GIF' } },
  admin: { route: 'admin', short: { eu: ['administra-', 'tzailea'], es: ['administrador/a'] }, lab: { eu: 'Administrazio panela', es: 'Panel de administración' } },
};
/** Roles con tarjeta en el inicio, en orden fijo */
export function homeRoles(p) {
  const rs = rolesOf(p);
  // v18: los técnicos/as CTGN entran por la misma tarjeta CTGN (nunca si son administración o presidencia)
  const mgr = rs.includes('tecnicoCTGN') && !rs.includes('admin') && !rs.includes('presidente');
  return ROLE_ORDER.filter((r) => r !== 'tecnicoCTGN' && (rs.includes(r) || (r === 'ctgn' && mgr)));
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
/** v16: imágenes YA HECHAS (rol-<rol>-<idioma>.png). Antes se dibujaban en el móvil y, con poca memoria,
 *  a veces salían rotas. Si una no carga, se reintenta una vez y, si no, se muestra el nombre. */
export const roleImageUrl = (r, L) => `rol-${r}-${L}.png?v=20`;
export async function fillRoleTiles(container) {
  // v23.1: la imagen no se muestra hasta que ha cargado (nunca el icono de imagen rota);
  // hasta 4 intentos (0,5 s, 1,5 s, 4 s) y, si no, se muestra el nombre. Al recuperar la red se reintenta.
  const els = [...container.querySelectorAll('[data-role-tile]')];
  await Promise.all(els.map((el) => new Promise((res) => {
    const img = el.querySelector('img'); let tries = 0; const url = roleImageUrl(el.dataset.roleTile, C.S.lang);
    img.style.visibility = 'hidden';
    img.onload = () => { if (!img.naturalWidth) return img.onerror(); img.style.visibility = ''; el.classList.remove('no-img'); res(); };
    img.onerror = () => {
      if (++tries < 4) setTimeout(() => { img.src = url + '&r=' + tries; }, [0, 500, 1500, 4000][tries]);
      else { el.classList.add('no-img'); res(); addEventListener('online', () => { tries = 2; img.src = url + '&r=on' + Date.now(); }, { once: true }); }
    };
    img.src = url;
  })));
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
