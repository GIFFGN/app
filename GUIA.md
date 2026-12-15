# App GIF-FGN · Guía de puesta en marcha (versión 1)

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
