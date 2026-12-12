// =====================================================================
//  CONTENIDO INICIAL DE ALGUNAS PÁGINAS / ORRI BATZUEN HASIERAKO EDUKIA
//  El contenido real se escribe desde la app (botón "Editar" en cada
//  página). Esto solo se muestra mientras una página no se haya editado.
//
//  Formato del texto:
//    línea en blanco = párrafo nuevo   ·  ## Título   ·  - elemento de lista
//    **negrita**   ·  las direcciones https://… se convierten en enlace
//  Formato de enlaces/documentos (uno por línea):   Texto | https://…
// =====================================================================

export const PAGES = {
  aquatics: {
    eu: { texto: 'Gipuzkoa Aquatics: GIFen podcasta eta bideoak.',
      enlaces: '🎧 Podcasta Spotify-n | https://open.spotify.com/show/6DGe4IYWbYklpQ9e6nL1T4\n▶️ Bideoak YouTube-n | https://www.youtube.com/playlist?list=PL8uSnBYxYhU3PhKFRrKwTEk6v5rM61lqb' },
    es: { texto: 'Gipuzkoa Aquatics: el podcast y los vídeos de la GIF.',
      enlaces: '🎧 Podcast en Spotify | https://open.spotify.com/show/6DGe4IYWbYklpQ9e6nL1T4\n▶️ Vídeos en YouTube | https://www.youtube.com/playlist?list=PL8uSnBYxYhU3PhKFRrKwTEk6v5rM61lqb' },
  },
  galeria: {
    eu: { texto: 'Gure txapelketetako argazki-albumak.',
      enlaces: '📷 IX. Gipuzkoa Open (2026) | https://photos.app.goo.gl/gaKbJViKE3qPTFiq7\n📷 VIII. Gipuzkoa Open (2025) | https://photos.app.goo.gl/ZdYt4FwVQaXYNoRK7\n📷 VII. Gipuzkoa Open (2024) | https://photos.app.goo.gl/Tp2ajr1UYcdyuyy58' },
    es: { texto: 'Álbumes de fotos de nuestras competiciones.',
      enlaces: '📷 IX Gipuzkoa Open (2026) | https://photos.app.goo.gl/gaKbJViKE3qPTFiq7\n📷 VIII Gipuzkoa Open (2025) | https://photos.app.goo.gl/ZdYt4FwVQaXYNoRK7\n📷 VII Gipuzkoa Open (2024) | https://photos.app.goo.gl/Tp2ajr1UYcdyuyy58' },
  },
  contacto: {
    eu: { texto: '**Gipuzkoako Igeriketa Federazioa**\nAnoeta pasealekua 5 (Kirol Etxea)\n20014 Donostia\n\n## Arreta-ordutegia\nAstelehenetik ostiralera, 9:00etatik 14:00etara.',
      enlaces: '✉️ info@gif.eus | mailto:info@gif.eus\n📞 943 46 95 36 | tel:+34943469536\n📱 688 68 91 63 | tel:+34688689163' },
    es: { texto: '**Federación Gipuzkoana de Natación**\nAnoeta pasealekua 5 (Kirol Etxea)\n20014 Donostia\n\n## Horario de atención\nDe lunes a viernes, de 9:00 a 14:00.',
      enlaces: '✉️ info@gif.eus | mailto:info@gif.eus\n📞 943 46 95 36 | tel:+34943469536\n📱 688 68 91 63 | tel:+34688689163' },
  },
};

// Accesos rápidos de la pantalla de inicio (ids de routes.js)
export const QUICK = ['nat-calendario', 'nat-resultados', 'nat-circulares', 'nat-records', 'clubes', 'contacto'];
