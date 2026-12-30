# App GIF-FGN · Guía de puesta en marcha (versión 15)

Esta guía te lleva desde los archivos hasta tener la app funcionando en tu móvil.
Tiempo aproximado: 30–45 minutos. Todo es gratuito.
Funciona en móvil (Android, iPhone), tablet y ordenador (Windows, Mac, Linux) desde cualquier navegador actual.

---

## Qué hay en esta carpeta

Todos los archivos van juntos, sin subcarpetas (así se pueden subir a GitHub desde una tablet o el móvil).

| Archivo / carpeta | Para qué sirve | ¿Lo tocarás? |
|---|---|---|
| `index.html` | La "puerta" de la app | No |
| `styles.css` | Colores y diseño (arriba están los colores) | Sí, para poner los colores corporativos |
| `routes.js` | El mapa de secciones en EU y ES | Sí, para añadir/renombrar secciones |
| `i18n.js` | Todos los textos de botones y avisos en EU y ES | Sí, para corregir textos |
| `content.js` | Contenido inicial de algunas páginas (el resto se escribe desde la app) | Poco |
| `privacy.js` | Textos de protección de datos | Solo si cambian los datos legales |
| `firebase-config.js` | La "llave" de tu proyecto Firebase | Sí, una vez (Paso 2) |
| `app.js`, `api.js`, `api-firebase.js`, `api-demo.js` | El funcionamiento interno | No |
| `firestore.rules` | Reglas de seguridad (quién puede ver qué) | Copiar en Firebase (Paso 4) |
| `manifest.webmanifest`, `sw.js` | Lo que permite instalarla en el móvil | No |
| Imágenes `.png` | Logo de la G, iconos de la app y logo completo `logo-gif-completo.png` (documentos oficiales, portada de gif.eus) | No |

> **Modo prueba:** mientras `firebase-config.js` diga `PEGA_AQUI`, la app funciona sin registro real
> (entras directamente como administrador y nada se guarda). Sirve para verla antes de configurar Firebase.

---

## Paso 1 · Subir la app a GitHub Pages

1. Entra en GitHub → **New repository**.
   - Nombre, por ejemplo: `gif-app`
   - **Public** (GitHub Pages gratis necesita repositorio público; el código no contiene datos privados: los datos van en Firebase).
2. Descomprime el ZIP en tu tablet (en la app *Archivos*, tócalo y se descomprime solo).
3. En el repositorio: **Add file → Upload files → choose your files** → entra en la carpeta descomprimida, **selecciona todos los archivos** (son 23) → **Commit changes**.
4. **Settings → Pages** → *Source*: **Deploy from a branch** → Branch: **main** / **(root)** → **Save**.
5. En 1–2 minutos tendrás la app en: `https://TU-USUARIO.github.io/gif-app/`
   Ábrela: verás la app en **modo prueba** (aviso amarillo arriba).

---

## Paso 2 · Crear el proyecto Firebase

1. Entra en <https://console.firebase.google.com> con la cuenta de Google de la federación (mejor una cuenta institucional que una personal).
2. **Crear un proyecto** → nombre: `app-gif` → Google Analytics: puedes desactivarlo → Crear.
3. En la página del proyecto, pulsa el icono **`</>` (Web)**:
   - Apodo: `app-gif-web` · **no** marques "Firebase Hosting" → Registrar app.
4. Te mostrará un bloque `const firebaseConfig = { apiKey: "...", ... }`.
   Copia esos valores en **`firebase-config.js`** (en GitHub: abre el archivo → lápiz ✏️ → pega → *Commit changes*).

> Es normal que esa "apiKey" sea visible: no es una contraseña. La seguridad real está en las reglas del Paso 4.

---

## Paso 3 · Activar el registro de usuarios

1. Menú izquierdo → **Compilación / Build → Authentication → Comenzar**.
2. Pestaña **Método de acceso / Sign-in method**:
   - **Correo electrónico/contraseña** → Habilitar → Guardar.
   - **Google** → Habilitar → elige el correo de asistencia → Guardar.
3. Pestaña **Configuración → Dominios autorizados → Agregar dominio**:
   escribe `TU-USUARIO.github.io` (sin `https://` ni `/gif-app`).
4. (Opcional) **Plantillas**: puedes personalizar el remitente y el texto de los correos de verificación y de contraseña. La app ya los pide en el idioma que esté usando la persona.

---

## Paso 4 · Crear la base de datos y sus reglas

1. Menú izquierdo → **Firestore Database → Crear base de datos**.
   - Ubicación: **eur3 (Europe)** o `europe-southwest1 (Madrid)`. *No se puede cambiar después.*
   - Modo: **producción**.
2. Pestaña **Reglas** → borra lo que haya → pega el contenido completo de **`firestore.rules`** → **Publicar**.

---

## Paso 5 · Hacerte administrador

1. Abre la app (`https://TU-USUARIO.github.io/gif-app/`) y regístrate (con Google o con correo).
   Si usas correo, verifica la dirección desde el mensaje que recibirás.
2. En Firebase → **Firestore Database → Datos** → colección **`usuarios`** → abre tu ficha.
3. Cambia el campo **`rol`** de `usuario` a **`admin`** → Actualizar.
4. Vuelve a la app y recarga: en el menú aparecerá **Kudeaketa / Administración** ⚙️.

A partir de aquí, **todo lo demás lo haces desde la app**: dar acceso a clubes, técnicos, etc.

---

## Cómo funciona el registro y el acceso

