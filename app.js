// =====================================================================
//  APP GIF-FGN · lógica principal
// =====================================================================
import { initApi, api, DEMO } from './api.js';
import { T, ROLES, ROLE_LABELS, ROLE_ONE, PRIVATE_ROLES, STAFF_ROLES, AUDIENCES, COLLECTIVES, errorText } from './i18n.js';
import { MENU, BY_ID, href, parseHash } from './routes.js';
import { PAGES, QUICK } from './content.js';
import { POLICY_VERSION, LAYER1, ACCESS, POLICY } from './privacy.js';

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
  usersCache: null,
  current: null,
};
let renderToken = 0;

// ---------- utilidades ----------
const t = (k) => T[S.lang][k] ?? k;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => /^(https?:\/\/|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : null;
const role = () => S.profile?.rol || 'usuario';
const isAdmin = () => role() === 'admin';
const isStaff = () => STAFF_ROLES.includes(role());
const canPrivate = () => PRIVATE_ROLES.includes(role());
const canAccess = (r) => r.access === 'public' || (r.access === 'private' && canPrivate()) || (r.access === 'admin' && isAdmin());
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
async function loadComms() {
  try { S.comms = await api.listComms(role(), isStaff()); } catch (e) { console.error(e); S.comms = []; }
  updateBell();
}
function updateBell() {
  const n = unreadCount();
  document.querySelectorAll('.bell-count').forEach((el) => { el.textContent = n; el.hidden = !n; });
}

// ---------- arranque ----------
async function start() {
  setLang(S.lang);
  root.innerHTML = splash();
  await initApi();
  api.onAuth(async (user) => {
    S.user = user;
    S.profile = undefined;
    S.comms = null;
    S.usersCache = null;
    if (!user) { S.profile = null; return render(); }
    if (!user.emailVerified) return render();
    render();
    await loadProfile();
  });
  window.addEventListener('hashchange', render);
}
const splash = () => `<div class="splash"><div class="logo-big"><img src="logo-g.png" alt="GIF-FGN"></div><p>${t('loading')}</p></div>`;

async function loadProfile() {
  try {
    S.profile = await api.getProfile(S.user.uid);
  } catch (e) { console.error(e); S.profile = null; toast(errMsg(e), 'error'); }
  render();
  if (S.profile && S.profile.consentimiento?.version === POLICY_VERSION) loadComms();
}

// ---------- pantalla principal ----------
function render() {
  if (S.user === undefined) return;
  if (!S.user) return renderAuth();
  if (!S.user.emailVerified) return renderVerify();
  if (S.profile === undefined) { root.innerHTML = splash(); return; }
  if (!S.profile) return renderOnboarding();
  if (S.profile.consentimiento?.version !== POLICY_VERSION) return renderConsent();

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
}

function renderShell() {
  const { route, extra } = S.current;
  document.body.classList.add('shell');
  root.innerHTML = `
    ${DEMO ? `<div class="demo-banner">${t('demo')}</div>` : ''}
    <header class="topbar">
      <button class="icon-btn menu-btn" data-act="menu" aria-label="${t('menu')}">☰</button>
      <a class="brand" href="${href('home', S.lang)}"><span class="logo"><img src="logo-g.png" alt=""></span><span class="brand-txt">GIF<span>-FGN</span></span></a>
      <a class="bell" href="${href('avisos', S.lang)}" aria-label="${t('comms')}">🔔<span class="bell-count" hidden>0</span></a>
      ${langSwitch(href(route.id, 'eu', extra), href(route.id, 'es', extra))}
    </header>
    <div class="scrim" data-act="close-menu"></div>
    <nav class="drawer" aria-label="${t('menu')}">
      <div class="drawer-head">
        <div class="avatar">${esc((S.profile.nombre || S.user.email || '?')[0].toUpperCase())}</div>
        <div>
          <strong>${esc(fullName(S.profile) || S.user.email)}</strong>
          <small>${esc(ROLE_ONE[role()][S.lang])}${S.profile.entidad ? ' · ' + esc(S.profile.entidad) : ''}</small>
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
      return `<details ${isAncestor(n) ? 'open' : ''}><summary>${label}</summary><div class="sub">${menuHtml(n.children)}</div></details>`;
    }
    return `<a href="${href(n.id, S.lang)}" class="${n === cur ? 'active' : ''}">${label}${tag}</a>`;
  }).join('');
}

function header(route) {
  const crumbs = [];
  for (let r = route.parent; r; r = r.parent) crumbs.unshift(`<a href="${href(r.id, S.lang)}">${esc(r.t[S.lang])}</a>`);
  return `${crumbs.length ? `<nav class="crumbs">${crumbs.join(' › ')}</nav>` : ''}<h1>${esc(route.t[S.lang])}</h1>`;
}

// ---------- vistas ----------
function renderView() {
  const view = document.getElementById('view');
  const { route, extra } = S.current;
  const token = ++renderToken;
  const alive = () => token === renderToken;

  if (!canAccess(route)) { view.innerHTML = header(route) + `<div class="card notice">🔒 ${t('noAccess')}</div>`; return; }

  switch (route.id) {
    case 'home': return viewHome(view, alive);
    case 'avisos': return extra ? viewCommDetail(view, alive, extra) : viewComms(view, alive);
    case 'intranet': return viewIntranet(view, alive);
    case 'admin': return viewAdmin(view, alive);
    case 'profile': return viewProfile(view);
    case 'privacy': view.innerHTML = header(route) + `<div class="prose card">${POLICY[S.lang]}</div>`; return;
    default: return route.children ? viewGroup(view, route) : viewPage(view, alive, route);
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
function audienceText(list = []) {
  const a = list.filter((r) => r !== 'admin');
  if (AUDIENCES.every((r) => a.includes(r))) return t('everyone');
  if (COLLECTIVES.every((r) => a.includes(r)) && a.length === COLLECTIVES.length) return t('allCollectives');
  return a.map((r) => ROLE_LABELS[r][S.lang]).join(', ');
}
async function withComms(alive, fn) {
  if (!S.comms) await loadComms();
  if (alive()) fn(S.comms);
}

function viewHome(view, alive) {
  const name = (S.profile.nombre || S.user.displayName || '').split(' ')[0];
  view.innerHTML = `
    <section class="hero">
      <p class="eyebrow">${t('appName')}</p>
      <h1>${t('hello')}${name ? ', ' + esc(name) : ''} 👋</h1>
    </section>
    <div id="admin-alert"></div>
    ${canPrivate() ? `<a class="card intranet-card" href="${href('intranet', S.lang)}">🔒 <strong>Intranet</strong><span>›</span></a>` : ''}
    <div class="home-cols">
      <section>
        <h2>${t('latestComms')}</h2>
        <div id="home-comms"><p class="muted">${t('loading')}</p></div>
        <a class="more" href="${href('avisos', S.lang)}">${t('allComms')} ›</a>
      </section>
      <section>
        <h2>${t('quick')}</h2>
        <div class="grid">${QUICK.map((id) => `<a class="tile" href="${href(id, S.lang)}">${esc(BY_ID[id].t[S.lang])}</a>`).join('')}</div>
      </section>
    </div>
    <a class="banner" href="mailto:info@gif.eus">
      <strong>${t('screenBanner')}</strong><span>${t('screenBannerCta')}: info@gif.eus</span>
    </a>`;
  withComms(alive, (list) => { document.getElementById('home-comms').innerHTML = commCards(list.slice(0, 3)); });
  if (isAdmin()) api.listUsers().then((users) => {
    const n = users.filter((u) => u.solicitud?.estado === 'pendiente' && u.rol !== 'admin').length;
    if (n && alive()) document.getElementById('admin-alert').innerHTML =
      `<a class="card admin-alert" href="${href('admin', S.lang)}">⏳ <strong>${n}</strong> ${t('pendingReq').toLowerCase()}<span>›</span></a>`;
  }).catch(() => {});
}

function viewComms(view, alive) {
  view.innerHTML = header(BY_ID.avisos) +
    (isStaff() ? `<button class="btn secondary" data-act="go-send">✉️ ${t('sendComm')}</button>` : '') +
    `<div id="comms"><p class="muted">${t('loading')}</p></div>`;
  withComms(alive, (list) => { document.getElementById('comms').innerHTML = commCards(list); });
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
        <div class="prose">${md(c['texto_' + L])}</div>
        ${link ? `<a class="btn secondary" href="${esc(link)}" target="_blank" rel="noopener">↗ ${esc(link.replace(/^(mailto|tel):/, ''))}</a>` : ''}
        ${isStaff() ? `<p class="aud">${t('sentTo')}: ${audienceText(c.destinatarios)}</p>
          <button class="btn small danger" data-act="del-comm" data-id="${esc(c.id)}">${t('delete')}</button>` : ''}
      </article>`;
  } catch (e) { if (alive()) view.innerHTML = `<div class="card notice">${errMsg(e)}</div>`; }
}

