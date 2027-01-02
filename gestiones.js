// =====================================================================
//  INTRANET POR COLECTIVOS (v11)
//  · Gestiones: liquidación de gastos (equipo arbitral) y comunicación
//    con la federación (todas las personas).
//  · Documentación: carpetas y documentos de cada colectivo, por temporadas.
//  · Administración: una zona por colectivo + comunicaciones recibidas.
//  Los archivos se guardan en Google Drive (carpeta "App GIF-FGN") a través
//  de la aplicación web de Apps Script; en la app solo queda la referencia.
// =====================================================================
import { temporadaDe } from './traducir.js';
import { traducirPares, confirmSheet, seasonBar, bindSeason as bindSeasonBar, editorLista, enTemporada, filtros, bindFiltros, coincide } from './ext-common.js';
import { viewPresidencia, presDocs, apartadoPres, viewAsamblea } from './presidencia.js';

export const COLECTIVOS = ['club', 'externo', 'tecnico', 'directivo', 'ctgn', 'tecnicoCTGN', 'juez', 'personal'];   // con Gestiones + Documentación (v20: + entidad externa, técnicos/as CTGN y personal GIF)
export const LIQ_ROLES = ['juez', 'directivo', 'personal', 'presidente', 'tecnicoCTGN'];   // v18: + técnico/a CTGN   // v16: + presidente/a                    // v12: pueden hacer liquidaciones
const ZONAS = ['ctgn', 'juez', 'club', 'externo', 'tecnico', 'directivo'];   // v20: + entidad externa               // v14: mismo orden que el inicio               // v12: orden de las zonas
export const TIPOS = ['pregunta', 'duda', 'consulta', 'sugerencia', 'reclamacion'];
const CONCEPTOS = ['auto', 'colec', 'taxi', 'aloj', 'diet', 'arb', 'otros'];
const KM_EUR = 0.25;   // tarifa antigua: solo para liquidaciones de antes de la v24
// v24 (ítem 96): desplazamiento y puestos arbitrales
const MODOS = { propio: 0.30, ajeno: 0.12, publico: 0 };
const PUESTOS = { arb: 37, dir: 47, crono: 50 };
const kmEur = (d) => (d.kmEur !== undefined ? d.kmEur : d.modo ? MODOS[d.modo] ?? 0 : KM_EUR);
const extraMedias = (h) => Math.max(0, Math.floor((num(h) - 3.5) / 0.5 + 1e-9));
const jornadaEur = (j) => (j.puestos?.length ? Math.max(...j.puestos.map((p) => PUESTOS[p] || 0)) : 0) + (j.ant ? 5 : 0) + 5 * extraMedias(j.horas);
const arbAuto = (d) => (d.jornadas || []).reduce((s, j) => s + jornadaEur(j), 0);
const MAX_AUDIO = 180;     // segundos
const MAX_VIDEO = 60;      // segundos
const MAX_MB = 20;
const DISC = ['nat', 'wp', 'art', 'sal'];

const L = {
  eu: {
    gestiones: 'Kudeaketak', docs: 'Dokumentazioa', gestionesSub: 'Likidazioak · Federazioarekin harremana', gestionesSubX: 'Federazioarekin harremana',
    docsSub: 'Karpetak eta dokumentuak', liqs: 'Likidazioak', liqsSub: 'Tramitatu eta emandakoak ikusi',
    contact: 'Federazioarekin harremana', contactSub: 'Galdera, zalantza, kontsulta, iradokizuna edo erreklamazioa',
    newMsg: 'Mezu berria', myMsgs: 'Nire mezuak', type: 'Mota', msg: 'Mezua', msgPh: 'Idatzi hemen edo sakatu 🎙️ Diktatu',
    pregunta: 'Galdera', duda: 'Zalantza', consulta: 'Kontsulta', sugerencia: 'Iradokizuna', reclamacion: 'Erreklamazioa',
    dictate: 'Diktatu', listening: 'Entzuten… hitz egin', noDictate: 'Gailu honek ez du diktaketa onartzen: erabili teklatuko mikrofonoa.',
    audio: 'Audioa · 3 min', stop: 'Gelditu', media: 'Argazkia / bideoa (1 min)', lowRes: 'Argazkiak eta bideoak bereizmen txikian bidaltzen dira.',
    videoLong: 'Bideoak gehienez minutu 1 iraun dezake.', tooBig: 'Fitxategia handiegia da (gehienez 20 MB).', from: 'Nork',
    sendFed: 'Federazioari bidali', sent: 'Bidalita', answered: 'Erantzunda', pending: 'Zain', sentOk: 'Bidalita. Federazioak erantzuten duenean abisua jasoko duzu.',
    noMsgs: 'Oraindik ez duzu mezurik bidali.', answer: 'Erantzuna', answerOne: 'Erantzuna (bakarra; mezua ixten du)', answerBtn: 'Erantzun eta itxi',
    answeredOk: 'Erantzuna bidalita. Pertsonari abisua iritsiko zaio mugikorrean eta posta elektronikoz.', waitAnswer: 'Erantzunaren zain. Abisua jasoko duzu mugikorrean eta posta elektronikoz.',
    closed: 'mezua itxita', sentOn: 'Bidalia', answeredOn: 'Erantzuna',
    inbox: 'Jasotako mezuak', inboxSub: 'Kolektibo guztietakoak eta erabiltzaileenak', zones: 'Kolektiboen guneak', zoneSub: 'Kudeaketak · Dokumentazioa',
    zoneNote: 'Kolektibo honek ikusten duen gauza bera ikusten duzu, aldatzeko baimenarekin.', sendComm: 'Jakinarazpena bidali', sendCommSub: 'Orain arte bezala',
    all: 'Guztiak', allTypes: 'Mota guztiak', personUsers: 'Erabiltzaileak',
    // Documentación
    season: 'Denboraldia', folder: 'Karpeta', newFolder: 'Karpeta berria', folderName: 'Karpetaren izena', rename: 'Izena aldatu', delFolder: 'Karpeta ezabatu',
    delFolderQ: 'Karpeta eta bere dokumentuak aplikaziotik ezabatu? (Driven gordeta jarraituko dute)', emptyFolder: 'Karpeta hutsik dago.', noFolders: 'Oraindik ez dago dokumentaziorik.',
    addDoc: 'Dokumentua gehitu', fromDrive: 'Google Drivetik', fromPc: 'Ordenagailutik', driveLink: 'Driveko esteka', driveLinkPh: 'https://drive.google.com/file/d/…',
    docName: 'Dokumentuaren izena', disc: 'Diziplina', comp: 'Txapelketa', compNat: 'Txapelketa (igeriketako egutegia)', sede: 'Egoitza',
    manualComp: 'Diziplina honek oraindik ez du egutegirik aplikazioan: eskuz idazten da.', notify: 'Kolektiboari abisatu (mugikorra + posta)',
    publish: 'Argitaratu', cancel: 'Utzi', published: 'Argitaratuta', delDocQ: 'Dokumentua aplikaziotik kendu? (Driven gordeta jarraituko du)',
    badLink: 'Esteka hori ez da Driveko fitxategi batena.', needName: 'Idatzi izena.', needFile: 'Aukeratu fitxategia.', pubOn: 'Argitaratua',
    driveNote: 'Esteka bakarrik gordetzen da: dokumentua Driven jarraitzen du.', pcNote: 'App GIF-FGN Driveko karpetara igotzen da.',
    nat: '🏊 Igeriketa', wp: '🤽 Ur poloa', art: '💃 Igeriketa artistikoa', sal: '🛟 Salbamendua eta sorospena',
    uploading: 'Igotzen…', noScript: 'Oraindik ez dago konektatuta Apps Scripteko web-aplikazioa (ikusi GUIA).',
    // Liquidaciones
    liqNew: 'Likidazioa tramitatu', liqNewSub: 'Joan-etorrien eta arbitrajearen gastuak', liqDone: 'Emandako likidazioak', liqDoneSub: 'Historikoa eta egoera',
    personal: 'Datu pertsonalak', fullName: 'Izen-abizenak', dni: 'NAN', estamento: 'Estamentua: Arbitrala', calidad: 'Kalitatean: Epailea',
    trip: 'Joan-etorria', prov: 'Probintzia', loc: 'Herria', fuera: 'Espainiatik kanpo', fueraLoc: 'Helmuga (hiria eta herrialdea)', fueraPh: 'Adib.: Lisboa, Portugal', fueraHelp: 'Egun bakoitzean idatzi nondik irten zinen (hiria eta herrialdea); Google Mapsek kalkulatuko ditu kilometroak.', motivo: 'Joan-etorriaren arrazoia', perDay: 'Egunaren araberako gastuak', day: 'Eguna',
    modo: 'Nola joan zinen?', modo_propio: 'Nire autoa (0,30 €/km)', modo_ajeno: 'Beste baten autoa (0,12 €/km)', modo_publico: 'Garraio publikoa (txartela)',
    publicoHelp: 'Garraio publikoan ez dago km-rik: idatzi txartelaren zenbatekoa «Garraio kolektiboa» atalean eta gehitu txartela frogagirietan.',
    nJor: 'Jardunaldiak:', jornada: 'Jardunaldia', manana: 'Goizeko jardunaldia', tarde: 'Arratsaldeko jardunaldia', puesto_arb: 'Epailea', puesto_dir: 'Lehiaketa zuzendaria', puesto_crono: 'Kronometrai elektronikoa',
    ant: 'Aurretiaz iristea', horas: 'Iraupena (orduak)', jorTotal: 'Jardunaldia', dosPuestos: 'Bi postu: handiena bakarrik kobratzen da',
    antHelp: 'Zenbateko finkoak. «Aurretiaz iristea»: arbitraje-arauek finkatutako epea baino lehenago iristea (+5 €). 3,5 ordutik gorako ordu erdi oso bakoitzeko +5 €.',
    desde: 'Nondik', hasta: 'Nora', vuelta: 'Itzulera barne (joan-etorria)', kmCalc: 'km kalkulatzen…', kmErr: 'Ezin izan da distantzia kalkulatu: idatzi km eskuz.',
    km: 'km', auto: 'Autobidea', colec: 'Garraio kolektiboa', taxi: 'Taxia', aloj: 'Ostatua', diet: 'Dietak', arb: 'Arbitrajea', otros: 'Besteak',
    dayTotal: 'Eguneko guztira', addDay: 'Beste egun bat gehitu', remove: 'Kendu', total: 'Likidatzeko guztira',
    just: 'Egiaztagiriak', justHelp: 'Autobideko, aparkalekuko, taxiko, ostatuko… tiketak. Federazioari iristen zaion mezuan erantsita doaz.',
    photo: 'Argazkia atera', file: 'Fitxategia igo', pay: 'Ordainketa modua', transfer: 'Banku-transferentzia', iban: 'Banku-kontua (IBAN)',
    savePay: 'Gorde nire NAN eta kontua hurrengorako', payNote: 'Zuk eta GIF-FGNko administrazioak bakarrik ikusten duzue.',
    sign: 'Sinadura', signHelp: 'Sinatu hatzarekin laukian', clear: 'Ezabatu', sendLiq: 'Likidazioa bidali', sendHelp: 'Botoia aktibatzen da zenbatekoa eta sinadura daudenean.',
    liqSent: 'Likidazioa bidalita. Administrazioak berrikusiko du.', making: 'PDFa sortzen eta bidaltzen…', noLiqs: 'Oraindik ez duzu likidaziorik bidali.',
    st_pendiente: 'Zain', st_correccion: 'Zuzenketan', st_aceptada: 'Onartuta', resent: 'Berriro bidalita',
    corrBanner: 'Administrazioak zure likidazioa zuzendu du. Berrikusi horiz markatutako aldaketak, onartu eta sinatu berriro bidaltzeko.',
    corrSend: 'Zuzenketa onartu, sinatu eta bidali', acceptedBanner: 'Zure likidazioa onartuta dago.',
    review: 'Berrikusi', accept: 'Onartu', correct: 'Zuzendu eta itzuli', comment: 'Iruzkina pertsonarentzat', sendCorr: 'Zuzenketa bidali',
    acceptedOk: 'Onartuta. Pertsonari abisua iritsiko zaio.', corrOk: 'Zuzenketa bidalita: pertsonak onartu eta sinatu behar du.',
    pendings: 'Zain daudenak', accepteds: 'Onartuak', viewPdf: 'PDFa ikusi', viewJust: 'Egiaztagiriak', noPending: 'Ez dago likidaziorik zain.',
    noAccepted: 'Ez dago likidazio onarturik.', number: 'Zk.', needAmount: 'Gehitu zenbatekoren bat.', needSign: 'Sinatu bidali aurretik.',
    needDni: 'Idatzi NANa.', needIban: 'Idatzi banku-kontua.', needPlace: 'Aukeratu joan-etorriaren herria.', onlyJudges: 'Atal hau epaile taldearentzat da.',
    resentNote: 'Zuzenketaren ondoren berriro bidalita eta sinatuta.',
    personalZone: 'GIFeko langileak', personalSub: 'Nire likidazioak', cesiones: 'Materialaren lagapena', cesionesSub: 'Eskatu materiala · Nire lagapenak',
    casos: 'Eskaerak federazioari', casosSub: 'Egoitzak, lizentziak, ziurtagiriak, txapelketak', casosAdm: 'Klubetako eskaerak', directos: 'Zuzeneko emaitzak', directosSub: 'Argitaratu Splash-eko esteka',
    ctgnZone: 'GITZ kudeaketa', ctgnZoneSub: 'Entrenamenduak, kirolariak eta txostenak', liqsAll: 'Likidazio guztiak', myLiqs: 'Nire likidazioak', calidadPick: 'Zein kalitatean?',
    est_juez: 'Arbitrala', est_directivo: 'Zuzendaritza', est_personal: 'GIFeko langilea', est_presidente: 'Lehendakaritza', est_tecnicoCTGN: 'GITZ', cal_tecnicoCTGN: 'GITZeko teknikaria', cal_juez: 'Epailea', cal_directivo: 'Zuzendaritzako kidea', cal_personal: 'GIFeko langilea', cal_presidente: 'Lehendakaria',
    onlyLiq: 'Atal hau epaile taldearentzat, zuzendaritzarentzat eta GIFeko langileentzat da.', wpLiga: 'Ur poloa · Liga eskolarra', normDisc: 'Diziplina',
  },
  es: {
    gestiones: 'Gestiones', docs: 'Documentación', gestionesSub: 'Liquidaciones · Comunicación con la federación', gestionesSubX: 'Comunicación con la federación',
    docsSub: 'Carpetas y documentos', liqs: 'Liquidaciones', liqsSub: 'Tramitar y ver las entregadas',
    contact: 'Comunicación con la federación', contactSub: 'Pregunta, duda, consulta, sugerencia o reclamación',
    newMsg: 'Nueva comunicación', myMsgs: 'Mis comunicaciones', type: 'Tipo', msg: 'Mensaje', msgPh: 'Escribe aquí o pulsa 🎙️ Dictar',
    pregunta: 'Pregunta', duda: 'Duda', consulta: 'Consulta', sugerencia: 'Sugerencia', reclamacion: 'Reclamación',
    dictate: 'Dictar', listening: 'Escuchando… habla', noDictate: 'Este dispositivo no permite dictar aquí: usa el micrófono del teclado.',
    audio: 'Audio · 3 min', stop: 'Parar', media: 'Foto / vídeo (1 min)', lowRes: 'Las fotos y vídeos se envían en baja resolución.',
    videoLong: 'El vídeo puede durar como máximo 1 minuto.', tooBig: 'El archivo es demasiado grande (máximo 20 MB).', from: 'De',
    sendFed: 'Enviar a la federación', sent: 'Enviada', answered: 'Respondida', pending: 'Pendiente', sentOk: 'Enviada. Te avisaremos cuando la federación responda.',
    noMsgs: 'Aún no has enviado ninguna comunicación.', answer: 'Respuesta', answerOne: 'Respuesta (una sola; cierra la comunicación)', answerBtn: 'Responder y cerrar',
    answeredOk: 'Respuesta enviada. La persona recibirá el aviso en el móvil y por correo.', waitAnswer: 'Pendiente de respuesta. Te avisaremos en el móvil y por correo.',
    closed: 'comunicación cerrada', sentOn: 'Enviada el', answeredOn: 'Respondida el',
    inbox: 'Comunicaciones recibidas', inboxSub: 'De todos los colectivos y personas usuarias', zones: 'Zonas por colectivo', zoneSub: 'Gestiones · Documentación',
    zoneNote: 'Ves lo mismo que este colectivo, con permiso para modificarlo.', sendComm: 'Enviar comunicación', sendCommSub: 'Como hasta ahora',
    all: 'Todas', allTypes: 'Todos los tipos', personUsers: 'Personas usuarias',
    season: 'Temporada', folder: 'Carpeta', newFolder: 'Nueva carpeta', folderName: 'Nombre de la carpeta', rename: 'Cambiar nombre', delFolder: 'Borrar carpeta',
    delFolderQ: '¿Borrar la carpeta y sus documentos de la app? (En Drive se conservan)', emptyFolder: 'Carpeta vacía.', noFolders: 'Todavía no hay documentación.',
    addDoc: 'Añadir documento', fromDrive: 'Desde Google Drive', fromPc: 'Desde el ordenador', driveLink: 'Enlace de Drive', driveLinkPh: 'https://drive.google.com/file/d/…',
    docName: 'Nombre del documento', disc: 'Disciplina', comp: 'Competición', compNat: 'Competición (calendario de natación)', sede: 'Sede',
    manualComp: 'Esta disciplina aún no tiene calendario en la app: se escribe a mano.', notify: 'Avisar al colectivo (móvil + correo)',
    publish: 'Publicar', cancel: 'Cancelar', published: 'Publicado', delDocQ: '¿Quitar el documento de la app? (En Drive se conserva)',
    badLink: 'Ese enlace no es de un archivo de Drive.', needName: 'Escribe el nombre.', needFile: 'Elige el archivo.', pubOn: 'Publicado el',
    driveNote: 'Se guarda solo el enlace: el documento sigue en Drive.', pcNote: 'Se sube a la carpeta App GIF-FGN de Drive.',
    nat: '🏊 Natación', wp: '🤽 Waterpolo', art: '💃 Natación artística', sal: '🛟 Salvamento y socorrismo',
    uploading: 'Subiendo…', noScript: 'Todavía no está conectada la aplicación web de Apps Script (ver GUIA).',
    liqNew: 'Tramitar liquidación', liqNewSub: 'Gastos de desplazamiento y arbitraje', liqDone: 'Liquidaciones entregadas', liqDoneSub: 'Histórico y estado',
    personal: 'Datos personales', fullName: 'Nombre y apellidos', dni: 'DNI', estamento: 'Estamento: Arbitral', calidad: 'En calidad de: Juez/a',
    trip: 'Desplazamiento', prov: 'Provincia', loc: 'Localidad', fuera: 'Fuera de España', fueraLoc: 'Destino (ciudad y país)', fueraPh: 'P. ej.: Lisboa, Portugal', fueraHelp: 'En cada día escribe desde dónde saliste (ciudad y país); Google Maps calculará los kilómetros.', motivo: 'Motivo del desplazamiento', perDay: 'Gastos por día', day: 'Día',
    modo: '¿Cómo fuiste?', modo_propio: 'Mi coche (0,30 €/km)', modo_ajeno: 'Coche de otra persona (0,12 €/km)', modo_publico: 'Transporte público (billete)',
    publicoHelp: 'En transporte público no hay km: escribe el importe del billete en «Transporte colectivo» y añade el billete en los justificantes.',
    nJor: 'Jornadas:', jornada: 'Jornada', manana: 'Jornada de mañana', tarde: 'Jornada de tarde', puesto_arb: 'Juez/a', puesto_dir: 'Director/a de competición', puesto_crono: 'Crono electrónico',
    ant: 'Anterioridad', horas: 'Duración (horas)', jorTotal: 'Jornada', dosPuestos: 'Dos puestos: se cobra solo el de mayor importe',
    antHelp: 'Importes fijos. «Anterioridad»: llegar antes del plazo que fijan las normas de arbitraje (+5 €). +5 € por cada media hora completa a partir de 3,5 horas.',
    desde: 'Desde', hasta: 'Hasta', vuelta: 'Incluir la vuelta (ida y vuelta)', kmCalc: 'calculando km…', kmErr: 'No se ha podido calcular la distancia: escribe los km a mano.',
    km: 'km', auto: 'Autopista', colec: 'Transporte colectivo', taxi: 'Taxi', aloj: 'Alojamiento', diet: 'Dietas', arb: 'Arbitraje', otros: 'Otros',
    dayTotal: 'Total día', addDay: 'Añadir otro día', remove: 'Quitar', total: 'Total a liquidar',
    just: 'Justificantes', justHelp: 'Tickets de autopista, aparcamiento, taxi, alojamiento… Llegan adjuntos al correo de la federación.',
    photo: 'Hacer foto', file: 'Subir archivo', pay: 'Forma de pago', transfer: 'Transferencia bancaria', iban: 'Cuenta bancaria (IBAN)',
    savePay: 'Guardar mi DNI y cuenta para la próxima vez', payNote: 'Solo lo ves tú y la administración de la GIF-FGN.',
    sign: 'Firma', signHelp: 'Firma con el dedo dentro del recuadro', clear: 'Borrar', sendLiq: 'Enviar liquidación', sendHelp: 'El botón se activa cuando hay importe y firma.',
    liqSent: 'Liquidación enviada. La administración la revisará.', making: 'Creando el PDF y enviando…', noLiqs: 'Aún no has enviado ninguna liquidación.',
    st_pendiente: 'Pendiente', st_correccion: 'En corrección', st_aceptada: 'Aceptada', resent: 'Reenviada',
    corrBanner: 'La administración ha corregido tu liquidación. Revisa los cambios marcados en amarillo, acéptalos y firma de nuevo para reenviarla.',
    corrSend: 'Aceptar corrección, firmar y reenviar', acceptedBanner: 'Tu liquidación está aceptada.',
    review: 'Revisar', accept: 'Aceptar', correct: 'Corregir y devolver', comment: 'Comentario para la persona', sendCorr: 'Enviar corrección',
    acceptedOk: 'Aceptada. La persona recibirá el aviso.', corrOk: 'Corrección enviada: la persona debe aceptarla y firmar.',
    pendings: 'Pendientes', accepteds: 'Aceptadas', viewPdf: 'Ver PDF', viewJust: 'Justificantes', noPending: 'No hay liquidaciones pendientes.',
    noAccepted: 'No hay liquidaciones aceptadas.', number: 'Nº', needAmount: 'Añade algún importe.', needSign: 'Firma antes de enviar.',
    needDni: 'Escribe el DNI.', needIban: 'Escribe la cuenta bancaria.', needPlace: 'Elige la localidad del desplazamiento.', onlyJudges: 'Esta sección es para el equipo arbitral.',
    resentNote: 'Reenviada y firmada de nuevo tras la corrección.',
    personalZone: 'Personal GIF', personalSub: 'Mis liquidaciones', cesiones: 'Cesión de material', cesionesSub: 'Solicitar material · Mis cesiones',
    casos: 'Solicitudes a la federación', casosSub: 'Sedes, licencias, certificados, competición', casosAdm: 'Solicitudes de clubes', directos: 'Resultados en directo', directosSub: 'Publicar el enlace de Splash',
    ctgnZone: 'Gestión CTGN', ctgnZoneSub: 'Entrenamientos, deportistas e informes', liqsAll: 'Todas las liquidaciones', myLiqs: 'Mis liquidaciones', calidadPick: '¿En calidad de?',
    est_juez: 'Arbitral', est_directivo: 'Directivo', est_personal: 'Personal GIF', est_presidente: 'Presidencia', est_tecnicoCTGN: 'CTGN', cal_tecnicoCTGN: 'Técnico/a CTGN', cal_juez: 'Juez/a', cal_directivo: 'Directivo/a', cal_personal: 'Personal GIF', cal_presidente: 'Presidente/a',
    onlyLiq: 'Esta sección es para el equipo arbitral, directivos/as y personal GIF.', wpLiga: 'Waterpolo · Liga escolar', normDisc: 'Disciplina',
  },
};

