// =====================================================================
//  MAPA DE LA APP  /  APLIKAZIOAREN MAPA
//  Cada pantalla tiene un "id" único y su dirección en euskera (eu) y
//  en castellano (es). Gracias a ese id, el botón EU/ES te lleva a la
//  misma pantalla en el otro idioma.
//  access: 'public' (cualquier persona registrada) · 'private' (intranet:
//  club, técnico/a, directivo/a, equipo arbitral, deportista CTGN, personal GIF, admin) · 'admin'
//  Todo el contenido vive dentro de la app (sin enlaces a gif.eus).
// =====================================================================

const TREE = [
  { id: 'home', eu: 'hasiera', es: 'inicio', t: { eu: 'Hasiera', es: 'Inicio' } },
  { id: 'avisos', eu: 'jakinarazpenak', es: 'comunicaciones', t: { eu: 'Jakinarazpenak', es: 'Comunicaciones' }, sub: true },

  { id: 'federacion', eu: 'federazioa', es: 'federacion', t: { eu: 'Federazioa', es: 'Federación' }, children: [
    { id: 'asamblea', eu: 'batzar-nagusia', es: 'asamblea-general', t: { eu: 'Batzar Nagusia', es: 'Asamblea General' } },
    { id: 'junta', eu: 'zuzendaritza-batzordea', es: 'junta-directiva', t: { eu: 'Zuzendaritza batzordea', es: 'Junta directiva' } },
    { id: 'clubes', eu: 'klubak', es: 'clubes', t: { eu: 'Klubak', es: 'Clubes' } },
    { id: 'estatutos', eu: 'estatutoak', es: 'estatutos', t: { eu: 'Estatutoak', es: 'Estatutos' } },
    { id: 'electoral', eu: 'prozesu-elektorala', es: 'proceso-electoral', t: { eu: 'Prozesu elektorala', es: 'Proceso electoral' } },
    { id: 'gala', eu: 'gala', es: 'gala', t: { eu: 'Gala', es: 'Gala' } },   // v27 (ítem 109): de Disciplinas a Federación
  ] },

  { id: 'disciplinas', eu: 'diziplinak', es: 'disciplinas', t: { eu: 'Diziplinak', es: 'Disciplinas' }, children: [
    { id: 'natacion', eu: 'igeriketa', es: 'natacion', t: { eu: 'Igeriketa', es: 'Natación' }, children: [
      { id: 'nat-calendario', eu: 'egutegia', es: 'calendario', t: { eu: 'Egutegia', es: 'Calendario' } },
      { id: 'nat-circulares', eu: 'zirkularrak', es: 'circulares', t: { eu: 'Zirkularrak', es: 'Circulares' } },
      { id: 'nat-records', eu: 'errekorrak', es: 'records', t: { eu: 'Errekorrak eta marka onenak', es: 'Récords y mejores marcas' } },   // v20
      { id: 'nat-lehiaketak', eu: 'lehiaketak', es: 'competiciones', t: { eu: 'Lehiaketak', es: 'Competiciones' }, sub: true },   // v26 (ítem 108)
      { id: 'nat-resultados', eu: 'zuzeneko-emaitzak', es: 'resultados-en-directo', t: { eu: 'Zuzeneko emaitzak', es: 'Resultados en directo' } },
    ] },
    { id: 'artistica', eu: 'igeriketa-artistikoa', es: 'natacion-artistica', t: { eu: 'Igeriketa artistikoa', es: 'Natación artística' }, children: [
      { id: 'art-liga', eu: 'figuren-liga-eskolarra', es: 'liga-escolar-de-figuras', t: { eu: 'Gipuzkoako figuren liga eskolarra', es: 'Liga escolar de figuras de Gipuzkoa' } },
    ] },
    { id: 'waterpolo', eu: 'ur-poloa', es: 'waterpolo', t: { eu: 'Ur poloa', es: 'Waterpolo' }, children: [
      { id: 'wp-calendario', eu: 'egutegia', es: 'calendario', t: { eu: 'Egutegia', es: 'Calendario' } },
      { id: 'wp-resultados', eu: 'emaitzak', es: 'resultados', t: { eu: 'Emaitzak · Gipuzkoako eskola liga', es: 'Resultados · Liga escolar gipuzkoana' } },
    ] },
    { id: 'salvamento', eu: 'salbamendua-eta-sorospena', es: 'salvamento-y-socorrismo', t: { eu: 'Salbamendua eta sorospena', es: 'Salvamento y socorrismo' } },
  ] },

  { id: 'formacion', eu: 'prestakuntza', es: 'formacion', t: { eu: 'Prestakuntza', es: 'Formación' }, sub: true },   // v27 (ítem 109): sección propia del menú, antes de Gipuzkoa Aquatics (no sale en el inicio)
  { id: 'aquatics', eu: 'gipuzkoa-aquatics', es: 'gipuzkoa-aquatics', t: { eu: 'Gipuzkoa Aquatics', es: 'Gipuzkoa Aquatics' } },  // podcast

  // page: true = además de tener subpáginas, es una página con contenido propio
  { id: 'protocolos', eu: 'protokoloak', es: 'protocolos', t: { eu: 'Protokoloak', es: 'Protocolos' }, page: true, children: [
    { id: 'denuncias', eu: 'salaketa-kanala', es: 'canal-de-denuncias', t: { eu: 'Salaketa kanala', es: 'Canal de denuncias' } },
  ] },

  { id: 'galeria', eu: 'galeria', es: 'galeria', t: { eu: 'Galeria', es: 'Galería' } },
  { id: 'contacto', eu: 'kontaktua', es: 'contacto', t: { eu: 'Kontaktua', es: 'Contacto' } },

  // --- Zonas con acceso restringido ---
  // v15: ya no sale en el menú; cada rol entra por su tarjeta del inicio. Para el personal GIF es «Gestión GIF».
  { id: 'intranet', eu: 'intranet', es: 'intranet', t: { eu: 'GIF kudeaketa', es: 'Gestión GIF' }, access: 'private', sub: true, hidden: true },
  { id: 'admin', eu: 'kudeaketa', es: 'administracion', t: { eu: 'Pertsonak eta rolak', es: 'Personas y roles' }, access: 'admin', hidden: true },   // v23: fuera del menú (dentro de Gestión GIF)

  // --- Pantallas fuera del menú ---
  { id: 'profile', eu: 'profila', es: 'perfil', t: { eu: 'Nire profila eta datuak', es: 'Mi perfil y mis datos' }, hidden: true },
  { id: 'privacy', eu: 'pribatutasuna', es: 'privacidad', t: { eu: 'Pribatutasun politika', es: 'Política de privacidad' }, hidden: true },
  // v11: comunicación con la federación (todas las personas) y liquidaciones (equipo arbitral)
  { id: 'consultas', eu: 'federazioarekin-harremana', es: 'comunicacion-con-la-federacion', t: { eu: 'Federazioarekin harremana', es: 'Comunicación con la federación' }, hidden: true, sub: true },
  { id: 'liquidaciones', eu: 'likidazioak', es: 'liquidaciones', t: { eu: 'Likidazioak', es: 'Liquidaciones' }, hidden: true, access: 'private', sub: true },
  // v12
  { id: 'ctgn', eu: 'gitz', es: 'ctgn', t: { eu: 'GITZ · Gipuzkoako Igeriketa Teknifikazio Zentroa', es: 'CTGN · Centro de Tecnificación Guipuzcoana de Natación' }, hidden: true, access: 'ctgn', sub: true },
  { id: 'casos', eu: 'eskaerak', es: 'solicitudes', t: { eu: 'Eskaerak federazioari', es: 'Solicitudes a la federación' }, hidden: true, sub: true },   // v17: para todas las personas
  { id: 'sedes', eu: 'egoitza-eskaera', es: 'solicitud-de-sede', t: { eu: 'Egoitza eskaera', es: 'Solicitud de sede' }, hidden: true, access: 'private', sub: true },   // v21
  { id: 'promesas', eu: 'etorkizunezko-kirolariak', es: 'deportistas-promesa', t: { eu: 'Etorkizunezko kirolariak', es: 'Deportistas promesa' }, hidden: true, access: 'private', sub: true },   // v21
  { id: 'cesiones', eu: 'materialaren-lagapena', es: 'cesion-de-material', t: { eu: 'Materialaren lagapena', es: 'Cesión de material' }, hidden: true, access: 'private', sub: true },
  { id: 'avisos-app', eu: 'leiho-gainerakorra', es: 'pantalla-emergente', t: { eu: 'Leiho gainerakorra', es: 'Pantalla emergente' }, hidden: true, access: 'staff', sub: true },   // v22
  // v23
  { id: 'arbitral', eu: 'epaile-estamentua', es: 'estamento-arbitral', t: { eu: 'Epaile estamentua', es: 'Estamento arbitral' }, hidden: true, sub: true },
  { id: 'bajas', eu: 'bajak-eta-erreleboak', es: 'bajas-y-relevos', t: { eu: 'Bajak eta erreleboak', es: 'Bajas y relevos' }, hidden: true, sub: true },
  { id: 'redes', eu: 'sare-sozialak', es: 'redes-sociales', t: { eu: 'Sare sozialak', es: 'Redes sociales' }, hidden: true, sub: true },
  // v24: informes y memoria, Selección guipuzcoana y valoración de sedes (el acceso se comprueba dentro)
  { id: 'informes', eu: 'txostenak', es: 'informes', t: { eu: 'Txostenak eta deskargak', es: 'Informes y descargas' }, hidden: true, sub: true },
  { id: 'seleccion', eu: 'gipuzkoako-selekzioa', es: 'seleccion-guipuzcoana', t: { eu: 'Gipuzkoako selekzioa', es: 'Selección guipuzcoana' }, hidden: true, sub: true },
  { id: 'valoraciones', eu: 'egoitzen-balorazioa', es: 'valoracion-de-sedes', t: { eu: 'Egoitzen balorazioa', es: 'Valoración de sedes' }, hidden: true, sub: true },
  { id: 'directos', eu: 'zuzenekoak', es: 'directos', t: { eu: 'Zuzeneko emaitzak argitaratu', es: 'Publicar resultados en directo' }, hidden: true, access: 'staff' },
];

