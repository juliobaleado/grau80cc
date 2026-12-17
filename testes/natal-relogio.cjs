// Manipulação repetida do relógio do aparelho (G1, item 3): não duplica recompensas, não reinicia a progressão e não
// prolonga a temporada além do encerramento oficial. A antecipação pelo relógio (até 72 h depois de uma leitura válida)
// é risco aceito: só liga a ambientação e a progressão local, sem física, placar ou outros jogadores.
// Rede toda bloqueada; versao.json e Date respondidos pelo teste. Uso: node testes/natal-relogio.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const EXPOE = 'window.__t = { begin, finish, natalAdd, natalDecide, natalLobby, temporadaEstado, temporadaAtualizar, isLocked, renderGarage, applyLook, drawBike, unlockW, toggleCheat, LOOKS, NATAL_ACHS, WACHS, allAchs,'
  + ' get s() { return s; }, get NATAL() { return NATAL; }, get NPROG() { return NPROG; }, get unlocked() { return unlocked; }, get pick() { return pick; }, get gameMode() { return gameMode; }, get cheat() { return cheat; }, get runTok() { return runTok; } };';
const j = SRC.lastIndexOf('})();');
const HTML = SRC.slice(0, j) + EXPOE + SRC.slice(j);
const PORT = 8872, ORIGIN = 'http://127.0.0.1:' + PORT;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(HTML); }
  const f = path.join(__dirname, '..', decodeURIComponent(u));
  if (f.startsWith(path.join(__dirname, '..')) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); return r.end(fs.readFileSync(f)); }
  r.writeHead(404); r.end();
}).listen(PORT);
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const H = 3600e3, D = 24 * H;
const INI = Date.parse('2026-12-20T00:00:00-03:00'), FIM = Date.parse('2027-01-06T23:59:59-03:00');
const TEMP = (o = {}) => ({ id: 'natal26', inicio: '2026-12-20T00:00:00-03:00', fim: '2027-01-06T23:59:59-03:00', ativo: true, ...o });
// jogador que já tem dados: nada disso pode mudar por causa da temporada
const REAL = { 'grau80-nasc': '1990', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-nome-pedido': '1',
  'grau80-novidades': 'welcome-1', 'grau80-best': '321.50', 'grau80-ach': '{"grau30":true,"grau200":true}', 'grau80-look': '{"bag":"aifode","model":"xr","frame":"creme"}',
  'grau80-mode': 'motoca', 'grau80-musica': 'off', 'grau80-nome': 'Teste Natal' };

let browser;
// servidor: { temporada (objeto, null = sem bloco), serverNow (ms, hora do Date), falha: true = sem rede }
// aparelho: deviceNow (ms) no momento do carregamento; o relógio anda normalmente depois
async function abrir({ servidor = null, deviceNow, ls = {}, ctx = null } = {}) {
  const c = ctx || await browser.createBrowserContext();
  const p = await c.newPage(); await p.setViewport({ width: 1280, height: 720 });
  const errs = [], reqs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setRequestInterception(true);
  p.on('request', q => {
    const u = q.url();
    if (u.startsWith(ORIGIN) || u.startsWith('data:') || u.startsWith('blob:')) return q.continue();
    reqs.push(q.method() + ' ' + u.replace(/\?.*/, ''));
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'Date' };
    if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors });
    if (!servidor || servidor.falha) return q.abort('internetdisconnected');
    const date = new Date(servidor.serverNow + (Date.now() - servidor.t0)).toUTCString();
    if (u.includes('/versao.json')) return q.respond({ status: 200, headers: { ...cors, date, 'content-type': 'application/json' }, body: JSON.stringify({ minimo: 5, atual: 13, teste: false, ...(servidor.temporada ? { temporada: servidor.temporada } : {}) }) });
    if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date, 'content-type': 'application/json' }, body: '[]' });
    if (u.includes('/rpc/grau_iniciar')) return q.respond({ status: 200, headers: { ...cors, date, 'content-type': 'application/json' }, body: '"00000000-0000-4000-8000-000000000000"' });
    return q.abort('internetdisconnected');
  });
  if (servidor) servidor.t0 = Date.now();
  await p.evaluateOnNewDocument((ls, deviceNow) => {
    if (!sessionStorage.getItem('__seed')) { for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__seed', '1'); }
    if (deviceNow) { const real = Date.now, base = real.call(Date); window.__desvio = deviceNow - base; Date.now = () => real.call(Date) + window.__desvio; }
  }, ls, deviceNow || 0);
  await p.goto(ORIGIN + '/', { waitUntil: 'load' });
  await wait(900);
  return { p, errs, reqs, ctx: c };
}
const estado = p => p.evaluate(() => ({ natal: __t.NATAL, btn: document.querySelector('#goStart b').textContent, est: __t.temporadaEstado(),
  fimModal: !document.getElementById('natalFimModal').hidden, temp: JSON.parse(localStorage.getItem('grau80-temporada') || 'null') }));