let C = null;           // contexto que pasa app.js
export function initGestiones(ctx) { C = ctx; }
const tt = (k) => L[C.S.lang][k] ?? k;
const esc = (s) => C.esc(s);
const eur = (n) => (Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0; };
const colLabel = (r) => (r === 'usuario' ? tt('personUsers') : C.ROLE_LABELS[r]?.[C.S.lang] || r);
const card = (href, icon, title, sub, badge = '') => `<a class="card mi-row" href="${href}"><span class="mi-ic">${icon}</span><span class="mi-t"><strong>${esc(title)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${badge}<span class="mi-go">›</span></a>`;
const hIntranet = (x) => C.href('intranet', C.S.lang, x);
const hCons = (x) => C.href('consultas', C.S.lang, x);
const hLiq = (x) => C.href('liquidaciones', C.S.lang, x);
const back = (href) => `<a class="back" href="${href}">‹ ${C.t('back')}</a>`;
const dayFmt = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

// ---------------------------------------------------------------------
//  Archivos: imagen reducida, base64, subida por la aplicación web
// ---------------------------------------------------------------------
export function blobToBase64(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
}
/** Foto → JPEG de 1600 px como máximo (baja resolución) */
function shrinkImage(file, max = 1600, q = 0.78) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob((b) => resolve(b ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}
function videoDuration(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video'); v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(v.duration); };
    v.onerror = () => resolve(0);
    v.src = URL.createObjectURL(file);
  });
}
/** v25.1: copia el archivo en memoria al elegirlo (en Android puede dejar de estar disponible después) y avisa si llega vacío */
const vacioMsg = (n) => (C.S.lang === 'es' ? `El archivo «${n}» está vacío o no se puede leer. Quítalo y vuelve a añadirlo (si está en la nube, descárgalo antes en el dispositivo).` : `«${n}» fitxategia hutsik dago edo ezin da irakurri. Kendu eta gehitu berriro (hodeian badago, deskargatu lehenago gailuan).`);
async function enMemoria(file) {
  let b; try { b = await file.arrayBuffer(); } catch { throw new Error(vacioMsg(file.name)); }
  if (!b.byteLength) throw new Error(vacioMsg(file.name));
  return new File([b], file.name, { type: file.type });
}
/** Prepara un archivo elegido: reduce fotos, comprueba vídeos */
export async function prepareFile(file, opts = {}) {
  // v14: cualquier formato de imagen. Se reduce a JPG si el navegador sabe leerla
  // (JPG, PNG, WEBP, BMP, HEIC en iPhone…); los GIF se quedan tal cual (pueden ser animados);
  // si no se puede convertir (p. ej. HEIC en un ordenador), se sube la original.
  const esImg = (file.type || '').startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|heic|heif|tiff?|avif)$/i.test(file.name);
  if (file.size <= MAX_MB * 1024 * 1024 || esImg) file = await enMemoria(file);
  if (esImg && !/gif$/i.test(file.type) && !/\.gif$/i.test(file.name)) file = await shrinkImage(file);
  if (esImg && !file.type) file = new File([file], file.name, { type: 'image/' + (file.name.split('.').pop() || 'jpeg').toLowerCase() });
  if ((file.type || '').startsWith('video/') && !opts.sinLimiteVideo) {
    const d = await videoDuration(file);
    if (d > MAX_VIDEO + 1) throw new Error(tt('videoLong'));
  }
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(tt('tooBig'));
  return file;
}
/** Sube un archivo a Drive (vía Apps Script) → { id, nombre, mime } */
export async function upload(file, meta) {
  let datos; try { datos = await blobToBase64(file); } catch { throw new Error(vacioMsg(file.name)); }
  if (!file.size || !datos) throw new Error(vacioMsg(file.name));
  let r;
  try { r = await C.api.callScript('subir', { ...meta, nombre: file.name, mime: file.type || 'application/octet-stream', datos }); }
  catch (e) {
    // v14: mensajes claros para los fallos más habituales
    const m = String(e.message || e); const es = C.S.lang === 'es';
    if (/Tipo de archivo desconocido|Acción desconocida/.test(m)) throw new Error(es ? 'La aplicación web de Apps Script no está actualizada: en Apps Script, Implementar › Gestionar implementaciones › ✏️ › Nueva versión › Implementar.' : 'Apps Script-eko web aplikazioa ez dago eguneratuta: Implementar › Gestionar implementaciones › ✏️ › Nueva versión › Implementar.');
    if (/Sin permiso/.test(m)) throw new Error(es ? 'Tu cuenta no tiene permiso para subir aquí. Pide al administrador/a que revise tus roles (en el CTGN hace falta el rol «Técnico/a CTGN»).' : 'Zure kontuak ez du hemen igotzeko baimenik. Eskatu administratzaileari zure rolak berrikusteko (GITZen «GITZeko teknikaria» rola behar da).');
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) throw new Error(es ? `No se ha podido enviar «${file.name}»: no hay respuesta del servidor. Comprueba la conexión e inténtalo de nuevo en unos minutos.` : `Ezin izan da «${file.name}» bidali: zerbitzariak ez du erantzun. Egiaztatu konexioa eta saiatu berriro minutu batzuk barru.`);
    if (/Archivo vac/.test(m)) throw new Error(vacioMsg(file.name));
    if (/demasiado grande/.test(m)) throw new Error(tt('tooBig'));
    throw e;
  }
  return { id: r.id, nombre: file.name, mime: file.type || '' };
}
export const fileIcon = (m = '') => (m.startsWith('image/') ? '📷' : m.startsWith('video/') ? '🎬' : m.startsWith('audio/') ? '🎧' : m.includes('pdf') ? '📄' : '📎');

/** Abre un archivo privado (liquidaciones y comunicaciones) a través de Apps Script */
export async function openPrivate(fileId, ref, title) {
  try {
    C.toast(C.t('loading'));
    const r = await C.api.callScript('ver', { fileId, ref });
    const bytes = Uint8Array.from(atob(r.datos), (c) => c.charCodeAt(0));
    C.openBlob(new Blob([bytes], { type: r.mime }), title || r.nombre);
  } catch (e) { C.toast(e.message || String(e), 'error'); }
}

// ---------------------------------------------------------------------
//  v18 · FOTOS Y VÍDEOS VISIBLES DIRECTAMENTE
//  Miniaturas que se cargan solas al aparecer en pantalla (versión pequeña
//  desde Apps Script) y visor a pantalla completa para deslizar entre ellas.
// ---------------------------------------------------------------------
// v19 · BORRAR LO QUE UNO MISMO HA ENVIADO (lo hace el Apps Script: documento + archivos a la papelera de Drive)
export const borrarPropioBtn = (txt) => `<div class="own-del"><button type="button" class="link danger-link" data-own-del>🗑️ ${esc(txt)}</button></div>`;
export function bindBorrarPropio(view, { col, id, titulo, borra = [], conserva = [], despues }) {
  const b = view.querySelector('[data-own-del]'); if (!b) return;
  b.onclick = async () => {
    if (!(await confirmSheet({ titulo, borra, conserva }))) return;
    b.disabled = true;
    try { await C.api.callScript('borrarPropio', { ref: { col, id } }); C.toast(C.S.lang === 'es' ? 'Borrado.' : 'Ezabatuta.', 'ok'); despues?.(); }
    catch (e) { b.disabled = false; C.toast(/desconocida/i.test(e.message || '') ? (C.S.lang === 'es' ? 'Falta instalar la v19 en el Apps Script (Nueva versión).' : 'Apps Scripten v19 instalatu behar da (Bertsio berria).') : C.errMsg(e), 'error'); }
  };
}
export const isMedia = (m = '') => m.startsWith('image/') || m.startsWith('video/');
export const esFoto = (a) => !a?.mime || isMedia(a.mime);
const MINI = new Map(); const FULL = new Map(); let cola = Promise.resolve(); let activos = 0;
const b64Blob = (r) => new Blob([Uint8Array.from(atob(r.datos), (c) => c.charCodeAt(0))], { type: r.mime || 'application/octet-stream' });
async function verBlob(id, ref, mini) {
  const M = mini ? MINI : FULL; if (M.has(id)) return M.get(id);
  const p = (async () => { while (activos >= 3) await new Promise((r) => setTimeout(r, 120)); activos++;
    try { const r = await C.api.callScript('ver', { fileId: id, ref, ...(mini ? { mini: true } : {}) }); return URL.createObjectURL(b64Blob(r)); } finally { activos--; } })();
  M.set(id, p); p.catch(() => M.delete(id)); return p;
}
/** HTML de la cuadrícula. items: [{ id, mime, nombre }]; del: muestra la ✕; key: identifica la galería */
export function galeria(items, { del = false, key = 'g', small = false } = {}) {
  if (!items?.length) return '';
  const cls = small ? 'uno small' : items.length === 1 ? 'uno' : items.length === 2 ? 'dos' : '';
  return `<div class="gal ${cls}" data-gal="${key}">${items.map((a, i) => { const vid = (a.mime || '').startsWith('video/');
    return `<div class="th" data-gk="${key}" data-gi="${i}" role="button" tabindex="0" aria-label="${esc(a.nombre || (vid ? 'Vídeo' : 'Foto'))}"><img alt="">${vid ? '<span class="play"><i>▶</i></span>' : ''}${del ? `<button type="button" class="x" data-gdel="${i}" title="${C.S.lang === 'es' ? 'Borrar' : 'Ezabatu'}">✕</button>` : ''}</div>`; }).join('')}</div>`;
}
/** Carga las miniaturas, abre el visor y avisa del borrado (onDel(i)) */
export function bindGaleria(root, items, ref, { key = 'g', onDel } = {}) {
  const ths = [...root.querySelectorAll(`.th[data-gk="${key}"]`)]; if (!ths.length) return;
  const carga = (t) => { if (t.dataset.ld) return; t.dataset.ld = 1; const a = items[+t.dataset.gi]; const im = t.querySelector('img');
    verBlob(a.id, ref, true).then((u) => { im.onload = () => t.classList.add('ok'); im.onerror = () => t.classList.add('ok', 'err'); im.src = u; })
      .catch(() => { t.classList.add('ok', 'err'); }); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); carga(e.target); } }), { rootMargin: '200px' }) : null;
  ths.forEach((t) => { if (io) io.observe(t); else carga(t);
    const abrir = (e) => { const d = e.target.closest('[data-gdel]'); if (d) { e.stopPropagation(); onDel?.(+d.dataset.gdel); return; } visor(items, +t.dataset.gi, ref); };
    t.onclick = abrir; t.onkeydown = (e) => { if (e.key === 'Enter') abrir(e); }; });
}
function visor(items, i0, ref) {
  const es = C.S.lang === 'es'; document.querySelector('.gv')?.remove();
  const v = document.createElement('div'); v.className = 'gv sheet-modal'; v.setAttribute('role', 'dialog');
  v.innerHTML = `<div class="gv-top"><span class="gv-n"></span><button type="button" class="gv-x" aria-label="✕">✕</button></div>
    <div class="gv-track">${items.map((a) => `<div class="gv-s" data-v="${(a.mime || '').startsWith('video/') ? 1 : ''}"><span class="gv-ld">⏳</span></div>`).join('')}</div>
    ${items.length > 1 ? '<button type="button" class="gv-a l" aria-label="‹">‹</button><button type="button" class="gv-a r" aria-label="›">›</button>' : ''}
    <div class="gv-bot"><button type="button" class="gv-dl">⬇️ ${es ? 'Descargar' : 'Deskargatu'}</button></div>
    <div class="gv-dots">${items.length > 1 ? items.map(() => '<b></b>').join('') : ''}</div>`;
  document.body.appendChild(v); document.body.classList.add('gv-open');
  const tr = v.querySelector('.gv-track'); const S = [...v.querySelectorAll('.gv-s')];
  const cur = () => Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
  const cargar = (i) => { const s = S[i]; if (!s || s.dataset.ok) return; s.dataset.ok = 1; const a = items[i];
    verBlob(a.id, ref, false).then((u) => { s.innerHTML = s.dataset.v ? `<video src="${u}" controls playsinline preload="metadata"></video>` : `<img src="${u}" alt="">`; })
      .catch((e) => { s.innerHTML = `<p class="gv-err">${esc(e.message || 'Error')}</p>`; delete s.dataset.ok; }); };
  const marca = () => { const i = cur(); v.querySelector('.gv-n').textContent = `${i + 1} ${es ? 'de' : '/'} ${items.length}`; v.querySelectorAll('.gv-dots b').forEach((b, k) => b.classList.toggle('on', k === i)); cargar(i); cargar(i + 1);
    S.forEach((s, k) => { if (k !== i) s.querySelector('video')?.pause(); }); };
  const ir = (i) => tr.scrollTo({ left: Math.max(0, Math.min(items.length - 1, i)) * tr.clientWidth, behavior: 'smooth' });
  let raf = 0; tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(marca); });
  const cerrar = () => { v.remove(); document.body.classList.remove('gv-open'); removeEventListener('keydown', tecla); };
  const tecla = (e) => { if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ir(cur() + 1); if (e.key === 'ArrowLeft') ir(cur() - 1); };
  addEventListener('keydown', tecla);
  v.querySelector('.gv-x').onclick = cerrar; v.querySelector('.gv-a.l')?.addEventListener('click', () => ir(cur() - 1)); v.querySelector('.gv-a.r')?.addEventListener('click', () => ir(cur() + 1));
  v.querySelector('.gv-dl').onclick = async () => { const a = items[cur()]; try { const u = await verBlob(a.id, ref, false); const l = document.createElement('a'); l.href = u; l.download = a.nombre || 'archivo'; document.body.appendChild(l); l.click(); l.remove(); } catch (e) { C.toast(e.message || String(e), 'error'); } };
  requestAnimationFrame(() => { tr.scrollLeft = i0 * tr.clientWidth; marca(); });
}

