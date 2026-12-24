// =====================================================================
//  v23 · REDES SOCIALES (ítem 91) — BASE
//  Quién: personal GIF, administrador/a y la casilla «Comunicación y redes».
//  Hoy: posts de la semana con los datos del calendario, imagen PROVISIONAL
//  (1080×1080, colores GIF) para descargar y texto bilingüe para copiar.
//  Pendiente (cuando llegue el material): plantillas SVG de la federación,
//  textos con IA (Gemini) con vuestro estilo, mejores marcas y convocatorias.
//  La app no publica en las redes: se descarga la imagen y se copia el texto.
// =====================================================================
import { X, tx, esc, back, loading, notice, dmy, isoDay, addDays, compsCalendario, toastErr } from './ext-common.js';

const C = () => X.C;
const puede = () => C().isStaff() || C().perm('redes');
const lunes = (iso) => { const d = new Date(iso + 'T12:00:00'); const k = (d.getDay() + 6) % 7; return addDays(iso, -k); };
const DIAS = { eu: ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'], es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] };
const dia = (iso, l) => DIAS[l][new Date(iso + 'T12:00:00').getDay()];

export async function viewRedes(view, alive) {
  const c = C();
  if (!c.S.user || !puede()) { view.innerHTML = notice('🔒 ' + c.t('noAccess')); return; }
  const st = (c.S.redes ||= { semana: lunes(isoDay()) });
  view.innerHTML = loading();
  const comps = await compsCalendario(); if (!alive()) return;
  const fin = addDays(st.semana, 6);
  const sem = comps.filter((x) => x.inicio <= fin && (x.fin || x.inicio) >= st.semana);
  const texto = (x) => {
    const f = (l) => (x.inicio === x.fin ? `${dia(x.inicio, l)} ${dmy(x.inicio)}` : `${dmy(x.inicio)} – ${dmy(x.fin)}`);
    return `🏊 ${x.nombre}\n📅 ${f('eu')}\n\n🏊 ${x.nombre_es || x.nombre}\n📅 ${f('es')}\n\n#Igeriketa #Natación #GIFFGN`;
  };
  view.innerHTML = back(c.href('intranet', c.S.lang, 'g/comunicar')) + `<h1>📱 ${tx('Sare sozialak', 'Redes sociales')}</h1>
    ${notice(tx('Behin-behineko bertsioa: irudia eta testua txantiloi sinple batekin egiten dira. Zuen SVG txantiloiak eta adibide-testuak iristen direnean, zuen diseinua eta estiloa (Gemini AA) erabiliko dira.', 'Versión provisional: la imagen y el texto salen de una plantilla sencilla. Cuando lleguen vuestras plantillas SVG y los textos de ejemplo, se usarán vuestro diseño y vuestro estilo (IA Gemini).'))}
    <div class="cal-nav"><button class="link" id="w-p" aria-label="‹">‹</button><b>${tx('Astea', 'Semana')} ${dmy(st.semana)} – ${dmy(fin)}</b><button class="link" id="w-n" aria-label="›">›</button></div>
    ${sem.length ? sem.map((x, i) => `<article class="card post-card"><canvas width="1080" height="1080" data-cv="${i}" class="post-cv" role="img" aria-label="${esc(x.nombre)}"></canvas>
      <label>${tx('Testua (euskara lehenik)', 'Texto (euskera primero)')}<textarea rows="7" data-tx="${i}">${esc(texto(x))}</textarea></label>
      <div class="two"><button class="btn" data-dl="${i}">⬇ ${tx('Irudia deskargatu', 'Descargar imagen')}</button><button class="btn secondary" data-cp="${i}">📋 ${tx('Testua kopiatu', 'Copiar texto')}</button></div></article>`).join('')
      : `<p class="muted">${tx('Aste honetan ez dago txapelketarik egutegian.', 'No hay competiciones en el calendario esta semana.')}</p>`}`;
  const mv = (k) => { st.semana = addDays(st.semana, 7 * k); viewRedes(view, alive); };
  view.querySelector('#w-p').onclick = () => mv(-1); view.querySelector('#w-n').onclick = () => mv(1);
  sem.forEach((x, i) => dibujar(view.querySelector(`[data-cv="${i}"]`), x));
  view.querySelectorAll('[data-dl]').forEach((b) => { b.onclick = () => { const cv = view.querySelector(`[data-cv="${b.dataset.dl}"]`);
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `post-${sem[+b.dataset.dl].inicio}.png`; document.body.appendChild(a); a.click(); a.remove(); }; });
  view.querySelectorAll('[data-cp]').forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(view.querySelector(`[data-tx="${b.dataset.cp}"]`).value); c.toast(tx('Kopiatuta', 'Copiado'), 'ok'); } catch (err) { toastErr(err); } }; });
}

/** Imagen provisional 1080×1080 con los colores de la GIF (se sustituirá por las plantillas SVG) */
function dibujar(cv, x) {
  const g = cv.getContext('2d'); const W = 1080;
  const bg = g.createLinearGradient(0, 0, W, W); bg.addColorStop(0, '#0b2f5b'); bg.addColorStop(1, '#0a5f9a'); g.fillStyle = bg; g.fillRect(0, 0, W, W);
  g.fillStyle = '#3cbcb4'; g.fillRect(80, 150, 120, 10);
  g.fillStyle = '#3cbcb4'; g.font = 'bold 36px system-ui, sans-serif'; g.fillText('IGERIKETA · NATACIÓN', 80, 120);
  const wrapT = (t, y, size, color, maxW = 920) => { g.fillStyle = color; g.font = `bold ${size}px system-ui, sans-serif`; const w = String(t).split(' '); let line = ''; for (const p of w) { const tst = line ? line + ' ' + p : p; if (g.measureText(tst).width > maxW && line) { g.fillText(line, 80, y); y += size * 1.18; line = p; } else line = tst; } g.fillText(line, 80, y); return y + size * 1.18; };
  let y = wrapT(x.nombre, 300, 78, '#ffffff');
  y = wrapT(x.nombre_es || '', y + 10, 50, 'rgba(255,255,255,.82)');
  g.fillStyle = '#ffffff'; g.font = 'bold 56px system-ui, sans-serif'; g.fillText(x.inicio === x.fin ? dmy(x.inicio) : `${dmy(x.inicio)} – ${dmy(x.fin)}`, 80, 900);
  g.fillStyle = '#3cbcb4'; g.font = 'bold 40px system-ui, sans-serif'; g.fillText('GIF-FGN', 80, 990);
  const img = new Image(); img.onload = () => { const hh = 120; g.drawImage(img, W - 80 - hh * img.width / img.height, 900, hh * img.width / img.height, hh); }; img.src = 'logo-g.png';
}
