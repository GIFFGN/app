// =====================================================================
//  PROTECCIÓN DE DATOS · DATUEN BABESA  (RGPD + LOPDGDD 3/2018)
//  ⚠️ Antes de publicar: que lo revise la persona responsable de
//  protección de datos de la GIF.
//  Si cambias el texto de forma importante, sube POLICY_VERSION: la app
//  pedirá a cada persona usuaria que lo acepte de nuevo.
// =====================================================================

export const POLICY_VERSION = '2026-12-28.1';   // v25: formación (inscripciones), Promoción escolar, cuestionario de instalaciones, liquidaciones por compra
// antes: '2026-12-25.1';   // v24: selección guipuzcoana, valoración anónima de sedes, imágenes para redes, informes y memoria
// anterior: '2026-12-23.1';   // v23: temas de avisos, estamento arbitral (encuestas, incidencias, comunidad), bajas y relevos (LENEX), servicios de competición
// (antes 2026-12-21.1)   // v21: entidades externas, Asamblea, sedes, deportistas promesa, seguridad

const ORG = {
  eu: 'Gipuzkoako Igeriketa Federazioa',
  es: 'Federación Gipuzkoana de Natación',
  cif: 'G20152468',
  dir: 'Anoeta pasealekua 5 (Kirol Etxea), 20014 Donostia',
  mail: 'info@gif.eus',
};

// Primera capa: resumen que se ve al registrarse (art. 11 LOPDGDD)
export const LAYER1 = {
  eu: `<dl class="layer">
    <dt>Arduraduna</dt><dd>${ORG.eu} (GIF-FGN)</dd>
    <dt>Helburua</dt><dd>Zure kontua kudeatzea, zure profilari dagokion edukia erakustea, Intranetera sartzeko eskaerak kudeatzea, federazioaren jakinarazpenak aplikazioan bidaltzea eta horien abisuak (gailuko jakinarazpenak, eta Intranetera sarbidea baduzu, posta elektronikoa ere) eta, behar izanez gero, zurekin harremanetan jartzea.</dd>
    <dt>Legitimazioa</dt><dd>Zure baimena.</dd>
    <dt>Hartzaileak</dt><dd>Inori ez, legezko betebeharrik ez badago, salbu klubak bidaltzen dituen etorkizunezko kirolarien datuak, eskaera horretarako Gipuzkoako Foru Aldundiari ematen zaizkionak. Datuak Europar Batasunean gordetzen dira (Google Firebase).</dd>
    <dt>Eskubideak</dt><dd>Zure datuak ikusi, zuzendu, deskargatu eta ezabatu ditzakezu edozein unetan aplikaziotik bertatik.</dd>
  </dl>`,
  es: `<dl class="layer">
    <dt>Responsable</dt><dd>${ORG.es} (GIF-FGN)</dd>
    <dt>Finalidad</dt><dd>Gestionar tu cuenta, mostrarte el contenido que corresponde a tu perfil, gestionar las solicitudes de acceso a la Intranet, enviarte comunicaciones de la federación dentro de la app y sus avisos (notificación en tu dispositivo y, si tienes acceso a la Intranet, también por correo) y contactar contigo si fuera necesario.</dd>
    <dt>Legitimación</dt><dd>Tu consentimiento.</dd>
    <dt>Destinatarios</dt><dd>Nadie, salvo obligación legal y salvo los datos de deportistas promesa que envía un club, que se comunican a la Diputación Foral de Gipuzkoa para esa solicitud. Los datos se guardan en la Unión Europea (Google Firebase).</dd>
    <dt>Derechos</dt><dd>Puedes ver, corregir, descargar y eliminar tus datos en cualquier momento desde la propia app.</dd>
  </dl>`,
};

