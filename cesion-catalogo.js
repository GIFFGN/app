// =====================================================================
//  CATÁLOGO DE MATERIAL CEDIBLE (lista enviada por la federación)
//  q = unidades que tiene la federación · neto/rep = importes provisionales (0)
//  Para cambiar algo: edita esta lista y súbela a GitHub.
// =====================================================================
export const GRUPOS = {
  crono: { eu: 'Kronometraia', es: 'Cronometraje' },
  salidas: { eu: 'Irteerak', es: 'Salidas' },
  secretaria: { eu: 'Idazkaritza', es: 'Secretaría' },
  led: { eu: 'LED pantaila', es: 'Pantalla LED' },
  luz: { eu: 'Argiztapena eta efektuak', es: 'Iluminación y efectos' },
};
export const CATALOGO = [
  { g: 'crono', id: 'tp-st', q: 10, es: 'Touchpad 190×90 SWISS TIMING', eu: 'Touchpad 190×90 SWISS TIMING' },
  { g: 'crono', id: 'tp-om', q: 10, es: 'Touchpad 190×90 OMEGA', eu: 'Touchpad 190×90 OMEGA' },
  { g: 'crono', id: 'tp-ru', q: 10, es: 'Touchpad 190×90 RUFUS', eu: 'Touchpad 190×90 RUFUS' },
  { g: 'crono', id: 'carro-rojo', q: 1, es: 'Carro rojo de transporte (10 placas SWISS TIMING)', eu: 'Garraio-orga gorria (SWISS TIMING 10 plaka)' },
  { g: 'crono', id: 'carro-azul', q: 2, es: 'Carro azul de transporte (5 placas)', eu: 'Garraio-orga urdina (5 plaka)' },
  { g: 'crono', id: 'fc-rufus', q: 2, es: 'Flight case para placas RUFUS (5 placas)', eu: 'RUFUS plaketarako flight case-a (5 plaka)' },
  { g: 'crono', id: 'arneses', q: 2, es: 'Juego de arneses completo (calles 0-9 + 1 repuesto)', eu: 'Arnes-joko osoa (0-9 kaleak + ordezko 1)' },
  { g: 'crono', id: 'fc-arneses', q: 1, es: 'Flight case azul para arneses y peras', eu: 'Arnes eta udareetarako flight case urdina' },
  { g: 'crono', id: 'mal-arneses', q: 1, es: 'Maletín para arneses y peras', eu: 'Arnes eta udareetarako maletatxoa' },
  { g: 'crono', id: 'pul-ru', q: 10, es: 'Pulsador RUFUS', eu: 'RUFUS sakagailua' },
  { g: 'crono', id: 'pul-om', q: 25, es: 'Pulsador OMEGA o SWISS TIMING', eu: 'OMEGA edo SWISS TIMING sakagailua' },
  { g: 'crono', id: 'cable0', q: 1, es: 'Cable de arneses 0 metros', eu: 'Arnes-kablea 0 metro' },
  { g: 'crono', id: 'bobina75', q: 3, es: 'Bobina de cable de arneses 75 metros', eu: 'Arnes-kable bobina 75 metro' },
  { g: 'crono', id: 'quantum', q: 1, es: 'Quantum Primary System con su caja de transporte', eu: 'Quantum Primary System, garraio-kutxarekin' },
  { g: 'salidas', id: 'ss3', q: 1, es: 'Start System III', eu: 'Start System III' },
  { g: 'salidas', id: 'ss4', q: 1, es: 'Start System IV', eu: 'Start System IV' },
  { g: 'salidas', id: 'mic3', q: 2, es: 'Micrófono de salidas Start System III', eu: 'Start System III irteeretako mikrofonoa' },
  { g: 'salidas', id: 'mic4', q: 1, es: 'Micrófono de salidas Start System IV', eu: 'Start System IV irteeretako mikrofonoa' },
  { g: 'salidas', id: 'altav', q: 2, es: 'Set de altavoces para sistema de salidas con cableado', eu: 'Irteera-sistemarako bozgorailu-multzoa, kableekin' },
  { g: 'salidas', id: 'tacos', q: 8, es: 'Taco de salida', eu: 'Irteera-takoa' },
  { g: 'secretaria', id: 'secretaria', q: 1, es: 'Pack de material de secretaría', eu: 'Idazkaritzako material-sorta',
    d: { es: 'Impresora · tinta de impresora de repuesto · folios A4 · cable de conexión al ordenador', eu: 'Inprimagailua · ordezko tinta · A4 orriak · ordenagailurako konexio-kablea' } },
  { g: 'led', id: 'led', q: 1, es: 'Pantalla LED P3,9 mm, alta luminosidad, apta para exterior', eu: 'LED pantaila P3,9 mm, distira handikoa, kanpoan erabiltzeko modukoa',
    d: { es: '4,5 m de ancho × 2,5 m de alto · estructura truss de 6 m (3 × 2 m) para colgarla · dos grúas elevadoras (altura máx. 5,30 m) · controladora Novastar TB30',
      eu: '4,5 m zabal × 2,5 m garai · zintzilikatzeko 6 m-ko truss egitura (3 × 2 m) · bi garabi jasotzaile (gehienez 5,30 m) · Novastar TB30 kontroladorea' } },
  { g: 'luz', id: 'beam', q: 2, es: 'BEAM 300 W', eu: 'BEAM 300 W' },
  { g: 'luz', id: 'bee', q: 2, es: 'Bee eye 19×40 W', eu: 'Bee eye 19×40 W' },
  { g: 'luz', id: 'chispa', q: 2, es: 'Máquina de chispa fría', eu: 'Txinparta hotzeko makina' },
  { g: 'luz', id: 'strobe', q: 4, es: 'Sonic strobe', eu: 'Sonic strobe' },
  { g: 'luz', id: 'dmx', q: 1, es: 'Mesa DMX de 16 canales', eu: '16 kanaleko DMX mahaia' },
].map((c) => ({ neto: 0, rep: 0, ...c }));
// v27.18: puestos de personal que se pueden pedir (por día). 'aux' solo para solicitudes antiguas.
export const PUESTOS = [
  { id: 'arb', eu: 'Epaileak', es: 'Árbitros/as · jueces' },
  { id: 'kro', eu: 'Kronometratzaileak', es: 'Cronometradores/as' },
  { id: 'krm', eu: 'Kronometraje manuala', es: 'Cronometraje manual' },
  { id: 'plk', eu: 'Ukipen-plakak eta teknikaria', es: 'Placas de contacto con técnico/a' },
  { id: 'kre', eu: 'Kronometraje elektronikoa pultsadore sekundarioekin', es: 'Cronometraje electrónico con pulsadores secundarios' },
  { id: 'spl', eu: 'Plaken euskarri elektronikoa', es: 'Soporte electrónico de placas' },
];
const PUESTO_VIEJO = { aux: { id: 'aux', eu: 'Laguntzaileak', es: 'Auxiliares' } };
export const puestoDe = (k) => PUESTOS.find((x) => x.id === k) || PUESTO_VIEJO[k];
/** Lista de [puesto, cantidad] de un día de personal */
export const persDia = (d) => [...PUESTOS, PUESTO_VIEJO.aux].filter((x) => (d?.[x.id] || 0) > 0).map((x) => [x, d[x.id]]);
export const POOL_ID = 'pool-personal';   // doc de cesionOcupacion con el total de árbitros/as (items['p-arb'])
export const byId = (id) => CATALOGO.find((c) => c.id === id) || { id, es: id, eu: id, q: 0, neto: 0, rep: 0 };