function viewGroup(view, route) {
  const kids = route.children.filter((c) => !c.hidden && canAccess(c));
  view.innerHTML = header(route) + `<div class="list">${kids.map((c) =>
    `<a class="card row" href="${href(c.id, S.lang)}"><span>${esc(c.t[S.lang])}</span><span>›</span></a>`).join('')}</div>`;
}

/** Página con contenido editable (por personal GIF y administración) */
async function viewPage(view, alive, route, intro = '') {
  view.innerHTML = header(route) + intro + `<div id="page-body"><p class="muted">${t('loading')}</p></div><div id="page-extra"></div>`;
  let data = null;
  try { data = await api.getPage(route.id); } catch (e) { console.error(e); }
  if (!alive()) return;
  data = data || PAGES[route.id] || null;
  const body = view.querySelector('#page-body');
  const show = () => {
    const c = data?.[S.lang];
    const has = c && (c.texto || c.enlaces);
    body.innerHTML = (has ? `<div class="prose">${md(c.texto)}</div>${linksHtml(c.enlaces)}` : `<p class="muted">${t('soonContent')}</p>`) +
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
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(form);
      const nd = { eu: { texto: f.get('eu_texto'), enlaces: f.get('eu_enlaces') }, es: { texto: f.get('es_texto'), enlaces: f.get('es_enlaces') } };
      try { await api.savePage(route.id, nd, S.user.uid); data = nd; toast(t('saved'), 'ok'); show(); }
      catch (err) { toast(errMsg(err), 'error'); }
    };
  });
}

