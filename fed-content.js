// =====================================================================
//  CONTENIDO COPIADO DE gif.eus (v8 · 14/12/2026 · v9: correo Gipuzkoa Open)
//  Federación (Asamblea, Junta, Clubes, Estatutos, Proceso electoral),
//  Gipuzkoa Aquatics, Protocolos, Canal de denuncias y Contacto.
//  Los documentos se ven desde el Google Drive de la federación
//  (archivos compartidos "con enlace"); los vídeos, desde YouTube en
//  modo de privacidad mejorada y solo al pulsar.
// =====================================================================

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L2 = (o, L) => (typeof o === 'string' ? o : o[L]);

// ---------- Documentos (Google Drive) ----------
export const DOCS = {
  estatutos: { id: '13wwkp2F73Gvctwm3TX7erZxvEm23NiCy', name: 'Estatutoak (Gipuzkoako Foru Aldundia ONESTEA).pdf' },
  acoso: { id: '1NaE1P9ukBJfuMhbuG4GC4L1kE5Ir18Z4', name: 'PROTOCOLO PARA LA PREVENCIÓN Y ACTUACIÓN FRENTE AL ACOSO (GIF-FGN).pdf' },
  infancia: { id: '1oV4EAkJq1yWebCYDMv96IzbgtmYmlSO5', name: 'Protocolo Federación Gipuzkoana de Natación - Gipuzkoako Igeriketa Federazioa.pdf' },
};
export const driveView = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;   // v20.1: id escapado
export const driveOpen = (id) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
export const driveDownload = (id) => `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;

const TXT = {
  open: { eu: 'Ireki pantaila osoan', es: 'Abrir a pantalla completa' },
  download: { eu: 'Deskargatu', es: 'Descargar' },
  web: { eu: 'Web-a', es: 'Web' },
  offers: { eu: 'Eskaintzen dituen diziplinak:', es: 'Disciplinas que ofrece:' },
  play: { eu: 'Ikusi bideoa', es: 'Ver vídeo' },
  how: { eu: 'Nola iritsi', es: 'Cómo llegar' },
  hours: { eu: 'Astelehenetik-Ostiralera: 09:00-14:00', es: 'Lunes-Viernes: 09:00-14:00' },
};

/** v14 · Documento SIN visor incrustado: título, explicación y enlaces para abrirlo o descargarlo */
function pdfBlock(doc, L, title, desc) {
  return `<section class="card doc-block doc-link">
    <div class="doc-ic">📄</div>
    <div class="doc-txt">${title ? `<h3 class="doc-title">${esc(L2(title, L))}</h3>` : ''}${desc ? `<p>${esc(L2(desc, L))}</p>` : ''}
    <div class="doc-actions">
      <a class="btn small" href="${driveOpen(doc.id)}" target="_blank" rel="noopener">↗ ${L === 'eu' ? 'Ireki dokumentua' : 'Abrir el documento'}</a>
      <a class="btn small secondary" href="${driveDownload(doc.id)}" target="_blank" rel="noopener">⬇ ${TXT.download[L]}</a>
    </div></div>
  </section>`;
}

// ---------- 1. Asamblea General ----------
const D = { nat: { eu: 'Igeriketa', es: 'Natación' }, wp: { eu: 'Waterpoloa', es: 'Waterpolo' }, art: { eu: 'Igeriketa Artistikoa', es: 'Natación Artística' } };
const ASAMBLEA = [
  ['ALOÑA MENDI K.E.', ['nat'], 5], ['ATLETICO SAN SEBASTIAN', ['nat'], 3], ['BURUNTZALDEA IKT', ['nat'], 3],
  ['C.D. FORTUNA', ['nat'], 4], ['C.D.N. BIDASOA XXI', ['nat'], 5], ['C.D.N. URPOLOZALEAK', ['wp'], 5],
  ['C.N. BERGARA', ['nat'], 5], ['CN EASWIM', ['nat', 'art', 'wp'], 5], ['C.N. IZARRAITZ', ['nat'], 5],
  ['C.N. LEGAZPI', ['nat'], 1], ['C.N. ZUBI-AURRE', ['nat'], 5], ['CD ESEPETRES', ['nat'], 1],
  ['CD WP URGARA TXINGUDI', ['nat', 'wp'], 3], ['EIBAR IGERIXAN', ['nat', 'art'], 5], ['HERNANI KIROL E.', ['nat'], 3],
  ['IGARTZA I.K.E.', ['nat'], 4], ['KAIROSCORE', ['nat'], 3], ['KONPORTA', ['nat'], 1], ['ORDIZIA K.E.', ['nat'], 5],
  ['SAN BARTOLOME IKASTOLA', ['nat'], 2], ['TAOSA IGERIKETA KLUBA', ['nat'], 3],
  ['TOLOSALDEA USABAL IGERI KIROL TALDEA', ['nat'], 5], ['URBAT IKE', ['wp'], 4], ['ZARAUTZ BALEA I.K.', ['nat'], 5],
];
function asamblea(L) {
  const total = ASAMBLEA.reduce((s, r) => s + r[2], 0);
  const h = L === 'eu' ? ['Kluba', 'Diziplina', 'Botoak'] : ['Club', 'Disciplina', 'Votos'];
  return `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>${h[0]}</th><th>${h[1]}</th><th class="num">${h[2]}</th></tr></thead>
    <tbody>${ASAMBLEA.map(([c, d, v]) => `<tr><td>${esc(c)}</td><td>${d.map((k) => esc(D[k][L])).join('<br>')}</td><td class="num">${v}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th colspan="2">TOTAL</th><th class="num">${total}</th></tr></tfoot>
  </table></div>`;
}

// ---------- 2. Junta Directiva ----------
const EST = {
  tec: { eu: 'Teknikaria', es: 'Estamento técnico' },
  juez: { eu: 'Epailea', es: 'Estamento arbitral' },
  club: { eu: 'Kluba', es: 'Club' },
};
const est = (k, L, club) => club ? `${EST.club[L]} - ${club}` : EST[k][L];
const PRESIDENTES = [
  ['1958-1961', 'ESTEBAN AVILA PLA'], ['1961-1967', 'JOSE ARRIETA YARZA'], ['1967-1976', 'JULIO OSORIO CEPEDA'],
  ['1976-1981', 'RAMON TELLERIA OLABERRIA'], ['1981-1983', 'MANUEL ORTIZ DE URBINA ECHEBARRIA'],
  ['1983-1985', 'JOSE ANTONIO LARRAÑAGA LEKUONA'], ['1985-1988', 'JUAN Mª ETXEBERRIA URRETA'],
  ['1988-1996', 'BITTOR ALBERDI GARITANO'], ['1996-2000', 'KANDIDO MITXELENA ZABALETA'], ['2000-2008', 'JEXUX ARTETXE LAZKANO'],
  ['2008-2011', 'IÑAKI ARRIETA EGIA'], ['2011-2012', 'OSCAR MURILLO PEREZ'], ['2012-2020', 'MIKEL GAZTELUMENDI OTEGUI'],
  ['2020-2025', 'NOELIA RAMAJO CAMPOS'], ['2025-20….', 'MIKEL SAMSO ARCAY'],
];
function junta(L) {
  const p = (name, k, club) => `${esc(name)} <em>(${esc(est(k, L, club))})</em>`;
  const T = L === 'eu' ? {
    intro: '2025ean ospatutako hauteskundeen ostean, ondokoa da Gipuzkoako Igeriketa Federazioko Zuzendaritza Batzordearen osakera, norbere kargua, izen abizenak eta estamentua adieraziaz, hurrenkera horretan:',
    pres: 'Presidentzia', vice: 'Lehendakariordetza', voc: 'Bokalak', out: 'Hurrengo kargua ez dago Zuzendaritza Batzordearen barruan:',
    tes: 'Diruzaina', sec: 'Idazkaria', hist: 'Gipuzkoako Igeriketa Federazioko Presidenteen historikoa',
  } : {
    intro: 'Tras las elecciones celebradas en el 2025, la Junta Directiva de la Federación Gipuzkoana de Natación queda conformada por las siguientes personas, con sus cargos, nombre y apellidos y el estamento al que corresponden, en ese mismo orden:',
    pres: 'Presidencia', vice: 'Vicepresidencia', voc: 'Vocalías', out: 'Los siguientes cargos no están dentro de la Junta Directiva:',
    tes: 'Tesorería', sec: 'Secretaría', hist: 'Histórico de presidencias de la Federación Gipuzkoana de Natación',
  };
  return `<div class="prose junta">
    <p>${T.intro}</p>
    <ul class="sq">
      <li><strong>${T.pres}:</strong> ${p('MIKEL SAMSO ARCAY', 'club', 'CD FORTUNA')}</li>
      <li><strong>${T.vice}:</strong> ${p('ENEKO AMUNDARAIN ORRANTIA', 'tec')}</li>
      <li><strong>${T.voc}:</strong>
        <ul class="sq">
          <li>${p('ANA PORRÉS OMIÑACA', 'club', 'CDN BIDASOA XXI')}</li>
          <li>${p('HARITZ ELORZA LASA', 'club', 'IZARRAITZ IE')}</li>
          <li>${p('MAIALEN SAEZ URBIETA', 'tec')}</li>
          <li>${p('MAITANE ZUBELDIA OTAMENDI', 'tec')}</li>
          <li>${p('MARÍA LERTXUNDI VAQUERO', 'juez')}</li>
          <li>${p('SONIA SARASOLA ITURRIOZ', 'club', 'ORDIZIA IKE')}</li>
        </ul></li>
    </ul>
    <p>${T.out}</p>
    <ul class="sq">
      <li><strong>${T.tes}:</strong> ERIKA CINTERO CÁRDENAS</li>
      <li><strong>${T.sec}:</strong> ERIKA CINTERO CÁRDENAS</li>
    </ul>
    <hr>
    <p><em>${T.hist}</em></p>
    <table class="hist">${PRESIDENTES.map(([a, n]) => `<tr><td>${a}</td><td>${esc(n)}</td></tr>`).join('')}</table>
  </div>`;
}

// ---------- 3. Clubes (estructura de gif.eus/federazioa/klubak) ----------
const CLUBS = {
  alonamendi: ['Aloñamendi KE', ['nat'], 'https://www.xn--aloamendi-n6a.eus/igeriketa/'],
  atletico: ['Atletico San Sebastian', ['nat'], 'https://atleticosansebastian.com/natacion/', 'atletico-san-sebastian'],
  bergara: ['Bergara IE', ['nat'], 'https://www.bergara.eus/es/node/10500'],
  buruntzaldea: ['Buruntzaldea IKT', ['nat'], 'https://www.buruntzaldeaikt.eus/'],
  fortuna: ['CD Fortuna KE', ['nat'], 'https://www.cdfortunake.com/es/secciones-deportivas/natacion'],
  bidasoa: ['CD Bidasoa XXI', ['nat'], 'https://www.bidasoa21.org/'],
  easwim: ['CN Easwim', ['nat', 'wp', 'art'], 'https://easwim.com/'],
  eibar: ['Eibar Igerixan', ['nat'], 'https://eibarigerixan.wordpress.com/', 'eibar-igerixan'],
  hernani: ['Hernani KE', ['nat', 'wp'], 'http://hernanike.blogspot.com/'],
  igartza: ['Igartza', ['nat'], 'https://www.igartzaigeriketa.com/es'],
  izarraitz: ['Izarraitz IE', ['nat'], 'https://izarraitzigerielkartea.com/'],
  kairoscore: ['Kairoscore', ['nat'], 'https://kairoscore.com/'],
  konporta: ['Konporta KE', ['adap'], 'https://www.konporta.com/'],
  legazpi: ['Legazpi ITE', ['nat'], 'https://kirolak.gipuzkoa.eus/es/clubes-y-equipos-detalle.asp?deporte=natacion&pagina=1&id=169'],
  ordizia: ['Ordizia KE', ['nat'], 'https://www.ordiziaigeri.com/index.php'],
  taosa: ['Taosa IK', ['nat'], 'https://taosa7.webnode.es/'],
  tolosaldea: ['Tolosaldea IKT', ['nat'], 'https://www.tolosaldeaikt.eus/es/'],
  sp3: ['SP3 Training Team', ['nat'], 'https://www.polswim.eus/sp3/', 'sp3', 'info@polswim.eus', '627 690 049'],
  zarautz: ['Zarautz Balea', ['nat'], 'https://zarautzigeriketa.com/', 'zarautz-balea'],
  zubiaurre: ['Zubiaurre IE', ['nat'], 'https://zubiaurreigerielkartea.eus/'],
  urbat: ['Urbat IKT', ['wp'], 'https://www.urbat.eus/'],
  urgara: ['Urgara Txingudi', ['wp'], 'https://urgaratxingudi.eus/', 'urgara-txingudi'],
  wpdonostia: ['Waterpolo Donostia', ['wp'], 'https://waterpolodonostia.clupik.app/es', 'waterpolo-donostia'],
};
// v24: club oficial a partir de un texto libre (Excel del calendario: «TOLOSALDEA I.K.T.», «ALOÑA MENDI K.E.»…)
const CLUB_KEYS = { alonamendi: /ALO.?A ?MENDI/, atletico: /ATLETICO|ATLÉTICO/, bergara: /BERGARA/, buruntzaldea: /BURUNTZALDEA/, fortuna: /FORTUNA/,
  bidasoa: /BIDASOA/, easwim: /EASWIM/, eibar: /EIBAR|IGERIXAN/, hernani: /HERNANI/, igartza: /IGARTZA/, izarraitz: /IZARRAITZ/, kairoscore: /KAIROSCORE/,
  konporta: /KONPORTA/, legazpi: /LEGAZPI/, ordizia: /ORDIZIA/, taosa: /TAOSA/, tolosaldea: /TOLOSALDEA|USABAL/, sp3: /SP3|POL ?SWIM|ESEPETRES/,
  zarautz: /ZARAUTZ/, zubiaurre: /ZUBI.?AURRE/, urbat: /URBAT/, urgara: /URGARA/, wpdonostia: /WATERPOLO DONOSTIA|WP DONOSTIA|URPOLOZALEAK/ };
export function clubDe(txt) {
  const t = String(txt || '').toUpperCase();
  if (!t.trim()) return null;
  if (/GIF|FEDERA/.test(t)) return { id: 'gif', n: 'GIF-FGN', img: 'logo-g.png' };
  for (const [k, re] of Object.entries(CLUB_KEYS)) if (re.test(t)) return { id: k, n: CLUBS[k][0], img: `club-${CLUBS[k][3] || k}.webp` };
  return { id: '', n: String(txt).trim(), img: '' };
}
export const clubNames = () => Object.values(CLUBS).map((c) => c[0]).sort((a, b) => a.localeCompare(b, 'es'));
const DIS = { nat: D.nat, wp: D.wp, art: D.art, adap: { eu: 'Igeriketa egokitua', es: 'Natación adaptada' } };
const CLUB_SECTIONS = [
  ['nat', { eu: 'IGERIKETA', es: 'NATACIÓN' }, ['alonamendi', 'atletico', 'bergara', 'buruntzaldea', 'fortuna', 'bidasoa', 'easwim', 'eibar', 'hernani', 'igartza', 'izarraitz', 'kairoscore', 'konporta', 'legazpi', 'ordizia', 'sp3', 'taosa', 'tolosaldea', 'zarautz', 'zubiaurre']],
  ['wp', { eu: 'UR POLOA', es: 'WATERPOLO' }, ['easwim', 'hernani', 'urbat', 'urgara', 'wpdonostia']],
  ['art', { eu: 'IGERIKETA ARTISTIKOA', es: 'NATACIÓN ARTÍSTICA' }, ['easwim']],
];
function discList(keys, L) {
  const names = keys.map((k) => DIS[k][L]);
  if (names.length < 2) return names.join('');
  return names.slice(0, -1).join(', ') + (L === 'eu' ? ' eta ' : ' y ') + names[names.length - 1];
}
function clubes(L) {
  const intro = L === 'eu' ? 'Jarraian gure hiru diziplinetan parte hartzen duten klub guztiak topa ditzakezue.'
    : 'A continuación podéis encontrar todos los clubes que participan en nuestras tres disciplinas.';
  return `<p class="lead">${intro}</p>
    <nav class="pill-nav">${CLUB_SECTIONS.map(([k, t]) => `<a class="pill" href="#" data-act="scroll" data-target="clubs-${k}">${t[L]}</a>`).join('')}</nav>
    ${CLUB_SECTIONS.map(([k, t, ids]) => `
      <section class="club-section" id="clubs-${k}">
        <h2 class="band">${t[L]}</h2>
        <div class="club-list">${ids.map((id) => {
          const [name, dis, url, file, mail, tel] = CLUBS[id];
          return `<details class="club card">
            <summary><img src="club-${file || id}.webp" alt="" width="56" height="56" loading="lazy"><span>${esc(name)}</span></summary>
            <div class="club-body"><p><strong>${TXT.offers[L]}</strong> ${esc(discList(dis, L))}</p>
              ${mail ? `<p>✉️ <a href="mailto:${esc(mail)}">${esc(mail)}</a>${tel ? ` · 📞 <a href="tel:${esc(tel.replace(/\s/g, ''))}">${esc(tel)}</a>` : ''}</p>` : ''}
              <a class="btn small secondary" href="${esc(url)}" target="_blank" rel="noopener">↗ ${TXT.web[L]}</a></div>
          </details>`;
        }).join('')}</div>
      </section>`).join('')}`;
}

// ---------- 4. Estatutos ----------
const estatutos = (L) => pdfBlock(DOCS.estatutos, L, { eu: 'Gipuzkoako Igeriketa Federazioaren estatutuak', es: 'Estatutos de la Federación Gipuzkoana de Natación' },
  { eu: 'Federazioaren arauak: xedea, kideak, organoak (Batzar Nagusia, Zuzendaritza batzordea, lehendakaritza), hauteskundeak eta funtzionamendua. Gipuzkoako Foru Aldundiak onetsiak.',
    es: 'Normas de la federación: fines, miembros, órganos (Asamblea General, Junta directiva, presidencia), elecciones y funcionamiento. Aprobados por la Diputación Foral de Gipuzkoa.' });

// ---------- 5. Proceso electoral 2025 ----------
const ELECTORAL = [
  ['162ZO28oD9-11yLFox6-ovfTzWNL89_yK', 'Hauteskunde erregelamendua', 'Reglamento electoral'],
  ['1xVM7widoncx2Tr2kAbQAItkUwMrG6VUf', 'Hauteskunde erregelamendua onestea', 'Aprobación de reglamento electoral'],
  ['19rm5vXWglLIF0LSoS2eJ9xZ3_N6HlOKT', 'OHIKO BATZAR NAGUSIA AKTA', 'ACTA ASAMBLEA GENERAL ORDINARIA'],
  ['1aTO5i8jbX1XJdch0_98mo85FKuPSusun', 'HAUTESKUNDE BATZORDEKO KIDEEN IZENDAPENA', 'NOMBRAMIENTOS DE MIEMBROS DE LA JUNTA ELECTORAL'],
  ['1yQ4RAE82Bt9bi670tjVcVltQPEQIu8hR', 'HAUTESKUNDEETARAKO DEIALDIA EGITEKO IRAGARKIA', 'CONVOCATORIA DE ELECCIONES'],
  ['1EXjsWXlQgSE0ILTxJ56y0W0MrnzsHjDq', 'KLUBEN BEHIN-BEHINEKO ERROLDA ETA HAIEN BOTO HAZTATUA', 'CENSO PROVISIONAL DE LOS CLUBES Y VOTO PONDERADO'],
  ['1BdQoY8GukJwpD-aIRm4y8WnAn9ng33KF', 'EGUTEGI ELEKTORALA', 'CALENDARIO ELECTORAL'],
  ['1Y2_iIPn0H34qetEN2D18fZiPu_SHErCa', 'KLUBEN BEHIN-BETIKO ERROLDA ETA HAIEN BOTO HAZTATUA', 'CENSO DEFINITIVO DE LOS CLUBES Y VOTO PONDERADO DE LOS MISMOS'],
  ['1k1z_waipmIS_Say3jNOvPGR90QeC8pAc', 'HAUTESKUNDE BATZORDEAK HAUTAGAI-ZERRENDA BEHIN-BEHINEKO ONARTZEA', 'ADMISIÓN PROVISIONAL DE CANDIDATURA DE JUNTA DIRECTIVA'],
  ['1nVcx9TDRaKB03ihU6ksmYBFZWkXZw6vh', 'HAUTESKUNDE BATZORDEAK HAUTAGAI-ZERRENDA BEHIN BETIKO ONARTZEA', 'ADMISIÓN DEFINITIVA DE CANDIDATURA DE JUNTA DIRECTIVA'],
  ['1DXS55TJgwJqBsG1Er-K18MHeu8MX3aCn', 'ZUZENDARITZA BATZORDERAKO HAUTAGAITZA BAKARRA', 'PROCLAMACIÓN CANDIDATURA ÚNICA'],
];
function electoral(L) {
  const reg = L === 'eu'
    ? ['Kirol erakundeen erregistroa', 'https://www.euskadi.eus/web01-apkirerr/eu/ac19aRegFedConWar/entidaddeportivaBuscador/maint?locale=eu']
    : ['Registro de entidades deportivas', 'https://www.euskadi.eus/ac19aRegFedConWar/entidaddeportivaBuscador/verficha/3/36'];
  return `<h2 class="year">2025</h2>
    <div class="list doc-list">${ELECTORAL.map(([id, eu, es]) => `
      <a class="card row doc-row" href="#" data-act="pdf" data-id="${id}" data-title="${esc(L === 'eu' ? eu : es)}">
        <span>📄 ${esc(L === 'eu' ? eu : es)}</span><span>›</span></a>`).join('')}
      <a class="card row doc-row" href="${reg[1]}" target="_blank" rel="noopener"><span>🏛️ ${reg[0]}</span><span>↗</span></a>
    </div>`;
}

// ---------- 6. Gipuzkoa Aquatics ----------
const LAST = 'QRevHJiuw3A';
const LAST_TXT = {
  eu: ['Badira jada 40 urte Izarraitz igeriketa taldea sortu zenetik, eta hori ospatzeko, Haritz, edot Txanpaña gisa ezagunagoa dena ekarri dugu gurera. 🤪',
    'Programari hasiera emateko, Txanpaña izenen ordearen jatorria zein denaren inguruan galdetu diogu Haritzi ⁇',
    'Ordu erdi bueltako hizketaldi honetan, Izarraitzen ibilbide osoaren errepaso bat egin dugu, hasieretatik hasi eta gaur egunera etorriaz. 🗒️',
    'Honez gainera, Haritzek berak, bere ametsa zein den komentatu digu; Urola Kostako 50 metroko igerileku bat sortzea! 🤞🏻🤩',
    'Beti gisan, Haritzi laguntzen eta saioa moderatzen Mikel Unanue izan dugu, Markel San José saioaren kontroletan egon den bitartean! 💙'],
  es: ['Ya han pasado 40 años desde que se fundó el club de natación Izarraitz y, para celebrarlo, hemos traído a Haritz, más conocido como Txanpaña. 🤪',
    'Para empezar el programa, le hemos preguntado a Haritz de dónde viene su apodo, Txanpaña ⁇',
    'En esta charla de alrededor de media hora, hemos repasado toda la trayectoria de Izarraitz, desde sus inicios hasta hoy. 🗒️',
    'Además, el propio Haritz nos ha contado cuál es su sueño: ¡crear una piscina de 50 metros en Urola Kosta! 🤞🏻🤩',
    'Como siempre, Mikel Unanue ha acompañado a Haritz y ha moderado el programa, mientras Markel San José estaba a los controles. 💙'],
};
const SEASONS = [
  ['SEASON 2', [['2x01', 'MIKEL SAMSÓ', 'LEvZev9GwtE'], ['2x02', 'MINDFULNESS', '1zYo9DnA-CE'], ['2x03', 'NAHIA & IÑIGO', 'PEN77tmBrUw'],
    ['2x04', 'INTERNAZIONALA', 'P3MFLFpKpgc'], ['2x05', 'PAUL LAGRANGE', 'OqzXg8EtYgw'], ['2x06', 'PAUL (Vol 2)', 'dpPO-LIUAfk']]],
  ['SEASON 1', [['1x01', 'SARRERA', 'Y0Owws1ETwk'], ['1x02', 'IÑIGO LLOPIS', '278YXqP0yyY'], ['1x03', 'TOLOSALDEA IKT', 'H9gOKuyVrw8'],
    ['1x04', 'NADA DE NADA', 'rEGtRwLS_G8'], ['1x05', 'JESUS APELLANIZ', 'lv5yCJ_jQTY'], ['1x06', 'LEIRE Y MAIDER', 'anXtDdDmiJo'],
    ['1x07', 'MIKEL ETA OLATZ', 'tf0zujs8ybk'], ['1x08', 'WATERPOLO', 'I8dmzEns0LI'], ['1x09', 'IGERILARIAK', 'cnC4xbNQZxU'],
    ['1x10', 'ALOÑAMENDI', 'BoyARF7L8R8'], ['1x11', 'ISAAC ETA ALEX', 'B_737gpG8tY'], ['1x12', 'JESUS APELLANIZ', 'zBSAY9BZsBQ'],
    ['1x13', 'NAROA & MARÍA', 'ssbh2xrKEeY'], ['1x14', 'NOELIA RAMAJO', 'lex4tEiWueo'], ['1x15', 'GUILLERMO IRAOLA', 'mFdL4yWQBtQ'],
    ['1x16', 'LAST DANCE', 'OtYL7za3Qmg']]],
];
/** Hueco de vídeo: no carga nada de YouTube hasta que se pulsa */
const video = (id, label, big, L) => `<button class="yt ${big ? 'big' : ''}" data-act="yt" data-id="${id}" aria-label="${esc(TXT.play[L])}: ${esc(label)}">
  <span class="yt-play">▶</span><span class="yt-label">${esc(label)}</span></button>`;
function aquatics(L) {
  return `<div class="platforms">
      <a class="platform" href="https://open.spotify.com/show/6DGe4IYWbYklpQ9e6nL1T4" target="_blank" rel="noopener"><img src="logo-spotify.png" alt="Spotify" width="40" height="40"><span>Spotify</span></a>
      <a class="platform" href="https://www.youtube.com/playlist?list=PL8uSnBYxYhU3PhKFRrKwTEk6v5rM61lqb" target="_blank" rel="noopener"><img src="logo-youtube.png" alt="YouTube" height="28"></a>
    </div>
    <section class="last-pub card">
      <h2>AZKEN ARGITALPENA<br><small>ÚLTIMA PUBLICACIÓN</small></h2>
      ${video(LAST, 'Gipuzkoa Aquatics', true, L)}
      <div class="prose">${LAST_TXT[L].map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    </section>
    ${SEASONS.map(([s, eps]) => `<section><h2 class="band">${s}</h2>
      <div class="ep-grid">${eps.map(([n, title, id]) => `<div class="ep"><p class="ep-n">${n}</p><p class="ep-t">${esc(title)}</p>${video(id, `${n} · ${title}`, false, L)}</div>`).join('')}</div>
    </section>`).join('')}`;
}

// ---------- 7. Protocolos y canal de denuncias ----------
function protocolos(L, hrefDenuncias) {
  return `${pdfBlock(DOCS.acoso, L, 'PROTOCOLO PARA LA PREVENCIÓN Y ACTUACIÓN FRENTE AL ACOSO SEXUAL Y AL ACOSO POR RAZÓN DE SEXO',
    { eu: 'Federazioan sexu-jazarpena eta sexuagatiko jazarpena prebenitzeko eta gertatuz gero nola jokatu azaltzen du: zer den jazarpena, nori jakinarazi eta prozedura.',
      es: 'Explica cómo prevenir el acoso sexual y por razón de sexo en la federación y cómo actuar si ocurre: qué es acoso, a quién comunicarlo y el procedimiento a seguir.' })}
    ${pdfBlock(DOCS.infancia, L, 'PROTOCOLO DE PROTECCIÓN DE LA INFANCIA Y ADOLESCENCIA',
    { eu: 'Adingabeak babesteko neurriak federazioaren jardueretan: jokabide-arauak, arriskuak antzematea eta kasuak jakinarazteko bidea.',
      es: 'Medidas para proteger a niñas, niños y adolescentes en las actividades de la federación: normas de conducta, detección de riesgos y cómo comunicar un caso.' })}
    <a class="btn big-btn" href="${hrefDenuncias}">${L === 'eu' ? 'SALAKETA KANALA' : 'CANAL DE DENUNCIAS'}</a>`;
}
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdMakMGxXfs5lryatkBGVIWQhqTAo3DnuLiOEcc2zgauvbynQ/viewform';
function denuncias(L) {
  return `<p class="fine">${L === 'eu' ? 'Inprimakia federazioaren Google Forms bidez kudeatzen da. Ez da ezer gordetzen aplikazio honetan.'
    : 'El formulario se gestiona con el Google Forms de la federación. No se guarda nada en esta app.'}</p>
    <div class="form-frame"><iframe src="${FORM}?embedded=true" title="${L === 'eu' ? 'Salaketa kanala' : 'Canal de denuncias'}" loading="lazy"></iframe></div>
    <a class="btn small secondary" href="${FORM}" target="_blank" rel="noopener">↗ ${TXT.open[L]}</a>`;
}

// ---------- 8. Contacto ----------
const CONTACT = [
  ['🤝', 'BABESLETZAK / SPONSORRAK / KOLABORAZIOAK...', 'PATROCINIOS / SPONSORS / COLABORACIONES...', 'sponsors@gif.eus'],
  ['🎥', 'GIPUZKOA AQUATICS BIDEO PODCASTA', 'VIDEO-PODCAST GIPUZKOA AQUATICS', 'podcast@gif.eus'],
  ['📲', 'SARE SOZIALEN DEPARTAMENTUA', 'DEPARTAMENTO DE REDES SOCIALES', 'rrss@gif.eus'],
  ['🔴', 'STREAMING', 'STREAMING', 'streaming@gif.eus'],
  ['👨🏻‍💻', 'WEBEKO SOPORTEA', 'SOPORTE DE LA WEB', 'webmaster@gif.eus'],
  ['💬', 'KOMUNIKAZIO DEPARTAMENTUA', 'DEPARTAMENTO DE COMUNICACIÓN', 'komunikazioa@gif.eus'],
  ['🏊🏻‍♂️', 'ZUZENDARITZA TEKNIKOA', 'DIRECCIÓN TÉCNICA', 'zuzendaritza.teknikoa@gif.eus'],
  ['🤽🏻‍♂️', 'UR POLOKO DEPARTAMENTUA', 'DEPARTAMENTO DE WATERPOLO', 'gifwaterpolo@gif.eus'],
  ['🏆', 'GIPUZKOA OPEN', 'GIPUZKOA OPEN', 'info@gif.eus'],
  ['🛟', 'SALBAMENDUA', 'SALVAMENTO', 'sos@gif.eus'],
];
function contacto(L) {
  return `<div class="contact-list">${CONTACT.map(([e, eu, es, m]) => {
      const mail = L2(m, L);
      return `<a class="card contact-row" href="mailto:${mail}"><span class="c-emoji">${e}</span><span><strong>${esc(L === 'eu' ? eu : es)}</strong><small>${esc(mail)}</small></span></a>`;
    }).join('')}</div>
    <section class="card contact-main">
      <p><strong>${L === 'eu' ? 'Gipuzkoako Igeriketa Federazioa' : 'Federación Gipuzkoana de Natación'}</strong><br>📍 Anoeta Pasealekua 5 (KIROL ETXEA), 20014, Donostia</p>
      <p>🕘 ${TXT.hours[L]}</p>
      <p>📧 <a href="mailto:info@gif.eus">info@gif.eus</a></p>
      <p>📞 <a href="tel:+34943469536">943 46 95 36</a> // <a href="tel:+34688689163">688 68 91 63</a></p>
      <a class="btn small secondary" href="https://www.google.com/maps/search/?api=1&query=43.301858,-1.972756" target="_blank" rel="noopener">🗺️ ${TXT.how[L]}</a>
    </section>`;
}

/** Contenido fijo de cada pantalla (id de routes.js) */
export function richContent(id, L, ctx = {}) {
  switch (id) {
    case 'asamblea': return asamblea(L);
    case 'junta': return junta(L);
    case 'clubes': return clubes(L);
    case 'estatutos': return estatutos(L);
    case 'electoral': return electoral(L);
    case 'aquatics': return aquatics(L);
    case 'protocolos': return protocolos(L, ctx.hrefDenuncias || '#');
    case 'denuncias': return denuncias(L);
    case 'contacto': return contacto(L);
    default: return '';
  }
}
