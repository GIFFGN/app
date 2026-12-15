// =====================================================================
//  Conexión con Firebase (registro de usuarios + base de datos Firestore)
// =====================================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider, signInWithPopup, signInWithRedirect,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, updateProfile, signOut, reauthenticateWithPopup,
  reauthenticateWithCredential, deleteUser,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection,
  getDocs, query, where, orderBy, limit, startAfter, serverTimestamp, arrayUnion, arrayRemove, runTransaction,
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
const pageRef = (id) => (id === 'intranet' ? doc(db, 'intranet', 'pagina') : doc(db, 'paginas', id));
const googleProvider = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};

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
  async logout() { await signOut(auth); },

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
      email: user.email, nombre, apellidos, telefono, rol: 'usuario', entidad: '', idioma,
      avisos: { email: !!avisos?.email, push: false },
      consentimiento: { version, fecha: serverTimestamp() },
    };
    if (solicitud) data.solicitud = { ...solicitud, fecha: serverTimestamp() };
    await setDoc(doc(db, 'usuarios', user.uid), data);
    return { uid: user.uid, ...data, consentimiento: { version, fecha: Date.now() },
      solicitud: solicitud ? { ...solicitud, fecha: Date.now() } : null };
  },
  async updateConsent(uid, version) {
    await updateDoc(doc(db, 'usuarios', uid), { consentimiento: { version, fecha: serverTimestamp() } });
  },
  async updateMyProfile(uid, { nombre, apellidos, telefono, idioma }) {
    await updateDoc(doc(db, 'usuarios', uid), { nombre, apellidos, telefono, idioma });
  },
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
    list.filter((u) => u.rol === 'admin').forEach((u) => {
      updateDoc(doc(db, 'usuarios', u.uid), { 'solicitud.estado': 'aprobada' }).catch(() => {});
    });
    return list.filter((u) => u.rol !== 'admin');
  },
  /** v10: cuenta igual que la lista (sin contar solicitudes de administración) */
  async countPending() { return (await this.listPending()).length; },
  /** roles: lista de roles · after: último documento de la página anterior */
  async listUsersBy(roles, after = null, n = 50) {
    const q = [collection(db, 'usuarios'), where('rol', 'in', roles), limit(n)];  // sin orderBy: no necesita índice
    if (after) q.push(startAfter(after._snap));
    const snap = await getDocs(query(...q));
    return snap.docs.map(userFromDoc);
  },
  async findUserByEmail(email) {
    const snap = await getDocs(query(collection(db, 'usuarios'), where('email', '==', email.trim()), limit(5)));
    return snap.docs.map(userFromDoc);
  },
  async updateUser(uid, { rol, entidad }) { await updateDoc(doc(db, 'usuarios', uid), { rol, entidad }); },
  /** Aprobar (asigna el rol y club solicitados) o rechazar una solicitud de Intranet */
  async resolveRequest(uid, ok, sol) {
    await updateDoc(doc(db, 'usuarios', uid), ok
      ? { rol: sol.rol, entidad: sol.entidad, 'solicitud.estado': 'aprobada', 'avisos.email': true }
      : { 'solicitud.estado': 'rechazada' });
  },

  // ---------- Comunicaciones ----------
  /** v8: solo las últimas n comunicaciones; "before" = fecha (ms) de la última ya cargada */
  async listComms(role, isStaff, n = 20, before = null) {
    const col = collection(db, 'comunicaciones');
    const parts = isStaff ? [] : [where('destinatarios', 'array-contains', role)];
    parts.push(orderBy('fecha', 'desc'));
    if (before) parts.push(startAfter(new Date(before)));
    parts.push(limit(n));
    let snap;
    try { snap = await getDocs(query(col, ...parts)); }
    catch (e) {
      // Falta el índice compuesto (ver GUIA.md): se usa la consulta antigua mientras tanto
      if (e.code !== 'failed-precondition') throw e;
      console.warn('Crea el índice de comunicaciones:', e.message);
      snap = await getDocs(isStaff ? col : query(col, where('destinatarios', 'array-contains', role)));
      const all = snap.docs.map(commFromDoc).sort((a, b) => b.fecha - a.fecha).filter((c) => !before || c.fecha < before);
      return all.slice(0, n);
    }
    return snap.docs.map(commFromDoc);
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

  // ---------- Liquidaciones (equipo arbitral) ----------
  async nextLiqNumber(year) {
    const ref = doc(db, 'contadores', 'liq-' + year);
    const n = await runTransaction(db, async (tx) => {
      const s = await tx.get(ref);
      const next = s.exists() ? (s.data().n || 0) + 1 : 1;
      if (s.exists()) tx.update(ref, { n: next }); else tx.set(ref, { n: next });
      return next;
    });
    return `${year}-${String(n).padStart(4, '0')}`;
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
  async listCarpetas(temporada, colectivo) {
    return (await getDocs(query(collection(db, 'intranetCarpetas'), where('temporada', '==', temporada), where('colectivo', '==', colectivo)))).docs.map((d) => ({ id: d.id, ...d.data() }));
  },
  async addCarpeta(d) { await addDoc(collection(db, 'intranetCarpetas'), { ...d, creada: serverTimestamp() }); },
  async updateCarpeta(id, d) { await updateDoc(doc(db, 'intranetCarpetas', id), d); },
  async deleteCarpeta(id) { await deleteDoc(doc(db, 'intranetCarpetas', id)); },
  async listDocumentos(temporada, colectivo) {
    return (await getDocs(query(collection(db, 'intranetDocs'), where('temporada', '==', temporada), where('colectivo', '==', colectivo)))).docs.map((d) => ({ id: d.id, ...d.data(), fecha: ms(d.data().fecha) }));
  },
  async addDocumento(d) { await addDoc(collection(db, 'intranetDocs'), { ...d, fecha: serverTimestamp() }); },
  async deleteDocumento(id) { await deleteDoc(doc(db, 'intranetDocs', id)); },

  // ---------- Récords y circulares (los escribe el Apps Script) ----------
  async getRecords() { const s = await getDoc(doc(db, 'records', 'natacion')); return s.exists() ? { ...s.data(), actualizado: ms(s.data().actualizado) } : null; },
  async getCircularesIndex() { const s = await getDoc(doc(db, 'circulares', '_indice')); return s.exists() ? s.data() : null; },
  async getCirculares(temporada) { const s = await getDoc(doc(db, 'circulares', temporada)); return s.exists() ? { ...s.data(), actualizado: ms(s.data().actualizado) } : null; },
};
