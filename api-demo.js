import { DEMO_CALENDAR } from './demo-calendar.js';
import { DEMO_RECORDS, DEMO_CIRCULARES } from './demo-data.js';
import { demoLehiaketak } from './demo-lehiaketak.js';   // v26
import { bqDe, claveBq } from './buscar.js';   // v27.14
// =====================================================================
//  MODO PRUEBA: simula Firebase para poder ver la app sin configurarlo.
//  Cualquier acceso entra como administrador. Nada se guarda de verdad.
// =====================================================================
let listener = () => {};
let current = null;

const now = Date.now();
let users = [
  { uid: 'u2', email: 'kluba@adibidea.eus', nombre: 'Miren', apellidos: 'Larrañaga', telefono: '943 000 000', rol: 'club', roles: ['club'], club: 'Zarautz Balea', clubId: 'zarautz-balea', entidad: 'Zarautz Balea', idioma: 'es' },
  { uid: 'u3', email: 'teknikaria@adibidea.eus', nombre: 'Ane', apellidos: 'Etxeberria', telefono: '600 333 444', rol: 'tecnico', roles: ['tecnico', 'ctgn'], sexo: 'F', club: 'Zarautz Balea', clubId: 'zarautz-balea', entidad: 'Zarautz Balea', idioma: 'eu' },
  { uid: 'u4', email: 'usuario@ejemplo.com', nombre: 'Jon', apellidos: 'Pérez Agirre', telefono: '600 111 222', rol: 'usuario', roles: ['usuario'], entidad: '', idioma: 'es',
    solicitud: { roles: ['tecnico', 'ctgn', 'juez'], rol: 'tecnico', club: 'Hernani KE', entidad: 'Hernani KE', sexo: 'M', consentSalud: true, estado: 'pendiente', fecha: Date.now() - 7200e3 } },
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
globalThis.__gifDemoRol = (rol) => { const u = users.find((x) => x.uid === 'demo'); if (!u) return; const rs = String(rol).split(','); u.roles = rs; u.rol = rs[0]; if (rs.includes('club') || rs.includes('tecnico')) { u.club = 'Zarautz Balea'; u.clubId = 'zarautz-balea'; } };
globalThis.__gifDemoSet = (d) => { const u = users.find((x) => x.uid === 'demo'); if (u) Object.assign(u, d); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const files = {}; let fileN = 0; let liqN = 0;
const cnt = {}; const cols = { ctgnAtletas: [{ id: 'u3', nombre: 'Ane Etxeberria', sexo: 'F', club: 'Zarautz Balea', activo: true }],
  waterpolo: [], directos: [] };
// v24: datos inventados (Selección guipuzcoana, valoraciones de sedes, quejas con tema)
{
  const now = Date.now();
  cols.seleccionDeportistas = [{ id: 'sd1', nombre: 'Iker Larrañaga', apellidos: '', club: 'CD Bidasoa XXI', nac: '2010', sexo: 'M', disc: 'nat' }, { id: 'sd2', nombre: 'Ane Iturrioz', apellidos: '', club: 'Zarautz Balea', nac: '2011', sexo: 'F', disc: 'nat' }];
  // v25: formación y Promoción escolar (datos inventados)
  cols.formCursos = [
    { id: 'fc1', sec: 'nat', tipo: 'curso', modalidad: 'pres', titulo_eu: 'Igeriketa begirale ikastaroa · 1. maila', titulo_es: 'Curso de monitor/a de natación · Nivel 1', desc_eu: 'Oinarrizko prestakuntza.', desc_es: 'Formación básica para dar clases de natación.', publico: ['tec', 'dep'], req_eu: '16 urte beteta.', req_es: 'Tener 16 años cumplidos.',
      sesiones: [{ d: '2027-02-06', i: '09:00', f: '14:00' }, { d: '2027-02-13', i: '09:00', f: '14:00' }], lugar: { id: 'paco-yoldi-kiroldegia--donostia', nombre: 'Paco Yoldi kiroldegia', localidad: 'Donostia' }, plazas: 24, inscritos: 19, precio: 90, insDesde: '2026-12-01', insHasta: '2027-01-31', espera: true, prof: 'Ane Etxeberria', mail: 'info@gif.eus', diploma: true, estado: 'publicado', temporada: '2026-27' },
    { id: 'fc2', sec: 'wp', tipo: 'curso', modalidad: 'pres', titulo_eu: 'Waterpoloko epaile ikastaroa', titulo_es: 'Curso de árbitro/a de waterpolo', publico: ['todos'], sesiones: [{ d: '2027-02-27', i: '09:30', f: '13:30' }], lugarTxt: 'Benta Berri kiroldegia (Donostia)', plazas: 2, inscritos: 2, precio: 0, espera: true, estado: 'publicado', temporada: '2026-27' }];
  cols.formEscolar = [
    { id: 'fe1', centro: 'Ikastetxe Adibidea BHI', uid: 'x1', curso: '2026-27', estado: 'conf', acept: true, clases: [{ e: 'dbh', c: '2.', n: '2. B', a: 24, d: '2027-03-02', i: '10:00', f: '11:30' }] },
    { id: 'fe2', centro: 'Herriko Eskola', uid: 'x2', curso: '2026-27', estado: 'pend', acept: false, clases: [{ e: 'lh', c: '5.', n: '5. A', a: 25, d: '2027-03-09', i: '09:30', f: '11:00' }] }];
  cols.formEscolarPriv = [{ id: 'fe1', uid: 'x1', prof: 'Nerea Ejemplo', mail: 'nerea@ejemplo.eus', tel: '600 111 222', presupuesto: { id: 'demo', nombre: 'PRES-001.pdf' } }, { id: 'fe2', uid: 'x2', prof: 'Iker Ejemplo', mail: 'iker@ejemplo.eus', tel: '600 333 444' }];
  cols.selecciones = [{ id: 'sel1', disc: 'nat', comp: 'Autonomien arteko txapelketa (adibidea)', fechaComp: '2027-01-16', fechaFin: '2027-01-17', lugar: 'Castelló', categorias: ['Infantil', 'Junior'],
    deportistas: [{ nombre: 'Iker Larrañaga', club: 'CD Bidasoa XXI', nac: '2010', sexo: 'M', pruebas: ['100 L', '200 L'] }, { nombre: 'Ane Iturrioz', club: 'Zarautz Balea', nac: '2011', sexo: 'F', pruebas: ['200 X'] }],
    partidos: [], concentracion: { hora: '07:30', lugar: 'Anoeta', transporte: 'Autobusa' }, obs: '', adjunto: null, autor: 'u9', autorNombre: 'Hautatzailea (adibidea)', notificado: true, fecha: now - 864e5 }];
  cols.valoraciones = [1, 2, 3, 4].map((k) => ({ id: 'val0' + k, ck: 'x', comp: 'Neguko Liga (adibidea)', compId: 'x', fecha: now - k * 864e5, lugar: k % 2 ? 'Tolosa' : 'Hernani', kd: k % 2 ? 'Usabal kiroldegia' : 'Udal kiroldegia',
    org: k % 2 ? 'Tolosaldea IKT' : 'Hernani KE', orgClubId: k % 2 ? 'tolosaldea-ikt' : 'hernani-ke', grupo: ['familia', 'deportista', 'tecnico', 'familia'][k - 1],
    r: { acc: 3 + (k % 2), grad: 2 + k % 3, comp: 4, cal: 3, vest: 2 + (k % 2), wc: 3, temp: 2, cafe: 0, hor: 4, mega: 3, org: 4, general: 3 + (k % 2) }, coment: k === 1 ? 'Harmailetan beroa (adibidea)' : '', oculto: false }));
}
// v21: datos inventados para probar la solicitud de sede y los deportistas promesa
{
  const d0 = new Date(); const iso = (n) => { const d = new Date(d0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const ts = (n, fin) => new Date(iso(n) + (fin ? 'T23:59:59' : 'T00:00:00')).getTime();
  const y = d0.getMonth() >= 9 ? d0.getFullYear() : d0.getFullYear() - 1; const T = `${y + 1}-${String(y + 2).slice(2)}`;
  (cols.config ||= []).push({ id: 'promesas', temporada: String(d0.getFullYear() + 1), abre: iso(-10), cierra: iso(30), abreTs: ts(-10), cierraTs: ts(30, 1) });
  cols.sedesTemporada = [{ id: T, temporada: T, abre: iso(-5), cierra: iso(40), abreTs: ts(-5), cierraTs: ts(40, 1), fase: 0, prop: {}, historial: [] }];
  cols.sedesSolicitudes = [
    { id: `${T}_hernani-ke`, temporada: T, clubId: 'hernani-ke', club: 'Hernani KE', autorNombre: 'Ainhoa Ejemplo', como: 'club', fechaEnvio: Date.now() - 3 * 864e5,
      comps: { 'neguko-junior-senior': { s: true, o: true, piscina: 'Piscina municipal de ejemplo (Hernani)', calles: 6, obs: '' }, 'open-p50': { s: false, o: true, piscina: '', calles: 0, obs: 'Organizamos aunque la sede sea otra.' } } },
    { id: `${T}_cd-bidasoa-xxi`, temporada: T, clubId: 'cd-bidasoa-xxi', club: 'CD Bidasoa XXI', autorNombre: 'Iñigo Ejemplo', como: 'tecnico', fechaEnvio: Date.now() - 2 * 864e5,
      comps: { 'open-p50': { s: true, o: false, piscina: 'Piscina de 50 m de ejemplo', calles: 8, obs: 'Solo sede.' }, udaberri: { s: true, o: true, piscina: 'Polideportivo de ejemplo (Irun)', calles: 6, obs: 'Preferimos el 2.º fin de semana de mayo.' } } },
  ];
  const yr = String(d0.getFullYear() + 1); const base = { temporada: yr, clubId: 'zarautz-balea', club: 'Zarautz Balea', autorNombre: 'Ander Ejemplo', como: 'tecnico', enviada: Date.now() - 864e5,
    ent: { nombre: 'Ander', ap1: 'Ejemplo', ap2: 'Ejemplo', sexo: 'M', movil: '600 000 000', tel: '', email: 'entrenador@ejemplo.eus' }, clubProv: 'Gipuzkoa', clubMuni: 'Zarautz', edad: '', nivel: '', otros: '', obs: '' };
  cols.promesas = [
    { ...base, id: 'pr1', modalidad: 'natacion', estado: 'solicitada', motivo: '', dep: { dni: '', tipo: 'alta', ap1: 'Ejemplo', ap2: 'Uno', nombre: 'Nora', sexo: 'F', nac: '2012-03-12', domicilio: '', provincia: 'Gipuzkoa', municipio: 'Zarautz', cp: '', tel: '', movil: '', email: '' },
      meritos: [{ puesto: '3', prueba: '200 mariposa', cat: 'Infantil', comp: 'Campeonato de ejemplo', fecha: iso(-150), lugar: 'Ciudad de ejemplo' }] },
    { ...base, id: 'pr2', modalidad: 'natacion', estado: 'no', motivo: 'No cumple el criterio de nivel de su categoría (ejemplo).', dep: { dni: '', tipo: 'renovacion', ap1: 'Ejemplo', ap2: 'Dos', nombre: 'Unai', sexo: 'M', nac: '2011-07-02', domicilio: '', provincia: 'Gipuzkoa', municipio: 'Zarautz', cp: '', tel: '', movil: '', email: '' }, meritos: [] },
    { ...base, id: 'pr3', modalidad: 'artistica', estado: 'pendiente', motivo: '', dep: { dni: '', tipo: 'alta', ap1: 'Ejemplo', ap2: 'Tres', nombre: 'Maddi', sexo: 'F', nac: '2013-01-20', domicilio: '', provincia: 'Gipuzkoa', municipio: 'Zarautz', cp: '', tel: '', movil: '', email: '' }, meritos: [] },
  ];
}
// v22: un aviso de ejemplo para la pantalla emergente
cols.avisosApp = [{ id: 'av1', activo: true, creado: Date.now() - 3600e3, colectivos: [], desde: '', hasta: '', desdeTs: 0, hastaTs: 0, imagen: '',
  titulo_eu: 'Adibidea: irteeren eta biraketen klinika', titulo_es: 'Ejemplo: clínic de salidas y virajes',
  texto_eu: '13 eta 17 urte bitarteko kirolarientzako saio teknikoa.', texto_es: 'Sesión técnica para deportistas de 13 a 17 años.', destino: { tipo: 'app', ruta: 'nat-calendario' } }];
// v23: datos inventados (nombres ficticios) para el estamento arbitral y las bajas y relevos
{
  const t = Date.now(); const H = 3600e3;
  cols.arbFichas = [{ id: 'j1', uid: 'j1', nombre: 'Ane Ejemplo', zona: 'z2', activo: true, funciones: ['arbitro'] }, { id: 'j2', uid: 'j2', nombre: 'Jon Muestra', zona: 'z2', activo: true, funciones: ['salidas', 'crono-ele'] }];
  cols.arbEncuestas = [{ id: 'en1', para: 'general', titulo: 'Liga de ejemplo · 2.ª jornada', sesiones: [{ id: 's1', t: 'Sábado · mañana (9:00)' }, { id: 's2', t: 'Sábado · tarde (16:00)' }], nota: '', publicaTs: t - 2 * H, cierreTs: t + 5 * 24 * H, avisoPub: true, rec24: false, rec1: false, fecha: t - 2 * H }];
  cols.arbRespuestas = [{ id: 'en1_j1', enc: 'en1', uid: 'j1', nombre: 'Ane Ejemplo', resp: { s1: 'si', s2: 'no' }, comentario: '', cuando: t - H }];
  cols.arbIncidencias = [{ id: 'in1', uid: 'j2', nombre: 'Jon Muestra', anonimo: true, comp: { nombre: 'Trofeo de ejemplo' }, prueba: '3 · 50 libre', serie: '7', tipo: 'descalif', texto: 'En la calle 4 aparece una descalificación que no fue (ejemplo).', adjuntos: [], estado: 'recibida', fecha: t - 3 * H }];
  cols.arbTemas = [{ id: 't1', titulo: '¿Viraje de braza con una mano?', texto: 'Duda de ejemplo para la comunidad.', anonimo: true, nombre: '', nResp: 0, cuando: t - 5 * H, ultimo: t - 5 * H }];
  cols.arbAutoria = [{ id: 't1', uid: 'j2', nombre: 'Jon Muestra', anonimo: true }];
  const ev = (id, n, dist, estilo, rc, gen, nh) => ({ id, n, ses: 1, dist, estilo, rc, gen, heats: Array.from({ length: nh }, (_, i) => ({ id: id + 'h' + (i + 1), n: i + 1 })) });
  cols.bajasMeets = [{ id: 'bm1', nombre: 'Trofeo de Navidad de ejemplo', lugar: 'Piscina de ejemplo', fechaIni: new Date(t + 2 * 24 * H).toISOString().slice(0, 10), inicio: '', cierreTs: t + 2 * 24 * H, activo: true,
    eventos: [ev('e1', 1, 50, 'BACK', 1, '', 6), ev('e3', 3, 50, 'FREE', 1, '', 13), ev('e8', 8, 25, 'MEDLEY', 8, 'X', 2), ev('e9', 9, 50, 'MEDLEY', 4, 'M', 2)],
    clubes: [{ club: 'Zarautz Balea', clubId: 'zarautz-balea' }], fecha: t }];
  const at = ['Uxue Ejemplo F', 'Mikel Muestra M', 'Nora Prueba F', 'Iker Ficticio M', 'Maialen Ejemplo F', 'Unai Muestra M', 'Leire Prueba F', 'Ander Ficticio M'].map((x, i) => { const [nom, ap, gen] = x.split(' '); return { id: 'a' + i, nom, ap, gen }; });
  cols['bajasMeets/bm1/clubes'] = [{ id: 'zarautz-balea', clubId: 'zarautz-balea', club: 'Zarautz Balea', atletas: at,
    entries: [{ a: 'a0', e: 'e3', hh: 'e3h7', l: 2 }, { a: 'a1', e: 'e3', hh: 'e3h7', l: 5 }, { a: 'a0', e: 'e1', hh: 'e1h2', l: 3 }, { a: 'a2', e: 'e1', hh: 'e1h4', l: 1 }],
    relevos: [{ e: 'e8', hh: 'e8h1', l: 3, gen: 'X', num: '1', pos: [] }, { e: 'e9', hh: 'e9h2', l: 4, gen: 'M', num: '1', pos: [] }] }];
  cols.bajasRelevos = [];
}
let liqs = []; let consultas = []; let carpetas = []; let documentos = [];
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
// v18: datos inventados del CTGN para probar los informes visuales (modo prueba)
globalThis.__gifDemoCTGN = (dias = 140, yo = null) => {
  let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const iso = (d) => d.toISOString().slice(0, 10); const hoy = new Date(); hoy.setHours(12);
  const A = [[yo || 'u3', 'Ane Etxeberria', 'F'], ['d2', 'Iker Lasa', 'M'], ['d3', 'Maialen Garmendia', 'F'], ['d4', 'Jon Arrieta', 'M'], ['d5', 'Leire Otaegi', 'F'], ['d6', 'Unai Zubizarreta', 'M']];
  cols.ctgnAtletas = A.map(([id, nombre, sexo]) => ({ id, nombre, sexo, club: 'Zarautz Balea', activo: true }));
  cols.ctgnBienestar = []; cols.ctgnRM = []; cols.ctgnCiclo = [];
  const cl = (v) => Math.max(1, Math.min(5, Math.round(v)));
  A.forEach(([id, , sexo], k) => {
    const bc = 3.2 + rnd() * 0.8; const cyc = {}; const off = Math.floor(rnd() * 28);
    for (let i = dias; i >= 0; i--) {
      const d = new Date(hoy); d.setDate(d.getDate() - i); const dia = iso(d); const w = (d.getDay() + 6) % 7;
      if (sexo === 'F') { const c = (dias - i + off) % 28; if (c === 0) cyc[dia] = 'reg'; else if (c === 4) cyc[dia] = 'fin'; else if (c === 26) cyc[dia] = 'pre'; }
      if (rnd() < 0.1) continue;
      const tipo = w === 6 ? 'descanso' : (w === 5 && rnd() < 0.25 ? 'competicion' : 'entrenamiento');
      const pc = cl(bc + (rnd() - 0.5) * 2); const pa = cl(bc + 0.3 + (rnd() - 0.5) * 2);
      if (tipo === 'descanso') { cols.ctgnBienestar.push({ id: `${id}_${dia}_d`, uid: id, dia, s: 0, tipo, rest: { c: pc, a: pa } }); continue; }
      const e = Math.max(1, Math.min(10, Math.round(5 + (rnd() - 0.5) * 5 + (tipo === 'competicion' ? 2 : 0)))); const m = tipo === 'competicion' ? 150 : 60 + Math.round(rnd() * 60);
      cols.ctgnBienestar.push({ id: `${id}_${dia}_1`, uid: id, dia, s: 1, tipo, pre: { c: pc, a: pa }, post: { c: cl(pc - 0.6 + (rnd() - 0.5)), a: cl(pa + (rnd() - 0.5)), e, m, carga: e * m } });
      if (i % 14 === 3) ['Press banca', 'Sentadilla', 'Power clean'].forEach((x, j) => { const reps = [3, 5, 8][Math.floor(rnd() * 3)]; const kg = Math.round((40 + j * 15 + k * 3) * (1 + (dias - i) / dias * 0.12) / (1 + reps / 30) * 2) / 2;
        cols.ctgnRM.push({ id: 'rm' + (++fileN), uid: id, dia, ejercicio: x, kg, reps, rm: Math.round(kg * (1 + reps / 30) * 10) / 10 }); });
    }
    if (sexo === 'F') cols.ctgnCiclo.push({ id, dias: cyc });
  });
  return cols.ctgnBienestar.length;
};

{ const dl = demoLehiaketak(); const { _ctgnLk, _bienLk, ...resto } = dl; Object.assign(cols, resto);   // v26: competiciones de prueba (datos inventados)
  cols.ctgnAtletas = [...(cols.ctgnAtletas || []), ..._ctgnLk]; cols.ctgnBienestar = [...(cols.ctgnBienestar || []), ..._bienLk]; }   // v27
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

  async getProfile(uid) { const u = users.find((x) => x.uid === uid); return u || null; },
  async createProfile(user, data, solicitud, version) {
    // en modo prueba el primer usuario es administrador para poder ver todo
    let rol = 'admin'; try { rol = localStorage.getItem('gif-demo-rol') || 'admin'; } catch {}
    const rs = rol.split(',');
    const p = { uid: user.uid, email: user.email, ...data, avisos: { email: !!data.avisos?.email, push: false }, rol: rs[0], roles: rs, entidad: 'GIF-FGN', solicitud: null,
      ...(rs.includes('club') || rs.includes('tecnico') ? { club: 'Zarautz Balea', clubId: 'zarautz-balea' } : {}), ...(rs.includes('ctgn') ? { sexo: 'F' } : {}),
      consentimiento: { version, fecha: Date.now() } };
    users.unshift(p);
    return p;   // misma ficha: las pruebas pueden cambiarla en caliente
  },
  async updateConsent(uid, version) { users.find((u) => u.uid === uid).consentimiento = { version, fecha: Date.now() }; },
  async updateMyTz(uid, tz) { users.find((u) => u.uid === uid).tz = tz; },
  async updateMyAvisos(uid, avisos) { users.find((u) => u.uid === uid).avisos = avisos; },
  async updateMyPhoto(uid, foto) { await wait(); users.find((u) => u.uid === uid).foto = foto; },
  async enablePush(uid) { await wait(); this._push = true; users.find((u) => u.uid === uid).avisos.push = true; return 'demo'; },
  async disablePush(uid) { this._push = false; users.find((u) => u.uid === uid).avisos.push = false; },
  pushHere() { return !!this._push; },
  async updateMyProfile(uid, data) { Object.assign(users.find((u) => u.uid === uid), data); },
  async deleteMyAccount() { users = users.filter((u) => u.uid !== current.uid); current = null; listener(null); },

  async listPending() { await wait(); return users.filter((u) => u.solicitud?.estado === 'pendiente').map((u) => ({ ...u })); },
  async countPending() { return (await this.listPending()).length; },
  async listUsersBy(roles, after = null, n = 50) {
    await wait();
    const all = users.filter((u) => (u.roles || [u.rol]).some((r) => roles.includes(r)));
    const i = after ? all.findIndex((u) => u.uid === after.uid) + 1 : 0;
    return all.slice(i, i + n).map((u) => ({ ...u }));
  },
  async countUsers(roles = null) { await wait(); return roles ? users.filter((u) => (u.roles || [u.rol]).some((r) => roles.includes(r))).length : users.length; },
  async searchUsers(q, n = 50) { await wait(); const k = claveBq(q); return k ? users.filter((u) => bqDe(u).includes(k)).slice(0, n).map((u) => ({ ...u })) : []; },   // v27.14
  async findUserByEmail(email) { await wait(); return users.filter((u) => u.email === email.trim()).map((u) => ({ ...u })); },
  async updateUser(u, data) { await wait(); Object.assign(users.find((x) => x.uid === u.uid), data); },
  async deleteUserAdmin(uid) { await wait(); users = users.filter((u) => u.uid !== uid); return { ok: true, acceso: true }; },
  async setMySexo(uid, sexo) { users.find((u) => u.uid === uid).sexo = sexo; const a = (cols.ctgnAtletas || []).find((x) => x.id === uid); if (a) a.sexo = sexo; },
  async requestIntranet(uid, sol) { users.find((u) => u.uid === uid).solicitud = { ...sol, fecha: Date.now() }; },
  async resolveRequest(x, ok) {
    await wait(); const u = users.find((y) => y.uid === x.uid); const s = u.solicitud || {};
    if (ok.length) {
      const roles = [...new Set([...(u.roles || [u.rol]), ...ok])].filter((r) => r !== 'usuario');
      Object.assign(u, { roles, rol: roles[0], entidad: s.entidad || u.entidad, avisos: { ...(u.avisos || {}), email: true } });
      if (s.club) Object.assign(u, { club: s.club, clubId: s.club.toLowerCase().replace(/[^a-z0-9]+/g, '-') });
      if (ok.includes('ctgn')) u.sexo = s.sexo;
    }
    u.solicitud = { ...s, estado: ok.length ? 'aprobada' : 'rechazada' };
  },

  async listComms(roles, isStaff, n = 20, before = null) {
    await wait(); roles = ['usuario', ...[].concat(roles)].filter((r) => !['admin', 'personal', 'presidente'].includes(r));
    return comms.filter((c) => (isStaff || c.destinatarios.some((d) => roles.includes(d))) && (!before || c.fecha < before))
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
    if (action === 'papelera') return { ok: true, borrados: (d.ids || []).length };
    if (action === 'borrarPropio') { const { col, id } = d.ref || {}; const rm = (l) => l.filter((x) => x.id !== id);   // v19
      if (col === 'liquidaciones') { const l = liqs.find((x) => x.id === id); if (l?.estado === 'aceptada') throw new Error('Una liquidación aceptada no se puede borrar'); liqs = rm(liqs); }
      else if (col === 'consultas') consultas = rm(consultas); else if (col === 'comunicaciones') comms = rm(comms); else if (cols[col]) cols[col] = rm(cols[col]);
      return { ok: true, archivos: 0 }; }
    if (action === 'drive') {   // v20: explorador del Drive de info@gif.eus (datos de prueba)
      const T = { '': [['sd1', '2.- KONTABILITATEA', 'd'], ['sd2', '12.- MULTIMEDIA', 'd'], ['my', 'Mi unidad', 'f']], my: [['arb', 'Estamento arbitral 26-27', 'f'], ['asm', 'Asamblea General', 'f'], ['g1', 'Memoria 2025-26.pdf', 'application/pdf', 820000]],
        arb: [['nor', 'Normativas', 'f'], ['r1', 'Reglamento natación RFEN 2026.pdf', 'application/pdf', 2100000], ['r2', 'Circular vocalía nº 3.pdf', 'application/pdf', 480000], ['r3', 'Designaciones enero.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 35000], ['r4', 'Guía acta digital.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 210000]],
        asm: [['a1', 'Acta Asamblea 2026-06.pdf', 'application/pdf', 300000], ['a2', 'Presupuesto 2027.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 50000]], sd1: [['k1', 'Cuentas 2025.pdf', 'application/pdf', 400000]], sd2: [['asm', 'Asamblea General', 'f']], nor: [] };
      const NM = { sd1: '2.- KONTABILITATEA', sd2: '12.- MULTIMEDIA', my: 'Mi unidad', arb: 'Estamento arbitral 26-27', asm: 'Asamblea General', nor: 'Normativas' };
      const it = (x) => ({ id: x[0], name: x[1], folder: x[2] === 'f' || x[2] === 'd', drive: x[2] === 'd', mime: x[2].length > 1 ? x[2] : '', size: x[3] || 0, mod: Date.now() - 864e5 * 9 });
      if (d.q) { const q = d.q.toLowerCase(); return { ok: true, path: [], items: Object.values(T).flat().filter((x) => x[1].toLowerCase().includes(q)).map(it) }; }
      const id = d.folderId || ''; return { ok: true, path: id ? [{ id, name: NM[id] || id }] : [], items: (T[id] || []).map(it) };
    }
    if (action === 'ocr') return { ok: true, texto: 'Calentamiento 400 libre\n8x50 técnica\nPrincipal: 10x100 a 1:40' };
    if (action === 'traducir') return { ok: true, textos: d.textos.map((x) => `[${d.a.toUpperCase()}] ${x}`) };
    if (action === 'subir') { const id = 'demo-' + (++fileN); files[id] = d; return { ok: true, id }; }
    if (action === 'ver') { const f = files[d.fileId]; if (!f) throw new Error('Archivo de prueba no disponible'); return { ok: true, ...f }; }
    return { ok: true };
  },
  async saveMyPayData(uid, datosPago) { users.find((u) => u.uid === uid).datosPago = datosPago; },
  async saveMyFiscal(uid, datosFiscales) { users.find((u) => u.uid === uid).datosFiscales = datosFiscales; },
  async nextCounter(name) { cnt[name] = (cnt[name] || 0) + 1; return cnt[name]; },
  async colList(name, filtros = [], orden = null) {
    await wait(60);
    const ok = (o, [a, op, b]) => { const v = a === '__name__' ? o.id : a.split('.').reduce((x, k) => x?.[k], o);
      return op === '==' ? v === b : op === 'in' ? b.includes(v) : op === 'array-contains' ? (v || []).includes(b) : op === '>=' ? v >= b : op === '<=' ? v <= b : op === '<' ? v < b : op === '>' ? v > b : op === '!=' ? v !== b : true; };
    let l = (name === 'comunicaciones' ? comms : (cols[name] || [])).filter((o) => filtros.every((f) => ok(o, f)));
    if (orden) l = l.sort((a, b) => (a[orden[0]] > b[orden[0]] ? 1 : -1) * (orden[1] === 'desc' ? -1 : 1));
    return clone(l);
  },
  async colGet(name, id) { await wait(40); return clone((cols[name] || []).find((o) => o.id === id) || null); },
  async valorar(marcaId, d) { (cols.valoracionesHechas ||= []).push({ id: marcaId, ck: d.ck }); (cols.valoraciones ||= []).push({ id: 'val' + (++fileN), ...clone(d) }); },
  async colAdd(name, d) { const id = name.slice(0, 3) + (++fileN); (cols[name] ||= []).push({ id, ...clone(d), fecha: Date.now() }); return id; },
  // v26: como Firestore, rechaza listas dentro de listas
  _sinListasAnidadas(v, enLista = false) { if (Array.isArray(v)) { if (enLista) throw new Error('Nested arrays are not supported (modo prueba)'); v.forEach((x) => this._sinListasAnidadas(x, true)); } else if (v && typeof v === 'object') Object.values(v).forEach((x) => this._sinListasAnidadas(x, false)); },
  async colSet(name, id, d, merge = true) { this._sinListasAnidadas(d); const l = (cols[name] ||= []); const o = l.find((x) => x.id === id);
    if (o && merge) Object.assign(o, clone(d), { actualizado: Date.now() }); else { if (o) l.splice(l.indexOf(o), 1); l.push({ id, ...clone(d), actualizado: Date.now() }); } },
  async colUpdate(name, id, d) { const o = (cols[name] || []).find((x) => x.id === id);
    for (const [k, v] of Object.entries(clone(d))) { const ks = k.split('.'); let t = o; while (ks.length > 1) { const kk = ks.shift(); t = t[kk] ||= {}; } t[ks[0]] = v; } },
  async colPush(name, id, field, item) { const o = (cols[name] || []).find((x) => x.id === id); (o[field] ||= []).push(clone(item)); },
  async colDel(name, id) { cols[name] = (cols[name] || []).filter((x) => x.id !== id); },
  async colUnion(name, id, field, items) { const l = (cols[name] ||= []); let o = l.find((x) => x.id === id); if (!o) { o = { id }; l.push(o); } const s = new Set(o[field] || []); items.forEach((x) => s.add(x)); o[field] = [...s]; },
  async colBatch(ops) { for (const o of ops) { if (o.data) await this.colSet(o.col, o.id, o.data, o.merge !== false); if (o.union) await this.colUnion(o.col, o.id, o.union[0], o.union[1]); } },
  now() { return Date.now(); },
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
  async addCarpeta(d) { const id = 'f' + (++fileN); carpetas.push({ id, ...d }); return id; },
  async updateCarpeta(id, d) { Object.assign(carpetas.find((x) => x.id === id), d); },
  async deleteCarpeta(id) { carpetas = carpetas.filter((x) => x.id !== id); },
  async listDocumentos(t, c) { await wait(); return clone(documentos.filter((x) => x.temporada === t && x.colectivo === c)); },
  async addDocumento(d) { documentos.push({ id: 'd' + (++fileN), ...d, fecha: Date.now() }); },
  async deleteDocumento(id) { documentos = documentos.filter((x) => x.id !== id); },
  async getRecords() { await wait(); return { lista: DEMO_RECORDS, anteriores: {}, actualizado: Date.now() }; },
  async getCircularesIndex() { await wait(); return { actual: '2026-2027', temporadas: ['2026-2027'] }; },
  async getCirculares() { await wait(); return { ...DEMO_CIRCULARES, actualizado: Date.now() }; },
};
