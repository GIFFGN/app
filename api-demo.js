import { DEMO_CALENDAR } from './demo-calendar.js';
import { DEMO_RECORDS, DEMO_CIRCULARES } from './demo-data.js';
// =====================================================================
//  MODO PRUEBA: simula Firebase para poder ver la app sin configurarlo.
//  Cualquier acceso entra como administrador. Nada se guarda de verdad.
// =====================================================================
let listener = () => {};
let current = null;

const now = Date.now();
let users = [
  { uid: 'u2', email: 'kluba@adibidea.eus', nombre: 'Miren', apellidos: 'Larrañaga', telefono: '943 000 000', rol: 'club', entidad: 'Club Natación Ejemplo', idioma: 'es' },
  { uid: 'u3', email: 'teknikaria@adibidea.eus', nombre: 'Ane', apellidos: 'Etxeberria', telefono: '600 333 444', rol: 'tecnico', entidad: 'Club Natación Ejemplo', idioma: 'eu' },
  { uid: 'u4', email: 'usuario@ejemplo.com', nombre: 'Jon', apellidos: 'Pérez Agirre', telefono: '600 111 222', rol: 'usuario', entidad: '', idioma: 'es',
    solicitud: { rol: 'tecnico', entidad: 'Club Natación Ejemplo', estado: 'pendiente', fecha: Date.now() - 7200e3 } },
];
let comms = [
  { id: 'c1', fecha: now - 3600e3, destinatarios: ['usuario', 'club', 'tecnico', 'directivo', 'personal', 'admin'],
    titulo_eu: 'Aplikazio berria martxan', titulo_es: 'La nueva app ya está en marcha',
    texto_eu: 'Hau proba-jakinarazpen bat da, denei bidalia.', texto_es: 'Esta es una comunicación de prueba enviada a todo el mundo.', enlace: '' },
  { id: 'c2', fecha: now - 86400e3, destinatarios: ['club', 'tecnico', 'admin'],
    titulo_eu: 'Teknikarien bilera', titulo_es: 'Reunión de técnicos',
    texto_eu: 'Klubei eta teknikariei bakarrik bidalitako adibidea.', texto_es: 'Ejemplo enviado solo a clubes y técnicos.', enlace: '' },
];
const pages = {};
// Solo para pruebas en el MODO PRUEBA: cambiar el rol de la cuenta de prueba
globalThis.__gifDemoRol = (rol) => { const u = users.find((x) => x.uid === 'demo'); if (u) u.rol = rol; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const files = {}; let fileN = 0; let liqN = 0;
let liqs = []; let consultas = []; let carpetas = []; let documentos = [];
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));