1. La persona entra con **Google/Gmail** (recomendado) o con su correo y una contraseña (en ese caso, verifica el correo).
2. Completa su registro: **nombre, apellidos, teléfono** (el correo ya lo tenemos) y acepta la política de privacidad.
3. **Entra al momento** en la zona general: es libre y gratuita, no hace falta que nadie la apruebe.
4. Si pertenece a un club, al personal técnico, a un equipo directivo, al equipo arbitral, a deportistas del CTGN o al personal GIF, puede **solicitar acceso a la Intranet** (al registrarse o más tarde desde *Mi perfil*), indicando su colectivo y su club.
5. Tú lo ves en **Administración → Solicitudes pendientes** (y un aviso en tu pantalla de inicio) y pulsas **Aprobar** o **Rechazar**. Al aprobar, se le asigna el rol y el club que pidió.

| Rol | Zona general | Intranet 🔒 | Avisos | Editar páginas y enviar comunicaciones | Gestionar usuarios ⚙️ |
|---|---|---|---|---|---|
| Persona usuaria registrada (por defecto) | ✅ | — | 📱 móvil | — | — |
| Club · Técnico/a · Directivo/a · Equipo arbitral · Deportista CTGN | ✅ | ✅ | 📱 móvil + ✉️ correo | — | — |
| Personal GIF | ✅ | ✅ | 📱 + ✉️ | ✅ | — |
| Administración | ✅ | ✅ | 📱 + ✉️ | ✅ | ✅ |

- Nadie puede darse permisos a sí mismo: solo **solicitarlos**. Las reglas de seguridad de la base de datos lo garantizan.
- En **Administración → Personas usuarias** eliges un grupo (por defecto, todas las personas de la Intranet; de 50 en 50) o buscas por correo electrónico completo, y puedes cambiar su rol a mano. Así no se descarga la lista completa cada vez (ahorra lecturas de la base de datos).

## Contenido de las páginas

Todo el contenido vive dentro de la app. En cada página, el Personal GIF y la administración ven el botón **✏️ Editar**:
texto en euskera y en castellano, y una lista de enlaces o documentos (uno por línea: `Texto | https://…`).
Los PDF (circulares, estatutos…) se suben a Google Drive y se enlazan así.

## Comunicaciones

Desde **Intranet → Enviar comunicación** se elige a quién va dirigida:
**Todo el mundo**, **Todos los colectivos** (clubes, personal técnico, personas directivas, equipo arbitral, deportistas CTGN, personal GIF) o uno o varios colectivos concretos.
Título y texto son obligatorios en los dos idiomas. Cada persona solo recibe (y la base de datos solo le deja leer) las que van a su colectivo.
Las no leídas aparecen con la campana 🔔 y un contador.

## Protección de datos (RGPD y LOPDGDD)

Lo que ya hace la app:
- Información por capas al registrarse y casillas obligatorias de aceptación y de edad (14 años, art. 7 LOPDGDD). Quien entra con Google ve la misma pantalla antes de crear su ficha.
- Sin aceptación no se crea ninguna ficha. Se guarda la fecha y la versión aceptada; si cambias la política, se pide aceptarla de nuevo.
- **Mi perfil y mis datos**: qué guarda la app, qué usa y qué NO usa, descarga de los datos (portabilidad), corrección y **eliminación de la cuenta** (supresión).
- Política de privacidad completa en euskera y castellano, accesible siempre desde el menú y antes de registrarse.
- Solo los datos necesarios (nombre, apellidos, correo, teléfono, rol, club, idioma), explicando para qué se usa cada uno. Sin ubicación, cámara, contactos ni cookies de publicidad o analítica.

Lo que tiene que hacer la federación (no lo puede hacer la app):
1. Comprobar en `privacy.js` el CIF (G20152468) y la dirección (Anoeta pasealekua 5, Kirol Etxea, 20014 Donostia).
2. Que la persona responsable de protección de datos (o la asesoría) revise el texto de la política.
3. En Firebase → ⚙️ Configuración del proyecto → **Privacidad / Condiciones de tratamiento de datos**: aceptar las condiciones de tratamiento de datos de Google (contrato de encargado del tratamiento).
4. Crear Firestore en una ubicación europea (Paso 4).
5. Incluir esta app en el **Registro de actividades de tratamiento** de la federación.

## Instalar en el móvil

- **Android (Chrome):** menú ⋮ → *Instalar aplicación* / *Añadir a pantalla de inicio*.
- **iPhone (Safari):** botón Compartir → *Añadir a pantalla de inicio*.

## Cómo actualizar la app

Cada vez que cambies un archivo en GitHub y hagas *Commit*, la app se actualiza sola en 1–2 minutos (a veces hay que cerrarla y abrirla de nuevo).

---

## Pendiente para próximas versiones

- Trasladar el contenido de cada sección de gif.eus a la app (con el editor).
- Contenido real de la Intranet.
- Avisos de las comunicaciones fuera de la app (correo y/o notificación en el móvil).
- Página de inicio de gif.eus con el código QR y el manual de uso.
- Correos y avisos automáticos con Google Sheets / Apps Script.

---

## Automatismos con Apps Script (calendario y avisos)

Un único proyecto de Apps Script, con la cuenta **info@gif.eus**, hace dos cosas solo:

- **Cada hora** lee los Excel de calendario de la carpeta de Drive *Igeriketa-Natación* (archivos con "Calendario" y la temporada en el nombre, p. ej. `26-27 Calendario (Igeriketa).xlsx`) y los pasa a la app. Basta con seguir actualizando el Excel como siempre.
- **Cada 5 minutos** busca comunicaciones nuevas y envía el aviso por correo y/o notificación al móvil a sus destinatarios.

Instalación (una vez):
1. Entra en <https://script.google.com> con info@gif.eus → **Nuevo proyecto** → ponle de nombre `App GIF - automatismos`.
2. ⚙️ **Configuración del proyecto** → marca **Mostrar el archivo de manifiesto "appsscript.json"**.
3. En **Editor**, abre `appsscript.json`, borra todo y pega el contenido de `appsscript.json`.
4. Abre `Código.gs`, borra todo y pega el contenido de `Codigo.gs`. Pulsa 💾 **Guardar**.
5. Arriba, elige la función **instalar** y pulsa ▶ **Ejecutar**. Acepta los permisos (si sale "Google no ha verificado esta aplicación": *Configuración avanzada → Ir a App GIF - automatismos*).
6. En el registro de ejecución deben salir ✅ "Conexión … correcta" y "Instalado".

