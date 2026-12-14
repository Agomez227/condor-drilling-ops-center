// Cóndor Drilling Ops Center — replay front end (vanilla JS, no third-party UI code).
/* global DATA, EcdDetector, SignalDetector, R */
const $ = s => document.querySelector(s);
const fmtT = t => t.slice(11, 16);
const STATE_COL = {
  'Rotary Drilling': '#3b82f6', 'Slide Drilling': '#a78bfa', 'Back Reaming': '#f2a33a', 'Reaming': '#fb923c',
  'Pump Out of Hole': '#e8d44d', 'Pull Out of Hole': '#60c3ff', 'Circulating': '#3ccf91', 'In Slips': '#8a8f98', 'Static': '#4b5058'
};

const SCENES = {
  S: {
    value: 'Strive', name: 'ECD Early Warning', types: /^ECD_/, valueTag: 'S · Extreme Ownership', template: 'CÓNDOR · DRILLING WATCH', rows: DATA.S,
    well: 'CND-14', limit: 1.25,
    sub: '17½" · drilling ahead', sub_es: '17½" · perforando', name_es: 'Alerta temprana de ECD',
    tracks: [
      {title: 'Depth', w: 128, mobile: true, curves: [{k: 'bit', n: 'Bit Depth', q: 'len', c: '#4aa8ff', lo: 1100, hi: 1260}, {k: 'hole', n: 'Hole Depth', q: 'len', c: '#c8ccd3', lo: 1100, hi: 1260}]},
      {title: 'Mechanical', w: 128, curves: [{k: 'hl', n: 'Hookload', q: 'force', c: '#e5e7eb', lo: 0, hi: 150}, {k: 'wob', n: 'WOB', q: 'force', c: '#facc15', lo: 0, hi: 15}]},
      {title: 'Rotary', w: 128, curves: [{k: 'tq', n: 'Torque', q: 'torque', c: '#c084fc', lo: 0, hi: 25}, {k: 'rpm', n: 'RPM', u: 'rpm', c: '#86efac', lo: 0, hi: 200}]},
      {title: 'Hydraulics', w: 128, curves: [{k: 'spp', n: 'SPP', q: 'press', c: '#f87171', lo: 0, hi: 200}, {k: 'flow', n: 'Flow In', q: 'flow', c: '#22d3ee', lo: 0, hi: 5000}]},
      {title: 'ECD Warning', w: 190, kind: 'ecd', mobile: true, curves: [{k: 'ecd', n: 'ECD', q: 'dens', c: '#34d399', lo: 1.17, hi: 1.27, smooth: 5}, {k: 'mw', n: 'Mud Weight In', q: 'dens', c: '#e2e8f0', lo: 1.17, hi: 1.27}, {k: '_limit', n: 'ECD Ref.', q: 'dens', c: '#f43f5e', lo: 1.17, hi: 1.27, nohead: true}]},
    ],
    ddr: [
      {t: '2008-05-11T21:30', n: 1, x: 'Drilled 17 1/2" hole section from 1130 m to 1198 m MD. Flow 3500-4000 lpm / Rotation 120 rpm / WOB 4-7 MT / ECD 1,22 / ROP 25-35 m/hrs. Reamed half stand on connection.'},
      {t: '2008-05-12T00:00', n: 2, x: 'Drilled 17 1/2" hole section to 1240 m MD. Flow 3500-4000 lpm / Rotation 80-120 rpm / WOB 4-7 MT / ECD 1,22.'},
      {t: '2008-05-12T01:30', n: 3, x: 'Reamed full stand due to increasing ECD 1,22 => 1,25 sg and no sand observed at lag depth for Skade formation.'},
      {t: '2008-05-12T01:45', n: 4, x: 'Observed massive overflow on lower shaker screens probably caused by sand plugging. Pulled above Skade formation and reciprocated string with 30 RPM and flow rate as dictated by capacity on shakers.'},
      {t: '2008-05-12T03:45', n: 5, x: 'Continued drilling 17 1/2" hole section from 1240 m to 1302 m MD. Flow 3800-4200 lpm / Rotation 80-90 rpm / ECD 1,25-1,27 / ROP 35-50 m/hrs.'},
    ],
    reason: {lead: ['My role: own the problem until it was understood and solved.', 'Mi rol: hacerme cargo del problema hasta entenderlo y resolverlo.'],
      t2: ['What I did', 'Qué hice'], t3: ['What I recommended', 'Qué recomendé'],
      saw: ['While drilling a well, at around 10,000 ft, I noticed a progressive increase in ECD in the real-time data.', 'Perforando un pozo, a unos 10.000 ft, noté un aumento progresivo de la ECD en los datos en tiempo real.'],
      checked: ['I worked with the directional driller to review drilling parameters and run hydraulic calculations, and we identified signs of poor hole cleaning. We validated it with the mud engineer.', 'Trabajé con el perforador direccional para revisar los parámetros de perforación y correr cálculos hidráulicos, e identificamos indicios de mala limpieza del hueco. Lo validamos con el ingeniero de lodos.'],
      found: ['I presented the findings to the Company Man and recommended additional reaming and a cleaning pill.', 'Presenté los hallazgos al Company Man y recomendé repaso adicional y una píldora de limpieza.'],
      result: ['ECD decreased, we continued drilling safely, and we reduced the risk of stuck pipe and additional costs for the client.', 'La ECD bajó, seguimos perforando con seguridad y redujimos el riesgo de pega y de costos adicionales para el cliente.']},
    story_es: ['A unos 10.000 ft vi en tiempo real que la ECD venía subiendo. Con el perforador direccional encontré indicios de mala limpieza del hueco; recomendamos repasar y bombear una píldora de limpieza. La ECD bajó y redujimos el riesgo de pega.', '“Mi prioridad era actuar temprano, antes de que se convirtiera en un problema costoso para el cliente.”'],
    story: ['At ~10,000 ft I saw ECD rising in real time. With the directional driller I found signs of poor hole cleaning; we recommended reaming and a cleaning pill. ECD dropped and we reduced stuck-pipe risk.', '“My priority was to act early, before it became a costly problem for the client.”'],
  },
  I: {
    value: 'Ignite', name: 'Signal Watch', types: /^DOWNHOLE_/, template: 'CÓNDOR · MWD SIGNAL WATCH', rows: DATA.I,
    sub: '12¼" · drilling ahead', sub_es: '12¼" · perforando', name_es: 'Vigilancia de señal',
    tracks: [
      {title: 'Depth', w: 140, curves: [{k: 'bit', n: 'Bit Depth', q: 'len', c: '#4aa8ff', lo: 2600, hi: 2660}, {k: 'rop', n: 'ROP', q: 'rate', c: '#facc15', lo: 0, hi: 40}]},
      {title: 'Downhole (MWD)', w: 180, mobile: true, curves: [{k: 'gr', n: 'Gamma Ray', u: 'gAPI', c: '#a3e635', lo: 0, hi: 160, smooth: 5, gap: true}, {k: 'ecd', n: 'ECD', q: 'dens', c: '#34d399', lo: 1.30, hi: 1.45, smooth: 5, gap: true}]},
      {title: 'Surface', w: 150, curves: [{k: 'spp', n: 'SPP', q: 'press', c: '#f87171', lo: 0, hi: 300}, {k: 'flow', n: 'Flow In', q: 'flow', c: '#22d3ee', lo: 0, hi: 5000}]},
      {title: 'Signal Watch', w: 170, kind: 'signal', mobile: true, curves: [{k: 'dh', n: 'Downhole samples', u: '/min', c: '#5ee0f0', lo: 0, hi: 4, d: 0}, {k: '_sig', n: 'Telemetry', u: 'state', c: '#f43f5e'}]},
    ],
    ddr: [
      {t: '2007-08-12T04:15', n: 1, x: 'Lost signal from MWD tool on connection. Started with bit on bottom and reduced pump rate to keep tool in sync. Got good signal with valid drilling parameters.'},
      {t: '2007-08-12T04:45', n: 2, x: 'Drilled 12 1/4" hole from 2616 m to 2640 m MD. ECD 1.37, ROP 20 m/hr. Down linked and performed survey as required.'},
      {t: '2007-08-12T07:15', n: 3, x: 'Reamed from 2646 m to 2610 m while MWD had signal loss.'},
    ],
    valueTag: 'S · Uncompromising Quality',
    reason: {lead: ['MWD telemetry pointed to a downhole tool failure — a 2-day trip to change the BHA.', 'La telemetría MWD apuntaba a una falla de la herramienta en fondo — un viaje de 2 días para cambiar el BHA.'],
      why: 'I had to be sure the surface equipment was working fine — I was seeing a masked, very small pulse.', why_es: 'Tenía que estar segura de que el equipo de superficie funcionaba bien — veía un pulso enmascarado, muy pequeño.',
      saw: ['The signal looked weak and masked — but there was still a small pulse.', 'La señal se veía débil y enmascarada — pero todavía había un pulso pequeño.'],
      checked: ['I went up to check the pulsation dampener pressure, and kept monitoring.', 'Subí a revisar la presión de los amortiguadores de pulsación y seguí monitoreando.'],
      found: ['A leak in the dampeners. The tool was fine — no trip needed.', 'Una fuga en los amortiguadores. La herramienta estaba bien — no hacía falta el viaje.'],
      result: ['≈ 2 days of rig time saved — no BHA change', '≈ 2 días de taladro ahorrados — sin cambio de BHA']},
    story_es: ['La telemetría MWD apuntaba a una falla de la herramienta en fondo. La señal se veía débil y enmascarada, pero todavía había un pulso pequeño. Antes de recomendar un viaje subí a revisar la presión de los amortiguadores de pulsación, seguí monitoreando y encontré una fuga. Evitamos 2 días de viaje para cambiar el BHA.', '“Antes de una decisión costosa, descarto primero las causas simples.”'],
    story: ['MWD telemetry pointed to a downhole tool failure. The signal looked weak and masked, but there was still a small pulse. Before recommending a trip, I went up to check the pulsation dampener pressure, kept monitoring, and found a leak. We avoided a 2-day trip to change the BHA.', '“Before a costly decision, I rule out the simple causes first.”'],
  },
};
const ALERT_COPY = {
  ECD_RISING: e => ({sev: 'alert', k: L(`Early warning · ${fmtT(e.t)}`, `Alerta temprana · ${fmtT(e.t)}`), m: L('ECD above limit and rising', 'ECD sobre el límite y subiendo'),
    d: L(`ECD ${fqu('dens', e.ecd, 3)} (limit ${fqu('dens', LIM(), UNITS === 'US' ? 3 : 2)}), up ${fqu('dens', e.rise, UNITS === 'US' ? 3 : 4)} in ${R.ECD_SLOPE_WIN} min — pack-off / poor hole cleaning pattern.`,
         `ECD ${fqu('dens', e.ecd, 3)} (límite ${fqu('dens', LIM(), UNITS === 'US' ? 3 : 2)}), sube ${fqu('dens', e.rise, UNITS === 'US' ? 3 : 4)} en ${R.ECD_SLOPE_WIN} min — patrón de empaquetamiento / mala limpieza del hueco.`),
    a: L(['With the directional driller: review drilling parameters and run hydraulic calculations — is it hole cleaning?', 'Validate with the mud engineer, then take the findings to the Company Man (reaming / cleaning pill)'], ['Con el direccional: revisar parámetros y correr cálculos hidráulicos — ¿es limpieza del hueco?', 'Validar con el ingeniero de lodos y llevar los hallazgos al Company Man (repaso / píldora de limpieza)'])}),
  ECD_FORECAST: e => ({sev: 'watch', k: L(`Watch · ${fmtT(e.t)}`, `Vigilancia · ${fmtT(e.t)}`), m: L(`ECD trending to the limit · ~${e.eta} min`, `ECD con tendencia al límite · ~${e.eta} min`),
    d: L(`Smoothed ECD ${fqu('dens', e.ecd, 3)}, still below ${fqu('dens', LIM(), UNITS === 'US' ? 3 : 2)} — its 20-min trend reaches the limit in ~${e.eta} min.${mwAt(e.t) ? ` Mud weight in: ${fqu('dens', mwAt(e.t), UNITS === 'US' ? 2 : 2)}.` : ''} A heads-up, not an alarm: in the backtest, about 1 in 3 forecasts was followed by a crossing.`,
         `ECD suavizada ${fqu('dens', e.ecd, 3)}, todavía bajo ${fqu('dens', LIM(), UNITS === 'US' ? 3 : 2)} — su tendencia de 20 min llega al límite en ~${e.eta} min.${mwAt(e.t) ? ` Peso del lodo a la entrada: ${fqu('dens', mwAt(e.t), 2)}.` : ''} Es un aviso, no una alarma: en el backtest, cerca de 1 de cada 3 pronósticos terminó en un cruce.`),
    a: L(['With the directional driller: review drilling parameters and run hydraulic calculations — is it hole cleaning?', 'Validate with the mud engineer, then take the findings to the Company Man (reaming / cleaning pill)'], ['Con el direccional: revisar parámetros y correr cálculos hidráulicos — ¿es limpieza del hueco?', 'Validar con el ingeniero de lodos y llevar los hallazgos al Company Man (repaso / píldora de limpieza)'])}),
  ECD_CLEARED: e => ({sev: 'ok', k: L(`Cleared · ${fmtT(e.t)}`, `Resuelta · ${fmtT(e.t)}`), m: L('ECD back under limit', 'ECD de nuevo bajo el límite'), d: L(`ECD ${fqu('dens', e.ecd, 3)} — hole cleaning effective.`, `ECD ${fqu('dens', e.ecd, 3)} — la limpieza del hueco funcionó.`), a: []}),
  DOWNHOLE_SIGNAL_LOST: e => ({sev: 'alert', k: L(`Signal watch · ${fmtT(e.t)}`, `Vigilancia de señal · ${fmtT(e.t)}`), m: L('Downhole data lost · surface still streaming', 'Datos de fondo perdidos · la superficie sigue llegando'),
    d: L(`No MWD samples since ${fmtT(e.since)} while pumps are on and surface readings keep arriving. That orients the check, it doesn't name the cause — rule out surface causes before recommending a trip.`, `Sin datos MWD desde las ${fmtT(e.since)} con las bombas prendidas y las lecturas de superficie siguen llegando. Eso orienta la revisión, no dice la causa — descartar causas de superficie antes de recomendar un viaje.`),
    a: L(['Rule out surface first: drilling fluid, pressure sensors, then pulsation dampeners', 'A weak or masked pulse isn\'t a dead tool — only then recommend a trip'], ['Descartar primero superficie: fluido de perforación, sensores de presión y luego amortiguadores', 'Un pulso débil o enmascarado no es una herramienta muerta — solo entonces recomendar un viaje'])}),
  DOWNHOLE_SIGNAL_RESTORED: e => ({sev: 'ok', k: L(`Restored · ${fmtT(e.t)}`, `Restablecida · ${fmtT(e.t)}`), m: L('Downhole data back', 'Datos de fondo de vuelta'), d: L('MWD telemetry in sync again.', 'Telemetría MWD sincronizada de nuevo.'), a: []}),
};

