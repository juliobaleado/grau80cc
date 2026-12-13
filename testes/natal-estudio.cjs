// Laboratório de Natal: estúdio de arte. Desenha só a moto com o piloto (a mesma função do jogo, drawBike), grande e
// sobre fundo neutro, em qualquer ângulo de grau, pra avaliar e ancorar os cosméticos. Não roda a física nem grava nada.
// Uso: node testes/natal-estudio.cjs <pasta-de-saída> [lista]   lista: rudolph,rudperto,noia,noel,flip,marcas,grade,folga (padrão: rudolph,noia,noel,flip)
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'play-store', 'natal', 'estudio');
const QUAIS = (process.argv[3] || 'rudolph,noia,noel,flip').split(',');
const GRADE = QUAIS.includes('grade');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(process.env.INDEX || path.join(ROOT, 'index.html'), 'utf8'); // INDEX: outra versão (ex.: a rodada anterior, pro antes e depois)
const j = html.lastIndexOf('})();');
// estúdio: veste o visual (modo teste ligado: tudo liberado, nada é gravado), põe a moto no ângulo e desenha só ela
const HOOK = `
window.__studio = o => {
  if (!cheat) toggleCheat();
  Object.assign(pick, o.look || {}); applyLook();
  s.th = o.th || 0; s.stand = o.stand || 0; s.pull = o.pull || 0; s.flame = 0; if (s.nt) s.nt.thr = 0;
  C.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = C.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#33434f'); g.addColorStop(1, '#1d262d'); C.fillStyle = g; C.fillRect(0, 0, W, H);
  const gy = o.y + R * o.S; C.fillStyle = '#151b20'; C.fillRect(0, gy, W, H - gy); C.fillStyle = '#3a4650'; C.fillRect(0, gy, W, 2);
  drawBike(o.x, o.y, o.S);
  if (o.marcas) { // marcadores de ancoragem (só pra conferência): mão, cabeça e caixas de exclusão
    const G = GEO[MODEL] || GEO.monark, RB = G.rv || R;
    C.save(); C.translate(o.x, o.y + (R - RB) * o.S); C.rotate(-s.th); C.scale(o.S, -o.S);
    const dot = (p, c, r = 0.025) => { C.fillStyle = c; C.beginPath(); C.arc(p[0], p[1], r, 0, Math.PI * 2); C.fill(); };
    dot(G.hand, '#00e5ff'); dot(s.head, '#ff00ff'); C.strokeStyle = '#ff00ff'; C.lineWidth = 0.006; C.beginPath(); C.arc(s.head[0], s.head[1], 0.14, 0, Math.PI * 2); C.stroke();
    if (o.grade) { C.lineWidth = 0.003; for (let v = -0.4; v <= 1.81; v += 0.1) { const f = Math.abs(v * 2 - Math.round(v * 2)) < 0.01; C.strokeStyle = f ? 'rgba(255,255,0,.55)' : 'rgba(255,255,255,.18)'; C.beginPath(); C.moveTo(v, -0.4); C.lineTo(v, 1.8); C.moveTo(-0.4, v); C.lineTo(1.8, v); C.stroke(); } }
    if (FRAME === RUDC && typeof natalRudPts === 'function') for (const q of natalRudPts()) dot(q, '#ffe600', 0.012);
    C.restore();
  }
  const G2 = GEO[MODEL] || GEO.monark, M = new DOMMatrix().translate(o.x, o.y + (R - (G2.rv || R)) * o.S).rotate(-s.th * 180 / Math.PI).scale(o.S, -o.S);
  const sc = q => { const r = M.transformPoint(new DOMPoint(q[0], q[1])); return [r.x, r.y]; };
  return { head: sc(s.head), hand: sc(G2.hand), hip: sc(G2.hip) };
};
// ajuste temporário de ancoragem (só no estúdio, pra iterar): RUDA_AJ='{"monark":{"len":0.3}}'
window.__RUDA = RUDA;
window.__rudPtsDe = m => { if (!cheat) toggleCheat(); Object.assign(pick, { model: m, frame: 'rudolph' }); applyLook(); return natalRudPts(); };
window.__rudSet = aj => { for (const [m, o] of Object.entries(aj || {})) Object.assign(RUDA[m], o); };
window.__studioInfo = () => ({ W, H, DPR, R });
`;
html = html.slice(0, j) + HOOK + require('./natal-folga.js') + html.slice(j); // folga visual: testes/natal-folga.js
const PORT = 8844;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); return; }
  const f = path.join(ROOT, decodeURIComponent(u));
  if (f.startsWith(path.join(ROOT, 'img')) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); r.end(fs.readFileSync(f)); return; }
  r.writeHead(404); r.end();
}).listen(PORT);
const MODELOS = ['caicara', 'monark', 'xr', 'bikelete', 'bruno', 'pop2', 'gs'];
const NOMES = { caicara: 'Litorânea', monark: 'Circuleira', xr: 'XRrôna', bikelete: 'Nórdica', bruno: 'Titânica 99', pop2: 'Pó-pop', gs: 'Robozão' };
const errs = [];
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  const p = await (await b.createBrowserContext()).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => {
    sessionStorage.setItem('grau80-natal-lab', '1');
    const P = 'grau80-natal:', L = window.localStorage;
    for (const [k, v] of Object.entries({ 'grau80-nasc': '1990', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-nome-pedido': '1', 'grau80-novidades': 'welcome-1', 'grau80-musica': 'off', 'grau80-nome': 'Motoca735' })) L.setItem(P + k, v);
    window.__vt = 1000; performance.now = () => window.__vt;
    window.requestAnimationFrame = () => 0; // nada redesenha por cima do estúdio
  });
  await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 });
  await p.goto(`http://127.0.0.1:${PORT}/?natal`, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 500));
  if (process.env.RUDA_AJ) await p.evaluate(aj => window.__rudSet(aj), JSON.parse(process.env.RUDA_AJ));
  await p.evaluate(() => { // esconde tudo menos o canvas (e os ancestrais dele)
    const n = document.getElementById('natalGate'); if (n) n.remove();
    for (let e = document.getElementById('cv'); e && e !== document.body; e = e.parentElement) for (const sib of e.parentElement.children) if (sib !== e && sib.tagName !== 'SCRIPT') sib.style.visibility = 'hidden';
    document.documentElement.classList.remove('natal-lab-faixa'); });
  if (process.env.EXTRA) await require(process.env.EXTRA)(p); // script de medição avulso (só no estúdio)
  if (QUAIS.includes('ajuste')) { // busca de ancoragem: menor mudança (tamanho, inclinação, raiz) com folga visual >= ALVO
    const ALVO = +(process.env.ALVO || 0.08), SO = process.env.SO ? process.env.SO.split(',') : MODELOS, TH = +(process.env.THMAX || 1.36);
    const K = (process.env.K || '1,0.92,0.84,0.76,0.68,0.6').split(',').map(Number), DA = (process.env.DA || '0,-0.05,-0.1,-0.15,0.05').split(',').map(Number);
    const TX = (process.env.TX || '0').split(',').map(Number), TY = (process.env.TY || '0').split(',').map(Number);
    const DX = (process.env.DX || '0,0.02,0.04,0.06,0.08').split(',').map(Number), DY = (process.env.DY || '0,-0.02,-0.04,-0.06,0.02').split(',').map(Number);
    for (const m of SO) {
      const { cab, braco } = await p.evaluate((m, TH) => window.__rudFolga({ contornos: m, thMax: TH }), m, TH);
      // mapa de distâncias (chanfro 3-4, célula de 4 mm) a partir dos contornos
      const mapa = pts => { const h = 0.004, x0 = -0.6, y0 = -0.6, nx = 700, ny = 600, D = new Float32Array(nx * ny).fill(1e9);
        for (const [x, y] of pts) { const i = Math.round((x - x0) / h), j = Math.round((y - y0) / h); if (i >= 0 && j >= 0 && i < nx && j < ny) D[j * nx + i] = 0; }
        const a = 1, d = Math.SQRT2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = D[j * nx + i]; if (i) v = Math.min(v, D[j * nx + i - 1] + a); if (j) { v = Math.min(v, D[(j - 1) * nx + i] + a); if (i) v = Math.min(v, D[(j - 1) * nx + i - 1] + d); if (i < nx - 1) v = Math.min(v, D[(j - 1) * nx + i + 1] + d); } D[j * nx + i] = v; }
        for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { let v = D[j * nx + i]; if (i < nx - 1) v = Math.min(v, D[j * nx + i + 1] + a); if (j < ny - 1) { v = Math.min(v, D[(j + 1) * nx + i] + a); if (i < nx - 1) v = Math.min(v, D[(j + 1) * nx + i + 1] + d); if (i) v = Math.min(v, D[(j + 1) * nx + i - 1] + d); } D[j * nx + i] = v; }
        return ([x, y]) => { const i = Math.round((x - x0) / h), j = Math.round((y - y0) / h); return i >= 0 && j >= 0 && i < nx && j < ny ? D[j * nx + i] * h : 9; }; };
      const dC = mapa(cab), dB = mapa(braco);
      const a0 = await p.evaluate(m => JSON.parse(JSON.stringify(window.__RUDA[m])), m); const res = [];
      for (const tx of TX) for (const ty of TY) for (const k of K) for (const da of DA) for (const dx of DX) for (const dy of DY) {
        const custo = (1 - k) * 3 + Math.abs(da) * 2.5 + dx * 4 + Math.abs(dy) * 4 + tx * 6 + Math.abs(ty) * 3;
        const P = await p.evaluate((m, a0, o) => { const sh = (v, x, y) => v && [v[0] + x, v[1] + y, ...v.slice(2)]; Object.assign(window.__RUDA[m], { len: a0.len * o.k, ang: a0.ang + o.da, base: [a0.base[0] + o.dx + o.tx, a0.base[1] + o.dy + o.ty], nose: sh(a0.nose, o.tx, o.ty), lamp: sh(a0.lamp, o.tx, o.ty) }); const r = window.__rudPtsDe(m); Object.assign(window.__RUDA[m], a0); return r; }, m, a0, { k, da, dx, dy, tx, ty });
        let fc = 9, fb = 9; for (const q of P) { fc = Math.min(fc, dC(q) - q[2]); fb = Math.min(fb, dB(q) - 0.06 - q[2]); }
        res.push({ custo: +custo.toFixed(3), tx, ty, k, da, dx, dy, len: +(a0.len * k).toFixed(3), ang: +(a0.ang + da).toFixed(2), cab: +fc.toFixed(3), braco: +fb.toFixed(3) });
      }
      const ok = res.filter(r => r.cab >= ALVO && r.braco >= ALVO).sort((a, b) => a.custo - b.custo), melhor = res.slice().sort((a, b) => b.cab - a.cab)[0];
      console.log(m.padEnd(9), 'mais barato >= alvo:', JSON.stringify(ok[0] || null), '\n          maior folga:', JSON.stringify(melhor));
    }
  }
  if (QUAIS.includes('folga')) { const f = await p.evaluate(() => window.__rudFolga()); for (const [m, v] of Object.entries(f)) console.log(m.padEnd(9), 'cabeça', v.cab, JSON.stringify(v.ondeCab), '· capacete', v.capacete, 'noel', v.noel, 'noia', v.noia, '· braço', v.braco); }
  // o desenho vai pra uma <img> por cima de tudo: a captura não depende do canvas (que zera se a janela redimensionar)
  const draw = (o, t = 1000) => p.evaluate(async (o, t) => {
    window.__vt = t; const r = window.__studio(o), cv = document.getElementById('cv');
    let im = document.getElementById('studioImg');
    if (!im) { im = document.createElement('img'); im.id = 'studioImg'; im.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483647;visibility:visible'; document.documentElement.appendChild(im); }
    im.src = cv.toDataURL(); await im.decode(); return r;
  }, o, t);
  const shot = (name, clip) => p.screenshot({ path: path.join(OUT, name), clip, type: name.endsWith('.jpg') ? 'jpeg' : 'png', quality: name.endsWith('.jpg') ? 85 : undefined });
  const marcas = QUAIS.includes('marcas');
  const centrado = async (o, t) => { const r = await draw(o, t), mx = r.head[0] * 0.4 + r.hip[0] * 0.6, my = r.head[1] * 0.4 + r.hip[1] * 0.6; return draw({ ...o, x: o.x + 640 - mx, y: o.y + 360 - my }, t); };
  // recorte w×h centrado entre a cabeça do piloto e o eixo traseiro, dentro da tela
  const perto = r => { const cx = r.head[0] * 0.45 + r.hip[0] * 0.55 + 30, cy = r.head[1] * 0.45 + r.hip[1] * 0.55; return { x: Math.min(1280 - 640, Math.max(0, cx - 320)), y: Math.min(720 - 640, Math.max(0, cy - 320)), width: 640, height: 640 }; };
  const caixa = (r, x, y, w, h) => { const cx = (r.head[0] + x) / 2 + 40, cy = (r.head[1] + y) / 2; return { x: Math.min(1280 - w, Math.max(0, cx - w / 2)), y: Math.min(720 - h, Math.max(0, cy - h / 2)), width: w, height: h }; };
  const GRAU = 1.22; // ~70°: perto do ponto de equilíbrio
  // 1. Motorizada Rudolph: cada modelo em repouso e no grau (o recorte acompanha a moto girando)
  if (QUAIS.includes('rudolph')) for (const m of MODELOS) for (const [nome, th] of [['repouso', 0], ['grau', GRAU]]) {
    const look = { model: m, frame: 'rudolph', cabeca: 'capacete', jersey: 'azul', shorts: 'azul', bag: 'keetute', helmet: 'branco' };
    const S = 200, x = th ? 520 : 360, y = 540;
    await draw({ look, th, S, x, y, marcas, grade: GRADE });
    await shot(`rudolph-${m}-${nome}.png`, th ? { x: x - 210, y: y - 470, width: 520, height: 560 } : { x: x - 110, y: y - 390, width: 560, height: 470 });
  }
  // 1b. de perto: a frente de cada moto (farol, nariz e galhada), em repouso
  if (QUAIS.includes('rudperto')) for (const m of MODELOS) {
    const look = { model: m, frame: 'rudolph', cabeca: 'capacete', jersey: 'azul', bag: 'keetute', helmet: 'branco' };
    const r = await draw({ look, th: 0, S: 520, x: 60, y: 560, marcas });
    await shot(`rudperto-${m}.png`, { x: Math.max(0, r.hand[0] - 140), y: Math.max(0, r.hand[1] - 260), width: 560, height: 420 });
  }
  // 1c. Titânica 99 (galhada presa no garfo): varredura do grau de 0° a 78° com capacete, gorro do Papai Noel e cabeça do Nóia
  if (QUAIS.includes('titanica')) for (const [cab, look] of [['capacete', { model: 'bruno', frame: 'rudolph', cabeca: 'capacete', jersey: 'azul', bag: 'keetute', helmet: 'branco' }],
    ['noel', { model: 'bruno', frame: 'rudolph', cabeca: 'noel', jersey: 'noel', bag: 'saco', shorts: 'vermelha' }], ['noia', { model: 'bruno', frame: 'rudolph', cabeca: 'noia' }]]) for (const g of [0, 20, 40, 60, 70, 78]) {
    const r = await draw({ look, th: g * Math.PI / 180, S: 300, x: 470, y: 640 });
    await shot(`titanica-${cab}-${String(g).padStart(2, '0')}.png`, { x: Math.min(1280 - 460, Math.max(0, r.head[0] - 150)), y: Math.min(720 - 460, Math.max(0, r.head[1] - 120)), width: 460, height: 460 });
  }
  // 2. Nóia do Natal: corpo inteiro e de perto, em repouso, no grau e em pé (Puxa)
  if (QUAIS.includes('noia')) for (const m of ['monark', 'bikelete', 'gs']) for (const [nome, th, stand] of [['repouso', 0, 0], ['grau', GRAU, 0], ['em-pe', 0.9, 1]]) {
    const look = { model: m, frame: m === 'gs' ? 'azul' : 'ferrari', cabeca: 'noia' };
    const S = 270, x = 470, y = 600;
    const r0 = await draw({ look, th, stand, S, x, y, marcas });
    await shot(`noia-${m}-${nome}.png`, caixa(r0, x, y, 620, 660));
    if (m === 'monark') { // de perto: rosto, pelos e suéter (recorte centrado entre a cabeça e o quadril)
      await centrado({ look, th, stand, S: 560, x: 400, y: 900, marcas });
      await shot(`noia-perto-${nome}.png`, { x: 320, y: 40, width: 640, height: 640 });
    }
  }
  // 3. Papai Noel: barriga com e sem o resto do kit, repouso e grau
  if (QUAIS.includes('noel')) for (const [kit, look] of [['so-barriga', { jersey: 'noel', cabeca: 'capacete', bag: 'keetute', shorts: 'azul', helmet: 'branco', model: 'caicara', frame: 'agua' }],
    ['kit-completo', { jersey: 'noel', cabeca: 'noel', bag: 'saco', shorts: 'vermelha', model: 'caicara', frame: 'agua' }]]) for (const [nome, th] of [['repouso', 0], ['grau', GRAU]]) {
    const S = 270, x = 470, y = 600;
    const r0 = await draw({ look, th, S, x, y, marcas });
    await shot(`noel-${kit}-${nome}.png`, caixa(r0, x, y, 620, 660));
    await centrado({ look, th, S: 560, x: 400, y: 900, marcas });
    await shot(`noel-${kit}-${nome}-perto.png`, { x: 320, y: 40, width: 640, height: 640 });
  }
  // 4. sequências pro flipbook (15 qps): a moto sobe até o grau, segura balançando e desce; nariz pulsando no tempo certo
  if (QUAIS.includes('flip')) {
    const seq = async (dir, look, S, x, y, clip) => {
      fs.mkdirSync(path.join(OUT, dir), { recursive: true });
      for (let f = 0; f < 60; f++) {
        const u = f / 59, th = u < 0.3 ? GRAU * (u / 0.3) : u < 0.75 ? GRAU + Math.sin((u - 0.3) * 30) * 0.08 : GRAU * (1 - (u - 0.75) / 0.25);
        const stand = u > 0.45 && u < 0.6 ? 1 : 0;
        await draw({ look, th, stand, S, x, y }, 1000 + f * 1000 / 15);
        await shot(path.join(dir, 'q' + String(f).padStart(2, '0') + '.jpg'), clip);
      }
    };
    for (const m of MODELOS) await seq('flip-rudolph-' + m, { model: m, frame: 'rudolph', cabeca: 'capacete', jersey: 'azul', bag: 'keetute', helmet: 'branco' }, 200, 460, 560, { x: 190, y: 60, width: 720, height: 640 });
    await seq('flip-noia', { model: 'monark', frame: 'ferrari', cabeca: 'noia' }, 250, 440, 590, { x: 140, y: 20, width: 760, height: 690 });
    await seq('flip-noel', { model: 'caicara', frame: 'agua', jersey: 'noel', cabeca: 'noel', bag: 'saco', shorts: 'vermelha' }, 250, 440, 590, { x: 140, y: 20, width: 760, height: 690 });
  }
  console.log('erros de página:', errs.length ? errs.slice(0, 5) : 'nenhum');
  await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(2); });