export default {
  async init() {},
  onAuth(cb) { listener = cb; setTimeout(() => cb(current), 0); return () => {}; },
  async loginGoogle() {
    await wait();
    current = { uid: 'demo', email: 'admin@gif.eus', displayName: 'Administración GIF', emailVerified: true,
      provider: 'google', created: new Date().toUTCString(), lastLogin: new Date().toUTCString() };
    listener(current);
  },
  async loginEmail() { return this.loginGoogle(); },
  async register() { return this.loginGoogle(); },
  async resendVerification() {},
  async reloadUser() { return current; },
  async resetPassword() { await wait(); },
  async logout() { current = null; listener(null); },

  async getProfile(uid) { const u = users.find((x) => x.uid === uid); return u ? { ...u } : null; },
  async createProfile(user, data, solicitud, version) {
    // en modo prueba el primer usuario es administrador para poder ver todo
    let rol = 'admin'; try { rol = localStorage.getItem('gif-demo-rol') || 'admin'; } catch {}
    const p = { uid: user.uid, email: user.email, ...data, avisos: { email: !!data.avisos?.email, push: false }, rol, entidad: 'GIF-FGN', solicitud: null,
      consentimiento: { version, fecha: Date.now() } };
    users.unshift(p);
    return { ...p };
  },
  async updateConsent(uid, version) { users.find((u) => u.uid === uid).consentimiento = { version, fecha: Date.now() }; },
  async updateMyAvisos(uid, avisos) { users.find((u) => u.uid === uid).avisos = avisos; },
  async updateMyPhoto(uid, foto) { await wait(); users.find((u) => u.uid === uid).foto = foto; },
  async enablePush(uid) { await wait(); this._push = true; users.find((u) => u.uid === uid).avisos.push = true; return 'demo'; },
  async disablePush(uid) { this._push = false; users.find((u) => u.uid === uid).avisos.push = false; },
  pushHere() { return !!this._push; },
  async updateMyProfile(uid, data) { Object.assign(users.find((u) => u.uid === uid), data); },
  async deleteMyAccount() { users = users.filter((u) => u.uid !== current.uid); current = null; listener(null); },

  async listPending() { await wait(); return users.filter((u) => u.solicitud?.estado === 'pendiente' && u.rol !== 'admin').map((u) => ({ ...u })); },
  async countPending() { return (await this.listPending()).length; },
  async listUsersBy(roles, after = null, n = 50) {
    await wait();
    const all = users.filter((u) => roles.includes(u.rol));
    const i = after ? all.findIndex((u) => u.uid === after.uid) + 1 : 0;
    return all.slice(i, i + n).map((u) => ({ ...u }));
  },
  async findUserByEmail(email) { await wait(); return users.filter((u) => u.email === email.trim()).map((u) => ({ ...u })); },
  async updateUser(uid, data) { await wait(); Object.assign(users.find((u) => u.uid === uid), data); },
  async requestIntranet(uid, sol) { users.find((u) => u.uid === uid).solicitud = { ...sol, fecha: Date.now() }; },
  async resolveRequest(uid, ok, sol) {
    await wait(); const u = users.find((x) => x.uid === uid);
    if (ok) Object.assign(u, { rol: sol.rol, entidad: sol.entidad, avisos: { ...(u.avisos || {}), email: true } });
    u.solicitud = { ...u.solicitud, estado: ok ? 'aprobada' : 'rechazada' };
  },

  async listComms(role, isStaff, n = 20, before = null) {
    await wait();
    return comms.filter((c) => (isStaff || c.destinatarios.includes(role)) && (!before || c.fecha < before))
      .sort((a, b) => b.fecha - a.fecha).slice(0, n);
  },
  async getComm(id) { return comms.find((c) => c.id === id) || null; },
  async addComm(data, uid) { comms.push({ id: 'c' + Date.now(), ...data, autor: uid, fecha: Date.now() }); },
  async deleteComm(id) { comms = comms.filter((c) => c.id !== id); },

  async getCalendarIndex() {
    await wait();
    return { actual: '26-27', temporadas: [{ id: '25-26', nombre: '2025-2026' }, { id: '26-27', nombre: '2026-2027' }] };
  },
  async getCalendar(id) { await wait(); return { competiciones: DEMO_CALENDAR[id] || [], actualizado: Date.now() }; },

  async getPage(id) { await wait(60); return pages[id] || null; },
  async savePage(id, data) { await wait(); pages[id] = data; },
  // ---------- v11 (modo prueba) ----------
  async callScript(action, d) {
    await wait(300);
    if (action === 'km') { const h = [...(d.origen + d.destino)].reduce((a, c) => a + c.charCodeAt(0), 0); return { ok: true, km: 10 + (h % 90) }; }
    if (action === 'subir') { const id = 'demo-' + (++fileN); files[id] = d; return { ok: true, id }; }
    if (action === 'ver') { const f = files[d.fileId]; if (!f) throw new Error('Archivo de prueba no disponible'); return { ok: true, ...f }; }
    return { ok: true };
  },
  async saveMyPayData(uid, datosPago) { users.find((u) => u.uid === uid).datosPago = datosPago; },
  async nextLiqNumber(year) { liqN++; return `${year}-${String(liqN).padStart(4, '0')}`; },
  async addLiq(d) { const id = 'l' + Date.now(); liqs.push({ id, ...d, estado: 'pendiente', reenviada: false, fecha: Date.now() }); return id; },
  async resendLiq(id, d) { Object.assign(liqs.find((x) => x.id === id), d, { estado: 'pendiente', reenviada: true, fecha: Date.now() }); },
  async correctLiq(id, d) { Object.assign(liqs.find((x) => x.id === id), d, { estado: 'correccion' }); },
  async acceptLiq(id) { Object.assign(liqs.find((x) => x.id === id), { estado: 'aceptada' }); },
  async listMyLiqs(uid) { await wait(); return clone(liqs.filter((x) => x.uid === uid)); },
  async listLiqs() { await wait(); return clone(liqs); },
  async getLiq(id) { await wait(); return clone(liqs.find((x) => x.id === id) || null); },
  async addConsulta(d) { const id = 'q' + Date.now(); consultas.push({ id, ...d, estado: 'enviada', fecha: Date.now() }); return id; },
  async listMyConsultas(uid) { await wait(); return clone(consultas.filter((x) => x.uid === uid)); },
  async listConsultas() { await wait(); return clone(consultas); },
  async getConsulta(id) { await wait(); return clone(consultas.find((x) => x.id === id) || null); },
  async answerConsulta(id, respuesta) { Object.assign(consultas.find((x) => x.id === id), { estado: 'respondida', respuesta, fechaRespuesta: Date.now() }); },
  async markConsultaLeida(id) { consultas.find((x) => x.id === id).leida = true; },
  async listCarpetas(t, c) { await wait(); return clone(carpetas.filter((x) => x.temporada === t && x.colectivo === c)); },
  async addCarpeta(d) { carpetas.push({ id: 'f' + (++fileN), ...d }); },
  async updateCarpeta(id, d) { Object.assign(carpetas.find((x) => x.id === id), d); },
  async deleteCarpeta(id) { carpetas = carpetas.filter((x) => x.id !== id); },
  async listDocumentos(t, c) { await wait(); return clone(documentos.filter((x) => x.temporada === t && x.colectivo === c)); },
  async addDocumento(d) { documentos.push({ id: 'd' + (++fileN), ...d, fecha: Date.now() }); },
  async deleteDocumento(id) { documentos = documentos.filter((x) => x.id !== id); },
  async getRecords() { await wait(); return { lista: DEMO_RECORDS, actualizado: Date.now() }; },
  async getCircularesIndex() { await wait(); return { actual: '2026-2027', temporadas: ['2026-2027'] }; },
  async getCirculares() { await wait(); return { ...DEMO_CIRCULARES, actualizado: Date.now() }; },
};