// ---------- rig activity (rule-based, from surface data) ----------
function rigStates(rows) {
  return rows.map((r, i) => {
    const p = rows[Math.max(0, i - 5)], dbit = (r.bit ?? 0) - (p.bit ?? 0), flow = r.flow ?? 0, rpm = r.rpm ?? 0;
    const onBottom = r.hole != null && r.bit != null && r.hole - r.bit < 1.0;
    if (r.hl != null && r.hl < 75) return 'In Slips';
    if (onBottom && flow > 1000) return rpm > 10 ? 'Rotary Drilling' : 'Slide Drilling';
    if (flow > 1000 && Math.abs(dbit) < 1) return 'Circulating';
    if (flow > 1000 && dbit < 0) return rpm > 10 ? 'Back Reaming' : 'Pump Out of Hole';
    if (flow > 1000 && dbit > 0) return 'Reaming';
    if (dbit < -1) return 'Pull Out of Hole';
    return 'Static';
  });
}
function smoothed(rows, k, w) {
  return rows.map((r, i) => {
    if (r[k] == null) return null;
    const v = rows.slice(Math.max(0, i - w + 1), i + 1).map(x => x[k]).filter(x => x != null).sort((a, b) => a - b);
    return v[v.length >> 1];
  });
}

// ---------- player ----------
const P = {scene: 'S', i: 0, playing: false, speed: 5, acc: 0, last: 0, pauseOnAlert: true, det: null, events: [], toastT: 0};
let S, ROWS, STATES, SERIES, H = 600, TW = 0, ctx, dpr = 1, VIS = [];