Si un mes cambia el formato del Excel y no se ve bien, ejecuta **sincronizarCalendarioCompleto**.
Para probar el correo, ejecuta **probarCorreo**.

## Notificaciones en el móvil

1. Firebase → ⚙️ Configuración del proyecto → **Cloud Messaging**.
2. Comprueba que "API de Firebase Cloud Messaging (V1)" está **habilitada**.
3. En **Certificados push web** pulsa **Generar par de claves** y copia la clave.
4. Pégala en `firebase-config.js`, en `vapidKey: ""`, y sube el archivo a GitHub.
5. Cada usuario las activa en **Mi perfil y mis datos → Avisos**. En iPhone/iPad, primero hay que instalar la app en la pantalla de inicio.


## Novedades v8 (14/12/2026)

- **Inicio**: 6 iconos con agua en movimiento (natación, waterpolo, natación artística, salvamento, Federación y Podcast).
- **Federación, Gipuzkoa Aquatics, Protocolos y Contacto**: contenido copiado de gif.eus (archivo `fed-content.js`). Los PDF se ven desde el Google Drive de la federación (deben seguir compartidos "con el enlace"); los logos de los clubes están dentro de la app (`club-*.webp`). Lo que se escriba con ✏️ Editar aparece debajo.
- **Avisos**: las personas usuarias normales reciben las comunicaciones **solo por notificación al móvil**; los colectivos de la Intranet, **móvil + correo**. Si un día se acaba el cupo de correo de Google (1.500), los que faltan salen solos al día siguiente.
- **Nuevos colectivos**: Equipo arbitral (`juez`) y Deportista CTGN / GITZ kirolaria (`ctgn`).
- **Menos lecturas** de la base de datos: caché en el dispositivo, comunicaciones de 20 en 20 ("Ver anteriores") y panel de administración por grupos.
- **Lenguaje inclusivo** en castellano (primero formas neutras; si no, "/a").
- Política de privacidad versión **2026-12-14.1**: todo el mundo la vuelve a aceptar al entrar.

### Índice de comunicaciones (una vez)
Para que la lista de comunicaciones cargue solo las últimas, Firestore necesita un índice:
Firebase → **Firestore Database → Índices → Compuesto → Crear índice**:
- Colección: `comunicaciones`
- Campo 1: `destinatarios` → **Arrays**
- Campo 2: `fecha` → **Descendente**
- Ámbito: Colección → **Crear**. Tarda unos minutos. Mientras no exista, la app funciona igual (carga todas).

## Novedades v11 (15/12/2026)

**Intranet por colectivos.** Clubes, personal técnico, directivos/as, deportistas CTGN y equipo arbitral tienen en su Intranet dos carpetas: **Gestiones** y **Documentación**. La administración y el personal GIF ven una zona por colectivo (Intranet › Zonas por colectivo) y pueden crear carpetas, renombrarlas, borrarlas y publicar documentos (desde un enlace de Drive o desde el ordenador). Las carpetas del equipo arbitral (Normativas y reglamentos, Designaciones arbitrales) se crean solas la primera vez que entras en su zona. La documentación va por temporadas (1 de octubre – 30 de septiembre) con selector de temporada.

**Comunicación con la federación.** Todas las personas pueden enviar una pregunta, duda, consulta, sugerencia o reclamación con texto, dictado, audio (3 min) y foto o vídeo (1 min). Las personas usuarias lo hacen desde el icono ✉️ de arriba; los colectivos, desde Intranet › Gestiones. Llega un correo a info@gif.eus; se responde una sola vez desde la app (Intranet › Comunicaciones recibidas) y la persona recibe el aviso en el móvil y por correo.

**Liquidaciones del equipo arbitral.** Intranet › Gestiones › Liquidaciones. El PDF se crea en el móvil con el diseño de la GIF-FGN, llega a info@gif.eus con los justificantes y se guarda en Drive › 2.- KONTABILITATEA › Liquidaciones arbitrales › 2026-2027. Pendientes → Revisar → Aceptar, o Corregir y devolver (la persona acepta la corrección y firma de nuevo).

**Récords** (Natación › Récords): se leen solos cada hora de la hoja «GIF RECORD». Si aparece un récord nuevo de esta temporada (en azul o con fecha desde el 1 de octubre), se avisa a todo el mundo automáticamente.

**Circulares** (Natación › Circulares): se leen solas cada hora de Drive › App GIF-FGN › 2026-2027 › 02 Natación › Circulares (Circulares generales / Circulares de competición). Basta con dejar el PDF; empieza el nombre del archivo por el número. Sin avisos.

**Calendario**: en castellano, nombre de la competición en castellano (2.ª línea de la celda o fila de abajo en cursiva del Excel); circulares, series y resultados traducidos; búsqueda por nombre; la próxima competición se marca en azul.

**Aplicación web de Apps Script (nuevo, imprescindible para subir archivos, ver PDF y calcular km):**
1. En el proyecto «App GIF» de Apps Script: **Implementar › Nueva implementación** › rueda ⚙️ › **Aplicación web**.
2. Descripción: «App GIF v11» · Ejecutar como: **Yo (info@gif.eus)** · Quién tiene acceso: **Cualquier usuario**. **Implementar** y autorizar.
3. Copiar la **URL de la aplicación web** (termina en `/exec`) y pegarla en `firebase-config.js`, en `scriptUrl: ""`.
4. Cuando cambies el código de Apps Script más adelante: **Implementar › Gestionar implementaciones › ✏️ › Versión: Nueva versión › Implementar** (así la URL no cambia).