// ---------------------------------------------------------------------
export const BY_ID = {};
export const MENU = TREE;

(function flatten(nodes, parent) {
  for (const n of nodes) {
    n.parent = parent || null;
    n.access = n.access || (parent && parent.access) || 'public';
    n.path = {
      eu: (parent ? parent.path.eu + '/' : '') + n.eu,
      es: (parent ? parent.path.es + '/' : '') + n.es,
    };
    BY_ID[n.id] = n;
    if (n.children) flatten(n.children, n);
  }
})(TREE);

/** Dirección (hash) de una pantalla en un idioma. extra = p.ej. id de comunicación o "zona/juez/docs" */
export function href(id, lang, extra) {
  const r = BY_ID[id];
  return '#/' + lang + '/' + r.path[lang] + (extra ? '/' + String(extra).split('/').map(encodeURIComponent).join('/') : '');
}

/** Lee la dirección actual → { lang, route, extra } */
export function parseHash(hash) {
  const parts = decodeURIComponent((hash || '').replace(/^#\/?/, '')).split('/').filter(Boolean);
  const lang = parts[0] === 'es' || parts[0] === 'eu' ? parts.shift() : null;
  const L = lang || 'eu';
  let path = parts.join('/');
  // v27 (ítem 109): direcciones antiguas de Gala y Formación (avisos y correos ya enviados)
  path = path.replace(/^diziplinak\/gala(?=\/|$)/, 'federazioa/gala').replace(/^disciplinas\/gala(?=\/|$)/, 'federacion/gala')
    .replace(/^diziplinak\/prestakuntza(?=\/|$)/, 'prestakuntza').replace(/^disciplinas\/formacion(?=\/|$)/, 'formacion');
  if (!path) return { lang, route: BY_ID.home, extra: null };
  for (const r of Object.values(BY_ID)) if (r.path[L] === path) return { lang, route: r, extra: null };
  // Subpantallas: jakinarazpenak/<id> · intranet/zona/juez/docs · likidazioak/<id>…
  for (const r of Object.values(BY_ID)) {
    if (!r.sub) continue;
    const base = r.path[L] + '/';
    if (path.startsWith(base)) return { lang, route: r, extra: path.slice(base.length) };
  }
  return { lang, route: null, extra: null };
}
