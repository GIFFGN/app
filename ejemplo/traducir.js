// =====================================================================
//  TRADUCCIÓN AUTOMÁTICA DE NOMBRES (v11)
//  Nombres de competiciones, circulares y enlaces que vienen del Excel o
//  de Drive solo en un idioma. Si una traducción sale mal, se corrige
//  añadiendo la pareja correcta en las listas de abajo.
// =====================================================================

const ORD_ES = ['', 'Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima'];
const ORD_ES_M = ['', '1.ª', '2.ª', '3.ª', '4.ª', '5.ª', '6.ª', '7.ª', '8.ª', '9.ª', '10.ª'];

// Frases completas (se prueban antes que las palabras sueltas) · [euskera, castellano]
const FRASES = [
  ['zirkular orokorra', 'circular general'],
  ['gipuzkoako open master txapelketa', 'Campeonato Open Master de Gipuzkoa'],
  ['gipuzkoako master txapelketa', 'Campeonato Master de Gipuzkoa'],
  ['gipuzkoako neguko txapelketa', 'Campeonato de Invierno de Gipuzkoa'],
  ['gipuzkoako udako txapelketa', 'Campeonato de Verano de Gipuzkoa'],
  ['gipuzkoako neguko saria', 'Trofeo de Invierno de Gipuzkoa'],
  ['gipuzkoako kluben kopa', 'Copa de Clubes de Gipuzkoa'],
  ['euskal herriko kluben kopa', 'Copa de Euskal Herria de clubes'],
  ['neguko liga probintziala', 'Liga Provincial de Invierno'],
  ['neguko liga probintzialeko', 'Liga Provincial de Invierno'],
  ['neguko liga', 'Liga de Invierno'],
  ['alebin liga', 'Liga alevín'],
  ['alebin ligako', 'Liga alevín'],
  ['benjamin jaialdia', 'Festival benjamín'],
  ['benjamin jaialdiko', 'Festival benjamín'],
  ['benjamin testa', 'Test benjamín'],
  ['igeriketako gabon kopa', 'Torneo de Navidad'],
  ['gabonetako nazioarteko saria', 'Trofeo Internacional de Navidad'],
  ['teknifikazio saria', 'Trofeo de Tecnificación'],
  ['irun hiria saria', 'Trofeo Ciudad de Irun'],
  ['eskolarren serieak', 'Series de escolares'],
  ['federatuen serieak', 'Series federadas'],
  ['behin-behineko emaitzak', 'Resultados provisionales'],
  ['behin behineko emaitzak', 'Resultados provisionales'],
  ['behin betiko emaitzak', 'Resultados definitivos'],
  ['behin-betiko emaitzak', 'Resultados definitivos'],
  ['epaile izendapena', 'Designación arbitral'],
  ['epaileen izendapena', 'Designación arbitral'],
  ['federazioko gala', 'Gala de la Federación'],
];
// Palabras sueltas
const PALABRAS = [
  ['zirkularra', 'circular'], ['zirkular', 'circular'], ['orokorra', 'general'],
  ['eskolarrak', 'escolares'], ['federatuak', 'federados/as'], ['seriak', 'series'], ['serieak', 'series'],
  ['emaitzak', 'resultados'], ['saria', 'Trofeo'], ['txapelketa', 'Campeonato'], ['kopa', 'Copa'],
  ['liga', 'Liga'], ['jaialdia', 'Festival'], ['gala', 'Gala'], ['araudia', 'normativa'], ['egutegia', 'calendario'],
];