function setup(key) {
  P.playing = false; P.i = 0; P.det = null; P.events = [];
  P.scene = key; S = SCENES[key]; ROWS = S.rows; document.querySelectorAll('.well').forEach(w => w.classList.toggle('on', w.dataset.n === (S.well || 'CND-12'))); STATES = rigStates(ROWS);
  SERIES = {};
  for (const tr of S.tracks) for (const c of tr.curves) if (!c.k.startsWith('_')) SERIES[c.k] = c.smooth ? smoothed(ROWS, c.k, c.smooth) : ROWS.map(r => r[c.k] ?? null);
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.k === key));
  $('#appname').textContent = L(S.name, S.name_es); $('#tpl').textContent = S.template; $('#sub').textContent = L(S.sub, S.sub_es);
  renderStory();
  renderImpact(key); renderReason(); renderQuality();
  buildTracks();
  $('#legend').innerHTML = [...new Set(STATES)].map(s => `<span class="lg"><i style="background:${STATE_COL[s]}"></i>${s}</span>`).join('') + '<span style="flex:1"></span><span class="lg dim">' + L('activity derived from surface data · numbered marks = rig\'s real daily report', 'actividad derivada de datos de superficie · marcas numeradas = parte diario real') + '</span>';
  reset(0); resize(); if (!document.querySelector('#start.open')) play(true); else pause();
}
// Responsive tracks: fit the plot width; on narrow screens keep the story's key tracks (marked mobile: true)
const NARROW = () => matchMedia('(max-width:900px), (max-height:500px)').matches;   // phones (any orientation) and small tablets
function visTracks() {
  const all = S.tracks, host = $('#appwrap'), ro = NARROW() ? 58 : 68;
  const avail = (host.clientWidth || innerWidth) - ro - 40 - 34 - 30 - 24;
  const sum = ts => ts.reduce((a, t) => a + t.w + 4, 0);
  const fit = (ts, f) => ts.map(t => ({...t, w: Math.floor(t.w * f)}));
  if (innerWidth < 600) {   // phone held upright: keep the story's key tracks
    const sub = all.filter(t => t.mobile);
    return fit(sub, Math.min(1, avail / sum(sub)));
  }
  return fit(all, Math.max(0.6, Math.min(1, avail / sum(all))));   // landscape / tablet / desktop: every track (scrolls if still too wide)
}
function buildTracks() {
  VIS = visTracks();
  $('#heads').innerHTML = VIS.map((tr, ti) => `<div class="th" style="width:${tr.w}px"><div class="tt">${tr.title}<span class="pc">+${tr.curves.length}</span></div>` +
    tr.curves.map((c, ci) => c.nohead ? '' : `<div class="hr"><span class="mn">${c.lo != null ? fmtV(c.lo, c) : ""}</span><span class="cv" id="v${ti}_${ci}" style="color:${c.c}"><i style="background:${c.c}"></i>–</span><span class="mx">${c.hi != null ? fmtV(c.hi, c) : ''}</span><div class="cn">${c.n} (${cu(c)})</div><div class="ul" style="background:${c.c}"></div></div>`).join('') + '</div>').join('') +
    '<div class="th" style="width:34px"><div class="tt vt">Rig Activity</div></div><div class="th" style="width:30px"><div class="tt vt">Daily Report</div></div>';
  TW = VIS.reduce((a, t) => a + t.w + 4, 0) + 34 + 4 + 30;
}
const mwAt = t => { if (!ROWS || ROWS[0].mw === undefined) return null; const k = ROWS.findIndex(r => r.t === t); const v = ROWS.slice(Math.max(0, k - 9), k + 1).map(r => r.mw).filter(x => x != null).sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
const LIM = () => (SCENES[CUR_TAB] && SCENES[CUR_TAB].limit) || R.ECD_LIMIT;
const fmtV = (v, c) => v == null ? 'No Data' : (c.q ? fq(c.q, v) : (c.d != null ? v.toFixed(c.d) : Math.round(v).toLocaleString('en-US')));
const cu = c => c.q ? un(c.q) : c.u;

function reset(i) {
  P.det = {f: new ForecastDetector(S.limit), e: new EcdDetector(S.limit), s: new SignalDetector(), n: 0}; P.events = []; P.i = 0;
  $('#alerts').innerHTML = ''; $('#log').innerHTML = ''; setAlert(null); advanceTo(i, true);
}
function advanceTo(target, silent) {
  target = Math.max(0, Math.min(ROWS.length - 1, target));
  if (target < P.det.n - 1) { reset(target); return; }
  let fired = null;
  while (P.det.n <= target) {
    const r = ROWS[P.det.n], i = P.det.n++;
    for (const ev of [P.det.f.step(r.t, r.ecd), P.det.e.step(r.t, r.ecd), P.det.s.step(r.t, r.ecd != null || r.gr != null, r.flow)]) if (ev && S.types.test(ev.type)) { ev.i = i; P.events.push(ev); addAlertRow(ev); fired = ev; }
  }
  P.i = target;
  if (fired) { setAlert(fired); if (!silent) { toast(fired); if (P.pauseOnAlert && fired.type.match(/RISING|LOST|FORECAST/)) pause(); } }
  renderLog(); draw(); readouts();
}
function play(force) {
  if (P.i >= ROWS.length - 1) reset(0);
  P.playing = force ?? !P.playing; $('#play').innerHTML = P.playing ? L('❚❚ Pause', '❚❚ Pausa') : '▶ Replay'; P.last = performance.now();
  if (P.playing) requestAnimationFrame(tick);
}
function pause() { P.playing = false; $('#play').innerHTML = L('▶ Resume', '▶ Seguir'); }
function tick(now) {
  if (!P.playing) return;
  P.acc += (now - P.last) / 1000 * P.speed; P.last = now;
  if (P.acc >= 1) { const n = Math.floor(P.acc); P.acc -= n; advanceTo(P.i + n); if (P.i >= ROWS.length - 1) pause(); }
  requestAnimationFrame(tick);
}

// ---------- UI pieces ----------
function setAlert(ev) {
  const box = $('#alertcard');
  if (!ev) { box.className = 'card alert idle'; box.innerHTML = L(`<div class="k">● Monitoring · ${S.name}</div><div class="m">No active alerts</div><div class="d">Corva stream app <span class="mono">condor.drilling-watch</span> is evaluating every new record.</div>`, `<div class="k">● Monitoreando · ${S.name_es}</div><div class="m">Sin alertas activas</div><div class="d">La app stream de Corva <span class="mono">condor.drilling-watch</span> evalúa cada registro nuevo.</div>`); return; }
  const a = ALERT_COPY[ev.type](ev);
  box.className = 'card alert sev-' + a.sev + ' pulse';
  box.innerHTML = `<div class="k">● ${a.k}</div><div class="m">${a.m}</div><div class="d">${a.d}</div>` + (a.a.length ? `<div class="k sa">${L('Alejandra\'s checklist', 'Lo que Alejandra revisaría')}</div><ul>${a.a.map(x => `<li>→ ${x}</li>`).join('')}</ul>` : '') + `<span class="viewcode" id="vc">&lt;/&gt; view the code that fired this</span>`;
  $('#vc').onclick = () => openCode('rules', ev);
  if ($('#drawer') && $('#drawer').classList.contains('open')) { D.ev = ev; if (D.f === 'lambda' || D.f === 'tests') D.f = 'rules'; renderCode(); }
  setTimeout(() => box.classList.remove('pulse'), 1200);
}
function addAlertRow(ev) {
  const a = ALERT_COPY[ev.type](ev);
  $('#alerts').insertAdjacentHTML('afterbegin', `<div class="arow ${a.sev}"><span class="mono">${fmtT(ev.t)}</span>${a.m}</div>`);
}
function renderLog() {
  const t = ROWS[P.i].t, shown = S.ddr.filter(d => d.t <= t);
  const html = shown.slice().reverse().map((d, j) => `<p class="${j === 0 ? 'new' : ''}"><span class="t">${'①②③④⑤'[d.n - 1]} ${fmtT(d.t)}</span><br>${d.x}</p>`).join('');
  if ($('#log').dataset.n !== String(shown.length)) { $('#log').innerHTML = html || '<p class="empty">' + L('Waiting for the next daily-report entry…', 'Esperando la próxima entrada del parte diario…') + '</p>'; $('#log').dataset.n = shown.length; }
}
function toast(ev) {
  const a = ALERT_COPY[ev.type](ev), el = $('#toast');
  el.innerHTML = `<b>🔔 ${a.m}</b><span>${S.well || 'CND-12'} · ${fmtT(ev.t)} ${L('rig time', 'hora del taladro')} · condor.drilling-watch</span>`;
  el.className = 'toast show' + (ev.type === 'ECD_FORECAST' ? ' watch' : ''); clearTimeout(P.toastT); P.toastT = setTimeout(() => el.className = 'toast', 4200);
}
function readouts() {
  const r = ROWS[P.i];
  $('#ro_hole').textContent = fq('len', r.hole, 1); $('#ro_bit').textContent = fq('len', r.bit, 1);
  $('#ro_holek').textContent = `${L('Hole', 'Hueco')} (${un('len')})`; $('#ro_bitk').textContent = `${L('Bit', 'Broca')} (${un('len')})`;
  $('#clock').textContent = fmtT(r.t);
  VIS.forEach((tr, ti) => tr.curves.forEach((c, ci) => {
    let v;
    if (c.k === '_limit') v = fq('dens', LIM());
    else if (c.k === '_sig') v = P.det.s.lost ? 'LOST' : 'OK';
    else { let j = P.i; while (j > 0 && SERIES[c.k][j] == null && P.i - j < 3) j--; v = fmtV(SERIES[c.k][j], c); }
    const el = $(`#v${ti}_${ci}`); if (!el) return; el.innerHTML = `<i style="background:${c.c}"></i>${v}`;
    if (c.k === '_sig') el.style.color = P.det.s.lost ? '#f43f5e' : '#3ccf91';
  }));
  $('#scrub i').style.width = (P.i / (ROWS.length - 1) * 100) + '%';
  $('#scrubev').innerHTML = P.events.filter(e => e.type.match(/RISING|LOST|FORECAST/)).map(e => `<b class="${e.type === 'ECD_FORECAST' ? 'w' : ''}" style="left:${e.i / (ROWS.length - 1) * 100}%"></b>`).join('') +
    S.ddr.map(d => { const k = ROWS.findIndex(r => r.t >= d.t); return `<em style="left:${k / (ROWS.length - 1) * 100}%">${d.n}</em>`; }).join('');
  const lostNow = P.det.s.lost, ecdNow = P.det.e.active;
  document.querySelector('.tab[data-k="' + P.scene + '"] .al').style.visibility = (lostNow || ecdNow) ? 'visible' : 'hidden';
}

// ---------- canvas tracks ----------
function resize() {
  const host = $('#plot'), cv = $('#cv');
  H = Math.max(360, host.clientHeight - 6); dpr = window.devicePixelRatio || 1;
  cv.width = TW * dpr; cv.height = H * dpr; cv.style.width = TW + 'px'; cv.style.height = H + 'px';
  ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = ROWS.length, t0 = ROWS[0].t;
  $('#axis').style.height = H + 'px';
  $('#axis').innerHTML = ROWS.map((r, i) => r.t.endsWith(':00') && i > 5 && i < n - 5 ? `<div class="tk" style="top:${Y(i) - 7}px">${fmtT(r.t)}</div>` : '').join('') + '<div class="tk cur" id="tkcur"></div>';
  draw();
}
const Y = i => i / (ROWS.length - 1) * H;
function draw() {
  if (!ctx || !P.det) return;
  ctx.clearRect(0, 0, TW, H);
  let x = 0;
  const ci = P.i;
  for (const tr of VIS) {
    ctx.fillStyle = '#191a1d'; ctx.fillRect(x, 0, tr.w, H);
    ctx.strokeStyle = '#26282c'; ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + tr.w * k / 4 + .5, 0); ctx.lineTo(x + tr.w * k / 4 + .5, H); ctx.stroke(); }
    ROWS.forEach((r, i) => { if (r.t.endsWith(':00') || r.t.endsWith(':30')) { ctx.beginPath(); ctx.moveTo(x, Y(i) + .5); ctx.lineTo(x + tr.w, Y(i) + .5); ctx.stroke(); } });
    for (const c of tr.curves) {
      const X = v => x + 4 + (Math.min(Math.max(v, c.lo), c.hi) - c.lo) / (c.hi - c.lo) * (tr.w - 8);
      if (c.k === '_limit') { ctx.setLineDash([6, 5]); ctx.strokeStyle = c.c; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(X(LIM()), 0); ctx.lineTo(X(LIM()), H); ctx.stroke(); ctx.setLineDash([]); continue; }
      if (c.k === '_sig') continue;
      const s = SERIES[c.k];
      if (c.k === 'dh') { // bars of downhole samples per minute
        for (let i = 0; i <= ci; i++) { ctx.fillStyle = (ROWS[i].dh || 0) > 0 ? 'rgba(94,224,240,.55)' : 'rgba(0,0,0,0)'; ctx.fillRect(x + 4, Y(i), (Math.min(ROWS[i].dh || 0, 4) / 4) * (tr.w - 8), Math.max(1, Y(1) - Y(0))); }
        continue;
      }
      if (tr.kind === 'ecd' && c.k === 'ecd') { // shade above limit
        ctx.strokeStyle = 'rgba(244,63,94,.30)'; ctx.lineWidth = Math.max(1, Y(1) - Y(0));
        for (let i = 0; i <= ci; i++) if (s[i] != null && s[i] > LIM()) { ctx.beginPath(); ctx.moveTo(X(LIM()), Y(i)); ctx.lineTo(X(s[i]), Y(i)); ctx.stroke(); }
      }
      ctx.strokeStyle = c.c; ctx.lineWidth = c.k === 'ecd' || c.k === 'gr' ? 1.8 : 1.3; ctx.lineJoin = 'round'; ctx.beginPath();
      let pen = false, lastI = -9;
      for (let i = 0; i <= ci; i++) {
        const v = s[i]; if (v == null) { if (c.gap && i - lastI > 2) pen = false; continue; }
        if (!pen) { ctx.moveTo(X(v), Y(i)); pen = true; } else ctx.lineTo(X(v), Y(i)); lastI = i;
      }
      ctx.stroke();
    }
    if (tr.kind === 'signal') { // lost-signal bands from detector events
      let start = null;
      for (const e of P.events) {
        if (e.type === 'DOWNHOLE_SIGNAL_LOST') start = ROWS.findIndex(r => r.t >= e.since);
        if (e.type === 'DOWNHOLE_SIGNAL_RESTORED' && start != null) { band(x, tr.w, start, e.i); start = null; }
      }
      if (start != null) band(x, tr.w, start, ci);
    }
    tr._x = x; x += tr.w + 4;
  }
  // rig activity
  ctx.fillStyle = '#191a1d'; ctx.fillRect(x, 0, 34, H);
  for (let i = 0; i <= ci; i++) { ctx.fillStyle = STATE_COL[STATES[i]]; ctx.fillRect(x + 3, Y(i), 28, Math.max(1, Y(i + 1) - Y(i) + .5)); }
  x += 38;
  // daily report markers
  ctx.fillStyle = '#191a1d'; ctx.fillRect(x, 0, 30, H);
  const tNow = ROWS[ci].t;
  for (const d of S.ddr) {
    const k = ROWS.findIndex(r => r.t >= d.t); if (k < 0 || d.t > tNow) continue;
    const y = Y(k);
    ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(245,158,11,.30)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#3a2a0c'; ctx.strokeStyle = '#f59e0b'; rr(x + 5, y - 9, 20, 18, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.font = '700 11px Roboto, Arial'; ctx.textAlign = 'center'; ctx.fillText(d.n, x + 15, y + 4);
  }
  // alert markers
  for (const e of P.events) {
    if (!e.type.match(/RISING|LOST|FORECAST/)) continue;
    const tr = VIS.find(t => t.kind), y = Y(e.i), w = e.type === 'ECD_FORECAST';
    ctx.strokeStyle = w ? '#f2a33a' : '#f43f5e'; ctx.lineWidth = 1.2; ctx.setLineDash(w ? [4, 3] : []); ctx.beginPath(); ctx.moveTo(tr._x, y); ctx.lineTo(tr._x + tr.w, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = w ? '#2e2410' : '#3b1219'; rr(tr._x + 6, y - 22, tr.w - 12, 18, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = w ? '#fde68a' : '#fecdd3'; ctx.font = '500 10.5px Roboto, Arial'; ctx.textAlign = 'center';
    ctx.fillText(w ? L(`WATCH ${fmtT(e.t)} · limit in ~${e.eta} min`, `VIGIL. ${fmtT(e.t)} · límite en ~${e.eta} min`) : e.type === 'ECD_RISING' ? L(`ALERT ${fmtT(e.t)} · ECD > limit, rising`, `ALERTA ${fmtT(e.t)} · ECD > límite`) : L(`ALERT ${fmtT(e.t)} · MWD signal lost`, `ALERTA ${fmtT(e.t)} · señal MWD perdida`), tr._x + tr.w / 2, y - 9, tr.w - 16);   // squeeze to fit narrow tracks
  }
  // cursor
  const yc = Y(ci);
  ctx.strokeStyle = '#22c3d8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, yc); ctx.lineTo(TW, yc); ctx.stroke();
  const tk = $('#tkcur'); if (tk) { tk.style.top = (yc - 9) + 'px'; tk.textContent = fmtT(ROWS[ci].t); }
}
function band(x, w, a, b) { ctx.fillStyle = 'rgba(244,63,94,.18)'; ctx.fillRect(x, Y(a), w, Math.max(2, Y(b) - Y(a))); ctx.fillStyle = '#fb7185'; ctx.font = '500 10px Roboto, Arial'; ctx.textAlign = 'right'; if (Y(b) - Y(a) > 14) ctx.fillText('NO SIGNAL', x + w - 6, Y(a) + 12); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// ---------- wiring ----------
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    const k = t.dataset.k;
    showPanel(k);
  });
  document.querySelectorAll('.well').forEach(w => w.onclick = () => { if (!w.classList.contains('on')) { const el = $('#toast'); el.innerHTML = `<b>${w.dataset.n}</b><span>${L('This prototype replays CND-14 (Strive) and CND-12 (Ignite, Respect). The other wells feed Offset Lessons.', 'Este prototipo reproduce CND-14 (Strive) y CND-12 (Ignite, Respect). Los demás pozos alimentan Lecciones de pozos vecinos.')}</span>`; el.className = 'toast show info'; clearTimeout(P.toastT); P.toastT = setTimeout(() => el.className = 'toast', 2600); } });
  $('#play').onclick = () => play();
  $('#speed').onchange = e => { P.speed = +e.target.value; };
  $('#poa').onchange = e => { P.pauseOnAlert = e.target.checked; };
  const seek = ev => { const r = $('#scrub').getBoundingClientRect(); advanceTo(Math.round((ev.clientX - r.left) / r.width * (ROWS.length - 1)), true); };
  $('#scrub').onclick = seek;
  $('#cv').onclick = ev => { const r = $('#cv').getBoundingClientRect(); advanceTo(Math.round((ev.clientY - r.top) / H * (ROWS.length - 1)), true); };
  document.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); play(); } });
  window.addEventListener('resize', () => { if (SCENES[CUR_TAB] && S) { buildTracks(); readouts(); } resize(); });
  setup('S');
  showPanel('R');   // open in R·I·S·E order
});
function showPanel(k) {
  CUR_TAB = k;
  $('#toast').className = 'toast';
  if (!SCENES[k]) document.querySelectorAll('.well').forEach(w => w.classList.toggle('on', k === 'R' && w.dataset.n === 'CND-12'));
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.k === k));
  const live = !!SCENES[k];
  $('#appwrap').style.display = live ? '' : 'none'; $('#panel').style.display = live ? 'none' : '';
  ['#histcard', '#logcard', '#more'].forEach(id => $(id).style.display = live ? '' : 'none');
  $('#sidecard').style.display = 'none';
  $('#alertcard').style.display = live ? '' : 'none';
  $('#reason').style.display = 'none'; $('#quality').style.display = 'none';
  if (k !== 'R') stopR();
  if (live) { setup(k); return; }
  pause();
  (k === 'R' ? renderR : renderE)();
}

