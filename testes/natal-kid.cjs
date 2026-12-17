// Modo infantil (KID) com a temporada de Natal ligada (contrato G1, E10 e F6): continuam escondidos chat, voz, nome,
// placar, feedback e doação; a idade não é perguntada de novo; a volta natalina acontece; nada vai ao placar.
// Para comparar, um adulto com a temporada vê placar, doação (faixa do Pix e Pastel do Agenor) e feedback de volta.
// Sem rede: servidor simulado. Uso: node testes/natal-kid.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, get s() { return s; }, get NATAL() { return NATAL; }, get KID() { return KID; }, get runTok() { return runTok; } };\n' + html.slice(j);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/img/') && fs.existsSync(path.join(ROOT, u))) { r.writeHead(200, { 'content-type': 'image/webp' }); return r.end(fs.readFileSync(path.join(ROOT, u))); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html);
}).listen(8875);
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const INI = Date.parse('2026-12-22T12:00:00-03:00');
const base = ano => ({ 'grau80-nasc': String(ano), 'grau80-nome': 'Joãozinho', 'grau80-novidades': 'welcome-1', 'grau80-instrucoes': 'fechado', 'grau80-nome-pedido': '1',
  'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-musica': 'off' });
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  async function abrir(save) {
    const p = await (await b.createBrowserContext()).newPage(); const errs = [], reqs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setRequestInterception(true);
    p.on('request', q => {
      const u = q.url(); if (u.startsWith('http://127.0.0.1')) return q.continue();
      reqs.push(q.method() + ' ' + u.replace(/\?.*/, ''));
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Date' };
      if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
      const date = new Date(INI).toUTCString();
      if (u.includes('/versao.json')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: JSON.stringify({ minimo: 5, atual: 13, teste: false, temporada: { id: 'natal26', inicio: '2026-12-20T00:00:00-03:00', fim: '2027-01-06T23:59:59-03:00', ativo: true } }) });
      if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: '[]' });
      q.respond({ status: 404, body: '' });
    });
    await p.setViewport({ width: 1280, height: 720 });
    await p.evaluateOnNewDocument((save, ini) => {
      window.WebSocket = class { send() {} close() {} };
      const real = Date.now, d = ini - real.call(Date); Date.now = () => real.call(Date) + d;
      if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v); }
    }, save, INI);
    await p.goto('http://127.0.0.1:8875/'); await wait(1800);
    return { p, errs, reqs };
  }
  const vis = (p, sels) => p.evaluate(sels => Object.fromEntries(sels.map(s => { const e = document.querySelector(s); return [s, !!e && getComputedStyle(e).display !== 'none' && !e.hidden && e.offsetParent !== null]; })), sels);
  const SELS = ['#chatBtn', '#micBtn', '#fbBtn', '#pixOpen', '#agenorBtn', 'aside.board[aria-label="Placar global"]'];

  console.log('— criança (10 anos) com a temporada');
  {
    const { p, errs, reqs } = await abrir(base(2016));
    const r = await p.evaluate(() => ({ kid: __t.KID, natal: __t.NATAL, idade: !document.getElementById('ageModal') || document.getElementById('ageModal').hidden, btn: document.querySelector('#goStart b').textContent, cls: document.documentElement.classList.contains('kid') }));
    ok(r.kid && r.cls && r.natal && r.btn === 'Modo Papai Noel', 'modo infantil e temporada ligados juntos', r);
    ok(r.idade, 'a idade não é perguntada de novo');
    const v = await vis(p, SELS);
    ok(!v['#chatBtn'] && !v['#micBtn'] && !v['#fbBtn'] && !v['#pixOpen'], 'chat, voz, feedback e doação continuam escondidos', v);
    await p.evaluate(() => __t.begin('motoca')); await wait(700);
    const g = await p.evaluate(() => ({ nt: !!__t.s.nt, tok: __t.runTok }));
    ok(g.nt && g.tok === null, 'volta natalina acontece e não pede bilhete do placar', g);
    ok(!reqs.some(q => q.includes('/rpc/')), 'nenhuma chamada de envio ao placar', reqs.filter(q => q.includes('/rpc/')));
    await p.evaluate(() => { __t.s.th = 1.9; }); await wait(2500);
    const f = await p.evaluate(() => ({ send: !document.getElementById('gSend').hidden && getComputedStyle(document.getElementById('gSend')).display !== 'none', natalEnd: (document.getElementById('natalEnd') || {}).textContent || '' }));
    ok(!f.send, 'fim da volta sem campo de nome do placar', f);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }
  console.log('— adulto com a temporada: placar, doação e feedback voltam');
  {
    const { p, errs } = await abrir(base(1990));
    const v = await vis(p, SELS);
    const r = await p.evaluate(() => ({ kid: __t.KID, natal: __t.NATAL }));
    ok(!r.kid && r.natal, 'adulto com a temporada', r);
    ok(v['#agenorBtn'] && v['aside.board[aria-label="Placar global"]'], 'Pastel do Agenor (doação) e placar visíveis no lobby', v);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }
  await b.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