// Lo que la app usa y lo que NO usa (se muestra en "Mi perfil y mis datos")
export const ACCESS = {
  uses: [
    { eu: 'Zure izena, abizenak eta posta elektronikoa (kontua sortzeko eta zu identifikatzeko).', es: 'Tu nombre, apellidos y correo electrónico (para crear la cuenta e identificarte).' },
    { eu: 'Zure telefonoa (GIFek zurekin harremanetan jartzeko, zure kontuari edo Intranetari buruz). Ez da beste ezertarako erabiltzen.', es: 'Tu teléfono (para que la GIF pueda contactar contigo sobre tu cuenta o la Intranet). No se usa para nada más.' },
    { eu: 'Google-rekin sartzen bazara: Google-k zure izena, posta eta profileko argazkia ematen dizkigu; izena eta posta bakarrik gordetzen ditugu.', es: 'Si entras con Google: Google nos facilita tu nombre, correo y foto de perfil; solo guardamos el nombre y el correo.' },
    { eu: 'Intranetera sartzeko eskaera egiten baduzu: eskatutako kolektiboa eta kluba/erakundea. GIFek esleitutako rola.', es: 'Si solicitas acceso a la Intranet: el colectivo y el club/entidad que indicas. El rol que te asigna la GIF.' },
    { eu: 'Aukeratutako hizkuntza eta pribatutasun politika onartu zenuen data.', es: 'El idioma elegido y la fecha en que aceptaste la política de privacidad.' },
    { eu: 'Profileko irudia, jartzen baduzu (argazki txikitua edo ikono bat). Zuk eta administrazioak bakarrik ikusten duzue.', es: 'Tu imagen de perfil, si la pones (foto reducida o un icono). Solo la ves tú y la administración.' },
    { eu: 'Abisuen hobespenak eta, jakinarazpenak aktibatzen badituzu, gailuaren kode tekniko bat (ez du zure izena edo kokapena erakusten).', es: 'Tus preferencias de avisos y, si activas las notificaciones, un código técnico del dispositivo (no revela tu nombre ni tu ubicación).' },
    { eu: 'Federazioari bidaltzen dizkiozun mezuak (mota, testua eta erantsitako audio, argazki edo bideoak) eta federazioaren erantzuna.', es: 'Los mensajes que envías a la federación (tipo, texto y los audios, fotos o vídeos que adjuntes) y la respuesta de la federación.' },
    { eu: 'Epaile taldea bakarrik: gastuen likidazioak (NANa, banku-kontua, joan-etorriak, zenbatekoak, egiaztagiriak eta sinadura PDFan). Nahi baduzu, NANa eta kontua hurrengorako gordetzen dira.', es: 'Solo equipo arbitral: las liquidaciones de gastos (DNI, cuenta bancaria, desplazamientos, importes, justificantes y la firma en el PDF). Si quieres, el DNI y la cuenta se guardan para la próxima vez.' },
    { eu: 'Klubak eta teknikariak: egoitza eskaerak (txapelketak, igerilekua, kaleak eta oharrak) eta klubak bidaltzen dituen etorkizunezko kirolarien fitxak (kirolariaren eta entrenatzailearen datuak eta merituak). Klubak eta federazioak bakarrik ikusten dituzte.', es: 'Clubes y personal técnico: las solicitudes de sede (competiciones, piscina, calles y observaciones) y las fichas de deportistas promesa que envía el club (datos del o de la deportista y del entrenador/a, y méritos). Solo las ven el club y la federación.' },
    { eu: 'Kanpoko erakundeak: erakundearen izena, eta haren eskaerak eta lagapenak.', es: 'Entidades externas: el nombre de la entidad, y sus solicitudes y cesiones.' },
    { eu: 'Gipuzkoako selekzioa: deitutako kirolarien izen-abizenak, kluba, jaiotza-urtea, sexua eta probak edo partidak, beren klubari eta teknikariei deialdia jakinarazteko.', es: 'Selección guipuzcoana: nombre y apellidos, club, año de nacimiento, sexo y pruebas o partidos de los deportistas convocados, para comunicar la convocatoria a su club y a su personal técnico.' },
    { eu: 'Prestakuntza: ikastaro batean izena ematean, izen-abizenak, posta, telefonoa, jaiotze data, kluba, lizentzia eta oharrak; adingabea bada, tutorearen izena, telefonoa eta baimena. Ikastaroa kudeatzeko eta plazak esleitzeko.', es: 'Formación: al inscribirte en un curso, nombre y apellidos, correo, teléfono, fecha de nacimiento, club, licencia y observaciones; si eres menor, nombre, teléfono y autorización de tu tutor/a. Para gestionar el curso y asignar las plazas.' },
    { eu: 'Sustapen kanpaina (ikastetxeak): irakasle arduradunaren izena, posta eta telefonoa (ikastetxeak eta federazioak bakarrik ikusten dituzte) eta taldeen datuak (etapa, maila, taldea, ikasle kopurua eta ordutegia; beste ikastetxeek egutegian ikusten dituzte, kontakturik gabe). Ikaslerik ez da identifikatzen.', es: 'Promoción escolar (centros): nombre, correo y teléfono del profesor/a responsable (solo los ven el centro y la federación) y los datos de las clases (etapa, curso, clase, n.º de alumnos/as y horario; los demás centros los ven en el calendario, sin el contacto). No se identifica a ningún alumno/a.' },
    { eu: 'Materiala erosteagatiko likidazioak: erosketaren data, denda, kontzeptua, zenbatekoa eta tiketa edo faktura, itzulketa ordaintzeko eta kontabilitaterako.', es: 'Liquidaciones por compra de material: fecha, tienda, concepto, importe y ticket o factura de cada compra, para pagar la devolución y para la contabilidad.' },
    { eu: 'Egoitzen balorazioa: zure erantzunak izenik gabe gordetzen dira; zure kontuak erantzun duela bakarrik gordetzen da aparte. Federazioak eta klub antolatzaileak ikusten dituzte, nork erantzun duen jakin gabe.', es: 'Valoración de sedes: tus respuestas se guardan sin tu nombre; aparte solo se guarda que tu cuenta ya ha respondido. Las ven la federación y el club organizador, sin saber quién ha respondido.' },
    { eu: 'Sare sozialetarako irudiak: marka onenaren argazkiaren fondoa gailuan bertan kentzen da (argazkia ez da inora bidaltzen). Adingabeen irudiak familien baimenarekin bakarrik.', es: 'Imágenes para redes: el fondo de la foto de una mejor marca se quita en el propio dispositivo (la foto no se envía a ningún sitio). Imágenes de menores solo con la autorización de sus familias.' },
    { eu: 'Epaile estamentua: zure zona, funtzioak, erabilgarritasun-inkesten erantzunak, federazioari bidalitako gorabeherak eta komunitateko mezuak. «Anonimoa» aukeratzen baduzu, beste epaileek ez dute zure izena ikusten; federazioak bai.', es: 'Estamento arbitral: tu zona, funciones, respuestas a las encuestas de disponibilidad, incidencias enviadas a la federación y mensajes de la comunidad. Si eliges «anónimo», los demás árbitros/as no ven tu nombre; la federación sí.' },
    { eu: 'Bajak eta erreleboak: txapelketako serieetako igerilarien izena, abizenak eta sexua (Splash-eko LENEX fitxategitik); klub bakoitzak bereak bakarrik ikusten ditu.', es: 'Bajas y relevos: nombre, apellidos y sexo de los nadadores/as de las series de la competición (del archivo LENEX de Splash); cada club ve solo los suyos.' },
    { eu: 'Gailu honetan bakarrik: saio irekia, hizkuntza, irakurritako jakinarazpenak eta bidali gabeko likidazioaren zirriborroa.', es: 'Solo en este dispositivo: la sesión iniciada, el idioma, las comunicaciones leídas y el borrador de la liquidación sin enviar.' },
  ],
  notUsed: [
    { eu: 'Kokapena', es: 'Ubicación' }, { eu: 'Kontaktuak', es: 'Contactos' },
    { eu: 'Kamera, mikrofonoa eta fitxategiak, zuk zerbait bidaltzeko erabiltzen dituzunean izan ezik', es: 'Cámara, micrófono y archivos, salvo cuando tú los usas para enviar algo' },
    { eu: 'Publizitate- edo analitika-cookieak', es: 'Cookies de publicidad o analítica' },
  ],
};

