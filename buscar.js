// =====================================================================
//  v27.14 (ítem 114) · Buscador de personas en toda la base
//  Cada ficha de usuario guarda en «bq» los comienzos (2-15 letras) de sus palabras
//  (nombre, apellidos, correo, teléfono, club, entidad), sin tildes ni mayúsculas.
//  La búsqueda es una consulta «bq array-contains <lo escrito>»: solo lee las que coinciden.
//  El Apps Script (V27.gs · rellenarBusquedaUsuarios) usa la misma regla para las fichas antiguas.
// =====================================================================
export const normBq = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ñ/g, 'n').replace(/[^a-z0-9@]+/g, ' ').trim();

const pref = (w, out, min = 2, max = 15) => { for (let i = min; i <= Math.min(w.length, max); i++) out.add(w.slice(0, i)); };

export function bqDe(u = {}) {
  const out = new Set();
  [u.nombre, u.apellidos, u.club, u.entidad].forEach((t) => normBq(t).replace(/@/g, ' ').split(' ').forEach((w) => { if (w.length >= 2) pref(w, out); }));
  const em = normBq(String(u.email || '').split('@')[0]).replace(/@/g, '');
  if (em) { pref(em.replace(/ /g, ''), out, 2, 20); em.split(' ').forEach((w) => { if (w.length >= 2) pref(w, out); }); }
  let tel = String(u.telefono || '').replace(/\D/g, '');
  if (tel.length === 11 && tel.startsWith('34')) tel = tel.slice(2);
  if (tel.length >= 6) pref(tel, out, 3, 12);
  return [...out].slice(0, 280);
}

/** Palabras de lo escrito; un teléfono con espacios («600 111 222») cuenta como una sola */
export function tokensBq(q) {
  if (/^[\d\s+().-]+$/.test(String(q || '').trim())) { let d = String(q).replace(/\D/g, ''); if (d.length === 11 && d.startsWith('34')) d = d.slice(2); return d.length >= 3 ? [d.slice(0, 12)] : []; }
  return normBq(q).replace(/@.*$/, '').split(' ').filter((w) => w.length >= 2).map((w) => w.slice(0, 15));
}
/** La palabra más larga de lo escrito (es la que mejor filtra en el servidor) */
export function claveBq(q) { return tokensBq(q).sort((a, b) => b.length - a.length)[0] || ''; }
