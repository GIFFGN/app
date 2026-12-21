// =====================================================================
//  v17 · CUADRO DE MENSAJE ÚNICO (solicitudes, respuestas y presidencia)
//  Texto escrito o dictado · audio grabado (máx. 3 min) · fotos (cámara o
//  galería) · vídeo (máx. 1 min, baja resolución) · documentos PDF, Word,
//  Excel y PowerPoint · máx. 20 MB por archivo.
// =====================================================================
import { X, tx, esc } from './ext-common.js';
import { prepareFile, fileIcon } from './gestiones.js';

export const ACCEPT_MSG = 'image/*,video/*,audio/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pps,.ppsx,.odt,.ods,.odp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation';
const MAX = 20 * 1024 * 1024;

/** composer(id, { label, rows, opcional }) → { html, bind(root) → { text, files, reset } } */
export function composer(id, opts = {}) {
  const D = { files: [] }; let rec = null; let timer = null;
  const label = opts.label || (opts.opcional ? tx('Testua (aukerakoa)', 'Texto (opcional)') : tx('Mezua', 'Mensaje'));
  const html = `<label>${esc(label)}<textarea id="${id}-t" rows="${opts.rows || 5}" maxlength="8000" placeholder="${tx('Idatzi hemen…', 'Escribe aquí…')}"></textarea></label>
    <div class="tools4">
      <button type="button" class="tool" id="${id}-dic">🎙️ <span>${tx('Diktatu', 'Dictar')}</span></button>
      <button type="button" class="tool" id="${id}-aud">🎧 <span>${tx('Audioa (3 min)', 'Audio (3 min)')}</span></button>
      <label class="tool">📷 <span>${tx('Kamera', 'Cámara')}</span><input type="file" id="${id}-cam" accept="image/*,video/*" capture="environment" hidden></label>
      <label class="tool">📎 <span>${tx('Fitxategiak', 'Archivos')}</span><input type="file" id="${id}-f" accept="${ACCEPT_MSG}" multiple hidden></label></div>
    <p class="fine">${tx('Argazkiak, bideoak (gehienez minutu 1), audioak (3 min) eta PDF, Word, Excel edo PowerPoint dokumentuak. 20 MB gehienez fitxategiko.', 'Fotos, vídeos (máx. 1 minuto), audios (3 min) y documentos PDF, Word, Excel o PowerPoint. Máximo 20 MB por archivo.')}</p>
    <div class="att-list" id="${id}-l"></div>`;
  const bind = (root) => {
    const ta = root.querySelector(`#${id}-t`);
    const draw = () => { root.querySelector(`#${id}-l`).innerHTML = D.files.map((f, i) => `<span class="att">${fileIcon(f.type)} ${esc(f.name.slice(0, 26))} <button type="button" data-rm="${i}" aria-label="✕">✕</button></span>`).join('');
      root.querySelectorAll(`#${id}-l [data-rm]`).forEach((b) => { b.onclick = () => { D.files.splice(+b.dataset.rm, 1); draw(); }; }); };
    const add = async (e) => {
      for (const f of e.target.files) {
        try {
          if (f.type.startsWith('image/') || f.type.startsWith('video/')) D.files.push(await prepareFile(f));
          else if (f.size > MAX) throw new Error(tx('Fitxategia handiegia da (20 MB gehienez).', 'El archivo es demasiado grande (máx. 20 MB).'));
          else D.files.push(f);
        } catch (err) { X.C.toast(err.message, 'error'); }
      }
      e.target.value = ''; draw();
    };
    root.querySelector(`#${id}-f`).onchange = add; root.querySelector(`#${id}-cam`).onchange = add;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const dic = root.querySelector(`#${id}-dic`);
    if (!SR) dic.hidden = true;
    else dic.onclick = () => { const r = new SR(); r.lang = X.C.S.lang === 'es' ? 'es-ES' : 'eu-ES'; r.interimResults = false;
      r.onresult = (e) => { ta.value += (ta.value ? ' ' : '') + e.results[0][0].transcript; ta.dispatchEvent(new Event('input')); }; r.start(); X.C.toast(tx('Hitz egin…', 'Habla…')); };
    const ab = root.querySelector(`#${id}-aud`);
    ab.onclick = async () => {
      if (rec) { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = []; rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => { clearInterval(timer); stream.getTracks().forEach((t) => t.stop()); const type = rec.mimeType || 'audio/webm';
          D.files.push(new File(chunks, `audio-${Date.now()}.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type })); rec = null; ab.classList.remove('rec'); ab.querySelector('span').textContent = tx('Audioa (3 min)', 'Audio (3 min)'); draw(); };
        rec.start(); let s = 0; ab.classList.add('rec');
        timer = setInterval(() => { s++; ab.querySelector('span').textContent = `⏹ ${s}s`; if (s >= 180) rec?.stop(); }, 1000);
      } catch (e) { X.C.toast(e.message || 'audio', 'error'); }
    };
    if (opts.inicial) { ta.value = opts.inicial; }
    return { text: () => ta.value.trim(), files: () => D.files, reset: () => { ta.value = ''; D.files = []; draw(); }, textarea: ta };
  };
  return { html, bind };
}