// ---------- Dev Center code drawer: the real Corva app source, shipped inside the page ----------
/* global SRC */
const D = {f: 'lambda', ev: null};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function hlPy(line) {
  const out = []; let m; const re = /(#.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(@\w+)|\b(def|class|return|if|elif|else|for|in|not|and|or|is|None|True|False|import|from|as|with|while|lambda|yield|assert)\b|\b(\d+(?:\.\d+)?)\b|\b(stream|StreamTimeEvent|StreamTimeRecord|Api|Cache|Logger|insert_data|app_runner|UserRedisSdk)\b/g;
  let last = 0;
  while ((m = re.exec(line))) {
    out.push(esc(line.slice(last, m.index)));
    const cls = m[1] ? 'cm' : m[2] ? 'st' : m[3] ? 'dc' : m[4] ? 'kw' : m[5] ? 'nu' : 'sdk';
    out.push(`<span class="${cls}">${esc(m[0])}</span>`); last = re.lastIndex;
  }
  out.push(esc(line.slice(last))); return out.join('');
}
const HOT = { // which lines light up for each alert type
  ECD_RISING: {rules: ['if not self.active and s > ECD_LIMIT', "return {'type': 'ECD_RISING'"], lambda: ['api.insert_data(']},
  ECD_FORECAST: {rules: ['ok = s < ECD_LIMIT and b > 0', "return {'type': 'ECD_FORECAST'"], lambda: ['api.insert_data(']},
  ECD_CLEARED: {rules: ['if self.active and s < ECD_LIMIT - ECD_CLEAR', "return {'type': 'ECD_CLEARED'"], lambda: ['api.insert_data(']},
  DOWNHOLE_SIGNAL_LOST: {rules: ['if not self.lost and self.quiet >= SIG_LOST_MIN', "return {'type': 'DOWNHOLE_SIGNAL_LOST'"], lambda: ['api.insert_data(']},
  DOWNHOLE_SIGNAL_RESTORED: {rules: ['if self.back >= SIG_BACK_MIN', "return {'type': 'DOWNHOLE_SIGNAL_RESTORED'"], lambda: ['api.insert_data(']},
};
const SDK_LINES = ['from corva import', '@stream', 'def lambda_handler', "cache.get('state')", "cache.set('state'", 'api.insert_data(', 'Logger.info('];
function record(ev) {
  const r = ROWS[ev.i], ts = Math.round(Date.parse(r.t + ':00Z') / 1000) - 7200;
  const data = Object.fromEntries(Object.entries(ev).filter(([k]) => k !== 'i'));
  data.bit_depth = r.bit; data.hole_depth = r.hole;
  return JSON.stringify([{asset_id: 12, company_id: 1, timestamp: ts, version: 1, data}], null, 2);
}
function renderCode() {
  document.querySelectorAll('.dtab').forEach(t => t.classList.toggle('on', t.dataset.f === D.f));
  const ev = D.ev, el = $('#code'); let lines, note, hot = [], hot2 = [];
  if (D.f === 'tests') {
    el.className = 'code term';
    el.innerHTML = SRC.tests.split('\n').map(l => `<span class="l">${esc(l).replace(/PASSED/g, '<span class="ok">PASSED</span>').replace(/(\d+ passed)/, '<span class="ok">$1</span>')}</span>`).join('');
    $('#dnote').innerHTML = 'Real output of <b>pytest</b> on this build: Corva\'s own <b>app_runner</b> fixture runs the handler on the real F-12 data, batch by batch, with state kept in the Corva cache.'; return;
  }
  if (D.f === 'record') {
    el.className = 'code';
    const evs = P.events.filter(e => S.types.test(e.type)); const e = ev || evs[evs.length - 1];
    lines = e ? record(e).split('\n') : ['# No alert yet in this replay — press ▶ and wait for the first one.'];
    el.innerHTML = lines.map(l => `<span class="l">${hlPy(l)}</span>`).join('');
    $('#dnote').innerHTML = e ? `Record written by <b>api.insert_data('condor', 'drilling-alerts', …)</b> for the ${fmtT(e.t)} alert — what the client view and the alert history read.` : 'Alert records written to the company dataset <b>condor#drilling-alerts</b>.'; return;
  }
  el.className = 'code';
  lines = SRC[D.f].split('\n');
  const marks = ev ? (HOT[ev.type][D.f] || []) : [];
  lines.forEach((l, k) => { if (marks.some(m => l.includes(m))) hot.push(k); if (D.f === 'lambda' && SDK_LINES.some(m => l.includes(m))) hot2.push(k); });
  let inDoc = false;
  el.innerHTML = lines.map((l, k) => {
    const tq = (l.match(/"""/g) || []).length; let body;
    if (inDoc || tq) { body = `<span class="st">${esc(l)}</span>`; if (tq % 2) inDoc = !inDoc; } else body = hlPy(l);
    return `<span class="l${hot.includes(k) ? ' hot' : hot2.includes(k) ? ' hot2' : ''}" id="ln${k}">${body || ' '}</span>`;
  }).join('');
  note = D.f === 'lambda' ? 'The Corva stream app itself. <b>Highlighted</b>: corva-sdk — the <b>@stream</b> decorator, <b>StreamTimeEvent</b>, the app <b>cache</b> and <b>api.insert_data</b>.'
                          : 'The detection rules. The browser runs a 1:1 JavaScript copy, and a test checks both raise identical alerts.';
  if (ev) note = `<span style="color:#fb7185">● ${fmtT(ev.t)} — ${ALERT_COPY[ev.type](ev).m}.</span> The lines that fired it are marked in red. ` + note;
  $('#dnote').innerHTML = note;
  if (hot.length) setTimeout(() => $('#ln' + hot[0]).scrollIntoView({block: 'center', behavior: 'smooth'}), 60);
}
function openCode(f, ev) { D.f = f || D.f; D.ev = ev || null; $('#drawer').classList.add('open'); renderCode(); }
window.addEventListener('DOMContentLoaded', () => {
  $('#codebtn').onclick = () => openCode('lambda'); $('#devchip').onclick = () => openCode('lambda');
  $('#dclose').onclick = () => $('#drawer').classList.remove('open');
  document.querySelectorAll('.dtab').forEach(t => t.onclick = () => { D.f = t.dataset.f; renderCode(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#drawer').classList.remove('open'); });
});

// ================= v2 · Empower · Offset Lessons =================
const OCL_T = {pack: {c: '#f2a33a', n: ['Pack-off / tight hole', 'Empaquetamiento / hueco apretado'], a: ['Back-ream and circulate bottoms-up through the interval; pump out of hole with rotation', 'Repasar hacia arriba y circular fondo arriba en el intervalo; sacar bombeando con rotación']},
  over: {c: '#f87171', n: ['Overpull', 'Sobretensión'], a: ['Set an overpull limit (≈15 t / 33 klbf) and work tight spots with rotation instead of pulling', 'Fijar un límite de sobretensión (≈15 t / 33 klbf) y trabajar los puntos apretados con rotación en vez de tensionar']},
  loss: {c: '#60a5fa', n: ['Mud losses', 'Pérdidas de lodo'], a: ['Have LCM on location; flow-check and watch static losses at the shoe', 'Tener LCM en locación; hacer flow-check y vigilar pérdidas estáticas en el zapato']},
  ecd: {c: '#34d399', n: ['High ECD', 'ECD alta'], a: ['Watch ECD vs. limit while tripping (ECD Early Warning tab) and control pulling speed', 'Vigilar la ECD contra el límite al viajar (pestaña Alerta temprana de ECD) y controlar la velocidad de sacada']},
  sig: {c: '#c084fc', n: ['MWD signal', 'Señal MWD'], a: ['Plan pump rates that keep the MWD in sync; keep last good LAS ready for the client', 'Planear caudales que mantengan el MWD sincronizado; tener listo el último LAS bueno para el cliente']}};
const OCL = new Proxy({}, {get: (_, k) => OCL_T[k] && {c: OCL_T[k].c, n: L(...OCL_T[k].n), a: L(...OCL_T[k].a)}, ownKeys: () => Reflect.ownKeys(OCL_T), getOwnPropertyDescriptor: () => ({enumerable: true, configurable: true})});
const E = {sel: null, reveal: false};
function zonesFor(evs) {
  const out = [], O = DATA.O; let cur = null;
  for (let d = O.lo; d <= O.hi; d += 10) {
    const inWin = evs.filter(e => e.md >= d - 50 && e.md < d + 50), wells = new Set(inWin.map(e => e.w));
    const hot = wells.size >= 2 || (wells.size === 1 && inWin.length >= 3);
    if (hot) { if (!cur) cur = {a: d, b: d, ev: []}; cur.b = d; } else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  for (const z of out) { z.a = Math.max(O.lo, z.a - 50); z.b = Math.min(O.hi, z.b + 50); z.ev = evs.filter(e => e.md >= z.a && e.md <= z.b); z.wells = [...new Set(z.ev.map(e => e.w))]; }
  return out;
}
function renderE() {
  const O = DATA.O, offs = [...new Set(O.events.filter(e => e.w !== O.target).map(e => e.w))].sort();
  if (!E.sel) E.sel = new Set(offs);
  const evs = O.events.filter(e => e.w !== O.target && E.sel.has(e.w)), tgt = O.events.filter(e => e.w === O.target);
  const zones = zonesFor(evs);
  const cols = [...offs.filter(w => E.sel.has(w)), O.target], W = 560, Hh = NARROW() ? 460 : Math.max(380, ($('#panel').clientHeight || 760) - 170), top = 26, left = 54, cw = (W - left - 10) / cols.length;
  const Yd = md => top + (md - O.lo) / (O.hi - O.lo) * (Hh - top - 8);
  let g = `<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" font-family="Roboto, Arial" class="esvg">`;
  for (let d = O.lo; d <= O.hi; d += 100) g += `<line x1="${left}" x2="${W - 10}" y1="${Yd(d)}" y2="${Yd(d)}" stroke="#2a2c30"/><text x="${left - 8}" y="${Yd(d) + 4}" fill="#7d828b" font-size="10.5" text-anchor="end" font-family="Roboto Mono">${fq('len', d)}</text>`;
  g += `<text x="${left - 8}" y="14" fill="#7d828b" font-size="10" text-anchor="end">MD (${un('len')})</text>`;
  zones.forEach(z => g += `<rect x="${left}" y="${Yd(z.a)}" width="${W - left - 10}" height="${Yd(z.b) - Yd(z.a)}" fill="#f2a33a" fill-opacity=".09" stroke="#f2a33a" stroke-opacity=".35" stroke-dasharray="4 4"/>`);
  cols.forEach((w, i) => {
    const x = left + i * cw, isT = w === O.target;
    g += `<rect x="${x + 3}" y="${top}" width="${cw - 6}" height="${Hh - top - 8}" fill="${isT ? '#13343a' : '#191a1d'}" fill-opacity="${isT ? .35 : 1}" rx="2"/>`;
    g += `<text x="${x + cw / 2}" y="16" fill="${isT ? '#5ee0f0' : '#c9ccd1'}" font-size="11" text-anchor="middle" font-weight="500">${w}</text>`;
    const list = isT ? (E.reveal ? tgt : []) : evs.filter(e => e.w === w);
    list.forEach((e, j) => {
      const y = Yd(e.md), cx = x + cw / 2 + ((j % 3) - 1) * 9;
      g += `<circle class="evd" data-w="${e.w}" data-i="${O.events.indexOf(e)}" cx="${cx}" cy="${y}" r="${isT ? 6.5 : 5.5}" fill="${OCL[e.k].c}" stroke="${isT ? '#fff' : '#111214'}" stroke-width="${isT ? 1.6 : 1}" style="cursor:pointer"/>`;
    });
    if (isT && !E.reveal) g += `<text x="${x + cw / 2}" y="${Hh / 2}" fill="#5ee0f0" font-size="11" text-anchor="middle" opacity=".7">${L('planned', 'planeado')}</text><text x="${x + cw / 2}" y="${Hh / 2 + 14}" fill="#5ee0f0" font-size="11" text-anchor="middle" opacity=".7">${L('17½" section', 'sección 17½"')}</text>`;
  });
  g += '</svg>';
  const hit = tgt.filter(e => zones.some(z => e.md >= z.a - 25 && e.md <= z.b + 25));
  const lessons = zones.map(z => {
    const kinds = [...new Set(z.ev.map(e => e.k))], ex = z.ev.find(e => e.k === 'pack') || z.ev[0];
    const hitHere = E.reveal && tgt.some(e => e.md >= z.a - 25 && e.md <= z.b + 25);
    return `<div class="les${hitHere ? ' hit' : ''}"><div class="z">${fq('len', z.a)}–${fqu('len', z.b)} MD <small>· ${z.ev.length} ${L('events', 'eventos')} · ${z.wells.join(', ')}</small></div>
      <ul>${kinds.map(k => `<li><span style="color:${OCL[k].c}">●</span> <b style="font-weight:500">${OCL[k].n}:</b> ${OCL[k].a}</li>`).join('')}</ul>
      <div class="ev">“${ex.x.slice(0, 150)}${ex.x.length > 150 ? '…' : ''}” — ${ex.w}, ${L('daily report', 'parte diario')} ${ex.d}</div>${hitHere ? '<div class="ev" style="color:#fb7185">● ' + L('CND-15A hit this interval', 'CND-15A tuvo problemas en este intervalo') + '</div>' : ''}</div>`;
  }).join('');
  $('#panel').innerHTML = `<div class="ab"><span class="nm"><span class="warn">!</span>${L('Offset Lessons', 'Lecciones de pozos vecinos')} ▾</span><span class="ic">☰</span><span class="dd tpl">Template: <b>CÓNDOR · PRE-SPUD REVIEW</b> ▾</span><span class="dd">${L('Depth', 'Profundidad')} ▾</span><span class="dd">${L('Next well', 'Siguiente pozo')}: <b style="color:#5ee0f0;font-weight:500">${O.target}</b> · ${L('17½" section', 'sección 17½"')}</span><span class="sp"></span><button class="codebtn" id="codebtn2">&lt;/&gt; Code</button><span class="ic">⚙</span></div>
   <div class="pbody"><div class="pcol" style="flex:none;width:${W + 24}px"><div class="ph">${L('Offset wells · real daily reports written before', 'Pozos vecinos · partes diarios reales escritos antes de')} ${O.target} <span style="flex:1"></span></div>
     <div class="chipsel" id="offsel">${offs.map(w => `<span class="${E.sel.has(w) ? 'on' : ''}" data-w="${w}">${w}</span>`).join('')}<span class="tg2">${O.target} · ${L('next', 'siguiente')}</span></div>
     <div class="ewrap" style="margin-top:8px">${g}</div>
     <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:4px">${Object.values(OCL).map(c => `<span class="lg"><i style="background:${c.c};border-radius:50%"></i>${c.n}</span>`).join('')}<span class="lg dim">${L('hover a dot to read the report', 'pasa el mouse por un punto para leer el parte')}</span></div></div>
    <div class="pcol" style="flex:1"><div class="ph">${L('Lessons → pre-spud checklist', 'Lecciones → checklist antes de perforar')}</div>
     <div style="font-size:12px;color:#a3a7ae;margin-bottom:10px;line-height:1.45">${L(`Intervals where at least two offsets (or one offset, repeatedly) reported trouble. Each becomes a checklist item before ${O.target} reaches it.`, `Intervalos donde al menos dos pozos vecinos (o uno, varias veces) reportaron problemas. Cada uno se vuelve un ítem del checklist antes de que ${O.target} llegue ahí.`)}</div>
     ${lessons || '<div class="ev">' + L('Select at least one offset well.', 'Selecciona al menos un pozo vecino.') + '</div>'}
     <button class="rv" id="reveal">${E.reveal ? L('↺ Hide what happened', '↺ Ocultar lo que pasó') : L('▶ Reveal what happened on ', '▶ Revelar lo que pasó en ') + O.target}</button>
     ${E.reveal ? `<div class="les hit" style="margin-top:10px"><div class="z">${L(`${hit.length} of ${tgt.length} trouble events on ${O.target} fell inside or within 25 m of the flagged intervals — a retrospective comparison`, `${hit.length} de ${tgt.length} eventos de problema de ${O.target} quedaron dentro o a menos de 25 m de los intervalos marcados — comparación retrospectiva`)}</div><div class="ev">${L('Its own daily reports (Dec 2008)', 'Sus propios partes diarios (dic. 2008)')}: ${tgt.map(e => `${OCL[e.k].n.toLowerCase()} ${L('at', 'a')} ${fqu('len', e.md)}`).join(' · ')}. ${L('The lesson was already written in the offsets.', 'La lección ya estaba escrita en los pozos vecinos.')}</div></div>` : ''}
    </div></div>
   <div class="foot2" style="padding-left:16px"><span class="lg dim">${L('Source: Equinor Volve daily drilling reports (real text, keyword-classified, statements like “no overpull” excluded) · depth window', 'Fuente: partes diarios de perforación de Volve, Equinor (texto real, clasificado por palabras clave, excluyendo frases como “no overpull”) · ventana de profundidad')} ${fq('len', O.lo)}–${fqu('len', O.hi)} MD</span></div>`;
  $('#story').innerHTML = '<div class="vtag">E · High Agency</div>' + L(`<p>The client used positive-pulse telemetry in a phase that didn't need extra logging data. On my own initiative I recommended EM telemetry, based on my experience in a nearby well. Engineering approved it; survey waits went down and the phase finished faster.</p><p class="q">“I used what I learned in one well to create value in the next.” — Alejandra</p>`,
    `<p>El cliente usaba telemetría de pulso positivo en una fase que no necesitaba datos de registro adicionales. Por iniciativa propia recomendé telemetría EM, con base en mi experiencia en un pozo cercano. Ingeniería la aprobó; bajaron las esperas por surveys y la fase terminó más rápido.</p><p class="q">“Usé lo que aprendí en un pozo para crear valor en el siguiente.” — Alejandra</p>`);
  renderImpact('E');
  document.querySelectorAll('#offsel span[data-w]').forEach(s => s.onclick = () => { const w = s.dataset.w; E.sel.has(w) ? E.sel.delete(w) : E.sel.add(w); renderE(); });
  $('#reveal').onclick = () => { E.reveal = !E.reveal; renderE(); };
  $('#codebtn2').onclick = () => openCode('lambda');
  document.querySelectorAll('.evd').forEach(c => {
    c.onmousemove = ev => { const e = DATA.O.events[+c.dataset.i], t = $('#tip'); t.style.display = 'block'; t.style.left = Math.max(6, Math.min(ev.clientX + 14, innerWidth - 370)) + 'px'; t.style.top = (ev.clientY + 12) + 'px'; t.innerHTML = `<b>${e.w} · ${fqu('len', e.md)} · ${OCL[e.k].n}</b><br>${e.x}<br><span style="color:#7d828b">Daily report ${e.d} · Volve ${e.v}</span>`; };
    c.onmouseleave = () => $('#tip').style.display = 'none';
    c.onclick = ev => { c.onmousemove(ev); clearTimeout(c._t); c._t = setTimeout(() => $('#tip').style.display = 'none', 4000); };   // touch screens
  });
}

// ================= v2 · Respect · Client Data View =================
const RV = {share: {traces: true, alerts: true, ddr: true, las: true}, req: null, audit: []};
const nowStr = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
function audit(msg) { RV.audit.unshift(`<div><b>${nowStr()}</b> ${msg}</div>`); }
function lasFile() {
  const rows = DATA.I.filter(r => r.gr != null && r.bit != null && r.hole != null && r.hole - r.bit < 1).sort((a, b) => a.bit - b.bit);
  const seen = new Set(), body = [];
  for (const r of rows) { const d = r.bit.toFixed(2); if (seen.has(d)) continue; seen.add(d); body.push(`${d.padStart(10)} ${r.gr.toFixed(2).padStart(10)} ${(r.ecd ?? -999.25).toFixed(4).padStart(10)}`); }
  return `~VERSION INFORMATION\n VERS.   2.0 : CWLS LOG ASCII STANDARD - VERSION 2.0\n WRAP.   NO  : ONE LINE PER DEPTH STEP\n~WELL INFORMATION\n STRT.M ${body[0].trim().split(/\s+/)[0]} : START DEPTH\n STOP.M ${body[body.length - 1].trim().split(/\s+/)[0]} : STOP DEPTH\n NULL.  -999.25 : NULL VALUE\n COMP.  CONDOR ENERGY (FICTIONAL DEMO OPERATOR) : COMPANY\n WELL.  CND-12 : WELL\n FLD .  LLANOS & MAGDALENA MEDIO DEMO FIELD : FIELD\n SRCE.  EQUINOR VOLVE OPEN DATA, WELL 15/9-F-12 (12 1/4in SECTION) : SOURCE\n~CURVE INFORMATION\n DEPT.M      : BIT DEPTH (ON BOTTOM)\n GR  .GAPI   : GAMMA RAY (MWD, 1-MIN MEDIAN)\n ECD .G/CM3  : EQUIVALENT CIRCULATING DENSITY (MWD)\n~A        DEPT         GR        ECD\n${body.join('\n')}\n`;
}
const RP = {i: 0, timer: null, det: null, ev: []};
function stopR() { clearInterval(RP.timer); RP.timer = null; }
const PLAIN = {
  ECD_RISING: e => ['bad', '!', L('Hole-cleaning issue detected', 'Problema de limpieza del hueco detectado'), L(`ECD ${fqu('dens', e.ecd, 3)} is above the ${fqu('dens', R.ECD_LIMIT, UNITS === 'US' ? 3 : 2)} limit and rising. The crew is circulating to clean the hole.`, `La ECD (${fqu('dens', e.ecd, 3)}) está sobre el límite de ${fqu('dens', R.ECD_LIMIT, UNITS === 'US' ? 3 : 2)} y subiendo. La cuadrilla está circulando para limpiar el hueco.`)],
  ECD_CLEARED: e => ['good', '✓', L('Resolved', 'Resuelto'), L(`ECD back to ${fqu('dens', e.ecd, 3)}, under the limit. Hole cleaning worked.`, `La ECD volvió a ${fqu('dens', e.ecd, 3)}, bajo el límite. La limpieza funcionó.`)],
};
function flowSvg() {
  const sh = RV.share, on = k => sh[k] ? 'on' : 'off';
  const node = (x, y, w, t, s, hot) => `<g class="node${hot ? ' hot' : ''}"><rect x="${x}" y="${y}" width="${w}" height="34" rx="4"/><text x="${x + w / 2}" y="${y + 14}" fill="#e6e7e9" font-size="10.5" text-anchor="middle" font-weight="500">${t}</text><text x="${x + w / 2}" y="${y + 27}" fill="#8b8f97" font-size="9" text-anchor="middle">${s}</text></g>`;
  const lanes = [['traces', '#22d3ee', L('drilling data', 'datos de perforación')], ['alerts', '#f87171', L('alerts', 'alertas')], ['ddr', '#fbbf24', L('daily report', 'parte diario')], ['las', '#a3e635', L('LAS file', 'archivo LAS')]];
  let g = `<svg width="330" height="226" viewBox="0 0 330 226">`;
  g += `<path class="pipe on" stroke="#5ee0f0" d="M60 34 L60 62"/><path class="pipe on" stroke="#5ee0f0" d="M60 96 L60 124"/>`;
  g += `<path class="pipe on" stroke="#5ee0f0" d="M110 141 C150 141 150 32 196 32"/>`;
  lanes.forEach(([k, c, t], j) => { const y = 96 + j * 22; g += `<path class="pipe ${on(k)}" stroke="${c}" d="M110 141 C150 141 160 ${y} 196 ${y}" /><text x="150" y="${y - 3}" fill="${sh[k] ? c : '#4b5058'}" font-size="9">${t}</text>`; });
  g += `<path class="pipe on" stroke="#fb7185" stroke-dasharray="3 5" d="M60 158 L60 196 L196 196" opacity=".7"/><text x="70" y="191" fill="#fb7185" font-size="9">${L('raw LWD · only via request', 'LWD crudo · solo por solicitud')}</text>`;
  g += node(10, 0, 100, L('Rig sensors', 'Sensores del taladro'), 'WITS · MWD') + node(10, 62, 100, 'corva-sdk app', 'condor.drilling-watch', true) + node(10, 124, 100, L('Alert dataset', 'Dataset de alertas'), 'condor#drilling-alerts');
  g += node(196, 15, 124, L('Drilling office', 'Oficina de perforación'), L('sees everything', 've todo')) + node(196, 108, 124, L('Client portal', 'Portal del cliente'), L('sees what you share', 've lo que compartes'), true) + node(196, 179, 124, L('🔒 Cóndor geology', '🔒 Geología Cóndor'), L('approves raw logs', 'aprueba registros crudos'));
  return g + '</svg>';
}
function renderR() {
  const sh = RV.share;
  const items = [['traces', L('Real-time drilling data', 'Datos de perforación en tiempo real')], ['alerts', L('Alerts, in plain language', 'Alertas, en lenguaje simple')], ['ddr', L('Daily report summary', 'Resumen del parte diario')], ['las', L('Last good LAS file', 'Último archivo LAS bueno')]];
  const blk = (k, label, inner, id) => `<div class="blk${sh[k] ? '' : ' redact'}" id="${id}"><div class="bk">${label}</div><div class="inner">${inner}</div><div class="lockov"><span>${L('🔒 Not shared by Cóndor', '🔒 Cóndor no lo comparte')}</span></div></div>`;
  $('#panel').innerHTML = `<div class="ab"><span class="nm"><span class="warn">!</span>${L('Client Data View', 'Vista del cliente')} ▾</span><span class="ic">☰</span><span class="dd tpl">Template: <b>CÓNDOR · PARTNER SHARING</b> ▾</span><span class="dd">${L('Well', 'Pozo')}: CND-12</span><span class="sp"></span><button class="codebtn" id="codebtn2">&lt;/&gt; Code</button><span class="ic">⚙</span></div>
   <div class="pbody"><div class="pcol" style="flex:none;width:360px"><div class="ph">${L('Data flow · what reaches the client', 'Flujo de datos · lo que llega al cliente')}</div><div class="flow" id="flow">${flowSvg()}</div>
     ${items.map(([k, t]) => `<div class="sw compact"><div class="tg${sh[k] ? ' on' : ''}" data-k="${k}"></div><div class="t">${t}</div></div>`).join('')}
     <div class="sw compact"><div class="tg lock"></div><div class="t">${L('Raw LWD logs', 'Registros LWD crudos')} <span class="lockb">${L('RESTRICTED', 'RESTRINGIDO')}</span></div></div>
     <div class="ph" style="margin-top:12px">${L('Audit trail · who shared what', 'Auditoría · quién compartió qué')}</div><div class="audit" id="audit">${RV.audit.join('') || '<div>' + L('No changes yet in this session.', 'Sin cambios en esta sesión.') + '</div>'}</div></div>
    <div class="pcol" style="flex:1;background:#2a2c30;position:relative"><div class="ph">${L('Preview · client portal', 'Vista previa · portal del cliente')} <span class="chip" style="text-transform:none;letter-spacing:0">${L('read-only', 'solo lectura')}</span></div>
     <div class="cv2"><div class="hd"><img src="${document.querySelector('.nav img').src}"><div><b>CND-12 · ${L('Partner portal', 'Portal del socio')}</b><br><span>${L('Cóndor Energy · Llanos demo field', 'Cóndor Energy · campo demo Llanos')}</span></div><span class="live"><i></i>${L('HISTORICAL REPLAY', 'REPLAY HISTÓRICO')} <span id="cp_clock" class="mono"></span></span></div>
      ${blk('traces', L('Well status', 'Estado del pozo'), `<div class="tiles"><div class="tile"><span>${L('Hole depth', 'Prof. del hueco')}</span><b id="cp_hole">–</b></div><div class="tile"><span>${L('Bit depth', 'Prof. de la broca')}</span><b id="cp_bit">–</b></div><div class="tile" id="cp_ecdt"><span>${L('ECD (limit ', 'ECD (límite ')}${fqu('dens', R.ECD_LIMIT, UNITS === 'US' ? 3 : 2)})</span><b id="cp_ecd">–</b></div><div class="tile"><span>${L('Operation', 'Operación')}</span><b id="cp_op" style="font-size:13px;margin-top:4px">–</b></div></div><div id="cp_chart" style="margin-top:8px"></div>`, 'b_tr')}
      ${blk('alerts', L('Alerts', 'Alertas'), `<div class="feed" id="cp_feed"><div class="hidden">${L('No alerts so far — all parameters normal.', 'Sin alertas por ahora — todos los parámetros normales.')}</div></div>`, 'b_al')}
      ${blk('ddr', L('From the daily report', 'Del parte diario'), `<div id="cp_ddr" class="hidden">${L('Waiting for the next report entry…', 'Esperando la próxima entrada del parte…')}</div>`, 'b_dd')}
      <div class="blk"><div class="bk">${L('Files', 'Archivos')}</div><div style="display:flex;gap:8px;flex-wrap:wrap">${sh.las ? '<button id="lasbtn">⤓ CND-12_MWD_GR_ECD.las</button>' : '<span class="hidden">' + L('🔒 LAS not shared.', '🔒 LAS no compartido.') + '</span>'}<button class="req" id="reqbtn">${L('🔒 Raw LWD logs · request access', '🔒 Registros LWD crudos · solicitar acceso')}</button></div>
       ${RV.req ? `<div class="reqst">${L(`Request ${RV.req.id} · sent ${RV.req.t}. We can't share raw LWD logs directly — your request was routed to Cóndor geology, who own that data. You'll get an answer through this portal.`, `Solicitud ${RV.req.id} · enviada ${RV.req.t}. No podemos compartir registros LWD crudos directamente — tu solicitud fue enviada a geología de Cóndor, dueña de esos datos. Recibirás la respuesta por este portal.`)}</div>` : ''}</div>
     </div><div class="toastc" id="cp_toast"></div></div></div>`;
  $('#story').innerHTML = '<div class="vtag">R · Transparency</div>' + L(`<p>A client asked me for well logs restricted to authorized personnel. I told them openly I couldn't share them without authorization, and escalated the request to my coordinator, who contacted geology. It went through the proper channels, and we kept the client's trust.</p><p class="q">“A clear, honest ‘not this way — here's the right channel’ builds more trust than a vague answer.” — Alejandra</p>`,
    `<p>Un cliente me pidió registros de pozo restringidos a personal autorizado. Le dije abiertamente que no podía compartirlos sin autorización y escalé la solicitud a mi coordinador, que contactó a geología. Siguió el canal correcto y mantuvimos la confianza del cliente.</p><p class="q">“Un ‘por aquí no — este es el canal correcto’, claro y honesto, genera más confianza que una respuesta vaga.” — Alejandra</p>`);
  renderImpact('R');
  document.querySelectorAll('.tg[data-k]').forEach(t => t.onclick = () => { const k = t.dataset.k; sh[k] = !sh[k]; audit(L(`${sh[k] ? 'shared' : 'unshared'} “${items.find(i => i[0] === k)[1]}” with client`, `${sh[k] ? 'compartió' : 'dejó de compartir'} “${items.find(i => i[0] === k)[1]}” con el cliente`)); renderR(); });
  if ($('#lasbtn')) $('#lasbtn').onclick = async () => {
    const filename = 'CND-12_MWD_GR_ECD.las', data = lasFile();
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) await dl.save({filename, data});
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: 'text/plain'})); a.download = filename; a.click(); }
      audit(L('client downloaded ', 'el cliente descargó ') + filename);
    } catch (e) { audit('download of ' + filename + ' was not completed'); }
    renderR();
  };
  $('#reqbtn').onclick = () => { if (!RV.req) { RV.req = {id: '#' + (1000 + Math.floor(Math.random() * 9000)), t: nowStr()}; audit(L(`client requested raw LWD logs → routed to Cóndor geology (${RV.req.id})`, `el cliente solicitó registros LWD crudos → enviado a geología de Cóndor (${RV.req.id})`)); } renderR(); };
  $('#codebtn2').onclick = () => openCode('lambda');
  if (!RP.timer) { RP.i = 0; RP.det = new EcdDetector(); RP.ev = []; }
  paintR(true);
  if (!RP.timer) RP.timer = setInterval(() => { RP.i++; if (RP.i >= DATA.S12.length) { RP.i = 0; RP.det = new EcdDetector(); RP.ev = []; } stepR(); paintR(false); }, 110);
}
const STATES_S = () => (RP._st ||= rigStates(DATA.S12));
function stepR() { const r = DATA.S12[RP.i], e = RP.det.step(r.t, r.ecd); if (e) { e.i = RP.i; RP.ev.unshift(e); RP.fresh = e; } }
function paintR(full) {
  if (!$('#cp_clock')) return stopR();
  const rows = DATA.S12, r = rows[RP.i], sh = RV.share;
  $('#cp_clock').textContent = fmtT(r.t);
  $('#cp_hole').textContent = r.hole != null ? fqu('len', r.hole) : '–';
  $('#cp_bit').textContent = r.bit != null ? fqu('len', r.bit) : '–';
  let j = RP.i; while (j > 0 && rows[j].ecd == null) j--;
  const ev = rows[j].ecd; $('#cp_ecd').textContent = ev != null ? fqu('dens', ev) : '–';
  $('#cp_ecdt').classList.toggle('warn', RP.det.active);
  $('#cp_op').textContent = STATES_S()[RP.i];
  // chart
  const W = Math.max(300, ($('#cp_chart').clientWidth || 420)), Hc = 92, X = i => i / (rows.length - 1) * W, Y = v => Hc - 6 - (Math.min(Math.max(v, 1.375), 1.425) - 1.375) / 0.05 * (Hc - 12);
  const pts = []; for (let k = 0; k <= RP.i; k++) if (rows[k].ecd != null) pts.push(`${X(k).toFixed(1)},${Y(rows[k].ecd).toFixed(1)}`);
  const marks = RP.ev.filter(e => e.type === 'ECD_RISING').map(e => `<circle cx="${X(e.i)}" cy="${Y(e.ecd)}" r="5" fill="#ef4444" stroke="#fff" stroke-width="1.5"/>`).join('');
  $('#cp_chart').innerHTML = `<svg width="${W}" height="${Hc}" viewBox="0 0 ${W} ${Hc}" style="max-width:100%;height:auto"><rect width="${W}" height="${Hc}" fill="#f8fafc" rx="4"/><line x1="0" x2="${W}" y1="${Y(R.ECD_LIMIT)}" y2="${Y(R.ECD_LIMIT)}" stroke="#ef4444" stroke-dasharray="5 4"/><text x="${W - 4}" y="${Y(R.ECD_LIMIT) - 4}" font-size="9.5" fill="#ef4444" text-anchor="end">${L('limit', 'límite')} ${fqu('dens', R.ECD_LIMIT, UNITS === 'US' ? 3 : 2)}</text>${pts.length > 1 ? `<path d="M${pts.join(' L')}" fill="none" stroke="#0e7490" stroke-width="1.6"/>` : ''}${marks}<line x1="${X(RP.i)}" x2="${X(RP.i)}" y1="0" y2="${Hc}" stroke="#0e7490" stroke-opacity=".35"/></svg>`;
  // feed
  if (full || RP.fresh) {
    $('#cp_feed').innerHTML = RP.ev.length ? RP.ev.slice(0, 4).map(e => { const [c, ic, t, d] = PLAIN[e.type](e); return `<div class="it ${c}"><div class="ic2">${ic}</div><div class="tx"><b style="font-weight:500">${t}</b> <span class="mono" style="color:#6b7280;font-size:11px">· ${fmtT(e.t)}</span><small>${d}</small></div></div>`; }).join('') : '<div class="hidden">No alerts so far — all parameters normal.</div>';
    if (RP.fresh && sh.alerts && !full) { const t = $('#cp_toast'), [c, , tt] = PLAIN[RP.fresh.type](RP.fresh); t.textContent = `🔔 ${L('Client notified', 'Cliente notificado')} · ${tt} · ${fmtT(RP.fresh.t)}`; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); audit(L(`client notified: ${tt.toLowerCase()} (${fmtT(RP.fresh.t)} rig time)`, `cliente notificado: ${tt.toLowerCase()} (${fmtT(RP.fresh.t)} hora del taladro)`)); $('#audit').innerHTML = RV.audit.join(''); }
    RP.fresh = null;
  }
  const dd = SCENES.S.ddr.filter(d => d.t <= r.t);
  const key = String(dd.length);
  if ($('#cp_ddr').dataset.n !== key) { $('#cp_ddr').dataset.n = key; $('#cp_ddr').className = dd.length ? '' : 'hidden'; $('#cp_ddr').innerHTML = dd.length ? dd.slice(-2).reverse().map(d => `<div class="al" style="color:#374151;animation:slidein .45s"><i style="color:#92400e">${fmtT(d.t)}</i>${d.x}</div>`).join('') : L('Waiting for the next report entry…', 'Esperando la próxima entrada del parte…'); }
}

// ================= v3 · Business impact (same 4 criteria as Aleja's interview board) =================
const IMPACT_CRIT = [['cost', '$', ['Cost avoided', 'Costo evitado']], ['time', '⏱', ['Time optimized', 'Tiempo optimizado']], ['risk', '⚠', ['Risk anticipated', 'Riesgo anticipado']], ['trust', '✓', ['Reliability & trust', 'Confiabilidad y confianza']]];
const IMPACT_LVL = {R: {trust: 2, risk: 1}, I: {cost: 2, time: 1}, S: {risk: 2, cost: 1}, E: {time: 2, trust: 1}};
let DAYRATE = '';
const LAYERS = {
  R: [['I kept restricted logs in the proper channel and escalated', 'Mantuve los registros restringidos en el canal correcto y escalé'], ['Share by data type; restricted data only through approval', 'Compartir por tipo de dato; lo restringido solo con aprobación'], ['Simulated client portal', 'Portal de cliente simulado']],
  I: [['I ruled out surface causes before recommending a trip', 'Descarté causas de superficie antes de recomendar un viaje'], ['Downhole data lost while surface keeps arriving → Signal Watch', 'Datos de fondo perdidos y superficie llegando → Vigilancia de señal'], ['Real Volve replay · CND-12 MWD', 'Replay real de Volve · CND-12 MWD']],
  S: [['I saw ECD rising, ran hydraulics and recommended reaming + a cleaning pill', 'Vi la ECD subir, corrí hidráulicas y recomendé repasar + píldora de limpieza'], ['ECD trending to the limit → watch · above it and rising → alert', 'ECD con tendencia al límite → vigilancia · sobre él y subiendo → alerta'], ['Real Volve replay · CND-14, drilling', 'Replay real de Volve · CND-14, perforando']],
  E: [['What I learned in one well → EM telemetry in the next', 'Lo que aprendí en un pozo → telemetría EM en el siguiente'], ['Offset daily reports → a checklist before drilling', 'Partes de pozos vecinos → checklist antes de perforar'], ['Real Volve daily reports · CND-15A', 'Partes reales de Volve · CND-15A']],
};
function renderLayers(k) {
  const l = LAYERS[k], el = $('#layers'); if (!l || !el) return;
  const hd = L(['My decision in the field', 'The rule · Corva SDK app', 'The test · real data'], ['Mi decisión en campo', 'La regla · app con el SDK de Corva', 'La prueba · datos reales']);
  el.innerHTML = l.map((x, i) => `<div class="ly ly${i}"><b>${'①②③'[i]} ${hd[i]}</b><span>${L(...x)}</span>${i === 0 ? `<u class="seemine">${L('See my decision →', 'Ver mi decisión →')}</u>` : ''}</div>`).join('<i>→</i>');
  const sm = el.querySelector('.seemine'); if (sm) sm.onclick = () => { const c = $('#story').closest('.card'); c.scrollIntoView({behavior: 'smooth', block: 'start'}); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); };
}
function renderImpact(k) {
  renderLayers(k);
  const M = DATA.IMP, lv = IMPACT_LVL[k], n = x => x.toLocaleString('en-US');
  const crit = IMPACT_CRIT.map(([id, ic, lb]) => `<span class="ic3 l${lv[id] || 0}"><b>${ic}</b>${L(...lb)}</span>`).join('');
  const body = {
    S: [L('Stuck-pipe risk cut early', 'Riesgo de pega cortado a tiempo'), L('(Alejandra\'s case)', '(caso de Alejandra)'),
      `<div class="ladder">${L(['Rising ECD', 'Stuck pipe', 'Fishing', 'Lost hole', 'Sidetrack'], ['ECD subiendo', 'Pega de tubería', 'Pesca', 'Pérdida del hueco', 'Sidetrack']).map((x, i) => `<span class="${i ? 'esc' : 'cut'}">${x}</span>`).join('<i>→</i>')}</div>` +
      L('Acting early, we reduced the risk of stuck pipe. Left alone, that chain can escalate to a lost hole and a sidetrack — days of rig time and a new section.', 'Actuando temprano, redujimos el riesgo de pega. Si la cadena sigue, puede terminar en pérdida del hueco y un sidetrack — días de taladro y una sección nueva.') +
      `<div class="lived">${L('<b>I experienced the consequences of that same chain of events in another well:</b> lost hole, five days of fishing operations, and a BHA with LWD density and neutron-porosity tools — sealed radioactive sources — left downhole. <b>More than 20 days in total.</b>', '<b>Viví las consecuencias de esa misma cadena en otro pozo:</b> pérdida del hueco, cinco días de operaciones de pesca y un BHA con herramientas LWD de densidad y porosidad neutrón — fuentes radiactivas selladas — que quedó en fondo. <b>Más de 20 días en total.</b>')}</div>` +
      `<div class="vol"><b>${L('In the Volve replay (CND-14, drilling)', 'En el replay de Volve (CND-14, perforando)')}:</b> ` + L(`the app's simulated WATCH fires at ${M.S.watch}; the crew's reaming for "increasing ECD 1,22 => 1,25 sg" is logged at ${M.S.ream} — ${M.S.lead} min apart. The report then logs ≈ ${M.S.off_h} h off bottom (reaming and sand plugging the shakers) — logged time, not savings. The ${fqu('dens', S.limit, UNITS === 'US' ? 3 : 2)} line is an <b>illustrative reference</b> taken from that report, not a confirmed operating limit.`,
        `la VIGILANCIA simulada de la app salta a las ${M.S.watch}; el repaso de la cuadrilla "por ECD subiendo 1,22 => 1,25 sg" está registrado a las ${M.S.ream} — ${M.S.lead} min de diferencia. Después el parte registra ≈ ${M.S.off_h} h fuera de fondo (repaso y arena tapando las zarandas) — tiempo registrado, no ahorro. La línea de ${fqu('dens', S.limit, UNITS === 'US' ? 3 : 2)} es una <b>referencia ilustrativa</b> tomada de ese parte, no un límite operativo confirmado.`) + '</div>'],
    I: [L('≈ 2 days', '≈ 2 días'), L('of rig time saved — trip avoided (Alejandra\'s case)', 'de taladro ahorrados — viaje evitado (caso de Alejandra)'),
      `<div class="vol"><b>${L('In the Volve replay', 'En el replay de Volve')}:</b> ` + L(`In this replay (real Volve data) the app flags ${M.I.blind_min} min without downhole data in ${M.I.episodes} episodes over ${M.I.window_h} h — each one a moment to rule out surface causes before a trip.`,
        `En este replay (datos reales de Volve) la app marca ${M.I.blind_min} min sin datos de fondo en ${M.I.episodes} episodios en ${M.I.window_h} h — cada uno, un momento para descartar causas de superficie antes de un viaje.`) + '</div>'],
    E: [L('Shorter survey waits', 'Menos espera por survey'), L('— EM telemetry, phase finished faster (Alejandra\'s case)', '— telemetría EM, la fase terminó antes (caso de Alejandra)'),
      `<div class="vol"><b>${L('In the Volve offsets', 'En los pozos vecinos de Volve')}: ${M.E.off_h} h ${L(`of trouble activities at ${fq('len', 1240)}–${fqu('len', 1560)}.`, `de actividades con problemas entre ${fq('len', 1240)} y ${fqu('len', 1560)}.`)}</b> ` + L(`Offsets ${M.E.wells.join(', ')} logged them in their real daily reports. The next well, CND-15A, then logged ${M.E.tgt_h} h more in the same interval.`,
        `Los vecinos ${M.E.wells.join(', ')} las registraron en sus partes diarios reales. El siguiente pozo, CND-15A, registró después ${M.E.tgt_h} h más en el mismo intervalo.`) + '</div>'],
    R: [L('Real time', 'Tiempo real'), L('vs. the next daily report — for what the operator shares', 'contra el siguiente parte diario — para lo que el operador comparte'),
      L('What the operator chooses to share reaches the client in real time instead of in the next daily report. Restricted data reaches them only through an approval channel — with an audit trail.',
        'Lo que el operador decide compartir le llega al cliente en tiempo real, no en el siguiente parte diario. Los datos restringidos solo le llegan por un canal de aprobación — con auditoría.')],
  }[k];
  const rate = k === 'S' ? `<div class="rate"><label>${L('Rig day rate (USD)', 'Tarifa diaria del taladro (USD)')} <input id="dayrate" inputmode="numeric" placeholder="${L('type a value', 'escribe un valor')}" value="${DAYRATE}"></label><b id="ratecost">${DAYRATE ? '≈ USD ' + n(Math.round(+DAYRATE * M.S.off_h / 24)) : ''}</b></div>` : '';
  $('#impact').innerHTML = `<div class="k">${L('Business impact', 'Impacto al negocio')}</div><div class="crit">${crit}</div><div class="big2">${body[0]} <small>${body[1]}</small></div><div class="d2">${body[2]}</div>${rate}`;
  const inp = $('#dayrate');
  if (inp) inp.oninput = () => { DAYRATE = inp.value.replace(/[^0-9]/g, ''); inp.value = DAYRATE; $('#ratecost').textContent = DAYRATE ? '≈ USD ' + n(Math.round(+DAYRATE * M.S.off_h / 24)) : ''; };
}

// ================= v3 · Start here =================
const RISE_TILES = [['R', 'Respect', ['Transparency', 'Transparencia'], ['Client Data View', 'Vista del cliente'], ['The operator decides what the client sees — restricted data only by request.', 'El operador decide qué ve el cliente — lo restringido solo por solicitud.']],
  ['I', 'Ignite', ['Story: S · Uncompromising Quality', 'Historia: S · Uncompromising Quality'], ['Signal Watch', 'Vigilancia de señal'], ['Downhole data stops while surface readings keep arriving — rule out surface causes before a costly trip.', 'Dejan de llegar datos de fondo y siguen las lecturas de superficie — descartar causas de superficie antes de un viaje costoso.']],
  ['S', 'Strive', ['Extreme Ownership', 'Extreme Ownership'], ['ECD Early Warning', 'Alerta temprana de ECD'], ['ECD heading to the limit while drilling — act before it becomes an expensive problem.', 'La ECD va hacia el límite perforando — actuar antes de que sea un problema caro.']],
  ['E', 'Empower', ['High Agency', 'High Agency'], ['Offset Lessons', 'Lecciones de pozos vecinos'], ['What offset wells learned becomes a checklist for the next one.', 'Lo que aprendieron los pozos vecinos se vuelve un checklist para el siguiente.']]];
function renderStart() {
  const logo = document.querySelector('.nav img').src;
  $('#start').innerHTML = `<div class="sbox"><div class="shd"><img src="${logo}"><div><b>Cóndor Energy · Drilling Ops Center</b><span>${L('A drilling engineer\'s take on Corva\'s RISE values', 'Los valores RISE de Corva, vistos por una ingeniera de perforación')}</span></div><span class="langbtn" id="langbtn2"><span data-l="en">EN</span><span data-l="es">ES</span></span></div>
   <p class="lead">${L('I\'m <b>Alejandra Patiño</b>, a drilling engineer from Colombia (MWD/LWD services, 12+ clients). I turned four decisions from my field career into a working app: <b>built with Claude on Corva\'s public SDK</b>, replaying <b>real wells</b> from Equinor\'s Volve field as a fictional Colombian operator.',
     'Soy <b>Alejandra Patiño</b>, ingeniera de perforación en Colombia (servicios MWD/LWD, más de 12 clientes). Convertí cuatro decisiones de mi carrera en campo en una app que funciona: <b>construida con Claude sobre el SDK público de Corva</b>, reproduciendo <b>pozos reales</b> del campo Volve de Equinor como una operadora colombiana ficticia.')}</p>
   <div class="tiles4">${RISE_TILES.map(([k, w, v, n, d]) => `<div class="t4" data-k="${k}"><div class="t4i">${k}<small>${w.slice(1)}</small></div><div class="t4v">${L(...v)}</div><div class="t4n">${L(...n)}</div><div class="t4d">${L(...d)}</div></div>`).join('')}</div>
   <div class="how"><b>${L('How to explore (5 min)', 'Cómo recorrerla (5 min)')}</b><ul>
    <li>${L('Press <b>▶ Replay</b> — it pauses on each alert, on real data.', 'Pulsa <b>▶ Replay</b> — se detiene en cada alerta, con datos reales.')}</li>
    <li>${L('Click <b>“view the code that fired this”</b> — the exact lines of the Corva app light up.', 'Haz clic en <b>“view the code that fired this”</b> — se iluminan las líneas exactas de la app de Corva.')}</li>
    <li>${L('<b>&lt;/&gt; Code</b> shows the real Python app (corva-sdk) and its passing tests. <b>Business impact</b> sizes each problem.', '<b>&lt;/&gt; Code</b> muestra la app real en Python (corva-sdk) y sus tests. <b>Impacto al negocio</b> dimensiona cada problema.')}</li></ul></div>
   <div class="sft"><span>${L('Cóndor Energy is fictional · not affiliated with Corva or Equinor', 'Cóndor Energy es ficticia · sin afiliación con Corva ni Equinor')}<br>${L('Volve historical data: Equinor ASA, ExxonMobil Exploration &amp; Production Norway AS and Bayerngas Norge AS · <a href="https://www.equinor.com/energy/volve-data-sharing" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Volve data licence</a>', 'Datos históricos de Volve: Equinor ASA, ExxonMobil Exploration &amp; Production Norway AS y Bayerngas Norge AS · <a href="https://www.equinor.com/energy/volve-data-sharing" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Licencia de datos de Volve</a>')}</span><button id="startgo">${L('Open the app →', 'Abrir la app →')}</button></div>
   <div class="mobile-note">${L('📱 Best on a computer: it replays real drilling data in a desktop layout. On a phone, open the full app and pinch to zoom — landscape works best.', '📱 Se ve mejor en un computador: reproduce datos reales de perforación en formato de escritorio. En el celular, abre la app completa y usa dos dedos para hacer zoom — mejor en horizontal.')}<button id="mobilego">${L('Open the full app →', 'Abrir la app completa →')}</button></div></div>`;
  $('#startgo').onclick = () => $('#start').classList.remove('open');
  $('#mobilego').onclick = () => {   // phones: switch to the desktop layout (pinch-zoom), then open the app
    document.querySelector('meta[name=viewport]').setAttribute('content', 'width=1440');
    document.documentElement.classList.add('desk');
    $('#start').classList.remove('open'); setTimeout(() => { resize(); window.scrollTo(0, 0); }, 150);
  };
  document.querySelectorAll('.t4').forEach(t => t.onclick = () => { $('#start').classList.remove('open'); showPanel(t.dataset.k); });
  document.querySelectorAll('#langbtn2 span').forEach(s => s.onclick = () => setLang(s.dataset.l));
  applyStatic();
}

// ================= v3 · How I'd deploy this with a client =================
function renderDeploy() {
  const sec = (t, body) => `<div class="dsec"><div class="dst">${t}</div>${body}</div>`;
  const li = a => '<ul>' + a.map(x => `<li>${x}</li>`).join('') + '</ul>';
  $('#deploy').innerHTML = `<div class="dh"><span class="chip dev">${L('Solutions Engineer plan', 'Plan de Solutions Engineer')}</span><b>${L('How I\'d deploy this with a client', 'Cómo lo implementaría con un cliente')}</b><span class="x" id="depclose">✕</span></div>
   <div class="dbody"><p class="dlead">${L('A 90-day plan for a Colombian operator. My proposal — to be validated with the client\'s own data and people.', 'Un plan de 90 días para una operadora colombiana. Es mi propuesta — para validar con los datos y la gente del cliente.')}</p>
   ${sec(L('1 · Who is involved', '1 · Quiénes participan'), li(L(
     ['<b>Company man & rig crew</b> — act on alerts at the rig floor.', '<b>Drilling engineers / town office</b> — own the limits and thresholds.', '<b>Geology & petrophysics</b> — own MWD/LWD data and approve restricted logs.', '<b>Operator IT / data</b> — rig data feed and access.', '<b>Client & partners</b> — agree what is shared with them.', '<b>Me, as Solutions Engineer</b> — configuration, training and follow-up.'],
     ['<b>Company man y cuadrilla</b> — actúan sobre las alertas en el piso del taladro.', '<b>Ingenieros de perforación / oficina</b> — dueños de límites y umbrales.', '<b>Geología y petrofísica</b> — dueños de los datos MWD/LWD y aprueban registros restringidos.', '<b>TI / datos de la operadora</b> — flujo de datos del taladro y accesos.', '<b>Cliente y socios</b> — acuerdan qué se les comparte.', '<b>Yo, como Solutions Engineer</b> — configuración, capacitación y seguimiento.'])))}
   ${sec(L('2 · 30 / 60 / 90 days', '2 · 30 / 60 / 90 días'), `<div class="phase"><b>0–30 · ${L('Discover & connect', 'Descubrir y conectar')}</b>${li(L(['Find the client\'s top 3 problems in their own daily reports (like Offset Lessons).', 'Connect the rig data feed; agree limits per section with their engineers.', 'Replay 1–2 past wells to calibrate the alerts — exactly what this demo does.'], ['Encontrar los 3 problemas principales del cliente en sus propios partes diarios (como Lecciones de pozos vecinos).', 'Conectar el flujo de datos del taladro; acordar límites por sección con sus ingenieros.', 'Reproducir 1–2 pozos pasados para calibrar las alertas — justo lo que hace esta demo.']))}</div>
     <div class="phase"><b>31–60 · ${L('Pilot on one rig', 'Piloto en un taladro')}</b>${li(L(['Run alerts live in shadow mode first; 15-minute daily review with company man and office.', 'Tune thresholds with the crew\'s feedback; set the sharing policy with the client.'], ['Correr las alertas en vivo primero en modo sombra; revisión diaria de 15 minutos con company man y oficina.', 'Ajustar umbrales con el feedback de la cuadrilla; definir la política de datos compartidos con el cliente.']))}</div>
     <div class="phase"><b>61–90 · ${L('Prove & scale', 'Demostrar y escalar')}</b>${li(L(['Compare the pilot with the baseline on the four impact criteria.', 'Bring offset lessons into pre-spud meetings; roll out to the next rigs with a short playbook.'], ['Comparar el piloto contra la línea base en los cuatro criterios de impacto.', 'Llevar las lecciones de pozos vecinos a las reuniones previas a perforar; extender a los siguientes taladros con un playbook corto.']))}</div>`)}
   ${sec(L('3 · How success is measured', '3 · Cómo se mide el éxito'), `<div class="mgrid">
     <div><b>$ ${L('Cost avoided', 'Costo evitado')}</b>${L('Trouble hours vs. baseline (e.g. the off-bottom hours in Strive).', 'Horas de problemas vs. línea base (ej. las horas fuera de fondo en Strive).')}</div>
     <div><b>⏱ ${L('Time optimized', 'Tiempo optimizado')}</b>${L('Minutes from event to office/client awareness.', 'Minutos desde el evento hasta que oficina y cliente lo saben.')}</div>
     <div><b>⚠ ${L('Risk anticipated', 'Riesgo anticipado')}</b>${L('Alerts acted on before escalation (pack-off, stuck pipe).', 'Alertas atendidas antes de escalar (empaquetamiento, pega).')}</div>
     <div><b>✓ ${L('Reliability & trust', 'Confiabilidad y confianza')}</b>${L('Signal losses communicated to the client within minutes; data requests answered through the portal.', 'Pérdidas de señal comunicadas al cliente en minutos; solicitudes de datos respondidas por el portal.')}</div></div>`)}
   ${sec(L('4 · Objections I\'d expect', '4 · Objeciones que esperaría'), li(L(
     ['<b>“Too many alerts — crews will ignore them.”</b> Start in shadow mode, use their own limits, and keep only a few high-value alerts.', '<b>“Our data is confidential.”</b> Sharing is decided per data type, restricted data only through approval, and every share is audited.', '<b>“We already have a dashboard.”</b> This isn\'t another screen: it\'s their own criteria running 24/7, learning from their offsets, inside the platform they use.'],
     ['<b>“Demasiadas alertas — la cuadrilla las va a ignorar.”</b> Empezar en modo sombra, usar sus propios límites y dejar pocas alertas de alto valor.', '<b>“Nuestros datos son confidenciales.”</b> Se decide qué se comparte por tipo de dato, lo restringido solo con aprobación y todo queda auditado.', '<b>“Ya tenemos un dashboard.”</b> No es otra pantalla: son sus propios criterios funcionando 24/7, aprendiendo de sus pozos vecinos, dentro de la plataforma que ya usan.'])))}

   ${sec(L('5 · What I\'d build next with the Corva SDK', '5 · Lo que construiría después con el SDK de Corva'), li(L(
     ['<b>Look-ahead by depth</b> — a depth-based stream app reads the offset lessons (<code>get_dataset</code>) and warns ~100 m before an interval where offsets had trouble.', '<b>Alert quality on history</b> — rerun every rule over past wells and report how many alerts were useful vs. noise, before going live.', '<b>Shift summary</b> — a scheduled app writes the handover note for the company man every 12 h.', '<b>What-if on demand</b> — a task app recomputes the alerts with the client\'s own limits.', '<b>Low-connectivity sites</b> — alerts and critical data first, the rest synced later: the reality of many Colombian locations.'],
     ['<b>Alerta anticipada por profundidad</b> — una app stream por profundidad lee las lecciones de los pozos vecinos (<code>get_dataset</code>) y avisa ~100 m antes de un intervalo donde los vecinos tuvieron problemas.', '<b>Calidad de alertas sobre la historia</b> — re-ejecutar cada regla sobre pozos pasados y reportar cuántas alertas fueron útiles y cuántas ruido, antes de salir en vivo.', '<b>Resumen de turno</b> — una app programada escribe la entrega de turno para el company man cada 12 h.', '<b>Qué pasaría si, a pedido</b> — una app de tarea recalcula las alertas con los límites propios del cliente.', '<b>Locaciones con poca conectividad</b> — primero alertas y datos críticos, el resto se sincroniza después: la realidad de muchas locaciones en Colombia.'])))}   </div>`;
  $('#depclose').onclick = () => $('#deploy').classList.remove('open');
}

// ================= v3 · wiring =================
let CUR_TAB = 'S';
function onLangChange() {
  renderStart(); renderDeploy();
  if (CUR_TAB === 'R') renderR(); else if (CUR_TAB === 'E') renderE();
  else { const i = P.i; setup(CUR_TAB); pause(); advanceTo(i, true); }
  if ($('#drawer').classList.contains('open')) renderCode();
}
window.addEventListener('DOMContentLoaded', () => {
  applyStatic(); renderStart(); renderDeploy();
  if (LANG !== 'en') onLangChange();
  $('#start').classList.add('open'); P.playing = false; reset(0); $('#play').innerHTML = '▶ Replay';
  document.querySelectorAll('#langbtn span').forEach(s => s.onclick = () => setLang(s.dataset.l));
  document.querySelectorAll('#unitbtn span').forEach(s => { s.classList.toggle('on', s.dataset.u === UNITS); s.onclick = () => setUnits(s.dataset.u); });
  $('#startbtn').onclick = () => $('#start').classList.add('open');
  $('#deploybtn').onclick = () => { $('#drawer').classList.remove('open'); $('#deploy').classList.add('open'); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#deploy').classList.remove('open'); $('#start').classList.remove('open'); } });
});

// ================= v3.4 · "How I reasoned in this case" (Aleja's real MWD case, not the Volve replay) =================
function renderReason() { $('#reason').style.display = 'none'; }
function renderStory() {
  const S = SCENES[CUR_TAB]; if (!S) return;
  const st = L(S.story, S.story_es), r = S.reason;
  if (!r) { $('#story').innerHTML = `<div class="vtag">${S.valueTag}</div><p>${st[0]}</p><p class="q">${st[1]} — Alejandra</p>`; return; }
  const why = L(r.why, r.why_es);
  const step = (n, t, x, extra) => `<div class="rs${n === 3 ? ' last' : ''}"><div class="rn">${n}</div><div><div class="rt">${t}</div><div class="rx">${x}</div>${extra || ''}</div></div>`;
  $('#story').innerHTML = `<div class="vtag">${S.valueTag}</div>
    <p>${L(...r.lead)}</p>
    <div class="steps">${step(1, L(...(r.t1 || ['What I saw', 'Qué vi'])), L(...r.saw))}
    ${step(2, L(...(r.t2 || ['What I checked', 'Qué revisé'])), L(...r.checked), why ? `<div class="rw">${L('Why', 'Por qué')}: ${why}</div>` : '')}
    ${step(3, L(...(r.t3 || ['What changed the decision', 'Qué cambió la decisión'])), L(...r.found))}</div>
    <div class="rres">✓ ${L(...r.result)}</div><p class="q">${st[1]} — Alejandra</p>`;
}

// ================= v3.5 · Forecast quality (backtest with the app's own rule on 8 Volve wells) =================
function renderQuality() {
  const box = $('#quality'), B = DATA.BT;
  if (CUR_TAB !== 'S' || !B) { box.style.display = 'none'; return; }
  const pct = x => Math.round(x * 100) + '%';
  box.style.display = '';
  box.innerHTML = `<div class="k" style="color:#f2a33a">${L('Watch tier · how good is the forecast?', 'Nivel vigilancia · ¿qué tan bueno es el pronóstico?')}</div>
   <div class="qg"><div><b>${pct(B.recall)}</b>${L(`of real crossings had a heads-up (${B.caught}/${B.crossings})`, `de los cruces reales tuvieron aviso (${B.caught}/${B.crossings})`)}</div>
    <div><b>~${Math.round(B.lead_median_min)} min</b>${L('typical lead time (median)', 'de anticipación típica (mediana)')}</div>
    <div><b>${pct(B.precision)}</b>${L(`of forecasts were followed by a crossing (${B.hits}/${B.forecasts})`, `de los pronósticos terminaron en cruce (${B.hits}/${B.forecasts})`)}</div>
    <div><b>${B.per_day}</b>${L('forecasts per day', 'pronósticos por día')}</div></div>
   <div class="d2">${L(`Backtest with the same rule on ${B.wells} Volve wells, ${B.sections} sections, ${B.hours.toLocaleString('en-US')} h of ECD (each section's own high level as limit). That's why it is a <b>watch</b>, not an alarm — with a client I'd calibrate it on their limits before going live.`,
     `Backtest con la misma regla en ${B.wells} pozos de Volve, ${B.sections} secciones, ${B.hours.toLocaleString('en-US')} h de ECD (con el nivel alto de cada sección como límite). Por eso es una <b>vigilancia</b>, no una alarma — con un cliente la calibraría con sus límites antes de activarla.`)}</div>`;
}

// ================= v3.6 · Deep links from other apps: #CND-14-20080512-0051 opens that alert =================
// Other apps read /api/alerts/<well>.json and link back with the alert id as the page hash.
function openAlertLink() {
  const m = /^#(CND-\d+)-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(location.hash || '');
  if (!m) return;
  const t = `${m[2]}-${m[3]}-${m[4]}T${m[5]}:${m[6]}`;
  const k = Object.keys(SCENES).find(x => (SCENES[x].well || 'CND-12') === m[1] && SCENES[x].rows.some(r => r.t === t));
  if (!k) return;
  $('#start').classList.remove('open');
  showPanel(k);
  pause();
  advanceTo(ROWS.findIndex(r => r.t === t), true);
  pause();
  const ev = P.events[P.events.length - 1]; if (ev) setAlert(ev);
}
window.addEventListener('hashchange', openAlertLink);
window.addEventListener('load', () => setTimeout(openAlertLink, 50));