function viewIntranet(view, alive) {
  viewPage(view, alive, BY_ID.intranet, `<p class="lead">${t('intranetIntro')}</p>`).then(() => {
    if (!alive() || !isStaff()) return;
    view.querySelector('#page-extra').innerHTML = sendCommForm();
    bindSendComm(view.querySelector('#send-form'));
    if (S.scrollSend) { S.scrollSend = false; view.querySelector('#send').scrollIntoView(); }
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
          <label>${t('titleEu')}<input name="titulo_eu" maxlength="140" required></label>
          <label>${t('titleEs')}<input name="titulo_es" maxlength="140" required></label>
        </div>
        <div class="two">
          <label>${t('textEu')}<textarea name="texto_eu" rows="5" required></textarea></label>
          <label>${t('textEs')}<textarea name="texto_es" rows="5" required></textarea></label>
        </div>
        <label>${t('linkOpt')}<input name="enlace" type="url" placeholder="https://…"></label>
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
    if (!d.titulo_eu || !d.titulo_es || !d.texto_eu || !d.texto_es) return toast(t('bothLangs'), 'error');
    const btn = form.querySelector('button.btn'); btn.disabled = true;
    try {
      await api.addComm({ ...d, destinatarios: [...aud, 'admin'] }, S.user.uid);
      toast(t('sent'), 'ok'); form.reset(); await loadComms();
    } catch (err) { toast(errMsg(err), 'error'); }
    btn.disabled = false;
  });
}

// ---------- solicitud de acceso a la Intranet ----------
const REQUESTABLE = ['club', 'tecnico', 'directivo', 'personal'];
const phoneOk = (p) => /^\+?[0-9 ]+$/.test(p) && p.replace(/\D/g, '').length >= 9 && p.replace(/\D/g, '').length <= 15;
const fullName = (u) => [u.nombre, u.apellidos].filter(Boolean).join(' ');

function requestFields() {
  return `<fieldset class="request-box"><legend>🔒 ${t('requestIntranet')}</legend>
    <p class="fine">${t('requestHelp')}</p>
    <label>${t('requestAs')}
      <select name="sol_rol"><option value="">${t('requestNone')}</option>
        ${REQUESTABLE.map((r) => `<option value="${r}">${esc(ROLE_ONE[r][S.lang])}</option>`).join('')}
      </select></label>
    <label>${t('entity')}<input name="sol_entidad" maxlength="80" placeholder="${t('entityPh')}"></label>
  </fieldset>`;
}
function readRequest(f) {
  const r = f.get('sol_rol');
  return REQUESTABLE.includes(r) ? { rol: r, entidad: (f.get('sol_entidad') || '').trim(), estado: 'pendiente' } : null;
}
function requestStatusHtml() {
  const sol = S.profile.solicitud;
  if (canPrivate()) return `<p class="ok-note">✅ ${t('hasIntranet')}</p>`;
  if (sol?.estado === 'pendiente') return `<p class="notice card">⏳ ${t('requestPending')}: <strong>${esc(ROLE_ONE[sol.rol][S.lang])}</strong>${sol.entidad ? ' · ' + esc(sol.entidad) : ''} (${fmtDate(sol.fecha)})</p>`;
  return `${sol?.estado === 'rechazada' ? `<p class="notice card">${t('requestRejected')}</p>` : ''}
    <form id="request-form" class="form">${requestFields()}<button class="btn secondary">${t('requestSend')}</button></form>`;
}

