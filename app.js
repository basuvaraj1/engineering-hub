'use strict';
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } }
};
const fmt = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d }) : '—';
const rad = d => d * Math.PI / 180;

/* ---------- Theme ---------- */
const root = document.documentElement;
root.dataset.theme = store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', root.dataset.theme);
};

/* ---------- Routing ---------- */
function route() {
  const id = ['home', 'calc', 'notes', 'quiz'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  $$('.view').forEach(v => v.hidden = v.id !== id);
  $$('nav a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- Calculators ---------- */
const CALCS = [
  { id: 'mill', name: 'Milling', formula: 'N = 1000·Vc / (π·D)   F = N·fz·z   MRR = ap·ae·F',
    fields: [['vc', 'Cutting speed Vc (m/min)', 120], ['d', 'Cutter diameter D (mm)', 12], ['z', 'Flutes z', 4],
             ['fz', 'Feed per tooth fz (mm)', 0.05], ['ap', 'Axial depth ap (mm)', 3], ['ae', 'Radial width ae (mm)', 6]],
    run: v => { const n = 1000 * v.vc / (Math.PI * v.d), F = n * v.fz * v.z;
      return [['Spindle speed', fmt(n, 0), 'rpm'], ['Feed rate', fmt(F, 0), 'mm/min'], ['Removal rate', fmt(v.ap * v.ae * F / 1000), 'cm³/min']]; } },
  { id: 'turn', name: 'Turning', formula: 'N = 1000·Vc / (π·D)   MRR = Vc·f·ap   t = L / (f·N)',
    fields: [['vc', 'Cutting speed Vc (m/min)', 200], ['d', 'Workpiece diameter D (mm)', 50], ['f', 'Feed f (mm/rev)', 0.2],
             ['ap', 'Depth of cut ap (mm)', 2], ['l', 'Cut length L (mm)', 100]],
    run: v => { const n = 1000 * v.vc / (Math.PI * v.d);
      return [['Spindle speed', fmt(n, 0), 'rpm'], ['Removal rate', fmt(v.vc * v.f * v.ap), 'cm³/min'], ['Cutting time', fmt(v.l / (v.f * n), 2), 'min']]; } },
  { id: 'fit', name: 'Limits & fits', formula: 'Min clearance = hole min − shaft max   Max clearance = hole max − shaft min',
    fields: [['hmin', 'Hole min (mm)', 20.000], ['hmax', 'Hole max (mm)', 20.021], ['smin', 'Shaft min (mm)', 19.980], ['smax', 'Shaft max (mm)', 19.993]],
    run: v => { const lo = v.hmin - v.smax, hi = v.hmax - v.smin;
      const type = lo >= 0 ? 'Clearance fit' : hi <= 0 ? 'Interference fit' : 'Transition fit';
      return [['Min clearance', fmt(lo, 3), 'mm'], ['Max clearance', fmt(hi, 3), 'mm'], ['Fit type', type, '']]; } },
  { id: 'bend', name: 'Bend allowance', formula: 'BA = θ·(π/180)·(R + K·T)   BD = 2·(R+T)·tan(θ/2) − BA',
    fields: [['t', 'Thickness T (mm)', 2], ['r', 'Inside radius R (mm)', 2], ['a', 'Bend angle θ (°)', 90], ['k', 'K-factor', 0.42]],
    run: v => { const ba = rad(v.a) * (v.r + v.k * v.t);
      return [['Bend allowance', fmt(ba, 3), 'mm'], ['Bend deduction', fmt(2 * (v.r + v.t) * Math.tan(rad(v.a) / 2) - ba, 3), 'mm']]; } },
  { id: 'mass', name: 'Stock mass', formula: 'Plate = L·W·T·ρ   Round bar = π/4·D²·L·ρ',
    fields: [['rho', 'Density ρ (g/cm³; steel 7.85, Al 2.70)', 7.85], ['l', 'Length L (mm)', 200], ['w', 'Plate width W (mm)', 100],
             ['t', 'Plate thickness T (mm)', 10], ['d', 'Bar diameter D (mm)', 40]],
    run: v => [['Plate mass', fmt(v.l * v.w * v.t * v.rho / 1e6, 3), 'kg'], ['Round bar mass', fmt(Math.PI / 4 * v.d ** 2 * v.l * v.rho / 1e6, 3), 'kg']] }
];
CALCS.push(...(window.EXTRA_CALCS || []));

function showCalc(c) {
  $$('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === c.id));
  const box = $('#calcBody');
  box.innerHTML = `<div class="grid">${c.fields.map(([k, l, d]) =>
    `<label>${l}<input type="number" step="any" inputmode="decimal" data-k="${k}" value="${d}"></label>`).join('')}</div>
    <div class="out" aria-live="polite"></div><p class="formula">${c.formula}</p>`;
  const go = () => {
    const v = {}; $$('input', box).forEach(i => v[i.dataset.k] = parseFloat(i.value));
    $('.out', box).innerHTML = c.run(v).map(([a, b, u]) => `<div><span>${a}</span><b>${b}</b><i>${u}</i></div>`).join('');
  };
  box.oninput = go; go();
}
$('#tabs').innerHTML = CALCS.map(c => `<button role="tab" data-id="${c.id}">${c.name}</button>`).join('');
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) showCalc(CALCS.find(c => c.id === b.dataset.id)); };
showCalc(CALCS[0]);

/* ---------- Notes ---------- */
const NOTES = [
  ['GD&T', 'Flatness vs perpendicularity', 'Flatness controls one surface with two parallel planes and needs no datum. Perpendicularity controls a surface or axis relative to a datum, so it always references one.'],
  ['GD&T', 'Reading a feature control frame', 'Read left to right: symbol, tolerance zone (⌀ if cylindrical), material condition modifier, then datum references in order of precedence.'],
  ['Machining', 'Speeds and feeds basics', 'Set surface speed Vc from the tool and material, convert to rpm, then set feed per tooth. Raise feed before speed when chatter or heat is a problem, and keep chip thickness above the edge radius.'],
  ['Machining', 'Roughing vs finishing', 'Rough with deep axial cuts and moderate radial engagement to move material fast. Leave 0.2–0.5 mm for finishing and take a lighter, faster pass for surface finish.'],
  ['Sheet metal', 'K-factor and bend allowance', 'The K-factor is the neutral axis location divided by thickness, usually 0.3–0.5. Use your shop’s tested value, because it changes with material, tooling and bend radius.'],
  ['Sheet metal', 'Design rules for bending', 'Keep holes at least 2.5× thickness plus one bend radius from a bend line. Keep flange length at least 4× thickness and make inside radius at least equal to thickness for most steels.'],
  ['CAD', 'Sketch discipline', 'Fully define sketches before extruding: a blue sketch in SolidWorks is under defined, black is fully defined. Dimension from stable datums and use relations instead of redundant dimensions.'],
  ['Fits', 'Hole basis system', 'In the hole basis system the hole is held at H and the shaft letter sets the fit. H7/g6 is a close sliding fit, H7/h6 a locational clearance fit and H7/p6 a locational interference fit.']
];
function renderNotes() {
  const q = $('#q').value.trim().toLowerCase();
  const hits = NOTES.filter(n => n.join(' ').toLowerCase().includes(q));
  $('#noteList').innerHTML = hits.length
    ? hits.map(([c, t, b]) => `<details><summary>${t}<small>${c}</small></summary><p>${b}</p></details>`).join('')
    : '<p>No notes match. Try a shorter search term.</p>';
}
$('#q').oninput = renderNotes; renderNotes();

/* ---------- Quiz ---------- */
const QUIZ = [
  ['Which formula gives spindle speed in rpm?', ['N = 1000·Vc / (π·D)', 'N = Vc·D / 1000', 'N = π·D / Vc', 'N = 1000·D / (π·Vc)'], 0, 'Vc is in m/min and D in mm, so N = 1000·Vc / (π·D).'],
  ['Which GD&T characteristic always needs a datum reference?', ['Flatness', 'Perpendicularity', 'Circularity', 'Straightness'], 1, 'Perpendicularity is an orientation control, so it is measured relative to a datum.'],
  ['The flatness tolerance zone is defined by…', ['A cylinder', 'Two concentric circles', 'Two parallel planes', 'A single line'], 2, 'The surface must lie between two parallel planes separated by the tolerance value.'],
  ['Hole max is smaller than shaft min. The fit is always…', ['Clearance', 'Transition', 'Interference', 'Floating'], 2, 'The shaft is larger than the hole in every combination, so parts must be forced together.'],
  ['The K-factor describes…', ['Bend angle', 'Neutral axis position ÷ thickness', 'Springback', 'Die width'], 1, 'It locates the neutral axis, which sets how much material the bend consumes.'],
  ['Increasing feed per tooth most directly increases…', ['Surface speed', 'Spindle speed', 'Chip thickness', 'Cutter diameter'], 2, 'Each tooth removes a thicker chip as fz rises.'],
  ['In SolidWorks, a blue sketch entity is…', ['Fully defined', 'Under defined', 'Over defined', 'Construction'], 1, 'Blue means it can still move; black means fully defined.'],
  ['Which process cuts hardened steel without cutting forces?', ['Wire EDM', 'Face milling', 'Drilling', 'Reaming'], 0, 'EDM removes material by electrical discharge, so hardness does not matter.']
];
let qi = 0, score = 0, locked = false;
function renderQuiz() {
  const box = $('#quizBody');
  if (qi >= QUIZ.length) {
    const best = Math.max(score, store.get('best', 0)); store.set('best', best); showBest();
    box.innerHTML = `<h3>Score: ${score} / ${QUIZ.length}</h3><p>Best: ${best} / ${QUIZ.length}</p><button class="btn" id="again">Try again</button>`;
    $('#again').onclick = () => { qi = 0; score = 0; renderQuiz(); }; return;
  }
  const [q, o, , ] = QUIZ[qi]; locked = false;
  box.innerHTML = `<div class="bar"><i style="width:${qi / QUIZ.length * 100}%"></i></div><p>Question ${qi + 1} of ${QUIZ.length}</p>
    <h3>${q}</h3><div class="opts">${o.map((t, i) => `<button data-i="${i}">${t}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
}
$('#quizBody').onclick = e => {
  const b = e.target.closest('.opts button'); if (!b || locked) return;
  locked = true; const [, , ans, why] = QUIZ[qi], pick = +b.dataset.i;
  $$('.opts button').forEach((x, i) => x.classList.toggle('right', i === ans));
  if (pick === ans) score++; else b.classList.add('wrong');
  $('#fb').innerHTML = `<p><b>${pick === ans ? 'Correct.' : 'Not quite.'}</b> ${why}</p><button class="btn" id="next">${qi === QUIZ.length - 1 ? 'See score' : 'Next question'}</button>`;
  $('#next').onclick = () => { qi++; renderQuiz(); };
};
function showBest() { const b = store.get('best', null); $('#best').textContent = b === null ? '' : `Best score: ${b} / ${QUIZ.length}`; }
showBest(); renderQuiz(); route();