const lsTudo = p => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });


const unl = p => p.evaluate(() => Object.keys(__t.unlocked).filter(k => k.startsWith('n26_')).sort());
const prog = p => p.evaluate(() => ({ ...__t.NPROG }));
(async () => {
  browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  const errosTodos = [];
  const usar = async o => { const r = await abrir(o); r.p.on('pageerror', e => errosTodos.push(e.message)); return r; };

  console.log('— A. relógio para trás e para frente, várias vezes, com progresso já ganho');
  {
    const ctx = await browser.createBrowserContext();
    const T0 = INI + 2 * D;
    let x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: T0 }, deviceNow: T0, ls: REAL });
    ok((await estado(x.p)).natal, 'temporada ligada pela hora do servidor');
    await x.p.evaluate(() => { __t.begin('motoca'); __t.natalAdd(300); });
    const p0 = await prog(x.p), u0 = await unl(x.p);
    ok(p0.acum === 300 && u0.join() === 'n26_grau', 'volta natalina somou 300 m e liberou só a conquista de 250 m (Papai no Grau)', { p0, u0 });
    await x.p.close();
    const giros = [['aparelho 10 dias para trás, sem rede', T0 - 10 * D, null], ['aparelho 5 dias para frente, sem rede', T0 + 5 * D, null],
      ['aparelho 1 ano para trás, sem rede', T0 - 365 * D, null], ['de volta à hora certa, com rede', T0 + H, T0 + H],
      ['aparelho 20 dias para frente, com rede', T0 + 20 * D, T0 + 2 * H], ['aparelho 3 dias para trás, sem rede', T0 - 3 * D, null]];
    for (let volta = 1; volta <= 2; volta++) for (const [nome, dev, srvNow] of giros) {
      x = await usar({ ctx, servidor: srvNow ? { temporada: TEMP(), serverNow: srvNow } : { falha: true }, deviceNow: dev });
      await x.p.evaluate(() => __t.natalCheck && __t.natalCheck(__t.NPROG.acum)).catch(() => {});
      const e = await estado(x.p), pr = await prog(x.p), u = await unl(x.p);
      const esperado = srvNow ? true : (dev >= T0 - 5 * 60e3 && dev - T0 <= 72 * H);
      ok(pr.acum === p0.acum && pr.voltas === p0.voltas && pr.melhor === p0.melhor && u.join() === u0.join() && e.natal === esperado,
        `rodada ${volta} · ${nome}: progresso e conquistas intactos, sem duplicar; temporada ${esperado ? 'ligada' : 'desligada'}`, { acum: pr.acum, voltas: pr.voltas, u: u.length, natal: e.natal });
      await x.p.close();
    }
    const ach = await (await usar({ ctx, servidor: { falha: true }, deviceNow: T0 })).p.evaluate(() => JSON.parse(localStorage.getItem('grau80-ach')));
    ok(ach.grau30 && ach.grau200 && Object.keys(ach).filter(k => k.startsWith('n26_')).length === u0.length, 'conquistas da base preservadas e nenhuma natalina a mais no armazenamento', Object.keys(ach));
    await ctx.close();
  }

  console.log('— B. nada prolonga a temporada além do encerramento oficial');
  {
    const ctx = await browser.createBrowserContext();
    let x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: FIM - H }, deviceNow: FIM - H, ls: { ...REAL, 'grau80-natal-26': '{"acum":1200,"melhor":500,"voltas":4,"entregas":9}', 'grau80-ach': '{"grau30":true,"n26_entrega":true,"n26_ceia":true,"n26_treno":true}' } });
    ok((await estado(x.p)).natal, 'última hora da temporada, lida do servidor');
    await x.p.close();
    for (const [nome, dev, esperado] of [['sem rede, aparelho meia hora depois (antes do fim)', FIM - 30 * 60e3, true], ['sem rede, aparelho 2 h depois (já passou do fim)', FIM + H, false],
      ['sem rede, aparelho voltado para 10 h antes da leitura', FIM - 11 * H, false], ['sem rede, aparelho 2 dias para trás', FIM - 2 * D, false],
      ['sem rede, de novo meia hora depois', FIM - 30 * 60e3 + 60e3, true], ['sem rede, aparelho 1 semana depois', FIM + 7 * D, false]]) {
      x = await usar({ ctx, servidor: { falha: true }, deviceNow: dev });
      const e = await estado(x.p);
      if (dev === FIM + H) ok(e.fimModal, 'sem rede, já depois do fim: a tela de encerramento aparece uma vez', { fim: e.fimModal });
      ok(e.natal === esperado, nome + ': temporada ' + (esperado ? 'ligada (dentro do período, cache válido)' : 'desligada'), { natal: e.natal });
      await x.p.close();
    }
    x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: FIM + H }, deviceNow: FIM - 5 * D });
    let e = await estado(x.p);
    ok(!e.natal && !e.fimModal, 'servidor já depois do fim, aparelho 5 dias atrasado: desligada, e a tela de encerramento não se repete', { natal: e.natal, fim: e.fimModal });
    await x.p.close();
    let reapareceu = false;
    for (const dev of [FIM - 5 * D, FIM - H, FIM + 2 * D]) {
      x = await usar({ ctx, servidor: { falha: true }, deviceNow: dev });
      e = await estado(x.p); if (e.natal || e.fimModal) reapareceu = true;
      await x.p.close();
    }
    ok(!reapareceu, 'depois de ler o fim, nenhuma mudança de relógio religa a temporada nem repete a tela de encerramento');
    x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: FIM + 3 * D }, deviceNow: INI + D });
    const g = await x.p.evaluate(() => ({ saco: !!document.getElementById('look-bag-saco'), lock: __t.isLocked('bag', __t.LOOKS.bag.opts.saco), pr: __t.NPROG.acum }));
    ok(!(await estado(x.p)).natal && g.saco && !g.lock && g.pr === 1200, 'presentes ganhos continuam equipáveis e o progresso não zera depois do fim', g);
    await x.p.close(); await ctx.close();
  }

  console.log('— C. antecipação pelo relógio (risco aceito): só ambientação e progressão local');
  {
    const ctx = await browser.createBrowserContext();
    let x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: INI - D }, deviceNow: INI - D, ls: REAL });
    ok(!(await estado(x.p)).natal, 'véspera lida do servidor: desligada');
    await x.p.close();
    x = await usar({ ctx, servidor: { falha: true }, deviceNow: INI + 6 * H });
    const e = await estado(x.p);
    ok(e.natal, 'sem rede, aparelho adiantado 30 h (dentro das 72 h do cache): a ambientação liga (risco aceito e registrado)');
    const fis = await x.p.evaluate(() => { __t.begin('motoca'); return { modo: __t.gameMode, ck: __t.s.nt && __t.s.nt.ck, tok: __t.runTok }; });
    ok(fis.modo === 'motoca', 'é o mesmo Motoca do placar normal (física e envio idênticos, conferidos quadro a quadro no natal-temporada)', fis);
    await x.p.close();
    x = await usar({ ctx, servidor: { temporada: TEMP(), serverNow: INI - D + 2 * H }, deviceNow: INI + 7 * H });
    ok(!(await estado(x.p)).natal, 'assim que há rede, a hora do servidor manda: desligada de novo');
    await x.p.close();
    x = await usar({ ctx, servidor: { falha: true }, deviceNow: INI + 8 * H });
    ok(!(await estado(x.p)).natal, 'e o relógio adiantado não religa com o cache novo (a diferença é corrigida)');
    await x.p.close(); await ctx.close();
  }
  ok(!errosTodos.length, 'sem erro de página em nenhuma abertura', errosTodos.slice(0, 3));
  await browser.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
