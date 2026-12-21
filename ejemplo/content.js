// =====================================================================
//  CONTENIDO INICIAL DE ALGUNAS PÁGINAS / ORRI BATZUEN HASIERAKO EDUKIA
//  El contenido real se escribe desde la app (botón "Editar" en cada
//  página). Esto solo se muestra mientras una página no se haya editado.
//  Las páginas copiadas de gif.eus (Federación, Gipuzkoa Aquatics,
//  Protocolos, Contacto) están en fed-content.js; lo que se escriba con
//  "Editar" aparece debajo.
//
//  Formato del texto:
//    línea en blanco = párrafo nuevo   ·  ## Título   ·  - elemento de lista
//    **negrita**   ·  las direcciones https://… se convierten en enlace
//  Formato de enlaces/documentos (uno por línea):   Texto | https://…
// =====================================================================

export const PAGES = {
  galeria: {
    eu: { texto: 'Gure txapelketetako argazki-albumak.',
      enlaces: '📷 IX. Gipuzkoa Open (2026) | https://photos.app.goo.gl/gaKbJViKE3qPTFiq7\n📷 VIII. Gipuzkoa Open (2025) | https://photos.app.goo.gl/ZdYt4FwVQaXYNoRK7\n📷 VII. Gipuzkoa Open (2024) | https://photos.app.goo.gl/Tp2ajr1UYcdyuyy58' },
    es: { texto: 'Álbumes de fotos de nuestras competiciones.',
      enlaces: '📷 IX Gipuzkoa Open (2026) | https://photos.app.goo.gl/gaKbJViKE3qPTFiq7\n📷 VIII Gipuzkoa Open (2025) | https://photos.app.goo.gl/ZdYt4FwVQaXYNoRK7\n📷 VII Gipuzkoa Open (2024) | https://photos.app.goo.gl/Tp2ajr1UYcdyuyy58' },
  },
};

// (v8) Federación, Gipuzkoa Aquatics, Protocolos y Contacto tienen su contenido en fed-content.js