---

## Novedades v12 (16/12/2026)

- **Varios roles por persona** (lista `roles`). La persona pide uno, varios o todos; el administrador/a aprueba rol a rol y puede añadir o quitar cualquiera. Club elegido de la lista de Gipuzkoa o «fuera de Gipuzkoa». El CTGN pide sexo y consentimiento explícito de datos de salud.
- **Inicio según el rol**: tarjetas con agua, en este orden: CTGN · Estamento arbitral · Club · Personal técnico · Directivos/as · Personal GIF (Gestión GIF) · Administrador/a (Panel). Aviso fijo para activar las notificaciones hasta que se activen.
- **Gestión CTGN**: casilla en la ficha del personal GIF (solo la marca el administrador/a). Sin la casilla, el CTGN no aparece.
- **CTGN / GITZ**: bienestar antes/después, esfuerzo 0-10 y minutos (carga), RM (Epley), ciclo, gráficas, entrenamientos (seco/agua, aviso al móvil y copia PDF a quien publica), ejercicios, fichas, semáforo, alertas e informes (PDF). Correos a las 20:00 sin datos de salud.
- **Liquidaciones** también para directivos/as y personal GIF. Drive: KONTABILITATEA › Liquidaciones › Arbitrales / Directivas / Personal GIF › temporada.
- **Solicitudes de clubes** (sustituye al buzón para clubes y técnicos): conversación con motivos, competición del calendario y adjuntos; pendiente / resuelta / cerrada.
- **Cesión de material**: catálogo (`cesion-catalogo.js`), disponibilidad por unidades, contrato bilingüe CES-2026/27-001 con la firma del presidente y el sello, firma del representante, actas de entrega y devolución. Drive: KONTABILITATEA › Cesiones de material › temporada › entidad.
- **Normativas arbitrales** dentro de la Intranet (por disciplina); se quita Natación › Estamento arbitral: normativas.
- **Waterpolo**: calendario de la liga escolar y resultados/clasificación leídos de las actas (carpetas JORNADA X).
- **Resultados en directo**: el personal publica el enlace de Splash; se ve dentro de la app y se retira solo a medianoche.

### Archivos nuevos
`v12.js`, `extra.js`, `ext-common.js`, `ctgn.js`, `casos.js`, `cesion.js`, `cesion-catalogo.js`, `waterpolo.js`, `Poppins-Bold.ttf` (letra de las tarjetas, licencia libre OFL).

### La firma del presidente
No está en GitHub. Se sube desde la app: Intranet › Cesión de material › Firma del presidente (solo administrador/a). Se guarda en la base de datos y solo la leen el personal GIF y el administrador/a.

### Pasos para instalar la v12
1. **Apps Script** (cuenta info@gif.eus): sustituir todo el código por `Codigo-v12.gs` › Guardar › ejecutar `migrarV12` › ejecutar `instalar` › Implementar › Gestionar implementaciones › ✏️ › Nueva versión › Implementar.
2. **Firebase** › Firestore Database › Reglas: pegar `firestore-reglas-v12.txt` › Publicar.
3. **GitHub** (giffgn/app): subir todos los archivos de la v12.
4. **En la app** (administrador/a): subir la firma del presidente, revisar roles y clubes de las fichas, marcar «Gestión CTGN» a quien corresponda y entrar en Intranet › Estamento arbitral › Documentación (se crean solas las normativas).

## Novedades v13 (16/12/2026)

- **CTGN · tipo de día:** antes de los datos, la persona elige Entrenamiento, Competición o No he entrenado. En descanso solo se anotan cansancio y ánimo (una vez al día). Informes, fichas y gráficas muestran cada día en su color: entrenamiento azul, competición dorado, descanso verde claro y sin datos gris rayado.
- **CTGN · publicar:** pestañas Diario / Semanal. El plan semanal admite texto, fotos y documentos (PDF, Word, Excel). Fotos con botón Cámara y botón Galería; en seco, una foto por ejercicio.
- **Hora local:** la app guarda la zona horaria del móvil. A las 20:00 de su país, la persona deportista que no haya registrado nada recibe un recordatorio; los informes de Gestión CTGN llegan a las 20:00 del país donde esté cada responsable (disparador `tareasHorariasCTGN`, cada hora).
- **Clubes:** fuera Oarsoaldea IKE; nuevo SP3 Training Team (logo `club-sp3.webp`, web, correo y teléfono). La lista para elegir club usa los nombres oficiales.
- Política de privacidad 2026-12-16.2 (zona horaria y tipo de día).

### Pasos para instalar la v13
Los mismos que la v12, con los archivos v13: `Codigo-v13.gs` (ejecutar `migrarV12` e `instalar`, y nueva versión de la implementación web), `firestore-reglas-v13.txt` y todos los archivos de `app-gif-v13.zip`.

## Novedades v14 (16/12/2026)

- **Waterpolo › Resultados:** diseño nuevo (podio, una tarjeta por equipo con detalle al tocar, pestaña de partidos con los 6 tiempos). Se quita la página vacía «Liga escolar gipuzkoana».
- **Secciones vacías** (Gala, Salvamento y socorrismo, Natación artística): «La información se publicará en breve».
- **Protocolos y Estatutos** sin documento incrustado: texto explicativo + botones Abrir y Descargar.
- **Intranet = secciones del inicio:** la zona CTGN es la propia sección CTGN (con Gestiones y Documentación dentro); el resto de zonas, con sus Gestiones y su Documentación.
- **CTGN · plan semanal interactivo:** cuadrícula de días × mañana/tarde; se arrastran bloques (Agua azul, Gimnasio rojo, Nada gris, Competición dorado y los que cree el entrenador/a) con hora de inicio y final; se pueden cambiar o borrar, y el plan publicado de una semana se puede modificar. Las personas deportistas lo ven arriba del todo en el CTGN.
- **CTGN · publicar:** el texto es opcional; se pueden enviar solo fotos o vídeos.
- **Fotos de cualquier formato** (JPG, PNG, GIF, WEBP, HEIC…) y mensajes de error claros al subir.
- **Traducción automática:** comunicaciones, páginas y carpetas se pueden escribir en un solo idioma; el otro se rellena con una traducción literal (Apps Script, acción «traducir»).