// ---------------------------------------------------------------------
//  INTRANET: portada, zonas de colectivo y documentación
// ---------------------------------------------------------------------
export async function viewIntranetV11(view, alive, extra, sendSection) {
  const parts = String(extra || '').split('/').filter(Boolean);
  const staff = C.isStaff();
  const mine = ZONAS.filter((r) => C.hasRole(r));
  const L = C.S.lang;
  const hRoute = (id, x) => C.href(id, L, x);
  // Rutas: '' · zona/<rol>[/gestiones|/docs[/carpeta]] · enviar · (antiguas: gestiones, docs)
  if (parts[0] === 'presidencia') return viewPresidencia(view, alive, parts);   // v16
  if (parts[0] === 'asamblea') return viewAsamblea(view, alive);                 // v20: correos y votos de la Asamblea
  // v20: documentación de la Asamblea General (clubes la ven; la gestionan el personal GIF y la presidencia)
  // v27.20: documentación de la Junta Directiva: la publica solo la presidencia; la ven solo la Junta Directiva y la presidencia
  if (parts[0] === 'zona' && parts[1] === 'junta') {
    if (!C.hasRole('presidente') && !C.hasRole('directivo')) { view.innerHTML = `<div class="card notice">🔒 ${C.t('noAccess')}</div>`; return; }
    return viewDocs(view, alive, 'junta', parts[3] || null, C.hasRole('presidente'));
  }
  if (parts[0] === 'zona' && parts[1] === 'asamblea') {
    const adm = staff || C.hasRole('presidente');
    if (!adm && !C.hasRole('club')) { view.innerHTML = `<div class="card notice">🔒 ${C.t('noAccess')}</div>`; return; }
    return viewDocs(view, alive, 'asamblea', parts[3] || null, adm);
  }
  if (!parts.length) {
    if (staff) return gestionHome(view, alive);   // v23 (ítem 93): Pendiente + 6 bloques
    // v15: sin «Intranet»: cada rol entra por su tarjeta del inicio
    if (mine.length === 1) { if (mine[0] === 'ctgn') { location.replace(C.href('ctgn', C.S.lang)); return; } return zoneHome(view, mine[0], false); }
    location.replace(C.href('home', C.S.lang)); return;
  }
  if (parts[0] === 'g' && staff) return gestionGrupo(view, parts[1]);   // v23
  if (parts[0] === 'enviar' && staff) { view.innerHTML = back(hIntranet('')) + sendSection.html; sendSection.bind(view); return; }
  // compatibilidad con enlaces antiguos (avisos de documentos)
  if (parts[0] === 'gestiones') return viewGestiones(view, mine[0] || 'club', false);
  if (parts[0] === 'docs') return viewDocs(view, alive, mine[0] || 'club', parts[1] || null, false);
  if (parts[0] === 'zona' && parts[1] === 'personal' && staff && parts[2] !== 'docs') return zonePersonal(view);
  if (parts[0] === 'zona' && COLECTIVOS.includes(parts[1]) && (staff || C.hasRole(parts[1]) || (parts[1] === 'ctgn' && C.isCTGNMgr()))) {
    // v19: en el CTGN gestionan la documentación los técnicos/as CTGN
    // v20: el personal GIF y el administrador/a también gestionan la documentación del CTGN (solo documentos, nunca datos de salud)
    const col = parts[1]; const adm = col === 'ctgn' ? (C.isCTGNMgr() || staff) : staff;
    if (col === 'ctgn' && staff && !C.isCTGNMgr() && !C.hasRole('ctgn') && parts[2] !== 'docs') { location.replace(hIntranet('zona/ctgn/docs')); return; }
    if (col === 'tecnicoCTGN' && parts[2] !== 'docs') { location.replace(hIntranet('zona/tecnicoCTGN/docs')); return; }
    if (parts[2] === 'docs') return viewDocs(view, alive, col, parts[3] || null, adm);
    if (parts[2] === 'gestiones') return viewGestiones(view, col, adm);
    // v14: la zona CTGN es la propia sección CTGN (allí están Gestiones y Documentación)
    if (col === 'ctgn') { location.replace(C.href('ctgn', C.S.lang)); return; }
    return zoneHome(view, col, adm);
  }
  view.innerHTML = `<div class="card notice">${C.t('notFound')}</div>`;
}
// ---------- v23 (ítem 93): Gestión GIF en 6 bloques ----------
const es_ = () => C.S.lang === 'es';
const T2 = (eu, es) => (es_() ? es : eu);
function gruposGestion() {
  const L = C.S.lang; const hR = (id, x) => C.href(id, L, x);
  const G = [
    { k: 'comunicar', ic: '📣', t: T2('Komunikatu', 'Comunicar'), s: T2('Komunikazioak, leiho gainerakorra, zuzenekoak, sare sozialak', 'Comunicaciones, pantalla emergente, directos, redes'), items: [
      C.hasRole('presidente') && [hIntranet('presidencia'), '🏛️', T2('Lehendakaritza', 'Presidencia'), T2('Batzar Nagusia · Zuzendaritza Batzordea', 'Asamblea General · Junta Directiva')],
      [hIntranet('enviar'), '✉️', tt('sendComm'), tt('sendCommSub')],
      [hR('avisos'), '🔔', T2('Komunikazioak', 'Comunicaciones'), T2('Bidalitakoak eta jasotakoak', 'Enviadas y recibidas')],
      [hR('avisos-app'), '🪧', T2('Leiho gainerakorra', 'Pantalla emergente'), T2('Abisuak eta publizitatea aplikazioa irekitzean', 'Avisos y publicidad al abrir la app')],
      [hR('directos'), '⏱️', tt('directos'), tt('directosSub')],
      [hR('redes'), '📱', T2('Sare sozialak', 'Redes sociales'), T2('Argitalpenak sortu', 'Generar publicaciones')],
    ] },
    { k: 'tramites', ic: '🗂️', t: T2('Eskaerak eta izapideak', 'Solicitudes y trámites'), s: T2('Klubek eta kolektiboek eskatzen dutena', 'Lo que piden clubes y colectivos'), items: [
      [hR('casos', 'federacion'), '🗂️', T2('Eskaerak', 'Solicitudes'), T2('Rol guztienak, denboraldika', 'De todos los roles, por temporada'), 'casos'],
      [hLiq(''), '🧾', tt('liqsAll'), tt('pendings') + ' / ' + tt('accepteds'), 'liq'],
      [hR('cesiones', 'federacion'), '📦', T2('Materialaren lagapena eta kontratazioa', 'Cesión y contratación de material'), T2('Kontratuak, aktak, erabilgarritasuna', 'Contratos, actas, disponibilidad'), 'ces'],
      [hR('sedes', 'federacion'), '<img class="ico-pool" src="piscina.svg" alt="">', T2('Egoitzen banaketa', 'Reparto de sedes'), T2('Zuzendaritza · Batzarra · ebazpena', 'Junta · Asamblea · resolución')],
      [hR('promesas', 'federacion'), '⭐', T2('Etorkizunezko kirolariak', 'Deportistas promesa'), T2('Kluben fitxak · KirolData Excel', 'Fichas de los clubes · Excel KirolData'), 'prom'],
      [C.href('nat-lehiaketak', L, 'igo'), '⬆️', T2('Emaitzak igo (LENEX)', 'Subir resultados (LENEX)'), T2('Lehiaketak · Meet Manager', 'Competiciones · Meet Manager')],   // v27
      [hR('bajas', 'federacion'), '🏊', T2('Bajak eta erreleboak', 'Bajas y relevos'), T2('LENEX eta epeak', 'LENEX y plazos'), 'bajas'],
      [hR('formacion', L === 'es' ? 'gestion' : 'kudeaketa'), '🎓', T2('Prestakuntza', 'Formación'), T2('Ikastaroak sortu eta izen-emateak', 'Crear cursos e inscripciones')],   // v25
      [hR('formacion', L === 'es' ? 'escolar/gestion' : 'sustapena/kudeaketa'), '🏫', T2('Sustapen kanpaina', 'Promoción escolar'), T2('Ikastetxeen eskaerak eta aurrekontuak', 'Solicitudes de los centros y presupuestos'), 'fesc'],
      [hIntranet('zona/personal'), '🧾', tt('personalZone'), T2('Nire likidazioak', 'Mis liquidaciones')],
      [hR('consultas', 'recibidas'), '📜', T2('Lehengo komunikazioak', 'Comunicaciones anteriores'), T2('Historia', 'Historial')],
    ] },
    { k: 'arbitral', ic: '⚖️', t: T2('Epaile estamentua', 'Estamento arbitral'), s: T2('Inkestak, gorabeherak, komunitatea', 'Encuestas, incidencias, comunidad'), items: [
      [hR('arbitral', 'encuestas'), '🗳️', T2('Erabilgarritasun inkestak', 'Encuestas de disponibilidad'), T2('Argitaratu eta emaitzak ikusi', 'Publicar y ver resultados')],
      [hR('arbitral', 'fichas'), '🪪', T2('Epaileen fitxak', 'Fichas arbitrales'), T2('Zona, aktibo, funtzioak', 'Zona, activo, funciones')],
      [hR('arbitral', 'incidencias'), '⚠️', T2('Gorabeherak', 'Incidencias'), T2('Epaileek abisatzen dutena', 'Lo que avisan los árbitros/as'), 'inc'],
      [hR('arbitral', 'comunidad'), '💬', T2('Komunitatea', 'Comunidad'), T2('Mezuak moderatu', 'Moderar mensajes')],
    ] },
    { k: 'docs', ic: '📚', t: T2('Dokumentazioa', 'Documentación'), s: T2('Pantaila bat, kolektiboa aukeratzen duzu', 'Una pantalla, eliges el colectivo'), items: [
      ...['club', 'externo', 'tecnico', 'directivo', 'juez', 'ctgn', 'tecnicoCTGN', 'personal'].map((r) => [hIntranet(`zona/${r}/docs`), zoneIcon(r), r === 'personal' ? tt('personalZone') : C.ROLE_LABELS[r][L], tt('docsSub')]),
      C.isCTGNMgr() && [hR('ctgn'), '🏅', tt('ctgnZone'), tt('ctgnZoneSub')],
    ] },
    { k: 'asamblea', ic: '🏛️', t: T2('Batzar Nagusia', 'Asamblea General'), s: T2('Helbideak, botoak eta dokumentuak', 'Correos, votos y documentos'), items: [
      [hIntranet('asamblea'), '🗳️', T2('Helbideak eta botoak', 'Correos y votos'), T2('Batzarrera bidaltzen dena nork jasotzen duen', 'Quién recibe lo que se envía a la Asamblea')],
      [hIntranet('zona/asamblea/docs'), '📚', T2('Dokumentazioa', 'Documentación'), T2('Aktak, kontuak, aurrekontuak, deialdiak…', 'Actas, cuentas, presupuestos, convocatorias…')],
    ] },
    { k: 'informes', ic: '📊', t: T2('Txostenak eta deskargak', 'Informes y descargas'), s: T2('Memoria, Excelak eta balorazioak', 'Memoria, Excel y valoraciones'), items: [
      [hR('informes'), '📘', T2('Denboraldiko memoria eta deskargak', 'Memoria de la temporada y descargas'), T2('PDF, HTML eta Excel', 'PDF, HTML y Excel')],
      [hR('valoraciones', 'resultados'), '⭐', T2('Egoitzen balorazioa', 'Valoración de sedes'), T2('Erabiltzaileen iritzia, anonimoa', 'Opinión de las personas usuarias, anónima')],
      [hR('seleccion'), '🏅', T2('Gipuzkoako selekzioa', 'Selección guipuzcoana'), T2('Deialdiak', 'Convocatorias')],
    ] },
    { k: 'personas', ic: '👥', t: T2('Pertsonak eta rolak', 'Personas y roles'), s: T2('Pertsonak onartu, rolak eman eta kendu', 'Aceptar personas, dar y quitar roles'), items: [
      [hR('admin'), '👥', T2('Pertsonak eta rolak', 'Personas y roles'), T2('Sarbide eskaerak, bilatu, rolak eta laukitxoak', 'Solicitudes de acceso, buscar, roles y casillas'), 'req'],
    ] },
  ];
  G.forEach((g) => { g.items = g.items.filter(Boolean); });
  return G;
}
async function contarPendientes() {
  const n = {};
  const q = (k, p) => p.then((v) => { n[k] = v; }).catch(() => { n[k] = 0; });
  await Promise.all([
    q('casos', C.api.colList('casos', [['estado', '==', 'pendiente']], null, 500).then((l) => l.length)),
    q('liq', C.api.listLiqs().then((l) => l.filter((c) => c.estado === 'pendiente').length)),
    q('ces', C.api.colList('cesiones', [['estado', '==', 'pendiente']], null, 500).then((l) => l.length)),
    q('prom', C.api.colList('promesas', [['estado', '==', 'pendiente']], null, 500).then((l) => l.length)),
    q('inc', C.api.colList('arbIncidencias', [['estado', '==', 'recibida']], null, 500).then((l) => l.length)),
    q('bajas', C.api.colList('bajasRelevos', [['visto', '==', false]], null, 500).then((l) => l.length)),
    q('req', C.api.countPending()),
    q('fesc', C.api.colList('formEscolar', [['estado', '==', 'pend']], null, 500).then((l) => l.length)),   // v25
  ]);
  return n;
}
const PEND_TXT = () => ({ casos: T2('Eskaerak', 'Solicitudes'), liq: T2('Likidazioak', 'Liquidaciones'), ces: T2('Lagapenak', 'Cesiones'), prom: T2('Promesak', 'Promesas'),
  inc: T2('Gorabeherak', 'Incidencias'), bajas: T2('Bajak eta erreleboak', 'Bajas y relevos'), req: T2('Sarbide eskaerak', 'Solicitudes de acceso'), fesc: T2('Sustapen kanpaina', 'Promoción escolar') });
const PEND_HREF = () => ({ casos: C.href('casos', C.S.lang, 'federacion'), liq: hLiq(''), ces: C.href('cesiones', C.S.lang, 'federacion'), prom: C.href('promesas', C.S.lang, 'federacion'),
  inc: C.href('arbitral', C.S.lang, 'incidencias'), bajas: C.href('bajas', C.S.lang, 'federacion'), req: C.href('admin', C.S.lang), fesc: C.href('formacion', C.S.lang, C.S.lang === 'es' ? 'escolar/gestion' : 'sustapena/kudeaketa') });
async function gestionHome(view, alive) {
  const G = gruposGestion();
  view.innerHTML = C.header('intranet') + `<section class="card pend-box"><div class="pend-h"><h2>${T2('Zain', 'Pendiente')}</h2><span class="fine" id="pend-sum">${C.t('loading')}</span></div><div class="pend-grid" id="pend"></div></section>
    <div class="gg-grid">${G.map((g) => `<a class="gg-card" href="${hIntranet('g/' + g.k)}"><span class="gg-ic">${g.ic}</span><b>${esc(g.t)}</b><small>${esc(g.s)}</small><span class="mi-badge gg-n" data-gn="${g.k}" hidden></span></a>`).join('')}</div>`;
  const n = await contarPendientes(); if (!alive()) return;
  const keys = Object.keys(n).filter((k) => n[k] > 0); const tot = keys.reduce((a, k) => a + n[k], 0);
  view.querySelector('#pend-sum').textContent = tot ? T2(`${tot} gauza erantzunaren zain`, `${tot} ${tot === 1 ? 'cosa espera' : 'cosas esperan'} respuesta`) : '';
  view.querySelector('#pend').innerHTML = keys.length ? keys.map((k) => `<a class="pend-chip" href="${PEND_HREF()[k]}">${esc(PEND_TXT()[k])}<span class="mi-badge">${n[k]}</span></a>`).join('') : `<p class="pend-ok">✓ ${T2('Dena egunean', 'Todo al día')}</p>`;
  for (const g of G) { const s = g.items.reduce((a, it) => a + (it[4] ? n[it[4]] || 0 : 0), 0); const b = view.querySelector(`[data-gn="${g.k}"]`); if (b && s) { b.textContent = s; b.hidden = false; } }
}
async function gestionGrupo(view, k) {
  const g = gruposGestion().find((x) => x.k === k); if (!g) { view.innerHTML = `<div class="card notice">${C.t('notFound')}</div>`; return; }
  view.innerHTML = back(hIntranet('')) + `<h1>${g.ic} ${esc(g.t)}</h1><div class="mi-list">${g.items.map((it) => card(it[0], it[1], it[2], it[3], it[4] ? `<span class="mi-badge" data-pn="${it[4]}" hidden></span>` : '')).join('')}</div>`;
  if (g.items.some((it) => it[4])) contarPendientes().then((n) => { view.querySelectorAll('[data-pn]').forEach((b) => { const v = n[b.dataset.pn]; if (v) { b.textContent = v; b.hidden = false; } }); });
}
function badge(view, sel, n, alive) { const b = view.querySelector(sel); if (b && n && alive()) { b.textContent = n; b.hidden = false; } }
function zoneHome(view, col, admin) {
  view.innerHTML = back(admin ? hIntranet('') : C.href('home', C.S.lang)) + `<h1>${zoneIcon(col)} ${esc(C.ROLE_LABELS[col][C.S.lang])}</h1>${admin ? `<p class="fine">${tt('zoneNote')}</p>` : ''}<div class="mi-list">
    ${col === 'ctgn' ? card(C.href('ctgn', C.S.lang), '🏅', C.S.lang === 'es' ? 'Zona CTGN' : 'GITZ gunea', tt('ctgnZoneSub')) : ''}
    ${col === 'juez' ? card(C.href('arbitral', C.S.lang), '🗳️', C.S.lang === 'es' ? 'Encuestas, incidencias y comunidad' : 'Inkestak, gorabeherak eta komunitatea', C.S.lang === 'es' ? 'Disponibilidad, avisar a la federación, hablar entre árbitros/as' : 'Erabilgarritasuna, federazioari abisatu, epaileen artean hitz egin') : ''}
    ${card(hIntranet(`zona/${col}/gestiones`), '🗂️', tt('gestiones'), gestSub(col))}
    ${card(hIntranet(`zona/${col}/docs`), '📚', tt('docs'), tt('docsSub'))}
    ${col === 'directivo' && (C.hasRole('directivo') || C.hasRole('presidente')) ? card(hIntranet('zona/junta/docs'), '🏛️', C.S.lang === 'es' ? 'Junta Directiva · documentación' : 'Zuzendaritza Batzordea · dokumentazioa', C.S.lang === 'es' ? 'Lo que publica la presidencia solo para la Junta Directiva' : 'Lehendakaritzak Zuzendaritza Batzordearentzat bakarrik argitaratutakoa') : ''}
  </div>`;
}
const gestSub = (col) => (col === 'club' || col === 'tecnico' ? tt('casos') + ' · ' + tt('cesiones') + (C.S.lang === 'es' ? ' · sedes · promesas' : ' · egoitzak · promesak') : col === 'externo' ? tt('casos') + ' · ' + tt('cesiones') : LIQ_ROLES.includes(col) ? tt('gestionesSub') : tt('gestionesSubX'));
function zonePersonal(view) {
  view.innerHTML = back(hIntranet('')) + `<h1>🏛️ ${tt('personalZone')}</h1><div class="mi-list">
    ${card(hLiq('nueva'), '🧾', tt('liqNew'), tt('liqNewSub'))}
    ${myCompraRoles().length ? card(hLiq('compra'), '🛒', T2('Materiala erosteagatiko likidazioa', 'Liquidación por compra de material'), T2('Zure diruarekin erositakoa itzultzeko (tiketarekin)', 'Para que te devuelvan lo que compraste con tu dinero (con ticket)')) : ''}
    ${card(hLiq('entregadas'), '📂', tt('myLiqs'), tt('liqDoneSub'))}
    ${card(hIntranet('zona/personal/docs'), '📚', tt('docs'), tt('docsSub'))}</div>`;   // v20
}
const zoneIcon = (r) => ({ club: '🏢', externo: '🤝', tecnico: '🧑‍🏫', directivo: '👔', ctgn: '🏅', tecnicoCTGN: '🏋️', juez: '⚖️', personal: '🏛️', asamblea: '🗳️' }[r] || '👥');

function viewGestiones(view, col, admin) {
  const L = C.S.lang;
  const base = hIntranet('zona/' + col);
  const clubish = col === 'club' || col === 'tecnico' || col === 'externo';   // v20: + entidad externa
  view.innerHTML = back(base) + `<h1>🗂️ ${tt('gestiones')}${admin ? ' · ' + esc(C.ROLE_LABELS[col][L]) : ''}</h1><div class="mi-list">
    ${LIQ_ROLES.includes(col) ? card(admin ? hLiq('') : hLiq(''), '🧾', tt('liqs'), tt('liqsSub')) : ''}
    ${card(C.href('casos', L, admin ? 'federacion/' + col : ''), '🗂️', L === 'es' ? 'Solicitudes a la federación' : 'Eskaerak federazioari', L === 'es' ? 'Conversación con la federación, por motivos' : 'Elkarrizketa federazioarekin, arrazoien arabera')}
    ${clubish ? card(C.href('cesiones', L, admin ? 'federacion' : ''), '📦', tt('cesiones'), tt('cesionesSub')) : ''}
    ${col === 'externo' ? card(C.href('formacion', L, admin ? (L === 'es' ? 'escolar/gestion' : 'sustapena/kudeaketa') : (L === 'es' ? 'escolar' : 'sustapena')), '🏫', L === 'es' ? 'Promoción escolar' : 'Sustapen kanpaina', L === 'es' ? 'Pedir sesiones para tu centro escolar (calendario)' : 'Zure ikastetxerako saioak eskatu (egutegia)') : ''}
    ${col === 'club' || col === 'tecnico' ? card(C.href('sedes', L, admin ? 'federacion' : ''), '<img class="ico-pool" src="piscina.svg" alt="">', L === 'es' ? 'Solicitud de sede' : 'Egoitza eskaera', L === 'es' ? 'Ser sede u organizador de las competiciones' : 'Txapelketen egoitza edo antolatzaile izatea')
      + card(C.href('promesas', L, admin ? 'federacion' : ''), '⭐', L === 'es' ? 'Deportistas promesa' : 'Etorkizunezko kirolariak', L === 'es' ? 'Fichas para la Diputación Foral (KirolData)' : 'Foru Aldundirako fitxak (KirolData)')
      + card(C.href('bajas', L, admin ? 'federacion' : ''), '🏊', L === 'es' ? 'Bajas y relevos' : 'Bajak eta erreleboak', L === 'es' ? 'Competiciones con cronometraje electrónico' : 'Kronometraia elektronikoko txapelketak')
      + card(C.href('seleccion', L), '🏅', L === 'es' ? 'Selección guipuzcoana' : 'Gipuzkoako selekzioa', L === 'es' ? 'Convocatorias de la selección' : 'Selekzioaren deialdiak')
      + card(C.href('valoraciones', L, 'resultados'), '📊', L === 'es' ? 'Valoración de nuestras sedes' : 'Gure egoitzen balorazioa', L === 'es' ? 'Opinión anónima de quienes fueron' : 'Joan zirenen iritzi anonimoa') : ''}
  </div>`;
}

