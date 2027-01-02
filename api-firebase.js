// =====================================================================
//  Conexión con Firebase (registro de usuarios + base de datos Firestore)
// =====================================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { bqDe, claveBq } from './buscar.js';   // v27.14 (ítem 114)
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider, signInWithPopup, signInWithRedirect,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, updateProfile, signOut, reauthenticateWithPopup,
  reauthenticateWithCredential, deleteUser,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence,
  doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection,
  getDocs, query, where, orderBy, limit, startAfter, serverTimestamp, arrayUnion, arrayRemove, runTransaction,
  writeBatch, getCountFromServer,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

let auth, db, app, cfg;

const mapUser = (u) => u && ({
  uid: u.uid,
  email: u.email,
  displayName: u.displayName || '',
  emailVerified: u.emailVerified,
  provider: u.providerData[0]?.providerId === 'google.com' ? 'google' : 'password',
  photoURL: u.photoURL || '',
  created: u.metadata.creationTime,
  lastLogin: u.metadata.lastSignInTime,
});
const ms = (ts) => (ts?.toMillis ? ts.toMillis() : ts || 0);
const userFromDoc = (d) => {
  const u = d.data();
  const o = { uid: d.id, ...u, solicitud: u.solicitud ? { ...u.solicitud, fecha: ms(u.solicitud.fecha) } : null };
  Object.defineProperty(o, '_snap', { value: d, enumerable: false });
  return o;
};
const commFromDoc = (d) => ({ id: d.id, ...d.data(), fecha: ms(d.data().fecha) });
const liqFromDoc = (d) => ({ id: d.id, ...d.data(), fecha: ms(d.data().fecha) });
const consFromDoc = (d) => ({ id: d.id, ...d.data(), fecha: ms(d.data().fecha), fechaRespuesta: ms(d.data().fechaRespuesta) });
const fromDoc = (d) => { const o = { id: d.id, ...d.data() }; for (const k of ['fecha', 'actualizado', 'cerradoEn', 'firmadoEn']) if (o[k]) o[k] = ms(o[k]); return o; };
const clubId = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** v12: ficha de deportista del CTGN (la crea/actualiza el administrador/a al aprobar) */
async function syncCTGN(u, roles) {
  const ref = doc(db, 'ctgnAtletas', u.uid);
  if (roles.includes('ctgn')) await setDoc(ref, { nombre: [u.nombre, u.apellidos].filter(Boolean).join(' '), email: u.email || '', sexo: u.sexo || '', club: u.club || '', activo: true, actualizado: serverTimestamp() }, { merge: true });
  // v19.1: la administración no puede leer las fichas del CTGN; se marca inactiva sin leerla (si no existe, no pasa nada)
  else { try { await updateDoc(ref, { activo: false }); } catch (e) { if (e.code !== 'not-found') console.warn('ctgnAtletas', e.code); } }
}
const pageRef = (id) => (id === 'intranet' ? doc(db, 'intranet', 'pagina') : doc(db, 'paginas', id));
const googleProvider = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};

const colCarp = (c) => (c === 'junta' ? 'juntaCarpetas' : 'intranetCarpetas');   // v27.20
const colDocs = (c) => (c === 'junta' ? 'juntaDocs' : 'intranetDocs');