### Muy importante al instalar
En Apps Script, después de pegar el código: **Implementar › Gestionar implementaciones › ✏️ › Versión: Nueva versión › Implementar** (paso 1.6). Sin esto la app no puede subir fotos ni traducir.

## Novedades v15 (16/12/2026)

- **Sin «Intranet»:** cada rol entra por su tarjeta del inicio; el personal GIF tiene sus herramientas en «Gestión GIF». Las direcciones antiguas siguen funcionando. Quien ya tiene un rol puede pedir otros desde su perfil.
- **CTGN · borrar:** el entrenador/a puede borrar un entrenamiento o plan entero, o fotos, vídeos y documentos sueltos (van a la papelera de Drive; acción «papelera» de Apps Script).
- **CTGN · bloques:** fuera «Nada» (hueco vacío = sin sesión); los bloques creados por el entrenador/a se pueden borrar (⚙️).
- **CTGN · descargas:** entrenamientos, planes semanales e informes en PDF o JPG.
- **CTGN · portada:** sin el plan de la semana arriba (está en Mis entrenamientos).
- **Panel del administrador/a:** campo Sexo en las fichas con rol CTGN (activa «Mi ciclo» si es mujer).

Recuerda el paso 1.6 (Nueva versión de la implementación) también en esta versión.

## Novedades v16 (16/12/2026)
- **Personal GIF y presidente/a = subadministración:** aprueban solicitudes, dan y quitan roles y borran cuentas, salvo Administrador/a, Personal GIF, Presidente/a y «Gestión CTGN» (solo el administrador/a).
- **Rol nuevo «Presidente/a»:** mismos accesos que el personal GIF + zona «Presidencia» para enviar comunicaciones a la Asamblea General (clubes), la Junta Directiva y otros roles (texto, documentos, fotos, audio, dictado). Se reciben en Documentación (apartado «Asamblea General», «Junta Directiva» o «Presidencia»).
- **Datos de salud del CTGN:** solo con la casilla «Gestión CTGN» (el rol de administrador/a por sí solo ya no basta). Al borrar una cuenta se borran sus datos del CTGN; se conservan liquidaciones, comunicaciones y solicitudes.
- **Panel de administración plegado** (nombre + roles), papelera para borrar usuarios, buscador y filtros.
- **Botón Guardar verde/rojo** en el panel, el perfil, las páginas, los motivos y Mi bienestar.
- **CTGN:** gráficas Semana (L-D) / Mes natural / Temporada, con navegación; ciclo en las gráficas de las deportistas y «Sensaciones según el ciclo»; el sexo lo indica la deportista (se le pregunta si falta); texto y fotos separados por sección al publicar; tarjeta «Entrenamientos publicados» para la gestión; informe arreglado (límite de Firestore); bloques sin traducción automática y con ✏️ para renombrar; la paleta se desliza con el dedo.
- **Solicitudes:** el personal técnico actúa «como club» o «como técnico/a» (estas solo las ve la persona); motivos editables por la federación (crear, renombrar, ocultar).
- **Tarjetas de rol del inicio:** imágenes fijas (rol-*.png) en vez de dibujarlas en el móvil.
- **Apps Script:** acción `borrarUsuario` (necesita el permiso nuevo de `appsscript.json`), subida `presidencia`, `migrarV16` (las solicitudes antiguas pasan a «como club»).

## Novedades v17 (17/12/2026) — incluye la v16 (no se llegó a instalar)
- **Gestión CTGN solo para personal GIF que entrena:** nunca cuentas de administración ni presidencia (reglas, app y Apps Script). `migrarV17` quita la casilla a quien no corresponda.
- **Ciclo:** novedades del ciclo en el informe de la app (el correo solo dice cuántas deportistas tienen novedades); se marca arrastrando o tocando bloque y día; relleno automático de días previos y de regla; la deportista puede borrar sus registros de bienestar y RM.
- **Solicitudes para todos los roles** (sustituye a «Comunicaciones con la federación»; las antiguas quedan como historial). Motivos por rol editables.
- **Piezas comunes:** cuadro de mensaje único (mensaje.js), hoja de confirmación de borrado, selector de periodo (Día/Semana/Mes/Temporada con ‹ ›), filtros (pestañas + buscador + etiquetas), editor de listas (motivos, bloques, ejercicios, carpetas), selector de temporada en todas las gestiones y en la documentación.
- **Foto de la hoja de entrenamiento → texto** (Apps Script `ocr`, lector de Google Drive).

## v18 (17/12/2026)
- **Rol «Técnico/a CTGN»** (`tecnicoCTGN`): sustituye a la casilla «Gestión CTGN». Solo lo da el administrador/a; se puede pedir al registrarse; nunca a la vez que Administrador/a o Presidente/a (app, reglas y Apps Script). Tiene CTGN (gestión), liquidaciones (estamento «CTGN», carpeta «Técnicos CTGN») y solicitudes a la federación («Como técnico/a CTGN»). Recibe comunicaciones como colectivo propio. `migrarV18` pasa a este rol a quien tenía la casilla y le quita «Personal GIF».
- **Seco: % del 1RM** por ejercicio (0–200). La deportista ve «75 % RM → 52,5 kg» con su mejor 1RM estimado (redondeo 0,5 kg).
- **Informes visuales** (informes-ctgn.js): diario, semanal, mensual y anual con gráficas, «Ver tabla» y «¿Cómo se calcula?»; la tabla resumen sigue debajo.
- **Fotos y vídeos visibles** (gestiones.js `galeria`/`bindGaleria`): miniaturas (Apps Script `ver` con `mini`) y visor a pantalla completa en CTGN, solicitudes, comunicaciones, consultas antiguas, justificantes de liquidaciones y actas de cesión.
- Corrección: los adjuntos de solicitudes de roles distintos de club se subían con error de permiso.
- Política 2026-12-17.2; sw gif-app-v18; ?v=18.

