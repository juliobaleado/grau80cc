// Atualização de uma instalação da 1.9.2 para a candidata, e instalação nova (app simulado, sem Play real).
// No app, o WebView usa a mesma origem antes e depois da atualização, então o localStorage passa intacto. Aqui a
// mesma origem serve primeiro o index.html da 1.9.2 (BASE_ANTIGA, padrão 5c6a900) e depois o da candidata.
//   · testador da 1.9.2 com compras: tudo preservado, Caramelo de patinete e pastéis comprados seguem liberados;
//   · jogador comum da 1.9.2: nada muda e o Caramelo de patinete continua bloqueado;
//   · instalação nova: sem brinde de testador (versao.json com "teste": false), sem itens natalinos não ganhos;
//   · com e sem a temporada; compras conferidas pela Play simulada (syncOwned) e uma compra estornada sai.
// Uso: node testes/atualizacao-192.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BASE_ANTIGA = process.env.BASE_ANTIGA || '5c6a900';
const ANTIGO = execFileSync('git', ['show', BASE_ANTIGA + ':index.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6 });
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const j = SRC.lastIndexOf('})();');
const NOVO = SRC.slice(0, j) + 'window.__t = { isLocked, LOOKS, get NATAL() { return NATAL; }, get TESTER() { return TESTER; }, owned, get unlocked() { return unlocked; } };\n' + SRC.slice(j);
if (!/const APP_BUILD = 12;/.test(ANTIGO)) throw new Error('a base antiga não é a 1.9.2 (APP_BUILD 12)');
let qual = 'antigo';
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/img/') && fs.existsSync(path.join(ROOT, u))) { r.writeHead(200); return r.end(fs.readFileSync(path.join(ROOT, u))); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(qual === 'antigo' ? ANTIGO : NOVO);
}).listen(8877);
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const AGORA = Date.parse('2026-12-23T15:00:00-03:00');
const HOMO = JSON.parse(fs.readFileSync(path.join(ROOT, 'homologacao', 'versao.json'), 'utf8'));
const PUB = JSON.parse(fs.readFileSync(path.join(ROOT, 'versao.json'), 'utf8'));
const TESTADOR = { 'grau80-nasc': '1988', 'grau80-nome': 'Fundador', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}',
  'grau80-nome-pedido': '1', 'grau80-novidades': 'welcome-1', 'grau80-best': '1734.20', 'grau80-ach': '{"grau30":true,"grau100":true,"grau200":true,"grau2000":true,"w_apoio":true}',
  'grau80-look': '{"bag":"aifode","model":"xr","frame":"creme","dog":"patinete"}', 'grau80-mode': 'motoca', 'grau80-musica': 'off', 'grau80-testador': '1', 'grau80-doa': '["mini_pastel","pastel_feira"]' };
