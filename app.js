// =====================================================================
//  APP GIF-FGN · lógica principal
// =====================================================================
import { initApi, api, DEMO } from './api.js';
import { T, ROLES, ROLE_LABELS, ROLE_ONE, PRIVATE_ROLES, STAFF_ROLES, SUB_ROLES, AUDIENCES, TEMAS, COLLECTIVES, errorText } from './i18n.js';
import { MENU, BY_ID, href, parseHash } from './routes.js';
import { PAGES } from './content.js';
import { SECTION_ICONS } from './icons.js';
import { bindWater, releaseWater } from './water.js';
import { richContent, driveView, driveOpen, driveDownload } from './fed-content.js';
import { viewCalendar } from './calendar.js';
import { POLICY_VERSION, LAYER1, ACCESS, POLICY } from './privacy.js';
import { initGestiones, viewIntranetV11, viewConsultas, viewLiquidaciones, openPrivate, fileIcon, galeria, bindGaleria, isMedia } from './gestiones.js';
import { viewRecords } from './records.js';
import { viewCirculares } from './circulares.js';
import { nombreEs } from './traducir.js';
import { obTx, initV12, rolesOf, mainRole, normRoles, requestFieldsV12, bindRequestFields, readRequestV12, solRoles, requestRowV12, userRowV12,
  homeRoles, roleTileHtml, fillRoleTiles, pushBannerHtml, confirmDeleteUser, isProtected, userChips, PERMISOS } from './v12.js';
import { traducirPares, saveState, confirmSheet } from './ext-common.js';
import { viewSedes } from './sedes.js';   // v21
import { viewAvisosApp, mostrarAvisoApp } from './avisos-app.js';   // v22
import { viewArbitral } from './arbitral.js';   // v23 (ítems 88 y 92)
import { viewBajas } from './bajas.js';         // v23 (ítem 90)
import { viewRedes } from './redes.js';         // v23 (ítem 91) · v24 plantillas de la federación
import { viewInformes } from './informes.js';   // v24 (ítems 98 y 99)
import { viewSeleccion, puedeVerSel, misDisc } from './seleccion.js';   // v24 (ítem 102)
import { viewValoraciones, tarjetaValorar } from './valoraciones.js';  // v24 (ítem 103)
import { viewPromesas } from './promesas.js';   // v21
import { viewFormacion } from './formacion.js';  // v25 (ítem 106)
import { viewLehiaketak } from './lehiaketak.js';  // v26 (ítem 108)
import { bqDe, claveBq, tokensBq } from './buscar.js';   // v27.14 (ítem 114)
import { initExtra, viewCTGN, viewCasos, viewCesiones, viewWaterpolo, viewDirecto, viewDirectosAdmin } from './extra.js';

const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const root = document.getElementById('app');
const S = {
  lang: store.get('gif-lang') || 'eu',
  user: undefined,      // undefined = comprobando · null = sin sesión
  profile: undefined,   // undefined = cargando · null = sin ficha (falta consentimiento)
  authMode: 'login',
  showPolicy: false,    // política completa encima de las pantallas de acceso
  comms: null,
  uById: null,
  current: null,
};
let renderToken = 0;

// ---------- utilidades ----------
const t = (k) => T[S.lang][k] ?? k;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => /^(https?:\/\/|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : null;
const myRoles = () => rolesOf(S.profile);
const hasRole = (r) => myRoles().includes(r);
const role = () => mainRole(myRoles());
const isAdmin = () => hasRole('admin');
const isStaff = () => STAFF_ROLES.some(hasRole);
const isSub = () => SUB_ROLES.some(hasRole);            // v16: personal GIF y presidente/a (subadministración)
const canPrivate = () => PRIVATE_ROLES.some(hasRole);
// v16: los datos de salud del CTGN solo con la casilla «Gestión CTGN» (el administrador/a también la necesita)
// v17: la Gestión CTGN es SOLO para personal GIF que entrena (nunca administración ni presidencia)
// v18: la gestión del CTGN es el rol «Técnico/a CTGN» (nunca a la vez que administración o presidencia)
const gestOk = (rs) => rs.includes('tecnicoCTGN') && !rs.includes('admin') && !rs.includes('presidente');
const isCTGNMgr = () => gestOk(myRoles());
const canAccess = (r) => r.access === 'public' || (r.access === 'private' && canPrivate()) || (r.access === 'admin' && (isAdmin() || isSub()))
  || (r.access === 'ctgn' && (hasRole('ctgn') || isCTGNMgr() || !!S.profile?.permisos?.planCTGN)) || (r.access === 'staff' && isStaff());
const errMsg = (e) => errorText(e?.code, S.lang);
const MONTHS_EU = ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'];
function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(v?.toMillis ? v.toMillis() : v);
  if (isNaN(d)) return '—';
  // Formato propio en euskera (no todos los navegadores lo traen): 2026ko abenduaren 12a
  if (S.lang === 'eu') return `${d.getFullYear()}ko ${MONTHS_EU[d.getMonth()]} ${d.getDate()}a`;
  return d.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
}

function setLang(l) {
  S.lang = l;
  document.documentElement.lang = l;
  store.set('gif-lang', l);
}
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/** Texto sencillo → HTML (párrafos, ## títulos, - listas, **negrita**, enlaces) */
function md(src) {
  const inline = (s) => s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const out = []; let para = []; let list = false;
  const flush = () => { if (para.length) out.push(`<p>${inline(para.join('<br>'))}</p>`); para = []; };
  const close = () => { if (list) out.push('</ul>'); list = false; };
  for (const raw of esc(src || '').split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); close(); }
    else if (line.startsWith('## ')) { flush(); close(); out.push(`<h3>${inline(line.slice(3))}</h3>`); }
    else if (line.startsWith('- ')) { flush(); if (!list) out.push('<ul>'); list = true; out.push(`<li>${inline(line.slice(2))}</li>`); }
    else { close(); para.push(line); }
  }
  flush(); close();
  return out.join('');
}
/** "Texto | https://…" por línea → lista de enlaces */
function linksHtml(src) {
  const items = String(src || '').split('\n').map((l) => {
    const i = l.lastIndexOf('|');
    if (i < 0) return null;
    const url = safeUrl(l.slice(i + 1));
    return url ? `<a class="card row" href="${esc(url)}" target="_blank" rel="noopener"><span>${esc(l.slice(0, i).trim())}</span><span>↗</span></a>` : null;
  }).filter(Boolean);
  return items.length ? `<div class="list">${items.join('')}</div>` : '';
}

// ---------- comunicaciones leídas (solo en este dispositivo) ----------
const readKey = () => 'gif-read-' + S.user.uid;
const readSet = () => new Set(JSON.parse(store.get(readKey()) || '[]'));
function markRead(id) { const s = readSet(); s.add(id); store.set(readKey(), JSON.stringify([...s])); }
const unreadCount = () => { if (!S.comms) return 0; const r = readSet(); return S.comms.filter((c) => !r.has(c.id)).length; };
const COMMS_PAGE = 20;
// v20: la presidencia puede escribir a clubes concretos (destinatario «club:<id>»)
const commRoles = () => [...myRoles(), ...(hasRole('club') && S.profile?.clubId ? ['club:' + S.profile.clubId] : [])];
async function loadComms() {
  try { S.comms = await api.listComms(commRoles(), isStaff(), COMMS_PAGE); } catch (e) { console.error(e); S.comms = []; }
  S.commsMore = S.comms.length === COMMS_PAGE;
  updateBell();
}
async function loadMoreComms() {
  const last = S.comms[S.comms.length - 1];
  const more = await api.listComms(commRoles(), isStaff(), COMMS_PAGE, last ? last.fecha : null);
  S.comms = S.comms.concat(more.filter((c) => !S.comms.some((x) => x.id === c.id)));
  S.commsMore = more.length === COMMS_PAGE;
}
function updateBell() {
  const n = unreadCount();
  document.querySelectorAll('.bell-count').forEach((el) => { el.textContent = n; el.hidden = !n; });
  document.querySelectorAll('.contact-count').forEach((el) => { el.textContent = S.consCount || 0; el.hidden = !S.consCount; });
}

let APP_CTX = null;   // v24: contexto compartido (informes)
// ---------- arranque ----------
async function start() {
  setLang(S.lang);
  const ctx = { S, esc, t, href, toast, fmtDate, errMsg, fullName, ROLE_LABELS, ROLE_ONE, nombreEs, role, isStaff, isSub, hasRole, myRoles, isAdmin, isCTGNMgr, perm: (k) => !!S.profile?.permisos?.[k],
    get api() { return api; }, header: (id) => header(BY_ID[id]), openPdf, openBlob, BY_ID, bindDisc, render };
  initGestiones(ctx); initV12(ctx); initExtra(ctx); APP_CTX = ctx;   // v24
  root.innerHTML = splash();
  await initApi();
  api.onAuth(async (user) => {
    S.user = user;
    S.profile = undefined;
    S.comms = null;
    S.uById = null;
    if (!user) { S.profile = null; return render(); }
    if (!user.emailVerified) return render();
    render();
    await loadProfile();
  });
  window.addEventListener('hashchange', () => { document.querySelectorAll('.sheet-modal').forEach((m) => m.remove()); document.body.classList.remove('gv-open'); render(); });   // v17: las ventanas abiertas se cierran al cambiar de pantalla
}
const splash = () => `<div class="splash"><div class="logo-big"><img src="logo-g.png" alt="GIF-FGN"></div><p>${t('loading')}</p></div>`;

async function loadProfile() {
  try {
    S.profile = await api.getProfile(S.user.uid);
  } catch (e) { console.error(e); S.profile = null; toast(errMsg(e), 'error'); }
  render();
  if (S.profile && S.profile.consentimiento?.version === POLICY_VERSION) { loadComms(); loadContactCount(); }
}
/** v11: respuestas de la federación sin leer (icono ✉️ de las personas usuarias) */
async function loadContactCount() {
  if (role() !== 'usuario') return;
  try { S.consCount = (await api.listMyConsultas(S.user.uid)).filter((c) => c.estado === 'respondida' && !c.leida).length; } catch { S.consCount = 0; }
  updateBell();
}

