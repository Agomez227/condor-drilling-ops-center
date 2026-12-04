// EN / ES. Original daily-report text and drilling channel names stay as recorded (English).
let LANG = 'en';
try { LANG = localStorage.getItem('condor.lang') || 'en'; } catch (e) { /* storage unavailable */ }
const L = (en, es) => (LANG === 'es' ? es : en);
const STATIC = {
  sub: ['Fictional operator · Llanos &amp; Magdalena Medio demo field · by Alejandra Patiño', 'Operadora ficticia · campo demo Llanos y Magdalena Medio · por Alejandra Patiño'],
  replaychip: ['● REPLAY · real data', '● REPLAY · datos reales'],
  devchip: ['&lt;/&gt; corva-sdk stream app', '&lt;/&gt; app stream corva-sdk'],
  field: ['Field · 8 wells', 'Campo · 8 pozos'],
  databox: ['<b>Data.</b> Cóndor Energy is a fictional Colombian operator. Its Llanos and Magdalena Medio wells are represented with <b>real drilling data</b> from Equinor\'s public Volve field (North Sea), mapped 1:1.',
    '<b>Datos.</b> Cóndor Energy es una operadora colombiana ficticia. Sus pozos de Llanos y Magdalena Medio se representan con <b>datos reales de perforación</b> del campo público Volve de Equinor (Mar del Norte), uno a uno.'],
  hood: ['Under the hood', 'Por dentro'],
  tabR: ['Client Data View', 'Vista del cliente'], tabI: ['Signal Watch', 'Vigilancia de señal'],
  tabS: ['ECD Early Warning', 'Alerta temprana de ECD'], tabE: ['Offset Lessons', 'Lecciones de pozos vecinos'],
  hole: ['Hole (m)', 'Hueco (m)'], bit: ['Bit (m)', 'Broca (m)'], section: ['Section', 'Sección'],
  poa: ['pause on alert', 'pausar en alerta'],
  hint: ['space = play/pause · click track or bar to seek', 'espacio = play/pausa · clic en pista o barra para saltar'],
  hist: ['Alert history · condor#drilling-alerts', 'Historial de alertas · condor#drilling-alerts'],
  logk: ['Rig operations log · real daily report', 'Bitácora del taladro · parte diario real'],
  storyk: ['The field story behind this app', 'La historia de campo detrás de esta app'],
  more: ['Details · data behind the story', 'Detalles · los datos detrás de la historia'],
  disc: ['Prototype · Cóndor Energy is fictional · Colombian scenario represented with real data from Equinor\'s Volve field (North Sea) · Not affiliated with Corva, Equinor or any operator. UI is original code inspired by common drilling-traces conventions. Volve historical data: Equinor ASA, ExxonMobil Exploration &amp; Production Norway AS and Bayerngas Norge AS · <a href="https://www.equinor.com/energy/volve-data-sharing" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Volve data licence</a>',
    'Prototipo · Cóndor Energy es ficticia · escenario colombiano representado con datos reales del campo Volve de Equinor (Mar del Norte) · Sin afiliación con Corva, Equinor ni ninguna operadora. La interfaz es código original inspirado en convenciones comunes de visualización de perforación. Datos históricos de Volve: Equinor ASA, ExxonMobil Exploration &amp; Production Norway AS y Bayerngas Norge AS · <a href="https://www.equinor.com/energy/volve-data-sharing" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Licencia de datos de Volve</a>'],
  starthere: ['Start here', 'Empieza aquí'], deploybtn: ['How I\'d deploy this', 'Cómo lo implementaría'],
};
function applyStatic() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i]').forEach(el => { const v = STATIC[el.dataset.i]; if (v) el.innerHTML = L(v[0], v[1]); });
  document.querySelectorAll('.langbtn span').forEach(s => s.classList.toggle('on', s.dataset.l === LANG));
}
function setLang(l) {
  LANG = l; try { localStorage.setItem('condor.lang', l); } catch (e) { /* ignore */ }
  applyStatic(); if (typeof onLangChange === 'function') onLangChange();
}
// ---- Units: data and rules stay in SI (as recorded); only what the user sees is converted ----
let UNITS = 'US';
try { UNITS = localStorage.getItem('condor.units') || 'US'; } catch (e) { /* storage unavailable */ }
const UQ = { // quantity: [SI unit, US unit, factor SI→US, decimals SI, decimals US]
  len: ['m', 'ft', 3.28084, 0, 0], force: ['t', 'klbf', 2.20462, 0, 0], torque: ['kN·m', 'kft·lbf', 0.737562, 0, 1],
  press: ['bar', 'psi', 14.5038, 0, 0], flow: ['L/min', 'gpm', 0.264172, 0, 0], dens: ['sg', 'ppg', 8.3454, 3, 2], rate: ['m/h', 'ft/h', 3.28084, 0, 0]};
const cv = (q, v) => v == null ? null : (UNITS === 'US' && UQ[q] ? v * UQ[q][2] : v);
const un = q => UQ[q] ? UQ[q][UNITS === 'US' ? 1 : 0] : '';
const fq = (q, v, d) => { if (v == null) return '–'; const x = cv(q, v), dd = d != null ? d : (UQ[q] ? UQ[q][UNITS === 'US' ? 4 : 3] : 0); return x.toLocaleString('en-US', {minimumFractionDigits: dd, maximumFractionDigits: dd}); };
const fqu = (q, v, d) => `${fq(q, v, d)} ${un(q)}`;
function setUnits(u) { UNITS = u; try { localStorage.setItem('condor.units', u); } catch (e) { /* ignore */ } document.querySelectorAll('.unitbtn span').forEach(s => s.classList.toggle('on', s.dataset.u === UNITS)); if (typeof onLangChange === 'function') onLangChange(); }