## v19 (17/12/2026)
- **Borrar lo propio** (gestiones.js `borrarPropioBtn`/`bindBorrarPropio` + Apps Script `borrarPropio_`): liquidaciones no aceptadas, solicitudes, comunicaciones antiguas, comunicaciones (autor o personal), solicitudes de cesión antes del contrato. Documento borrado y archivos a la papelera de Drive.
- **borrarDatosPrueba()** (V19.gs, se ejecuta a mano una vez): CTGN (bienestar, RM, ciclo, entrenamientos con archivos, fichas y rol `ctgn`) y liquidaciones (con PDF y justificantes; contadores `liq-*` borrados).
- CTGN: sin «Solicitudes a la federación» para deportistas ni «Solicitudes de deportistas»; los deportistas solo CTGN no pueden abrir Solicitudes. La documentación del CTGN la gestionan los técnicos/as CTGN (app, reglas, subida `doc` en Apps Script).
- PDF de los informes del CTGN: cifras clave y gráficas (SVG → PNG) antes de la tabla.
- sw gif-app-v19; ?v=19.
- Liquidaciones: provincia con Gipuzkoa primero, separador y el resto de provincias de España (localidades.js con 8.132 municipios, carga diferida) + «Fuera de España» (destino libre «ciudad, país»; Google Maps calcula los km). Apps Script `calcularKm_` añade «España» solo si el texto no lleva coma.


## Versión 20 (20/12/2026)
- Botón 🏠 (casa) arriba a la izquierda en todas las pantallas; el logo también lleva al inicio.
- Imágenes nuevas de las 4 disciplinas con el agua en movimiento.
- Natación › «Récords y mejores marcas»: récords = columna Absoluta y relevos; mejores marcas = 17–13 años. Avisos separados en dos bloques.
- Presidencia: sin «Gestión GIF» (el presidente/a ya no tiene los accesos del personal GIF). Envía a Asamblea General (correo a la lista de asamblearios + copias info@ y presidentea@, y en la app de los clubes), Junta Directiva, Clubes (todos o elegidos), Estamento arbitral, Personal técnico, Personal GIF y todas las personas usuarias. Sin Deportistas CTGN.
- Asamblea General: correos (hasta 3 por club) y votos en config/asamblea (Gestión GIF › Asamblea General). Documentación propia (colectivo «asamblea») con 7 carpetas iniciales.
- Documentación de los clubes: «Presidencia» y «Asamblea General» por separado. El CTGN sin «Presidencia».
- Rol nuevo «Entidad externa» (externo): solicitudes (cesión de material · contratación de servicios) y cesiones (clubId «ext-<uid>»).
- La federación puede pedir material en nombre de una entidad (porFederacion); firma la persona representante en el mismo dispositivo.
- Documentación: «＋ Nueva carpeta», «＋ Añadir documento» con explorador del Drive de info@gif.eus (acción `drive` del Apps Script) y «Añadir a: carpeta / nueva carpeta». También Personal GIF y Técnicos/as CTGN tienen documentación.
- Corregido: los adjuntos de las comunicaciones de la presidencia (el formulario tenía el mismo id que el botón de archivos).
- Apps Script: V20.gs (explorarDrive_, enviarAsamblea_, migrarV20). Ejecutar migrarV20 una vez.


## Versión 20.1 · seguridad (21/12/2026)
Auditoría de seguridad (3 fases). Cambios:
- Apps Script: Seguridad.gs nuevo. Los archivos subidos por la app llevan la marca `gif-app:<uid>` en la descripción. `ver` (no personal GIF) solo abre archivos de la app (con marca o dentro de las carpetas de la app). `borrarPropio` y `papelera` solo borran lo subido por quien lo pide. `compartir` y el explorador `drive`, solo personal GIF. La Asamblea solo adjunta archivos subidos por la persona autora. Tipo de archivo (mime) de una lista segura. Límite de peticiones por persona y hora. Errores internos sin detalles.
- App: el visor solo muestra imagen, vídeo, audio y PDF (el resto se descarga). Firmas solo como imagen PNG/JPEG/WebP. Al cerrar sesión se borra la copia local de datos. Contraseña mínima de 8 caracteres al registrarse. Sin explorador de Drive ni enlaces para quien no es personal GIF. Identificadores de Drive y nombres de equipos de waterpolo escapados.
- Reglas: mensajes de las solicitudes (casos) solo se añaden, no se reescriben; la firma del cesionario solo puede ser PNG.
- sw gif-app-v20.1; ?v=20.1. doGet versión 20.1.
- Pendiente: minimizar datos de pago (DNI/IBAN) visibles para el personal, App Check, CSP/SRI y actualizar el SDK de Firebase.