// ---------- pantalla principal ----------
function render() {
  if (S.user === undefined) return;
  if (!S.user) return renderAuth();
  if (!S.user.emailVerified) return renderVerify();
  if (S.profile === undefined) { root.innerHTML = splash(); return; }
  if (!S.profile) return renderOnboarding();
  if (S.profile.consentimiento?.version !== POLICY_VERSION) return renderConsent();
  // v13: guarda la zona horaria del dispositivo (recordatorios e informes a la hora local del país donde esté)
  if (!S.tzDone) { S.tzDone = true; try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz && S.profile.tz !== tz) api.updateMyTz(S.user.uid, tz).then(() => { S.profile.tz = tz; }).catch(() => {}); } catch {} }

  const p = parseHash(location.hash);
  if (!p.lang || !p.route) {
    location.replace(href(p.route ? p.route.id : 'home', p.lang || S.lang, p.extra));
    return;
  }
  if (p.lang !== S.lang) setLang(p.lang);
  S.current = p;
  renderShell();
  renderView();
  updateBell();
  window.scrollTo(0, 0);
  setTimeout(() => mostrarAvisoApp().catch(() => {}), 900);   // v22: pantalla emergente (una vez por apertura)
}

function renderShell() {
  const { route, extra } = S.current;
  document.body.classList.add('shell');
  root.innerHTML = `
    ${DEMO ? `<div class="demo-banner">${t('demo')}</div>` : ''}
    <header class="topbar">
      <button class="icon-btn menu-btn" data-act="menu" aria-label="${t('menu')}">☰</button>
      <a class="home-btn" href="${href('home', S.lang)}" aria-label="${esc(BY_ID.home.t[S.lang])}" title="${esc(BY_ID.home.t[S.lang])}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg></a>
      <a class="brand" href="${href('home', S.lang)}"><span class="logo"><img src="logo-g.png" alt=""></span><span class="brand-txt">GIF<span>-FGN</span></span></a>
      ${role() === 'usuario' ? `<a class="bell contact-btn" href="${href('casos', S.lang)}" aria-label="${esc(BY_ID.casos.t[S.lang])}" title="${esc(BY_ID.casos.t[S.lang])}">✉️<span class="contact-count" hidden>0</span></a>` : ''}
      <a class="bell" href="${href('avisos', S.lang)}" aria-label="${t('comms')}">🔔<span class="bell-count" hidden>0</span></a>
      ${langSwitch(href(route.id, 'eu', extra), href(route.id, 'es', extra))}
    </header>
    <div class="scrim" data-act="close-menu"></div>
    <nav class="drawer" aria-label="${t('menu')}">
      <div class="drawer-head">
        ${avatarHtml(S.profile)}
        <div>
          <strong>${esc(fullName(S.profile) || S.user.email)}</strong>
          <small>${myRoles().map((r) => esc(ROLE_ONE[r][S.lang])).join(' · ')}${S.profile.club || S.profile.entidad ? ' · ' + esc(S.profile.club || S.profile.entidad) : ''}</small>
        </div>
      </div>
      <div class="drawer-body">${menuHtml(MENU)}</div>
      <div class="drawer-foot">
        <a href="${href('profile', S.lang)}">👤 ${esc(BY_ID.profile.t[S.lang])}</a>
        <a href="${href('privacy', S.lang)}">🛡️ ${t('privacyLink')}</a>
        <button class="link" data-act="logout">↩︎ ${t('logout')}</button>
      </div>
    </nav>
    <main id="view" class="view"></main>`;
}

function langSwitch(euHref, esHref) {
  return `<div class="lang-switch" role="group" aria-label="${t('language')}">
    <a href="${euHref}" data-lang="eu" class="${S.lang === 'eu' ? 'on' : ''}" lang="eu">EU</a>
    <a href="${esHref}" data-lang="es" class="${S.lang === 'es' ? 'on' : ''}" lang="es">ES</a>
  </div>`;
}

function menuHtml(nodes) {
  const cur = S.current.route;
  const isAncestor = (n) => { for (let r = cur; r; r = r.parent) if (r === n) return true; return false; };
  return nodes.filter((n) => !n.hidden && canAccess(n)).map((n) => {
    const label = esc(n.t[S.lang]);
    const tag = n.id === 'avisos' ? '<span class="bell-count" hidden>0</span>' : n.access === 'private' ? ' 🔒' : n.access === 'admin' ? ' ⚙️' : '';
    if (n.children) {
      const self = n.page ? `<a href="${href(n.id, S.lang)}" class="${n === cur ? 'active' : ''}">${label}</a>` : '';
      return `<details ${isAncestor(n) ? 'open' : ''}><summary>${label}</summary><div class="sub">${self}${menuHtml(n.children)}</div></details>`;
    }
    return `<a href="${href(n.id, S.lang)}" class="${n === cur ? 'active' : ''}">${label}${tag}</a>`;
  }).join('');
}

function header(route) {
  const crumbs = [];
  for (let r = route.parent; r; r = r.parent) crumbs.unshift(`<a href="${href(r.id, S.lang)}">${esc(r.t[S.lang])}</a>`);
  return `${crumbs.length ? `<nav class="crumbs">${crumbs.join(' › ')}</nav>` : ''}<h1>${esc(route.t[S.lang])}</h1>`;
}

// v23: accesos por casillas especiales (personas que no son personal GIF)
function permisosHome() {
  const pm = S.profile?.permisos || {}; if (isStaff() || !Object.values(pm).some(Boolean)) return '';
  const L = S.lang; const it = [];
  if (pm.arbitral) it.push([href('arbitral', L), '⚖️', L === 'es' ? 'Gestión arbitral' : 'Epaile kudeaketa']);
  if (pm.direccion) it.push([href('bajas', L, 'federacion'), '🏊', L === 'es' ? 'Dirección de competición' : 'Txapelketaren zuzendaritza']);
  if (pm.direccion || pm.arbitral) it.push([href('nat-lehiaketak', L, 'igo'), '⬆️', L === 'es' ? 'Subir resultados (LENEX)' : 'Emaitzak igo (LENEX)']);   // v27
  if (pm.planCTGN && !hasRole('ctgn') && !isCTGNMgr()) it.push([href('ctgn', L), '🗓️', L === 'es' ? 'Plan semanal del CTGN' : 'GITZeko asteko plana']);
  if (pm.redes) it.push([href('redes', L), '📱', L === 'es' ? 'Comunicación y redes' : 'Komunikazioa eta sareak']);
  if (pm.formacion) it.push([href('formacion', L, L === 'es' ? 'escolar/gestion' : 'sustapena/kudeaketa'), '🎓', L === 'es' ? 'Gestión de formación' : 'Prestakuntzaren kudeaketa']);   // v25
  if (misDisc().length && !hasRole('club') && !hasRole('tecnico')) it.push([href('seleccion', L), '🏅', L === 'es' ? 'Selección guipuzcoana' : 'Gipuzkoako selekzioa']);
  return `<div class="mi-list perm-home">${it.map(([u, i, tt]) => `<a class="card mi-row" href="${u}"><span class="mi-ic">${i}</span><span class="mi-t"><strong>${esc(tt)}</strong></span><span class="mi-go">›</span></a>`).join('')}</div>`;
}

// ---------- vistas ----------
function renderView() {
  const view = document.getElementById('view');
  const { route, extra } = S.current;
  const token = ++renderToken;
  const alive = () => token === renderToken;

  releaseWater();
  if (!canAccess(route)) { view.innerHTML = header(route) + `<div class="card notice">🔒 ${t('noAccess')}</div>`; return; }

  switch (route.id) {
    case 'home': return viewHome(view, alive);
    case 'avisos': return extra ? viewCommDetail(view, alive, extra) : viewComms(view, alive);
    case 'intranet': return viewIntranetV11(view, alive, extra, { html: sendCommForm(), bind: (v) => bindSendComm(v.querySelector('#send-form')) });
    case 'consultas': return viewConsultas(view, alive, extra);
    case 'liquidaciones': return viewLiquidaciones(view, alive, extra);
    case 'nat-records': return viewRecords(view, alive, { lang: S.lang, api, esc, header: () => header(BY_ID['nat-records']), state: (S.rec ||= {}) });
    case 'nat-circulares': return viewCirculares(view, alive, { lang: S.lang, api, esc, header: () => header(BY_ID['nat-circulares']), state: (S.circ ||= {}), openPdf });
    case 'admin': return viewAdmin(view, alive);
    case 'profile': return viewProfile(view);
    case 'nat-calendario': return viewCalendar(view, alive, calCtx());
    case 'ctgn': return viewCTGN(view, alive, extra);
    case 'casos': return viewCasos(view, alive, extra);
    case 'cesiones': return viewCesiones(view, alive, extra);
    case 'sedes': return viewSedes(view, alive, extra);   // v21
    case 'avisos-app': return viewAvisosApp(view, alive, extra);   // v22
    case 'arbitral': return viewArbitral(view, alive, extra);   // v23
    case 'bajas': return viewBajas(view, alive, extra);         // v23
    case 'redes': return viewRedes(view, alive, extra);         // v23
    case 'informes': return viewInformes(view, alive, extra, APP_CTX);   // v24
    case 'seleccion': return viewSeleccion(view, alive, extra);       // v24
    case 'valoraciones': return viewValoraciones(view, alive, extra); // v24
    case 'formacion': return viewFormacion(view, alive, extra);       // v25
    case 'nat-lehiaketak': return viewLehiaketak(view, alive, extra); // v26
    case 'promesas': return viewPromesas(view, alive, extra);   // v21
    case 'wp-calendario': return viewWaterpolo(view, alive, 'cal');
    case 'wp-resultados': return viewWaterpolo(view, alive, 'res');
    case 'nat-resultados': return viewDirecto(view, alive);
    case 'directos': return viewDirectosAdmin(view, alive);
    case 'privacy': view.innerHTML = header(route) + `<div class="prose card">${POLICY[S.lang]}</div>`; return;
    default: return route.children && !route.page ? viewGroup(view, route) : viewPage(view, alive, route);
  }
}

function commCards(list) {
  if (!list.length) return `<p class="muted">${t('noComms')}</p>`;
  const read = readSet(); const L = S.lang;
  return list.map((c) => `
    <a class="card comm-card ${read.has(c.id) ? '' : 'unread'}" href="${href('avisos', L, c.id)}">
      <small>${fmtDate(c.fecha)}${read.has(c.id) ? '' : ` · <b class="new">${t('newBadge')}</b>`}</small>
      <strong>${esc(c['titulo_' + L])}</strong>
      ${isStaff() ? `<small class="aud">${t('sentTo')}: ${audienceText(c.destinatarios)}</small>` : ''}
    </a>`).join('');
}
/** v16: a quién envía el presidente/a */
function organosTxt(c) {
  const N = { asamblea: { eu: 'Batzar Nagusia', es: 'Asamblea General' }, junta: { eu: 'Zuzendaritza Batzordea', es: 'Junta Directiva' }, clubes: { eu: 'Klubak', es: 'Clubes' } };
  // v20: clubes concretos (nombres guardados en la comunicación)
  const o = (c.organos || []).map((k) => (k === 'clubes' && (c.clubesNom || []).length ? c.clubesNom.join(', ') : N[k]?.[S.lang] || ROLE_LABELS[k]?.[S.lang] || k));
  return (S.lang === 'es' ? 'Presidencia · ' : 'Lehendakaritza · ') + o.join(', ');
}
function audienceText(list = []) {
  const a = list.filter((r) => r !== 'admin' && ROLE_LABELS[r]);
  if (AUDIENCES.every((r) => a.includes(r))) return t('everyone');
  if (COLLECTIVES.every((r) => a.includes(r)) && a.length === COLLECTIVES.length) return t('allCollectives');
  return a.map((r) => ROLE_LABELS[r][S.lang]).join(', ');
}
async function withComms(alive, fn) {
  if (!S.comms) await loadComms();
  if (alive()) fn(S.comms);
}