export default {
  async init(config) {
    cfg = config;
    const { vapidKey, ...options } = config; // la clave de notificaciones no forma parte de la configuración
    app = initializeApp(options);
    auth = getAuth(app);
    // v8: caché en el propio dispositivo para no volver a descargar lo mismo cada vez
    try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
    catch (e) { console.warn('Sin caché local', e); db = getFirestore(app); }
  },

  // ---------- Acceso ----------
  onAuth(cb) { return onAuthStateChanged(auth, (u) => cb(mapUser(u))); },

  async loginGoogle(lang) {
    auth.languageCode = lang;
    try { await signInWithPopup(auth, googleProvider()); }
    catch (e) {
      if (e.code === 'auth/popup-blocked') return signInWithRedirect(auth, googleProvider());
      throw e;
    }
  },
  async loginEmail(email, password) { await signInWithEmailAndPassword(auth, email, password); },
  async register(name, email, password, lang) {
    auth.languageCode = lang;
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(cred.user, { displayName: name });
    await sendEmailVerification(cred.user);
  },
  async resendVerification(lang) { auth.languageCode = lang; await sendEmailVerification(auth.currentUser); },
  async reloadUser() {
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true); // actualiza el permiso "correo verificado"
    return mapUser(auth.currentUser);
  },
  async resetPassword(email, lang) { auth.languageCode = lang; await sendPasswordResetEmail(auth, email); },
  // v20.1 (seguridad): al salir se borra la copia local de los datos (dispositivos compartidos) y se recarga la app
  async logout() {
    await signOut(auth);
    try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { console.warn('Caché local', e); }
    location.reload();
  },

  // ---------- Perfil y consentimiento ----------
  async getProfile(uid) {
    const snap = await getDoc(doc(db, 'usuarios', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { uid, ...d,
      consentimiento: { ...d.consentimiento, fecha: ms(d.consentimiento?.fecha) },
      solicitud: d.solicitud ? { ...d.solicitud, fecha: ms(d.solicitud.fecha) } : null };
  },
  /** Alta: datos personales + consentimiento + solicitud opcional de Intranet */
  async createProfile(user, { nombre, apellidos, telefono, idioma, avisos }, solicitud, version) {
    const data = {
      email: user.email, nombre, apellidos, telefono, rol: 'usuario', roles: ['usuario'], entidad: '', idioma,
      avisos: { email: !!avisos?.email, push: false },
      consentimiento: { version, fecha: serverTimestamp() },
    };
    if (solicitud) data.solicitud = { ...solicitud, fecha: serverTimestamp() };
    data.bq = bqDe(data);   // v27.14
    await setDoc(doc(db, 'usuarios', user.uid), data);
    return { uid: user.uid, ...data, consentimiento: { version, fecha: Date.now() },
      solicitud: solicitud ? { ...solicitud, fecha: Date.now() } : null };
  },
  async updateConsent(uid, version) {
    await updateDoc(doc(db, 'usuarios', uid), { consentimiento: { version, fecha: serverTimestamp() } });
  },
  async updateMyProfile(uid, { nombre, apellidos, telefono, idioma }) {
    let prev = {}; try { const sn = await getDoc(doc(db, 'usuarios', uid)); prev = sn.exists() ? sn.data() : {}; } catch {}
    await updateDoc(doc(db, 'usuarios', uid), { nombre, apellidos, telefono, idioma, bq: bqDe({ ...prev, nombre, apellidos, telefono }) });   // v27.14
  },
  /** v13: zona horaria del dispositivo (recordatorios e informes a la hora local) */
  async updateMyTz(uid, tz) { await updateDoc(doc(db, 'usuarios', uid), { tz }); },
  async updateMyAvisos(uid, avisos) { await updateDoc(doc(db, 'usuarios', uid), { avisos }); },
  async updateMyPhoto(uid, foto) { await updateDoc(doc(db, 'usuarios', uid), { foto }); },

  /** Pide permiso y registra este dispositivo para recibir notificaciones */
  async enablePush(uid) {
    if (!cfg.vapidKey) throw Object.assign(new Error('no-vapid'), { code: 'push/no-config' });
    const { getMessaging, getToken, isSupported } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js');
    if (!(await isSupported())) throw Object.assign(new Error('unsupported'), { code: 'push/unsupported' });
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw Object.assign(new Error('denied'), { code: 'push/denied' });
    const registration = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), { vapidKey: cfg.vapidKey, serviceWorkerRegistration: registration });
    await updateDoc(doc(db, 'usuarios', uid), { tokens: arrayUnion(token), 'avisos.push': true });
    try { localStorage.setItem('gif-push-token', token); } catch {}
    return token;
  },
  async disablePush(uid) {
    let token = null;
    try { token = localStorage.getItem('gif-push-token'); localStorage.removeItem('gif-push-token'); } catch {}
    const data = { 'avisos.push': false };
    if (token) data.tokens = arrayRemove(token);
    await updateDoc(doc(db, 'usuarios', uid), data);
  },
  pushHere() { try { return !!localStorage.getItem('gif-push-token') && Notification.permission === 'granted'; } catch { return false; } },

  async requestIntranet(uid, solicitud) {
    await updateDoc(doc(db, 'usuarios', uid), { solicitud: { ...solicitud, fecha: serverTimestamp() } });
  },

  /** Derecho de supresión: borra la ficha y la cuenta (pide identificarse de nuevo) */
  async deleteMyAccount(password) {
    const u = auth.currentUser;
    if (u.providerData[0]?.providerId === 'google.com') await reauthenticateWithPopup(u, googleProvider());
    else await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
    await deleteDoc(doc(db, 'usuarios', u.uid));
    await deleteUser(u);
  },

  // ---------- Administración de usuarios ----------
  // v8: nunca se descarga la lista completa (hasta 4.000 personas): solo lo que se pide
  async listPending() {
    const snap = await getDocs(query(collection(db, 'usuarios'), where('solicitud.estado', '==', 'pendiente')));
    const list = snap.docs.map(userFromDoc);
    // v10: una solicitud de alguien que ya es administrador no tiene sentido: se cierra sola
    return list;
  },
  /** v10: cuenta igual que la lista (sin contar solicitudes de administración) */
  async countPending() { return (await this.listPending()).length; },
  /** roles: lista de roles · after: último documento de la página anterior */
  async listUsersBy(roles, after = null, n = 50) {
    // v12: cada ficha tiene una lista de roles
    const q = [collection(db, 'usuarios'), where('roles', 'array-contains-any', roles.slice(0, 10)), limit(n)];
    if (after) q.push(startAfter(after._snap));
    const snap = await getDocs(query(...q));
    return snap.docs.map(userFromDoc);
  },
  /** v26: recuento en el servidor (≈1 lectura por cada 1.000 fichas). roles null = todas */
  async countUsers(roles = null) {
    const q = roles ? query(collection(db, 'usuarios'), where('roles', 'array-contains-any', roles.slice(0, 10))) : collection(db, 'usuarios');
    return (await getCountFromServer(q)).data().count;
  },
  /** v27.14 (ítem 114): busca en toda la base por el comienzo de cualquier palabra */
  async searchUsers(q, n = 50) {
    const k = claveBq(q); if (!k) return [];
    const snap = await getDocs(query(collection(db, 'usuarios'), where('bq', 'array-contains', k), limit(n)));
    return snap.docs.map(userFromDoc);
  },
  async findUserByEmail(email) {
    const snap = await getDocs(query(collection(db, 'usuarios'), where('email', '==', email.trim()), limit(5)));
    return snap.docs.map(userFromDoc);
  },
  /** v12: guarda roles (lista), rol principal, club, entidad y «Gestión CTGN» */
  async updateUser(u, data) {
    const d = { ...data, clubId: data.club ? clubId(data.club) : '' };
    d.bq = bqDe({ ...u, ...d });   // v27.14
    await updateDoc(doc(db, 'usuarios', u.uid), d);
    await syncCTGN({ ...u, ...d }, d.roles);
  },
  /** v16: borra una cuenta (ficha, acceso y datos del CTGN) a través del Apps Script */
  async deleteUserAdmin(uid) { return this.callScript('borrarUsuario', { uid }); },
  /** v16: la deportista indica su sexo si falta */
  async setMySexo(uid, sexo) {
    await updateDoc(doc(db, 'usuarios', uid), { sexo });
    try { await updateDoc(doc(db, 'ctgnAtletas', uid), { sexo }); } catch (e) { console.warn('ctgnAtletas', e); }
  },
  /** v12: aprueba solo los roles marcados (ok = lista); lista vacía = rechazar */
  async resolveRequest(u, ok) {
    const s = u.solicitud || {};
    if (!ok.length) { await updateDoc(doc(db, 'usuarios', u.uid), { 'solicitud.estado': 'rechazada' }); return; }
    const prev = Array.isArray(u.roles) && u.roles.length ? u.roles : [u.rol || 'usuario'];
    const roles = [...new Set([...prev, ...ok])].filter((r) => r !== 'usuario');
    // v19.1: + técnico/a CTGN (antes quedaba sin rol principal y fallaba al aprobar)
    const PR = ['admin', 'presidente', 'personal', 'tecnicoCTGN', 'directivo', 'club', 'externo', 'tecnico', 'juez', 'ctgn'];   // v20: + entidad externa
    const d = { roles, rol: PR.find((r) => roles.includes(r)) || 'usuario', 'solicitud.estado': 'aprobada', 'solicitud.aprobados': ok, 'avisos.email': true };
    if (s.club && (ok.includes('club') || ok.includes('tecnico'))) { d.club = s.club; d.clubId = clubId(s.club); d.clubFuera = !!s.clubFuera; }
    if (s.entidad) d.entidad = s.entidad;
    if (ok.includes('externo') && s.externa) d.entidad = s.externa;   // v20
    if (ok.includes('ctgn')) { d.sexo = s.sexo || ''; d.consentSalud = { fecha: serverTimestamp() }; }
    d.bq = bqDe({ ...u, club: d.club ?? u.club, entidad: d.entidad ?? u.entidad });   // v27.14
    await updateDoc(doc(db, 'usuarios', u.uid), d);
    await syncCTGN({ ...u, ...d }, roles);
  },

  // ---------- Comunicaciones ----------
  /** v8: solo las últimas n comunicaciones; "before" = fecha (ms) de la última ya cargada */
  async listComms(roles, isStaff, n = 20, before = null) {
    const col = collection(db, 'comunicaciones');
    roles = [...new Set(['usuario', ...[].concat(roles)])].filter((r) => !['admin', 'personal', 'presidente'].includes(r));
    // v12: una consulta por rol (las reglas de seguridad lo comprueban rol a rol) y se juntan
    const one = async (role) => {
      const parts = role ? [where('destinatarios', 'array-contains', role)] : [];
      parts.push(orderBy('fecha', 'desc'));
      if (before) parts.push(startAfter(new Date(before)));
      parts.push(limit(n));
      try { return (await getDocs(query(col, ...parts))).docs.map(commFromDoc); }
      catch (e) {
        // Falta el índice compuesto (ver GUIA.md): se usa la consulta antigua mientras tanto
        if (e.code !== 'failed-precondition') throw e;
        console.warn('Crea el índice de comunicaciones:', e.message);
        const snap = await getDocs(role ? query(col, where('destinatarios', 'array-contains', role)) : col);
        return snap.docs.map(commFromDoc).filter((c) => !before || c.fecha < before);
      }
    };
    const lists = await Promise.all(isStaff ? [one(null)] : roles.map(one));
    const seen = new Map(); lists.flat().forEach((c) => seen.set(c.id, c));
    return [...seen.values()].sort((a, b) => b.fecha - a.fecha).slice(0, n);
  },
  async getComm(id) {
    const snap = await getDoc(doc(db, 'comunicaciones', id));
    return snap.exists() ? { id, ...snap.data(), fecha: ms(snap.data().fecha) } : null;
  },
  async addComm(data, uid) { await addDoc(collection(db, 'comunicaciones'), { ...data, autor: uid, notificado: false, fecha: serverTimestamp() }); },
  async deleteComm(id) { await deleteDoc(doc(db, 'comunicaciones', id)); },

  // ---------- Calendario (lo rellena el Apps Script desde Drive) ----------
  async getCalendarIndex() {
    const snap = await getDoc(doc(db, 'calendario', '_indice'));
    return snap.exists() ? snap.data() : null;
  },
  async getCalendar(id) {
    const snap = await getDoc(doc(db, 'calendario', id));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { ...d, actualizado: ms(d.actualizado) };
  },

  // ---------- Páginas editables ----------
  async getPage(id) {
    const snap = await getDoc(pageRef(id));
    return snap.exists() ? snap.data() : null;
  },
  async savePage(id, data, uid) { await setDoc(pageRef(id), { ...data, editadoPor: uid, actualizado: serverTimestamp() }); },
  // =================================================================
  //  v11 · Aplicación web de Apps Script (subir/ver archivos, km)
  // =================================================================
  async callScript(action, data = {}) {
    if (!cfg.scriptUrl) throw Object.assign(new Error('Falta la dirección de la aplicación web de Apps Script (firebase-config.js → scriptUrl).'), { code: 'script/no-config' });
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(cfg.scriptUrl, { method: 'POST', body: JSON.stringify({ action, idToken, ...data }) });
    let out; try { out = await res.json(); } catch { throw new Error('Apps Script: respuesta no válida (' + res.status + ')'); }
    if (!out.ok) throw new Error(out.error || 'Apps Script');
    return out;
  },
  async saveMyPayData(uid, datosPago) { await updateDoc(doc(db, 'usuarios', uid), { datosPago }); },
  async saveMyFiscal(uid, datosFiscales) { await updateDoc(doc(db, 'usuarios', uid), { datosFiscales }); },

  // ---------- Liquidaciones (equipo arbitral) ----------
  async nextLiqNumber(year) { return `${year}-${String(await this.nextCounter('liq-' + year)).padStart(4, '0')}`; },
  /** v12: contador genérico (liquidaciones, cesiones CES-2026/27-001…) */
  async nextCounter(name) {
    const ref = doc(db, 'contadores', name);
    const n = await runTransaction(db, async (tx) => {
      const s = await tx.get(ref);
      const next = s.exists() ? (s.data().n || 0) + 1 : 1;
      if (s.exists()) tx.update(ref, { n: next }); else tx.set(ref, { n: next });
      return next;
    });
    return n;
  },
  async addLiq(d) {
    const r = await addDoc(collection(db, 'liquidaciones'), { ...d, estado: 'pendiente', reenviada: false, avisoAdmin: false, avisoPersona: false, fecha: serverTimestamp() });
    return r.id;
  },
  async resendLiq(id, d) {
    await updateDoc(doc(db, 'liquidaciones', id), { ...d, estado: 'pendiente', reenviada: true, avisoAdmin: false, 'correccion.aceptadaEn': serverTimestamp(), fecha: serverTimestamp() });
  },
  async correctLiq(id, d, uid) {
    await updateDoc(doc(db, 'liquidaciones', id), { ...d, estado: 'correccion', avisoPersona: true, 'correccion.por': uid, 'correccion.fecha': serverTimestamp() });
  },
  async acceptLiq(id, uid) {
    await updateDoc(doc(db, 'liquidaciones', id), { estado: 'aceptada', avisoPersona: true, aceptadaPor: uid, aceptadaEn: serverTimestamp() });
  },
  async listMyLiqs(uid) { return (await getDocs(query(collection(db, 'liquidaciones'), where('uid', '==', uid)))).docs.map(liqFromDoc); },
  async listLiqs() { return (await getDocs(query(collection(db, 'liquidaciones'), limit(500)))).docs.map(liqFromDoc); },
  async getLiq(id) { const s = await getDoc(doc(db, 'liquidaciones', id)); return s.exists() ? liqFromDoc(s) : null; },

  // ---------- Comunicación con la federación ----------
  async addConsulta(d) {
    const r = await addDoc(collection(db, 'consultas'), { ...d, estado: 'enviada', avisoAdmin: false, avisoPersona: false, fecha: serverTimestamp() });
    return r.id;
  },
  async listMyConsultas(uid) { return (await getDocs(query(collection(db, 'consultas'), where('uid', '==', uid)))).docs.map(consFromDoc); },
  async listConsultas() { return (await getDocs(query(collection(db, 'consultas'), limit(500)))).docs.map(consFromDoc); },
  async getConsulta(id) { const s = await getDoc(doc(db, 'consultas', id)); return s.exists() ? consFromDoc(s) : null; },
  async answerConsulta(id, respuesta, uid) {
    await updateDoc(doc(db, 'consultas', id), { estado: 'respondida', respuesta, respondidaPor: uid, fechaRespuesta: serverTimestamp(), avisoPersona: true });
  },
  async markConsultaLeida(id) { await updateDoc(doc(db, 'consultas', id), { leida: true }); },

  // ---------- Documentación de la Intranet ----------
  // v27.20: la documentación de la Junta Directiva va en sus propias colecciones (solo la ven la Junta y la presidencia)
  async listCarpetas(temporada, colectivo) {
    return (await getDocs(query(collection(db, colCarp(colectivo)), where('temporada', '==', temporada), where('colectivo', '==', colectivo)))).docs.map((d) => ({ id: d.id, ...d.data() }));
  },
  async addCarpeta(d) { return (await addDoc(collection(db, colCarp(d.colectivo)), { ...d, creada: serverTimestamp() })).id; },   // v20: devuelve el id
  async updateCarpeta(id, d, colectivo) { await updateDoc(doc(db, colCarp(colectivo), id), d); },
  async deleteCarpeta(id, colectivo) { await deleteDoc(doc(db, colCarp(colectivo), id)); },
  async listDocumentos(temporada, colectivo) {
    return (await getDocs(query(collection(db, colDocs(colectivo)), where('temporada', '==', temporada), where('colectivo', '==', colectivo)))).docs.map((d) => ({ id: d.id, ...d.data(), fecha: ms(d.data().fecha) }));
  },
  async addDocumento(d) { await addDoc(collection(db, colDocs(d.colectivo)), { ...d, fecha: serverTimestamp() }); },
  async deleteDocumento(id, colectivo) { await deleteDoc(doc(db, colDocs(colectivo), id)); },

  // =================================================================
  //  v12 · Acceso genérico a las colecciones nuevas (CTGN, cesiones,
  //  solicitudes de clubes, waterpolo, directos, configuración)
  //  filtros: [['campo','==',valor], …] · orden opcional ['campo','desc']
  // =================================================================
  async colList(name, filtros = [], orden = null, n = 500) {
    // v16: Firestore no admite limit > 10.000 → se lee por páginas
    const base = [collection(db, name), ...filtros.map(([a, op, b]) => where(a, op, b))];
    if (orden) base.push(orderBy(orden[0], orden[1] || 'asc'));
    const out = []; let last = null;
    while (out.length < n) {
      const k = Math.min(10000, n - out.length); const q = [...base];
      if (last) q.push(startAfter(last)); q.push(limit(k));
      const snap = await getDocs(query(...q)); out.push(...snap.docs);
      if (snap.docs.length < k) break; last = snap.docs[snap.docs.length - 1];
    }
    return out.map(fromDoc);
  },
  async colGet(name, id) { const s = await getDoc(doc(db, name, id)); return s.exists() ? fromDoc(s) : null; },
  // v24 (ítem 103): valoración anónima: marca «ya ha respondido» + respuesta sin uid, en la misma escritura
  async valorar(marcaId, d) { const b = writeBatch(db); b.set(doc(db, 'valoracionesHechas', marcaId), { ck: d.ck }); b.set(doc(collection(db, 'valoraciones')), d); await b.commit(); },
  async colAdd(name, d) { const r = await addDoc(collection(db, name), { ...d, fecha: serverTimestamp() }); return r.id; },
  async colSet(name, id, d, merge = true) { await setDoc(doc(db, name, id), { ...d, actualizado: serverTimestamp() }, { merge }); },
  async colUpdate(name, id, d) { await updateDoc(doc(db, name, id), d); },
  async colPush(name, id, field, item) { await updateDoc(doc(db, name, id), { [field]: arrayUnion(item) }); },
  async colDel(name, id) { await deleteDoc(doc(db, name, id)); },
  // v26: añade elementos a una lista aunque el documento aún no exista
  async colUnion(name, id, field, items) { await setDoc(doc(db, name, id), { [field]: arrayUnion(...items) }, { merge: true }); },
  // v26: muchas escrituras juntas (por bloques de 400) · ops: [{ col, id, data, merge }]
  async colBatch(ops) {
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(db);
      ops.slice(i, i + 400).forEach((o) => { const d = { ...(o.data || {}), ...(o.union ? { [o.union[0]]: arrayUnion(...o.union[1]) } : {}) }; b.set(doc(db, o.col, o.id), d, { merge: o.merge !== false || !!o.union }); });
      await b.commit();
    }
  },
  now() { return Date.now(); },

  // ---------- Récords y circulares (los escribe el Apps Script) ----------
  async getRecords() { const s = await getDoc(doc(db, 'records', 'natacion')); return s.exists() ? { ...s.data(), actualizado: ms(s.data().actualizado) } : null; },
  async getCircularesIndex() { const s = await getDoc(doc(db, 'circulares', '_indice')); return s.exists() ? s.data() : null; },
  async getCirculares(temporada) { const s = await getDoc(doc(db, 'circulares', temporada)); return s.exists() ? { ...s.data(), actualizado: ms(s.data().actualizado) } : null; },
};
