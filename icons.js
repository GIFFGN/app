// =====================================================================
//  ICONOS PROPIOS DE LA APP (SVG animados) · colores de la GIF-FGN
//  Figuras neutras, sin rasgos de género. Se animan al pasar el ratón,
//  al tocar con el dedo y una vez al abrir la pantalla de inicio.
// =====================================================================

const C = { azul: '#0a7fc1', turq: '#3cbcb4', marino: '#0b2f5b', claro: '#e5f3fa', agua: '#bfe6f3' };

const water = (y) => `
  <rect x="0" y="${y}" width="120" height="${120 - y}" fill="${C.agua}"/>
  <g class="a-waves">
    <path d="M-40 ${y} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="${C.turq}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-30 ${y + 12} q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
  </g>`;

const svg = (inner, cls) => `<svg class="disc-svg ${cls}" viewBox="0 0 120 120" role="img" aria-hidden="true">
  <defs><clipPath id="clip-${cls}"><rect x="0" y="0" width="120" height="120" rx="26"/></clipPath></defs>
  <g clip-path="url(#clip-${cls})"><rect width="120" height="120" fill="${C.claro}"/>${inner}</g></svg>`;

// Línea gruesa con puntas redondeadas (extremidades)
const limb = (x1, y1, x2, y2, color = C.azul, w = 7, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;

export const DISC_ICONS = {
  // ---------- Natación: crol ----------
  natacion: svg(`
    ${water(66)}
    <g class="a-bob">
      ${limb(46, 64, 86, 67, C.azul, 9)}
      <g class="a-kick1">${limb(86, 67, 100, 63, C.azul, 6)}</g>
      <g class="a-kick2">${limb(86, 67, 101, 71, C.azul, 6)}</g>
      <g class="a-arm1">${limb(50, 63, 50, 41, C.marino, 6)}</g>
      <circle cx="38" cy="62" r="8" fill="${C.marino}"/>
      <path d="M31 60 a8 8 0 0 1 14 -2" stroke="${C.turq}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="0" y="68" width="120" height="52" fill="${C.agua}" opacity=".55"/>
      <g class="a-arm2" opacity=".55">${limb(52, 66, 52, 84, C.marino, 6)}</g>
      <g class="a-splash"><circle cx="30" cy="54" r="2.2" fill="${C.turq}"/><circle cx="26" cy="60" r="1.8" fill="${C.turq}"/><circle cx="104" cy="58" r="2" fill="#fff"/></g>
    </g>`, 'nat'),

  // ---------- Waterpolo: lanzamiento ----------
  waterpolo: svg(`
    ${water(76)}
    <g class="a-bob">
      ${limb(58, 78, 58, 52, C.azul, 11)}
      ${limb(56, 62, 38, 74, C.azul, 6)}
      <g class="a-throw">${limb(62, 56, 80, 36, C.marino, 6)}
        <g class="a-ball-hand"><circle cx="82" cy="32" r="7" fill="#fff" stroke="${C.marino}" stroke-width="2"/><path d="M76 31 q6 3 12 0 M82 25 q-2 7 0 14" stroke="${C.marino}" stroke-width="1.4" fill="none"/></g>
      </g>
      <circle cx="58" cy="42" r="8" fill="${C.marino}"/>
      <path d="M50.5 40 a8 8 0 0 1 15 0" stroke="${C.turq}" stroke-width="3" fill="none"/>
    </g>
    <g class="a-ball-fly"><circle cx="82" cy="32" r="7" fill="#fff" stroke="${C.marino}" stroke-width="2"/><path d="M76 31 q6 3 12 0 M82 25 q-2 7 0 14" stroke="${C.marino}" stroke-width="1.4" fill="none"/></g>
    <g class="a-goal" opacity=".9"><path d="M104 40 h12 v30" stroke="${C.marino}" stroke-width="2.5" fill="none"/><path d="M106 44 l8 8 M106 52 l8 8 M106 60 l8 8 M114 44 l-8 8 M114 52 l-8 8" stroke="${C.turq}" stroke-width="1"/></g>`, 'wp'),

  // ---------- Natación artística: pierna vertical ----------
  artistica: svg(`
    ${water(72)}
    <g class="a-legs">
      <g class="a-leg1">${limb(60, 74, 60, 30, C.azul, 8)}<path d="M57 30 l3 -8 l3 8 z" fill="${C.marino}"/></g>
      <g class="a-leg2">${limb(60, 74, 60, 30, C.azul, 8)}<path d="M57 30 l3 -8 l3 8 z" fill="${C.marino}"/></g>
    </g>
    <rect x="0" y="74" width="120" height="46" fill="${C.agua}" opacity=".6"/>
    <g opacity=".45">${limb(60, 78, 60, 100, C.marino, 9)}<circle cx="60" cy="106" r="7" fill="${C.marino}"/></g>
    <g class="a-spark"><path d="M34 40 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="${C.turq}"/><path d="M88 28 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z" fill="${C.azul}"/><circle cx="84" cy="56" r="2" fill="${C.turq}"/></g>
    <g class="a-ripple"><ellipse cx="60" cy="74" rx="10" ry="2.5" fill="none" stroke="#fff" stroke-width="2"/></g>`, 'art'),

  // ---------- Salvamento y socorrismo: remolque ----------
  salvamento: svg(`
    ${water(64)}
    <g class="a-tow">
      <!-- persona rescatada, boca arriba -->
      <g opacity=".95">
        ${limb(64, 70, 96, 72, C.turq, 8)}
        <circle cx="58" cy="66" r="7.5" fill="#fff" stroke="${C.marino}" stroke-width="2.5"/>
      </g>
      <!-- socorrista, de lado, sujetando por la barbilla -->
      ${limb(30, 66, 54, 68, C.azul, 9)}
      <g class="a-hold">${limb(34, 64, 54, 71, C.marino, 5.5)}</g>
      <circle cx="24" cy="62" r="8" fill="${C.marino}"/>
      <path d="M17 60 a8 8 0 0 1 14 -2" stroke="${C.turq}" stroke-width="3" fill="none"/>
      <g class="a-stroke">${limb(32, 64, 14, 50, C.marino, 5.5)}</g>
      <g class="a-kick1">${limb(54, 69, 48, 82, C.azul, 5.5)}</g>
      <rect x="0" y="70" width="120" height="50" fill="${C.agua}" opacity=".5"/>
    </g>
    <g class="a-buoy"><circle cx="100" cy="36" r="10" fill="none" stroke="#e85d4a" stroke-width="6"/><circle cx="100" cy="36" r="10" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="7.85 7.85"/></g>`, 'sal'),
};

// Iconos de las subsecciones (calendario, circulares…)
const tile = (inner, cls) => `<svg class="sec-svg ${cls}" viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;
export const SECTION_ICONS = {
  calendario: tile(`
    <rect x="8" y="12" width="48" height="44" rx="8" fill="#fff" stroke="${C.azul}" stroke-width="3"/>
    <rect x="8" y="12" width="48" height="13" rx="6" fill="${C.azul}"/>
    <rect x="18" y="6" width="5" height="12" rx="2.5" fill="${C.marino}"/><rect x="41" y="6" width="5" height="12" rx="2.5" fill="${C.marino}"/>
    <g fill="${C.agua}"><rect x="15" y="31" width="8" height="7" rx="2"/><rect x="28" y="31" width="8" height="7" rx="2"/><rect x="41" y="31" width="8" height="7" rx="2"/><rect x="15" y="43" width="8" height="7" rx="2"/><rect x="41" y="43" width="8" height="7" rx="2"/></g>
    <rect class="a-day" x="28" y="43" width="8" height="7" rx="2" fill="${C.turq}"/>`, 'cal'),
  circulares: tile(`
    <path d="M14 6 h26 l12 12 v40 h-38 z" fill="#fff" stroke="${C.azul}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M40 6 v12 h12" fill="${C.agua}" stroke="${C.azul}" stroke-width="3" stroke-linejoin="round"/>
    <g class="a-lines" stroke="${C.turq}" stroke-width="3" stroke-linecap="round"><line x1="21" y1="28" x2="44" y2="28"/><line x1="21" y1="36" x2="44" y2="36"/><line x1="21" y1="44" x2="36" y2="44"/></g>`, 'circ'),
  records: tile(`
    <path d="M20 8 h24 v14 a12 12 0 0 1 -24 0 z" fill="${C.turq}" stroke="${C.azul}" stroke-width="3"/>
    <path d="M20 12 h-7 a7 7 0 0 0 7 12 M44 12 h7 a7 7 0 0 1 -7 12" fill="none" stroke="${C.azul}" stroke-width="3"/>
    <rect x="29" y="34" width="6" height="10" fill="${C.azul}"/><rect x="20" y="44" width="24" height="8" rx="2" fill="${C.marino}"/>
    <path class="a-shine" d="M27 14 l3 -4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, 'rec'),
  resultados: tile(`
    <circle cx="32" cy="36" r="20" fill="#fff" stroke="${C.azul}" stroke-width="3"/>
    <rect x="28" y="6" width="8" height="8" rx="2" fill="${C.marino}"/><line x1="46" y1="18" x2="50" y2="14" stroke="${C.marino}" stroke-width="3" stroke-linecap="round"/>
    <g class="a-hand"><line x1="32" y1="36" x2="32" y2="22" stroke="${C.turq}" stroke-width="3.5" stroke-linecap="round"/></g>
    <circle cx="32" cy="36" r="3" fill="${C.marino}"/>`, 'res'),
  normativas: tile(`
    <path d="M10 16 q11 -6 22 0 v38 q-11 -6 -22 0 z" fill="#fff" stroke="${C.azul}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M54 16 q-11 -6 -22 0 v38 q11 -6 22 0 z" fill="${C.agua}" stroke="${C.azul}" stroke-width="3" stroke-linejoin="round"/>
    <g class="a-whistle"><circle cx="46" cy="44" r="8" fill="${C.turq}" stroke="${C.marino}" stroke-width="2.5"/><rect x="46" y="36" width="12" height="6" rx="2" fill="${C.marino}"/></g>`, 'norm'),
  // v27.7: Lehiaketak / Competiciones = podio sobre una piscina
  lehiaketak: tile(`
    <rect x="4" y="40" width="56" height="20" rx="4" fill="${C.agua}" stroke="${C.azul}" stroke-width="3"/>
    <g stroke="#fff" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"><line x1="8" y1="47" x2="56" y2="47"/><line x1="8" y1="53" x2="56" y2="53"/></g>
    <path d="M8 57 q3 -2 6 0 t6 0" fill="none" stroke="${C.turq}" stroke-width="2" stroke-linecap="round"/>
    <rect x="23" y="14" width="18" height="26" rx="2" fill="${C.turq}" stroke="${C.azul}" stroke-width="3"/>
    <rect x="7" y="22" width="16" height="18" rx="2" fill="#fff" stroke="${C.azul}" stroke-width="3"/>
    <rect x="41" y="28" width="16" height="12" rx="2" fill="#fff" stroke="${C.azul}" stroke-width="3"/>
    <g font-family="Poppins, Arial, sans-serif" font-weight="700" text-anchor="middle"><text x="32" y="32" font-size="13" fill="#fff">1</text><text x="15" y="36" font-size="10" fill="${C.marino}">2</text><text x="49" y="38" font-size="9" fill="${C.marino}">3</text></g>
    <path class="a-shine" d="M32 4 l1.8 3.6 4 .6 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.6 z" fill="#f5b800"/>`, 'lk'),
  generic: tile(`
    <rect x="10" y="10" width="44" height="44" rx="10" fill="#fff" stroke="${C.azul}" stroke-width="3"/>
    <path d="M22 32 h20 M32 22 v20" stroke="${C.turq}" stroke-width="4" stroke-linecap="round"/>`, 'gen'),
};