const calCtx = () => ({ lang: S.lang, t, esc, api, header: () => header(BY_ID['nat-calendario']), state: (S.cal ||= {}), toast, lkHref: (id) => href('nat-lehiaketak', S.lang, id) });   // v27.10: enlace a Competiciones

// Iconos de la pantalla de inicio (v8): 4 disciplinas + Federación + Podcast, con agua en movimiento
const DISCIPLINES = [
  // v20: ilustraciones nuevas (agua: línea de superficie en % de la altura)
  { id: 'natacion', img: 'disc-natacion.webp?v=20', surf: 62 }, { id: 'waterpolo', img: 'disc-waterpolo.webp?v=20', surf: 62 },
  { id: 'artistica', img: 'disc-artistica.webp?v=20', surf: 88 }, { id: 'salvamento', img: 'disc-salvamento.webp?v=20', surf: 78 },
];
const EXTRA_TILES = [
  { id: 'federacion', img: 'disc-federacion.webp', surf: 0, k: 0.45 },
  { id: 'aquatics', img: 'disc-podcast.webp', surf: 0, k: 0.45, label: { eu: 'Podcasta', es: 'Podcast' } },
];
const tile = (d) => `<a class="disc wtile" href="${href(d.id, S.lang)}" data-disc data-surf="${d.surf}" data-k="${d.k || 1}">
  <div class="wpic"><img src="${d.img}" alt="" width="480" height="480"><canvas aria-hidden="true"></canvas></div>
  <span>${esc(d.label ? d.label[S.lang] : BY_ID[d.id].t[S.lang])}</span></a>`;
const discGrid = (withExtra, roleTiles = []) => `<nav class="disc-grid${withExtra ? ' six' : ''}" aria-label="${esc(BY_ID.disciplinas.t[S.lang])}">${roleTiles.map(roleTileHtml).join('')}${DISCIPLINES.map(tile).join('')}${withExtra ? EXTRA_TILES.map(tile).join('') : ''}</nav>`;

// v27.1: las imágenes de las disciplinas a veces salían con la X de imagen rota (fallo puntual de red).
// Igual que las tarjetas de rol: no se muestran hasta cargar, hasta 4 intentos y, al volver la red, otra vez.
function fillDiscTiles(container) {
  const imgs = [...container.querySelectorAll('[data-disc] .wpic img')];
  return Promise.all(imgs.map((img) => new Promise((res) => {
    const base = img.getAttribute('src').split('&r=')[0]; let tries = 0;
    const ok = () => img.complete && img.naturalWidth > 0;
    if (ok()) return res();
    img.style.visibility = 'hidden';
    img.onload = () => { if (!img.naturalWidth) return img.onerror(); img.style.visibility = ''; res(); };
    img.onerror = () => {
      const sep = base.includes('?') ? '&' : '?';
      if (++tries < 4) setTimeout(() => { img.src = base + sep + 'r=' + tries; }, [0, 500, 1500, 4000][tries]);
      else { res(); addEventListener('online', () => { tries = 2; img.src = base + sep + 'r=on' + Date.now(); }, { once: true }); }
    };
    if (img.complete) img.onerror();   // ya había fallado antes de poner los manejadores
  })));
}
function bindDisc(container, intro) {
  const items = [...container.querySelectorAll('[data-disc]')];
  items.forEach((el) => {
    bindWater(el);
    el.addEventListener('mouseenter', () => el.setPlay(true));
    el.addEventListener('mouseleave', () => el.setPlay(false));
    el.addEventListener('pointerdown', () => el.playFor(2400));
    // En pantallas táctiles: se ve un instante el agua antes de entrar
    el.addEventListener('click', (e) => {
      if (matchMedia('(hover: none)').matches && !el.dataset.go) {
        e.preventDefault(); el.dataset.go = '1'; el.playFor(1200);
        setTimeout(() => { location.hash = el.getAttribute('href'); }, 650);
      }
    });
  });
  if (intro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach((el, i) => setTimeout(() => el.playFor(1600), 300 + i * 260));
  }
  // v12: el agua se mueve cuando la tarjeta aparece en pantalla al hacer scroll
  if ('IntersectionObserver' in window) {
    S.discIO?.disconnect();
    S.discIO = new IntersectionObserver((es) => es.forEach((en) => {
      if (en.isIntersecting && !en.target._seen) { en.target._seen = 1; if (!intro) en.target.playFor(1500); }
      else if (!en.isIntersecting) en.target._seen = 0;
    }), { threshold: 0.6 });
    items.forEach((el) => { el._seen = intro ? 1 : 0; S.discIO.observe(el); });
  }
}

function viewHome(view, alive) {
  const name = (S.profile.nombre || S.user.displayName || '').split(' ')[0];
  view.innerHTML = `
    <section class="hero">
      <p class="eyebrow">${t('appName')}</p>
      <h1>${t('hello')}${name ? ', ' + esc(name) : ''} 👋</h1>
    </section>
    ${pushBannerHtml(isIOS(), isStandalone())}
    ${discGrid(true, homeRoles(S.profile))}
    <div id="admin-alert"></div><div id="val-card"></div>${permisosHome()}
    <section>
      <h2>${t('latestComms')}</h2>
      <div id="home-comms"><p class="muted">${t('loading')}</p></div>
      <a class="more" href="${href('avisos', S.lang)}">${t('allComms')} ›</a>
    </section>`;
  Promise.all([fillRoleTiles(view), fillDiscTiles(view)]).then(() => { if (alive()) bindDisc(view, !S.introPlayed); S.introPlayed = true; });   // v27.1
  withComms(alive, (list) => { document.getElementById('home-comms').innerHTML = commCards(list.slice(0, 3)); });
  tarjetaValorar(document.getElementById('val-card'));   // v24: «Valora la sede» tras cada competición
  if (isAdmin() || isSub()) api.countPending().then((n) => {
    if (n && alive()) document.getElementById('admin-alert').innerHTML =
      `<a class="card admin-alert" href="${href('admin', S.lang)}">⏳ <strong>${n}</strong> ${n === 1 ? t('pendingOne') : t('pendingReq').toLowerCase()}<span>›</span></a>`;
  }).catch(() => {});
}

function viewComms(view, alive) {
  view.innerHTML = header(BY_ID.avisos) +
    (isStaff() ? `<button class="btn secondary" data-act="go-send">✉️ ${t('sendComm')}</button>` : '') +
    `<div id="comms"><p class="muted">${t('loading')}</p></div>`;
  const draw = () => {
    const box = document.getElementById('comms'); if (!box) return;
    box.innerHTML = commCards(S.comms) + (S.commsMore ? `<button class="btn secondary" data-act="more-comms">${t('moreComms')}</button>` : '');
  };
  withComms(alive, draw);
  S.drawComms = draw;
}

async function viewCommDetail(view, alive, id) {
  view.innerHTML = `<p class="muted">${t('loading')}</p>`;
  try {
    const c = (S.comms || []).find((x) => x.id === id) || await api.getComm(id);
    if (!alive()) return;
    if (!c) { view.innerHTML = `<div class="card notice">${t('notFound')}</div>`; return; }
    markRead(id); updateBell();
    const L = S.lang; const link = safeUrl(c.enlace);
    view.innerHTML = `
      <a class="back" href="${href('avisos', L)}">‹ ${t('back')}</a>
      <article class="article card">
        <small>${fmtDate(c.fecha)}</small>
        <h1>${esc(c['titulo_' + L])}</h1>
        ${c.presidencia ? `<p class="fine pres-tag">🏛️ ${esc(organosTxt(c))}</p>` : ''}
        <div class="prose">${md(c['texto_' + L])}</div>
        ${galeria((c.adjuntos || []).filter((a) => isMedia(a.mime)), { key: 'c' })}
        ${(c.adjuntos || []).some((a) => !isMedia(a.mime)) ? `<div class="att-list">${c.adjuntos.map((a, i) => (isMedia(a.mime) ? '' : `<button class="btn small secondary" data-catt="${i}">${fileIcon(a.mime)} ${esc(a.nombre.slice(0, 40))}</button>`)).join('')}</div>` : ''}
        ${link ? enlaceCom(link, L) : ''}
        ${isStaff() ? `<p class="aud">${t('sentTo')}: ${audienceText(c.destinatarios)}</p>
          <p class="aud">${c.notificado ? `✅ ${t('notifiedDone')}${c.enviados ? ` (✉️ ${c.enviados.correo || 0} · 📱 ${c.enviados.push || 0})` : ''}` : (c.avisarEmail || c.avisarPush) ? `⏳ ${t('notifiedPending')}` : ''}</p>
          <button class="btn small danger" data-act="del-comm" data-id="${esc(c.id)}">${t('delete')}</button>` : ''}
      </article>`;
    view.querySelectorAll('[data-catt]').forEach((b) => { b.onclick = () => { const a = c.adjuntos[+b.dataset.catt]; openPrivate(a.id, { col: 'comunicaciones', id: c.id }, a.nombre); }; });
    bindGaleria(view, (c.adjuntos || []).filter((a) => isMedia(a.mime)), { col: 'comunicaciones', id: c.id }, { key: 'c' });   // v18
  } catch (e) { if (alive()) view.innerHTML = `<div class="card notice">${errMsg(e)}</div>`; }
}

// Icono de cada subsección (por el final de su id)
const SECTION_OF = { calendario: 'calendario', circulares: 'circulares', records: 'records', resultados: 'resultados', liga: 'records', lehiaketak: 'lehiaketak' };   // v27.6/27.7: icono de Competiciones
function sectionIcon(id) {
  const key = Object.keys(SECTION_OF).find((k) => id.endsWith(k));
  return SECTION_ICONS[key ? SECTION_OF[key] : 'generic'];
}