const FRASES_L = [...FRASES].sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Nombre en euskera → castellano (aproximado, por diccionario) */
export function nombreEs(eu) {
  let s = String(eu || '').split('\n')[0].replace(/\s+/g, ' ').trim();
  if (!s) return '';
  // "Neguko Liga Probintzialeko 4. jardunaldia" → "4.ª jornada Liga Provincial de Invierno"
  let jornada = '';
  s = s.replace(/(\d+)\s*\.?\s*jardunaldi(a|ko)?/i, (_, n) => { jornada = `${ORD_ES_M[n] || n + '.ª'} jornada`; return ''; }).trim();
  // "– Eskolarrak" al final
  let cola = '';
  s = s.replace(/\s*[-–]\s*(eskolarrak|federatuak)\s*$/i, (_, w) => { cola = w.toLowerCase() === 'eskolarrak' ? ' – Escolares' : ' – Federados/as'; return ''; });
  for (const [e, c] of FRASES_L) s = s.replace(new RegExp(esc(e), 'i'), c);
  // "XXIII. Hernani Saria" → "XXIII Trofeo Hernani" · "Paco Sanchez Saria" → "Trofeo Paco Sanchez"
  const final = { saria: 'Trofeo', kopa: 'Copa', txapelketa: 'Campeonato', jaialdia: 'Festival' };
  s = s.replace(/^([IVXLC]+\.?\s+)?(.+?)\s+(saria|kopa|txapelketa|jaialdia)$/i, (_, r, x, w) => `${r ? r.replace('.', '') : ''}${final[w.toLowerCase()]} ${x}`);
  for (const [e, c] of PALABRAS) s = s.replace(new RegExp('\\b' + esc(e) + '\\b', 'gi'), c);
  s = s.replace(/\s+/g, ' ').trim();
  return cap([jornada, s].filter(Boolean).join(' ') + cola);
}

/** Nombre en castellano → euskera (para circulares publicadas en castellano) */
export function nombreEu(es) {
  let s = String(es || '').replace(/\s+/g, ' ').trim();
  for (const [e, c] of FRASES_L) s = s.replace(new RegExp(esc(c), 'i'), e);
  for (const [e, c] of PALABRAS) s = s.replace(new RegExp('\\b' + esc(c) + '\\b', 'gi'), e);
  return cap(s);
}

/** ¿El texto parece castellano? (para saber hacia dónde traducir) */
export function pareceCastellano(s) {
  return /\b(circular|jornada|trofeo|campeonato|liga de|copa de|general|festival|escolares)\b/i.test(s || '')
    && !/\b(zirkular|jardunaldi|saria|txapelketa)\b/i.test(s || '');
}

/** "3. ZIRKULARRA" → "Tercera circular" · "ZIRKULARRA" → "Circular" */
export function circularEs(t) {
  const s = String(t || '');
  const m = s.match(/(\d+)/);
  if (/zirkular|circular/i.test(s)) {
    if (!m) return 'Circular';
    const n = Number(m[1]);
    return `${ORD_ES[n] || 'Circular n.º ' + n}${ORD_ES[n] ? ' circular' : ''}`;
  }
  return enlaceEs(s);
}

/** Texto de un enlace del Excel → castellano ("Eskolarren serieak ZUMAIA" → "Series de escolares ZUMAIA") */
export function enlaceEs(t) {
  let s = String(t || '');
  for (const [e, c] of FRASES_L) s = s.replace(new RegExp(esc(e), 'i'), c);
  return cap(s);
}

/** Nombre de archivo de circular → { num, fecha, eu, es } */
export function circularDeArchivo(nombre) {
  let s = String(nombre || '').replace(/\.pdf$/i, '').trim();
  let fecha = '';
  const f = s.match(/^(\d{2,4})[-_.\/](\d{1,2})[-_.\/](\d{1,2})\s*[,\-–]?\s*/);
  if (f) {
    const y = f[1].length === 2 ? '20' + f[1] : f[1];
    fecha = `${y}-${String(f[2]).padStart(2, '0')}-${String(f[3]).padStart(2, '0')}`;
    s = s.slice(f[0].length);
  }
  const n = s.match(/^(\d+)\s*\.?\s*/);
  const num = n ? Number(n[1]) : null;
  const resto = n ? s.slice(n[0].length) : s;
  const es = pareceCastellano(resto);
  const tEu = es ? nombreEu(resto) : resto;
  const tEs = es ? resto : nombreEs(resto);
  const pre = (L) => (num ? (L === 'es' ? `${ORD_ES_M[num] || num + '.ª'} ` : `${num}. `) : '');
  return {
    num, fecha,
    eu: cap((pre('eu') + tEu).trim()),
    es: cap((pre('es') + tEs.replace(/^Circular general$/i, 'circular general').replace(/^Circular\b/i, 'circular').replace(/^circular (?!general)(.+)$/, 'circular – $1')).trim()),
  };
}

/** Temporada (del 1 de octubre al 30 de septiembre) → "2026-2027" */
export function temporadaDe(fecha = new Date()) {
  const d = new Date(fecha);
  const y = d.getMonth() >= 9 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${y + 1}`;
}
