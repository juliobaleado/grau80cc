// Laboratório de Natal (branch natal): liga só com ?natal (ou em /natal/), isola armazenamento e rede, entrega presentes nos
// marcos, soma a progressão e libera as conquistas/cosméticos natalinos. Desligado, nada natalino aparece.
// Uso: node testes/natal.cjs [pasta das capturas]
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const OUT = process.argv[2] || path.join(__dirname, '..', 'play-store', 'natal');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, finish, stepNatal, setPause, toggleCheat, isLocked, LOOKS, WACHS, NATAL_ACHS, get NPROG() { return NPROG; }, get unlocked() { return unlocked; }, get cheat() { return cheat; }, get s() { return s; } };\n' + html.slice(j);
const PORT = 8841;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html' || u === '/natal/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); return; }
  const f = path.join(__dirname, '..', decodeURIComponent(u));
  if (f.startsWith(path.join(__dirname, '..')) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); r.end(fs.readFileSync(f)); return; }
  r.writeHead(404); r.end();
}).listen(PORT);
const ORIGIN = 'http://127.0.0.1:' + PORT;
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
// jogador "de verdade" que já tem dados no jogo normal: nada disso pode mudar no laboratório
const REAL = { 'grau80-nasc': '1990', 'grau80-instrucoes': 'fechado', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-nome-pedido': '1', 'grau80-novidades': 'welcome-1',
  'grau80-best': '321.50', 'grau80-ach': '{"grau30":true,"grau200":true}', 'grau80-look': '{"bag":"aifode","model":"xr","frame":"creme"}', 'grau80-mode': 'motoca' };
