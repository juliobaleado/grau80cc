// Release candidate (code 12): o que muda entre teste fechado e produção, no app simulado (Capacitor 8 real:
// plugins em Capacitor.Plugins, sem registerPlugin). Sem rede: versao.json e Supabase respondidos pelo teste.
//   * brinde de testador: "teste": true libera e grava; "teste": false NÃO tira de quem já tem e NÃO libera pra novo;
//     no site (fora do app) nunca libera;
//   * aviso de atualização: aparece só quando "minimo" > APP_BUILD;
//   * compras: restauração pela Google Play, compra concluída, cancelada e pendente; caramelo pago não libera por
//     edição do armazenamento.
// Uso: node testes/app-rc.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const BUILD = +/const APP_BUILD = (\d+);/.exec(html)[1];
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { get TESTER() { return TESTER; }, owned, isLocked, LOOKS, openDoa };\n' + html.slice(j);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/img/') && fs.existsSync(path.join(ROOT, u))) { r.writeHead(200, { 'content-type': 'image/webp' }); return r.end(fs.readFileSync(path.join(ROOT, u))); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html);
}).listen(8866);
let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok    ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const BASE = { 'grau80-nasc': '1990', 'grau80-nome': 'Testador', 'grau80-novidades': 'welcome-1', 'grau80-instrucoes': 'fechado',
  'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-best': '100.00' };
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  // versao: conteúdo do versao.json; store: comportamento da Google Play simulada
  async function session(save, { native = true, versao = { minimo: 5, atual: BUILD, teste: false }, store = {} } = {}) {
    const p = await (await b.createBrowserContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setRequestInterception(true);
    p.on('request', q => {
      const u = q.url(); if (u.startsWith('http://127.0.0.1')) return q.continue();
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
      if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
      if (u.includes('/versao.json')) return q.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(versao) });
      if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: cors, contentType: 'application/json', body: '[]' });
      q.respond({ status: 404, body: '' });
    });
    await p.setViewport({ width: 1280, height: 720 });
    await p.evaluateOnNewDocument((save, native, store) => {
      window.WebSocket = class { send() {} close() {} };
      window.__buy = [];
      if (native) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
        GrauShare: { share: async () => {} },
        NativePurchases: {
          getProducts: async () => ({ products: [{ identifier: 'mini_pastel', priceString: 'R$ 2,49' }] }),
          getPurchases: async () => ({ purchases: (store.comprados || []).map(id => ({ productIdentifier: id, purchaseState: '1' })) }),
          getUnfinishedTransactions: async () => ({ transactions: [] }), finishTransaction: async () => ({}),
          purchaseProduct: async o => { window.__buy.push(o.productIdentifier); if (store.compra === 'cancel') throw new Error('User cancelled'); if (store.compra === 'pending') throw new Error('Purchase is pending'); return {}; } } } };
      if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v); }
    }, save, native, store);
    await p.goto('http://127.0.0.1:8866/'); await wait(2200);
    return { p, errs };
  }
  const st = p => p.evaluate(() => ({ tester: __t.TESTER, flag: localStorage.getItem('grau80-testador'), patLocked: __t.isLocked('patinete', __t.LOOKS.dog.opts.patinete),
    upd: !!document.querySelector('.updbar'), owned: [...__t.owned], magroLocked: __t.isLocked('magro', __t.LOOKS.dog.opts.magro) }));

  console.log('— brinde de testador');
  let s = await session(BASE, { versao: { minimo: 5, atual: BUILD, teste: true } });
  let r = await st(s.p);
  ok(r.tester && r.flag === '1' && !r.patLocked, 'teste fechado ("teste": true): libera o Caramelo de patinete e grava no aparelho', r);
  await s.p.close();
  // mesmo aparelho depois da troca do versao.json pra "teste": false (save igual ao gravado acima, com o brinde equipado)
  s = await session({ ...BASE, 'grau80-testador': '1', 'grau80-look': '{"dog":"patinete"}' }, { versao: { minimo: 5, atual: BUILD, teste: false } });
  r = await st(s.p);
  const pickDog = await s.p.evaluate(() => JSON.parse(localStorage.getItem('grau80-look') || '{}').dog);
  ok(r.tester && r.flag === '1' && !r.patLocked && pickDog === 'patinete', 'produção ("teste": false): quem já tinha continua com o brinde (e equipado)', { ...r, pickDog });
  await s.p.close();
  s = await session(BASE, { versao: { minimo: 5, atual: BUILD, teste: false } });
  r = await st(s.p);
  ok(!r.tester && r.flag === null && r.patLocked, 'produção: jogador novo não ganha o brinde', r);
  await s.p.close();
  s = await session(BASE, { native: false, versao: { minimo: 5, atual: BUILD, teste: true } });
  r = await st(s.p);
  ok(!r.tester && r.flag === null && r.patLocked, 'site (fora do app): nunca libera, mesmo com "teste": true', r);
  await s.p.close();
  s = await session(BASE, { versao: null });
  r = await st(s.p);
  ok(!r.tester && !r.upd && s.errs.length === 0, 'versao.json fora do ar: sem brinde, sem aviso, sem erro', { r, errs: s.errs });
  await s.p.close();

  console.log('— aviso de atualização (APP_BUILD = ' + BUILD + ')');
  for (const [min, quer] of [[5, false], [BUILD, false], [BUILD + 1, true]]) {
    s = await session(BASE, { versao: { minimo: min, atual: BUILD + 1, teste: false } });
    r = await st(s.p);
    ok(r.upd === quer, `minimo ${min}: aviso ${quer ? 'aparece' : 'não aparece'}`, r.upd);
    await s.p.close();
  }
  s = await session(BASE, { native: false, versao: { minimo: 999, atual: 999, teste: false } });
  ok(!(await st(s.p)).upd, 'site: nunca mostra o aviso da Play'); await s.p.close();

  console.log('— compras (Google Play simulada pelo plugin em Capacitor.Plugins)');
  s = await session(BASE, { store: { comprados: ['mini_pastel'] } });
  r = await st(s.p);
  ok(r.owned.includes('mini_pastel') && !r.magroLocked, 'restaura a compra da conta: libera o Caramelo magrelo', r);
  await s.p.close();
  s = await session({ ...BASE, 'grau80-doa': '["mini_pastel","pastel_vento"]' }, { store: { comprados: [] } });
  r = await st(s.p);
  ok(!r.owned.length && r.magroLocked, 'armazenamento editado sem compra na Play: a sincronização tira (não libera de graça)', r);
  await s.p.close();
  for (const [modo, esperado, liberou] of [['ok', /Valeu demais/, true], ['cancel', /cancelada/, false], ['pending', /pendente/, false]]) {
    s = await session(BASE, { store: { compra: modo } });
    await s.p.evaluate(() => __t.openDoa()); await wait(400);
    const preco = await s.p.$eval('#doaGrid button', e => e.textContent);
    await s.p.click('#doaGrid button'); await wait(500);
    const msg = await s.p.$eval('#doaMsg', e => e.textContent);
    r = await st(s.p);
    const buy = await s.p.evaluate(() => window.__buy);
    ok(esperado.test(msg) && buy[0] === 'mini_pastel' && r.owned.includes('mini_pastel') === liberou && (modo !== 'ok' || /2,49/.test(preco)),
      `compra ${modo}: mensagem certa e caramelo ${liberou ? 'liberado' : 'continua bloqueado'}`, { msg, preco, owned: r.owned });
    await s.p.close();
  }
  console.log(`\n${pass} ok, ${fail} falha(s)`);
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
