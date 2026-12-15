// =====================================================================
//  CONFIGURACIÓN DE FIREBASE · proyecto gif-app
//  Estos valores identifican el proyecto; no son contraseñas.
//  La seguridad de los datos la ponen las reglas (firestore.rules).
// =====================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyD5HhiVEjAzqqE6rUz50A06vijwXoz8NxI",
  authDomain: "gif-app-a8a1c.firebaseapp.com",
  projectId: "gif-app-a8a1c",
  storageBucket: "gif-app-a8a1c.firebasestorage.app",
  messagingSenderId: "188566695155",
  appId: "1:188566695155:web:fb935e3935700f86365b86",
  // Clave para las notificaciones (Firebase > Configuración > Cloud Messaging >
  // Certificados push web > "Generar par de claves"). Pégala entre las comillas:
  // v11: dirección de la aplicación web de Apps Script (Implementar > Nueva implementación >
  // Aplicación web). Pégala entre las comillas (termina en /exec):
  scriptUrl: "https://script.google.com/macros/s/AKfycbwkTfCn-0ix0TAx3MULba68BWctk9dFONJz_Gtl4JtyEeIE41Bk9SEzf_wZ_LjbBSkL/exec",
  vapidKey: "BN2sLsleEF0ZscAyncwiekJ8vvt7uiSaD4mviF1S2ho_ztaX73lx9besMouGTCkBDQYBn7g3-IaDkxvHhH7A1GY",
};
