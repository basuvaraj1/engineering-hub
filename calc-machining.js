'use strict';
/* Extra machining & manufacturing calculators. Loaded before app.js, which appends them to its tabs. */
(() => {
  const n = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString(undefined, { maximumFractionDigits: d }) : '—';
  const rpm = (vc, d) => 1000 * vc / (Math.PI * d);

  window.EXTRA_CALCS = [
    { id: 'drill', name: 'Drilling',
      formula: 'N = 1000·Vc / (π·D)   Vf = f·N   t = (L + 0.3·D) / Vf   MRR = π/4·D²·Vf',
      fields: [['vc', 'Cutting speed Vc (m/min)', 60], ['d', 'Drill diameter D (mm)', 10], ['f', 'Feed f (mm/rev)', 0.15], ['l', 'Hole depth L (mm)', 30]],
      run: v => { const N = rpm(v.vc, v.d), vf = v.f * N;
        return [['Spindle speed', n(N, 0), 'rpm'], ['Feed rate', n(vf, 0), 'mm/min'], ['Drilling time', n((v.l + 0.3 * v.d) / vf, 2), 'min'], ['Removal rate', n(Math.PI / 4 * v.d ** 2 * vf / 1000), 'cm³/min']]; } },

    { id: 'tap', name: 'Tapping',
      formula: 'Tap drill = D − 1.0825·P·(engagement/100)   Feed = P·N   (metric 60° thread)',
      fields: [['d', 'Nominal diameter D (mm)', 10], ['p', 'Pitch P (mm)', 1.5], ['e', 'Thread engagement (%)', 75], ['vc', 'Tapping speed Vc (m/min)', 10]],
      run: v => { const N = rpm(v.vc, v.d);
        return [['Tap drill', n(v.d - 1.0825 * v.p * v.e / 100, 2), 'mm'], ['Spindle speed', n(N, 0), 'rpm'], ['Feed rate', n(v.p * N, 0), 'mm/min'], ['Thread depth (external)', n(0.6134 * v.p, 3), 'mm']]; } },

    { id: 'finish', name: 'Surface finish',
      formula: 'Ra ≈ f² / (32·r)   Rt ≈ f² / (8·r)   (theoretical turning, f and r in mm)',
      fields: [['f', 'Feed f (mm/rev)', 0.15], ['r', 'Insert nose radius r (mm)', 0.8]],
      run: v => [['Theoretical Ra', n(v.f ** 2 / (32 * v.r) * 1000, 2), 'µm'], ['Theoretical Rt', n(v.f ** 2 / (8 * v.r) * 1000, 2), 'µm']] },

    { id: 'power', name: 'Cutting power',
      formula: 'Fc = ap·f·kc   Pc = ap·f·Vc·kc / 60000   Motor = Pc/η   T = 9549·Pc / N',
      fields: [['ap', 'Depth of cut ap (mm)', 3], ['f', 'Feed f (mm/rev)', 0.25], ['vc', 'Cutting speed Vc (m/min)', 180], ['d', 'Workpiece diameter D (mm)', 60],
               ['kc', 'Specific cutting force kc (N/mm²; mild steel ≈ 2000)', 2000], ['eta', 'Machine efficiency η', 0.8]],
      run: v => { const pc = v.ap * v.f * v.vc * v.kc / 60000, N = rpm(v.vc, v.d);
        return [['Cutting force Fc', n(v.ap * v.f * v.kc, 0), 'N'], ['Cutting power Pc', n(pc, 2), 'kW'], ['Motor power', n(pc / v.eta, 2), 'kW'], ['Spindle torque', n(9549 * pc / N, 1), 'N·m']]; } },

    { id: 'life', name: 'Tool life',
      formula: 'Taylor: V·Tⁿ = C   T₂ = T₁·(V₁/V₂)^(1/n)   (n ≈ 0.25 HSS, 0.2–0.4 carbide)',
      fields: [['v1', 'Known speed V₁ (m/min)', 150], ['t1', 'Known tool life T₁ (min)', 60], ['n', 'Taylor exponent n', 0.25], ['v2', 'New speed V₂ (m/min)', 180]],
      run: v => [['Constant C', n(v.v1 * v.t1 ** v.n, 1), ''], ['Tool life at V₂', n(v.t1 * (v.v1 / v.v2) ** (1 / v.n), 1), 'min'], ['Change in life', n((v.v1 / v.v2) ** (1 / v.n) * 100 - 100, 0), '%']] },

    { id: 'pcd', name: 'Bolt circle',
      formula: 'x = cx + (PCD/2)·cos(θ₀ + i·360/n)   y = cy + (PCD/2)·sin(θ₀ + i·360/n)',
      fields: [['n', 'Number of holes (2–24)', 6], ['pcd', 'Pitch circle dia. PCD (mm)', 80], ['a', 'Start angle θ₀ (°)', 0], ['cx', 'Centre X (mm)', 0], ['cy', 'Centre Y (mm)', 0]],
      run: v => { const k = Math.min(24, Math.max(2, Math.round(v.n))), out = [];
        for (let i = 0; i < k; i++) { const t = (v.a + i * 360 / k) * Math.PI / 180;
          out.push([`Hole ${i + 1}`, `X ${n(v.cx + v.pcd / 2 * Math.cos(t), 3)}, Y ${n(v.cy + v.pcd / 2 * Math.sin(t), 3)}`, '']); }
        return out; } },

    { id: 'units', name: 'Units',
      formula: '1 in = 25.4 mm   SFM = m/min × 3.281   hp = kW × 1.341',
      fields: [['mm', 'Length (mm)', 25.4], ['vc', 'Cutting speed (m/min)', 100], ['kw', 'Power (kW)', 5], ['fr', 'Feed rate (mm/min)', 500]],
      run: v => [['Length', n(v.mm / 25.4, 4), 'in'], ['Cutting speed', n(v.vc * 3.28084, 0), 'SFM'], ['Power', n(v.kw * 1.34102, 2), 'hp'], ['Feed rate', n(v.fr / 25.4, 2), 'ipm']] }
  ];
})();
