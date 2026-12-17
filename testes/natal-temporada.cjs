// Temporada de Natal no build público (contrato G1): ativação e encerramento pelo servidor, hora do servidor com cache,
// kill switch, perfil real preservado, placar destravado, recompensas permanentes e tela de encerramento.
// A rede é toda bloqueada (nenhum acesso à produção): o versao.json e a leitura do placar são respondidos pelo teste,
// com o cabeçalho Date que o teste escolhe. O relógio do aparelho também é controlado pelo teste.
// Uso: node testes/natal-temporada.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const EXPOE = 'window.__t = { begin, finish, natalAdd, natalDecide, natalLobby, temporadaEstado, temporadaAtualizar, isLocked, renderGarage, applyLook, drawBike, unlockW, toggleCheat, LOOKS, NATAL_ACHS, WACHS, allAchs,'
  + ' get s() { return s; }, get NATAL() { return NATAL; }, get NPROG() { return NPROG; }, get unlocked() { return unlocked; }, get pick() { return pick; }, get gameMode() { return gameMode; }, get cheat() { return cheat; }, get runTok() { return runTok; } };';
const j = SRC.lastIndexOf('})();');
const HTML = SRC.slice(0, j) + EXPOE + SRC.slice(j);
const PORT = 8871, ORIGIN = 'http://127.0.0.1:' + PORT;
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