// o mesmo onboarding já feito, mas dentro do armazenamento isolado do laboratório
const NAT = { 'grau80-natal:grau80-nasc': '1990', 'grau80-natal:grau80-instrucoes': 'fechado', 'grau80-natal:grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-natal:grau80-nome-pedido': '1', 'grau80-natal:grau80-novidades': 'welcome-1' };
async function page(b, { gate = true } = {}) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
  const errs = [], ext = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('request', q => { if (!q.url().startsWith(ORIGIN) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) ext.push(q.url()); });
  await p.evaluateOnNewDocument((real, nat, gate) => {
    if (!sessionStorage.getItem('__seed')) { for (const k in real) localStorage.setItem(k, real[k]); for (const k in nat) localStorage.setItem(k, nat[k]); sessionStorage.setItem('__seed', '1'); }
    if (gate) sessionStorage.setItem('grau80-natal-lab', '1');
    window.__realLS = localStorage; // só o teste guarda o armazenamento de verdade, antes do laboratório trocar
  }, REAL, NAT, gate);
  return { p, errs, ext };
}
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });

  console.log('— desligado (jogo normal)');
  {
    const { p, errs } = await page(b);
    await p.goto(ORIGIN + '/', { waitUntil: 'load' }); await wait(1500);
    const r = await p.evaluate(() => ({ on: window.GRAU_NATAL, cls: document.documentElement.classList.contains('natal'), badge: !!document.getElementById('natalBadge'),
      robots: !!document.querySelector('meta[name=robots]'), manifest: !!document.querySelector('link[rel=manifest]'), btn: document.querySelector('#goStart b').textContent,
      saco: 'saco' in __t.LOOKS.bag.opts, noel: 'noel' in __t.LOOKS.cabeca.opts || 'noel' in __t.LOOKS.jersey.opts, wach: __t.WACHS.some(a => a.cat === 'natal'),
      multi: getComputedStyle(document.getElementById('goMulti')).display !== 'none', gate: !!document.getElementById('natalGate'), best: localStorage.getItem('grau80-best') }));
    ok(r.on === false && !r.cls, 'sem ?natal o laboratório fica desligado');
    ok(!r.badge && !r.robots && r.manifest && !r.gate, 'sem selo, sem noindex, manifest normal, sem portão');
    ok(r.btn === 'Modo Motoca' && r.multi, 'lobby normal (Modo Motoca e Multiplayer)', r.btn);
    ok(!r.saco && !r.noel && !r.wach, 'nenhum cosmético nem conquista natalina no jogo normal');
    ok(r.best === '321.50', 'jogo normal lê o recorde normal', r.best);
    await p.evaluate(() => __t.begin('motoca')); await wait(800);
    ok(await p.evaluate(() => !__t.s.nt), 'volta normal sem estado natalino');
    await p.screenshot({ path: path.join(OUT, 'desligado-volta.png') });
    ok(!errs.length, 'sem erro de página (desligado)', errs.slice(0, 3));
    await p.close();
  }

  console.log('— portão do laboratório');
  {
    const { p, errs } = await page(b, { gate: false });
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(800);
    ok(await p.evaluate(() => !!document.getElementById('natalGate')), 'sem código: portão na frente do jogo');
    await p.type('#natalCode', 'errado'); await p.click('#natalGate button'); await wait(300);
    ok(/errado/.test(await p.$eval('#natalErr', e => e.textContent)), 'código errado avisa');
    await p.$eval('#natalCode', e => { e.value = ''; }); await p.type('#natalCode', 'noel80'); await p.click('#natalGate button'); await wait(300);
    ok(await p.evaluate(() => !document.getElementById('natalGate')), 'código certo libera');
    await p.reload({ waitUntil: 'load' }); await wait(500);
    ok(await p.evaluate(() => !document.getElementById('natalGate')), 'na mesma aba não pede de novo');
    ok(!errs.length, 'sem erro de página (portão)', errs.slice(0, 3));
    await p.close();
  }

  console.log('— ligado (?natal): isolamento, lobby, entregas, progressão');
  {
    const { p, errs, ext } = await page(b);
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(2500);
    const realSnap = () => p.evaluate(() => { const ls = window.__realLS, o = {};
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (!k.startsWith('grau80-natal:')) o[k] = ls.getItem(k); } return o; });
    const snap0 = await realSnap();
    const r = await p.evaluate(() => {
      const vis = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && !e.hidden; };
      return { on: window.GRAU_NATAL, robots: (document.querySelector('meta[name=robots]') || {}).content, manifest: !!document.querySelector('link[rel=manifest]'),
        badge: !!document.getElementById('natalBadge'), tag: document.querySelector('#goStart .mtag').textContent, btn: document.querySelector('#goStart b').textContent,
        small: document.querySelector('#goStart small').textContent, multi: vis('goMulti'), free: vis('goFree'), shop: vis('agenorBtn'), rank: vis('navRank'), fb: vis('fbBtn'),
        chat: getComputedStyle(document.getElementById('lobby')).display !== 'none', board: getComputedStyle(document.querySelector('.leftcol .board')).display !== 'none',
        best: localStorage.getItem('grau80-best'), look: localStorage.getItem('grau80-look') };
    });
    ok(r.on === true && r.robots === 'noindex,nofollow' && !r.manifest, 'ligado: noindex,nofollow e sem manifest', r.robots);
    ok(r.badge && r.tag === 'Natal' && r.btn === 'Modo Papai Noel', 'lobby: selo de laboratório e Modo Papai Noel', [r.tag, r.btn]);
    ok(/0 m somados · próxima: Papai no Grau \(250 m\)/.test(r.small), 'lobby mostra a progressão e a próxima conquista', r.small);
    ok(!r.multi && !r.free && !r.shop && !r.rank && !r.fb && !r.chat && !r.board, 'sem multiplayer, livre, loja/doação, ranking, feedback, chat e placar', r);
    ok(r.best === null && r.look === null, 'não enxerga o recorde nem o visual do jogo normal (armazenamento isolado)', [r.best, r.look]);
    await p.screenshot({ path: path.join(OUT, 'natal-lobby.png') });

    // tentativa direta de rede externa: o laboratório recusa
    const net = await p.evaluate(async () => { const o = {}; try { await fetch('https://heimruhhkkqtjbrwhcvr.supabase.co/rest/v1/placar'); o.fetch = 'passou'; } catch (e) { o.fetch = 'recusado'; }
      try { new WebSocket('wss://heimruhhkkqtjbrwhcvr.supabase.co/realtime/v1/websocket'); o.ws = 'passou'; } catch (e) { o.ws = 'recusado'; } o.rtc = typeof window.RTCPeerConnection; return o; });
    ok(net.fetch === 'recusado' && net.ws === 'recusado' && net.rtc === 'undefined', 'fetch externo, WebSocket e RTCPeerConnection recusados', net);

    // volta com piloto automático (modo teste) só pra ver as entregas na tela: o modo teste não soma progressão
    await p.evaluate(() => { __t.toggleCheat(); __t.begin('motoca'); }); await wait(2500);
    const st0 = await p.evaluate(() => ({ mode: __t.s.mode, act: __t.s.active, hud: document.getElementById('hudMode').textContent }));
    ok(st0.mode === 'ride' && /Modo Papai Noel/.test(st0.hud), 'Modo Papai Noel começa (rótulo no HUD)', st0);
    await p.screenshot({ path: path.join(OUT, 'natal-saida-com-saco.png') });
    await p.evaluate(() => { const s = __t.s; s.wDist = 88; s.wStart = s.x - 88; }); await wait(400);
    ok(await p.evaluate(() => __t.s.nt.groups.some(g => g.m === 100)), 'grupo de crianças e caramelos aparece antes dos 100 m');
    await p.screenshot({ path: path.join(OUT, 'natal-grupo-chegando.png') });
    let thrown = false;
    for (let i = 0; i < 40 && !thrown; i++) { await wait(100); thrown = await p.evaluate(() => __t.s.nt.ent >= 1); }
    ok(thrown, 'entrega automática aos 100 m');
    await wait(150); await p.screenshot({ path: path.join(OUT, 'natal-entrega-arremesso.png') });
    await wait(550); await p.screenshot({ path: path.join(OUT, 'natal-entrega-comemoracao.png') });
    await wait(600);
    const e1 = await p.evaluate(() => ({ ent: __t.s.nt.ent, next: __t.s.nt.next, gifts: __t.s.nt.gifts.length, land: __t.s.nt.gifts.filter(g => g.land).length, joy: __t.s.nt.groups.some(g => g.joy > 0),
      prog: __t.NPROG.acum, entregas: __t.NPROG.entregas, ach: !!__t.unlocked.n26_entrega }));
    ok(e1.ent === 1 && e1.next === 500, 'uma entrega só no marco de 100 m; próximo marco 500', e1);
    ok(e1.gifts === 5 && e1.land >= 1 && e1.joy, 'presentes caem na calçada e o grupo comemora', e1);
    ok(e1.prog === 0 && e1.entregas === 0 && !e1.ach, 'modo teste não soma progressão nem libera conquista', e1);
    await p.evaluate(() => { const s = __t.s; s.wDist = 492; s.wStart = s.x - 492; }); await wait(1600);
    ok(await p.evaluate(() => __t.s.nt.ent === 2 && __t.s.nt.next === 1000), 'segunda entrega aos 500 m, próximo 1.000');
    await p.screenshot({ path: path.join(OUT, 'natal-entrega-500m.png') });

    // progressão de verdade (fora do modo teste), com o jogo pausado e o passo natalino chamado direto
    await p.evaluate(() => { __t.toggleCheat(); __t.begin('motoca'); __t.setPause(true); const s = __t.s; s.mode = 'ride'; s.active = true; s.wDist = 95; s.wStart = s.x - 95; __t.stepNatal(0.016); });
    ok(await p.evaluate(() => __t.s.nt.groups.length === 1 && __t.s.nt.ent === 0), 'grupo criado antes do marco, sem entregar antes da hora');
    await p.evaluate(() => { __t.s.wDist = 100.2; __t.stepNatal(0.016); __t.stepNatal(0.016); __t.stepNatal(0.016); });
    const e2 = await p.evaluate(() => ({ ent: __t.s.nt.ent, entregas: __t.NPROG.entregas, ach: !!__t.unlocked.n26_entrega, saco: !__t.isLocked('bag', __t.LOOKS.bag.opts.saco) }));
    ok(e2.ent === 1 && e2.entregas === 1, 'marco cruzado vale uma entrega só (três passos no mesmo marco)', e2);
    ok(e2.ach && e2.saco, 'Primeira Entrega liberada e o Saco do Papai Noel destravado', e2);
    await p.evaluate(() => { __t.s.wDist = 260; __t.stepNatal(0.016); });
    ok(await p.evaluate(() => !!__t.unlocked.n26_grau && !__t.unlocked.n26_ceia), 'Papai no Grau libera durante a volta (somado 260 m)');
    await p.evaluate(() => { __t.s.runBest = 0; __t.finish('landed'); }); await wait(1200);
    const e3 = await p.evaluate(() => ({ acum: __t.NPROG.acum, voltas: __t.NPROG.voltas, end: (document.getElementById('natalEnd') || {}).textContent, send: document.getElementById('gSend').hidden }));
    ok(Math.round(e3.acum) === 260 && e3.voltas === 1, 'fim da volta soma o grau na progressão do Natal', e3);
    ok(/Natal: 260 m somados · 1 entrega nesta volta · próxima: Só vim pela ceia \(500 m\)/.test(e3.end || ''), 'tela de fim mostra soma, entregas e próxima meta', e3.end);
    ok(e3.send === true, 'tela de fim não oferece envio ao placar mundial');
    await p.screenshot({ path: path.join(OUT, 'natal-fim.png') });
    await p.evaluate(() => { __t.begin('motoca'); __t.setPause(true); const s = __t.s; s.mode = 'ride'; s.active = true; s.wDist = 2300; s.wStart = s.x - 2300; __t.stepNatal(0.016); __t.finish('landed'); });
    await wait(1000);
    const e4 = await p.evaluate(() => ({ acum: Math.round(__t.NPROG.acum), got: __t.NATAL_ACHS.filter(a => __t.unlocked[a[0]]).map(a => a[0]),
      barriga: !__t.isLocked('jersey', __t.LOOKS.jersey.opts.noel), gorro: !__t.isLocked('cabeca', __t.LOOKS.cabeca.opts.noel) }));
    ok(e4.acum === 2560 && e4.got.join() === 'n26_entrega,n26_grau,n26_ceia,n26_treno,n26_quebrada,n26_norte', 'somado 2.560 m: libera até Novo norte é o sul', e4);
    ok(e4.barriga && e4.gorro, 'Barriga e o kit óculos + gorro + barba destravados', e4);
    // veste o kit completo e confere no lobby
    await p.evaluate(() => { localStorage.setItem('grau80-look', JSON.stringify({ bag: 'saco', jersey: 'noel', cabeca: 'noel', model: 'caicara', frame: 'agua' })); });
    await p.reload({ waitUntil: 'load' }); await wait(2000);
    await p.screenshot({ path: path.join(OUT, 'natal-lobby-kit-noel.png') });
    await p.evaluate(() => document.getElementById('goAch').click()); await wait(400);
    await p.evaluate(() => { const t = [...document.querySelectorAll('#achTabs button')].find(b => b.textContent === 'Natal'); t && t.click(); }); await wait(300);
    const tab = await p.evaluate(() => [...document.querySelectorAll('#achGrid .achc b')].map(b => b.textContent));
    ok(tab.length === 8 && tab.includes('É por que eu sou verde, não é?') && tab.includes('Ho Ho Houve Grau'), 'aba Natal com as 8 conquistas, nomes do briefing', tab);
    await p.screenshot({ path: path.join(OUT, 'natal-conquistas.png') });

    // isolamento do armazenamento: as chaves do jogo normal continuam exatamente iguais e tudo do laboratório tem prefixo
    const snap1 = await realSnap();
    const changed = [...new Set(Object.keys(snap0).concat(Object.keys(snap1)))].filter(k => snap0[k] !== snap1[k]);
    ok(!changed.length && Object.keys(REAL).every(k => snap1[k] === REAL[k]), 'chaves fora do prefixo idênticas antes e depois do laboratório (nenhuma criada, mudada ou apagada)', changed);
    ok(await p.evaluate(() => { const ls = window.__realLS; return !!ls.getItem('grau80-natal:grau80-natal-26'); }), 'progressão guardada em grau80-natal:grau80-natal-26');
    await p.close();
    ok(!ext.some(u => /supabase|resend|googleapis|gstatic|google-analytics/.test(u)), 'nenhuma requisição externa durante o laboratório', ext.slice(0, 5));
    ok(!errs.length, 'sem erro de página (ligado)', errs.slice(0, 3));
  }

  console.log('— atalho /natal/');
  {
    const { p, errs } = await page(b);
    await p.goto(ORIGIN + '/natal/', { waitUntil: 'load' }); await wait(1200);
    ok(await p.evaluate(() => window.GRAU_NATAL === true && document.querySelector('#goStart b').textContent === 'Modo Papai Noel'), 'abrir em /natal/ liga o laboratório');
    ok(!errs.length, 'sem erro de página (/natal/)', errs.slice(0, 3));
    await p.close();
  }
  console.log(`\n${pass} ok, ${fail} falha(s)   capturas em ${OUT}`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(2); });