// ---------- perfil y derechos de protección de datos ----------
function viewProfile(view) {
  const P = S.profile; const U = S.user; const sol = P.solicitud;
  const rows = [
    [t('name'), P.nombre || '—'], [t('surname'), P.apellidos || '—'], [t('email'), U.email], [t('phone'), P.telefono || '—'],
    [t('role'), ROLE_ONE[role()][S.lang]], [t('entity'), P.entidad || '—'],
    [t('requestStatus'), sol ? `${ROLE_ONE[sol.rol]?.[S.lang] || ''} · ${t('st_' + sol.estado)}` : '—'],
    [t('language'), P.idioma === 'es' ? 'Castellano' : 'Euskara'], [t('provider'), U.provider === 'google' ? 'Google' : t('email')],
    [t('accountCreated'), fmtDate(U.created)], [t('consentOn'), fmtDate(P.consentimiento?.fecha) + ` (v. ${P.consentimiento?.version})`],
  ];
  view.innerHTML = header(BY_ID.profile) + `
    <div class="profile-cols">
      <div>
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
        <section class="card"><h2>🔒 Intranet</h2>${requestStatusHtml()}</section>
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
  view.querySelector('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = { nombre: f.get('nombre').trim(), apellidos: f.get('apellidos').trim(), telefono: f.get('telefono').trim(), idioma: f.get('idioma') };
    if (!phoneOk(data.telefono)) return toast(t('phoneInvalid'), 'error');
    try {
      await api.updateMyProfile(U.uid, data);
      Object.assign(S.profile, data);
      toast(t('saved'), 'ok');
      if (data.idioma !== S.lang) location.hash = href('profile', data.idioma); else render();
    } catch (err) { toast(errMsg(err), 'error'); }
  });
  view.querySelector('#request-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const sol = readRequest(new FormData(e.target));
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
    perfil: { nombre: P.nombre, apellidos: P.apellidos, telefono: P.telefono, rol: P.rol, entidad: P.entidad, idioma: P.idioma },
    solicitud_intranet: P.solicitud ? { ...P.solicitud, fecha: iso(P.solicitud.fecha) } : null,
    consentimiento: { version: P.consentimiento?.version, fecha: iso(P.consentimiento?.fecha) },
    en_este_dispositivo: { idioma: store.get('gif-lang'), comunicaciones_leidas: [...readSet()] },
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'mis-datos-gif.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- administración ----------
async function viewAdmin(view, alive) {
  view.innerHTML = header(BY_ID.admin) + `<div id="admin-body"><p class="muted">${t('loading')}</p></div>`;
  const body = view.querySelector('#admin-body');
  try { S.usersCache = await api.listUsers(); } catch (e) { body.innerHTML = `<p class="muted">${errMsg(e)}</p>`; return; }
  if (!alive()) return;
  const users = S.usersCache.sort((a, b) => fullName(a).localeCompare(fullName(b)));
  const pending = users.filter((u) => u.solicitud?.estado === 'pendiente' && u.rol !== 'admin');
  body.innerHTML = `
    <h2>⏳ ${t('pendingReq')} <span class="count-pill">${pending.length}</span></h2>
    <div class="list">${pending.length ? pending.map(requestRow).join('') : `<p class="muted">${t('noPending')}</p>`}</div>
    <h2>👥 ${t('users')}</h2>
    <input type="search" id="user-search" class="search" placeholder="${t('search')}" aria-label="${t('search')}">
    <p class="muted"><span id="user-count">${users.length}</span> ${t('usersCount')}</p>
    <div class="list">${users.map(userRow).join('')}</div>`;
  body.querySelector('#user-search').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim(); let n = 0;
    body.querySelectorAll('.user-row').forEach((row) => { const s = !q || row.dataset.search.includes(q); row.hidden = !s; if (s) n++; });
    body.querySelector('#user-count').textContent = n;
  });
}
function requestRow(u) {
  const s = u.solicitud;
  return `<div class="card request-row">
    <div class="user-id"><strong>${esc(fullName(u) || '—')}</strong><small>${esc(u.email)} · ${esc(u.telefono || '')}</small></div>
    <p>${t('asks')}: <span class="badge">${esc(ROLE_ONE[s.rol][S.lang])}</span>${s.entidad ? ' · ' + esc(s.entidad) : ''} <small class="muted">(${fmtDate(s.fecha)})</small></p>
    <div class="actions">
      <button class="btn small" data-act="approve" data-uid="${esc(u.uid)}">✓ ${t('approve')}</button>
      <button class="btn small danger" data-act="reject" data-uid="${esc(u.uid)}">✕ ${t('reject')}</button>
    </div></div>`;
}
function userRow(u) {
  const me = u.uid === S.user.uid;
  return `
    <form class="card user-row" data-uid="${esc(u.uid)}" data-search="${esc([fullName(u), u.email, u.telefono, u.entidad].join(' ').toLowerCase())}">
      <div class="user-id"><strong>${esc(fullName(u) || '—')}${me ? ` <small>(${t('you')})</small>` : ''}</strong>
        <small>${esc(u.email)}</small><small>${u.telefono ? `<a href="tel:${esc(u.telefono.replace(/\s/g, ''))}">${esc(u.telefono)}</a>` : ''}</small></div>
      <label>${t('role')}
        <select name="rol" ${me ? 'disabled' : ''}>
          ${ROLES.map((r) => `<option value="${r}" ${u.rol === r ? 'selected' : ''}>${esc(ROLE_ONE[r][S.lang])}</option>`).join('')}
        </select></label>
      <label>${t('entity')}<input name="entidad" value="${esc(u.entidad || '')}" maxlength="80"></label>
      <button class="btn small">${t('save')}</button>
    </form>`;
}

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
      <label>${t('password')}<input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required></label>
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
    <p class="muted">${t('completeIntro')}</p>
    <form id="onboard-form" class="form">
      <label>${t('name')}<input name="nombre" value="${esc(parts[0] || '')}" maxlength="60" required autocomplete="given-name"></label>
      <label>${t('surname')}<input name="apellidos" value="${esc(parts.slice(1).join(' '))}" maxlength="80" required autocomplete="family-name"></label>
      <label>${t('email')}<input value="${esc(S.user.email)}" disabled></label>
      <label>${t('phone')}<input name="telefono" type="tel" maxlength="20" required autocomplete="tel" placeholder="600 000 000"></label>
      ${requestFields()}
      ${consent}
      <button class="btn">${t('accept')}</button>
    </form>
    <button class="link" data-act="logout">${t('decline')}</button>`);
  root.querySelector('#onboard-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = { nombre: f.get('nombre').trim(), apellidos: f.get('apellidos').trim(), telefono: f.get('telefono').trim(), idioma: S.lang };
    if (!data.nombre || !data.apellidos) return toast(t('nameRequired'), 'error');
    if (!phoneOk(data.telefono)) return toast(t('phoneInvalid'), 'error');
    const sol = readRequest(f);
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
      const u = S.usersCache.find((x) => x.uid === el.dataset.uid);
      el.disabled = true;
      // Un administrador nunca pierde su rol al aprobar una solicitud suya
      const sol = u.rol === 'admin' ? { ...u.solicitud, rol: 'admin' } : u.solicitud;
      await api.resolveRequest(u.uid, act === 'approve', sol);
      toast(t(act === 'approve' ? 'approved' : 'rejected'), 'ok'); renderView();
    }
    else if (act === 'download') downloadMyData();
    else if (act === 'go-send') { S.scrollSend = true; location.hash = href('intranet', S.lang); }
    else if (act === 'delete-account') {
      const pass = root.querySelector('#del-pass')?.value;
      if (S.user.provider === 'password' && !pass) return toast(errorText('auth/missing-password', S.lang), 'error');
      el.disabled = true;
      const key = readKey();
      try { await api.deleteMyAccount(pass); store.del(key); toast(t('deleted'), 'ok'); }
      finally { el.disabled = false; }
    }
    else if (act === 'del-comm') {
      if (!confirm(t('confirmDelete'))) return;
      await api.deleteComm(el.dataset.id); toast(t('saved'), 'ok');
      await loadComms(); location.hash = href('avisos', S.lang);
    }
  } catch (err) { console.error(err); toast(errMsg(err), 'error'); el.disabled = false; }
});

// Guardar rol/entidad de un usuario (panel admin)
root.addEventListener('submit', async (e) => {
  const form = e.target.closest('.user-row');
  if (!form) return;
  e.preventDefault();
  const f = new FormData(form);
  const uid = form.dataset.uid;
  const u = S.usersCache.find((x) => x.uid === uid);
  const data = { rol: f.get('rol') || u.rol, entidad: (f.get('entidad') || '').trim() };
  try { await api.updateUser(uid, data); Object.assign(u, data); toast(t('saved'), 'ok'); }
  catch (err) { toast(errMsg(err), 'error'); }
});

start();

// Instalación como app (PWA)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
