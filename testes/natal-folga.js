// Laboratório de Natal: folga VISUAL da Motorizada Rudolph até a cabeça e o braço do piloto.
// Este texto é injetado dentro do jogo (mesmo escopo de GEO, RUDA, LOOKS, natalRudPts), pelo testes/natal.cjs e pelo
// testes/natal-estudio.cjs. Mede de borda a borda: contorno desenhado de cada cabeça possível × traço da galhada com a
// largura dele. Cabeças: capacete com a aba, gorro e barba do Papai Noel, cabeça do Nóia com topete, focinho e touca.
// Repete a pose do drawBike (quadril, tronco, ombro, cotovelo, cabeça) de 0° a 78° de grau, sentado, meio em pé e em pé.
module.exports = String.raw`
window.__rudFolga = (opt = {}) => {
  const TH = opt.thMax || 1.36, PASSO = opt.passo || 0.02;
  const circ = (cx, cy, r, n = 64) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);
  const poli = (ps, fecha = true) => { const o = []; for (let i = 0; i < ps.length - (fecha ? 0 : 1); i++) { const a = ps[i], b = ps[(i + 1) % ps.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.006)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const quad = (p0, c, p1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * p0[0] + 2 * m * t * c[0] + t * t * p1[0], m * m * p0[1] + 2 * m * t * c[1] + t * t * p1[1]]; });
  const elip = (cx, cy, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * 2 * Math.PI), cy + ry * Math.sin(i / n * 2 * Math.PI)]);
  const mov = (ps, tx, ty, rot = 0) => ps.map(([x, y]) => [tx + x * Math.cos(rot) - y * Math.sin(rot), ty + x * Math.sin(rot) + y * Math.cos(rot)]);
  // contornos no quadro da cabeça (centro da cabeça, antes de girar pelo lean), em metros
  const r = 0.115, yb = 0.7 * r;
  const CAB = {
    capacete: [...circ(0, 0.01, 0.14), ...poli([[0.05, 0.075], [0.235, 0.035], [0.225, 0.012], [0.1, 0.03]])],
    noel: [...circ(0, 0, 0.118), ...quad([r, yb - 0.1 * r], [0.95 * r, yb + r], [-0.1 * r, yb + 1.05 * r]), ...quad([-0.1 * r, yb + 1.05 * r], [-1.15 * r, yb + r], [-1.75 * r, yb + 0.25 * r]),
      ...circ(-1.75 * r, yb + 0.25 * r, 0.3 * r, 24), ...poli([[-1.2 * r, 0.28 * r], [1.2 * r, 0.28 * r], [1.2 * r, 0.7 * r], [-1.2 * r, 0.7 * r]]),
      ...quad([-0.085, 0.05], [-0.1, -0.12], [0.02, -0.215]), ...quad([0.02, -0.215], [0.15, -0.19], [0.135, -0.03]), ...elip(0.095, -0.035, 0.05, 0.02), ...poli([[0.04, 0.03], [0.135, 0.03], [0.125, -0.03], [0.055, -0.03]])],
    noia: mov([...circ(-0.01, 0.005, 0.168), ...quad([-0.05, 0.11], [-0.02, 0.2], [0.05, 0.19]), ...elip(0.075, -0.06, 0.1, 0.075), ...elip(0.145, -0.015, 0.03, 0.021),
      ...mov([...elip(0, 0, 1.06 * 0.075, 0.98 * 0.075).filter(p => p[1] >= -0.01), ...circ(0.011, 0.0825, 0.019, 16), ...poli([[-0.084, -0.009], [0.084, -0.009], [0.084, 0.0135], [-0.084, 0.0135]])], -0.035, 0.09, 0.5)], 0, 0.01)
  };
  if (opt.contornos) { // só os contornos de todas as poses (pra busca rápida fora da página)
    const G = GEO[opt.contornos], cab = [], braco = [];
    for (let th = opt.th0 || 0; th <= TH + 1e-9; th += PASSO) for (const st of [0, 0.5, 1]) {
      const lean = -th * 0.6 - st * 0.2, ta = lean - 0.5, hip = [G.hip[0] - st * 0.14, G.hip[1] + st * 0.17];
      const tp = (px, py) => [hip[0] + px * Math.cos(ta) - py * Math.sin(ta), hip[1] + px * Math.sin(ta) + py * Math.cos(ta)];
      const sh = tp(0, 0.48), head = tp(0.06, 0.7), el = [(sh[0] + G.hand[0]) / 2 - 0.02, (sh[1] + G.hand[1]) / 2 - 0.1];
      for (const [nm, cont] of Object.entries(CAB)) if (!opt.cabecas || opt.cabecas.includes(nm)) cab.push(...mov(cont, head[0], head[1], lean));
      braco.push(...poli([sh, el, G.hand], false));
    }
    return { cab, braco };
  }
  const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
  const was = cheat; if (!cheat) toggleCheat();
  const prev = Object.assign({}, pick), out = {};
  for (const m of opt.modelos || Object.keys(LOOKS.model.opts)) {
    Object.assign(pick, { model: m, frame: 'rudolph' }); applyLook();
    const G = GEO[m], P = opt.semNariz ? natalRudPts().slice(1) : natalRudPts(), res = { cab: 9, braco: 9, ondeCab: null };
    for (const nm of Object.keys(CAB)) if (!opt.cabecas || opt.cabecas.includes(nm)) res[nm] = 9;
    for (let th = 0; th <= TH + 1e-9; th += PASSO) for (const st of [0, 0.5, 1]) {
      const lean = -th * 0.6 - st * 0.2, ta = lean - 0.5, hip = [G.hip[0] - st * 0.14, G.hip[1] + st * 0.17];
      const tp = (px, py) => [hip[0] + px * Math.cos(ta) - py * Math.sin(ta), hip[1] + px * Math.sin(ta) + py * Math.cos(ta)];
      const sh = tp(0, 0.48), head = tp(0.06, 0.7), hand = G.hand, el = [(sh[0] + hand[0]) / 2 - 0.02, (sh[1] + hand[1]) / 2 - 0.1];
      for (const [nm, cont] of Object.entries(CAB)) { if (opt.cabecas && !opt.cabecas.includes(nm)) continue;
        const C2 = mov(cont, head[0], head[1], lean);
        for (const q of P) { let d = 9; for (const c of C2) d = Math.min(d, Math.hypot(q[0] - c[0], q[1] - c[1])); d -= q[2]; if (d < res[nm]) res[nm] = d; if (d < res.cab) { res.cab = d; res.ondeCab = { cabeca: nm, grau: Math.round(th * 180 / Math.PI), em_pe: st }; } }
      }
      for (const q of P) res.braco = Math.min(res.braco, Math.min(segD(q, sh, el), segD(q, el, hand)) - 0.06 - q[2]); // braço com a manga mais grossa (Nóia)
    }
    for (const k of Object.keys(res)) if (typeof res[k] === 'number') res[k] = +res[k].toFixed(3);
    out[m] = res;
  }
  Object.assign(pick, prev); applyLook(); if (cheat !== was) toggleCheat();
  return out;
};
`;