function viewGroup(view, route) {
  const kids = route.children.filter((c) => !c.hidden && canAccess(c));
  if (route.id === 'disciplinas') {
    const rest = kids.filter((c) => !DISCIPLINES.some((d) => d.id === c.id));
    view.innerHTML = header(route) + discGrid(false) + `<div class="list" style="margin-top:1rem">${rest.map((c) =>
      `<a class="card row" href="${href(c.id, S.lang)}"><span>${esc(c.t[S.lang])}</span><span>›</span></a>`).join('')}</div>`;
    fillDiscTiles(view).then(() => { if (view.isConnected) bindDisc(view, false); });   // v27.1
    return;
  }
  // Dentro de cada disciplina: "ventanas" con iconos
  if (route.parent?.id === 'disciplinas') {
    view.innerHTML = header(route) + `<nav class="sec-grid">${kids.map((c) =>
      `<a class="sec" href="${href(c.id, S.lang)}">${sectionIcon(c.id)}<span>${esc(c.t[S.lang])}</span></a>`).join('')}</nav>`;
    return;
  }
  view.innerHTML = header(route) + `<div class="list">${kids.map((c) =>
    `<a class="card row" href="${href(c.id, S.lang)}"><span>${esc(c.t[S.lang])}</span><span>›</span></a>`).join('')}</div>`;
}

/** Página con contenido editable (por personal GIF y administración) */
async function viewPage(view, alive, route, intro = '') {
  const rich = richContent(route.id, S.lang, { hrefDenuncias: href('denuncias', S.lang) });
  if (rich) intro += `<div class="rich rich-${route.id}">${rich}</div>`;
  view.innerHTML = header(route) + intro + `<div id="page-body"><p class="muted">${t('loading')}</p></div><div id="page-extra"></div>`;
  let data = null;
  try { data = await api.getPage(route.id); } catch (e) { console.error(e); }
  if (!alive()) return;
  data = data || PAGES[route.id] || null;
  const body = view.querySelector('#page-body');
  const show = () => {
    const c = data?.[S.lang];
    const has = c && (c.texto || c.enlaces);
    body.innerHTML = (has ? `<div class="prose">${md(c.texto)}</div>${linksHtml(c.enlaces)}` : rich ? '' : `<div class="card soon-box"><p class="big-ic">⏳</p><p><strong>${t('soonContent')}</strong></p></div>`) +
      (isStaff() ? `<button class="btn small secondary edit-btn" data-act="edit-page">✏️ ${t('edit')}</button>` : '');
  };
  show();
  body.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act=edit-page]')) return;
    e.stopPropagation();
    const v = (l, k) => esc(data?.[l]?.[k] || '');
    body.innerHTML = `
      <form class="card form" id="page-form">
        <h3>✏️ ${t('editing')}</h3>
        <p class="fine">${t('formatHelp')}</p>
        <div class="two">
          <fieldset><legend>Euskara</legend>
            <label>${t('text')}<textarea name="eu_texto" rows="10">${v('eu', 'texto')}</textarea></label>
            <label>${t('links')}<textarea name="eu_enlaces" rows="4">${v('eu', 'enlaces')}</textarea></label>
          </fieldset>
          <fieldset><legend>Castellano</legend>
            <label>${t('text')}<textarea name="es_texto" rows="10">${v('es', 'texto')}</textarea></label>
            <label>${t('links')}<textarea name="es_enlaces" rows="4">${v('es', 'enlaces')}</textarea></label>
          </fieldset>
        </div>
        <div class="actions"><button class="btn">${t('save')}</button><button type="button" class="btn secondary" data-cancel>${t('cancel')}</button></div>
      </form>`;
    const form = body.querySelector('#page-form');
    form.querySelector('[data-cancel]').onclick = show;
    const ss = saveState(form, form.querySelector('.actions .btn'));
    form.onsubmit = async (ev) => {
      ev.preventDefault(); ss.saving();
      const f = new FormData(form);
      const nd = { eu: { texto: f.get('eu_texto'), enlaces: f.get('eu_enlaces') }, es: { texto: f.get('es_texto'), enlaces: f.get('es_enlaces') } };
      try {
        // v14: si solo se escribe en un idioma, se traduce al otro automáticamente
        const tmp = { eu: nd.eu.texto, es: nd.es.texto, leu: nd.eu.enlaces, les: nd.es.enlaces };
        await traducirPares(api, tmp, [['eu', 'es']]);
        nd.eu.texto = tmp.eu; nd.es.texto = tmp.es;
        if (!nd.eu.enlaces && nd.es.enlaces) nd.eu.enlaces = nd.es.enlaces; if (!nd.es.enlaces && nd.eu.enlaces) nd.es.enlaces = nd.eu.enlaces; await api.savePage(route.id, nd, S.user.uid); data = nd; ss.saved(); toast(t('saved'), 'ok'); show(); }
      catch (err) { ss.failed(); toast(errMsg(err), 'error'); }
    };
  });
}

function sendCommForm() {
  return `
    <section class="card form" id="send">
      <h2>✉️ ${t('sendComm')}</h2>
      <form id="send-form">
        <fieldset class="aud-pick"><legend>${t('to')}</legend>
          <div class="chips">
            <button type="button" class="chip" data-pick="all">${t('everyone')}</button>
            <button type="button" class="chip" data-pick="col">${t('allCollectives')}</button>
          </div>
          ${AUDIENCES.map((r) => `<label class="check"><input type="checkbox" name="aud" value="${r}"> ${esc(ROLE_LABELS[r][S.lang])}</label>`).join('')}
        </fieldset>
        <div class="two">
          <label>${t('titleEu')}<input name="titulo_eu" maxlength="140"></label>
          <label>${t('titleEs')}<input name="titulo_es" maxlength="140"></label>
        </div>
        <div class="two">
          <label>${t('textEu')}<textarea name="texto_eu" rows="5"></textarea></label>
          <label>${t('textEs')}<textarea name="texto_es" rows="5"></textarea></label>
        </div>
        <label>${t('linkOpt')}<input name="enlace" type="url" placeholder="https://…"></label>
        <label>${S.lang === 'es' ? 'Tema' : 'Gaia'}<select name="tema"><option value="general">${S.lang === 'es' ? 'General (llega a todo el mundo)' : 'Orokorra (guztiei iristen zaie)'}</option>${TEMAS.map((x) => `<option value="${x.id}">${esc(x[S.lang])}</option>`).join('')}</select>
          <small class="fine">${S.lang === 'es' ? 'Con un tema, lo enviado a todo el mundo solo llega a quien tenga ese tema marcado. Lo enviado solo a colectivos llega siempre.' : 'Gai batekin, guztiei bidalitakoa gai hori markatuta duenari bakarrik iristen zaio. Kolektiboei bakarrik bidalitakoa beti iristen da.'}</small></label>
        <fieldset><legend>${t('notifyBy')}</legend>
          <label class="check"><input type="checkbox" name="avisarEmail" checked> ✉️ ${t('notifyEmail')}</label>
          <label class="check"><input type="checkbox" name="avisarPush" checked> 📱 ${t('notifyPush')}</label>
        </fieldset>
        <button class="btn">${t('send')}</button>
      </form>
    </section>`;
}
function bindSendComm(form) {
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    const set = b.dataset.pick === 'all' ? AUDIENCES : COLLECTIVES;
    form.querySelectorAll('[name=aud]').forEach((cb) => { cb.checked = set.includes(cb.value); });
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const aud = f.getAll('aud');
    const d = { titulo_eu: f.get('titulo_eu').trim(), titulo_es: f.get('titulo_es').trim(),
      texto_eu: f.get('texto_eu').trim(), texto_es: f.get('texto_es').trim(), enlace: safeUrl(f.get('enlace')) || '' };
    if (!aud.length) return toast(t('pickAudience'), 'error');
    // v14: basta con un idioma; el otro se rellena con una traducción automática literal
    if (!(d.titulo_eu || d.titulo_es) || !(d.texto_eu || d.texto_es)) return toast(t('bothLangs'), 'error');
    const btn = form.querySelector('button.btn'); btn.disabled = true;
    try {
      const tr = await traducirPares(api, d, [['titulo_eu', 'titulo_es'], ['texto_eu', 'texto_es']]);
      if (tr.traducidos) toast(S.lang === 'es' ? 'Traducido automáticamente al otro idioma' : 'Beste hizkuntzara automatikoki itzulita');
      await api.addComm({ ...d, tema: f.get('tema') || 'general', destinatarios: [...aud, 'admin'], avisarEmail: !!f.get('avisarEmail'), avisarPush: !!f.get('avisarPush') }, S.user.uid);
      toast(t('sent'), 'ok'); form.reset(); await loadComms();
    } catch (err) { toast(errMsg(err), 'error'); }
    btn.disabled = false;
  });
}

// ---------- foto de perfil ----------
const AVATAR_EMOJIS = ['🏊', '🤽', '🌊', '💧', '🐬', '🐟', '🐢', '🦈', '🐙', '🦭', '⭐', '🏅', '🥇', '🏆', '⏱️', '💙'];
function avatarHtml(p, cls = '') {
  const f = p?.foto || '';
  if (f.startsWith('emoji:')) return `<div class="avatar emoji ${cls}">${esc(f.slice(6))}</div>`;
  if (/^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(f)) return `<div class="avatar ${cls}"><img src="${esc(f)}" alt=""></div>`;
  return `<div class="avatar ${cls}">${esc((p?.nombre || p?.email || '?')[0].toUpperCase())}</div>`;
}
/** Reduce la foto elegida a un cuadrado de 192 px (unos 15-25 KB) */
function fileToAvatar(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 192; const c = document.createElement('canvas'); c.width = c.height = size;
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
}
async function savePhoto(foto) {
  try { await api.updateMyPhoto(S.user.uid, foto); S.profile.foto = foto; toast(t('saved'), 'ok'); render(); }
  catch (e) { toast(errMsg(e), 'error'); }
}