// ---------- Documentación ----------
const SEASONS = () => { const cur = temporadaDe(); const y0 = 2026; const y = Number(cur.slice(0, 4)); const out = []; for (let i = y; i >= y0; i--) out.push(`${i}-${i + 1}`); return out; };
async function viewDocs(view, alive, col, folderId, admin) {
  const st = (C.S.docs ||= { temporada: temporadaDe() });
  const base = `zona/${col}/docs`;   // v16: también sin ser administración (antes 'docs' y se perdía el colectivo con varios roles)
  const up = col === 'junta' ? (C.hasRole('presidente') ? hIntranet('presidencia') : hIntranet('zona/directivo'))
    : col === 'asamblea' ? (C.hasRole('club') ? hIntranet('zona/club/docs') : C.isStaff() ? hIntranet('') : hIntranet('presidencia'))
    : (col === 'ctgn' || col === 'tecnicoCTGN') && !C.isStaff() ? C.href('ctgn', C.S.lang) : col === 'tecnicoCTGN' || (col === 'ctgn' && C.isStaff() && !C.isCTGNMgr()) ? hIntranet('') : hIntranet('zona/' + col);
  // v16: apartado con lo que envía la presidencia (Asamblea General / Junta Directiva / Presidencia)
  // v20: sin apartado de la presidencia en el CTGN, técnicos/as CTGN y entidades externas
  const conPres = !SIN_PRES.includes(col);
  if (folderId === '_pres') { if (!conPres) { location.hash = hIntranet(base); return; } return presDocs(view, alive, col, hIntranet(base)); }
  view.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
  let carpetas = []; let docs = [];
  try {
    [carpetas, docs] = await Promise.all([C.api.listCarpetas(st.temporada, col), C.api.listDocumentos(st.temporada, col)]);
    // Primera vez: carpetas iniciales del equipo arbitral
    // v20: carpetas iniciales de la Asamblea General
    if (admin && (col === 'asamblea' || col === 'junta') && st.temporada === temporadaDe() && !carpetas.length) {
      let o = 0; for (const [eu, esN] of (col === 'junta' ? SEED_JUNTA : SEED_ASAM)) await C.api.addCarpeta({ temporada: st.temporada, colectivo: col, nombre_eu: eu, nombre_es: esN, orden: ++o });
      carpetas = await C.api.listCarpetas(st.temporada, col);
    }
    if (admin && col === 'juez' && st.temporada === temporadaDe()) {
      if (await seedJuez(st.temporada, carpetas, docs)) [carpetas, docs] = await Promise.all([C.api.listCarpetas(st.temporada, col), C.api.listDocumentos(st.temporada, col)]);
    }
  } catch (e) { if (alive()) view.innerHTML = `<div class="card notice">${C.errMsg(e)}</div>`; return; }
  if (!alive()) return;
  carpetas.sort((a, b) => (a.orden || 0) - (b.orden || 0) || fname(a).localeCompare(fname(b)));
  if (!admin) carpetas = carpetas.filter((f) => !f.oculto);   // v17: carpetas ocultas
  // v17: el mismo selector de temporada que el resto de la app (‹ Temporada 2026-27 ›)
  const stS = { temp: st.temporada.slice(0, 5) + st.temporada.slice(7) };
  const seasonSel = seasonBar(stS);
  const bindSeason = () => bindSeasonBar(view, stS, () => { st.temporada = `${stS.temp.slice(0, 4)}-${Number(stS.temp.slice(0, 4)) + 1}`; location.hash = hIntranet(base); viewDocs(view, alive, col, null, admin); });

  if (!folderId) {
    view.innerHTML = back(up) + `<h1>${col === 'junta' ? '🏛️ ' + (C.S.lang === 'es' ? 'Junta Directiva · documentación' : 'Zuzendaritza Batzordea · dokumentazioa') : col === 'asamblea' ? '🗳️ ' + (C.S.lang === 'es' ? 'Asamblea General' : 'Batzar Nagusia') : `📚 ${tt('docs')}${admin || col === 'tecnicoCTGN' ? ' · ' + esc(C.ROLE_LABELS[col][C.S.lang]) : ''}`}</h1>${seasonSel}
      ${conPres ? `<div class="mi-list">${card(hIntranet(`${base}/_pres`), col === 'asamblea' ? '📨' : '🏛️', apartadoPres(col), col === 'asamblea' ? (C.S.lang === 'es' ? 'Convocatorias y comunicaciones a la Asamblea, por fecha' : 'Batzarrerako deialdiak eta komunikazioak, dataren arabera') : (C.S.lang === 'es' ? 'Comunicaciones de la presidencia, por fecha' : 'Lehendakaritzaren komunikazioak, dataren arabera'))}
        ${col === 'club' ? card(hIntranet('zona/asamblea/docs'), '🗳️', C.S.lang === 'es' ? 'Asamblea General' : 'Batzar Nagusia', C.S.lang === 'es' ? 'Convocatorias, actas, cuentas, presupuestos, memorias, elecciones' : 'Deialdiak, aktak, kontuak, aurrekontuak, memoriak, hauteskundeak') : ''}</div>` : ''}
      <div class="mi-list">${carpetas.length ? carpetas.map((f) => {
        const n = docs.filter((d) => d.carpeta === f.id).length;
        return `<div class="folder-row ${f.oculto ? 'oculto' : ''}">${card(hIntranet(`${base}/${f.id}`), f.designaciones ? '📋' : '📘', fname(f) + (f.oculto ? (C.S.lang === 'es' ? ' (oculta)' : ' (ezkutuan)') : ''), `${n} ${C.S.lang === 'es' ? 'documento(s)' : 'dokumentu'}`)}
          ${admin ? `<span class="folder-tools"><button class="icon-btn" data-f-del="${esc(f.id)}" title="${tt('delFolder')}">🗑️</button></span>` : ''}</div>`;
      }).join('') : `<p class="muted">${tt('noFolders')}</p>`}</div>
      ${admin ? `<div class="actions"><button class="btn" id="f-add">＋ ${C.S.lang === 'es' ? 'Nueva carpeta' : 'Karpeta berria'}</button><button class="btn" id="d-add0">＋ ${tt('addDoc')}</button></div>
        <button class="btn secondary" id="f-new">⚙️ ${C.S.lang === 'es' ? 'Gestionar carpetas' : 'Karpetak kudeatu'}</button><p class="fine">${C.S.lang === 'es' ? 'Cada 1 de octubre se empieza una temporada nueva.' : 'Urriaren 1ean denboraldi berria hasten da.'}</p>` : ''}`;
    bindSeason();
    if (admin) {
      // v20: crear una carpeta a la vista y añadir documentos eligiendo la carpeta (o creándola)
      view.querySelector('#f-add').onclick = () => {
        const L0 = C.S.lang === 'es';
        const mm = modal(`<h3>＋ ${L0 ? 'Nueva carpeta' : 'Karpeta berria'}</h3><form class="form" id="nf"><label>${L0 ? 'Nombre (castellano)' : 'Izena (gaztelaniaz)'}<input name="es" maxlength="80"></label>
          <label>${L0 ? 'Nombre (euskera)' : 'Izena (euskaraz)'}<input name="eu" maxlength="80"></label><p class="fine">${L0 ? 'Si solo escribes uno, se traduce al otro idioma.' : 'Bat bakarrik idazten baduzu, beste hizkuntzara itzultzen da.'}</p>
          <div class="actions"><button class="btn">${L0 ? 'Crear' : 'Sortu'}</button><button type="button" class="btn secondary" data-close>${tt('cancel')}</button></div></form>`);
        const nf = mm.querySelector('#nf'); nf.es.focus();
        nf.onsubmit = async (e) => { e.preventDefault(); const d = { nombre_es: nf.es.value.trim(), nombre_eu: nf.eu.value.trim() };
          if (!d.nombre_es && !d.nombre_eu) return C.toast(L0 ? 'Escribe el nombre.' : 'Idatzi izena.', 'error');
          nf.querySelector('.btn').disabled = true;
          try { await traducirPares(C.api, d, [['nombre_eu', 'nombre_es']]); } catch { d.nombre_es ||= d.nombre_eu; d.nombre_eu ||= d.nombre_es; }
          try { const id = await C.api.addCarpeta({ temporada: st.temporada, colectivo: col, ...d, orden: carpetas.length + 1 }); mm.remove(); location.hash = hIntranet(`${base}/${id}`); }
          catch (err) { C.toast(C.errMsg(err), 'error'); nf.querySelector('.btn').disabled = false; } };
      };
      view.querySelector('#d-add0').onclick = () => docDialog(null, col, st.temporada, (fid) => { location.hash = hIntranet(`${base}/${fid}`); }, carpetas);
      // v17: el mismo editor de listas que motivos, bloques y ejercicios
      view.querySelector('#f-new').onclick = () => {
        const L0 = C.S.lang === 'es';
        const items = carpetas.map((f) => ({ id: f.id, eu: f.nombre_eu || '', es: f.nombre_es || '', oculto: !!f.oculto, desig: !!f.designaciones, pordisc: !!f.porDisciplina }));
        const m = editorLista({ titulo: L0 ? 'Carpetas' : 'Karpetak', datos: { c: items },
          extra: (x, i) => `<label class="check"><input type="checkbox" data-i="${i}" data-k="desig" ${x.desig ? 'checked' : ''}> ${L0 ? 'Designaciones (pide competición y sede)' : 'Izendapenak (txapelketa eta egoitza)'}</label>
            <label class="check"><input type="checkbox" data-i="${i}" data-k="pordisc" ${x.pordisc ? 'checked' : ''}> ${L0 ? 'Agrupar por disciplina' : 'Diziplinaka multzokatu'}</label>`,
          onSave: async (D) => {
            let orden = carpetas.length;
            for (const x of D.c) {
              const d = { nombre_eu: x.eu, nombre_es: x.es, oculto: !!x.oculto, designaciones: !!x.desig, porDisciplina: !!x.pordisc };
              if (carpetas.some((f) => f.id === x.id)) await C.api.updateCarpeta(x.id, d, col);
              else await C.api.addCarpeta({ temporada: st.temporada, colectivo: col, ...d, orden: ++orden });
            }
            m.remove(); viewDocs(view, alive, col, null, admin);
          } });
      };
      view.querySelectorAll('[data-f-del]').forEach((b) => { b.onclick = async (e) => { e.preventDefault(); if (!(await confirmSheet({ titulo: C.S.lang === 'es' ? 'Borrar la carpeta' : 'Karpeta ezabatu', borra: [C.S.lang === 'es' ? 'La carpeta y todos sus documentos de la app' : 'Karpeta eta bere dokumentu guztiak aplikaziotik'], conserva: [C.S.lang === 'es' ? 'Los archivos en Google Drive' : 'Fitxategiak Google Driven'] }))) return;
        const f = b.dataset.fDel; for (const d of docs.filter((x) => x.carpeta === f)) await C.api.deleteDocumento(d.id, col);
        await C.api.deleteCarpeta(f, col); viewDocs(view, alive, col, null, admin); }; });
    }
    return;
  }
  const f = carpetas.find((x) => x.id === folderId);
  if (!f) { view.innerHTML = back(hIntranet(base)) + `<div class="card notice">${C.t('notFound')}</div>`; return; }
  const mine = docs.filter((d) => d.carpeta === f.id).sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  const row = (d) => `<div class="idoc-row" data-doc="${esc(d.id)}">
      <span class="doc-ic">${fileIcon(d.mime || 'pdf')}</span>
      <span class="doc-t"><strong>${esc(docName(d).replace(/_+/g, ' ').replace(/\.(pdf|docx?|xlsx?|pptx?|odt|jpe?g|png)$/i, ''))}</strong><small>${d.designacion ? `${esc(tt(d.designacion.disc))} · ${esc(d.designacion.comp)} · <span class="sede-pill">${esc(d.designacion.sede)}</span>` : d.origen ? esc(d.origen) : `${tt('pubOn')} ${C.fmtDate(d.fecha)}`}</small></span>
      ${admin ? `<button class="icon-btn" data-d-del="${esc(d.id)}" aria-label="✕">✕</button>` : '<span class="mi-go">›</span>'}</div>`;
  let list = '';
  if (f.designaciones) {
    const groups = {};
    mine.forEach((d) => { const k = d.designacion ? `${d.designacion.fecha || ''}|${d.designacion.comp}` : '|—'; (groups[k] ||= []).push(d); });
    list = Object.keys(groups).sort().reverse().map((k) => `<h3 class="grp-h">${esc(k.split('|')[1])}${k.split('|')[0] ? ` <small>${dayFmt(k.split('|')[0])}</small>` : ''}</h3>` +
      groups[k].sort((a, b) => (a.designacion?.sede || '').localeCompare(b.designacion?.sede || '')).map(row).join('')).join('');
  } else if (f.porDisciplina) {
    // v12: normativas agrupadas por disciplina (Natación, Waterpolo…)
    const order = ['nat', 'wp', 'art', 'sal', ''];
    list = order.map((k) => { const g = mine.filter((d) => (d.disc || '') === k).sort((a, b) => (a.orden || 99) - (b.orden || 99));
      return g.length ? `<h3 class="grp-h">${k ? esc(tt(k)) : '—'}</h3>` + g.map(row).join('') : ''; }).join('');
  } else list = mine.map(row).join('');
  view.innerHTML = back(hIntranet(base)) + `<h1>${f.designaciones ? '📋' : '📘'} ${esc(fname(f))}</h1><p class="fine">${tt('season')} ${esc(st.temporada)}</p>
    ${admin ? `<button class="btn" id="d-add">＋ ${tt('addDoc')}</button>` : ''}
    <div class="card idoc-list">${list || `<p class="muted">${tt('emptyFolder')}</p>`}</div>`;
  view.querySelectorAll('[data-doc]').forEach((el) => { el.onclick = (e) => { if (e.target.closest('[data-d-del]')) return; const d = mine.find((x) => x.id === el.dataset.doc);
    if (d.url) window.open(d.url, '_blank', 'noopener'); else if (col === 'junta') openPrivate(d.driveId, { col: 'juntaDocs', id: d.id }, d.nombre); else C.openPdf(d.driveId, d.nombre); }; });   // v27.20: la Junta, archivo privado
  if (admin) {
    view.querySelector('#d-add').onclick = () => docDialog(f, col, st.temporada, (fid) => { if (fid !== folderId) location.hash = hIntranet(`${base}/${fid}`); else viewDocs(view, alive, col, folderId, admin); }, carpetas);
    view.querySelectorAll('[data-d-del]').forEach((b) => { b.onclick = async () => { if (!(await confirmSheet({ titulo: C.S.lang === 'es' ? 'Borrar el documento' : 'Dokumentua ezabatu', borra: [C.S.lang === 'es' ? 'El documento de esta carpeta' : 'Karpeta honetako dokumentua'], conserva: [C.S.lang === 'es' ? 'El archivo en Google Drive' : 'Fitxategia Google Driven'] }))) return; await C.api.deleteDocumento(b.dataset.dDel, col); viewDocs(view, alive, col, folderId, admin); }; });
  }
}
const SIN_PRES = ['ctgn', 'tecnicoCTGN', 'externo', 'junta'];
const SEED_JUNTA = [['Deialdiak', 'Convocatorias'], ['Aktak', 'Actas'], ['Kontuak eta aurrekontuak', 'Cuentas y presupuestos'], ['Txostenak', 'Informes'], ['Bestelakoak', 'Otros']];   // v27.20
const SEED_ASAM = [['Aktak', 'Actas'], ['Kontuak', 'Cuentas'], ['Aurrekontuak', 'Presupuestos'], ['Memoriak', 'Memorias'],
  ['Ohiko deialdiak', 'Convocatorias ordinarias'], ['Ezohiko deialdiak', 'Convocatorias extraordinarias'], ['Hauteskundeak', 'Elecciones']];
// v12: carpetas y documentos iniciales del equipo arbitral (normativas de natación y waterpolo)
const SEED_DOCS = [
  ['nat', 1, 'Igeriketako araudia', 'Reglamento de natación', 'RFEN (2026/03)', '1FBov3pu12i-UiQwsaFtcXqFLGJoitXdd'],
  ['nat', 2, 'Igeriketa bokaliaren 3. zirkularra', 'Circular de la Vocalía de Natación nº 3', 'RFEN (2026/03)', '1qTndxkvSeMpwPZPuYeprDU-_FE8-JxVJ'],
  ['nat', 3, 'Eskolako igeriketa araudia', 'Reglamento escolar de natación', 'DFG - GFA', '1WTOVTXeIGo0YRPO8uUYAkn4eMBaHyC98'],
  ['nat', 4, 'Eskolarren arautegien moldaketak', 'Adaptaciones de los reglamentos escolares', 'GFA (2025-2026)', '16Jfv_HLr4USZZO9JMBUutrJmC3Gf6OLU'],
  ['nat', 5, 'Master igeriketako araudia', 'Reglamento de natación máster', 'RFEN (2023-2025)', '1Wmd0KxJHphVa9WYlRck1UEGvnTwtQw_U'],
  ['nat', 6, 'Kategorien banaketa (2025-2026)', 'Distribución de categorías (2025-2026)', '', '13Uwy3A38TGZ-hxjUuqWpuIT7EUtOt2an'],
  ['wp', 1, 'Liga eskolarreko araudia', 'Reglamento de la Liga Escolar', 'Gipuzkoako Eskola Liga 26-27', '1mhPP-9AbcsuVpMpRkDw7cJQz3HhcQ0bK'],
];
const SEED_WP = [
  [1, 'Akta digitalaren gida', 'Guía del acta digital', '', '16F7y0VtgEPf47SbI_0_FzJGnH2n8XiCS', ''],
  [2, 'Proiektu teknikoa 26-27', 'Proyecto técnico 26-27', '', '106YOy71NopTPalZ012LDhZ_ZhbpJ-zed', ''],
  [3, 'Akta digitalaren eredua (egin kopia bat)', 'Modelo de acta digital (hacer una copia)', 'Google Sheets', '', 'https://docs.google.com/spreadsheets/d/1WjU7ZXI499mLaJn_kh9xmzhT6HzAKOTA93lXyIWY_Ic/copy'],
];
async function seedJuez(temporada, carpetas, docs) {
  let changed = false;
  const find = (es) => carpetas.find((f) => (f.nombre_es || '').toLowerCase() === es.toLowerCase());
  let norm = find('Normativas y reglamentos');
  if (!norm) { await C.api.addCarpeta({ temporada, colectivo: 'juez', nombre_eu: 'Arautegiak eta erregelamenduak', nombre_es: 'Normativas y reglamentos', orden: 1, designaciones: false, porDisciplina: true }); changed = true; }
  else if (!norm.porDisciplina) { await C.api.updateCarpeta(norm.id, { porDisciplina: true }); changed = true; }
  if (!find('Designaciones arbitrales')) { await C.api.addCarpeta({ temporada, colectivo: 'juez', nombre_eu: 'Epaileen izendapenak', nombre_es: 'Designaciones arbitrales', orden: 2, designaciones: true }); changed = true; }
  if (!find('Waterpolo · Liga escolar')) { await C.api.addCarpeta({ temporada, colectivo: 'juez', nombre_eu: 'Ur poloa · Liga eskolarra', nombre_es: 'Waterpolo · Liga escolar', orden: 3, designaciones: false }); changed = true; }
  if (changed) carpetas = await C.api.listCarpetas(temporada, 'juez');
  norm = find('Normativas y reglamentos'); const wp = find('Waterpolo · Liga escolar');
  const has = (k) => docs.some((d) => d.seed === k);
  for (const [disc, orden, eu, es, origen, id] of SEED_DOCS) {
    const k = 'v12-' + id; if (has(k) || !norm) continue;
    await C.api.addDocumento({ temporada, colectivo: 'juez', carpeta: norm.id, disc, orden, nombre: es, nombre_es: es, nombre_eu: eu, origen, driveId: id, mime: 'application/pdf', notificado: true, seed: k }); changed = true;
  }
  for (const [orden, eu, es, origen, id, url] of SEED_WP) {
    const k = 'v12-wp-' + orden; if (has(k) || !wp) continue;
    await C.api.addDocumento({ temporada, colectivo: 'juez', carpeta: wp.id, orden, nombre: es, nombre_es: es, nombre_eu: eu, origen, driveId: id, url, mime: url ? 'sheet' : 'application/pdf', notificado: true, seed: k }); changed = true;
  }
  return changed;
}
const fname = (f) => (C.S.lang === 'es' ? f.nombre_es || f.nombre_eu : f.nombre_eu || f.nombre_es) || '—';
const docName = (d) => (C.S.lang === 'es' ? d.nombre_es || d.nombre : d.nombre_eu || d.nombre) || '—';

function modal(html) {
  const m = document.createElement('div'); m.className = 'sheet-modal'; m.innerHTML = `<div class="sheet">${html}</div>`;
  document.body.appendChild(m); m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  return m;
}
function folderDialog(f, save) {
  const m = modal(`<h3>📁 ${f ? tt('rename') : tt('newFolder')}</h3><form class="form" id="fd">
    <label>${tt('folderName')} (EU)<input name="eu" value="${esc(f?.nombre_eu || '')}" maxlength="80"></label>
    <label>${tt('folderName')} (ES)<input name="es" value="${esc(f?.nombre_es || '')}" maxlength="80"></label>
    <p class="fine">${C.S.lang === 'es' ? 'Basta con un idioma: el otro se traduce automáticamente.' : 'Hizkuntza bat nahikoa da: bestea automatikoki itzultzen da.'}</p>
    <label class="check"><input type="checkbox" name="desig" ${f?.designaciones ? 'checked' : ''}> ${C.S.lang === 'es' ? 'Carpeta de designaciones (pide competición y sede)' : 'Izendapenen karpeta (txapelketa eta egoitza eskatzen ditu)'}</label>
    <label class="check"><input type="checkbox" name="pordisc" ${f?.porDisciplina ? 'checked' : ''}> ${C.S.lang === 'es' ? 'Agrupar los documentos por disciplina' : 'Dokumentuak diziplinaka multzokatu'}</label>
    <div class="actions"><button class="btn">${C.t('save')}</button><button type="button" class="btn secondary" data-x>${tt('cancel')}</button></div></form>`);
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('#fd').onsubmit = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target);
    const nm = { nombre_eu: fd.get('eu').trim(), nombre_es: fd.get('es').trim() };
    if (!nm.nombre_eu && !nm.nombre_es) return C.toast(tt('folderName'), 'error');
    await traducirPares(C.api, nm, [['nombre_eu', 'nombre_es']]);
    try { await save({ ...nm, designaciones: !!fd.get('desig'), porDisciplina: !!fd.get('pordisc') }); m.remove(); C.toast(C.t('saved'), 'ok'); }
    catch (err) { C.toast(C.errMsg(err), 'error'); }
  };
}
const driveIdOf = (u) => { const m = String(u || '').match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})|^([\w-]{25,})$/); return m ? m[1] || m[2] || m[3] : null; };

