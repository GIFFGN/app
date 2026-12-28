// =====================================================================
//  v25 · CATÁLOGO ÚNICO DE INSTALACIONES (ítem 104)
//  Une los polideportivos del calendario (Excel) con la colección
//  «instalaciones», donde se guardan los datos de cada piscina (calles,
//  aforos, equipamiento…) y las instalaciones nuevas que añaden los clubes
//  al pedir una sede. Lo usan la solicitud de sede, el calendario
//  (pestaña Polideportivos) y las formaciones.
// =====================================================================
import { X, compsCalendario } from './ext-common.js';

export const tcI = (s) => String(s || '').trim().toLowerCase().replace(/(^|[\s\-(/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bKiroldegia\b/g, 'kiroldegia').replace(/\bIgerilekua\b/g, 'igerilekua');
export const instKey = (nombre, localidad) => `${tcI(nombre)}|${tcI(localidad)}`;
export const instId = (nombre, localidad) => instKey(nombre, localidad).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\|/g, '--').replace(/[^a-z0-9-]+/g, '-').replace(/-{3,}/g, '--').replace(/^-+|-+$/g, '').slice(0, 120) || 'instalacion';
export const instNombre = (i) => (i ? `${i.nombre} (${i.localidad})` : '');

/** Preguntas SÍ/NO del cuestionario de la instalación (Forms de sedes 2026-27) */
export const YN_INST = [
  ['piscina', ['Txapelketako igerilekuak baldintzak betetzen ditu', 'La piscina de competición cumple las condiciones'],
    [['Uraren tenperatura: 25–28 ºC', 'Kale kopurua: eranskina kontsultatu', 'Akzesibilitatea: espazioen banaketa egokia eta zirkulazio ona', 'Igerilari guztientzako tokia; igerilari eta teknikari guztiak eserita (ez lurrean)'],
     ['Temperatura del agua: 25–28 ºC', 'Nº de calles: ver el anexo', 'Accesibilidad: buena distribución de los espacios y buena circulación', 'Sitio para todos los nadadores; nadadores y técnicos sentados (no en el suelo)']]],
  ['videowall', ['Videowall-a (pantaila) jartzeko aukera dago?', '¿Se puede poner videowall (pantalla)?']],
  ['corcheras', ['Kortxerak eta errepuestoak badaude, errebisatuta eta egoera onean?', '¿Hay corcheras y repuestos, revisados y en buen estado?']],
  ['plataformas', ['Irteera plataformak errebisatuta eta egoera onean daude?', '¿Las plataformas de salida están revisadas y en buen estado?']],
  ['taco', ['Irteera plataformek atzeko takoa dute, errebisatuta eta egoera onean?', '¿Las plataformas tienen taco trasero, revisado y en buen estado?']],
  ['megafonia', ['Megafonia ekipoa dago, igerileku eta harmailetan ondo entzuteko moduan?', '¿Hay equipo de megafonía que se oiga bien en toda la piscina y las gradas?']],
  ['luz', ['Argiztapena eta aireztapena egokiak dira?', '¿La iluminación y la ventilación son adecuadas?']],
];
/** Campos de la instalación que se guardan en el catálogo */
export const INST_CAMPOS = ['nombre', 'localidad', 'largo', 'calles', 'aforoP', 'aforoG', 'horario', 'yn', 'espalda'];

/** Lista completa: calendario + colección. [{id, key, nombre, localidad, largo, enCal, nueva, ...datos}] */
export async function catalogoInst() {
  const C = X.C;
  const [comps, docs] = await Promise.all([compsCalendario(), C.api.colList('instalaciones').catch(() => [])]);
  const m = {};
  for (const c of comps) for (const s of c.sedes || []) {
    if (!s.kiroldegia) continue;
    const id = instId(s.kiroldegia, s.lugar);
    const v = (m[id] ||= { id, key: instKey(s.kiroldegia, s.lugar), nombre: tcI(s.kiroldegia), localidad: tcI(s.lugar), largo: 'P25', enCal: true });
    if (s.piscina === 'P50') v.largo = 'P50';
  }
  for (const d of docs || []) {
    const id = d.id; const base = m[id] || { id, key: instKey(d.nombre, d.localidad), enCal: false };
    m[id] = { ...base, ...d, id, nombre: d.nombre || base.nombre, localidad: d.localidad || base.localidad, largo: d.largo || base.largo || 'P25', enCal: !!base.enCal };
  }
  return Object.values(m).sort((a, b) => a.localidad.localeCompare(b.localidad, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
}