(async () => {
  browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });

  console.log('— sem leitura de servidor: a temporada não liga');
  {
    const { p, errs } = await abrir({ servidor: { falha: true }, deviceNow: INI + 2 * D, ls: REAL });
    const e = await estado(p);
    ok(!e.natal && e.btn === 'Modo Motoca' && !e.temp, 'sem rede e sem cache: jogo normal mesmo com o relógio do aparelho dentro do período', e);
    const g = await p.evaluate(() => ({ saco: !!document.getElementById('look-bag-saco'), achNatal: __t.allAchs().some(a => a.cat === 'natal'), catalogo: 'saco' in __t.LOOKS.bag.opts }));
    ok(g.catalogo && !g.saco && !g.achNatal, 'catálogo declarado, mas fora da temporada itens e conquistas natalinas não ganhos ficam escondidos', g);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }

  console.log('— servidor sem bloco "temporada" (produção de hoje): nada muda');
  {
    const { p, errs } = await abrir({ servidor: { temporada: null, serverNow: INI + 2 * D }, deviceNow: INI + 2 * D, ls: REAL });
    const e = await estado(p);
    ok(!e.natal && e.btn === 'Modo Motoca' && e.temp && e.temp.cfg === null, 'leu o servidor, sem temporada configurada: jogo normal', e);
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }

  console.log('— antes, durante e depois, pelas datas da configuração');
  for (const [nome, srvNow, espera] of [['um dia antes do início', INI - D, false], ['no período', INI + 3 * D, true], ['depois do fim', FIM + H, false]]) {
    const { p } = await abrir({ servidor: { temporada: TEMP(), serverNow: srvNow }, deviceNow: srvNow, ls: REAL });
    const e = await estado(p);
    ok(e.natal === espera && (e.btn === 'Modo Papai Noel') === espera, nome + ': temporada ' + (espera ? 'ligada' : 'desligada'), { natal: e.natal, btn: e.btn });
    await p.close();
  }

  console.log('— relógio do aparelho errado não engana: vale a hora do servidor');
  {
    const { p } = await abrir({ servidor: { temporada: TEMP(), serverNow: INI + 3 * D }, deviceNow: INI - 30 * D, ls: REAL });
    ok((await estado(p)).natal === true, 'aparelho 30 dias atrasado, servidor no período: liga');
    await p.close();
    const r2 = await abrir({ servidor: { temporada: TEMP(), serverNow: INI - 5 * D }, deviceNow: INI + 3 * D, ls: REAL });
    ok((await estado(r2.p)).natal === false, 'aparelho adiantado para dentro do período, servidor antes: não liga');
    await r2.p.close();
  }

  console.log('— temporada ligada: perfil real, placar e Modo Papai Noel');
  {
    const ctx = await browser.createBrowserContext();
    const { p, errs, reqs } = await abrir({ servidor: { temporada: TEMP(), serverNow: INI + 3 * D }, deviceNow: INI + 3 * D, ls: REAL, ctx });
    const antes = await lsTudo(p);
    ok(Object.keys(REAL).every(k => antes[k] === REAL[k]), 'perfil real intacto ao abrir com a temporada (recorde, conquistas, look, idade, tutorial)');
    ok(!Object.keys(antes).some(k => k.startsWith('grau80-natal:')), 'nenhuma chave do armazenamento isolado do laboratório');
    const r = await p.evaluate(() => ({ tut: !!document.querySelector('.tut-on, #tutMenu:not([hidden])'), age: !document.getElementById('ageModal') || document.getElementById('ageModal').hidden, best: localStorage.getItem('grau80-best') }));
    ok(!r.tut && r.age && r.best === '321.50', 'sem onboarding nem idade repetidos; recorde normal', r);
    await p.evaluate(() => __t.begin('motoca')); await wait(700);
    const v = await p.evaluate(() => ({ nt: !!__t.s.nt, modo: document.getElementById('hudMode').textContent, natal: __t.NATAL }));
    ok(v.nt && v.natal && v.modo === 'Modo Papai Noel', 'volta no Motoca vira Modo Papai Noel com estado natalino', v);
    ok(reqs.some(q => q.includes('/rpc/grau_iniciar')), 'placar destravado: pediu o bilhete grau_iniciar na volta natalina', reqs.filter(q => q.includes('rpc')));
    ok(reqs.some(q => q.startsWith('GET') && q.includes('/rest/v1/placar')), 'placar mundial carregado no lobby');
    // progressão: conta só no Motoca, fora do modo teste; concessão idempotente e gravada na hora
    const g = await p.evaluate(() => {
      __t.begin('motoca'); __t.natalAdd(600); const a = { acum: __t.NPROG.acum, ceia: !!__t.unlocked.n26_ceia, grau: !!__t.unlocked.n26_grau, treno: !!__t.unlocked.n26_treno };
      const ach = JSON.parse(localStorage.getItem('grau80-ach') || '{}'), prog = JSON.parse(localStorage.getItem('grau80-natal-26') || '{}');
      __t.natalAdd(500); const b = { acum: __t.NPROG.acum, treno: !!__t.unlocked.n26_treno };
      return { a, b, achGravada: !!ach.n26_ceia && !!ach.grau30, prog: prog.acum, jersey: __t.isLocked('jersey', __t.LOOKS.jersey.opts.noel), frame: __t.isLocked('frame', __t.LOOKS.frame.opts.rudolph) };
    });
    ok(g.a.acum === 600 && g.a.grau && g.a.ceia && !g.a.treno, '600 m somados liberam 250 e 500 m, não 1.000 m', g.a);
    ok(g.b.acum === 1100 && g.b.treno, 'mais 500 m: Trenó de Uma Roda (1.000 m)', g.b);
    ok(g.achGravada && g.prog === 600, 'conquistas no grau80-ach de sempre (sem perder as antigas) e progresso em grau80-natal-26', g);
    ok(!g.jersey && !g.frame, 'Barriga do Papai Noel e Motorizada Rudolph liberadas na garagem', g);
    await p.evaluate(() => { __t.toggleCheat(); }); await p.evaluate(() => { __t.finish && 0; });
    const t = await p.evaluate(() => { const a = __t.NPROG.acum; __t.begin('motoca'); __t.natalAdd(800); return [a, __t.NPROG.acum, !!document.getElementById('natalTeste') && !document.getElementById('natalTeste').hidden]; });
    ok(t[0] === t[1], 'volta no modo teste não soma', t);
    await p.evaluate(() => { __t.toggleCheat(); __t.begin('livre'); __t.natalAdd(800); });
    ok(await p.evaluate(() => __t.NPROG.acum === 1100 && !!__t.s.nt), 'Modo Livre: ambientação natalina, mas não soma (N6)');
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();

    console.log('— kill switch: a temporada desliga, os presentes ficam');
    const k = await abrir({ servidor: { temporada: TEMP({ ativo: false }), serverNow: INI + 4 * D }, deviceNow: INI + 4 * D, ctx });
    const ek = await estado(k.p);
    ok(!ek.natal && ek.btn === 'Modo Motoca', '"ativo": false desliga a temporada na próxima abertura', ek);
    const it = await k.p.evaluate(() => {
      const r = { treno: !!__t.unlocked.n26_treno, acum: __t.NPROG.acum, frameLock: __t.isLocked('frame', __t.LOOKS.frame.opts.rudolph), jerseyLock: __t.isLocked('jersey', __t.LOOKS.jersey.opts.noel),
        noGaragem: !!document.getElementById('look-frame-rudolph') && !!document.getElementById('look-jersey-noel'), sacoBloq: !!document.getElementById('look-bag-saco'),
        achs: __t.allAchs().filter(a => a.cat === 'natal').map(a => a.id) };
      __t.pick.frame = 'rudolph'; __t.pick.jersey = 'noel'; __t.applyLook(); __t.begin('motoca');
      r.semNt = !__t.s.nt; return r;
    });
    await wait(400);
    ok(it.treno && it.acum === 1100, 'conquistas e progresso preservados', it);
    ok(!it.frameLock && !it.jerseyLock && it.noGaragem && !it.sacoBloq, 'itens ganhos continuam na garagem e equipáveis; o não ganho (Saco) some fora da temporada', it);
    ok(it.semNt && it.achs.join() === 'n26_grau,n26_ceia,n26_treno', 'volta sem estado natalino; só as conquistas natalinas ganhas aparecem', it);
    ok(!k.errs.length, 'itens desenhados numa volta normal sem erro', k.errs.slice(0, 3));
    await k.p.close(); await ctx.close();
  }

  console.log('— cache: offline, validade de 72 h, relógio que volta e fim');
  {
    const ctx = await browser.createBrowserContext();
    const a = await abrir({ servidor: { temporada: TEMP(), serverNow: INI + 3 * D }, deviceNow: INI + 3 * D, ls: REAL, ctx });
    ok((await estado(a.p)).natal, 'leitura online no período');
    await a.p.evaluate(() => { __t.begin('motoca'); __t.natalAdd(300); }); // jogou a temporada
    await a.p.close();
    for (const [nome, dev, espera] of [['offline 10 h depois', INI + 3 * D + 10 * H, true], ['offline 71 h depois', INI + 3 * D + 71 * H, true], ['offline 73 h depois (cache vencido)', INI + 3 * D + 73 * H, false],
      ['relógio do aparelho volta 2 h antes da leitura', INI + 3 * D - 2 * H, false]]) {
      const o = await abrir({ servidor: { falha: true }, deviceNow: dev, ctx });
      ok((await estado(o.p)).natal === espera, nome + ': ' + (espera ? 'continua' : 'desliga'));
      await o.p.close();
    }
    // o cache nunca passa do fim: leitura perto do fim, offline depois do fim
    const b = await abrir({ servidor: { temporada: TEMP(), serverNow: FIM - 2 * H }, deviceNow: FIM - 2 * H, ctx });
    ok((await estado(b.p)).natal, 'leitura 2 h antes do fim: ligada');
    await b.p.evaluate(() => __t.begin('motoca')); await wait(300);
    // volta que atravessa o fim: o relógio passa do fim no meio da volta e ela continua natalina até acabar
    await b.p.evaluate(fim => { window.__desvio += (fim + 60e3) - Date.now(); }, FIM);
    ok(await b.p.evaluate(() => __t.NATAL && !!__t.s.nt), 'volta começada antes do fim continua natalina depois do fim');
    await b.p.close();
    const c = await abrir({ servidor: { falha: true }, deviceNow: FIM + H, ctx });
    const ec = await estado(c.p);
    ok(!ec.natal, 'offline depois do fim: o cache não estende a temporada', ec.est);
    ok(ec.fimModal, 'tela de encerramento na primeira abertura depois do fim');
    const txt = await c.p.evaluate(() => ({ t: document.getElementById('natalFimTitle').textContent, itens: [...document.querySelectorAll('#natalFimLista li')].map(l => l.textContent) }));
    ok(txt.t === 'O Natal acabou, os presentes ficam', 'texto aprovado', txt.t);
    await c.p.close();
    const d2 = await abrir({ servidor: { falha: true }, deviceNow: FIM + 2 * H, ctx });
    ok(!(await estado(d2.p)).fimModal, 'a tela de encerramento aparece uma vez só');
    await d2.p.close(); await ctx.close();
  }

  console.log('— jogador que não jogou a temporada não vê a tela de fim');
  {
    const ctx = await browser.createBrowserContext();
    const a = await abrir({ servidor: { temporada: TEMP(), serverNow: FIM + H }, deviceNow: FIM + H, ls: REAL, ctx });
    ok(!(await estado(a.p)).fimModal, 'sem voltas natalinas e sem itens: sem tela');
    await a.p.close(); await ctx.close();
  }

  console.log('— equivalência quadro a quadro: física e colisão com a temporada ligada x desligada');
  {
    async function run(temporadaOn, modo = 'motoca', look = null) {
      const c = await browser.createBrowserContext(), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.setRequestInterception(true);
      p.on('request', q => q.url().startsWith(ORIGIN) || q.url().startsWith('data:') || q.url().startsWith('blob:') ? q.continue() : q.abort('internetdisconnected'));
      const temp = temporadaOn ? JSON.stringify({ cfg: TEMP(), dif: 0, lido: INI + 3 * D }) : null;
      await p.evaluateOnNewDocument((real, temp, look, base) => {
        for (const k in real) localStorage.setItem(k, real[k]);
        localStorage.setItem('grau80-look', look || '{"model":"caicara","frame":"agua"}');
        if (temp) localStorage.setItem('grau80-temporada', temp);
        let seed = 4242; Math.random = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
        window.__vt = 1000; const qq = []; performance.now = () => window.__vt; Date.now = () => base + window.__vt;
        window.requestAnimationFrame = cb => { qq.push(cb); return qq.length; };
        window.__tick = ms => { window.__vt += ms; const cbs = qq.splice(0); for (const cb of cbs) cb(window.__vt); };
      }, REAL, temp, look ? JSON.stringify(look) : null, INI + 3 * D + 60e3);
      await p.setViewport({ width: 1280, height: 720 });
      await p.goto(ORIGIN + '/', { waitUntil: 'load' });
      const log = await p.evaluate(modo => {
        for (let i = 0; i < 30; i++) window.__tick(1000 / 60);
        let wmax = 0; const out = [], r = v => v == null ? null : Math.round(v * 1e6) / 1e6, o = x => x ? [r(x.x), r(x.v), x.state, r(x.flat)] : null;
        const snap = () => { const s = __t.s, L = s.law; return [r(s.x), r(s.v), r(s.th), r(s.om), r(s.wDist), s.mode, s.reason, o(L.car), L.bikes.map(o), o(L.fuga), o(L.thief), o(L.uno),
          s.pack.dogs.map(o), s.kite ? [r(s.kite.kx), r(s.kite.ky), s.kite.cut] : null, [L.carDone, L.esqDone, L.unoDone, L.thiefDone, L.carEscaped, L.esqEscaped, L.thiefEscaped, L.unoBeaten].join()].join('|'); };
        __t.toggleCheat(); __t.begin(modo);
        for (let i = 0; i < 90; i++) window.__tick(1000 / 60);
        __t.s.wStart -= 80;
        for (let i = 0; i < 3600; i++) { window.__tick(1000 / 60); if (i % 2 === 0) out.push(snap()); wmax = Math.max(wmax, __t.s.wDist); if (i === 1500) __t.s.wStart -= 150; if (i === 2700) __t.s.wStart -= 330; }
        __t.toggleCheat(); __t.s.th = 1.75;
        for (let i = 0; i < 300 && __t.s.mode !== 'over'; i++) { window.__tick(1000 / 60); out.push(snap()); }
        window.__wmax = wmax; return out;
      }, modo);
      const extra = await p.evaluate(() => ({ natal: __t.NATAL, ent: __t.s.nt ? __t.s.nt.ent : -1, wmax: Math.round(window.__wmax) }));
      await c.close();
      return { log, errs, extra };
    }
    const dif = (A, B) => { for (let i = 0; i < Math.min(A.log.length, B.log.length); i++) if (A.log[i] !== B.log[i]) return i; return A.log.length === B.log.length ? -1 : Math.min(A.log.length, B.log.length); };
    const OFF = await run(false), ON = await run(true);
    ok(!OFF.errs.length && !ON.errs.length && !OFF.extra.natal && ON.extra.natal, 'temporada desligada x ligada nas duas partidas, sem erro de JavaScript', [OFF.extra, ON.extra, ...OFF.errs, ...ON.errs].slice(0, 4));
    const d = dif(OFF, ON);
    ok(d === -1, 'Motoca: estado idêntico em todos os quadros (posição, velocidade, ângulo, giro, grau, desafios, caramelos, pipa e fim)', d === -1 ? ON.log.length + ' quadros' : { i: d, off: OFF.log[d], on: ON.log[d] });
    ok(ON.extra.ent >= 2, 'a volta comparada passa por entregas', ON.extra);
    const VK = await run(true, 'motoca', { cabeca: 'noel', frame: 'rudolph', jersey: 'noel', bag: 'saco', model: 'caicara', dog: 'rudolph' });
    const dk = dif(OFF, VK);
    ok(dk === -1 && !VK.errs.length, 'com uniforme do Papai Noel, saco, Motorizada Rudolph e Caramelo Rudolph: idêntico ao jogo normal', dk === -1 ? VK.log.length + ' quadros' : { i: dk });
    const VN = await run(false, 'motoca', { cabeca: 'noia', frame: 'rudolph', model: 'caicara' });
    const dn = dif(OFF, VN);
    ok(dn === -1 && !VN.errs.length, 'fora da temporada, com a fantasia do Nóia e a Motorizada Rudolph: idêntico ao jogo normal', dn === -1 ? VN.log.length + ' quadros' : { i: dn });
    const LOFF = await run(false, 'livre'), LON = await run(true, 'livre');
    const dl = dif(LOFF, LON);
    ok(dl === -1 && !LOFF.errs.length && !LON.errs.length, 'Modo Livre: idêntico com a temporada ligada e desligada', dl === -1 ? LON.log.length + ' quadros' : { i: dl });
  }

  await browser.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