const COMUM = { 'grau80-nasc': '1999', 'grau80-nome': 'Comum', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}',
  'grau80-nome-pedido': '1', 'grau80-novidades': 'welcome-1', 'grau80-best': '88.00', 'grau80-ach': '{"grau30":true}', 'grau80-musica': 'off' };
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  // versaoJson: o que o GitHub Pages responde; compras: o que a Play simulada devolve
  async function abrir(ctx, { versaoJson, compras = [], seed = null, serverNow = AGORA }) {
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setRequestInterception(true);
    p.on('request', q => {
      const u = q.url(); if (u.startsWith('http://127.0.0.1') || u.startsWith('data:') || u.startsWith('blob:')) return q.continue();
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Date' };
      if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
      const date = new Date(serverNow).toUTCString();
      if (u.includes('/versao.json')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: JSON.stringify(versaoJson) });
      if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: '[]' });
      q.respond({ status: 404, body: '' });
    });
    await p.evaluateOnNewDocument((compras, seed, now) => {
      window.WebSocket = class { send() {} close() {} };
      const real = Date.now, d = now - real.call(Date); Date.now = () => real.call(Date) + d;
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
        GrauShare: { share: async () => {} },
        AppUpdate: { getAppUpdateInfo: async () => ({ currentVersionCode: '13', availableVersionCode: '13', updateAvailability: 1 }), openAppStore: async () => {} },
        NativePurchases: { getProducts: async () => ({ products: [] }), getPurchases: async () => ({ purchases: compras.map(id => ({ productIdentifier: id, purchaseState: '1' })) }),
          getUnfinishedTransactions: async () => ({ transactions: [] }), finishTransaction: async () => ({}), purchaseProduct: async () => ({}) } } };
      if (seed && !sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); }
    }, compras, seed, serverNow);
    await p.goto('http://127.0.0.1:8877/'); await wait(2200);
    return { p, errs };
  }
  const tudo = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const NOVAS = /^grau80-(temporada|natal-26|atualizacao|backend)$/; // chaves que só a candidata cria
  async function atualizar(nome, seed, compras, versaoNova, espera) {
    console.log('— ' + nome);
    const ctx = await b.createBrowserContext();
    qual = 'antigo';
    const a = await abrir(ctx, { versaoJson: PUB, compras, seed });
    const antes = await tudo(a.p); await a.p.close();
    ok(!a.errs.length, '1.9.2 abriu sem erro', a.errs.slice(0, 2));
    qual = 'novo';
    const n = await abrir(ctx, { versaoJson: versaoNova, compras });
    const depois = await tudo(n.p);
    const mudou = Object.keys(antes).filter(k => depois[k] !== antes[k]);
    const novas = Object.keys(depois).filter(k => !(k in antes));
    ok(mudou.length === 0, 'todos os dados da 1.9.2 preservados, byte a byte (' + Object.keys(antes).length + ' chaves)', mudou.map(k => [k, antes[k], depois[k]]));
    ok(novas.every(k => NOVAS.test(k)), 'só aparecem chaves novas da temporada e do aviso', novas);
    const r = await n.p.evaluate(() => ({ natal: __t.NATAL, tester: __t.TESTER, patinete: !__t.isLocked('dog', __t.LOOKS.dog.opts.patinete), owned: [...__t.owned].sort(), best: document.body.textContent.includes('1.734') }));
    ok(r.natal === espera.natal && r.tester === espera.tester && r.patinete === espera.tester && r.owned.join() === espera.owned.join(), 'candidata: ' + espera.txt, r);
    ok(!n.errs.length, 'candidata abriu sem erro', n.errs.slice(0, 2));
    await ctx.close();
  }
  const SEM_TEMPORADA = { ...HOMO, temporada: { ...HOMO.temporada, ativo: false } };
  await atualizar('testador da 1.9.2 com 2 pastéis comprados → candidata, temporada ligada', TESTADOR, ['mini_pastel', 'pastel_feira'], HOMO,
    { natal: true, tester: true, owned: ['mini_pastel', 'pastel_feira'], txt: 'temporada ligada, Caramelo de patinete e os 2 pastéis seguem liberados' });
  await atualizar('testador da 1.9.2 → candidata, temporada desligada (kill switch)', TESTADOR, ['mini_pastel', 'pastel_feira'], SEM_TEMPORADA,
    { natal: false, tester: true, owned: ['mini_pastel', 'pastel_feira'], txt: 'jogo normal, brinde e compras preservados' });
  await atualizar('jogador comum da 1.9.2 → candidata, temporada ligada', COMUM, [], HOMO,
    { natal: true, tester: false, owned: [], txt: 'temporada ligada; Caramelo de patinete continua bloqueado' });

  console.log('— compra estornada na Play depois da atualização');
  {
    const ctx = await b.createBrowserContext(); qual = 'antigo';
    (await abrir(ctx, { versaoJson: PUB, compras: ['mini_pastel', 'pastel_feira'], seed: TESTADOR })).p.close();
    qual = 'novo'; const n = await abrir(ctx, { versaoJson: HOMO, compras: ['mini_pastel'] });
    const r = await n.p.evaluate(() => ({ owned: [...__t.owned], doa: localStorage.getItem('grau80-doa') }));
    ok(r.owned.join() === 'mini_pastel' && JSON.parse(r.doa).join() === 'mini_pastel', 'syncOwned segue a Play: o estornado sai, o pago fica', r);
    await ctx.close();
  }
  console.log('— instalação nova da candidata');
  for (const [nome, vj, natal] of [['temporada ligada', HOMO, true], ['temporada desligada', SEM_TEMPORADA, false]]) {
    const ctx = await b.createBrowserContext(); qual = 'novo';
    const n = await abrir(ctx, { versaoJson: vj });
    const r = await n.p.evaluate(() => ({ natal: __t.NATAL, tester: __t.TESTER, patinete: !__t.isLocked('dog', __t.LOOKS.dog.opts.patinete), testador: localStorage.getItem('grau80-testador'),
      n26: Object.keys(__t.unlocked).filter(k => k.startsWith('n26_')), idade: !!document.getElementById('ageModal') && !document.getElementById('ageModal').hidden }));
    ok(r.natal === natal && !r.tester && !r.patinete && r.testador === null && !r.n26.length, nome + ': sem Caramelo de fundador, sem item natalino ganho de graça', r);
    ok(!n.errs.length, 'sem erro de página', n.errs.slice(0, 2));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
