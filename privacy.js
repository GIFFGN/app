// =====================================================================
//  PROTECCIÓN DE DATOS · DATUEN BABESA  (RGPD + LOPDGDD 3/2018)
//  ⚠️ Antes de publicar: que lo revise la persona responsable de
//  protección de datos de la GIF.
//  Si cambias el texto de forma importante, sube POLICY_VERSION: la app
//  pedirá a cada persona usuaria que lo acepte de nuevo.
// =====================================================================

export const POLICY_VERSION = '2026-12-14.1';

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
    <dt>Hartzaileak</dt><dd>Ez zaizkio inori lagako, legezko betebeharrik ez badago. Datuak Europar Batasunean gordetzen dira (Google Firebase).</dd>
    <dt>Eskubideak</dt><dd>Zure datuak ikusi, zuzendu, deskargatu eta ezabatu ditzakezu edozein unetan aplikaziotik bertatik.</dd>
  </dl>`,
  es: `<dl class="layer">
    <dt>Responsable</dt><dd>${ORG.es} (GIF-FGN)</dd>
    <dt>Finalidad</dt><dd>Gestionar tu cuenta, mostrarte el contenido que corresponde a tu perfil, gestionar las solicitudes de acceso a la Intranet, enviarte comunicaciones de la federación dentro de la app y sus avisos (notificación en tu dispositivo y, si tienes acceso a la Intranet, también por correo) y contactar contigo si fuera necesario.</dd>
    <dt>Legitimación</dt><dd>Tu consentimiento.</dd>
    <dt>Destinatarios</dt><dd>No se ceden a nadie salvo obligación legal. Los datos se guardan en la Unión Europea (Google Firebase).</dd>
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
    { eu: 'Gailu honetan bakarrik: saio irekia, hizkuntza eta irakurritako jakinarazpenak.', es: 'Solo en este dispositivo: la sesión iniciada, el idioma y las comunicaciones leídas.' },
  ],
  notUsed: [
    { eu: 'Kokapena', es: 'Ubicación' }, { eu: 'Kamera', es: 'Cámara' }, { eu: 'Mikrofonoa', es: 'Micrófono' },
    { eu: 'Kontaktuak', es: 'Contactos' }, { eu: 'Argazkiak eta fitxategiak (profilerako aukeratzen duzun irudia izan ezik)', es: 'Fotos y archivos (salvo la imagen que elijas para tu perfil)' },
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
    <li>Federazio-datuak: Intranetera sartzeko eskaera (kolektiboa eta kluba) eta GIFek esleitutako rola (erabiltzailea, kluba, teknikaria, zuzendaritzako kidea, epaile taldea, GITZeko kirolaria, GIFeko langilea) eta kluba edo erakundea.</li>
    <li>Datu teknikoak: erabiltzaile-identifikatzailea, alta-data, azken sarbidea, hizkuntza eta baimenaren data eta bertsioa.</li>
    <li>Aukerakoak: profileko irudia (argazki txikitua edo ikonoa), abisuen hobespenak eta, jakinarazpenak aktibatzen badituzu, gailuaren jakinarazpen-kodea.</li>
  </ul>
  <p>Ez dugu kokapena, mikrofonoa edo kontaktuak erabiltzen. Kamera edo argazkiak zuk profileko irudia aukeratzen duzunean bakarrik erabiltzen dira, eta irudi hori bakarrik gordetzen da.</p>
  <h3>3. Zertarako?</h3>
  <ul>
    <li>Zure kontua sortu eta kudeatzeko, eta aplikaziora sartzeko.</li>
    <li>Zure profilari dagokion edukia erakusteko eta Intranetera sartzeko eskaerak berrikusteko.</li>
    <li>Zurekin harremanetan jartzeko (posta edo telefonoa) zure kontuari edo Intranetari buruz.</li>
    <li>Federazioaren jakinarazpenak aplikazioaren barruan bidaltzeko eta horien abisua gailuko jakinarazpen gisa bidaltzeko (zuk aktibatzen badituzu) eta, Intranetera sarbidea baduzu, posta elektronikoz ere. Abisuak edozein unetan desaktiba ditzakezu <em>Nire profila eta datuak</em> atalean.</li>
  </ul>
  <p>Ez da profilik egiten eta ez da erabaki automatizaturik hartzen.</p>
  <h3>4. Legitimazioa</h3>
  <p>Zure baimena (DBEO, 6.1.a art.). Intranetari dagokionez, klub edo estamentu bateko kide gisa federazioarekin duzun harremana ere bai. Baimena edozein unetan kendu dezakezu kontua ezabatuz.</p>
  <h3>5. Adingabeak</h3>
  <p>14 urtetik beherakoek gurasoen edo legezko tutoreen baimena behar dute (3/2018 LO, 7. art.).</p>
  <h3>6. Hartzaileak eta nazioarteko transferentziak</h3>
  <p>Ez zaizkio inori lagako, legezko betebeharrik ez badago. Tratamendu-eragile gisa Google Ireland Ltd.-ren Firebase zerbitzua (jakinarazpenetarako Firebase Cloud Messaging barne) eta Google Workspace (abisu-mezuak bidaltzeko eta salaketa kanalaren inprimakia, Google Forms) erabiltzen ditugu; datuak Europar Batasuneko zerbitzarietan gordetzen dira. Google LLC-ra (AEB) transferentziarik egonez gero, EB-AEB Datu Pribatutasun Esparruaren eta Europako Batzordearen klausula kontraktual estandarren babesean egingo dira.</p>
  <h3>7. Zenbat denbora?</h3>
  <p>Kontua mantentzen duzun bitartean. Ezabatzen duzunean, zure datuak aplikaziotik berehala ezabatzen dira.</p>
  <h3>8. Zure eskubideak</h3>
  <p>Sarbidea, zuzenketa, ezabaketa, aurkaratzea, mugaketa eta eramangarritasuna. Aplikaziotik bertatik egin dezakezu (<em>Nire profila eta datuak</em>) edo ${ORG.mail} helbidera idatziz. Erreklamazioa ere aurkez dezakezu Datuak Babesteko Espainiako Agentzian (www.aepd.es).</p>
  <h3>9. Gailuan gordetako informazioa</h3>
  <p>Aplikazioak zure gailuan saio irekia, hizkuntza eta irakurritako jakinarazpenak bakarrik gordetzen ditu, funtzionatzeko ezinbestekoak direnak. Ez da publizitate- edo analitika-cookierik erabiltzen.</p>
  <h3>10. Kanpoko edukia</h3>
  <p>Gipuzkoa Aquatics ataleko bideoak YouTube-k (Google) eskaintzen ditu pribatutasun hobetuko moduan (youtube-nocookie.com), eta bideo bat sakatzen duzunean bakarrik kargatzen dira. Dokumentuak (estatutuak, protokoloak, hauteskunde-prozesua) Google Driven ikusten dira, eta salaketa kanala Google Forms bidez kudeatzen da. Zerbitzu horiek beren pribatutasun-politika dute.</p>
  <h3>11. Segurtasuna</h3>
  <p>Konexio zifratua (HTTPS), posta egiaztatzea eta sarbide-arauak: erabiltzaile bakoitzak bere datuak bakarrik ikus ditzake, eta administrazioak bakarrik ikus dezake erabiltzaileen zerrenda.</p>`,
  es: `
  <p class="muted">Versión: ${POLICY_VERSION}</p>
  <h3>1. ¿Quién es el responsable?</h3>
  <p>${ORG.es} (GIF-FGN) · CIF: ${ORG.cif} · ${ORG.dir} · ${ORG.mail}</p>
  <h3>2. ¿Qué datos tratamos?</h3>
  <ul>
    <li>Datos identificativos y de contacto: nombre, apellidos, correo electrónico y teléfono.</li>
    <li>Si entras con Google, Google nos facilita tu nombre, correo y foto; solo guardamos el nombre y el correo.</li>
    <li>Datos federativos: la solicitud de acceso a la Intranet (colectivo y club) y el rol que te asigna la GIF (persona usuaria, club, personal técnico, equipo directivo, equipo arbitral, deportista CTGN, personal GIF) y tu club o entidad.</li>
    <li>Datos técnicos: identificador de la cuenta, fecha de alta, último acceso, idioma y fecha y versión del consentimiento.</li>
    <li>Opcionales: imagen de perfil (foto reducida o icono), preferencias de avisos y, si activas las notificaciones, el código de notificaciones de tu dispositivo.</li>
  </ul>
  <p>No utilizamos tu ubicación, micrófono ni contactos. La cámara o tus fotos solo se usan si tú eliges una imagen de perfil, y solo se guarda esa imagen.</p>
  <h3>3. ¿Para qué?</h3>
  <ul>
    <li>Crear y gestionar tu cuenta y darte acceso a la app.</li>
    <li>Mostrarte el contenido que corresponde a tu perfil y revisar las solicitudes de acceso a la Intranet.</li>
    <li>Contactar contigo (correo o teléfono) sobre tu cuenta o tu acceso a la Intranet.</li>
    <li>Enviarte comunicaciones de la federación dentro de la app y avisarte de ellas con una notificación en tu dispositivo (si la activas) y, si tienes acceso a la Intranet, también por correo electrónico. Puedes desactivar los avisos en cualquier momento en <em>Mi perfil y mis datos</em>.</li>
  </ul>
  <p>No se elaboran perfiles ni se toman decisiones automatizadas.</p>
  <h3>4. Legitimación</h3>
  <p>Tu consentimiento (art. 6.1.a RGPD). En lo relativo a la Intranet, también tu relación con la federación como miembro de un club o estamento. Puedes retirar el consentimiento en cualquier momento eliminando tu cuenta.</p>
  <h3>5. Menores</h3>
  <p>Las personas menores de 14 años necesitan el consentimiento de su padre, madre o tutor/a legal (art. 7 LO 3/2018).</p>
  <h3>6. Destinatarios y transferencias internacionales</h3>
  <p>No se ceden datos a terceros salvo obligación legal. Como encargados del tratamiento utilizamos Firebase, de Google Ireland Ltd. (incluido Firebase Cloud Messaging para las notificaciones), y Google Workspace (para enviar los correos de aviso y para el formulario del canal de denuncias, Google Forms); los datos se alojan en servidores de la Unión Europea. Si hubiera transferencias a Google LLC (EE. UU.), se realizarían al amparo del Marco de Privacidad de Datos UE-EE. UU. y de las cláusulas contractuales tipo de la Comisión Europea.</p>
  <h3>7. ¿Cuánto tiempo?</h3>
  <p>Mientras mantengas tu cuenta. Al eliminarla, tus datos se borran de la app de forma inmediata.</p>
  <h3>8. Tus derechos</h3>
  <p>Acceso, rectificación, supresión, oposición, limitación y portabilidad. Puedes ejercerlos desde la propia app (<em>Mi perfil y mis datos</em>) o escribiendo a ${ORG.mail}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).</p>
  <h3>9. Información guardada en tu dispositivo</h3>
  <p>La app solo guarda en tu dispositivo la sesión iniciada, el idioma y las comunicaciones leídas, imprescindibles para su funcionamiento. No se usan cookies de publicidad ni de analítica.</p>
  <h3>10. Contenido externo</h3>
  <p>Los vídeos de Gipuzkoa Aquatics los ofrece YouTube (Google) en modo de privacidad mejorada (youtube-nocookie.com) y solo se cargan cuando pulsas un vídeo. Los documentos (estatutos, protocolos, proceso electoral) se visualizan desde Google Drive, y el canal de denuncias se gestiona con Google Forms. Estos servicios tienen su propia política de privacidad.</p>
  <h3>11. Seguridad</h3>
  <p>Conexión cifrada (HTTPS), verificación del correo y reglas de acceso: cada persona solo puede ver sus propios datos y solo la administración puede ver el listado de personas usuarias.</p>`,
};
