// Aviso de atualização recomendado (contrato G1, seção 5), no app simulado (Capacitor 8: plugins em Capacitor.Plugins).
// Sem rede: o versao.json e a leitura do placar são respondidos pelo teste; a Google Play é o plugin AppUpdate simulado.
//   · aparece só com "recomendado" > APP_BUILD E a Play confirmando versão nova para a instalação;
//   · consulta falhou, plugin ausente, demorou demais ou "não disponível": nada aparece;
//   · só no lobby, nunca na volta; uma vez por sessão; "Agora não" vale 3 dias ou até uma versão maior;
//   · "Atualizar" chama só openAppStore (nada de atualização imediata ou flexível);
//   · no site nunca aparece; o "minimo" e a barra antiga não mudam.
// Uso: node testes/aviso-atualizacao.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const BUILD = +/const APP_BUILD = (\d+);/.exec(html)[1];
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, toStart, get s() { return s; } };\n' + html.slice(j);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/img/') && fs.existsSync(path.join(ROOT, u))) { r.writeHead(200, { 'content-type': 'image/webp' }); return r.end(fs.readFileSync(path.join(ROOT, u))); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html);
}).listen(8873);
let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok    ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const BASE = { 'grau80-nasc': '1990', 'grau80-nome': 'Testador', 'grau80-novidades': 'welcome-1', 'grau80-instrucoes': 'fechado', 'grau80-nome-pedido': '1',
  'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-best': '100.00', 'grau80-musica': 'off' };
const D = 24 * 3600e3;
let browser;
// play: { disp: 0..3, code: '14', erro: true, demora: ms, ausente: true }
async function sessao({ save = BASE, native = true, versao = { minimo: 5, atual: BUILD, teste: false }, play = {}, atraso = 0, desvio = 0, ctx = null } = {}) {
  const c = ctx || await browser.createBrowserContext();
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setRequestInterception(true);
  p.on('request', async q => {
    const u = q.url(); if (u.startsWith('http://127.0.0.1')) return q.continue();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Date' };
    if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
    if (u.includes('/versao.json')) { if (atraso) await wait(atraso); return q.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(versao) }); }
    if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date: new Date().toUTCString() }, contentType: 'application/json', body: '[]' });
    q.respond({ status: 404, body: '' });
  });
  await p.setViewport({ width: 1280, height: 720 });
  await p.evaluateOnNewDocument((save, native, play, desvio) => {
    if (desvio) { const real = Date.now; Date.now = () => real.call(Date) + desvio; }
    window.WebSocket = class { send() {} close() {} };
    window.__upd = { info: 0, loja: 0, outros: [] };
    const AppUpdate = {
      getAppUpdateInfo: async () => {
        window.__upd.info++;
        if (play.demora) await new Promise(r => setTimeout(r, play.demora));
        if (play.erro) throw new Error('Play indisponível');
        return { currentVersionCode: '0', availableVersionCode: play.code || '0', updateAvailability: play.disp == null ? 1 : play.disp };
      },
      openAppStore: async () => { window.__upd.loja++; },
      performImmediateUpdate: async () => { window.__upd.outros.push('imediata'); },
      startFlexibleUpdate: async () => { window.__upd.outros.push('flexivel'); },
      completeFlexibleUpdate: async () => { window.__upd.outros.push('completar'); }
    };
    if (native) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
      GrauShare: { share: async () => {} }, ...(play.ausente ? {} : { AppUpdate }),
      NativePurchases: { getProducts: async () => ({ products: [] }), getPurchases: async () => ({ purchases: [] }), getUnfinishedTransactions: async () => ({ transactions: [] }), finishTransaction: async () => ({}), purchaseProduct: async () => ({}) } } };
    if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v); }
  }, save, native, play, desvio);
  await p.goto('http://127.0.0.1:8873/'); await wait(1800);
  return { p, errs, ctx: c };
}
const st = p => p.evaluate(() => ({ modal: !document.getElementById('updModal').hidden, barra: !!document.querySelector('.updbar'), info: window.__upd.info, loja: window.__upd.loja, outros: window.__upd.outros,
  disp: JSON.parse(localStorage.getItem('grau80-atualizacao') || 'null') }));
const REC = { minimo: 5, atual: BUILD, teste: false, recomendado: BUILD + 1 };