## Versión 21 (21/12/2026)
- Solicitud de sede (sedes.js): config/sedes (competiciones editables + temporada que ven los clubes), sedesTemporada/{temporada} (plazo abre/cierra con abreTs/cierraTs, propuesta, fase 0-4, ronda, historial), sedesSolicitudes/{temporada}_{clubId}. Pasos: borrador → Junta → Asamblea (comunicación asamblea:true con el informe PDF) → aprobada → resolución (comunicación a club y tecnico con el PDF). Rechazo → borrador (2.ª propuesta).
- Deportistas promesa (promesas.js): config/promesas (temporada, plazo), promesas/{id} (dep, ent, club, méritos, estado pendiente/solicitada/no + motivo). Excel KirolData con SheetJS 0.18.5 (jsDelivr, xlsx.mjs).
- Apps Script V21.gs: avisos procesarSedes_ y procesarPromesas_ (correo a info@ sin datos personales de menores; respuesta al club por app + correo).
- Actualización automática: version.json + APP_VERSION en app.js (al abrir, al volver y cada 30 min; si se está escribiendo, aviso «Actualizar»). Al publicar una versión nueva hay que subir version.json con el número nuevo.
- Política de privacidad 2026-12-21.1 (se vuelve a pedir la aceptación).
- sw gif-app-v21; ?v=21; doGet versión 21.


## Versión 22 (22/12/2026)
- Registro más claro (ítem 82): recuadro «Entras como persona usuaria · la app es de acceso libre»; la petición de colectivos va en un desplegable cerrado y opcional (requestFieldsV12({ plegado: true })); botón «Aceptar y entrar». En Mi perfil sigue el cuadro de siempre.
- Pantalla emergente (ítem 84, avisos-app.js): colección avisosApp (título/texto EU-ES, imagen JPEG comprimida dentro del documento, destino app/web/ninguno, colectivos, desde/hasta, activo). Sale una vez por apertura; «No volver a mostrar» → usuarios.avisosOcultos. Gestión: Gestión GIF › Pantalla emergente (ruta avisos-app, solo staff).
- Sin cambios en Apps Script. Reglas: avisosApp y usuarios.avisosOcultos.
- APP_VERSION y version.json = 22; sw gif-app-v22; ?v=22.
- Dominio app.gif.eus: el repositorio tiene un archivo CNAME que crea GitHub; no borrarlo.

## v23 (23/12/2026)
- **93 · Gestión GIF:** arriba «Pendiente» (lo que espera respuesta, con número) y 6 bloques: Comunicar · Solicitudes y trámites · Estamento arbitral · Documentación · Asamblea General · Personas y roles. Desaparecen las «Zonas por colectivo» y «Administración» sale del menú lateral (ahora es «Personas y roles», dentro de Gestión GIF).
- **94 · Solicitudes de clubes y técnicos/as:** una sola lista de motivos; con cualquier motivo se pregunta la competición (calendarios publicados) o «Ninguna competición». Si hay competición: Reclamación/Solicitud y Pre/Post.
- **86 · Temas de los avisos:** en Mi perfil, temas + móvil y correo. Las comunicaciones llevan un tema (General por defecto). Lo enviado a todo el mundo con tema solo llega a quien lo tenga marcado.
- **85 · Disponibilidad:** un calendario general; se marcan varios materiales y se bloquean juntos.
- **87 · Contratación de servicios de competición:** como la cesión, de pago (factura en PDF, importe, forma de pago), con árbitros/as y auxiliares por día. Numeración SER-temporada-NNN. El contrato nuevo es un BORRADOR: revisar con la asesoría.
- **88 y 92 · Estamento arbitral:** fichas (zona, activo, funciones), encuestas de disponibilidad por sesión (al momento o programadas; avisos y recordatorios 24 h y 1 h), incidencias a la federación y comunidad (anónimo para los demás árbitros/as; la federación ve la autoría).
- **90 · Bajas y relevos:** la dirección de competición sube el LENEX de Splash; cada club da bajas y elige relevistas hasta el cierre; Excel de bajas y relevos.
- **89 · Plan semanal CTGN (solo ver)** y **91 · Redes (base provisional)**.
- **Casillas especiales** (solo el administrador/a, en la ficha de cada persona): Gestión arbitral · Dirección de competición · Ver plan semanal CTGN · Comunicación y redes.
- Apps Script: CONFIG.APP_URL = https://app.gif.eus/ · V23.gs (avisos del estamento arbitral) · doGet versión 23.
- Política de privacidad 2026-12-23.1 (se vuelve a pedir la aceptación).

## v24 (25/12/2026)
- **Calendario** (ítem 100): cada sede muestra polideportivo, organizador (con escudo), piscina, cronometraje, «Cómo llegar» y «Añadir a mi calendario» (.ics). Pestaña nueva **Polideportivos** con su ficha; filtros por localidad, club organizador, piscina y «solo las próximas». Parser.gs lee las columnas KIROLDEGIA/POLIDEPORTIVO, ANTOLATZAILEA/ORGANIZADOR y P (piscina) por su cabecera.
- **Liquidaciones** (ítem 96): «¿Cómo fuiste?» (coche propio 0,30 €/km · coche de otra persona 0,12 €/km · transporte público = billete). Equipo arbitral: jornadas (1 o 2) con puesto/s (juez/a 37 €, director/a 47 €, crono electrónico 50 €; dos puestos = el mayor), Anterioridad +5 € y +5 € por media hora completa a partir de 3,5 h. Las liquidaciones antiguas conservan 0,25 €/km (campo `tarifa: 24` en las nuevas).
- **Designaciones** (ítem 95): un documento para varias competiciones y sedes, agrupadas por día; lo ya publicado no se vuelve a ofrecer.
- **Informes y descargas** (ítem 98) y **Memoria** (ítem 99): Gestión GIF › Informes y descargas (informes.js + memoria-tpl.html). Excel con SheetJS; memoria PDF (imprimir) y HTML interactivo; solo cifras, sin datos de salud. Tema de la queja (casos.temaQueja) con un clic al cerrar o resolver una reclamación.
- **Selección guipuzcoana** (ítem 102, seleccion.js): casillas «Seleccionador/a» por disciplina (permisos.selNat/selWp/selArt); colecciones `selecciones` y `seleccionDeportistas`; aviso móvil + correo con V24.gs.
- **Valoración de sedes** (ítem 103, valoraciones.js): anónima; `valoracionesHechas/{ck}__{uid}` + `valoraciones/{auto}` en la misma escritura; aviso al móvil el día siguiente (V24.gs, a partir de las 10:00).
- **Redes** (ítem 91, redes.js + redes-img.js): plantillas de la federación en redes/ (comp-4|5|6.svg + comp-fondo.jpg, conv-ctgn|fvn|gif.png, marca-fondo|frente.png), tipografía Poppins (Bold/Medium/Light), recorte de la persona con MediaPipe en el dispositivo. Records.gs guarda la marca anterior (`records/natacion.anteriores`).
- Rol de club: «Club (solo representantes)» al pedir acceso. Favicon transparente. Política 2026-12-25.1.