// v20: «Añadir documento»: explorador del Drive de info@gif.eus (marcar uno o varios archivos), enlace o archivo del ordenador,
//      y «Añadir a: [carpeta ▾]» con «+ Nueva carpeta» para crearla en el mismo paso.
const NUEVA = '__nueva';
async function docDialog(f, col, temporada, done, carpetas = []) {
  const L0 = C.S.lang === 'es';
  // v20.1 (seguridad): el explorador del Drive y «pegar enlace» solo para el personal GIF y la administración
  const conDrive = C.isStaff() && col !== 'junta';   // v27.20: en la Junta, solo desde el dispositivo (archivo privado)
  let src = conDrive ? 'explorer' : 'pc'; let comps = [];
  const sel = new Map();   // id → { name, mime }
  const folders = carpetas.length ? carpetas : (f ? [f] : []);
  const fold = () => { const v = m.querySelector('[name=dest]').value; return v === NUEVA ? null : folders.find((x) => x.id === v); };
  const needComps = folders.some((x) => x.designaciones);
  if (needComps) {
    try {
      const idx = await C.api.getCalendarIndex();
      const cal = idx?.actual ? await C.api.getCalendar(idx.actual) : null;
      const today = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
      comps = (cal?.competiciones || []).filter((c) => (c.fin || c.inicio) >= today).sort((a, b) => a.inicio.localeCompare(b.inicio));
      // v24 (ítem 95): lo ya publicado no se vuelve a ofrecer (competición + sede)
      const docs = await C.api.listDocumentos(temporada, col).catch(() => []);
      const hechas = new Set(docs.filter((d) => d.designacion).flatMap((d) => (d.designacion.items || [{ compId: d.designacion.compId, sede: d.designacion.sede }]).map((x) => `${x.compId}|${x.sede}`)));
      comps = comps.map((c) => ({ ...c, libres: (c.sedes || []).map((x) => x.lugar).filter(Boolean).filter((sd) => !hechas.has(`${c.id}|${sd}`)) }))
        .filter((c) => (c.sedes || []).filter((x) => x.lugar).length ? c.libres.length : !hechas.has(`${c.id}|`));
    } catch (e) { console.warn(e); }
  }
  const compName = (c) => (C.S.lang === 'es' ? (c.nombre_es || C.nombreEs(c.nombre)) : String(c.nombre).split('\n')[0]);
  const m = modal(`<h3>＋ ${tt('addDoc')}</h3><form class="form" id="dd">
    <label>${L0 ? 'Añadir a' : 'Hona gehitu'}<select name="dest">${folders.map((x) => `<option value="${esc(x.id)}" ${f && x.id === f.id ? 'selected' : ''}>${esc(fname(x))}</option>`).join('')}<option value="${NUEVA}" ${!folders.length ? 'selected' : ''}>＋ ${L0 ? 'Nueva carpeta…' : 'Karpeta berria…'}</option></select></label>
    <div id="d-newf" hidden class="two"><label>${L0 ? 'Nombre (castellano)' : 'Izena (gaztelaniaz)'}<input name="nf_es" maxlength="80"></label><label>${L0 ? 'Nombre (euskera)' : 'Izena (euskaraz)'}<input name="nf_eu" maxlength="80"></label></div>
    ${conDrive ? `<div class="chips"><button type="button" class="chip on" data-src="explorer">📁 ${L0 ? 'Desde Google Drive' : 'Google Drivetik'}</button><button type="button" class="chip" data-src="drive">🔗 ${L0 ? 'Pegar enlace' : 'Esteka itsatsi'}</button><button type="button" class="chip" data-src="pc">💻 ${tt('fromPc')}</button></div>` : ''}
    <div id="d-exp" class="drv" ${conDrive ? '' : 'hidden'}><div class="drv-path" id="dx-path"></div>
      <div class="drv-q"><input type="search" id="dx-q" placeholder="🔍 ${L0 ? 'Buscar en el Drive…' : 'Drivean bilatu…'}"></div>
      <div class="drv-list" id="dx-list"><p class="muted">${C.t('loading')}</p></div>
      <p class="fine" id="dx-n"></p></div>
    <label id="d-link" hidden>${tt('driveLink')}<input name="link" placeholder="${tt('driveLinkPh')}"></label>
    <label id="d-file" ${conDrive ? 'hidden' : ''}>${tt('file')}<input name="file" type="file"></label>
    <p class="fine" id="d-note">${L0 ? 'Solo se publica lo que marcas; el documento sigue en el Drive de la federación.' : 'Markatzen duzuna bakarrik argitaratzen da; dokumentua federazioaren Driven geratzen da.'}</p>
    <label id="d-name" ${conDrive ? 'hidden' : ''}>${tt('docName')}<input name="nombre" maxlength="140"></label>
    <div id="d-desig" hidden><label>${tt('disc')}<select name="disc">${DISC.map((d) => `<option value="${d}">${tt(d)}</option>`).join('')}</select></label><div id="d-cs"></div></div>
    <label id="d-ndisc" hidden>${tt('normDisc')}<select name="ndisc">${DISC.map((d) => `<option value="${d}">${tt(d)}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" name="avisar" checked> ${tt('notify')}</label>
    <div class="actions"><button class="btn" id="dd-ok">${tt('publish')}</button><button type="button" class="btn secondary" data-x>${tt('cancel')}</button></div></form>`);
  const form = m.querySelector('#dd');
  m.querySelector('[data-x]').onclick = () => m.remove();
  const okBtn = m.querySelector('#dd-ok');
  const refreshBtn = () => { okBtn.textContent = src === 'explorer' ? (sel.size ? (L0 ? `Añadir ${sel.size} archivo(s)` : `${sel.size} fitxategi gehitu`) : tt('publish')) : tt('publish');
    m.querySelector('#dx-n').textContent = sel.size ? (L0 ? `${sel.size} marcado(s): ` : `${sel.size} markatuta: `) + [...sel.values()].map((x) => x.name).join(' · ') : ''; };
  const drawCS = () => {
    const box = m.querySelector('#d-cs'); if (!box) return;
    if (form.disc.value === 'nat' && comps.length) {
      // v24 (ítem 95): varias competiciones y sedes con un solo documento, agrupadas por día
      const byDay = {}; comps.forEach((c, i) => (byDay[c.inicio] ||= []).push([c, i]));
      box.innerHTML = `<p class="fine">${L0 ? 'Marca las competiciones y sedes que cubre este documento (solo salen las que aún no tienen designación).' : 'Markatu dokumentu honek hartzen dituen txapelketak eta egoitzak (izendapenik ez dutenak bakarrik agertzen dira).'}</p>
        <div class="desig-pick">${Object.entries(byDay).map(([dia, arr]) => `<div class="dp-day"><label class="check dp-dayh"><input type="checkbox" data-dday="${esc(dia)}"> <b>${dayFmt(dia)}</b></label>
          ${arr.map(([c, i]) => `<div class="dp-comp"><label class="check"><input type="checkbox" data-dc="${i}" data-dd="${esc(dia)}"> ${esc(compName(c))}</label>
            ${c.libres.length > 1 ? `<div class="dp-sedes">${c.libres.map((sd) => `<label class="check"><input type="checkbox" data-ds="${i}" value="${esc(sd)}"> ${esc(sd)}</label>`).join('')}</div>` : c.libres.length ? `<span class="fine">${esc(c.libres[0])}</span>` : ''}</div>`).join('')}</div>`).join('')}</div>`;
      const sync = () => { const ck = [...box.querySelectorAll('[data-dc]:checked')].map((x) => comps[+x.dataset.dc]);
        if (src !== 'explorer' && (!form.nombre.value || form.nombre.dataset.auto) && ck.length) { form.nombre.value = (L0 ? 'Designación ' : 'Izendapena ') + (ck.length === 1 ? compName(ck[0]) : dayFmt(ck[0].inicio)); form.nombre.dataset.auto = '1'; } };
      box.onchange = (e) => { const t = e.target;
        if (t.dataset.dday) box.querySelectorAll(`[data-dd="${CSS.escape(t.dataset.dday)}"]`).forEach((x) => { x.checked = t.checked; x.dispatchEvent(new Event('change', { bubbles: true })); });
        else if (t.dataset.dc !== undefined) box.querySelectorAll(`[data-ds="${t.dataset.dc}"]`).forEach((x) => { x.checked = t.checked; });
        else if (t.dataset.ds !== undefined && t.checked) { const c = box.querySelector(`[data-dc="${t.dataset.ds}"]`); if (c) c.checked = true; }
        sync(); };
    } else box.innerHTML = `<label>${tt('comp')}<input name="compT" maxlength="140"></label><label>${tt('sede')}<input name="sedeT" maxlength="80"></label><p class="fine">${tt('manualComp')}</p>`;
  };
  const destUpd = () => { const fo = fold(); m.querySelector('#d-newf').hidden = !!fo || !form.dest.value || form.dest.value !== NUEVA;
    m.querySelector('#d-desig').hidden = !fo?.designaciones; m.querySelector('#d-ndisc').hidden = !fo?.porDisciplina; if (fo?.designaciones) drawCS(); };
  form.dest.onchange = destUpd; destUpd();
  form.disc.onchange = drawCS;
  m.querySelectorAll('[data-src]').forEach((b) => { b.onclick = () => {
    src = b.dataset.src; m.querySelectorAll('[data-src]').forEach((x) => x.classList.toggle('on', x === b));
    m.querySelector('#d-exp').hidden = src !== 'explorer'; m.querySelector('#d-link').hidden = src !== 'drive'; m.querySelector('#d-file').hidden = src !== 'pc';
    m.querySelector('#d-name').hidden = src === 'explorer';
    m.querySelector('#d-note').textContent = src === 'pc' ? tt('pcNote') : src === 'drive' ? tt('driveNote') : (L0 ? 'Solo se publica lo que marcas; el documento sigue en el Drive de la federación.' : 'Markatzen duzuna bakarrik argitaratzen da; dokumentua federazioaren Driven geratzen da.');
    refreshBtn(); }; });
  form.file.onchange = () => { if (!form.nombre.value && form.file.files[0]) form.nombre.value = form.file.files[0].name.replace(/\.\w+$/, ''); };
  form.nombre.oninput = () => { delete form.nombre.dataset.auto; };
  // ---- explorador ----
  const stack = [];   // carpetas abiertas [{id,name}]
  const list = m.querySelector('#dx-list');
  const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : n ? Math.max(1, Math.round(n / 1024)) + ' KB' : '');
  const icon = (x) => (x.drive ? '🗂️' : x.folder ? '📁' : fileIcon(x.mime || ''));
  const drawPath = (q) => { m.querySelector('#dx-path').innerHTML = `info@gif.eus › ` + (q ? `<b>🔍 ${esc(q)}</b>` : [`<button type="button" data-up="-1">${L0 ? 'Inicio' : 'Hasiera'}</button>`, ...stack.map((x, i) => (i === stack.length - 1 ? `<b>${esc(x.name)}</b>` : `<button type="button" data-up="${i}">${esc(x.name)}</button>`))].join(' › '));
    m.querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => { stack.length = +b.dataset.up + 1; abrir(); }; }); };
  const pinta = (items, q) => {
    drawPath(q);
    list.innerHTML = items.length ? items.map((x) => x.folder ? `<button type="button" class="fi" data-open="${esc(x.id)}" data-n="${esc(x.name)}"><span class="fic">${icon(x)}</span><span class="fn">${esc(x.name)}${x.drive ? `<small>${L0 ? 'Unidad compartida' : 'Unitate partekatua'}</small>` : ''}</span><span class="mi-go">›</span></button>`
      : `<label class="fi ${sel.has(x.id) ? 'sel' : ''}"><span class="fic">${icon(x)}</span><span class="fn">${esc(x.name)}<small>${kb(x.size)}${x.mod ? ' · ' + C.fmtDate(x.mod) : ''}</small></span><input type="checkbox" data-pick="${esc(x.id)}" ${sel.has(x.id) ? 'checked' : ''}></label>`).join('')
      : `<p class="muted">${L0 ? 'Carpeta vacía.' : 'Karpeta hutsik.'}</p>`;
    list.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { m.querySelector('#dx-q').value = ''; stack.push({ id: b.dataset.open, name: b.dataset.n }); abrir(); }; });
    list.querySelectorAll('[data-pick]').forEach((cb) => { cb.onchange = () => { const x = items.find((y) => y.id === cb.dataset.pick);
      if (cb.checked) sel.set(x.id, { name: x.name, mime: x.mime }); else sel.delete(x.id); cb.closest('.fi').classList.toggle('sel', cb.checked); refreshBtn(); }; });
  };
  let tok = 0;
  const abrir = async (q = '') => { const my = ++tok; list.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
    try { const r = await C.api.callScript('drive', q ? { q } : { folderId: stack.length ? stack[stack.length - 1].id : '' }); if (my !== tok) return; pinta(r.items || [], q); }
    catch (e) { if (my === tok) list.innerHTML = `<p class="alert-line">${esc(/acción|Unknown|desconocid/i.test(e.message || '') ? (L0 ? 'El Apps Script todavía no tiene el explorador: instala la versión 20 (y haz «Nueva versión»).' : 'Apps Script-ak oraindik ez du arakatzailea: instalatu 20. bertsioa.') : (e.message || String(e)))}</p>`; } };
  let qT = 0; m.querySelector('#dx-q').oninput = (e) => { clearTimeout(qT); const v = e.target.value.trim(); qT = setTimeout(() => (v.length >= 2 ? abrir(v) : abrir()), 400); };
  if (conDrive) abrir(); else m.querySelector('#d-note').textContent = tt('pcNote');
  refreshBtn();
  form.onsubmit = async (e) => {
    e.preventDefault();
    okBtn.disabled = true; okBtn.textContent = tt('uploading');
    try {
      // carpeta de destino (nueva si hace falta)
      let fo = fold();
      if (!fo) {
        let nEs = form.nf_es.value.trim(); let nEu = form.nf_eu.value.trim(); if (!nEs && !nEu) throw new Error(L0 ? 'Escribe el nombre de la carpeta nueva.' : 'Idatzi karpeta berriaren izena.');
        nEs ||= nEu; nEu ||= nEs;
        const id = await C.api.addCarpeta({ temporada, colectivo: col, nombre_eu: nEu, nombre_es: nEs, orden: folders.length + 1 });
        fo = { id, nombre_eu: nEu, nombre_es: nEs };
      }
      const base = { temporada, colectivo: col, carpeta: fo.id, notificado: !form.avisar.checked };
      if (fo.porDisciplina) base.disc = form.ndisc.value;
      if (fo.designaciones) {
        const disc = form.disc.value;
        if (disc === 'nat' && comps.length) {
          const box = m.querySelector('#d-cs'); const items = [];
          box.querySelectorAll('[data-dc]:checked').forEach((x) => { const i = +x.dataset.dc; const c = comps[i];
            const sds = c.libres.length > 1 ? [...box.querySelectorAll(`[data-ds="${i}"]:checked`)].map((y) => y.value) : c.libres.length ? [c.libres[0]] : [''];
            sds.forEach((sd) => items.push({ compId: c.id, comp: compName(c), fecha: c.inicio, sede: sd })); });
          if (!items.length) throw new Error(L0 ? 'Marca al menos una competición.' : 'Markatu txapelketa bat gutxienez.');
          const comps1 = [...new Set(items.map((x) => x.comp))];
          base.designacion = { disc, comp: comps1.join(' · '), compId: items[0].compId, fecha: items[0].fecha, sede: [...new Set(items.map((x) => x.sede).filter(Boolean))].join(' · '), items };
        }
        else { const comp = form.compT.value.trim(); const sede = form.sedeT.value.trim(); if (!comp || !sede) throw new Error(L0 ? 'Escribe la competición y la sede.' : 'Idatzi txapelketa eta egoitza.'); base.designacion = { disc, comp, sede, fecha: '' }; }
      }
      if (src === 'explorer') {
        if (!sel.size) throw new Error(L0 ? 'Marca al menos un archivo.' : 'Markatu fitxategi bat gutxienez.');
        for (const [driveId, x] of sel) {
          await C.api.callScript('compartir', { fileId: driveId });
          await C.api.addDocumento({ ...base, nombre: x.name.replace(/\.[a-z0-9]{2,5}$/i, ''), driveId, mime: x.mime || 'application/pdf' });
        }
      } else {
        const nombre = form.nombre.value.trim(); if (!nombre) throw new Error(tt('needName'));
        let driveId; let mime = 'application/pdf';
        if (src === 'drive') { driveId = driveIdOf(form.link.value); if (!driveId) throw new Error(tt('badLink')); await C.api.callScript('compartir', { fileId: driveId }); }
        else { const file = form.file.files[0]; if (!file) throw new Error(tt('needFile'));
          const r = await upload(file, { tipo: 'doc', colectivo: col, temporada, carpeta: fo.nombre_es || fo.nombre_eu }); driveId = r.id; mime = r.mime; }
        await C.api.addDocumento({ ...base, nombre, driveId, mime });
      }
      m.remove(); C.toast(tt('published'), 'ok'); done(fo.id);
    } catch (err) { C.toast(err.message && !err.code ? err.message : C.errMsg(err), 'error'); okBtn.disabled = false; refreshBtn(); }
  };
}

// ---------------------------------------------------------------------
//  COMUNICACIÓN CON LA FEDERACIÓN (todas las personas)
// ---------------------------------------------------------------------
export async function viewConsultas(view, alive, extra) {
  const parts = String(extra || '').split('/').filter(Boolean);
  if (parts[0] === 'recibidas') return C.isStaff() ? viewInbox(view, alive, parts[1] || '') : (view.innerHTML = `<div class="card notice">🔒 ${C.t('noAccess')}</div>`);
  // v17: «Comunicaciones con la federación» pasa a «Solicitudes»; aquí queda solo el historial
  if (parts[0] === 'nueva' || !parts[0]) { location.replace(C.href('casos', C.S.lang, parts[0] === 'nueva' ? 'nueva' : '')); return; }
  if (parts[0]) return viewConsulta(view, alive, parts[0]);
  const zs = ZONAS.filter((r) => C.hasRole(r));
  const up = !zs.length ? C.href('home', C.S.lang) : hIntranet('zona/' + zs[0] + '/gestiones');
  view.innerHTML = back(up) + `<h1>✉️ ${tt('contact')}</h1><p class="fine">${tt('contactSub')}</p>
    <a class="btn" href="${hCons('nueva')}">✉️ ${tt('newMsg')}</a><h2>${tt('myMsgs')}</h2><div class="card" id="my-msgs"><p class="muted">${C.t('loading')}</p></div>`;
  let list = [];
  try { list = await C.api.listMyConsultas(C.S.user.uid); } catch (e) { console.error(e); }
  if (!alive()) return;
  list.sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  view.querySelector('#my-msgs').innerHTML = list.length ? list.map((c) => `<a class="msg-row" href="${hCons(c.id)}">
      <span class="msg-t"><span class="tipo-tag">${esc(tt(c.tipo))}</span><span>${esc((c.texto || fileIcon((c.adjuntos || [])[0]?.mime) + ' …').slice(0, 80))}</span><small>${C.fmtDate(c.fecha)}</small></span>
      <span class="st-pill ${c.estado === 'respondida' ? 'ok' : 'wait'}">${c.estado === 'respondida' ? tt('answered') : tt('sent')}</span></a>`).join('')
    : `<p class="muted">${tt('noMsgs')}</p>`;
}

const DRAFT = { tipo: 'consulta', texto: '', files: [] };
function viewNewConsulta(view) {
  const P = C.S.profile;
  view.innerHTML = back(hCons('')) + `<h1>✉️ ${tt('newMsg')}</h1>
    <form class="card form" id="cons-form">
      <p class="fine">${tt('from')}: <strong>${esc(C.fullName(P))}</strong> (${esc(colLabel(C.role()))})</p>
      <fieldset><legend>${tt('type')}</legend><div class="chips">${TIPOS.map((k) => `<button type="button" class="chip ${DRAFT.tipo === k ? 'on' : ''}" data-tipo="${k}">${tt(k)}</button>`).join('')}</div></fieldset>
      <label>${tt('msg')}<textarea name="texto" rows="6" maxlength="5000" placeholder="${tt('msgPh')}">${esc(DRAFT.texto)}</textarea></label>
      <div class="tools3">
        <button type="button" class="tool" id="c-dict"><b>🎙️</b>${tt('dictate')}</button>
        <button type="button" class="tool" id="c-rec"><b>🎧</b><span>${tt('audio')}</span></button>
        <label class="tool"><b>📷</b>${tt('media')}<input type="file" accept="image/*,video/*" id="c-media" hidden></label>
      </div>
      <div class="att-list" id="c-att"></div>
      <p class="fine">${tt('lowRes')}</p>
      <button class="btn" id="c-send">${tt('sendFed')}</button>
    </form>`;
  const form = view.querySelector('#cons-form');
  const drawAtt = () => { view.querySelector('#c-att').innerHTML = DRAFT.files.map((f, i) => `<span class="att">${fileIcon(f.type)} ${esc(f.name.slice(0, 24))} <button type="button" data-rm="${i}" aria-label="✕">✕</button></span>`).join('');
    view.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { DRAFT.files.splice(+b.dataset.rm, 1); drawAtt(); }; }); };
  drawAtt();
  form.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => { DRAFT.tipo = b.dataset.tipo; form.querySelectorAll('[data-tipo]').forEach((x) => x.classList.toggle('on', x === b)); }; });
  form.texto.oninput = () => { DRAFT.texto = form.texto.value; };
  // Dictado (reconocimiento de voz del navegador)
  view.querySelector('#c-dict').onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return C.toast(tt('noDictate'), 'error');
    const r = new SR(); r.lang = C.S.lang === 'es' ? 'es-ES' : 'eu-ES'; r.interimResults = false; r.continuous = false;
    const btn = view.querySelector('#c-dict'); btn.classList.add('rec');
    r.onresult = (ev) => { const txt = [...ev.results].map((x) => x[0].transcript).join(' '); form.texto.value = (form.texto.value + ' ' + txt).trim(); DRAFT.texto = form.texto.value; };
    r.onend = () => btn.classList.remove('rec'); r.onerror = () => { btn.classList.remove('rec'); C.toast(tt('noDictate'), 'error'); };
    C.toast(tt('listening')); r.start();
  };
  // Grabación de audio (máx. 3 minutos)
  let rec = null; let timer = null;
  view.querySelector('#c-rec').onclick = async () => {
    const btn = view.querySelector('#c-rec');
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = []; rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        clearInterval(timer); stream.getTracks().forEach((tr) => tr.stop());
        const type = rec.mimeType || 'audio/webm'; const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        DRAFT.files.push(new File(chunks, `audio-${Date.now()}.${ext}`, { type })); rec = null;
        btn.classList.remove('rec'); btn.querySelector('span').textContent = tt('audio'); drawAtt();
      };
      rec.start(); let s = 0; btn.classList.add('rec');
      timer = setInterval(() => { s++; btn.querySelector('span').textContent = `${tt('stop')} (${s}s)`; if (s >= MAX_AUDIO) rec?.stop(); }, 1000);
    } catch (e) { C.toast(e.message || 'audio', 'error'); }
  };
  view.querySelector('#c-media').onchange = async (e) => {
    for (const f of e.target.files) { try { DRAFT.files.push(await prepareFile(f)); } catch (err) { C.toast(err.message, 'error'); } }
    e.target.value = ''; drawAtt();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!DRAFT.texto.trim() && !DRAFT.files.length) return C.toast(C.S.lang === 'es' ? 'Escribe un mensaje o añade un archivo.' : 'Idatzi mezu bat edo gehitu fitxategi bat.', 'error');
    const btn = view.querySelector('#c-send'); btn.disabled = true; btn.textContent = tt('uploading');
    try {
      const adjuntos = [];
      for (const f of DRAFT.files) adjuntos.push(await upload(f, { tipo: 'consulta', colectivo: C.role() }));
      await C.api.addConsulta({ uid: C.S.user.uid, nombre: C.fullName(C.S.profile), email: C.S.user.email, colectivo: C.role(), idioma: C.S.lang,
        tipo: DRAFT.tipo, texto: DRAFT.texto.trim(), adjuntos });
      DRAFT.texto = ''; DRAFT.files = []; DRAFT.tipo = 'consulta';
      C.toast(tt('sentOk'), 'ok'); location.hash = hCons('');
    } catch (err) { C.toast(err.message && !err.code ? err.message : C.errMsg(err), 'error'); btn.disabled = false; btn.textContent = tt('sendFed'); }
  };
}

async function viewConsulta(view, alive, id) {
  view.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
  let c = null; try { c = await C.api.getConsulta(id); } catch (e) { console.error(e); }
  if (!alive()) return;
  if (!c) { view.innerHTML = `<div class="card notice">${C.t('notFound')}</div>`; return; }
  const staff = C.isStaff();
  if (!staff && c.estado === 'respondida' && !c.leida) C.api.markConsultaLeida(id).then(() => { if (C.S.consCount) { C.S.consCount--; document.querySelectorAll('.contact-count').forEach((el) => { el.textContent = C.S.consCount; el.hidden = !C.S.consCount; }); } }).catch(() => {});
  const atts = galeria((c.adjuntos || []).filter((a) => isMedia(a.mime)), { key: 'k' }) + (c.adjuntos || []).map((a, i) => (isMedia(a.mime) ? '' : `<button class="att" data-att="${i}">${fileIcon(a.mime)} ${esc(a.nombre)}</button>`)).join('');
  view.innerHTML = back(staff ? hCons('recibidas') : hCons('')) + `<h1>${esc(tt(c.tipo))}${staff ? ' · ' + esc(c.nombre) : ''}</h1>
    ${staff ? `<p class="fine">${esc(colLabel(c.colectivo))} · ${esc(c.email || '')}</p>` : ''}
    <div class="bubble me">${c.texto ? `<p>${esc(c.texto).replace(/\n/g, '<br>')}</p>` : ''}${atts ? `<div class="att-list">${atts}</div>` : ''}<small>${tt('sentOn')} ${C.fmtDate(c.fecha)}</small></div>
    ${c.estado === 'respondida'
      ? `<div class="bubble fed"><strong>GIF-FGN</strong><p>${esc(c.respuesta).replace(/\n/g, '<br>')}</p><small>${tt('answeredOn')} ${C.fmtDate(c.fechaRespuesta)} · ${tt('closed')}</small></div>`
      : staff ? `<form class="card form" id="ans"><label>${tt('answerOne')}<textarea name="r" rows="5" required maxlength="5000"></textarea></label><button class="btn">${tt('answerBtn')}</button></form>`
        : `<p class="fine">⏳ ${tt('waitAnswer')}</p>`}
    ${c.uid === C.S.user.uid ? borrarPropioBtn(C.S.lang === 'es' ? 'Borrar esta comunicación' : 'Komunikazio hau ezabatu') : ''}`;
  bindBorrarPropio(view, { col: 'consultas', id, titulo: C.S.lang === 'es' ? 'Borrar la comunicación' : 'Komunikazioa ezabatu',   // v19
    borra: C.S.lang === 'es' ? ['La comunicación y la respuesta', 'Sus archivos en Drive (a la papelera)'] : ['Komunikazioa eta erantzuna', 'Bere fitxategiak Driven (zakarrontzira)'], despues: () => { location.hash = hCons(''); } });
  view.querySelectorAll('[data-att]').forEach((b) => { b.onclick = () => { const a = c.adjuntos[+b.dataset.att]; openPrivate(a.id, { col: 'consultas', id }, a.nombre); }; });
  bindGaleria(view, (c.adjuntos || []).filter((a) => isMedia(a.mime)), { col: 'consultas', id }, { key: 'k' });   // v18
  const f = view.querySelector('#ans');
  if (f) f.onsubmit = async (e) => {
    e.preventDefault(); const r = f.r.value.trim(); if (!r) return;
    f.querySelector('.btn').disabled = true;
    try { await C.api.answerConsulta(id, r, C.S.user.uid); C.toast(tt('answeredOk'), 'ok'); viewConsulta(view, alive, id); }
    catch (err) { C.toast(C.errMsg(err), 'error'); f.querySelector('.btn').disabled = false; }
  };
}

async function viewInbox(view, alive, colFilter) {
  const st = (C.S.inbox ||= { estado: 'pend', tipo: '' });
  view.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
  let list = []; try { list = await C.api.listConsultas(); } catch (e) { view.innerHTML = `<div class="card notice">${C.errMsg(e)}</div>`; return; }
  if (!alive()) return;
  const cols = ['usuario', ...COLECTIVOS];
  const draw = () => {
    const ls = list.filter((c) => (st.estado === 'pend' ? c.estado !== 'respondida' : c.estado === 'respondida') && (!colFilter || c.colectivo === colFilter) && (!st.tipo || c.tipo === st.tipo))
      .sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
    const nP = list.filter((c) => c.estado !== 'respondida' && (!colFilter || c.colectivo === colFilter)).length;
    view.innerHTML = back(colFilter ? hIntranet(`zona/${colFilter}/gestiones`) : hIntranet('')) + `<h1>📥 ${tt('inbox')}${colFilter ? ' · ' + esc(colLabel(colFilter)) : ''}</h1>
      <div class="seg"><button data-e="pend" class="${st.estado === 'pend' ? 'on' : ''}">${tt('pending')} ${nP ? `(${nP})` : ''}</button><button data-e="ok" class="${st.estado === 'ok' ? 'on' : ''}">${tt('answered')}</button></div>
      <div class="filters-row">
        ${colFilter ? '' : `<select id="i-col"><option value="">${tt('all')}</option>${cols.map((r) => `<option value="${r}">${esc(colLabel(r))}</option>`).join('')}</select>`}
        <select id="i-tipo"><option value="">${tt('allTypes')}</option>${TIPOS.map((k) => `<option value="${k}" ${st.tipo === k ? 'selected' : ''}>${tt(k)}</option>`).join('')}</select>
      </div>
      <div class="card">${ls.length ? ls.map((c) => `<a class="msg-row" href="${hCons(c.id)}">
        <span class="msg-t"><span class="tipo-tag">${esc(tt(c.tipo))} · ${esc(colLabel(c.colectivo))}</span><strong>${esc(c.nombre)}</strong><small>${esc((c.texto || '📎').slice(0, 70))} · ${C.fmtDate(c.fecha)}</small></span>
        <span class="st-pill ${c.estado === 'respondida' ? 'ok' : 'wait'}">${c.estado === 'respondida' ? tt('answered') : tt('pending')}</span></a>`).join('') : `<p class="muted">—</p>`}</div>`;
    view.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { st.estado = b.dataset.e; draw(); }; });
    const ic = view.querySelector('#i-col'); if (ic) { ic.value = st.col || ''; ic.onchange = () => { st.col = ic.value; colFilter = ic.value; draw(); }; }
    view.querySelector('#i-tipo').onchange = (e) => { st.tipo = e.target.value; draw(); };
  };
  if (!colFilter && st.col) colFilter = st.col;
  draw();
}

// ---------------------------------------------------------------------
//  LIQUIDACIÓN DE GASTOS DEL EQUIPO ARBITRAL
// ---------------------------------------------------------------------
// v19: provincias de toda España (Gipuzkoa la primera) + «Fuera de España». Se cargan solo al abrir el formulario.
let LOCALIDADES = null; let PROVS = []; let ALL_LOCS = [];
const FUERA = '__fuera';
async function cargarLoc() {
  if (LOCALIDADES) return;
  LOCALIDADES = (await import('./localidades.js')).LOCALIDADES;
  PROVS = ['Gipuzkoa', ...Object.keys(LOCALIDADES).filter((p) => p !== 'Gipuzkoa').sort((a, b) => a.localeCompare(b, 'es'))];
  ALL_LOCS = [...new Set(Object.values(LOCALIDADES).flat())].sort((a, b) => a.localeCompare(b, 'es'));
}
const draftKey = () => 'gif-liq-' + C.S.user.uid;
const newDay = (prev) => ({ fecha: new Date().toISOString().slice(0, 10), desde: prev?.desde || '', vuelta: true, kmIda: 0, km: 0, modo: prev?.modo || 'propio', jornadas: [{ puestos: ['arb'], ant: false, horas: '' }], auto: 0, colec: 0, taxi: 0, aloj: 0, diet: 0, arb: 0, otros: 0 });
const dayTotal = (d) => num(d.km) * kmEur(d) + CONCEPTOS.reduce((s, k) => s + num(d[k]), 0);
const liqTotal = (days) => Math.round(days.reduce((s, d) => s + dayTotal(d), 0) * 100) / 100;

const myLiqRoles = () => LIQ_ROLES.filter((r) => C.hasRole(r));
// v25 (ítem 105): liquidación por compra de material (personal GIF, directivos/as y técnicos/as CTGN)
export const COMPRA_ROLES = ['personal', 'directivo', 'tecnicoCTGN'];
const myCompraRoles = () => COMPRA_ROLES.filter((r) => C.hasRole(r));
const esCompra = (l) => l?.tipo === 'compra';
const MOTIVO_COMPRA = 'Materiala erostea / Compra de material';
const liqBack = () => (C.isStaff() ? hIntranet('') : hIntranet('zona/' + (myLiqRoles()[0] || 'juez') + '/gestiones'));
export async function viewLiquidaciones(view, alive, extra) {
  const staff = C.isStaff(); const can = myLiqRoles().length > 0;
  if (!staff && !can) { view.innerHTML = `<div class="card notice">🔒 ${tt('onlyLiq')}</div>`; return; }
  const parts = String(extra || '').split('/').filter(Boolean);
  if (parts[0] === 'nueva' && can) return liqForm(view, null);
  if (parts[0] === 'compra' && myCompraRoles().length) return compraForm(view, null);   // v25
  if (parts[0] === 'entregadas' && can) return liqHistory(view, alive);
  if (parts[0]) return liqDetail(view, alive, parts[0]);
  if (staff) return liqAdminList(view, alive);
  view.innerHTML = back(liqBack()) + `<h1>🧾 ${tt('liqs')}</h1><div class="mi-list">
    ${card(hLiq('nueva'), '🧾', tt('liqNew'), tt('liqNewSub'))}
    ${card(hLiq('entregadas'), '📂', tt('liqDone'), tt('liqDoneSub'), '<span class="mi-badge" id="corr-n" hidden></span>')}</div>`;
  C.api.listMyLiqs(C.S.user.uid).then((l) => { const n = l.filter((x) => x.estado === 'correccion').length; const b = view.querySelector('#corr-n'); if (b && n && alive()) { b.textContent = n; b.hidden = false; } }).catch(() => {});
}

const stPill = (l) => `<span class="st-pill ${l.estado === 'aceptada' ? 'ok' : l.estado === 'correccion' ? 'bad' : 'wait'}">${tt('st_' + l.estado)}</span>`;
// v17: por temporada, con las mismas pestañas, buscador y etiquetas que el resto de listas
async function liqHistory(view, alive) {
  view.innerHTML = back(hLiq('')) + `<h1>📂 ${tt('liqDone')}</h1><p class="muted">${C.t('loading')}</p>`;
  let list = []; try { list = await C.api.listMyLiqs(C.S.user.uid); } catch (e) { console.error(e); }
  if (!alive()) return;
  list.sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
  const st = (C.S.liqMy ||= { tab: 'p' });
  const draw = () => {
    const delTemp = list.filter((l) => enTemporada(st, l.fecha));
    const ls = delTemp.filter((l) => (st.tab === 'p' ? l.estado !== 'aceptada' : l.estado === 'aceptada') && coincide(st, l.motivo, l.numero, l.lugar?.loc));
    view.innerHTML = back(hLiq('')) + `<h1>📂 ${tt('liqDone')}</h1>${seasonBar(st)}
      ${filtros({ st, tabs: [{ k: 'p', label: tt('pendings'), n: delTemp.filter((l) => l.estado !== 'aceptada').length }, { k: 'a', label: tt('accepteds'), n: delTemp.filter((l) => l.estado === 'aceptada').length }] })}
      <div class="card">${ls.length ? ls.map((l) => `<a class="msg-row" href="${hLiq(l.id)}">
      <span class="msg-t"><strong>${esc(l.motivo)}</strong><small>${tt('number')} ${esc(l.numero)} · ${esCompra(l) ? `🛒 ${(l.compras || []).length} ${T2('erosketa', 'compra(s)')}` : `${esc(l.lugar?.loc || '')} · ${(l.dias || []).length} ${C.S.lang === 'es' ? 'día(s)' : 'egun'}`} · ${eur(l.total)}</small></span>${stPill(l)}</a>`).join('')
      : `<p class="muted">${tt('noLiqs')}</p>`}</div>`;
    bindSeasonBar(view, st, draw); bindFiltros(view, st, draw);
  };
  draw();
}

async function liqAdminList(view, alive) {
  const st = (C.S.liqAdm ||= { tab: 'p', chip: '' });
  view.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
  let list = []; try { list = await C.api.listLiqs(); } catch (e) { view.innerHTML = `<div class="card notice">${C.errMsg(e)}</div>`; return; }
  if (!alive()) return;
  const draw = () => {
    const delTemp = list.filter((l) => enTemporada(st, l.fecha) && (!st.chip || (l.estamento || 'juez') === st.chip));
    const ls = delTemp.filter((l) => (st.tab === 'p' ? l.estado !== 'aceptada' : l.estado === 'aceptada') && coincide(st, l.nombre, l.numero, l.motivo)).sort((a, b) => (b.fecha || 0) - (a.fecha || 0));
    view.innerHTML = back(hIntranet('')) + `<h1>🧾 ${tt('liqsAll')}</h1>
      ${myLiqRoles().length ? `<p><a class="btn small secondary" href="${hLiq('nueva')}">＋ ${tt('liqNew')}</a> ${myCompraRoles().length ? `<a class="btn small secondary" href="${hLiq('compra')}">🛒 ${T2('Materiala erostea', 'Compra de material')}</a> ` : ''}<a class="btn small secondary" href="${hLiq('entregadas')}">📂 ${tt('myLiqs')}</a></p>` : ''}
      ${seasonBar(st)}
      ${filtros({ st, tabs: [{ k: 'p', label: tt('pendings'), n: delTemp.filter((l) => l.estado !== 'aceptada').length }, { k: 'a', label: tt('accepteds'), n: delTemp.filter((l) => l.estado === 'aceptada').length }],
        chips: LIQ_ROLES.map((r) => ({ k: r, label: tt('est_' + r) })) })}
      <div class="card">${ls.length ? ls.map((l) => `<a class="msg-row" href="${hLiq(l.id)}"><span class="msg-t"><strong>${esc(l.nombre)}</strong>${l.reenviada && l.estado === 'pendiente' ? ` <span class="tipo-tag">${tt('resent')}</span>` : ''}
        <small><span class="tipo-tag">${esc(tt('est_' + (l.estamento || 'juez')))}</span>${esCompra(l) ? ` <span class="tipo-tag">🛒 ${T2('Erosketa', 'Compra')}</span>` : ''} ${tt('number')} ${esc(l.numero)} · ${esc(l.motivo)} · ${eur(l.total)} · ${C.fmtDate(l.fecha)}</small></span>${stPill(l)}</a>`).join('')
        : `<p class="muted">${st.tab === 'p' ? tt('noPending') : tt('noAccepted')}</p>`}</div>`;
    bindSeasonBar(view, st, draw); bindFiltros(view, st, draw);
  };
  draw();
}

/** Formulario (nuevo o reenvío tras corrección) */
/** v19: la persona borra su liquidación mientras no esté aceptada */
function bindBorrarLiq(view, l) {
  const es = C.S.lang === 'es';
  bindBorrarPropio(view, { col: 'liquidaciones', id: l.id, titulo: es ? `Borrar la liquidación ${l.numero}` : `${l.numero} likidazioa ezabatu`,
    borra: es ? ['La liquidación en la app', 'Su PDF y los justificantes en Drive (a la papelera)'] : ['Likidazioa aplikazioan', 'Bere PDFa eta frogagiriak Driven (zakarrontzira)'],
    conserva: es ? ['El correo que ya recibió la federación'] : ['Federazioak jada jaso zuen posta'], despues: () => { location.hash = hLiq('entregadas'); } });
}
function liqForm(view, existing) {
  if (!LOCALIDADES) { view.innerHTML = `<p class="muted">${C.t('loading')}</p>`; cargarLoc().then(() => liqForm(view, existing)).catch((e) => C.toast(C.errMsg(e), 'error')); return; }   // v19
  const P = C.S.profile; const pay = P.datosPago || {};
  let D;
  if (existing) D = { ...JSON.parse(JSON.stringify(existing)), prov: existing.lugar?.prov || 'Gipuzkoa', loc: existing.lugar?.loc || '', guardar: true, files: [] };
  else {
    try { D = JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch { D = null; }
    D = D || { prov: 'Gipuzkoa', loc: '', motivo: '', dias: [newDay()], dni: pay.dni || '', iban: pay.iban || '', guardar: true };
    D.files = [];
  }
  const corr = existing?.correccion?.cambios || {};
  const saveDraft = () => { if (existing) return; const { files, ...rest } = D; try { localStorage.setItem(draftKey(), JSON.stringify(rest)); } catch {} };
  const locs = () => LOCALIDADES[D.prov] || [];
  if (existing?.lugar?.fuera) D.prov = FUERA;
  const SEP = '<option disabled>──────────</option>';
  view.innerHTML = back(existing ? hLiq(existing.id) : hLiq('')) + `<h1>🧾 ${tt('liqNew')}</h1>
    ${existing ? `<div class="notice card warn">✏️ ${tt('corrBanner')}${existing.correccion?.comentario ? `<br><em>“${esc(existing.correccion.comentario)}”</em>` : ''}</div>` : ''}
    <form id="liq" class="liq-form" autocomplete="off">
      <section class="card form"><h3>${tt('personal')}</h3>
        <label>${tt('fullName')}<input value="${esc(C.fullName(P))}" disabled></label>
        <label>${tt('dni')}<input name="dni" value="${esc(D.dni)}" maxlength="12" placeholder="12345678Z" required></label>
        ${myLiqRoles().length > 1 && !existing ? `<label>${tt('calidadPick')}<select name="estamento">${myLiqRoles().map((r) => `<option value="${r}" ${D.estamento === r ? 'selected' : ''}>${esc(tt('cal_' + r))}</option>`).join('')}</select></label>` : ''}
        <p class="pills" id="est-pills"></p></section>
      <section class="card form"><h3>${tt('trip')}</h3>
        <div class="two"><label>${tt('prov')}<select name="prov">${PROVS.map((p, i) => `<option ${p === D.prov ? 'selected' : ''}>${esc(p)}</option>${i === 0 ? SEP : ''}`).join('')}${SEP}<option value="${FUERA}" ${D.prov === FUERA ? 'selected' : ''}>🌍 ${tt('fuera')}</option></select></label>
        <label id="loc-es">${tt('loc')}<select name="loc"></select></label>
        <label id="loc-fuera" hidden>${tt('fueraLoc')}<input name="locx" maxlength="120" placeholder="${esc(tt('fueraPh'))}" value="${D.prov === FUERA ? esc(D.loc) : ''}"></label></div>
        <p class="fine" id="fuera-help" hidden>🌍 ${tt('fueraHelp')}</p>
        <label>${tt('motivo')}<input name="motivo" value="${esc(D.motivo)}" maxlength="140" required></label></section>
      <section class="card form"><h3>${tt('perDay')}</h3><div id="days"></div>
        <button type="button" class="btn secondary add-day" id="add-day">＋ ${tt('addDay')}</button></section>
      <div class="total-band"><span>${tt('total')}</span><b id="gt">0,00 €</b></div>
      <section class="card form"><h3>${tt('just')}</h3><p class="fine">${tt('justHelp')}</p>
        <div class="two"><label class="btn small turq file-btn">📷 ${tt('photo')}<input type="file" accept="image/*" capture="environment" id="j-cam" hidden></label>
        <label class="btn small secondary file-btn">📎 ${tt('file')}<input type="file" accept="image/*,application/pdf" multiple id="j-file" hidden></label></div>
        <div class="att-list" id="j-list"></div>${existing?.justificantes?.length ? `<p class="fine">+ ${existing.justificantes.length} ${tt('just').toLowerCase()}</p>` : ''}</section>
      <section class="card form"><h3>${tt('pay')}</h3><p class="pills"><span>${tt('transfer')}</span></p>
        <label>${tt('iban')}<input name="iban" value="${esc(D.iban)}" maxlength="34" placeholder="ES00 0000 0000 0000 0000 0000" required></label>
        <label class="check"><input type="checkbox" name="guardar" ${D.guardar !== false ? 'checked' : ''}> ${tt('savePay')}</label>
        <p class="fine">${tt('payNote')}</p></section>
      <section class="card form"><h3>${tt('sign')}</h3><canvas class="sig" id="sig"></canvas>
        <div class="sig-bar"><span>${tt('signHelp')}</span><button type="button" class="link" id="sig-clear">${tt('clear')}</button></div></section>
      <button class="btn" id="liq-send" disabled>${existing ? tt('corrSend') : tt('sendLiq')}</button><p class="fine center">${tt('sendHelp')}</p>
    </form>${existing ? borrarPropioBtn(C.S.lang === 'es' ? 'Borrar esta liquidación' : 'Likidazio hau ezabatu') : ''}`;
  if (existing) bindBorrarLiq(view, existing);   // v19
  const form = view.querySelector('#liq');
  const fuera = () => D.prov === FUERA;
  const fillLocs = () => { const f = fuera(); view.querySelector('#loc-es').hidden = f; view.querySelector('#loc-fuera').hidden = !f; view.querySelector('#fuera-help').hidden = !f; if (f) return; form.loc.innerHTML = `<option value="">—</option>` + locs().map((l) => `<option ${l === D.loc ? 'selected' : ''}>${esc(l)}</option>`).join(''); };
  fillLocs();
  let signed = false;
  const check = () => { view.querySelector('#gt').textContent = eur(liqTotal(D.dias)); view.querySelector('#liq-send').disabled = !(signed && liqTotal(D.dias) > 0); };
  const kmTimers = {};
  const calcKm = (i) => {
    const d = D.dias[i]; if (!d.desde || !D.loc) return;
    clearTimeout(kmTimers[i]);
    kmTimers[i] = setTimeout(async () => {
      const out = view.querySelector(`[data-kmres="${i}"]`); if (out) out.textContent = '🗺️ ' + tt('kmCalc');
      try {
        const po = provOf(d.desde);   // v19: Google Maps con toda España y con destinos fuera de España
        const r = await C.api.callScript('km', { origen: po ? `${d.desde}, ${po}, España` : d.desde, destino: fuera() ? D.loc : `${D.loc}, ${D.prov}, España` });
        d.kmIda = Math.round(r.km); d.km = d.vuelta ? d.kmIda * 2 : d.kmIda; drawDays(); saveDraft();
      } catch (e) { console.warn(e); if (out) out.textContent = '⚠️ ' + tt('kmErr'); }
    }, 300);
  };
  const conc = (d, i, k) => {
    const was = corr[i]?.[k];
    return `<label class="${was !== undefined ? 'changed' : ''}">${tt(k)}${was !== undefined ? ` <s>${eur(was)}</s>` : ''}<span class="eur"><input inputmode="decimal" data-i="${i}" data-k="${k}" value="${num(d[k]) || ''}" placeholder="0"></span></label>`;
  };
  // v24: jornadas del equipo arbitral (puesto/s, Anterioridad y duración) → importe fijo
  const jornadasHtml = (d, i) => { d.jornadas ||= [{ puestos: ['arb'], ant: false, horas: '' }]; d.arb = arbAuto(d);
    return `<div class="jor-box"><div class="jor-h"><b>⚖️ ${tt('arb')}</b><span>${tt('nJor')} ${[1, 2].map((n) => `<button type="button" class="chip ${d.jornadas.length === n ? 'on' : ''}" data-i="${i}" data-nj="${n}">${n}</button>`).join('')}</span></div>
    ${d.jornadas.map((j, ji) => `<div class="jor"><div class="jor-t">${d.jornadas.length > 1 ? (ji ? tt('tarde') : tt('manana')) : tt('jornada')}</div>
      <div class="jor-p">${Object.keys(PUESTOS).map((p) => `<label class="check"><input type="checkbox" data-i="${i}" data-j="${ji}" data-p="${p}" ${j.puestos?.includes(p) ? 'checked' : ''}> ${esc(tt('puesto_' + p))} <small>${PUESTOS[p]} €</small></label>`).join('')}</div>
      <label class="check"><input type="checkbox" data-i="${i}" data-j="${ji}" data-ant ${j.ant ? 'checked' : ''}> ${tt('ant')} <small>+5 €</small></label>
      <label class="jor-hrs">${tt('horas')}<input inputmode="decimal" data-i="${i}" data-j="${ji}" data-hrs value="${esc(j.horas ?? '')}" placeholder="3,5"></label>
      <p class="fine">${(j.puestos || []).length > 1 ? '⚠️ ' + tt('dosPuestos') + ' · ' : ''}${extraMedias(j.horas) ? `+${extraMedias(j.horas) * 5} € (${extraMedias(j.horas)} × ½ h) · ` : ''}${tt('jorTotal')}: <b>${eur(jornadaEur(j))}</b></p></div>`).join('')}
    <p class="fine">${tt('antHelp')}</p></div>`; };
  function drawDays() {
    view.querySelector('#days').innerHTML = D.dias.map((d, i) => `<div class="day-card">
      <div class="day-h"><b>${tt('day')} ${i + 1}</b><input type="date" data-i="${i}" data-k="fecha" value="${esc(d.fecha)}">${D.dias.length > 1 ? `<button type="button" class="link danger" data-rm="${i}">${tt('remove')}</button>` : ''}</div>
      <div class="km-box">
        <div class="two"><label>${tt('desde')}<input list="all-locs" data-i="${i}" data-k="desde" value="${esc(d.desde)}" placeholder="—"></label><label>${tt('hasta')}<input value="${esc(D.loc || '—')}" disabled></label></div>
        <label>${tt('modo')}<select data-i="${i}" data-k="modo">${Object.keys(MODOS).map((m) => `<option value="${m}" ${d.modo === m ? 'selected' : ''}>${esc(tt('modo_' + m))}</option>`).join('')}</select></label>
        ${d.modo === 'publico' ? `<p class="fine">🎫 ${tt('publicoHelp')}</p>` : `<label class="check"><input type="checkbox" data-i="${i}" data-k="vuelta" ${d.vuelta ? 'checked' : ''}> ${tt('vuelta')}</label>
        <div class="km-row ${corr[i]?.km !== undefined ? 'changed' : ''}"><span data-kmres="${i}">🗺️</span><input inputmode="decimal" class="km-in" data-i="${i}" data-k="km" value="${d.km || ''}" placeholder="0"> ${tt('km')} × ${String(kmEur(d).toFixed(2)).replace('.', ',')} € = <b>${eur(num(d.km) * kmEur(d))}</b>${corr[i]?.km !== undefined ? ` <s>${corr[i].km} km</s>` : ''}</div>`}
      </div>
      ${D.estamento === 'juez' ? jornadasHtml(d, i) : ''}
      <div class="conc-grid">${CONCEPTOS.filter((k) => k !== 'arb' || D.estamento !== 'juez').filter((k) => k !== 'arb' || num(d.arb)).map((k) => conc(d, i, k)).join('')}</div>
      <div class="day-total">${tt('dayTotal')}: <b>${eur(dayTotal(d))}</b></div></div>`).join('') + `<datalist id="all-locs">${ALL_LOCS.map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`;
    check();
  }
  drawDays();
  view.querySelector('#days').addEventListener('change', (e) => {
    const el = e.target; const i = +el.dataset.i;
    if (el.dataset.j !== undefined && D.dias[i]) {   // v24: jornadas arbitrales
      const j = D.dias[i].jornadas[+el.dataset.j];
      if (el.dataset.p) j.puestos = el.checked ? [...new Set([...(j.puestos || []), el.dataset.p])] : (j.puestos || []).filter((x) => x !== el.dataset.p);
      else if ('ant' in el.dataset) j.ant = el.checked;
      else if ('hrs' in el.dataset) j.horas = el.value.replace(',', '.');
      D.dias[i].arb = arbAuto(D.dias[i]); drawDays(); saveDraft(); return;
    }
    const k = el.dataset.k; if (k === undefined || !D.dias[i]) return;
    const d = D.dias[i];
    if (k === 'modo') { d.modo = el.value; if (d.modo === 'publico') { d.km = 0; } else if (d.kmIda) d.km = d.vuelta ? d.kmIda * 2 : d.kmIda; else calcKm(i); }
    else if (k === 'vuelta') { d.vuelta = el.checked; d.km = d.kmIda ? (d.vuelta ? d.kmIda * 2 : d.kmIda) : d.km; }
    else if (k === 'desde') { d.desde = el.value.trim(); calcKm(i); }
    else if (k === 'fecha') d.fecha = el.value;
    else if (k === 'km') { d.km = num(el.value); d.kmIda = 0; }
    else d[k] = num(el.value);
    drawDays(); saveDraft();
  });
  view.querySelector('#days').addEventListener('input', (e) => {
    const el = e.target; const i = +el.dataset.i; const k = el.dataset.k;
    if (CONCEPTOS.includes(k) || k === 'km') { D.dias[i][k] = num(el.value); view.querySelector('#gt').textContent = eur(liqTotal(D.dias)); check(); }
  });
  view.querySelector('#days').addEventListener('click', (e) => {
    const nj = e.target.closest('[data-nj]');
    if (nj) { const d = D.dias[+nj.dataset.i]; const n = +nj.dataset.nj; while (d.jornadas.length < n) d.jornadas.push({ puestos: [...(d.jornadas[0]?.puestos || ['arb'])], ant: false, horas: '' }); d.jornadas.length = n; d.arb = arbAuto(d); drawDays(); saveDraft(); return; }
    const b = e.target.closest('[data-rm]'); if (!b) return; D.dias.splice(+b.dataset.rm, 1); drawDays(); saveDraft(); });
  view.querySelector('#add-day').onclick = () => { const last = D.dias[D.dias.length - 1]; const nd = newDay(last);
    if (last?.fecha) { const x = new Date(last.fecha); x.setDate(x.getDate() + 1); nd.fecha = x.toISOString().slice(0, 10); }
    D.dias.push(nd); drawDays(); calcKm(D.dias.length - 1); saveDraft(); };
  form.prov.onchange = () => { D.prov = form.prov.value; D.loc = ''; form.locx.value = ''; fillLocs(); drawDays(); saveDraft(); };
  let locxT; form.locx.oninput = () => { D.loc = form.locx.value.trim(); clearTimeout(locxT); locxT = setTimeout(() => { D.dias.forEach((_, i) => calcKm(i)); drawDays(); saveDraft(); }, 900); };
  form.loc.onchange = () => { D.loc = form.loc.value; D.dias.forEach((_, i) => calcKm(i)); drawDays(); saveDraft(); };
  ['dni', 'iban', 'motivo'].forEach((k) => { form[k].oninput = () => { D[k] = form[k].value; saveDraft(); }; });
  form.guardar.onchange = () => { D.guardar = form.guardar.checked; saveDraft(); };
  // justificantes
  const drawJ = () => { view.querySelector('#j-list').innerHTML = D.files.map((f, i) => `<span class="att">${fileIcon(f.type)} ${esc(f.name.slice(0, 22))} <button type="button" data-jrm="${i}">✕</button></span>`).join('');
    view.querySelectorAll('[data-jrm]').forEach((b) => { b.onclick = () => { D.files.splice(+b.dataset.jrm, 1); drawJ(); }; }); };
  const addJ = async (e) => { for (const f of e.target.files) { try { D.files.push(await prepareFile(f)); } catch (err) { C.toast(err.message, 'error'); } } e.target.value = ''; drawJ(); };
  view.querySelector('#j-cam').onchange = addJ; view.querySelector('#j-file').onchange = addJ;
  // firma
  const sig = signaturePad(view.querySelector('#sig'), () => { signed = true; check(); });
  view.querySelector('#sig-clear').onclick = () => { sig.clear(); signed = false; check(); };
  // v12: estamento según el rol (equipo arbitral, directivo/a o personal GIF)
  D.estamento = existing?.estamento || (myLiqRoles().includes(D.estamento) ? D.estamento : myLiqRoles()[0] || 'juez');
  const drawEst = () => { const e = form.estamento?.value || D.estamento; D.estamento = e;
    view.querySelector('#est-pills').innerHTML = `<span>${tt('estamento').split(':')[0]}: ${esc(tt('est_' + e))}</span><span>${tt('calidad').split(':')[0]}: ${esc(tt('cal_' + e))}</span>`; };
  if (form.estamento) form.estamento.onchange = () => { drawEst(); drawDays(); }; drawEst(); drawDays();
  form.onsubmit = async (e) => {
    e.preventDefault();
    D.dni = form.dni.value.trim().toUpperCase(); D.iban = form.iban.value.replace(/\s+/g, ' ').trim().toUpperCase(); D.motivo = form.motivo.value.trim();
    if (!D.dni) return C.toast(tt('needDni'), 'error');
    if (!D.loc) return C.toast(tt('needPlace'), 'error');
    if (!D.iban) return C.toast(tt('needIban'), 'error');
    if (!liqTotal(D.dias)) return C.toast(tt('needAmount'), 'error');
    if (!signed) return C.toast(tt('needSign'), 'error');
    const btn = view.querySelector('#liq-send'); btn.disabled = true; btn.textContent = tt('making');
    try {
      const year = new Date().getFullYear();
      const numero = existing ? existing.numero : await C.api.nextLiqNumber(year);
      const dias = D.dias.map((d) => ({ fecha: d.fecha, desde: d.desde, vuelta: !!d.vuelta, km: d.modo === 'publico' ? 0 : num(d.km), modo: d.modo || 'propio', kmEur: MODOS[d.modo || 'propio'],
        ...(D.estamento === 'juez' ? { jornadas: (d.jornadas || []).map((j) => ({ puestos: j.puestos || [], ant: !!j.ant, horas: num(j.horas) })) } : {}),
        ...Object.fromEntries(CONCEPTOS.map((k) => [k, k === 'arb' && D.estamento === 'juez' ? arbAuto(d) : k === 'arb' ? 0 : num(d[k])])) }));
      const liq = { numero, uid: C.S.user.uid, nombre: C.fullName(P), email: C.S.user.email, dni: D.dni, iban: D.iban, estamento: D.estamento,
        lugar: fuera() ? { prov: tt('fuera'), loc: D.loc, fuera: true } : { prov: D.prov, loc: D.loc }, motivo: D.motivo, dias, total: liqTotal(dias), tarifa: 24 };
      const pdf = await buildLiqPdf(liq, sig.toPng(), (existing?.justificantes?.length || 0) + D.files.length);
      const pdfFile = new File([pdf], `Liquidacion-${numero}-${C.fullName(P).replace(/[^\wÀ-ÿ]+/g, '_')}.pdf`, { type: 'application/pdf' });
      const up = await upload(pdfFile, { tipo: 'liq', numero, estamento: D.estamento });
      const just = existing?.justificantes ? [...existing.justificantes] : [];
      for (const f of D.files) just.push(await upload(f, { tipo: 'liqjust', numero, estamento: D.estamento }));
      if (D.guardar) { const datosPago = { dni: D.dni, iban: D.iban }; await C.api.saveMyPayData(C.S.user.uid, datosPago); C.S.profile.datosPago = datosPago; }
      if (existing) await C.api.resendLiq(existing.id, { ...liq, pdfId: up.id, justificantes: just });
      else { await C.api.addLiq({ ...liq, pdfId: up.id, justificantes: just }); try { localStorage.removeItem(draftKey()); } catch {} }
      C.toast(tt('liqSent'), 'ok'); location.hash = hLiq('entregadas');
    } catch (err) { console.error(err); C.toast(err.message && !err.code ? err.message : C.errMsg(err), 'error'); btn.disabled = false; btn.textContent = existing ? tt('corrSend') : tt('sendLiq'); }
  };
}
// ---------------------------------------------------------------------
//  v25 · Liquidación por compra de material (ítem 105): sin km ni jornadas;
//  una o varias compras, cada una con su ticket o factura obligatorio.
// ---------------------------------------------------------------------
const compraTotal = (L) => Math.round((L || []).reduce((s, c) => s + num(c.importe), 0) * 100) / 100;
const newCompra = () => ({ fecha: new Date().toISOString().slice(0, 10), tienda: '', concepto: '', importe: 0, para: '', files: [] });
function compraForm(view, existing) {
  const P = C.S.profile; const pay = P.datosPago || {}; const corr = existing?.correccion?.cambios || {};
  const D = existing ? { ...JSON.parse(JSON.stringify(existing)), guardar: true } : { compras: [newCompra()], dni: pay.dni || '', iban: pay.iban || '', guardar: true };
  D.compras = (D.compras || []).map((c) => ({ ...c, files: [] }));
  const roles = myCompraRoles(); D.estamento = existing?.estamento || (roles.includes(D.estamento) ? D.estamento : roles[0] || 'personal');
  const yaTicket = (i) => (existing?.justificantes || []).filter((j) => j.compra === i).length;
  view.innerHTML = back(existing ? hLiq(existing.id) : hLiq('')) + `<h1>🛒 ${T2('Materiala erosteagatiko likidazioa', 'Liquidación por compra de material')}</h1>
    ${existing ? `<div class="notice card warn">✏️ ${tt('corrBanner')}${existing.correccion?.comentario ? `<br><em>“${esc(existing.correccion.comentario)}”</em>` : ''}</div>` : ''}
    <form id="cmp" class="liq-form" autocomplete="off">
      <section class="card form"><h3>${tt('personal')}</h3>
        <label>${tt('fullName')}<input value="${esc(C.fullName(P))}" disabled></label>
        <label>${tt('dni')}<input name="dni" value="${esc(D.dni)}" maxlength="12" placeholder="12345678Z" required></label>
        ${roles.length > 1 && !existing ? `<label>${tt('calidadPick')}<select name="estamento">${roles.map((r) => `<option value="${r}" ${D.estamento === r ? 'selected' : ''}>${esc(tt('cal_' + r))}</option>`).join('')}</select></label>` : ''}
        <p class="pills"><span>${T2('Arrazoia', 'Motivo')}: ${T2('Materiala erostea', 'Compra de material')}</span></p></section>
      <section class="card form"><h3>🧾 ${T2('Erosketak', 'Compras')}</h3><p class="fine">${T2('Erosketa bakoitzeko tiketa edo faktura derrigorrezkoa da (argazkia edo PDFa).', 'En cada compra el ticket o la factura es obligatorio (foto o PDF).')}</p><div id="cmps"></div>
        <button type="button" class="btn secondary add-day" id="add-c">＋ ${T2('Erosketa gehitu', 'Añadir compra')}</button></section>
      <div class="total-band"><span>${tt('total')}</span><b id="gt">0,00 €</b></div>
      <section class="card form"><h3>${tt('pay')}</h3><p class="pills"><span>${tt('transfer')}</span></p>
        <label>${tt('iban')}<input name="iban" value="${esc(D.iban)}" maxlength="34" placeholder="ES00 0000 0000 0000 0000 0000" required></label>
        <label class="check"><input type="checkbox" name="guardar" checked> ${tt('savePay')}</label><p class="fine">${tt('payNote')}</p></section>
      <section class="card form"><h3>${tt('sign')}</h3><canvas class="sig" id="sig"></canvas>
        <div class="sig-bar"><span>${tt('signHelp')}</span><button type="button" class="link" id="sig-clear">${tt('clear')}</button></div></section>
      <button class="btn" id="liq-send" disabled>${existing ? tt('corrSend') : tt('sendLiq')}</button><p class="fine center">${tt('sendHelp')}</p>
    </form>${existing ? borrarPropioBtn(C.S.lang === 'es' ? 'Borrar esta liquidación' : 'Likidazio hau ezabatu') : ''}`;
  if (existing) bindBorrarLiq(view, existing);
  const form = view.querySelector('#cmp'); let signed = false;
  const check = () => { view.querySelector('#gt').textContent = eur(compraTotal(D.compras)); view.querySelector('#liq-send').disabled = !(signed && compraTotal(D.compras) > 0); };
  const draw = () => {
    view.querySelector('#cmps').innerHTML = D.compras.map((c, i) => `<div class="day-card">
      <div class="day-h"><b>🛒 ${T2('Erosketa', 'Compra')} ${i + 1}</b><input type="date" data-i="${i}" data-k="fecha" value="${esc(c.fecha)}">${D.compras.length > 1 ? `<button type="button" class="link danger" data-rm="${i}">${tt('remove')}</button>` : ''}</div>
      <div class="two"><label>${T2('Denda edo hornitzailea', 'Tienda o proveedor')}<input data-i="${i}" data-k="tienda" maxlength="100" value="${esc(c.tienda)}"></label>
        <label class="${corr[i]?.importe !== undefined ? 'changed' : ''}">${T2('Zenbatekoa (BEZ barne)', 'Importe (IVA incluido)')}${corr[i]?.importe !== undefined ? ` <s>${eur(corr[i].importe)}</s>` : ''}<span class="eur"><input inputmode="decimal" data-i="${i}" data-k="importe" value="${num(c.importe) || ''}" placeholder="0"></span></label></div>
      <label>${T2('Kontzeptua (zer erosi den)', 'Concepto (qué se ha comprado)')}<input data-i="${i}" data-k="concepto" maxlength="160" value="${esc(c.concepto)}"></label>
      <label>${T2('Zertarako (aukerakoa)', 'Para qué es (opcional)')}<input data-i="${i}" data-k="para" maxlength="160" value="${esc(c.para)}" placeholder="${T2('Txapelketa, materiala…', 'Competición, uso…')}"></label>
      <div class="two"><label class="btn small turq file-btn">📷 ${tt('photo')}<input type="file" accept="image/*" capture="environment" data-f="${i}" hidden></label>
        <label class="btn small secondary file-btn">📎 ${tt('file')}<input type="file" accept="image/*,application/pdf" multiple data-f="${i}" hidden></label></div>
      <div class="att-list">${c.files.map((f, k) => `<span class="att">${fileIcon(f.type)} ${esc(f.name.slice(0, 22))} <button type="button" data-frm="${i}|${k}">✕</button></span>`).join('')}${yaTicket(i) ? `<span class="att">✓ ${yaTicket(i)} ${T2('lehendik', 'ya enviado(s)')}</span>` : ''}</div>
      ${!c.files.length && !yaTicket(i) ? `<p class="fine warn-txt">⚠️ ${T2('Tiketa edo faktura falta da', 'Falta el ticket o la factura')}</p>` : ''}</div>`).join('');
    check();
  };
  draw();
  const box = view.querySelector('#cmps');
  box.addEventListener('input', (e) => { const el = e.target; const k = el.dataset.k; if (!k) return; const c = D.compras[+el.dataset.i]; c[k] = k === 'importe' ? num(el.value) : el.value; if (k === 'importe') check(); });
  box.addEventListener('change', async (e) => { const el = e.target;
    if (el.dataset.f !== undefined) { const c = D.compras[+el.dataset.f]; for (const f of el.files) { try { c.files.push(await prepareFile(f)); } catch (err) { C.toast(err.message, 'error'); } } el.value = ''; draw(); return; }
    if (el.dataset.k === 'importe') check(); });
  box.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rm]'); if (r) { D.compras.splice(+r.dataset.rm, 1); draw(); return; }
    const f = e.target.closest('[data-frm]'); if (f) { const [i, k] = f.dataset.frm.split('|').map(Number); D.compras[i].files.splice(k, 1); draw(); } });
  view.querySelector('#add-c').onclick = () => { D.compras.push(newCompra()); draw(); };
  const sig = signaturePad(view.querySelector('#sig'), () => { signed = true; check(); });
  view.querySelector('#sig-clear').onclick = () => { sig.clear(); signed = false; check(); };
  if (form.estamento) form.estamento.onchange = () => { D.estamento = form.estamento.value; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    D.dni = form.dni.value.trim().toUpperCase(); D.iban = form.iban.value.replace(/\s+/g, ' ').trim().toUpperCase();
    if (!D.dni) return C.toast(tt('needDni'), 'error');
    if (!D.iban) return C.toast(tt('needIban'), 'error');
    for (const [i, c] of D.compras.entries()) {
      if (!c.fecha || !String(c.tienda).trim() || !String(c.concepto).trim() || !num(c.importe)) return C.toast(T2(`${i + 1}. erosketa: data, denda, kontzeptua eta zenbatekoa.`, `Compra ${i + 1}: fecha, tienda, concepto e importe.`), 'error');
      if (!c.files.length && !yaTicket(i)) return C.toast(T2(`${i + 1}. erosketa: tiketa edo faktura derrigorrezkoa da.`, `Compra ${i + 1}: el ticket o la factura es obligatorio.`), 'error');
    }
    if (!signed) return C.toast(tt('needSign'), 'error');
    const btn = view.querySelector('#liq-send'); btn.disabled = true; btn.textContent = tt('making');
    try {
      const numero = existing ? existing.numero : await C.api.nextLiqNumber(new Date().getFullYear());
      const compras = D.compras.map((c) => ({ fecha: c.fecha, tienda: String(c.tienda).trim(), concepto: String(c.concepto).trim(), importe: num(c.importe), para: String(c.para || '').trim() }));
      const nJ = (existing?.justificantes?.length || 0) + D.compras.reduce((a, c) => a + c.files.length, 0);
      const liq = { tipo: 'compra', numero, uid: C.S.user.uid, nombre: C.fullName(P), email: C.S.user.email, dni: D.dni, iban: D.iban, estamento: D.estamento,
        lugar: { prov: '', loc: '' }, motivo: MOTIVO_COMPRA, dias: [], compras, total: compraTotal(compras), tarifa: 25 };
      const pdf = await buildLiqPdf(liq, sig.toPng(), nJ);
      const up = await upload(new File([pdf], `Liquidacion-${numero}-${C.fullName(P).replace(/[^\wÀ-ÿ]+/g, '_')}.pdf`, { type: 'application/pdf' }), { tipo: 'liq', numero, estamento: D.estamento, compra: true });
      const just = existing?.justificantes ? [...existing.justificantes] : [];
      for (const [i, c] of D.compras.entries()) for (const f of c.files) just.push({ ...(await upload(f, { tipo: 'liqjust', numero, estamento: D.estamento, compra: true })), compra: i });
      if (D.guardar !== false && form.guardar.checked) { const datosPago = { dni: D.dni, iban: D.iban }; await C.api.saveMyPayData(C.S.user.uid, datosPago); C.S.profile.datosPago = datosPago; }
      if (existing) await C.api.resendLiq(existing.id, { ...liq, pdfId: up.id, justificantes: just });
      else await C.api.addLiq({ ...liq, pdfId: up.id, justificantes: just });
      C.toast(tt('liqSent'), 'ok'); location.hash = hLiq('entregadas');
    } catch (err) { console.error(err); C.toast(err.message && !err.code ? err.message : C.errMsg(err), 'error'); btn.disabled = false; btn.textContent = existing ? tt('corrSend') : tt('sendLiq'); }
  };
}
const EST_PDF = { juez: ['Arbitrala / Arbitral', 'Epailea / Juez/a'], directivo: ['Zuzendaritza / Directivo', 'Zuzendaritzako kidea / Directivo/a'], personal: ['GIFeko langilea / Personal GIF', 'GIFeko langilea / Personal GIF'], presidente: ['Lehendakaritza / Presidencia', 'Lehendakaria / Presidente/a'], tecnicoCTGN: ['GITZ / CTGN', 'GITZeko teknikaria / Técnico/a CTGN'] };
// v24: resumen de jornadas para el detalle y el PDF
const jorTxt = (d) => (d.jornadas || []).map((j, ji) => `${(d.jornadas.length > 1 ? (ji ? tt('tarde') : tt('manana')) : tt('jornada'))}: ${(j.puestos || []).map((p) => tt('puesto_' + p)).join(' + ') || '—'}${j.ant ? ' · ' + tt('ant') : ''}${num(j.horas) ? ` · ${String(num(j.horas)).replace('.', ',')} h` : ''} = ${eur(jornadaEur(j))}`).join(' | ');
const provOf = (loc) => (LOCALIDADES ? PROVS.find((p) => LOCALIDADES[p].includes(loc)) || '' : '');

export function signaturePad(canvas, onDraw) {
  const ctx = canvas.getContext('2d'); let drawing = false; let has = false;
  const size = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * 2; canvas.height = r.height * 2; ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#0b2f5b'; };
  requestAnimationFrame(size);
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); });
  canvas.addEventListener('pointermove', (e) => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); if (!has) { has = true; onDraw(); } });
  canvas.addEventListener('pointerup', () => { drawing = false; });
  return { clear: () => { ctx.clearRect(0, 0, canvas.width, canvas.height); has = false; }, toPng: () => canvas.toDataURL('image/png') };
}

async function liqDetail(view, alive, id) {
  view.innerHTML = `<p class="muted">${C.t('loading')}</p>`;
  let l = null; try { l = await C.api.getLiq(id); } catch (e) { console.error(e); }
  if (!alive()) return;
  if (!l) { view.innerHTML = `<div class="card notice">${C.t('notFound')}</div>`; return; }
  const staff = C.isStaff();
  if (l.uid === C.S.user.uid && l.estado === 'correccion') return esCompra(l) ? compraForm(view, l) : liqForm(view, l);
  const ref = { col: 'liquidaciones', id };
  const table = (edit) => esCompra(l) ? (l.compras || []).map((c, i) => `<div class="day-card"><div class="day-h"><b>🛒 ${T2('Erosketa', 'Compra')} ${i + 1}</b> <span class="fine">${dayFmt(c.fecha)} · ${esc(c.tienda || '')}</span></div>
    <p>${esc(c.concepto || '')}${c.para ? `<br><small class="muted">${T2('Zertarako', 'Para qué')}: ${esc(c.para)}</small>` : ''}</p>
    <div class="conc-grid"><label>${T2('Zenbatekoa (BEZ barne)', 'Importe (IVA incluido)')}${edit ? `<input inputmode="decimal" data-i="${i}" data-k="importe" value="${c.importe || 0}">` : `<span>${eur(c.importe)}</span>`}</label></div></div>`).join('') : l.dias.map((d, i) => `<div class="day-card"><div class="day-h"><b>${tt('day')} ${i + 1}</b> <span class="fine">${dayFmt(d.fecha)} · ${esc(d.desde || '')} → ${esc(l.lugar?.loc || '')}${d.vuelta ? ' ⇄' : ''}</span></div>
    <div class="conc-grid">${['km', ...CONCEPTOS].map((k) => `<label>${k === 'km' ? tt('km') : tt(k)}${edit ? `<input inputmode="decimal" data-i="${i}" data-k="${k}" value="${d[k] || 0}">` : `<span>${k === 'km' ? `${d.km} km × ${String(kmEur(d).toFixed(2)).replace('.', ',')} € · ${eur(num(d.km) * kmEur(d))}` : eur(d[k])}</span>`}</label>`).join('')}</div>
    ${jorTxt(d) ? `<p class="fine">⚖️ ${esc(jorTxt(d))}</p>` : ''}${d.modo ? `<p class="fine">🚗 ${esc(tt('modo_' + d.modo))}</p>` : ''}
    <div class="day-total">${tt('dayTotal')}: <b>${eur(dayTotal(d))}</b></div></div>`).join('');
  view.innerHTML = back(staff ? hLiq('') : hLiq('entregadas')) + `<h1>🧾 ${tt('number')} ${esc(l.numero)}</h1>
    ${l.estado === 'aceptada' && !staff ? `<div class="notice card ok">✅ ${tt('acceptedBanner')}</div>` : ''}
    <section class="card"><p><strong>${esc(l.nombre)}</strong> · ${tt('dni')} ${esc(l.dni)} ${stPill(l)}</p>
      <p>${esCompra(l) ? '🛒 ' + esc(T2('Materiala erostea', 'Compra de material')) : `${esc(l.lugar?.loc || '')} (${esc(l.lugar?.prov || '')}) · ${esc(l.motivo)}`}</p>
      <p class="fine">${C.fmtDate(l.fecha)}${l.reenviada ? ' · ' + tt('resentNote') : ''}</p>
      <p class="fine">${tt('iban')}: ${esc(l.iban)}</p></section>
    <div id="lt">${table(false)}</div>
    <div class="total-band"><span>${tt('total')}</span><b>${eur(l.total)}</b></div>
    <section class="card"><button class="btn small secondary" id="v-pdf">📄 ${tt('viewPdf')}</button>
      ${(l.justificantes || []).map((j, i) => (isMedia(j.mime) ? '' : `<button class="btn small secondary" data-j="${i}">${fileIcon(j.mime)} ${esc(j.nombre.slice(0, 20))}</button>`)).join('')}
      ${galeria((l.justificantes || []).filter((j) => isMedia(j.mime)), { key: 'j' })}</section>
    ${staff && l.estado === 'pendiente' ? `<div id="adm-act"><button class="btn ok" id="l-ok">✔ ${tt('accept')}</button><button class="btn warn" id="l-corr">✏️ ${tt('correct')}</button></div>` : ''}
    ${l.uid === C.S.user.uid && l.estado !== 'aceptada' ? borrarPropioBtn(C.S.lang === 'es' ? 'Borrar esta liquidación' : 'Likidazio hau ezabatu') : ''}`;
  bindBorrarLiq(view, l);
  view.querySelector('#v-pdf').onclick = () => openPrivate(l.pdfId, ref, `${tt('number')} ${l.numero}`);
  view.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => { const j = l.justificantes[+b.dataset.j]; openPrivate(j.id, ref, j.nombre); }; });
  bindGaleria(view, (l.justificantes || []).filter((j) => isMedia(j.mime)), ref, { key: 'j' });   // v18: justificantes en foto, visibles
  if (staff && l.estado === 'pendiente') {
    view.querySelector('#l-ok').onclick = async (e) => { e.target.disabled = true; try { await C.api.acceptLiq(id, C.S.user.uid); C.toast(tt('acceptedOk'), 'ok'); location.hash = hLiq(''); } catch (err) { C.toast(C.errMsg(err), 'error'); e.target.disabled = false; } };
    view.querySelector('#l-corr').onclick = () => {
      view.querySelector('#lt').innerHTML = table(true);
      view.querySelector('#adm-act').innerHTML = `<form class="card form" id="corr"><label>${tt('comment')}<textarea name="c" rows="3" maxlength="1000"></textarea></label><button class="btn warn">${tt('sendCorr')}</button></form>`;
      view.querySelector('#corr').onsubmit = async (ev) => {
        ev.preventDefault();
        const cambios = {}; const compra = esCompra(l); const dias = JSON.parse(JSON.stringify(compra ? l.compras || [] : l.dias));
        view.querySelectorAll('#lt input[data-k]').forEach((inp) => { const i = +inp.dataset.i; const k = inp.dataset.k; const v = num(inp.value);
          if (v !== num(dias[i][k])) { (cambios[i] ||= {})[k] = num(dias[i][k]); dias[i][k] = v; } });
        const datos = compra ? { compras: dias, total: compraTotal(dias) } : { dias, total: liqTotal(dias) };
        try { await C.api.correctLiq(id, { ...datos, correccion: { cambios, comentario: ev.target.c.value.trim() } }, C.S.user.uid);
          C.toast(tt('corrOk'), 'ok'); location.hash = hLiq(''); } catch (err) { C.toast(C.errMsg(err), 'error'); }
      };
    };
  }
}

// ---------------------------------------------------------------------
//  PDF de la liquidación con el diseño de la GIF-FGN (pdf-lib, en el dispositivo)
// ---------------------------------------------------------------------
async function buildLiqPdf(l, firmaPng, nJust) {
  const { PDFDocument, StandardFonts, rgb } = await import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm');
  const doc = await PDFDocument.create();
  const F = await doc.embedFont(StandardFonts.Helvetica); const B = await doc.embedFont(StandardFonts.HelveticaBold);
  const azul = rgb(11 / 255, 47 / 255, 91 / 255); const agua = rgb(10 / 255, 127 / 255, 193 / 255); const turq = rgb(60 / 255, 188 / 255, 180 / 255);
  const gris = rgb(0.36, 0.42, 0.49); const claro = rgb(0.9, 0.96, 0.98); const linea = rgb(0.89, 0.91, 0.94); const blanco = rgb(1, 1, 1);
  const safe = (s) => String(s ?? '').replace(/[^\x20-\x7E\xA0-\xFF€–—‘’“”•…]/g, '?');
  let logo = null;
  try { logo = await doc.embedPng(await (await fetch('logo-gif-completo.png')).arrayBuffer()); } catch (e) { console.warn(e); }
  const firma = firmaPng ? await doc.embedPng(firmaPng) : null;
  const W = 595.28; const H = 841.89; const M = 40;
  const money = (n) => (Number(n) || 0).toFixed(2).replace('.', ',') + ' €';
  const text = (p, s, x, y, o = {}) => { const f = o.bold ? B : F; const size = o.size || 9; let str = safe(s);
    if (o.max) while (str.length > 1 && f.widthOfTextAtSize(str, size) > o.max) str = str.slice(0, -2) + '…';
    const w = f.widthOfTextAtSize(str, size); p.drawText(str, { x: o.right ? x - w : o.center ? x - w / 2 : x, y, size, font: f, color: o.color || rgb(0.11, 0.15, 0.2) }); };
  const head = (p) => {
    if (logo) { const h = 58; p.drawImage(logo, { x: M, y: H - M - h, width: h * logo.width / logo.height, height: h }); }
    text(p, 'GASTUEN LIKIDAZIOA', W - M, H - M - 18, { right: true, bold: true, size: 16, color: azul });
    text(p, 'LIQUIDACIÓN DE GASTOS', W - M, H - M - 33, { right: true, bold: true, size: 10, color: agua });
    text(p, `Zk. / Nº ${l.numero} · ${new Date().toLocaleDateString('es-ES')}`, W - M, H - M - 47, { right: true, size: 8, color: gris });
    p.drawRectangle({ x: M, y: H - M - 70, width: W - 2 * M, height: 3, color: turq });
  };
  let page = doc.addPage([W, H]); head(page);
  let y = H - M - 92;
  const field = (lab, val, x, w) => { text(page, lab, x, y, { size: 6.5, color: gris }); text(page, val, x, y - 12, { bold: true, size: 9, max: w - 6 }); };
  const cw = (W - 2 * M) / 4;
  field('IZEN-ABIZENAK / NOMBRE Y APELLIDOS', l.nombre, M, cw * 2); field('NAN / DNI', l.dni, M + cw * 2, cw); field('ESTAMENTUA / ESTAMENTO', EST_PDF[l.estamento || 'juez'][0], M + cw * 3, cw);
  y -= 30;
  if (esCompra(l)) field('KALITATEAN / EN CALIDAD DE', EST_PDF[l.estamento || 'personal'][1], M, cw * 2); else field('KALITATEAN / EN CALIDAD DE', EST_PDF[l.estamento || 'juez'][1], M, cw);
  if (esCompra(l)) field('ARRAZOIA / MOTIVO', l.motivo, M + cw * 2, cw * 2); else { field('LEKUA / LUGAR', `${l.lugar.loc} (${l.lugar.prov})`, M + cw, cw); field('ARRAZOIA / MOTIVO', l.motivo, M + cw * 2, cw * 2); }
  y -= 34;
  if (esCompra(l)) {   // v25: tabla de compras
    const cc = [['Data', 'Fecha', 56], ['Denda', 'Tienda', 110], ['Kontzeptua', 'Concepto', 0], ['Zertarako', 'Para qué', 120], ['Zenbatekoa', 'Importe', 70]]; cc[2][2] = W - 2 * M - cc.reduce((a, c) => a + c[2], 0);
    const th = () => { page.drawRectangle({ x: M, y: y - 22, width: W - 2 * M, height: 24, color: azul }); let x = M; cc.forEach(([a, b, w], i) => { const r = i === 4; text(page, a, r ? x + w - 3 : x + 4, y - 9, { right: r, bold: true, size: 6.8, color: blanco }); text(page, b, r ? x + w - 3 : x + 4, y - 18, { right: r, size: 6, color: rgb(0.8, 0.9, 0.97) }); x += w; }); y -= 24; };
    const row = (vals, bold, bg) => { if (bg) page.drawRectangle({ x: M, y: y - 16, width: W - 2 * M, height: 16, color: bg }); let x = M; vals.forEach((v, i) => { const w = cc[i][2]; text(page, v, i === 4 ? x + w - 3 : x + 4, y - 11, { right: i === 4, bold: bold || i === 4, size: 7.2, max: w - 8, color: bold ? azul : undefined }); x += w; }); page.drawLine({ start: { x: M, y: y - 16 }, end: { x: W - M, y: y - 16 }, thickness: 0.5, color: linea }); y -= 16; };
    th();
    (l.compras || []).forEach((c, i) => { if (y < 190) { page = doc.addPage([W, H]); head(page); y = H - M - 92; th(); } row([String(c.fecha).split('-').reverse().join('/'), c.tienda, c.concepto, c.para || '—', money(c.importe)], false, i % 2 ? rgb(0.96, 0.98, 0.99) : null); });
    row(['Guztira / Total', '', '', '', money(l.total)], true, claro);
  } else {
  // Tabla
  const cols = [['Data', 'Fecha', 52], ['Km', l.tarifa >= 24 ? '€/km' : '×0,25 €', 34], ['Km €', '', 42], ['Autobidea', 'Autopista', 46], ['Garraio kol.', 'Transp. col.', 48], ['Taxia', 'Taxi', 40], ['Ostatua', 'Alojamiento', 48], ['Dietak', 'Dietas', 44], ['Arbitrajea', 'Arbitraje', 48], ['Besteak', 'Otros', 44], ['Guztira', 'Total', 0]];
  const used = cols.reduce((s, c) => s + c[2], 0); cols[10][2] = W - 2 * M - used;
  const thead = () => {
    page.drawRectangle({ x: M, y: y - 22, width: W - 2 * M, height: 24, color: azul });
    let x = M; cols.forEach(([a, b, w], i) => { const r = i > 0; text(page, a, r ? x + w - 3 : x + 4, y - 9, { right: r, bold: true, size: 6.8, color: blanco }); if (b) text(page, b, r ? x + w - 3 : x + 4, y - 18, { right: r, size: 6, color: rgb(0.8, 0.9, 0.97) }); x += w; });
    y -= 24;
  };
  thead();
  const cell = (vals, bold, bg) => {
    if (bg) page.drawRectangle({ x: M, y: y - 16, width: W - 2 * M, height: 16, color: bg });
    let x = M; vals.forEach((v, i) => { const w = cols[i][2]; text(page, v, i ? x + w - 3 : x + 4, y - 11, { right: i > 0, bold: bold || i === 10, size: 7.2, color: bold ? azul : undefined }); x += w; });
    page.drawLine({ start: { x: M, y: y - 16 }, end: { x: W - M, y: y - 16 }, thickness: 0.5, color: linea });
    y -= 16;
  };
  l.dias.forEach((d, i) => {
    if (y < 190) { page = doc.addPage([W, H]); head(page); y = H - M - 92; thead(); }
    const v = (n) => (n ? money(n) : '—');
    cell([d.fecha.split('-').reverse().join('/'), l.tarifa >= 24 && d.km ? `${d.km}×${String(kmEur(d).toFixed(2)).replace('.', ',')}` : String(d.km || 0), v(num(d.km) * kmEur(d)), v(d.auto), v(d.colec), v(d.taxi), v(d.aloj), v(d.diet), v(d.arb), v(d.otros), money(dayTotal(d))], false, i % 2 ? rgb(0.96, 0.98, 0.99) : null);
  });
  // v24: detalle de las jornadas arbitrales y del medio de transporte
  const notas = l.dias.map((d) => [d.fecha.split('-').reverse().join('/'), [d.modo ? tt('modo_' + d.modo) : '', jorTxt(d)].filter(Boolean).join(' · ')]).filter((x) => x[1]);
  if (notas.length) {
    y -= 6;
    for (const [f, t] of notas) {
      if (y < 170) { page = doc.addPage([W, H]); head(page); y = H - M - 92; }
      text(page, `${f}: ${t}`, M + 4, y - 9, { size: 6.6, color: gris, max: W - 2 * M - 8 }); y -= 11;
    }
  }
  const s = (k) => l.dias.reduce((a, d) => a + (Number(d[k]) || 0), 0);
  cell(['Guztira / Total', String(s('km')), money(l.dias.reduce((a, d) => a + num(d.km) * kmEur(d), 0)), money(s('auto')), money(s('colec')), money(s('taxi')), money(s('aloj')), money(s('diet')), money(s('arb')), money(s('otros')), money(l.total)], true, claro);
  }
  // Cajas finales
  if (y < 150) { page = doc.addPage([W, H]); head(page); y = H - M - 92; }
  y -= 18; const bh = 92; const bw = (W - 2 * M - 24) / 3;
  const ib = l.iban.replace(/\s/g, ''); const ibanM = ib.length > 8 ? `${ib.slice(0, 4)} •••• •••• •••• ${ib.slice(-4)}` : ib;
  page.drawRectangle({ x: M, y: y - bh, width: bw, height: bh, borderColor: linea, borderWidth: 1.2 });
  text(page, 'ORDAINKETA / PAGO', M + 8, y - 14, { size: 6.5, color: gris }); text(page, 'Transferentzia / Transferencia', M + 8, y - 30, { size: 8.5 });
  text(page, ibanM, M + 8, y - 44, { bold: true, size: 9 }); text(page, 'Ordainduta / Pagado: ___/___/______', M + 8, y - 80, { size: 6.5, color: gris });
  const x2 = M + bw + 12;
  page.drawRectangle({ x: x2, y: y - bh, width: bw, height: bh, borderColor: linea, borderWidth: 1.2 });
  text(page, 'INTERESDUNA / INTERESADO/A', x2 + 8, y - 14, { size: 6.5, color: gris });
  if (firma) { const fh = 58; const fw = Math.min(bw - 16, fh * firma.width / firma.height); page.drawImage(firma, { x: x2 + 8, y: y - bh + 8, width: fw, height: fw * firma.height / firma.width }); }
  const x3 = x2 + bw + 12;
  page.drawRectangle({ x: x3, y: y - bh, width: bw, height: bh, color: azul });
  text(page, 'GUZTIRA / TOTAL', x3 + 8, y - 14, { size: 6.5, color: rgb(0.8, 0.9, 0.97) }); text(page, money(l.total), x3 + 8, y - 44, { bold: true, size: 20, color: blanco });
  text(page, 'Onarpena / Aprobación: ____________', x3 + 8, y - 80, { size: 6.5, color: rgb(0.8, 0.9, 0.97) });
  doc.getPages().forEach((p, i, all) => {
    p.drawLine({ start: { x: M, y: 46 }, end: { x: W - M, y: 46 }, thickness: 0.6, color: linea });
    text(p, 'Gipuzkoako Igeriketa Federazioa · Federación Gipuzkoana de Natación · Anoeta pasealekua 5, 20014 Donostia · info@gif.eus', M, 34, { size: 6.5, color: gris });
    text(p, `Egiaztagiriak / Justificantes: ${nJust} · ${i + 1}/${all.length}`, W - M, 22, { right: true, size: 6.5, color: gris });
  });
  return doc.save();
}