// ---------- avisos (correo y notificaciones) ----------
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function avisosHtml() {
  const a = S.profile.avisos || {};
  const here = api.pushHere();
  const iosBlock = isIOS() && !isStandalone();
  // v23 (ítem 86): correo también para las personas usuarias (apagado por defecto) + temas
  const mailOn = canPrivate() ? a.email !== false : a.email === true;
  const off = a.temasOff || [];
  const L = S.lang;
  const mail = `<label class="check"><input type="checkbox" id="av-email" ${mailOn ? 'checked' : ''}> ${t('avEmail')}</label>
    <p class="fine">${canPrivate() ? t('avEmailHelp') : (L === 'es' ? 'Además de al móvil, puedes recibir los avisos en el correo de tu perfil.' : 'Mugikorrean ez ezik, zure profileko helbidean ere jaso ditzakezu abisuak.')}</p>`;
  const temas = `<div class="temas-box"><div class="temas-h"><strong>${L === 'es' ? 'Temas' : 'Gaiak'}</strong><button type="button" class="link-btn" id="tm-all">${off.length ? (L === 'es' ? 'Marcar todos' : 'Denak markatu') : (L === 'es' ? 'Quitar todos' : 'Denak kendu')}</button></div>
    <p class="fine">${L === 'es' ? 'Marca de qué quieres recibir avisos (móvil y correo).' : 'Markatu zeri buruzko abisuak jaso nahi dituzun (mugikorra eta posta).'}</p>
    ${TEMAS.map((x) => `<label class="check"><input type="checkbox" data-tema="${x.id}" ${off.includes(x.id) ? '' : 'checked'}> ${esc(x[L])}</label>`).join('')}
    <p class="fine temas-siempre">${L === 'es' ? 'Te llegan siempre: las comunicaciones «General» y lo de tus roles' : 'Beti iristen zaizkizu: komunikazio «Orokorrak» eta zure rolei dagokiena'}${canPrivate() ? ': <b>' + esc(myRoles().filter((r) => r !== 'usuario').map((r) => ROLE_LABELS[r]?.[L] || r).join(' · ')) + '</b>' : ''}.</p></div>`;
  return `${mail}
    <div class="push-box">
      <p><strong>📱 ${t('avPush')}</strong><br><span class="${here ? 'ok-note' : 'muted'}">${here ? t('avPushOn') : t('avPushOff')}</span></p>
      ${iosBlock ? `<p class="notice card">${t('avIOS')}</p>`
        : `<button class="btn ${here ? 'secondary' : ''}" data-act="${here ? 'push-off' : 'push-on'}">${here ? t('avPushDisable') : t('avPushEnable')}</button>`}
    </div>${temas}`;
}

// ---------- solicitud de acceso a la Intranet ----------
const phoneOk = (p) => /^\+?[0-9 ]+$/.test(p) && p.replace(/\D/g, '').length >= 9 && p.replace(/\D/g, '').length <= 15;
const fullName = (u) => [u.nombre, u.apellidos].filter(Boolean).join(' ');

function requestFields() { return requestFieldsV12(); }
function readRequest(f) { return readRequestV12(f); }
function requestStatusHtml() {
  const sol = S.profile.solicitud;
  if (sol?.estado === 'pendiente') return `<p class="notice card">⏳ ${t('requestPending')}: <strong>${solRoles(sol).map((r) => esc(ROLE_ONE[r][S.lang])).join(', ')}</strong>${sol.club || sol.entidad ? ' · ' + esc(sol.club || sol.entidad) : ''} (${fmtDate(sol.fecha)})</p>`;
  // v15: quien ya tiene un rol puede pedir otros más
  return `${canPrivate() ? `<p class="ok-note">✅ ${t('hasIntranet')} ${S.lang === 'es' ? 'Si necesitas otro, pídelo aquí:' : 'Beste bat behar baduzu, eskatu hemen:'}</p>` : ''}${sol?.estado === 'rechazada' ? `<p class="notice card">${t('requestRejected')}</p>` : ''}
    <form id="request-form" class="form">${requestFields()}<button class="btn secondary">${t('requestSend')}</button></form>`;
}

// ---------- perfil y derechos de protección de datos ----------
function viewProfile(view) {
  const P = S.profile; const U = S.user; const sol = P.solicitud;
  const rows = [
    [t('name'), P.nombre || '—'], [t('surname'), P.apellidos || '—'], [t('email'), U.email], [t('phone'), P.telefono || '—'],
    [t('role'), myRoles().map((r) => ROLE_ONE[r][S.lang]).join(', ')], [t('entity'), P.club || P.entidad || '—'],
    [t('requestStatus'), sol ? `${solRoles(sol).map((r) => ROLE_ONE[r]?.[S.lang] || r).join(', ')} · ${t('st_' + sol.estado)}` : '—'],
    [t('language'), P.idioma === 'es' ? 'Castellano' : 'Euskara'], [t('provider'), U.provider === 'google' ? 'Google' : t('email')],
    [t('photoTitle'), P.foto ? (P.foto.startsWith('emoji:') ? P.foto.slice(6) : t('photoYes')) : '—'],
    [t('avTitle'), [canPrivate() && P.avisos?.email !== false ? t('avEmailShort') : '', (P.tokens || []).length ? `${t('avPushShort')} (${(P.tokens || []).length})` : ''].filter(Boolean).join(' · ') || '—'],
    [t('accountCreated'), fmtDate(U.created)], [t('consentOn'), fmtDate(P.consentimiento?.fecha) + ` (v. ${P.consentimiento?.version})`],
  ];
  view.innerHTML = header(BY_ID.profile) + `
    <div class="profile-cols">
      <div>
        <section class="card photo-card">
          <h2>📷 ${t('photoTitle')}</h2>
          <div class="photo-row">${avatarHtml(P, 'big')}
            <div class="photo-actions">
              <label class="btn small secondary file-btn">🖼️ ${t('photoUpload')}<input type="file" accept="image/*" id="photo-file" hidden></label>
              <button class="btn small secondary" data-act="photo-emoji">😀 ${t('photoIcon')}</button>
              ${U.photoURL ? `<button class="btn small secondary" data-act="photo-google">G ${t('photoGoogle')}</button>` : ''}
              ${P.foto ? `<button class="link" data-act="photo-remove">✕ ${t('photoRemove')}</button>` : ''}
            </div>
          </div>
          <div class="emoji-grid" id="emoji-grid" hidden>${AVATAR_EMOJIS.map((e) => `<button data-act="photo-set" data-emoji="${e}">${e}</button>`).join('')}</div>
          <p class="fine">${t('photoHelp')}</p>
        </section>
        <form class="card form" id="profile-form">
          <h2>👤 ${t('profileData')}</h2>
          <label>${t('name')}<input name="nombre" value="${esc(P.nombre || '')}" maxlength="60" required autocomplete="given-name"></label>
          <label>${t('surname')}<input name="apellidos" value="${esc(P.apellidos || '')}" maxlength="80" required autocomplete="family-name"></label>
          <label>${t('email')}<input value="${esc(U.email)}" disabled></label>
          <label>${t('phone')}<input name="telefono" type="tel" value="${esc(P.telefono || '')}" maxlength="20" required autocomplete="tel"></label>
          <label>${t('language')}
            <select name="idioma">
              <option value="eu" ${P.idioma !== 'es' ? 'selected' : ''}>Euskara</option>
              <option value="es" ${P.idioma === 'es' ? 'selected' : ''}>Castellano</option>
            </select></label>
          <button class="btn">${t('save')}</button>
          <button type="button" class="btn secondary" data-act="logout">${t('logout')}</button>
        </form>
        <section class="card" id="avisos-card"><h2>🔔 ${t('avTitle')}</h2>${avisosHtml()}</section>
        <section class="card"><h2>🔒 ${S.lang === 'es' ? 'Roles' : 'Rolak'}</h2>${requestStatusHtml()}</section>
      </div>
      <section class="card">
        <h2>🛡️ ${t('whatStored')}</h2>
        <dl class="data">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <h3>✅ ${t('whatUses')}</h3>
        <ul>${ACCESS.uses.map((x) => `<li>${esc(x[S.lang])}</li>`).join('')}</ul>
        <h3>🚫 ${t('whatNot')}</h3>
        <p class="pills">${ACCESS.notUsed.map((x) => `<span>${esc(x[S.lang])}</span>`).join('')}</p>
        <a href="${href('privacy', S.lang)}">${t('readPolicy')} ›</a>
        <button class="btn secondary" data-act="download">⬇️ ${t('download')}</button>
        <details class="danger-zone">
          <summary>🗑️ ${t('deleteAccount')}</summary>
          <p>${t('deleteWarn')}</p>
          ${U.provider === 'password' ? `<label>${t('deleteReauth')}<input type="password" id="del-pass" autocomplete="current-password"></label>` : ''}
          <button class="btn danger" data-act="delete-account">${t('deleteConfirm')}</button>
        </details>
      </section>
    </div>`;
  const pss = saveState(view.querySelector('#profile-form'), view.querySelector('#profile-form > button.btn'));
  view.querySelector('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = { nombre: f.get('nombre').trim(), apellidos: f.get('apellidos').trim(), telefono: f.get('telefono').trim(), idioma: f.get('idioma') };
    if (!phoneOk(data.telefono)) return toast(t('phoneInvalid'), 'error');
    pss.saving();
    try {
      await api.updateMyProfile(U.uid, data);
      Object.assign(S.profile, data); pss.saved();
      toast(t('saved'), 'ok');
      if (data.idioma !== S.lang) location.hash = href('profile', data.idioma); else render();
    } catch (err) { pss.failed(); toast(errMsg(err), 'error'); }
  });
  view.querySelector('#photo-file').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { await savePhoto(await fileToAvatar(file)); } catch { toast(t('photoError'), 'error'); }
  });
  view.querySelector('#av-email')?.addEventListener('change', async (e) => {
    const avisos = { ...(S.profile.avisos || {}), email: e.target.checked };
    try { await api.updateMyAvisos(U.uid, avisos); S.profile.avisos = avisos; toast(t('saved'), 'ok'); }
    catch (err) { e.target.checked = !e.target.checked; toast(errMsg(err), 'error'); }
  });
  // v23 (ítem 86): temas
  const saveTemas = async (temasOff) => {
    const avisos = { ...(S.profile.avisos || {}), temasOff };
    try { await api.updateMyAvisos(U.uid, avisos); S.profile.avisos = avisos; toast(t('saved'), 'ok'); } catch (err) { toast(errMsg(err), 'error'); }
    view.querySelectorAll('[data-tema]').forEach((cb) => { cb.checked = !temasOff.includes(cb.dataset.tema); });
    const all = view.querySelector('#tm-all'); if (all) all.textContent = temasOff.length ? (S.lang === 'es' ? 'Marcar todos' : 'Denak markatu') : (S.lang === 'es' ? 'Quitar todos' : 'Denak kendu');
  };
  const bindTemas = () => {
    view.querySelectorAll('[data-tema]').forEach((cb) => { cb.onchange = () => saveTemas(TEMAS.map((x) => x.id).filter((id) => !view.querySelector(`[data-tema="${id}"]`).checked)); });
    const all = view.querySelector('#tm-all'); if (all) all.onclick = () => saveTemas((S.profile.avisos?.temasOff || []).length ? [] : TEMAS.map((x) => x.id));
  };
  bindTemas();
  const rqf = view.querySelector('#request-form'); if (rqf) bindRequestFields(rqf);
  view.querySelector('#request-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    let sol; try { sol = readRequest(new FormData(e.target)); } catch (err) { return toast(err.message, 'error'); }
    if (!sol) return toast(t('requestPick'), 'error');
    try {
      await api.requestIntranet(U.uid, sol);
      S.profile.solicitud = { ...sol, fecha: Date.now() };
      toast(t('requestSent'), 'ok'); render();
    } catch (err) { toast(errMsg(err), 'error'); }
  });
}