## Versión 25 (28/12/2026)
- **Solicitud de sede con cuestionario** (ítem 104): 4 pasos (Datos · Competiciones · Instalaciones · Enviar); las 12 competiciones del anexo con sus condiciones (editables en «⚙️ Competiciones y condiciones»); un cuestionario por instalación; aviso si algo no cumple, pero se puede enviar; la federación ve «Cumple / No cumple», el cuestionario y un Excel.
- **Catálogo único de instalaciones** (`instalaciones.js`, colección `instalaciones`): las del calendario + las nuevas que añaden los clubes; salen en Calendario › Polideportivos con sus datos.
- **Icono de piscina** (`piscina.svg`) en la solicitud de sede.
- **Liquidación por compra de material** (ítem 105): personal GIF, directivos/as y técnicos/as CTGN; compras con ticket obligatorio; PDF, correo y carpeta «Compras de material».
- **Formación / Prestakuntza** (ítem 106, `formacion.js`): en Disciplinas (no en el inicio); cursos con inscripción (personal GIF), Promoción escolar con calendario compartido para entidades externas; casilla «Gestión de formación»; tema de avisos «Formación».
- Apps Script: `V25.gs` (avisos de formación y Promoción escolar), `WebApp.gs` (subidas `formacion` y `formEscolar`), `Gestiones.gs` (correo de compras). Ejecutar `probarV25`.

## Versión 26 (29/12/2026)
- **Personas y roles** (ítem 107): recuento real en el servidor (registradas · con algún rol · sin rol) y «Mostrando X de N» en cada grupo. El buscador avisa de que solo busca entre las cargadas.
- **Lehiaketak / Competiciones** (ítem 108, `lehiaketak.js`): Natación › Competiciones.
  - Gestión (personal GIF, administración y casilla «Dirección de competición»): crear la competición (nombre, fechas, piscina, carpeta de gif.eus/resultados), subir el LENEX de inscripciones/series y, al final, el de resultados; activar «Lectura en directo».
  - Para todo el mundo: pruebas y horario, inscripciones, series, resultados (con categorías del LENEX), ficha con parciales, puntos AQUA y diferencia con la marca acreditada y con la marca anterior, nadadores/as, clubes, medallero, récords y mejores marcas de Gipuzkoa (pendientes de homologar).
  - Privado y gratis: seguir nadadores/as y clubes, avisos (serie, resultado, récords), notas por marca (caritas, etiquetas, texto y vídeo de 1 min), objetivos y «Mis marcas» con gráfica y Excel; descargar o borrar todas mis notas.
  - Firestore: `lehiaketak/{id}` (+ `datos/idx` y `pruebak/{pid}`), `lehNad/{k}`, `lehSeguir/{uid}`, `misNotas/{uid}_…`.
- Apps Script: `V26.gs` (archivo nuevo **Código4**: lectura cada minuto de lastHeat.txt / lastEvent.txt, avisos, vídeos de las notas), `WebApp.gs` (subida `nota`, acción `notas`, ver vídeos solo su autor/a, borrar notas al borrar una cuenta), `Instalar.gs` (disparador `leerDirectos`). Ejecutar `instalarV26` y `probarV26`.
- Política de privacidad 2026-12-29.1. APP_VERSION/version.json 26, sw gif-app-v26, ?v=26.

## Versión 27 (29/12/2026) · incluye toda la versión 26
- **Menú** (ítem 109): Gala pasa a Federación (después de Proceso electoral); Formación es una sección propia del menú, antes de Gipuzkoa Aquatics (no sale en el inicio). Las direcciones antiguas redirigen solas.
- **Subir resultados en 2 pasos** (ítem 111, Competiciones › «Subir resultados (LENEX)», también en Gestión GIF y en el inicio de quien tiene las casillas): elegir el LENEX exportado de Meet Manager → la app reconoce la competición por la fecha o la crea con los datos del archivo → Subir. Pueden hacerlo el personal GIF, «Dirección de competición» y «Gestión arbitral».
- **CTGN + Competiciones** (ítem 110, `ctgn-lk.js`): la deportista vincula su ficha («¿Cuál eres tú?»); Mis competiciones; panel e informe del grupo (Excel) y avisos al equipo técnico de todo el grupo; objetivos y mínimas con aviso al conseguirlos (`ctgnObjetivos`); notas compartidas con el entrenador/a solo si la persona lo marca, y respuesta; el bienestar sugiere «Competición» el día que nada; sensaciones ↔ marcas; competiciones del calendario en el plan semanal.
- Apps Script: Código4 (`V26.gs`) con lo de la v27 (avisos CTGN, notas compartidas); `WebApp.gs` (el equipo técnico ve los vídeos de notas compartidas; borrar objetivos al borrar una cuenta; versión 27); `V25.gs` (enlaces nuevos de Formación).
- Política de privacidad 2026-12-29.2. APP_VERSION/version.json 27, sw gif-app-v27, ?v=27.