// Política completa (segunda capa)
export const POLICY = {
  eu: `
  <p class="muted">Bertsioa: ${POLICY_VERSION}</p>
  <h3>1. Nor da arduraduna?</h3>
  <p>${ORG.eu} (GIF-FGN) · IFK: ${ORG.cif} · ${ORG.dir} · ${ORG.mail}</p>
  <h3>2. Zer datu tratatzen ditugu?</h3>
  <ul>
    <li>Identifikazio- eta harreman-datuak: izena, abizenak, posta elektronikoa eta telefonoa.</li>
    <li>Google-rekin sartzen bazara, Google-k zure izena, posta eta argazkia ematen dizkigu; izena eta posta bakarrik gordetzen ditugu.</li>
    <li>Federazio-datuak: Intranetera sartzeko eskaera (kolektiboa eta kluba) eta GIFek esleitutako rola (erabiltzailea, kluba, kanpoko erakundea, teknikaria, zuzendaritzako kidea, epaile taldea, GITZeko kirolaria, GITZeko teknikaria, lehendakaria, GIFeko langilea) eta kluba edo erakundea.</li>
    <li>Datu teknikoak: erabiltzaile-identifikatzailea, alta-data, azken sarbidea, hizkuntza, gailuaren ordu-eremua (oroigarriak eta txostenak zure tokiko orduan bidaltzeko) eta baimenaren data eta bertsioa.</li>
    <li>Aukerakoak: profileko irudia (argazki txikitua edo ikonoa), abisuen hobespenak eta, jakinarazpenak aktibatzen badituzu, gailuaren jakinarazpen-kodea.</li>
    <li>Federazioari bidaltzen dizkiozun mezuak: mota (galdera, zalantza, kontsulta, iradokizuna, erreklamazioa), testua eta erantsitako audio, argazki edo bideoak, eta federazioaren erantzuna.</li>
    <li>Epaile taldea, zuzendaritzako kideak eta GIFeko langileak: gastuen likidazioak (NANa, banku-kontua, joan-etorrien herriak eta km, zenbatekoak, egiaztagiriak eta sinadura duen PDFa). NANa eta kontua hurrengo likidaziorako gorde daitezke, zuk hala aukeratzen baduzu.</li>
    <li>Klubak eta teknikariak: federazioari egindako eskaerak (arrazoia, txapelketa, mezuak eta eranskinak, klubeko kontu guztiek ikusten dituztenak) eta materialaren lagapenak (erakundearen datu fiskalak, ekitaldia, materiala, kontratua, ordezkariaren izena, NANa, kargua eta sinadura, eta entrega- eta itzultze-akten argazkiak). Federazioak erakunde baten izenean tramitatzen badu lagapena, ordezkariak federazioaren gailuan sinatzen du.</li>
    <li>Kanpoko erakundeak (enpresak, erakundeak…): erakundearen izena, federazioari egindako eskaerak eta materialaren lagapenak.</li>
    <li>Batzar Nagusia: kide den klub bakoitzaren hiru helbide elektroniko gehienez (normalean klubaren helbide instituzionalak) eta klubaren boto kopurua, Batzarraren deialdiak eta dokumentuak bidaltzeko.</li>
    <li>Egoitza eskaerak: kluba, bidaltzen duen pertsona, eskatzen dituen txapelketak, egoitza edo antolatzaile izan nahi duen, igerilekua, kale kopurua eta oharrak. Banaketaren ebazpena (txapelketa bakoitzaren egoitza eta antolatzailea) klub guztiei bidaltzen zaie.</li>
    <li>Etorkizunezko kirolariak: klubak kirolari bakoitzaz bidaltzen dituen datuak, Gipuzkoako Foru Aldundiaren aurreko eskaerarako (modalitatea, NANa, izen-abizenak, sexua, jaiotze-data, eskaera mota, helbidea, telefonoak eta posta, kirol-merituak eta oharrak), entrenatzailearen datuak (izena, sexua, telefonoak eta posta) eta federazioaren erantzuna. Adingabeen datuak izan ohi dira.</li>
    <li>Epaile estamentua: zure fitxa (zona, denboraldi honetan aktibo zauden eta zure funtzioak), erabilgarritasun-inkestei emandako erantzunak, federazioari bidaltzen dizkiozun gorabeherak (txapelketa, proba, seriea, mota, testua eta eranskinak) eta epaileen komunitateko zure mezuak. «Anonimoa» aukeratzen baduzu, beste epaileek ez dute zure izena ikusten; federazioak (epaile estamentua kudeatzen duenak) badaki nork idatzi duen, moderatu eta datu gehiago eskatu ahal izateko.</li>
    <li>Bajak eta erreleboak: txapelketa baten serieetatik (Splash Meet Manager-eko LENEX fitxategia) igerilari bakoitzaren izena, abizenak eta sexua eta haren probak, serieak eta kaleak bakarrik gordetzen dira, bere klubak baja eman edo erreleboak aukeratzeko. Klub bakoitzak bereak bakarrik ikusten ditu. Ez da jaiotze-datarik ez lizentziarik gordetzen.</li>
    <li>Txapelketa-zerbitzuen kontratazioa: lagapen baten datu berak, egun bakoitzeko eskatutako langileak, zenbatekoa eta faktura.</li>
    <li>Prestakuntza: ikastaro batean izena ematean, zure izen-abizenak, posta, telefonoa, jaiotze data, kluba, lizentzia duzun, ikastaroaren galderaren erantzuna eta zure oharrak gordetzen dira; adingabea bazara, zure ama, aita edo tutorearen izena, telefonoa eta baimena ere bai. GIFeko langileek ikusten dituzte ikastaroa kudeatzeko eta plazak esleitzeko, eta ikastaroaren ondorengo bi denboraldiz gordetzen dira (ziurtagiri edo titulazio batengatik gehiago behar ez bada).</li>
    <li>Sustapen kanpaina (Gipuzkoako Foru Aldundiaren programa): ikastetxeek irakasle arduradunaren izena, posta eta telefonoa adierazten dute (ikastetxeak, GIFeko langileek eta prestakuntza kudeatzen dutenek bakarrik ikusten dituzte), eta talde bakoitzaren datuak (etapa, maila, taldearen izena, ikasle kopurua eta ordutegia), beste ikastetxeek egutegi partekatuan ikusten dituztenak zein tarte geratzen diren jakiteko. Ez da ikasleen daturik jasotzen. Aurrekontua (PDF) ikastetxeak eta federazioak bakarrik ikusten dute.</li>
    <li>Egoitza eskaera: klubak presidentea, eskatzen duenaren kargua eta harremanetarako bi posta adierazten ditu, eta instalazio bakoitzaren galdetegia erantzuten du (kaleak, aforoak, ekipamendua). Instalazioaren datuak aplikazioko instalazioen katalogora pasatzen dira, edonork ikus dezakeena egutegian; ez dute datu pertsonalik.</li>
    <li>Materiala erosteagatiko likidazioak: erosketa bakoitzaren data, denda, kontzeptua, zenbatekoa eta tiketa edo faktura, gainerako likidazioen gordetze-epe berberekin.</li>
    <li>GITZeko kirolariak, berariazko baimenarekin: sexua, egun mota (entrenamendua, txapelketa edo atsedena), nekea eta aldartea entrenamenduaren aurretik eta ondoren, sumatutako esfortzua (0-10) eta iraupena, errepikapen maximoak (RM) eta, emakumeen kasuan, hilekoaren egutegia. Osasun-datuak dira (DBEO, 9. art.).</li>
  </ul>
  <p>Ez dugu kokapena edo kontaktuak erabiltzen. Kamera, mikrofonoa edo fitxategiak zuk zerbait bidaltzen duzunean bakarrik erabiltzen dira (profileko irudia, federazioarentzako mezua edo likidazioaren egiaztagiriak), eta bidaltzen duzuna bakarrik gordetzen da. Distantziak kalkulatzeko herrien izenak Google Maps-era bidaltzen dira (ez zure izena).</p>
  <h3>3. Zertarako?</h3>
  <ul>
    <li>Zure kontua sortu eta kudeatzeko, eta aplikaziora sartzeko.</li>
    <li>Zure profilari dagokion edukia erakusteko eta Intranetera sartzeko eskaerak berrikusteko.</li>
    <li>Zurekin harremanetan jartzeko (posta edo telefonoa) zure kontuari edo Intranetari buruz.</li>
    <li>Federazioaren jakinarazpenak aplikazioaren barruan bidaltzeko eta horien abisua gailuko jakinarazpen gisa bidaltzeko (zuk aktibatzen badituzu) eta, Intranetera sarbidea baduzu, posta elektronikoz ere. Abisuak edozein unetan desaktiba ditzakezu <em>Nire profila eta datuak</em> atalean.</li>
    <li>Federazioari bidaltzen dizkiozun mezuak kudeatu eta erantzuteko, eta erantzunaren abisua mugikorrean eta posta elektronikoz bidaltzeko.</li>
    <li>Gastuen likidazioak tramitatu, berrikusi eta ordaintzeko (PDFa info@gif.eus helbidera bidaltzen da eta federazioaren kontabilitateko Drive karpetan gordetzen da).</li>
    <li>Kluben eskaerak kudeatu eta erantzuteko, eta materialaren lagapenak kudeatzeko (kontratua, proforma eta aktak kontabilitateko Drive karpetan gordetzen dira).</li>
    <li>Batzar Nagusia: Batzarraren deialdiak eta dokumentuak posta elektronikoz eta aplikazioan bidaltzeko klubak izendatzen dituen pertsonei, federazioari eta lehendakaritzari kopia eginez.</li>
    <li>Egoitzen banaketa: kluben eskaerak jaso, proposamena prestatu, Zuzendaritza Batzordera eta Batzar Nagusira eraman eta ebazpena klub guztiei jakinarazteko.</li>
    <li>Etorkizunezko kirolariak: kluben fitxak jaso, Gipuzkoako Foru Aldundiaren aurreko eskaera prestatu eta aurkezteko (aplikaziotik kanpo, GIFeko langileek deskargatzen duten Excel batekin) eta klubari eskatu den ala ez jakinarazteko. Abisu-mezuek ez dute kirolarien datu pertsonalik.</li>
    <li>Epaile estamentua: izendapenetarako erabilgarritasuna antolatzeko, gorabeherei erantzuteko eta komunitatea moderatzeko. GIFeko langileek eta administratzaileak «Epaile kudeaketa» laukitxoa ematen dien pertsonek kudeatzen dute.</li>
    <li>Bajak eta erreleboak: klub bakoitzaren bajak eta errelebokideak txapelketaren aurretik jasotzeko eta serieak berregiteko (txapelketaren zuzendaritzak deskargatzen duen Excela).</li>
    <li>Gaika abisuak: zure profilean aukeratzen dituzun gaien abisuak bakarrik bidaltzeko (komunikazio orokorrak eta zure rolari dagozkionak beti iristen dira). Aktibatzen baduzu, posta elektronikoz ere jaso ditzakezu.</li>
    <li>GITZ: kirolari bakoitzaren jarraipen teknikoa egiteko eta entrenamenduak egokitzeko. Datuak kirolariak berak eta GITZeko teknikariek (administratzaileak emandako rola) bakarrik ikusten dituzte (inoiz ez administratzaileak edo lehendakariak). Kontu bat ezabatzean, GITZeko datuak ere ezabatzen dira. Posta bidezko txostenek ez dute osasun-daturik.</li>
  </ul>
  <p>Ez da profilik egiten eta ez da erabaki automatizaturik hartzen.</p>
  <h3>4. Legitimazioa</h3>
  <p>Zure baimena (DBEO, 6.1.a art.). Intranetari dagokionez, klub edo estamentu bateko kide gisa federazioarekin duzun harremana ere bai. Baimena edozein unetan kendu dezakezu kontua ezabatuz. Likidazioak eta lagapenak: harremana edo kontratua betetzea eta lege-betebeharrak (kontabilitatea eta zergak) (DBEO, 6.1.b eta 6.1.c art.). GITZeko osasun-datuak: zure berariazko baimena (DBEO, 9.2.a art.), edozein unetan kendu dezakezuna; kenduz gero, GITZeko rola kentzen da eta datu horiek ezabatzen dira. Batzar Nagusia eta egoitzen banaketa: federazioaren funtzionamendua, estatutuen arabera (DBEO, 6.1.b eta 6.1.f art.). Etorkizunezko kirolariak: klubak federazioari Gipuzkoako Foru Aldundiaren aurrean aurkezteko eskatzen dion eskaera (DBEO, 6.1.b eta 6.1.e art.); klubak bermatzen du familiei informatzen diela eta haien baimena duela.</p>
  <h3>5. Adingabeak</h3>
  <p>14 urtetik beherakoek gurasoen edo legezko tutoreen baimena behar dute (3/2018 LO, 7. art.). 14 urtetik beherakoek ezin dute GITZeko osasun-datuen baimena eman aplikazioan. Adingabeak diren etorkizunezko kirolarien datuak beren klubak bidaltzen ditu, eta gurasoen edo tutorearen baimena izan behar du; klubak eta federazioak bakarrik ikusten dituzte.</p>
  <h3>6. Hartzaileak eta nazioarteko transferentziak</h3>
  <p>Ez zaizkio inori lagako, legezko betebeharrik ez badago, salbuespen batekin: etorkizunezko kirolarien datuak Gipuzkoako Foru Aldundiari ematen zaizkio klubak eskatzen duen eskaerarako. Batzarraren deialdiak eta dokumentuak klub bakoitzak izendatzen dituen pertsonek jasotzen dituzte, eta egoitzen banaketaren ebazpena klub guztiek. Tratamendu-eragile gisa Google Ireland Ltd.-ren Firebase zerbitzua (jakinarazpenetarako Firebase Cloud Messaging barne) eta Google Workspace (abisu-mezuak bidaltzeko eta salaketa kanalaren inprimakia, Google Forms) erabiltzen ditugu; datuak Europar Batasuneko zerbitzarietan gordetzen dira. Google LLC-ra (AEB) transferentziarik egonez gero, EB-AEB Datu Pribatutasun Esparruaren eta Europako Batzordearen klausula kontraktual estandarren babesean egingo dira.</p>
  <h3>7. Zenbat denbora?</h3>
  <p>Kontua mantentzen duzun bitartean. Ezabatzen duzunean, zure datuak aplikaziotik berehala ezabatzen dira. Salbuespena: gastuen likidazioak eta haien egiaztagiriak legeak eskatzen duen denboran gordetzen dira (kontabilitate- eta zerga-betebeharrak, gutxienez 6 urte). Federazioarekiko mezuak eta haien eranskinak kontua mantentzen duzun bitartean. Lagapen-kontratuak eta aktak: lege-epean (gutxienez 6 urte). GITZeko datuak: GITZeko kirolari zaren bitartean eta gehienez 2 denboraldi gehiago. Etorkizunezko kirolarien fitxak: deialdia ebatzi arte eta gehienez 2 denboraldi gehiago. Egoitza eskaerak eta haien historia: banaketarako baliagarriak diren bitartean eta gehienez 4 denboraldi. Batzarraren helbideak eta botoak: klubak mantentzen dituen bitartean. Erabilgarritasun-inkestak eta epaileen gorabeherak: uneko denboraldia eta hurrengoa. Epaileen komunitateko mezuak: ezabatzen ez diren bitartean. Txapelketa baten serieak eta bajak eta erreleboak: txapelketatik hilabete igaro arte (txapelketaren zuzendaritzak ezabatzen ditu).</p>
  <h3>8. Zure eskubideak</h3>
  <p>Sarbidea, zuzenketa, ezabaketa, aurkaratzea, mugaketa eta eramangarritasuna. Aplikaziotik bertatik egin dezakezu (<em>Nire profila eta datuak</em>) edo ${ORG.mail} helbidera idatziz. Erreklamazioa ere aurkez dezakezu Datuak Babesteko Espainiako Agentzian (www.aepd.es).</p>
  <h3>9. Gailuan gordetako informazioa</h3>
  <p>Aplikazioak zure gailuan saio irekia, hizkuntza eta irakurritako jakinarazpenak bakarrik gordetzen ditu, funtzionatzeko ezinbestekoak direnak. Saioa ixtean, gailuan gordetako datuen kopia ezabatzen da. Aplikazioak bertsio berririk dagoen egiaztatzen du, bere kabuz eguneratzeko. Ez da publizitate- edo analitika-cookierik erabiltzen.</p>
  <h3>10. Kanpoko edukia</h3>
  <p>Gipuzkoa Aquatics ataleko bideoak YouTube-k (Google) eskaintzen ditu pribatutasun hobetuko moduan (youtube-nocookie.com), eta bideo bat sakatzen duzunean bakarrik kargatzen dira. Dokumentuak (estatutuak, protokoloak, hauteskunde-prozesua) Google Driven ikusten dira, eta salaketa kanala Google Forms bidez kudeatzen da. Zerbitzu horiek beren pribatutasun-politika dute.</p>
  <h3>11. Segurtasuna</h3>
  <p>Konexio zifratua (HTTPS), posta egiaztatzea eta sarbide-arauak: erabiltzaile bakoitzak bere datuak bakarrik ikus ditzake (eta, klubetan, bere klubarenak), eta administrazioak eta GIFeko langileek bakarrik ikus dezakete erabiltzaileen zerrenda. Gainera: fitxategiak aplikaziotik bakarrik ireki daitezke aplikazioarekin igo badira eta eskatzen duenak baimena badu, bakoitzak berea bakarrik ezaba dezake, eskaera kopurua mugatuta dago pertsona bakoitzeko eta pasahitzek gutxienez 8 karaktere dituzte.</p>`,
  es: `
  <p class="muted">Versión: ${POLICY_VERSION}</p>
  <h3>1. ¿Quién es el responsable?</h3>
  <p>${ORG.es} (GIF-FGN) · CIF: ${ORG.cif} · ${ORG.dir} · ${ORG.mail}</p>
  <h3>2. ¿Qué datos tratamos?</h3>
  <ul>
    <li>Datos identificativos y de contacto: nombre, apellidos, correo electrónico y teléfono.</li>
    <li>Si entras con Google, Google nos facilita tu nombre, correo y foto; solo guardamos el nombre y el correo.</li>
    <li>Datos federativos: la solicitud de acceso a la Intranet (colectivo y club) y el rol que te asigna la GIF (persona usuaria, club, entidad externa, personal técnico, equipo directivo, equipo arbitral, deportista CTGN, técnico/a CTGN, presidente/a, personal GIF) y tu club o entidad.</li>
    <li>Datos técnicos: identificador de la cuenta, fecha de alta, último acceso, idioma, zona horaria del dispositivo (para enviar recordatorios e informes a tu hora local) y fecha y versión del consentimiento.</li>
    <li>Opcionales: imagen de perfil (foto reducida o icono), preferencias de avisos y, si activas las notificaciones, el código de notificaciones de tu dispositivo.</li>
    <li>Los mensajes que envías a la federación: tipo (pregunta, duda, consulta, sugerencia, reclamación), texto y los audios, fotos o vídeos que adjuntes, y la respuesta de la federación.</li>
    <li>Equipo arbitral, directivos/as y personal GIF: las liquidaciones de gastos (DNI, cuenta bancaria, localidades y km de los desplazamientos, importes, justificantes y el PDF con tu firma). El DNI y la cuenta pueden guardarse para la próxima liquidación si tú lo eliges.</li>
    <li>Clubes y personal técnico: las solicitudes a la federación (motivo, competición, mensajes y adjuntos, que ven todas las cuentas del club) y las cesiones de material (datos fiscales de la entidad, evento, material, contrato, nombre, DNI, cargo y firma de quien la representa, y fotos de las actas de entrega y devolución). Si la cesión la tramita la federación en nombre de una entidad, la persona representante firma en el dispositivo de la federación.</li>
    <li>Entidades externas (empresas, instituciones…): el nombre de la entidad, sus solicitudes a la federación y sus cesiones de material.</li>
    <li>Asamblea General: hasta tres direcciones de correo de cada club miembro (normalmente correos institucionales del club) y el número de votos del club, para enviarle las convocatorias y documentos de la Asamblea.</li>
    <li>Solicitudes de sede: el club, la persona que la envía, las competiciones que pide, si quiere ser sede u organizador, la piscina, el número de calles y las observaciones. La resolución del reparto (sede y organizador de cada competición) se envía a todos los clubes.</li>
    <li>Deportistas promesa: los datos que el club envía de cada deportista para la solicitud ante la Diputación Foral de Gipuzkoa (modalidad, DNI, nombre y apellidos, sexo, fecha de nacimiento, tipo de solicitud, domicilio, teléfonos y correo, méritos deportivos y observaciones), los datos de su entrenador/a (nombre, sexo, teléfonos y correo) y la respuesta de la federación. Suelen ser datos de menores.</li>
    <li>Estamento arbitral: tu ficha (zona, si estás activo/a esta temporada y tus funciones), tus respuestas a las encuestas de disponibilidad, las incidencias que envías a la federación (competición, prueba, serie, tipo, texto y adjuntos) y tus mensajes en la comunidad arbitral. Si eliges «anónimo», tu nombre no se muestra a los demás árbitros/as; la federación (quien gestiona el estamento arbitral) sí sabe quién lo ha escrito, para poder moderar y pedir más datos.</li>
    <li>Selección guipuzcoana: de cada deportista convocado/a se guardan el nombre y los apellidos, el club, el año de nacimiento, el sexo y las pruebas o partidos en los que participa, para comunicar la convocatoria a su club y a su personal técnico. Los escriben los seleccionadores/as y se guardan para siguientes convocatorias.</li>
    <li>Formación: al inscribirte en un curso se guardan tu nombre y apellidos, correo, teléfono, fecha de nacimiento, club, si tienes licencia, la respuesta a la pregunta del curso y tus observaciones; si eres menor de edad, también el nombre, el teléfono y la autorización de tu madre, padre o tutor/a. Los ve el personal GIF para gestionar el curso y asignar las plazas, y se conservan dos temporadas después del curso (salvo que haga falta más por un certificado o una titulación).</li>
    <li>Promoción escolar (programa de la Diputación Foral de Gipuzkoa): los centros escolares indican el nombre, el correo y el teléfono del profesor/a responsable, que solo ven el propio centro, el personal GIF y quien gestiona la formación; y los datos de cada clase (etapa, curso, nombre de la clase, número de alumnos/as y horario), que los demás centros ven en el calendario compartido para saber qué huecos quedan. No se recoge ningún dato de alumnos/as. El presupuesto en PDF solo lo ven el centro y la federación.</li>
    <li>Solicitud de sede: el club indica el presidente/a, el cargo de quien solicita y dos correos de contacto, y responde al cuestionario de cada instalación (calles, aforos, equipamiento). Los datos de la instalación pasan al catálogo de instalaciones de la app, que cualquiera puede ver en el calendario; no contienen datos personales.</li>
    <li>Liquidaciones por compra de material: fecha, tienda, concepto, importe y el ticket o la factura de cada compra, con los mismos plazos de conservación que el resto de liquidaciones.</li>
    <li>Valoración de las sedes: tus respuestas al cuestionario de satisfacción (grupo, puntuaciones y comentario) se guardan sin tu nombre. Aparte se guarda solo que tu cuenta ya ha respondido a esa competición, para que haya una respuesta por persona. Las ven el personal GIF y el club organizador de la sede (sin saber quién ha respondido).</li>
    <li>Imágenes para redes sociales: para la imagen de una mejor marca o un récord, el fondo de la foto se quita en el propio dispositivo (no se envía la foto a ningún servidor). Solo se publican imágenes de menores con la autorización de imagen de sus familias, que la federación ya tiene.</li>
    <li>Informes y memoria: el administrador/a y el personal GIF pueden descargar listados en Excel y la memoria de la temporada. La memoria solo contiene cifras y totales (y los récords y mejores marcas, que ya son públicos); nunca datos de salud.</li>
    <li>Bajas y relevos: de las series de una competición (archivo LENEX de Splash Meet Manager) se guardan solo el nombre, los apellidos y el sexo de cada nadador/a y sus pruebas, series y calles, para que su club dé bajas o elija relevistas. Cada club ve solo a los suyos. No se guardan fechas de nacimiento ni licencias.</li>
    <li>Contratación de servicios de competición: los mismos datos que una cesión, el personal pedido por día, el importe y la factura.</li>
    <li>Deportistas del CTGN, con consentimiento explícito: sexo, tipo de día (entrenamiento, competición o descanso), cansancio y estado de ánimo antes y después del entrenamiento, esfuerzo percibido (0-10) y duración, repeticiones máximas (RM) y, en el caso de las mujeres, el calendario menstrual. Son datos de salud (art. 9 RGPD).</li>
  </ul>
  <p>No utilizamos tu ubicación ni tus contactos. La cámara, el micrófono o tus archivos solo se usan cuando tú envías algo (imagen de perfil, mensaje a la federación o justificantes de una liquidación), y solo se guarda lo que envías. Para calcular distancias se envían a Google Maps los nombres de las localidades (no tu nombre).</p>
  <h3>3. ¿Para qué?</h3>
  <ul>
    <li>Crear y gestionar tu cuenta y darte acceso a la app.</li>
    <li>Mostrarte el contenido que corresponde a tu perfil y revisar las solicitudes de acceso a la Intranet.</li>
    <li>Contactar contigo (correo o teléfono) sobre tu cuenta o tu acceso a la Intranet.</li>
    <li>Enviarte comunicaciones de la federación dentro de la app y avisarte de ellas con una notificación en tu dispositivo (si la activas) y, si tienes acceso a la Intranet, también por correo electrónico. Puedes desactivar los avisos en cualquier momento en <em>Mi perfil y mis datos</em>.</li>
    <li>Gestionar y contestar los mensajes que envías a la federación, y avisarte de la respuesta en el móvil y por correo electrónico.</li>
    <li>Tramitar, revisar y pagar las liquidaciones de gastos (el PDF se envía a info@gif.eus y se guarda en la carpeta de contabilidad de la federación en Drive).</li>
    <li>Gestionar y contestar las solicitudes de los clubes, y gestionar las cesiones de material (el contrato, la proforma y las actas se guardan en la carpeta de contabilidad de Drive).</li>
    <li>Asamblea General: enviar por correo y en la app las convocatorias y documentos de la Asamblea a las personas que el club designa, con copia a la federación y a la presidencia.</li>
    <li>Reparto de sedes: recoger las solicitudes de los clubes, preparar la propuesta, llevarla a la Junta Directiva y a la Asamblea General, y comunicar la resolución a todos los clubes.</li>
    <li>Deportistas promesa: recoger las fichas de los clubes, preparar y presentar la solicitud ante la Diputación Foral de Gipuzkoa (fuera de la app, con un Excel que descarga el personal GIF) y comunicar al club si se ha solicitado o no. Los correos de aviso no incluyen datos personales de las y los deportistas.</li>
    <li>Estamento arbitral: organizar la disponibilidad para las designaciones, atender las incidencias y moderar la comunidad. Lo gestionan el personal GIF y las personas a las que el administrador/a da la casilla «Gestión arbitral».</li>
    <li>Bajas y relevos: recibir las bajas y los relevistas de cada club antes de la competición y rehacer las series (Excel que descarga la dirección de competición).</li>
    <li>Avisos por temas: enviarte solo los avisos de los temas que elijas en tu perfil (las comunicaciones generales y las de tu rol llegan siempre). También puedes recibirlos por correo si lo activas.</li>
    <li>CTGN: hacer el seguimiento técnico de cada deportista y ajustar los entrenamientos. Los datos solo los ven la propia persona y los técnicos/as CTGN (rol que da el administrador/a), nunca el administrador/a ni el presidente/a. Al borrar una cuenta, también se borran sus datos del CTGN. Los informes por correo no incluyen datos de salud.</li>
  </ul>
  <p>No se elaboran perfiles ni se toman decisiones automatizadas.</p>
  <h3>4. Legitimación</h3>
  <p>Tu consentimiento (art. 6.1.a RGPD). En lo relativo a la Intranet, también tu relación con la federación como miembro de un club o estamento. Puedes retirar el consentimiento en cualquier momento eliminando tu cuenta. Liquidaciones y cesiones: la ejecución de la relación o del contrato y las obligaciones legales contables y fiscales (art. 6.1.b y 6.1.c RGPD). Datos de salud del CTGN: tu consentimiento explícito (art. 9.2.a RGPD), que puedes retirar cuando quieras; si lo retiras, se quita el rol CTGN y se borran esos datos. Asamblea General y reparto de sedes: el funcionamiento de la federación según sus estatutos (art. 6.1.b y 6.1.f RGPD). Deportistas promesa: la solicitud que el club pide a la federación que presente ante la Diputación Foral de Gipuzkoa (art. 6.1.b y 6.1.e RGPD); el club garantiza que informa a las familias y que cuenta con su autorización.</p>
  <h3>5. Menores</h3>
  <p>Las personas menores de 14 años necesitan el consentimiento de su padre, madre o tutor/a legal (art. 7 LO 3/2018). Las personas menores de 14 años no pueden dar en la app el consentimiento de datos de salud del CTGN. Los datos de deportistas promesa menores de edad los envía su club, que debe contar con la autorización de su padre, madre o tutor/a; solo los ven el club y la federación.</p>
  <h3>6. Destinatarios y transferencias internacionales</h3>
  <p>No se ceden datos a terceros salvo obligación legal, con una excepción: los datos de deportistas promesa se comunican a la Diputación Foral de Gipuzkoa para la solicitud que pide el club. Las convocatorias y documentos de la Asamblea los reciben las personas que cada club designa, y la resolución del reparto de sedes, todos los clubes. Como encargados del tratamiento utilizamos Firebase, de Google Ireland Ltd. (incluido Firebase Cloud Messaging para las notificaciones), y Google Workspace (para enviar los correos de aviso y para el formulario del canal de denuncias, Google Forms); los datos se alojan en servidores de la Unión Europea. Si hubiera transferencias a Google LLC (EE. UU.), se realizarían al amparo del Marco de Privacidad de Datos UE-EE. UU. y de las cláusulas contractuales tipo de la Comisión Europea.</p>
  <h3>7. ¿Cuánto tiempo?</h3>
  <p>Mientras mantengas tu cuenta. Al eliminarla, tus datos se borran de la app de forma inmediata. Excepción: las liquidaciones de gastos y sus justificantes se conservan durante el plazo legal (obligaciones contables y fiscales, mínimo 6 años). Los mensajes con la federación y sus adjuntos, mientras mantengas tu cuenta. Contratos de cesión y actas: el plazo legal (mínimo 6 años). Datos del CTGN: mientras seas deportista del CTGN y como máximo 2 temporadas más. Fichas de deportistas promesa: hasta que se resuelva la convocatoria y como máximo 2 temporadas más. Solicitudes de sede y su historial: mientras sean útiles para el reparto y como máximo 4 temporadas. Correos y votos de la Asamblea: mientras el club los mantenga. Encuestas de disponibilidad e incidencias arbitrales: la temporada en curso y la siguiente. Mensajes de la comunidad arbitral: mientras no se borren. Series y bajas y relevos de una competición: hasta un mes después de la competición (los borra la dirección de competición).</p>
  <h3>8. Tus derechos</h3>
  <p>Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puedes ejercerlos desde la propia app (<em>Mi perfil y mis datos</em>) o escribiendo a ${ORG.mail}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).</p>
  <h3>9. Información guardada en tu dispositivo</h3>
  <p>La app solo guarda en tu dispositivo la sesión iniciada, el idioma y las comunicaciones leídas, imprescindibles para su funcionamiento. Al cerrar sesión se borra la copia de datos guardada en el dispositivo. La app comprueba si hay una versión nueva para actualizarse sola. No se usan cookies de publicidad ni de analítica.</p>
  <h3>10. Contenido externo</h3>
  <p>Los vídeos de Gipuzkoa Aquatics los ofrece YouTube (Google) en modo de privacidad mejorada (youtube-nocookie.com) y solo se cargan cuando pulsas un vídeo. Los documentos (estatutos, protocolos, proceso electoral) se visualizan desde Google Drive, y el canal de denuncias se gestiona con Google Forms. Estos servicios tienen su propia política de privacidad.</p>
  <h3>11. Seguridad</h3>
  <p>Conexión cifrada (HTTPS), verificación del correo y reglas de acceso: cada persona solo puede ver sus propios datos (y, en los clubes, los de su club) y solo la administración y el personal GIF pueden ver el listado de personas usuarias. Además: los archivos solo se pueden abrir desde la app si se subieron con ella y quien los pide tiene permiso, cada persona solo puede borrar lo suyo, hay un límite de peticiones por persona y contraseñas de al menos 8 caracteres.</p>`,
};