// ---------- Texto del contrato (euskera | castellano) ----------
export const FED = { nombre: 'Gipuzkoako Igeriketa Federazioa – Federación Gipuzkoana de Natación (GIF-FGN)', cif: 'G20152468', presidente: 'Mikel Samsó', ciudad: 'Donostia / San Sebastián' };
export function clausulas(c) {
  const f = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');
  const plazo = c.condiciones?.plazo || 30;
  const L = [
    ['1. Xedea', 'Gipuzkoako Igeriketa Federazioak I. eranskinean zerrendatutako materiala erabiltzeko eskubidea lagatzen dio lagapen-hartzaileari, aldi baterako eta adierazitako ekitaldirako bakarrik.',
      '1. Objeto', 'La Federación Gipuzkoana de Natación cede temporalmente al cesionario el uso del material relacionado en el Anexo I, exclusivamente para el evento indicado.'],
    ['2. Iraupena', `Materiala ematen den egunetik (${f(c.entrega)}) itzultzen den arte, gehienez ere ${f(c.devolucion)} arte.`,
      '2. Duración', `Desde la entrega del material (${f(c.entrega)}) hasta su devolución, como máximo el ${f(c.devolucion)}.`],
    ['3. Doakotasuna eta proforma faktura', `Lagapena doakoa da. Bere balioa ${c.proforma?.numero || '—'} zenbakiko proforma fakturan jasotzen da, kontabilitate-ondorioetarako bakarrik; ez du ordaintzeko betebeharrik sortzen.`,
      '3. Gratuidad y factura proforma', `La cesión es gratuita. Su valor se refleja en la factura proforma nº ${c.proforma?.numero || '—'}, emitida solo a efectos contables, que no genera obligación de pago.`],
    ['4. Barne hartzen ez diren zerbitzuak', 'Kontratu honek ez ditu barne hartzen garraioa, muntatzea eta desmuntatzea, ezta langile teknikoak ere; eskatuz gero, aparte aurrekontatu eta fakturatuko dira.',
      '4. Servicios no incluidos', 'Este contrato no incluye el transporte, el montaje y desmontaje ni el personal técnico, que, si se solicitan, se presupuestan y facturan aparte.'],
    ['5. Ematea eta jasotzea', 'Materiala egoera onean eta ondo funtzionatzen ematen da, eta hala jasoko da bi aldeek sinatutako entrega-aktan.',
      '5. Entrega y recepción', 'El material se entrega en buen estado y funcionamiento, lo que se hará constar en el acta de entrega firmada por ambas partes.'],
    ['6. Erabilera eta zaintza', 'Lagapen-hartzaileak arretaz erabiliko du materiala, bere xederako eta federazioaren jarraibideen arabera; ez dio hirugarrenei lagako, eta bera izango da zaintzaren arduradun ematen denetik itzultzen den arte.',
      '6. Uso y custodia', 'El cesionario utilizará el material con diligencia, conforme a su destino y a las instrucciones de la federación; no lo cederá a terceros y será responsable de su custodia desde la entrega hasta la devolución.'],
    ['7. Erantzukizuna', `Lagapen-hartzailea arduratuko da lagapenean materialak izan ditzakeen kalteez, galerez edo lapurretez, ohiko higadura izan ezik. Konpondu edo I. eranskineko ordezte-balioa ordaindu beharko du ${plazo} eguneko epean.`,
      '7. Responsabilidad', `El cesionario responde de los daños, la pérdida o la sustracción del material durante la cesión, salvo el desgaste normal. Deberá repararlo o abonar el valor de reposición del Anexo I en el plazo de ${plazo} días.`],
    ...(c.condiciones?.seguro !== false ? [['8. Asegurua', 'Lagapen-hartzaileak adierazten du ekitaldia estaltzen duen erantzukizun zibileko asegurua duela.',
      '8. Seguro', 'El cesionario declara disponer de un seguro de responsabilidad civil que cubre el evento.']] : []),
    ['9. Itzultzea', 'Materiala adierazitako egunean itzuliko da, garbi eta jaso zen egoera berean; hala jasoko da itzultze-aktan.',
      '9. Devolución', 'El material se devolverá en la fecha indicada, limpio y en el mismo estado en que se recibió, lo que se hará constar en el acta de devolución.'],
    ['10. Suntsiaraztea', 'Klausularen bat betetzen ez bada, federazioak kontratua suntsiarazi eta materiala berehala berreskuratu ahal izango du.',
      '10. Resolución', 'El incumplimiento de cualquiera de las cláusulas permitirá a la federación resolver el contrato y recuperar el material de inmediato.'],
    ['11. Datuen babesa', 'Datu pertsonalak federazioak tratatzen ditu lagapen hau kudeatzeko, DBEO eta DBLOren arabera. Eskubideak info@gif.eus helbidean erabil daitezke.',
      '11. Protección de datos', 'Los datos personales los trata la federación para gestionar esta cesión, conforme al RGPD y la LOPDGDD. Los derechos pueden ejercerse en info@gif.eus.'],
    ['12. Legeria eta jurisdikzioa', 'Kontratu hau Espainiako legeriaren menpe dago. Edozein gatazkatarako, aldeek Donostiako epaitegi eta auzitegien mende jartzen dira.',
      '12. Legislación y jurisdicción', 'Este contrato se rige por la legislación española. Para cualquier controversia, las partes se someten a los juzgados y tribunales de Donostia / San Sebastián.'],
  ];
  if (!c.servicio) return L;
  // v23 (ítem 87): contrato de SERVICIOS de competición (de pago). BORRADOR: revisar con la asesoría.
  const F2 = c.factura || {}; const iRes = L.findIndex((k) => k[2].startsWith('10.'));
  const S = [
    ['1. Xedea', 'Gipuzkoako Igeriketa Federazioak kontratatzaileari txapelketa-zerbitzuak ematen dizkio adierazitako ekitaldirako: I. eranskineko materialaren aldi baterako erabilera eta II. eranskineko langileak (epaileak eta laguntzaileak), dagokionaren arabera.',
      '1. Objeto', 'La Federación Gipuzkoana de Natación presta al contratante los servicios de competición para el evento indicado: el uso temporal del material del Anexo I y el personal del Anexo II (árbitros/as y auxiliares), según corresponda.'],
    L[1],
    ['3. Prezioa eta ordaintzeko modua', `Zerbitzuen prezio osoa ${F2.importe || '—'} da (BEZa barne), ${F2.numero || '—'} zenbakiko fakturaren arabera. Ordaintzeko modua: ${F2.pago || '—'}.`,
      '3. Precio y forma de pago', `El precio total de los servicios es de ${F2.importe || '—'} (IVA incluido), según la factura nº ${F2.numero || '—'}. Forma de pago: ${F2.pago || '—'}.`],
    ['4. Langileak', 'Federazioak II. eranskinean adierazitako langileak jarriko ditu, adierazitako egun eta ordutegietan. Kontratatzaileak instalaziorako sarbidea eta lan egiteko baldintza egokiak bermatuko ditu. Garraioa, muntaketa eta desmuntaketa ez daude sartuta, oharretan bestela adierazi ezean.',
      '4. Personal', 'La federación aportará el personal indicado en el Anexo II, en los días y horarios señalados. El contratante garantizará el acceso a la instalación y unas condiciones de trabajo adecuadas. No incluye transporte, montaje ni desmontaje, salvo que se indique en las observaciones.'],
    ...L.slice(4, iRes).map((k) => [k[0], k[1].replace(/Lagapen-hartzaile/g, 'Kontratatzaile').replace(/lagapen-hartzaile/g, 'kontratatzaile').replace(/lagapenean/g, 'zerbitzuan'), k[2], k[3].replace(/cesionario/g, 'contratante').replace(/durante la cesión/g, 'durante el servicio')]),
    ['9b. Ezeztatzea', 'Kontratatzaileak ekitaldia baino 7 egun lehenago baino beranduago ezeztatzen badu, federazioak ordurako izandako gastuak fakturatu ahal izango ditu.',
      '9b. Cancelación', 'Si el contratante cancela con menos de 7 días de antelación al evento, la federación podrá facturar los gastos ya realizados.'],
    ...L.slice(iRes).map((k) => [k[0], k[1].replace(/lagapen hau/g, 'zerbitzu hau').replace(/materiala berehala berreskuratu/g, 'materiala berehala berreskuratu eta zerbitzua eten'), k[2], k[3].replace(/esta cesión/g, 'este servicio').replace(/recuperar el material de inmediato/g, 'recuperar el material y suspender el servicio de inmediato')]),
  ];
  return S;
}