function downloadMyData() {
  const P = S.profile; const U = S.user;
  const iso = (v) => (v ? new Date(v).toISOString() : null);
  const data = {
    exportado: new Date().toISOString(),
    responsable: 'Gipuzkoako Igeriketa Federazioa / Federación Gipuzkoana de Natación (GIF-FGN)',
    cuenta: { uid: U.uid, email: U.email, forma_de_acceso: U.provider, alta: U.created, ultimo_acceso: U.lastLogin },
    perfil: { nombre: P.nombre, apellidos: P.apellidos, telefono: P.telefono, roles: myRoles(), club: P.club || null, entidad: P.entidad, idioma: P.idioma, foto: P.foto || null, sexo: P.sexo || null },
    avisos: { correo: canPrivate() && P.avisos?.email !== false, notificaciones: !!P.avisos?.push, dispositivos_registrados: (P.tokens || []).length },
    solicitud_intranet: P.solicitud ? { ...P.solicitud, fecha: iso(P.solicitud.fecha) } : null,
    datos_de_pago_guardados: P.datosPago || null,
    consentimiento: { version: P.consentimiento?.version, fecha: iso(P.consentimiento?.fecha) },
    en_este_dispositivo: { idioma: store.get('gif-lang'), comunicaciones_leidas: [...readSet()] },
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'mis-datos-gif.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- visor de documentos (Google Drive) ----------
function openPdf(id, title) {
  document.querySelector('.pdf-overlay')?.remove();
  const L = S.lang;
  const box = document.createElement('div');
  box.className = 'pdf-overlay';
  box.innerHTML = `<div class="pdf-bar"><strong>${esc(title || '')}</strong>
      <a class="btn small secondary" href="${driveDownload(id)}" target="_blank" rel="noopener">⬇ ${L === 'eu' ? 'Deskargatu' : 'Descargar'}</a>
      <a class="btn small secondary" href="${driveOpen(id)}" target="_blank" rel="noopener">↗</a>
      <button class="icon-btn" data-act="close-pdf" aria-label="${t('close')}">✕</button></div>
    <iframe src="${driveView(id)}" title="${esc(title || '')}"></iframe>`;
  root.appendChild(box);
}

/** v11: visor de un archivo privado descargado (PDF, imagen, audio o vídeo) */
// v20.1 (seguridad): solo se muestran dentro de la app imágenes, vídeo, audio y PDF; el resto (HTML, SVG…) solo se descarga,
// y nunca con un tipo que el navegador pueda ejecutar dentro de la app.
function openBlob(blob, title) {
  document.querySelector('.pdf-overlay')?.remove();
  const ty = String(blob.type || '').toLowerCase();
  const kind = /^image\/(png|jpeg|gif|webp)$/.test(ty) ? 'img' : /^video\//.test(ty) ? 'video' : /^audio\//.test(ty) ? 'audio' : ty === 'application/pdf' ? 'pdf' : '';
  const safe = kind ? blob : new Blob([blob], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(safe);
  const inner = kind === 'img' ? `<div class="blob-view"><img src="${url}" alt=""></div>`
    : kind === 'video' ? `<div class="blob-view"><video src="${url}" controls playsinline></video></div>`
    : kind === 'audio' ? `<div class="blob-view"><audio src="${url}" controls></audio></div>`
    : kind === 'pdf' ? `<iframe src="${url}" title="${esc(title || '')}"></iframe>`
    : `<div class="blob-view"><p class="muted">${S.lang === 'eu' ? 'Fitxategi hau ezin da aplikazioan ikusi: deskargatu.' : 'Este archivo no se puede ver en la app: descárgalo.'}</p></div>`;
  const box = document.createElement('div');
  box.className = 'pdf-overlay';
  box.innerHTML = `<div class="pdf-bar"><strong>${esc(title || '')}</strong>
      <a class="btn small secondary" href="${url}" download="${esc(title || 'archivo')}">⬇ ${S.lang === 'eu' ? 'Deskargatu' : 'Descargar'}</a>
      <button class="icon-btn" data-act="close-pdf" aria-label="${t('close')}">✕</button></div>${inner}`;
  root.appendChild(box);
}

// v27.15: enlace de una comunicación como botón ordenado (antes se veía la dirección entera y se salía del recuadro)
function enlaceCom(link, L) {
  const es = L === 'es'; let interno = ''; let host = '';
  try { const u = new URL(link, location.href); host = u.hostname.replace(/^www\./, ''); if ((u.origin === location.origin || u.hostname === 'app.gif.eus') && u.hash.startsWith('#/')) interno = u.hash; } catch {}
  if (interno) return `<a class="com-link" href="${esc(interno)}"><span class="ic" aria-hidden="true">📲</span><span class="tx"><b>${es ? 'Abrir en la app' : 'Aplikazioan ireki'}</b><small>${esc(decodeURIComponent(interno.split('/').filter(Boolean).slice(2).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' › ').replace(/-/g, ' ')).slice(0, 80))}</small></span><span class="go" aria-hidden="true">›</span></a>`;
  const mail = /^mailto:/.test(link); const tel = /^tel:/.test(link);
  const etiqueta = mail ? (es ? 'Escribir un correo' : 'Mezu bat idatzi') : tel ? (es ? 'Llamar' : 'Deitu') : (es ? 'Abrir enlace' : 'Esteka ireki');
  const sub = mail || tel ? link.replace(/^(mailto|tel):/, '') : host;
  return `<a class="com-link" href="${esc(link)}" ${mail || tel ? '' : 'target="_blank" rel="noopener"'}><span class="ic" aria-hidden="true">${mail ? '✉️' : tel ? '📞' : '🔗'}</span><span class="tx"><b>${etiqueta}</b><small>${esc(sub)}</small></span><span class="go" aria-hidden="true">${mail || tel ? '›' : '↗'}</span></a>`;
}

// ---------- administración ----------
async function viewAdmin(view, alive) {
  // v8: no se carga la lista completa (ahorra lecturas): solicitudes pendientes + grupos o búsqueda
  S.uById = S.uById || new Map();
  const remember = (list) => { list.forEach((u) => S.uById.set(u.uid, u)); return list; };
  view.innerHTML = `<a class="back" href="${href('intranet', S.lang, 'g/personas')}">‹ ${t('back')}</a>` + header(BY_ID.admin) + `<div id="admin-body"><p class="muted">${t('loading')}</p></div>`;
  const body = view.querySelector('#admin-body');
  let pending;
  try { pending = remember(await api.listPending()); } catch (e) { body.innerHTML = `<p class="muted">${errMsg(e)}</p>`; return; }
  if (!alive()) return;
  const groups = [['intranet', t('filterIntranet')], ...ROLES.map((r) => [r, ROLE_LABELS[r][S.lang]])];
  body.innerHTML = `
    <h2>⏳ ${t('pendingReq')} <span class="count-pill">${pending.length}</span></h2>
    <div class="list">${pending.length ? pending.map(requestRow).join('') : `<p class="muted">${t('noPending')}</p>`}</div>
    <h2>👥 ${t('users')}</h2>
    <p class="fine">${t('usersHint')}</p>
    <div class="u-totals" id="u-totals" aria-live="polite"><div><b id="ut-all">…</b><small>${S.lang === 'es' ? 'Registradas' : 'Erregistratuak'}</small></div><div><b id="ut-rol">…</b><small>${S.lang === 'es' ? 'Con algún rol' : 'Rolen batekin'}</small></div><div><b id="ut-sin">…</b><small>${S.lang === 'es' ? 'Sin rol (solo persona usuaria)' : 'Rolik gabe (erabiltzaile soilik)'}</small></div></div>
    <div class="chips-row" id="user-group">${groups.map(([v, l], i) => `<button type="button" class="chip ${i === 0 ? 'on' : ''}" data-ug="${v}">${esc(l)}</button>`).join('')}</div>
    <div class="u-find"><span aria-hidden="true">🔎</span><input type="search" id="user-search" placeholder="${t('search')}" aria-label="${t('search')}" autocomplete="off" enterkeyhint="search"></div>
    <p class="fine u-find-h">${S.lang === 'es' ? 'Busca en todas las personas registradas. Basta con el principio de cualquier palabra (2 letras o más), sin tildes.' : 'Erregistratutako pertsona guztien artean bilatzen du. Edozein hitzaren hasiera nahikoa da (2 letra edo gehiago), azentu gabe.'}</p>
    <p class="muted" id="user-count-line"><span id="user-count">0</span> ${t('usersCount')}</p>
    <div class="list" id="user-list"></div>
    <button class="btn secondary" id="user-more" hidden>${t('loadMore')}</button>`;
  const list = body.querySelector('#user-list');
  const more = body.querySelector('#user-more');
  let shown = []; let lastDoc = null; let roles = null; let groupTotal = null;
  // v26: el número de la lista ya no confunde: «Mostrando X de N» (N contado en el servidor)
  let buscando = '';   // v27.14 (ítem 114): búsqueda en toda la base
  const filter = () => {
    const es = S.lang === 'es'; const line = body.querySelector('#user-count-line');
    const tot = groupTotal == null ? shown.length : groupTotal;
    line.innerHTML = buscando
      ? (shown.length >= 50 ? (es ? `<b>50</b> primeros resultados para «${esc(buscando)}»: escribe más para afinar.` : `«${esc(buscando)}»: lehen <b>50</b> emaitzak. Idatzi gehiago zehazteko.`)
        : (es ? `<b>${shown.length}</b> resultado${shown.length === 1 ? '' : 's'} para «${esc(buscando)}» en toda la base` : `«${esc(buscando)}»: <b>${shown.length}</b> emaitza datu-base osoan`))
      : (es ? `Mostrando <b>${shown.length}</b> de <b>${tot}</b>` : `<b>${tot}</b>etatik <b>${shown.length}</b> erakusten`);
  };
  (async () => {
    try {
      const [all, rol] = await Promise.all([api.countUsers(null), api.countUsers(PRIVATE_ROLES)]);
      if (!alive()) return;
      body.querySelector('#ut-all').textContent = all; body.querySelector('#ut-rol').textContent = rol; body.querySelector('#ut-sin').textContent = Math.max(0, all - rol);
    } catch (e) { body.querySelector('#u-totals').hidden = true; }
  })();
  const draw = () => {
    list.innerHTML = shown.length ? shown.map(userRow).join('') : `<p class="muted">${t('noResults')}</p>`; filter();
    // v16: botón Guardar verde/rojo en cada ficha
    list.querySelectorAll('.user-form').forEach((f) => { f._ss = saveState(f, f.querySelector('.save-btn')); });
  };
  // v16: plegar/desplegar y borrar usuario
  list.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-u-del]');
    if (del) {
      e.stopPropagation();
      const u = S.uById.get(del.dataset.uDel); if (!u) return;
      if (isProtected(u) && !isAdmin()) return;
      if (!(await confirmDeleteUser(u, fullName, rolesOf(u).includes('ctgn')))) return;
      del.disabled = true;
      try {
        const r = await api.deleteUserAdmin(u.uid);
        shown = shown.filter((x) => x.uid !== u.uid); S.uById.delete(u.uid); draw();
        toast(S.lang === 'es' ? (r?.acceso === false ? 'Ficha borrada. No se ha podido borrar la cuenta de acceso: revisa los permisos del Apps Script (GUIA).' : 'Usuario borrado') : (r?.acceso === false ? 'Fitxa ezabatuta. Sarbide-kontua ezin izan da ezabatu: berrikusi Apps Script-eko baimenak (GUIA).' : 'Erabiltzailea ezabatuta'), r?.acceso === false ? 'error' : 'ok');
      } catch (err) {
        del.disabled = false;
        // v16: si la aplicación web de Apps Script no está actualizada (paso 1.6)
        const m = /Acción desconocida/.test(err.message || '') ? (S.lang === 'es' ? 'La aplicación web de Apps Script no está actualizada: Implementar › Gestionar implementaciones › ✏️ › Nueva versión › Implementar.' : 'Apps Script-eko web aplikazioa ez dago eguneratuta: Implementar › Gestionar implementaciones › ✏️ › Nueva versión › Implementar.') : (err.message || errMsg(err));
        toast(m, 'error');
      }
      return;
    }
    const tg = e.target.closest('[data-u-toggle]');
    if (tg) { const row = tg.closest('.u-c'); row.classList.toggle('open'); row.querySelector('.u-det').hidden = !row.classList.contains('open'); }
  });
  const loadGroup = async (append) => {
    more.disabled = true;
    try {
      const page = remember(await api.listUsersBy(roles, append ? lastDoc : null, 50));
      shown = append ? shown.concat(page) : page;
      lastDoc = page[page.length - 1] || lastDoc;
      more.hidden = page.length < 50;
      draw();
    } catch (e) { toast(errMsg(e), 'error'); }
    more.disabled = false;
  };
  const pickGroup = (v) => {
    roles = v === 'intranet' ? PRIVATE_ROLES : [v]; lastDoc = null; groupTotal = null; loadGroup(false);
    api.countUsers(roles).then((n) => { if (roles && roles.join() === (v === 'intranet' ? PRIVATE_ROLES : [v]).join()) { groupTotal = n; filter(); } }).catch(() => {});
  };
  // v17: los grupos como etiquetas (igual que el resto de listas de la app)
  body.querySelectorAll('[data-ug]').forEach((b) => b.addEventListener('click', () => { body.querySelectorAll('[data-ug]').forEach((x) => x.classList.toggle('on', x === b)); pickGroup(b.dataset.ug); }));
  more.addEventListener('click', () => loadGroup(true));
  // v27.14 (ítem 114): un solo buscador, en toda la base (nombre, apellidos, correo, teléfono, club)
  let curGroup = 'intranet'; let tBusca = null; let nBusca = 0;
  const buscar = async (q) => {
    const my = ++nBusca;
    if (!q) { buscando = ''; body.querySelectorAll('[data-ug]').forEach((x) => x.classList.toggle('on', x.dataset.ug === curGroup)); pickGroup(curGroup); return; }
    if (!claveBq(q) && !q.includes('@')) return;
    try {
      const [a, b] = await Promise.all([claveBq(q) ? api.searchUsers(q, 50) : [], q.includes('@') && /\S+@\S+\.\S+/.test(q) ? api.findUserByEmail(q) : []]);
      if (my !== nBusca || !alive()) return;
      const ws = tokensBq(q);
      const m = new Map(); [...b, ...a].forEach((u) => { if (!m.has(u.uid)) m.set(u.uid, u); });
      const res = [...m.values()].filter((u) => b.some((x) => x.uid === u.uid) || ws.every((w) => bqDe(u).includes(w)));
      res.sort((x, y) => fullName(x).localeCompare(fullName(y), 'es'));
      buscando = q; body.querySelectorAll('[data-ug]').forEach((x) => x.classList.remove('on'));
      shown = remember(res); groupTotal = res.length; more.hidden = true; draw();
    } catch (err) { toast(errMsg(err), 'error'); }
  };
  const inp = body.querySelector('#user-search');
  inp.addEventListener('input', () => { clearTimeout(tBusca); tBusca = setTimeout(() => buscar(inp.value.trim()), 350); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tBusca); buscar(inp.value.trim()); } });
  body.querySelectorAll('[data-ug]').forEach((b) => b.addEventListener('click', () => { curGroup = b.dataset.ug; buscando = ''; inp.value = ''; }));
  pickGroup('intranet');
}
function requestRow(u) { return requestRowV12(u, avatarHtml, fullName, fmtDate); }
function userRow(u) { return userRowV12(u, u.uid === S.user.uid, avatarHtml, fullName); }