(async () => {
  browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });

  console.log('— quando não aparece');
  for (const [nome, o] of [
    ['sem "recomendado" no versao.json (produção de hoje)', { play: { disp: 2, code: String(BUILD + 1) } }],
    ['"recomendado" igual a esta versão', { versao: { ...REC, recomendado: BUILD }, play: { disp: 2, code: String(BUILD + 1) } }],
    ['a Play diz que não há versão nova (versão em análise ou fora do rollout)', { versao: REC, play: { disp: 1 } }],
    ['a Play responde "desconhecido"', { versao: REC, play: { disp: 0 } }],
    ['a Play diz "disponível" mas com versão que não é maior', { versao: REC, play: { disp: 2, code: String(BUILD) } }],
    ['consulta à Play com erro', { versao: REC, play: { erro: true } }],
    ['plugin ausente', { versao: REC, play: { ausente: true } }],
    ['no site (fora do app)', { versao: REC, native: false, play: { disp: 2, code: String(BUILD + 1) } }]]) {
    const { p, errs } = await sessao(o);
    const r = await st(p);
    ok(!r.modal && !r.barra && !errs.length, nome + ': nenhum aviso, sem erro', { ...r, errs: errs.slice(0, 2) });
    await p.close();
  }
  {
    const { p, errs } = await sessao({ versao: REC, play: { demora: 8000, disp: 2, code: String(BUILD + 1) } });
    await wait(5000);
    const r = await st(p);
    ok(!r.modal && !errs.length, 'Play sem resposta por mais de 4 s: desiste sem aviso e sem travar', r);
    await p.close();
  }

  console.log('— quando aparece');
  {
    const ctx = await browser.createBrowserContext();
    const { p, errs } = await sessao({ versao: REC, play: { disp: 2, code: String(BUILD + 1) }, ctx });
    let r = await st(p);
    ok(r.modal && !r.barra, '"recomendado" maior e a Play confirma: aviso no lobby (a barra antiga do "minimo" não aparece)', r);
    await p.click('#updGo'); await wait(200);
    r = await st(p);
    ok(!r.modal && r.loja === 1 && !r.outros.length, '"Atualizar" abre a página da loja e não usa atualização imediata nem flexível', r);
    await p.evaluate(() => { __t.begin('motoca'); }); await wait(300);
    await p.evaluate(() => { __t.toStart(); }); await wait(600);
    r = await st(p);
    ok(!r.modal && r.info === 1, 'uma vez por sessão: voltar ao lobby não mostra de novo nem consulta a Play de novo', r);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();

    console.log('— "Agora não": 3 dias ou versão maior');
    const a = await sessao({ versao: REC, play: { disp: 2, code: String(BUILD + 1) }, ctx });
    await a.p.click('#updNo'); await wait(200);
    r = await st(a.p);
    ok(!r.modal && r.disp && r.disp.v === BUILD + 1 && r.loja === 0, '"Agora não" fecha e guarda a versão dispensada', r);
    await a.p.close();
    const b = await sessao({ versao: REC, play: { disp: 2, code: String(BUILD + 1) }, ctx, desvio: 2 * D });
    r = await st(b.p);
    ok(!r.modal && r.info === 0, 'dois dias depois, mesma versão: não aparece nem consulta a Play', r);
    await b.p.close();
    const c = await sessao({ versao: REC, play: { disp: 2, code: String(BUILD + 1) }, ctx, desvio: 3 * D + 3600e3 });
    ok((await st(c.p)).modal, 'três dias depois: aparece de novo');
    await c.p.close();
    const d = await sessao({ versao: { ...REC, recomendado: BUILD + 2 }, play: { disp: 2, code: String(BUILD + 2) }, ctx, desvio: 3 * D + 7200e3 });
    await d.p.click('#updNo'); await wait(100); await d.p.close();
    const e = await sessao({ versao: { ...REC, recomendado: BUILD + 3 }, play: { disp: 2, code: String(BUILD + 3) }, ctx, desvio: 3 * D + 3 * 3600e3 });
    ok((await st(e.p)).modal, 'logo depois de dispensar, uma versão maior aparece de novo');
    await e.p.close(); await ctx.close();
  }

  console.log('— nunca durante a volta');
  {
    const { p, errs } = await sessao({ versao: REC, play: { disp: 2, code: String(BUILD + 1) }, atraso: 2500 });
    await p.evaluate(() => { __t.begin('motoca'); });
    await wait(3500);
    let r = await st(p);
    const modo = await p.evaluate(() => __t.s.mode);
    ok(!r.modal && modo === 'ride', 'versao.json chegou com a volta em andamento: nenhum aviso na volta', { ...r, modo });
    await p.evaluate(() => { __t.toStart(); }); await wait(700);
    r = await st(p);
    ok(r.modal, 'de volta ao lobby: o aviso aparece', r);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }

  console.log('— "minimo" e barra antiga continuam como antes');
  {
    const { p } = await sessao({ versao: { minimo: BUILD + 1, atual: BUILD + 1, teste: false }, play: { disp: 1 } });
    ok((await st(p)).barra, '"minimo" maior que esta versão: a barra antiga aparece, como na 1.9.2');
    await p.close();
  }

  await browser.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
