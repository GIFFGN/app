// =====================================================================
//  v26 · Datos de PRUEBA de Competiciones (solo modo prueba).
//  Todos los nombres, clubes y tiempos son INVENTADOS.
// =====================================================================
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function demoLehiaketak() {
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const NF = ['Ane', 'Maialen', 'Irati', 'Nahia', 'Leire', 'June', 'Uxue', 'Laia', 'Garazi', 'Haizea', 'Paula', 'Elene', 'Amaia', 'Izaro'];
  const NM = ['Jon', 'Unai', 'Iker', 'Aitor', 'Mikel', 'Ander', 'Oier', 'Xabier', 'Eneko', 'Julen', 'Hugo', 'Beñat', 'Asier', 'Ibai'];
  const AP = ['Agirre', 'Etxeberria', 'Lasa', 'Zubia', 'Arana', 'Goñi', 'Urrutia', 'Iturbe', 'Ugarte', 'Olano', 'Alberdi', 'Sarasola', 'Insausti', 'Azpiroz'];
  const CL = { ITS: ['Itsasoa IK (adibidea)', 0], URU: ['Ur Urdina KE (adibidea)', 0], MEN: ['Mendi Igeri (adibidea)', 0], OLA: ['Olatu IE (adibidea)', 0] };
  const codes = Object.keys(CL); const nad = {}; const sw = [];
  for (let i = 0; i < 32; i++) { const f = i % 2 === 0; const nom = (f ? NF : NM)[Math.floor(rnd() * 14)]; const ap = `${AP[Math.floor(rnd() * 14)]} ${AP[Math.floor(rnd() * 14)]}`; const yob = 2008 + Math.floor(rnd() * 6); const k = `${slug(ap)}_${slug(nom)}_${yob}`; if (nad[k]) continue; const code = codes[i % 4]; nad[k] = [nom, ap, yob, code, []]; CL[code][1]++; sw.push({ k, sx: f ? 'F' : 'M' }); }
  const BASE = { L100: 52, E50: 26.5, B100: 61, M50: 24, X200: 128 };
  const EV = [['F', 100, 'L'], ['M', 100, 'L'], ['F', 50, 'E'], ['M', 50, 'E'], ['F', 100, 'B'], ['M', 100, 'B'], ['F', 200, 'X'], ['M', 200, 'X']];
  const hoy = new Date(); const past = new Date(Date.now() - 12 * 864e5);
  const build = (cid, fecha, done, mejora) => {
    const pruebas = []; const docs = [];
    EV.forEach(([sx, d, s], i) => {
      const base = BASE[s + d] * (sx === 'F' ? 1.1 : 1); const pid = String(i + 1);
      const ent = sw.filter((x) => x.sx === sx).map((x) => ({ k: x.k, t: +(base * (1.12 + rnd() * 0.3)).toFixed(2) })).sort((a, b) => b.t - a.t);
      const heats = [ent.slice(0, 8), ent.slice(8)].filter((h) => h.length).map((h) => [...h].sort((a, b) => a.t - b.t).map((x, j) => ({ k: x.k, l: [4, 5, 3, 6, 2, 7, 1, 8][j] })));
      const st = i < done ? 'res' : i === done ? 'live' : 'pend';
      const res = [];
      heats.forEach((h, hi) => { if (st === 'res' || (st === 'live' && hi === 0)) h.forEach((x) => { const e = ent.find((y) => y.k === x.k); const t = +(e.t * (mejora - rnd() * 0.04)).toFixed(2); const legs = (d / 50) * (d === 50 ? 2 : 1); const sp = []; let acc = 0; for (let q = 0; q < legs; q++) { acc += t / legs * (q === 0 ? 0.94 : 1 + 0.06 / Math.max(1, legs - 1)); sp.push(+Math.min(acc, t).toFixed(2)); } sp[sp.length - 1] = t; res.push({ k: x.k, t, sp, pts: Math.round(1000 * Math.pow(base / 1.0 / t, 3) * 0.7), h: hi + 1, l: x.l, st: '', q: '' }); }); });
      ent.forEach((x) => { if (!nad[x.k][4].includes(cid + '|' + pid)) nad[x.k][4].push(cid + '|' + pid); });
      pruebas.push({ id: pid, n: i + 1, sx, d, rc: 1, s, ses: 1, ord: i, hora: `${9 + Math.floor(i / 3)}:${pad((i % 3) * 20)}`, fin: false, nh: heats.length, ne: ent.length, est: st });
      docs.push({ id: pid, ent, heats: heats.map((c) => ({ c })), res, est: st, ag: [{ min: -1, max: 14, n: '14 urte eta gazteagoak' }, { min: 15, max: -1, n: '15 urte eta zaharragoak' }] });
    });
    return { pruebas, docs };
  };
  const a = build('cdemo1', iso(past), 8, 1.0);
  const b = build('cdemo2', iso(hoy), 3, 0.985);
  const nadFor = (cid) => Object.fromEntries(Object.entries(nad).map(([k, n]) => [k, [n[0], n[1], n[2], n[3], n[4].filter((x) => x.startsWith(cid + '|')).map((x) => x.split('|')[1]).join(',')]]));
  const lehNad = Object.entries(nad).map(([k, n]) => ({ id: k, c: n[4], n: `${n[0]} ${n[1]}`, cl: CL[n[3]][0], y: n[2] }));
  // v27: deportistas CTGN de prueba vinculados con dos nadadoras/es de los datos inventados
  const kk = Object.keys(nad).slice(0, 2);
  const ctgnLk = kk.map((k, i) => ({ id: 'lk' + i, nombre: `${nad[k][0]} ${nad[k][1]}`, sexo: sw.find((x) => x.k === k)?.sx || 'F', club: CL[nad[k][3]][0], activo: true, nadK: k, nadNom: `${nad[k][0]} ${nad[k][1]}` }));
  const bienLk = ctgnLk.flatMap((x, i) => [iso(past), iso(hoy)].map((d, j) => ({ id: `${x.id}_${d}_1`, uid: x.id, dia: d, tipo: 'competicion', pre: { c: 3, a: 2 + ((i + j) % 4) }, post: { c: 3, a: 4 } })));
  const objLk = [{ id: 'ob1', uid: 'lk0', k: kk[0], nom: ctgnLk[0].nombre, d: 100, s: 'L', ev: '100L', pool: 25, t: 60, titulo: 'Mínima de ejemplo', por: 'x', porNom: 'Koldo A.', logrado: null }];
  const notaLk = [{ id: `lk0_cdemo1_1_${kk[0]}`, uid: 'lk0', comp: 'cdemo1', compNom: 'Copa de Navidad · ejemplo', fecha: iso(past), p: '1', pNom: '1. Femenino, 100 m libre', k: kk[0], nom: ctgnLk[0].nombre, autorNom: ctgnLk[0].nombre, t: 63.2, f: 4, tags: ['Buena salida', 'Mal viraje'], txt: 'Bien hasta el 50; en el viraje he perdido mucho.', comparte: true, resp: [] }];
  return {
    _ctgnLk: ctgnLk, ctgnObjetivos: objLk, misNotas: notaLk, _bienLk: bienLk,
    lehiaketak: [
      { id: 'cdemo2', nombre_eu: 'Neguko Liga · adibidea (zuzenean)', nombre_es: 'Liga de Invierno · ejemplo (en directo)', fecha: iso(hoy), fechaFin: iso(hoy), piscina: 25, lugar: 'Donostia', carpeta: 'Adibidea', lectura: true, pub: true, sesiones: [{ n: 1, fecha: iso(hoy), hora: '09:30' }], pruebas: b.pruebas, ahora: { pid: '4', h: 1, ts: Date.now() }, actualizado: Date.now() },
      { id: 'cdemo1', nombre_eu: 'Gabon Kopa · adibidea', nombre_es: 'Copa de Navidad · ejemplo', fecha: iso(past), fechaFin: iso(past), piscina: 25, lugar: 'Eibar', carpeta: '', lectura: false, pub: true, sesiones: [{ n: 1, fecha: iso(past), hora: '16:00' }], pruebas: a.pruebas, actualizado: Date.now() - 864e5 },
    ],
    'lehiaketak/cdemo1/datos': [{ id: 'idx', nad: nadFor('cdemo1'), clubs: CL }],
    'lehiaketak/cdemo2/datos': [{ id: 'idx', nad: nadFor('cdemo2'), clubs: CL }],
    'lehiaketak/cdemo1/pruebak': a.docs,
    'lehiaketak/cdemo2/pruebak': b.docs,
    lehNad,
  };
}
