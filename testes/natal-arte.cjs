// Laboratório de Natal: capturas de arte (rodada de avaliação) com relógio virtual, sem depender da velocidade da máquina.
// Tira lobby, kits, Motorizada Rudolph nos 7 modelos, Caramelo Rudolph, fantasia do Nóia, desafios decorados e a entrega
// quadro a quadro (15 quadros por segundo) pro flipbook. Nada aqui grava fora da pasta de saída.
// Uso: node testes/natal-arte.cjs <pasta-de-saída>
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'play-store', 'natal', 'arte');
fs.mkdirSync(path.join(OUT, 'entrega'), { recursive: true });
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, finish, setPause, toggleCheat, natalLabJump, natalSim, natalZera, renderGarage, LOOKS, get pick() { return pick; }, get cheat() { return cheat; }, get s() { return s; } };\n' + html.slice(j);
const PORT = 8843;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); return; }
  const f = path.join(ROOT, decodeURIComponent(u));
  if (f.startsWith(path.join(ROOT, 'img')) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); r.end(fs.readFileSync(f)); return; }
  r.writeHead(404); r.end();
}).listen(PORT);
const errs = [];
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  async function session(look, extra = '') {
    const p = await (await b.createBrowserContext()).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.evaluateOnNewDocument(look => {
      sessionStorage.setItem('grau80-natal-lab', '1');
      const P = 'grau80-natal:', L = window.localStorage;
      for (const [k, v] of Object.entries({ 'grau80-nasc': '1990', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-nome-pedido': '1', 'grau80-novidades': 'welcome-1', 'grau80-musica': 'off', 'grau80-nome': 'Motoca735' })) L.setItem(P + k, v);
      let seed = 777; Math.random = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
      window.__vt = 1000; const q = [];
      performance.now = () => window.__vt; Date.now = () => 1765500000000 + window.__vt;
      window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
      window.__tick = ms => { window.__vt += ms; const cbs = q.splice(0); for (const cb of cbs) cb(window.__vt); };
    }, look);
    await p.setViewport({ width: 1280, height: 720 });
    await p.goto(`http://127.0.0.1:${PORT}/?natal${extra}`, { waitUntil: 'load' });
    await new Promise(r => setTimeout(r, 400)); // fontes
    const tick = (n = 1) => p.evaluate(n => { for (let i = 0; i < n; i++) window.__tick(1000 / 60); }, n);
    await tick(40);
    // visual escolhido: liga o modo teste (tudo liberado, não soma) e veste
    if (look) await p.evaluate(look => { if (!__t.cheat) __t.toggleCheat(); Object.assign(__t.pick, look); __t.renderGarage(); }, look);
    return { p, tick, shot: name => p.screenshot({ path: path.join(OUT, name + '.png') }) };
  }
  // 1. lobby: padrão e com o kit Noel (tudo liberado no modo teste, que não soma)
  { const c = await session(null, '&lab'); await c.p.evaluate(() => { __t.natalSim(0); }); await c.tick(30); await c.shot('natal-lobby-lab'); await c.p.close(); }
  for (const [name, look] of [['natal-lobby', null], ['natal-lobby-kit-noel', { bag: 'saco', jersey: 'noel', cabeca: 'noel', model: 'caicara', frame: 'agua' }],
    ['noia-lobby', { cabeca: 'noia', model: 'monark', frame: 'ferrari', jersey: 'azul', helmet: 'branco' }]]) {
    const c = await session(look); await c.tick(30); await c.shot(name);
    if (name === 'natal-lobby-kit-noel') { // encaixe do gorro, barba e óculos (piloto e Agenor) de perto
      await c.p.screenshot({ path: path.join(OUT, 'zoom-piloto-noel.png'), clip: { x: 320, y: 340, width: 140, height: 120, scale: 3 }, captureBeyondViewport: false });
      await c.p.screenshot({ path: path.join(OUT, 'zoom-agenor.png'), clip: { x: 130, y: 340, width: 130, height: 120, scale: 3 }, captureBeyondViewport: false });
    }
    if (name === 'noia-lobby') { // garagem com a fantasia: capacete, camisa, bermuda e mochila travados, escolhas guardadas
      await c.p.evaluate(() => { document.getElementById('navGarage').click(); });
      await c.tick(20); await c.p.evaluate(() => { const r = [...document.querySelectorAll('#gCats button')].find(x => x.textContent === 'Piloto'); r && r.click(); }); await c.tick(20);
      await c.shot('noia-garagem');
    }
    await c.p.close();
  }
  // 2. Motorizada Rudolph nos 7 modelos (recorte em volta da bike)
  for (const m of ['caicara', 'monark', 'xr', 'bikelete', 'bruno', 'pop2', 'gs']) {
    const c = await session({ model: m, frame: 'rudolph', bag: 'saco', jersey: 'noel', cabeca: 'noel' }); await c.tick(30);
    await c.p.screenshot({ path: path.join(OUT, 'rudolph-' + m + '.png'), clip: { x: 230, y: 300, width: 360, height: 300 }, captureBeyondViewport: false });
    await c.p.close();
  }
  // 3. Caramelo Rudolph (a skin, no caramelo da pastelaria pra captura) e o caramelo da pastelaria de gorro
  { const c = await session(null); await c.p.evaluate(() => { const d = __t.s.dog; d.sk = 'rudolph'; d.state = 'stop'; }); await c.tick(30);
    await c.p.screenshot({ path: path.join(OUT, 'caramelo-rudolph.png'), clip: { x: 60, y: 420, width: 360, height: 200 }, captureBeyondViewport: false }); await c.p.close(); }
  // 4. desafios decorados, um por vez (ferramenta do laboratório: modo teste + pulo)
  for (const [k, shotAt] of [['pipa', 19.5], ['caramelos', 100.5], ['vt', 330], ['rocam', 520], ['uno', 712], ['noias', 935]]) {
    const c = await session(null, '&lab');
    await c.p.evaluate(k => __t.natalLabJump(k), k); await c.tick(5);
    for (let i = 0; i < 1500 && (await c.p.evaluate(() => __t.s.wDist)) < shotAt; i++) await c.tick(3);
    await c.tick(2); await c.shot('desafio-' + k); await c.p.close();
  }
  // 5. saída com o saco e o fundo enfeitado em movimento
  { const c = await session({ bag: 'saco', jersey: 'noel', cabeca: 'noel', model: 'caicara', frame: 'agua' }); await c.p.evaluate(() => { __t.begin('motoca'); }); await c.tick(150); await c.shot('natal-saida-com-saco');
    await c.p.evaluate(() => { __t.s.kiteDone = true; __t.s.pack.spawned = true; }); for (let i = 0; i < 200 && (await c.p.evaluate(() => __t.s.wDist)) < 60; i++) await c.tick(3); await c.shot('fundo-enfeitado'); await c.p.close(); }
  // 6. entrega quadro a quadro (15 qps), de antes do marco até a comemoração
  { const c = await session({ bag: 'saco', jersey: 'noel', cabeca: 'noel', model: 'caicara', frame: 'agua' }, '&lab');
    await c.p.evaluate(() => __t.natalLabJump('entrega')); await c.tick(5);
    for (let i = 0; i < 800 && (await c.p.evaluate(() => __t.s.wDist)) < 96.5; i++) await c.tick(1);
    for (let f = 0; f < 52; f++) { await c.p.screenshot({ path: path.join(OUT, 'entrega', 'q' + String(f).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 80 }); await c.tick(4); }
    await c.p.close(); }
  console.log('erros de página:', errs.length ? errs.slice(0, 5) : 'nenhum');
  await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(2); });