// ---------- pantallas de acceso ----------
function authFrame(inner) {
  if (S.showPolicy) inner = `<div class="policy-overlay"><h1>${t('privacyLink')}</h1><div class="prose">${POLICY[S.lang]}</div>
    <button class="btn" data-act="hide-policy">${t('close')}</button></div>`;
  document.body.classList.remove('shell', 'menu-open');
  root.innerHTML = `${DEMO ? `<div class="demo-banner">${t('demo')}</div>` : ''}
    <div class="auth"><div class="auth-top">${langSwitch('#', '#')}</div>${inner}</div>`;
}

function renderAuth() {
  const reg = S.authMode === 'register';
  authFrame(`
    <div class="logo-big"><img src="logo-g.png" alt="GIF-FGN"></div>
    <h1>${t('welcome')}</h1>
    <p class="muted">${t('welcomeSub')}</p>
    <button class="btn google" data-act="google"><span class="g">G</span> ${t('google')}</button>
    <p class="fine">${t('googleTip')}</p>
    <div class="sep"><span>${t('or')}</span></div>
    <form id="auth-form" class="form">
      <label>${t('email')}<input name="email" type="email" autocomplete="email" required></label>
      <label>${t('password')}<input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="${reg ? 8 : 6}" required></label>
      <button class="btn">${reg ? t('register') : t('login')}</button>
    </form>
    ${reg ? '' : `<button class="link" data-act="forgot">${t('forgot')}</button>`}
    <button class="link" data-act="toggle-auth">${reg ? t('haveAccount') : t('noAccount')}</button>
    <p class="fine"><button class="link fine" data-act="show-policy">${t('privacyLink')}</button></p>`);
  const form = root.querySelector('#auth-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector('button.btn');
    btn.disabled = true;
    try {
      if (reg) await api.register('', f.get('email').trim(), f.get('password'), S.lang);
      else await api.loginEmail(f.get('email').trim(), f.get('password'));
    } catch (err) { toast(errMsg(err), 'error'); btn.disabled = false; }
  });
}

function renderVerify() {
  authFrame(`
    <div class="logo-big">✉️</div>
    <h1>${t('verifyTitle')}</h1>
    <p class="muted">${t('verifyText')}<br><strong>${esc(S.user.email)}</strong></p>
    <button class="btn" data-act="verified">${t('verifyDone')}</button>
    <button class="btn secondary" data-act="resend">${t('verifyResend')}</button>
    <button class="link" data-act="logout">${t('logout')}</button>`);
}

/** Alta: datos personales + consentimiento + solicitud opcional de Intranet */
function renderOnboarding() {
  const parts = (S.user.displayName || '').trim().split(/\s+/);
  const consent = `<div class="consent-box">
      <h3>🛡️ ${t('privacyTitle')}</h3>${LAYER1[S.lang]}
      <button type="button" class="link" data-act="show-policy">${t('readPolicy')} ›</button>
      <label class="check"><input type="checkbox" name="c1" required> ${t('consentCheck')}</label>
      <label class="check"><input type="checkbox" name="c2" required> ${t('ageCheck')}</label>
    </div>`;
  authFrame(`
    <div class="logo-big">📝</div>
    <h1>${t('completeTitle')}</h1>
    <div class="ob-free"><span aria-hidden="true">✓</span><div><b>${obTx('obFreeT')}</b><span>${obTx('obFree')}</span></div></div>
    <form id="onboard-form" class="form">
      <label>${t('name')}<input name="nombre" value="${esc(parts[0] || '')}" maxlength="60" required autocomplete="given-name"></label>
      <label>${t('surname')}<input name="apellidos" value="${esc(parts.slice(1).join(' '))}" maxlength="80" required autocomplete="family-name"></label>
      <label>${t('email')}<input value="${esc(S.user.email)}" disabled></label>
      <label>${t('phone')}<input name="telefono" type="tel" maxlength="20" required autocomplete="tel" placeholder="600 000 000"></label>
      ${requestFieldsV12({ plegado: true })}
      ${consent}
      <button class="btn">${obTx('obEnter')}</button>
    </form>
    <button class="link" data-act="logout">${t('decline')}</button>`);
  bindRequestFields(root.querySelector('#onboard-form'));
  root.querySelector('#onboard-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = { nombre: f.get('nombre').trim(), apellidos: f.get('apellidos').trim(), telefono: f.get('telefono').trim(), idioma: S.lang, avisos: { email: false } };
    if (!data.nombre || !data.apellidos) return toast(t('nameRequired'), 'error');
    if (!phoneOk(data.telefono)) return toast(t('phoneInvalid'), 'error');
    let sol; try { sol = readRequest(f); } catch (err) { return toast(err.message, 'error'); }
    const btn = e.target.querySelector('button.btn'); btn.disabled = true;
    try {
      S.profile = await api.createProfile(S.user, data, sol, POLICY_VERSION);
      if (sol) toast(t('requestSent'), 'ok');
      render(); loadComms();
    } catch (err) { console.error(err); toast(errMsg(err), 'error'); btn.disabled = false; }
  });
}

/** Cuando cambia la política: volver a aceptarla */
function renderConsent() {
  authFrame(`
    <div class="logo-big">🛡️</div>
    <h1>${t('consentTitle')}</h1>
    <p class="muted">${t('policyUpdated')}</p>
    <div class="consent-box">${LAYER1[S.lang]}
      <button type="button" class="link" data-act="show-policy">${t('readPolicy')} ›</button>
      <label class="check"><input type="checkbox" id="c1"> ${t('consentCheck')}</label>
      <label class="check"><input type="checkbox" id="c2"> ${t('ageCheck')}</label>
    </div>
    <button class="btn" data-act="accept">${t('accept')}</button>
    <button class="link" data-act="logout">${t('decline')}</button>`);
}

