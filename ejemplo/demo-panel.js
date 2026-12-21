// Panel del ejemplo: elegir rol e idioma; entra solo con una cuenta inventada.
const ROLES = [
  ['usuario', 'Persona usuaria'], ['club', 'Club'], ['tecnico', 'Personal técnico'], ['directivo', 'Directivo/a'],
  ['juez', 'Estamento arbitral'], ['ctgn', 'Deportista CTGN'], ['tecnicoCTGN', 'Técnico/a CTGN'], ['externo', 'Entidad externa'],
  ['personal', 'Personal GIF'], ['presidente,directivo', 'Presidente/a'], ['admin', 'Administrador/a'], ['ctgn,juez', 'CTGN + juez/a (varios roles)'],
];
const ls = { get: (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const rol = ls.get('gif-demo-rol', 'admin'); const lang = ls.get('gif-lang', 'es'); ls.set('gif-lang', lang);
const css = document.createElement('style');
css.textContent = `#dp{position:fixed;right:10px;bottom:10px;z-index:99999;font:13px/1.3 system-ui,sans-serif;background:#0b2f5b;color:#fff;border-radius:14px;box-shadow:0 6px 24px #0005;padding:8px 10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 20px)}
#dp select{font:inherit;border-radius:8px;border:0;padding:5px 6px;max-width:190px}#dp b{color:#3cbcb4}#dp.min>:not(button){display:none}#dp button{background:none;border:0;color:#fff;font-size:15px;cursor:pointer}`;
document.head.appendChild(css);
const p = document.createElement('div'); p.id = 'dp';
p.innerHTML = `<b>EJEMPLO</b><span>Ver como</span><select id="dp-r">${ROLES.map(([v, l]) => `<option value="${v}"${v === rol ? ' selected' : ''}>${l}</option>`).join('')}</select>
<select id="dp-l"><option value="es"${lang === 'es' ? ' selected' : ''}>Castellano</option><option value="eu"${lang === 'eu' ? ' selected' : ''}>Euskara</option></select><button id="dp-m" title="Ocultar">▾</button>`;
const put = () => document.body.appendChild(p);
document.body ? put() : addEventListener('DOMContentLoaded', put);
p.querySelector('#dp-r').onchange = (e) => { ls.set('gif-demo-rol', e.target.value); location.hash = ''; location.reload(); };
p.querySelector('#dp-l').onchange = (e) => { ls.set('gif-lang', e.target.value); location.reload(); };
p.querySelector('#dp-m').onclick = () => { p.classList.toggle('min'); p.querySelector('#dp-m').textContent = p.classList.contains('min') ? '▴' : '▾'; };
// entrada automática con una cuenta inventada
const until = (sel, t = 15000) => new Promise((res, rej) => { const t0 = Date.now(); (function f() { const el = document.querySelector(sel); if (el) return res(el); if (Date.now() - t0 > t) return rej(); setTimeout(f, 80); })(); });
(async () => {
  try {
    (await until('[data-act=google]')).click();
    const f = await until('#onboard-form');
    f.querySelector('[name=nombre]').value = 'Nerea'; f.querySelector('[name=apellidos]').value = 'Ejemplo Ejemplo';
    const tel = f.querySelector('[name=telefono]'); if (tel) tel.value = '600 000 000';
    f.querySelectorAll('[name=c1],[name=c2]').forEach((c) => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
    f.querySelector('button.btn').click();
    setTimeout(() => { try { globalThis.__gifDemoCTGN?.(140, 'demo'); } catch {} }, 600);
  } catch {}
})();