// ---------- botones (un solo "escuchador" para toda la app) ----------
root.addEventListener('click', async (e) => {
  const langBtn = e.target.closest('[data-lang]');
  if (langBtn) {
    if (!S.current || root.querySelector('.auth')) {
      e.preventDefault();
      // conservar lo ya escrito en el formulario de alta al cambiar de idioma
      const keep = {}; root.querySelectorAll('.auth form [name]').forEach((i) => { keep[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
      setLang(langBtn.dataset.lang); render();
      root.querySelectorAll('.auth form [name]').forEach((i) => { if (i.name in keep) { if (i.type === 'checkbox') i.checked = keep[i.name]; else i.value = keep[i.name]; } });
    }
    else document.body.classList.remove('menu-open');
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el) {
    if (e.target.closest('.drawer a')) document.body.classList.remove('menu-open');
    return;
  }
  const act = el.dataset.act;
  try {
    if (act === 'menu') document.body.classList.toggle('menu-open');
    else if (act === 'close-menu') document.body.classList.remove('menu-open');
    else if (act === 'logout') { document.body.classList.remove('menu-open'); S.current = null; await api.logout(); }
    else if (act === 'google') await api.loginGoogle(S.lang);
    else if (act === 'toggle-auth') { S.authMode = S.authMode === 'login' ? 'register' : 'login'; renderAuth(); }
    else if (act === 'show-policy') { S.showPolicy = true; S.policyScroll = window.scrollY; render(); window.scrollTo(0, 0); }
    else if (act === 'hide-policy') { S.showPolicy = false; render(); }
    else if (act === 'forgot') {
      const email = root.querySelector('input[name=email]').value.trim();
      if (!email) return toast(t('needEmail'), 'error');
      await api.resetPassword(email, S.lang); toast(t('resetSent'), 'ok');
    }
    else if (act === 'resend') { await api.resendVerification(S.lang); toast(t('verifySent'), 'ok'); }
    else if (act === 'verified') {
      const u = await api.reloadUser();
      if (!u.emailVerified) return toast(t('verifyNotYet'), 'error');
      S.user = u; S.profile = undefined; render(); await loadProfile();
    }
    else if (act === 'accept') {
      if (!root.querySelector('#c1').checked || !root.querySelector('#c2').checked) return toast(t('mustAccept'), 'error');
      el.disabled = true;
      await api.updateConsent(S.user.uid, POLICY_VERSION);
      S.profile.consentimiento = { version: POLICY_VERSION, fecha: Date.now() };
      render(); loadComms();
    }
    else if (act === 'approve' || act === 'reject') {
      const u = S.uById.get(el.dataset.uid);
      el.disabled = true;
      // v12: se aprueban solo los roles marcados (los que ya tiene se conservan)
      const box = el.closest('.request-row');
      const ok = act === 'approve' ? [...box.querySelectorAll('[data-ok-role]:checked')].map((x) => x.dataset.okRole) : [];
      await api.resolveRequest(u, ok);
      toast(t(act === 'approve' ? 'approved' : 'rejected'), 'ok'); renderView();
    }
    else if (act === 'download') downloadMyData();
    else if (act === 'more-comms') { el.disabled = true; await loadMoreComms(); S.drawComms?.(); }
    else if (act === 'scroll') { e.preventDefault(); document.getElementById(el.dataset.target)?.scrollIntoView({ behavior: 'smooth' }); }
    else if (act === 'yt') {
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.id)}?autoplay=1&rel=0`;
      frame.title = el.getAttribute('aria-label'); frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
      frame.className = 'yt-frame' + (el.classList.contains('big') ? ' big' : '');
      el.replaceWith(frame);
    }
    else if (act === 'pdf') { e.preventDefault(); openPdf(el.dataset.id, el.dataset.title); }
    else if (act === 'close-pdf') document.querySelector('.pdf-overlay')?.remove();
    else if (act === 'photo-emoji') { const g = root.querySelector('#emoji-grid'); g.hidden = !g.hidden; }
    else if (act === 'photo-set') await savePhoto('emoji:' + el.dataset.emoji);
    else if (act === 'photo-google') await savePhoto(S.user.photoURL);
    else if (act === 'photo-remove') await savePhoto('');
    else if (act === 'push-on' || act === 'push-off') {
      el.disabled = true;
      try {
        if (act === 'push-on') { await api.enablePush(S.user.uid); S.profile.avisos = { ...(S.profile.avisos || {}), push: true }; toast(t('avPushOn'), 'ok'); }
        else { await api.disablePush(S.user.uid); S.profile.avisos = { ...(S.profile.avisos || {}), push: false }; toast(t('saved'), 'ok'); }
      } catch (err) { toast(t({ 'push/denied': 'avDenied', 'push/unsupported': 'avUnsupported', 'push/no-config': 'avNoConfig' }[err.code] || 'avError'), 'error'); }
      if (root.querySelector('#avisos-card') || root.querySelector('.push-banner')) { renderView(); }
    }
    else if (act === 'go-send') { location.hash = href('intranet', S.lang, 'enviar'); }
    else if (act === 'delete-account') {
      const pass = root.querySelector('#del-pass')?.value;
      if (S.user.provider === 'password' && !pass) return toast(errorText('auth/missing-password', S.lang), 'error');
      el.disabled = true;
      const key = readKey();
      try { await api.deleteMyAccount(pass); store.del(key); toast(t('deleted'), 'ok'); }
      finally { el.disabled = false; }
    }
    else if (act === 'del-comm') {
      if (!(await confirmSheet({ titulo: S.lang === 'es' ? 'Borrar la comunicación' : 'Komunikazioa ezabatu', borra: S.lang === 'es' ? ['La comunicación para todas las personas destinatarias', 'Sus archivos en Drive (a la papelera)'] : ['Komunikazioa hartzaile guztientzat', 'Bere fitxategiak Driven (zakarrontzira)'] }))) return;
      // v19: el Apps Script borra también los adjuntos (si aún no está la v19, se borra solo la comunicación)
      try { await api.callScript('borrarPropio', { ref: { col: 'comunicaciones', id: el.dataset.id } }); } catch (e) { if (/desconocida/i.test(e.message || '')) await api.deleteComm(el.dataset.id); else throw e; }
      toast(t('saved'), 'ok');
      await loadComms(); location.hash = href('avisos', S.lang);
    }
  } catch (err) { console.error(err); toast(errMsg(err), 'error'); el.disabled = false; }
});

// Guardar rol/entidad de un usuario (panel admin)
root.addEventListener('change', (e) => {
  const cb = e.target.closest('.user-form [name=roles]'); if (!cb) return;
  const row = cb.closest('.user-form');
  const box = (r) => row.querySelector(`[name=roles][value=${r}]`);
  // v18: Técnico/a CTGN nunca a la vez que administrador/a o presidente/a
  if (cb.checked && cb.value === 'tecnicoCTGN' && (box('admin')?.checked || box('presidente')?.checked)) { cb.checked = false; toast(t('tecNoAdmin'), 'error'); }
  else if (cb.checked && ['admin', 'presidente'].includes(cb.value) && box('tecnicoCTGN')?.checked) { box('tecnicoCTGN').checked = false; toast(t('tecNoAdmin'), 'error'); }
});
root.addEventListener('submit', async (e) => {
  const form = e.target.closest('.user-form');
  if (!form) return;
  e.preventDefault();
  const f = new FormData(form);
  const uid = form.dataset.uid;
  const u = S.uById.get(uid);
  // v16: las casillas bloqueadas (roles que solo da el administrador/a) conservan su valor
  let roles = [...f.getAll('roles'), ...[...form.querySelectorAll('[name=roles]:disabled:checked')].map((x) => x.value)];
  if (uid === S.user.uid && !roles.includes('admin')) roles.push('admin');
  roles = normRoles(roles);
  const data = { roles, rol: mainRole(roles), entidad: (f.get('entidad') || '').trim(), club: f.get('club') || '' };
  // v23: casillas especiales (solo el administrador/a)
  if (isAdmin() && form.querySelector('[name=perm]')) { const pm = f.getAll('perm'); data.permisos = Object.fromEntries(PERMISOS.map((p) => [p.k, pm.includes(p.k)])); }
  // v18: Técnico/a CTGN nunca con administración o presidencia
  if (roles.includes('tecnicoCTGN') && (roles.includes('admin') || roles.includes('presidente'))) { toast(t('tecNoAdmin'), 'error'); return; }
  form._ss?.saving();
  try { await api.updateUser(u, data); Object.assign(u, data); form._ss?.saved(); toast(t('saved'), 'ok');
    const ch = form.closest('.u-c')?.querySelector('.u-chips'); if (ch) ch.innerHTML = userChips(u); }
  catch (err) { form._ss?.failed(); toast(errMsg(err), 'error'); }
});

start();

// Instalación como app (PWA)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// ---------------------------------------------------------------------
//  v21 (ítem 78) · La app se actualiza sola al publicar una versión nueva.
//  Comprueba version.json al abrirse, al volver a la app y cada 30 minutos.
//  Si la persona está escribiendo (formulario a medias o una ventana abierta),
//  no recarga: muestra «Hay una versión nueva · Actualizar» para no perder lo escrito.
// ---------------------------------------------------------------------
const APP_VERSION = '27.21';
let escribiendo = false;
document.addEventListener('input', (e) => { if (e.target?.closest?.('form, textarea, [contenteditable]') && !e.target.matches?.('[type=search], [data-fq]')) escribiendo = true; }, true);
window.addEventListener('hashchange', () => { escribiendo = false; });
function barraVersion() {
  if (document.querySelector('.update-bar')) return;
  const b = document.createElement('div'); b.className = 'update-bar'; b.setAttribute('role', 'status');
  b.innerHTML = `<span>${S.lang === 'es' ? 'Hay una versión nueva de la app' : 'Aplikazioaren bertsio berria dago'}</span><button type="button">${S.lang === 'es' ? 'Actualizar' : 'Eguneratu'}</button>`;
  b.querySelector('button').onclick = () => location.reload();
  document.body.appendChild(b);
}
async function buscarVersion() {
  if (DEMO || !navigator.onLine) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = String((await r.json()).v || ''); if (!v || v === APP_VERSION) return;
    try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch {}
    // Una sola recarga automática por versión y sesión (por si el servidor tarda en servir todos los archivos nuevos)
    const k = 'gif-upd-' + v; let ya = false; try { ya = sessionStorage.getItem(k) === '1'; sessionStorage.setItem(k, '1'); } catch {}
    if (ya || escribiendo || document.querySelector('.sheet-modal, .modal-bg, .modal')) barraVersion(); else location.reload();
  } catch {}
}
setTimeout(buscarVersion, 4000);
setInterval(buscarVersion, 30 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscarVersion(); });
