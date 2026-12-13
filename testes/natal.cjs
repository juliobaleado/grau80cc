// Laboratório de Natal (branch natal): liga só com ?natal (ou em /natal/), isola armazenamento e rede, entrega presentes nos
// marcos, soma a progressão e libera as conquistas/cosméticos natalinos. Desligado, nada natalino aparece.
// Uso: node testes/natal.cjs [pasta das capturas]
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const OUT = process.argv[2] || path.join(__dirname, '..', 'play-store', 'natal');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, finish, stepNatal, setPause, toggleCheat, isLocked, renderGarage, applyLook, natalSim, natalZera, natalLabJump, NLAB, LOOKS, WACHS, NATAL_ACHS, get NPROG() { return NPROG; }, get unlocked() { return unlocked; }, get cheat() { return cheat; }, get s() { return s; }, get pick() { return pick; }, get HAT() { return HAT; }, get JERSEY() { return JERSEY; }, get paused() { return paused; }, toStart, natalRudPts, rudChifres, RUDA, GEO };\n' +
  // desenho isolado da moto com o piloto (rodada 3): limpa o canvas e chama o mesmo drawBike do jogo
  'window.__draw = o => { if (!cheat) toggleCheat(); Object.assign(pick, o.look); applyLook(); s.th = o.th || 0; s.stand = o.stand || 0; s.pull = 0; s.flame = 0; C.setTransform(DPR, 0, 0, DPR, 0, 0); C.clearRect(0, 0, W, H); drawBike(o.x || 400, o.y || 450, o.S || 220); const d = C.getImageData(0, 0, cv.width, cv.height).data, cnt = {}; for (const [k, c] of Object.entries(o.cores || {})) { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2] && d[i + 3] === 255) n++; cnt[k] = n; } return cnt; };\n' + html.slice(j);
html = html.replace(/(const sy = wy => yC - wy \* S;)/, '$1 window.__cam = { BX, S, yC, x: s.x };'); // câmera (contraste das lombadas)
html = html.slice(0, html.lastIndexOf('})();')) + require('./natal-folga.js') + html.slice(html.lastIndexOf('})();')); // folga visual (rodada 4)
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
    ok(/0 m somados · próxima: Primeira Entrega \(100 m numa volta só\)/.test(r.small), 'lobby: com 0 m a próxima é a Primeira Entrega (100 m numa volta só)', r.small);
    ok(!r.multi && !r.shop && !r.rank && !r.fb && !r.chat && !r.board, 'sem multiplayer, loja/doação, ranking, feedback, chat e placar', r);
    ok(r.free, 'Modo Livre disponível no laboratório (não usa rede; armazenamento isolado)', r);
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
    let thr = false; for (let i = 0; i < 40 && !thr; i++) { await wait(50); thr = await p.evaluate(() => __t.s.nt.thr > 0); }
    ok(thr, 'braço da entrega começa quando o grupo chega perto');
    const hw = await p.evaluate(() => __t.s.nt.hw);
    ok(Array.isArray(hw) && hw[1] > 0.8, 'presentes saem da mão do piloto (acima das rodas), não da roda', hw);
    await wait(500); await p.screenshot({ path: path.join(OUT, 'natal-entrega-arremesso.png') });
    let landed = false; for (let i = 0; i < 40 && !landed; i++) { await wait(50); landed = await p.evaluate(() => __t.s.nt.gifts.some(g => g.land)); }
    await p.screenshot({ path: path.join(OUT, 'natal-entrega-comemoracao.png') });
    const e1 = await p.evaluate(() => ({ ent: __t.s.nt.ent, next: __t.s.nt.next, gifts: __t.s.nt.gifts.length, land: __t.s.nt.gifts.filter(g => g.land).length, joy: __t.s.nt.groups.some(g => g.joy > 0),
      prog: __t.NPROG.acum, entregas: __t.NPROG.entregas, ach: !!__t.unlocked.n26_entrega }));
    ok(e1.ent === 1 && e1.next === 500, 'uma entrega só no marco de 100 m; próximo marco 500', e1);
    ok(e1.gifts >= 4 && e1.land >= 1 && e1.joy, 'presentes chegam no grupo (uma por criança e dois na calçada) e o grupo comemora', e1);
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
    await p.evaluate(() => { __t.setPause(false); __t.s.runBest = 0; __t.finish('landed'); }); await wait(1200);
    const e3 = await p.evaluate(() => ({ acum: __t.NPROG.acum, voltas: __t.NPROG.voltas, end: (document.getElementById('natalEnd') || {}).textContent, send: document.getElementById('gSend').hidden }));
    ok(Math.round(e3.acum) === 260 && e3.voltas === 1, 'fim da volta soma o grau na progressão do Natal', e3);
    ok(/Natal: 260 m somados · 1 entrega nesta volta · próxima: Só vim pela ceia \(500 m somados\)/.test(e3.end || ''), 'tela de fim mostra soma, entregas e próxima meta', e3.end);
    ok(await p.evaluate(() => document.getElementById('pauseScreen').hidden), 'tela de fim sem a pausa por cima');
    ok(e3.send === true, 'tela de fim não oferece envio ao placar mundial');
    await p.screenshot({ path: path.join(OUT, 'natal-fim.png') });
    await p.evaluate(() => { __t.begin('motoca'); __t.setPause(true); const s = __t.s; s.mode = 'ride'; s.active = true; s.wDist = 2300; s.wStart = s.x - 2300; __t.stepNatal(0.016); __t.setPause(false); __t.finish('landed'); });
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


  console.log('— recompensas da rodada 2, fantasia do Nóia e persistência');
  {
    const { p, errs } = await page(b);
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(1500);
    const lk = await p.evaluate(() => ({ r999: (__t.natalSim(999), !__t.isLocked('frame', __t.LOOKS.frame.opts.rudolph)), r1000: (__t.natalSim(1000), !__t.isLocked('frame', __t.LOOKS.frame.opts.rudolph)),
      c3999: (__t.natalSim(3999), !__t.isLocked('dog', __t.LOOKS.dog.opts.rudolph)), c4000: (__t.natalSim(4000), !__t.isLocked('dog', __t.LOOKS.dog.opts.rudolph)),
      n5999: (__t.natalSim(5999), !__t.isLocked('cabeca', __t.LOOKS.cabeca.opts.noia)), n6000: (__t.natalSim(6000), !__t.isLocked('cabeca', __t.LOOKS.cabeca.opts.noia)) }));
    ok(!lk.r999 && lk.r1000, 'Motorizada Rudolph libera com 1.000 m somados', lk);
    ok(!lk.c3999 && lk.c4000, 'Caramelo Rudolph libera com 4.000 m somados', lk);
    ok(!lk.n5999 && lk.n6000, 'Fantasia do Nóia libera com 6.000 m somados', lk);
    // Motorizada Rudolph nos 7 modelos: desenha sem erro e mantém a cor de rena
    const mods = await p.evaluate(() => { __t.toggleCheat(); const r = Object.keys(__t.LOOKS.model.opts).map(m => { Object.assign(__t.pick, { model: m, frame: 'rudolph' }); __t.applyLook(); return __t.pick.model === m && __t.pick.frame === 'rudolph'; }); __t.toggleCheat(); return r; }); // os modelos de moto têm conquistas próprias: vistos no modo teste
    ok(mods.length === 7 && mods.every(Boolean), 'Motorizada Rudolph equipa nos 7 modelos', mods);
    // fantasia: trava capacete, camisa, bermuda e mochila sem apagar as escolhas; tirar devolve tudo
    const fz = await p.evaluate(async () => {
      Object.assign(__t.pick, { helmet: 'preto', jersey: 'noel', shorts: 'azul', bag: 'saco', cabeca: 'noia' }); localStorage.setItem('grau80-look', JSON.stringify(__t.pick)); __t.renderGarage();
      const locked = ['helmet', 'jersey', 'shorts', 'bag'].every(k => [...document.querySelectorAll('#grow-' + k + ' button.sw')].every(b => b.classList.contains('locked')));
      const free = ['model', 'frame', 'dog'].every(k => [...document.querySelectorAll('#grow-' + k + ' button.sw')].some(b => !b.classList.contains('locked')));
      const pre = document.querySelector('#look-jersey-azul'); pre && pre.click(); // tentar trocar com a fantasia: não troca
      const kept = __t.pick.jersey === 'noel' && __t.pick.helmet === 'preto';
      document.querySelector('#look-cabeca-capacete').click();
      return { locked, free, kept, back: { helmet: __t.pick.helmet, jersey: __t.pick.jersey, shorts: __t.pick.shorts, bag: __t.pick.bag }, hat: __t.HAT,
        unl: ['helmet', 'jersey', 'shorts', 'bag'].every(k => [...document.querySelectorAll('#grow-' + k + ' button.sw')].some(b => !b.classList.contains('locked'))) };
    });
    ok(fz.locked && fz.free, 'fantasia equipada: capacete, camisa, bermuda e mochila travados; bike, cor e caramelo livres', fz);
    ok(fz.kept, 'com a fantasia, tentar trocar a camisa não troca (a escolha fica guardada)', fz);
    ok(fz.hat === 'capacete' && fz.back.helmet === 'preto' && fz.back.jersey === 'noel' && fz.back.bag === 'saco' && fz.unl, 'tirar a fantasia devolve as escolhas anteriores e destrava as linhas', fz);
    // persistência experimental: recarrega e continua igual (no armazenamento isolado)
    await p.evaluate(() => { Object.assign(__t.pick, { cabeca: 'noel', frame: 'rudolph', model: 'caicara', dog: 'rudolph' }); localStorage.setItem('grau80-look', JSON.stringify(__t.pick)); });
    await p.reload({ waitUntil: 'load' }); await wait(1500);
    const ps = await p.evaluate(() => ({ acum: __t.NPROG.acum, sim: __t.NPROG.sim, pick: [__t.pick.cabeca, __t.pick.frame, __t.pick.model, __t.pick.dog].join(), got: __t.NATAL_ACHS.filter(a => __t.unlocked[a[0]]).length,
      small: document.querySelector('#goStart small').textContent, tag: (document.getElementById('natalSim') || {}).textContent }));
    ok(ps.acum === 6000 && ps.got === 8 && ps.pick === 'noel,rudolph,caicara,rudolph', 'progressão, conquistas e visual natalino continuam depois de recarregar', ps);
    ok(ps.sim === true && /\(simulado\)/.test(ps.small) && /SIMULADO/.test(ps.tag || ''), 'progresso simulado aparece marcado no lobby e no selo', ps);
    await p.screenshot({ path: path.join(OUT, 'natal-lobby-simulado.png') });
    ok(!errs.length, 'sem erro de página (recompensas)', errs.slice(0, 3));
    await p.close();
  }

  console.log('— ferramentas do laboratório (?natal&lab)');
  {
    const { p, errs, ext } = await page(b);
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(1200);
    ok(await p.evaluate(() => !document.getElementById('natalLab')), 'sem &lab o painel não aparece');
    await p.goto(ORIGIN + '/?natal&lab', { waitUntil: 'load' }); await wait(1500);
    const before = await p.evaluate(() => { const ls = window.__realLS, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (!k.startsWith('grau80-natal:')) o[k] = ls.getItem(k); } return JSON.stringify(o); });
    ok(await p.evaluate(() => !!document.getElementById('natalLab') && !document.getElementById('natalLab').hidden), 'com &lab o painel aparece no lobby');
    await p.evaluate(() => document.querySelector('#natalLab [data-m="2500"]').click()); await wait(200);
    const sm = await p.evaluate(() => ({ acum: __t.NPROG.acum, sim: __t.NPROG.sim, norte: !!__t.unlocked.n26_norte, houve: !!__t.unlocked.n26_houve, out: document.getElementById('natalLabOut').textContent }));
    ok(sm.acum === 2500 && sm.sim && sm.norte && !sm.houve, 'simular 2.500 m: libera até Novo norte, marcado como simulado', sm);
    await p.evaluate(() => document.querySelector('#natalLab [data-a="zera"]').click()); await wait(100);
    ok(await p.evaluate(() => __t.NPROG.acum === 2500), 'zerar pede confirmação (primeiro toque não apaga)');
    await p.evaluate(() => document.querySelector('#natalLab [data-a="zera"]').click()); await wait(200);
    const z = await p.evaluate(() => ({ acum: __t.NPROG.acum, sim: __t.NPROG.sim, got: __t.NATAL_ACHS.filter(a => __t.unlocked[a[0]]).length }));
    ok(z.acum === 0 && !z.sim && z.got === 0, 'zerar apaga só o progresso do Natal', z);
    await p.evaluate(() => document.querySelector('#natalLab [data-a="teste"]').click()); await wait(200);
    ok(await p.evaluate(() => __t.cheat && !__t.isLocked('cabeca', __t.LOOKS.cabeca.opts.noia) && /MODO TESTE/.test(document.getElementById('natalSim').textContent)), 'modo teste mostra todos os cosméticos, com aviso');
    await p.evaluate(() => document.querySelector('#natalLab [data-a="teste"]').click()); await wait(200);
    // pular pra um desafio: começa no modo teste, sem armar os outros no caminho, e não soma nada
    for (const [k, at, chk] of [['vt', 300, 'car'], ['uno', 700, 'uno'], ['noias', 900, 'thief']]) {
      await p.evaluate(k => document.querySelector(`#natalLab [data-j="${k}"]`).click(), k);
      let r = null;
      for (let i = 0; i < 80; i++) { await wait(100); r = await p.evaluate(chk => { const L = __t.s.law; return { w: __t.s.wDist, on: !!L[chk], car: !!L.car, uno: !!L.uno, thief: !!L.thief, bikes: L.bikes.length, cheat: __t.cheat, hidden: document.getElementById('natalLab').hidden }; }, chk); if (r.on) break; }
      ok(r.on && r.cheat && r.hidden && ['car', 'uno', 'thief'].filter(x => x !== chk).every(x => !r[x]) && !r.bikes, `pular pra "${k}": só esse desafio aparece, no modo teste, painel escondido`, r);
      await p.evaluate(() => { __t.toStart(); });
    }
    ok(await p.evaluate(() => __t.NPROG.acum === 0 && __t.NATAL_ACHS.every(a => !__t.unlocked[a[0]])), 'desafios vistos pelo painel não somam progressão');
    const after = await p.evaluate(() => { const ls = window.__realLS, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (!k.startsWith('grau80-natal:')) o[k] = ls.getItem(k); } return JSON.stringify(o); });
    ok(before === after, 'ferramentas não tocam em nenhuma chave fora de grau80-natal:');
    ok(!ext.length, 'nenhuma conexão externa durante as ferramentas', ext.slice(0, 3));
    ok(!errs.length, 'sem erro de página (ferramentas)', errs.slice(0, 3));
    await p.close();
  }


  console.log('— Modo Livre no laboratório com o modo teste (pedido do responsável)');
  {
    const { p, errs, ext } = await page(b);
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(1500);
    const before = await p.evaluate(() => { const ls = window.__realLS, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (!k.startsWith('grau80-natal:')) o[k] = ls.getItem(k); } return JSON.stringify(o); });
    const vis = await p.evaluate(() => ({ free: getComputedStyle(document.getElementById('goFree')).display !== 'none',
      escondidos: ['goMulti', 'lobby', 'agenorBtn', 'navRank', 'fbBtn'].filter(id => document.getElementById(id)).map(id => [id, getComputedStyle(document.getElementById(id)).display]) }));
    ok(vis.free, 'no laboratório o botão Modo Livre aparece');
    ok(vis.escondidos.length >= 4 && vis.escondidos.every(x => x[1] === 'none') && await p.evaluate(() => [...document.querySelectorAll('.board')].every(e => getComputedStyle(e).display === 'none')),
      'multiplayer, saguão, placar, ranking, Agenor/compras e feedback continuam escondidos', vis.escondidos);
    // modo teste do jeito do jogador: digitar "agenor" no lobby
    const achAntes = await p.evaluate(() => Object.keys(__t.unlocked).filter(k => __t.unlocked[k]).sort().join());
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await p.keyboard.type('agenor'); await wait(300);
    ok(await p.evaluate(() => __t.cheat), 'digitar "agenor" no lobby liga o modo teste');
    const g = await p.evaluate(() => {
      const fora = [];
      for (const [cat, def] of Object.entries(__t.LOOKS)) for (const [k, o] of Object.entries(def.opts || {})) if (__t.isLocked(cat, o)) fora.push(cat + ':' + k);
      const nat = [['bag', 'saco'], ['jersey', 'noel'], ['cabeca', 'noel'], ['frame', 'rudolph'], ['dog', 'rudolph'], ['cabeca', 'noia']].map(([c, k]) => c + ':' + k + '=' + (!!(__t.LOOKS[c] && __t.LOOKS[c].opts[k]) && !__t.isLocked(c, __t.LOOKS[c].opts[k])));
      document.getElementById('navGarage').click(); __t.renderGarage();
      const trav = [...document.querySelectorAll('#garage button.sw.locked, .garage button.sw.locked')].length;
      return { fora, nat, trav };
    });
    ok(!g.fora.length, 'modo teste: todos os cosméticos liberados na garagem (normais e natalinos)', g.fora.slice(0, 5));
    ok(g.nat.every(x => x.endsWith('=true')), 'natalinos presentes e liberados: saco, barriga, kit Noel, Motorizada Rudolph, Caramelo Rudolph, Nóia', g.nat);
    ok(g.trav === 0, 'nenhum botão travado na garagem no modo teste', g.trav);
    // equipa os natalinos e joga no Livre
    await p.evaluate(() => { Object.assign(__t.pick, { cabeca: 'noel', frame: 'rudolph', dog: 'rudolph', bag: 'saco', jersey: 'noel' }); __t.applyLook(); __t.toStart(); });
    await wait(300);
    await p.evaluate(() => document.getElementById('goFree').click()); await wait(1500);
    const lv = await p.evaluate(() => ({ modo: document.getElementById('hudMode').textContent, mode: __t.s.mode, nt: !!__t.s.nt, pick: [__t.pick.cabeca, __t.pick.frame, __t.pick.dog].join() }));
    ok(lv.mode === 'ride' && /livre/i.test(lv.modo) && /teste/i.test(lv.modo), 'Modo Livre abre no laboratório, marcado como teste', lv);
    ok(lv.nt && lv.pick === 'noel,rudolph,rudolph', 'cenário natalino e visual natalino também no Livre', lv);
    await p.evaluate(() => { const s = __t.s; s.wStart = s.x - 60; }); await wait(1500);
    await p.screenshot({ path: path.join(OUT, 'natal-livre-teste.png') });
    await p.evaluate(() => { __t.s.wStart = __t.s.x - 105; }); await wait(2500);
    await p.evaluate(() => { __t.setPause(false); __t.finish('landed'); }); await wait(1200);
    const nada = await p.evaluate(() => ({ acum: __t.NPROG.acum, entregas: __t.NPROG.entregas, got: __t.NATAL_ACHS.filter(a => __t.unlocked[a[0]]).length, best: localStorage.getItem('grau80-best-livre'),
      reais: Object.keys(__t.unlocked).filter(k => __t.unlocked[k]).sort().join() }));
    ok(nada.acum === 0 && nada.entregas === 0 && nada.got === 0 && nada.reais === achAntes && !Number(nada.best), 'modo teste no Livre não grava progresso, conquista nem recorde', { ...nada, achAntes });
    const after = await p.evaluate(() => { const ls = window.__realLS, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (!k.startsWith('grau80-natal:')) o[k] = ls.getItem(k); } return JSON.stringify(o); });
    ok(before === after, 'Livre no laboratório não toca em nenhuma chave fora de grau80-natal:');
    ok(!ext.length, 'nenhuma conexão externa no Livre do laboratório', ext.slice(0, 3));
    ok(!errs.length, 'sem erro de página (Livre)', errs.slice(0, 3));
    await p.close();
  }

  console.log('— Q01: pausa x tela de fim (ligado e desligado)');
  for (const q of ['?natal', '']) {
    const { p, errs } = await page(b);
    await p.goto(ORIGIN + '/' + q, { waitUntil: 'load' }); await wait(1200);
    const tag = q ? 'ligado' : 'desligado';
    const vis = () => p.evaluate(() => ({ pause: !document.getElementById('pauseScreen').hidden, end: !document.getElementById('endScreen').hidden, start: !document.getElementById('startScreen').hidden, mode: __t.s.mode, paused: __t.paused }));
    await p.evaluate(() => __t.begin('motoca')); await wait(300);
    await p.evaluate(() => __t.setPause(true)); await wait(200);
    let v = await vis(); ok(v.pause && !v.end, `${tag}: pausar mostra só a pausa`, v);
    await p.keyboard.press('Escape'); await wait(300);
    v = await vis(); ok(!v.pause && !v.end && v.start && v.mode === 'ready', `${tag}: ESC na pausa volta pra tela inicial sem pausa por cima`, v);
    await p.evaluate(() => __t.begin('motoca')); await wait(200); await p.evaluate(() => __t.setPause(true)); await wait(100); await p.evaluate(() => __t.setPause(false)); await wait(100);
    await p.evaluate(() => { __t.s.th = 1.7; }); // passa do ponto: a volta acaba pelo próprio jogo
    for (let i = 0; i < 40 && !(await vis()).end; i++) await wait(100);
    await wait(1500);
    v = await vis(); ok(/^(over|dog)$/.test(v.mode) && v.end && !v.pause, `${tag}: fim da tentativa depois de continuar a pausa: tela de fim sem pausa`, v);
    ok(await p.evaluate(() => !__t.setPause(true) && document.getElementById('pauseScreen').hidden), `${tag}: com a volta encerrada a pausa não abre`);
    await p.evaluate(() => document.getElementById('goAgain') ? document.getElementById('goAgain').click() : __t.begin('motoca')); await wait(400);
    v = await vis(); ok(v.mode === 'ride' && !v.end && !v.pause, `${tag}: de novo: nova volta limpa`, v);
    await p.evaluate(() => __t.toStart()); await wait(300);
    v = await vis(); ok(v.start && !v.end && !v.pause, `${tag}: voltar ao lobby limpa tudo`, v);
    ok(!errs.length, `sem erro de página (Q01 ${tag})`, errs.slice(0, 3));
    await p.close();
  }

  console.log('— rodadas 3 e 4 (A09 Nóia, A10 Motorizada Rudolph, A11 Papai Noel)');
  {
    const { p, errs } = await page(b);
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(1500);
    // A10.1: folga VISUAL de borda a borda (testes/natal-folga.js) entre a galhada/nariz e a cabeça (capacete com aba, gorro e
    // barba do Papai Noel, cabeça do Nóia com touca) e o braço, em todos os modelos, de 0° a 78° de grau, sentado, meio em pé e
    // em pé. Alvo: 7 cm. Na Titânica 99 a cabeça do piloto varre a frente da moto acima de ~60° (passa por cima do próprio
    // farol): lá o alvo vale até 60°, e acima disso a galhada fica atrás do piloto (conferido pelos pixels do capacete)
    const fol = await p.evaluate(() => window.__rudFolga());
    console.log('    folga mínima (m), 0° a 78°: ' + Object.entries(fol).map(([m, f]) => m + ' ' + f.cab + ' (' + f.ondeCab.cabeca + ' ' + f.ondeCab.grau + '°)').join(' · '));
    const ALVO = 0.07, fora = ['bruno'];
    ok(Object.entries(fol).every(([m, f]) => fora.includes(m) || f.cab >= ALVO), 'A10.1: folga visual ≥ 7 cm da galhada e do nariz até capacete/aba, gorro e cabeça do Nóia, 0° a 78°, sentado e em pé (6 modelos)', Object.fromEntries(Object.entries(fol).map(([m, f]) => [m, f.cab])));
    ok(Object.values(fol).every(f => f.braco >= ALVO), 'A10.1: folga visual ≥ 7 cm até o braço e a mão em todos os modelos', Object.fromEntries(Object.entries(fol).map(([m, f]) => [m, f.braco])));
    const fb = await p.evaluate(() => window.__rudFolga({ modelos: ['bruno'], thMax: 60 * Math.PI / 180 }));
    ok(fb.bruno.cab >= ALVO, 'A10.1: Titânica 99: folga visual ≥ 7 cm até 60° de grau', fb.bruno);
    const cas = [];
    for (const frame of ['rudolph', 'preta']) cas.push(await p.evaluate((c, frame) => window.__draw({ look: { model: 'bruno', frame, cabeca: 'capacete', helmet: 'branco' }, th: 1.36, cores: c }), { CASCO: [244, 245, 246] }, frame));
    ok(cas[0].CASCO > 300 && cas[0].CASCO === cas[1].CASCO, 'A10.1: a galhada é desenhada atrás do piloto (no grau máximo da Titânica o capacete aparece inteiro)', cas);
    const fixo = await p.evaluate(() => Object.keys(__t.LOOKS.model.opts).every(m => { __t.pick.model = m; __t.pick.frame = 'rudolph'; __t.applyLook(); __t.s.th = 0; __t.s.stand = 0; const a = JSON.stringify(__t.natalRudPts()); __t.s.th = 1.3; __t.s.stand = 1; const b = JSON.stringify(__t.natalRudPts()); __t.s.th = 0; __t.s.stand = 0; return a === b; }));
    ok(fixo, 'A10.1: galhada presa na moto: mesmos pontos (no quadro da moto) em repouso e no grau, sentado e em pé', fixo);
    const ch = await p.evaluate(() => Object.keys(__t.RUDA).map(m => { const [t, f] = __t.rudChifres(__t.RUDA[m]); return { m, len: +(t.len / f.len).toFixed(2), ang: Math.round((f.ang - t.ang) * 180 / Math.PI), cor: t.col !== f.col, galhos: [t.g.length, f.g.length].join('/'), testa: [t.testa, f.testa].join('/') }; }));
    ok(ch.every(c => c.len <= 0.8 && c.ang >= 8 && c.cor && c.galhos === '2/3'), 'A10.1: os dois chifres são diferentes: o de trás menor, mais deitado, mais escuro e com outra forma (2 galhos, sem galho de testa)', ch[0]);
    const pc = await p.evaluate(c => window.__draw({ look: { model: 'monark', frame: 'rudolph', cabeca: 'capacete' }, th: 0, cores: c }), { FRENTE: [201, 141, 82], TRAS: [107, 66, 36] });
    ok(pc.FRENTE > 100 && pc.TRAS > 40, 'A10.1: os dois chifres aparecem na tela (cores diferentes)', pc);
    const an = await p.evaluate(() => Object.keys(__t.LOOKS.model.opts).map(m => { const a = __t.RUDA[m], h = __t.GEO[m].hand; return { m, frente: +(a.nose[0] - h[0]).toFixed(2), raiz: +(a.base[0] - h[0]).toFixed(2), ang: Math.round(a.ang * 180 / Math.PI), len: a.len, nose: a.nose.join() }; }));
    ok(an.every(a => a.frente >= 0.2 && a.raiz >= 0.15 && (a.m === 'bruno' ? a.ang >= 25 && a.ang <= 35 : a.ang >= 38 && a.ang <= 46)), 'A10: em todo modelo o nariz fica na frente do farol e a galhada nasce à frente do guidão, inclinada 38° a 46° pra frente (Titânica: 25° a 35°, presa no garfo)', an);
    const fg = await p.evaluate(() => window.__rudFolga({ modelos: ['bruno'], semNariz: true }));
    console.log('    Titânica 99, galhada no garfo, 0° a 78°: folga mínima ' + fg.bruno.cab + ' m (' + JSON.stringify(fg.bruno.ondeCab) + ') · nariz (ponta do farol): ' + fol.bruno.cab + ' m');
    ok(fg.bruno.cab >= ALVO && fg.bruno.braco >= ALVO, 'rodada final: Titânica 99 com a galhada presa no garfo: folga visual ≥ 7 cm da galhada até o capacete, o gorro e a cabeça do Nóia de 0° a 78°', fg.bruno);
    ok(await p.evaluate(() => __t.RUDA.bruno.base[1] < 0.45 && !!__t.RUDA.bruno.garfo && __t.RUDA.bruno.nose.join() === '1.282,0.635'), 'rodada final: na Titânica a galhada nasce no garfo (mais baixa) e o nariz continua na ponta do farol');
    ok(new Set(an.map(a => a.nose)).size === an.length, 'A10: ancoragem própria por modelo (nenhum ponto universal)', an.map(a => a.m + ' ' + a.nose));
    // A09: o Nóia não é o piloto recolorido: nenhum pixel com a pele do piloto, corpo de pelo verde e suéter creme
    const PELE = [201, 143, 98], PELO = [76, 138, 42], SUET = [239, 228, 204], VERM = [122, 10, 20];
    const piloto = await p.evaluate(c => window.__draw({ look: { cabeca: 'capacete', model: 'monark', frame: 'ferrari', jersey: 'azul' }, cores: c }), { PELE });
    const noia = [];
    for (const [th, stand] of [[0, 0], [1.22, 0], [0.9, 1]]) noia.push(await p.evaluate((c, th, stand) => window.__draw({ look: { cabeca: 'noia', model: 'monark', frame: 'ferrari' }, th, stand, cores: c }), { PELE, PELO, SUET }, th, stand));
    ok(piloto.PELE > 500 && noia.every(n => n.PELE === 0), 'A09: com a fantasia não sobra pele do piloto (corpo inteiro próprio, não recolorido), em repouso, no grau e em pé', { piloto: piloto.PELE, noia: noia.map(n => n.PELE) });
    ok(noia.every(n => n.PELO > 2000 && n.SUET > 2000), 'A09: pelo verde e suéter natalino visíveis em todas as poses', noia);
    // A11: a barriga não tem mais o contorno circular escuro (#7a0a14) e a roupa é contínua
    const bar = [];
    for (const th of [0, 1.22]) bar.push(await p.evaluate((c, th) => window.__draw({ look: { jersey: 'noel', cabeca: 'noel', bag: 'saco', model: 'caicara', frame: 'agua' }, th, cores: c }), { VERM }, th));
    ok(bar.every(n => n.VERM === 0), 'A11: sem a linha circular em volta da barriga (repouso e grau)', bar);
    // A11.1: uniforme completo só com barriga + gorro/barba; só a barriga (ou só o gorro) mantém bermuda e braço de fora
    const PELE2 = [201, 143, 98], AZUL = [39, 83, 184], PUNHO = [244, 242, 236];
    const combo = async look => p.evaluate((c, look) => window.__draw({ look: Object.assign({ helmet: 'branco', bag: 'keetute', shorts: 'azul', model: 'caicara', frame: 'agua' }, look), cores: c }), { PELE: PELE2, AZUL, PUNHO }, look);
    const soBarriga = await combo({ jersey: 'noel', cabeca: 'capacete' }), soGorro = await combo({ jersey: 'azul', cabeca: 'noel' }), kit = await combo({ jersey: 'noel', cabeca: 'noel' });
    ok(soBarriga.AZUL > 800 && soBarriga.PELE > 1500, 'A11.1: só a barriga: bermuda escolhida (azul) e braços/canelas como antes', soBarriga);
    ok(soGorro.AZUL > 800 && soGorro.PELE > 1500, 'A11.1: só o gorro com barba: bermuda e braços como antes', soGorro);
    ok(kit.AZUL === 0 && kit.PELE < soBarriga.PELE * 0.6 && kit.PUNHO > soBarriga.PUNHO, 'A11.1: barriga + gorro: calça vermelha até o tornozelo e manga comprida com punho branco (a bermuda azul não aparece)', kit);
    const kitG = await p.evaluate(c => window.__draw({ look: { jersey: 'noel', cabeca: 'noel', shorts: 'azul' }, th: 1.22, cores: c }), { AZUL });
    ok(kitG.AZUL === 0, 'A11.1: uniforme completo também no grau', kitG);
    const guard = await p.evaluate(() => { __t.pick.jersey = 'noel'; __t.pick.cabeca = 'noel'; __t.pick.shorts = 'azul'; __t.applyLook(); const a = __t.pick.shorts; __t.pick.cabeca = 'capacete'; __t.applyLook(); return [a, __t.pick.shorts]; });
    ok(guard[0] === 'azul' && guard[1] === 'azul', 'A11.1: a bermuda escolhida continua guardada com o uniforme e volta ao tirar o gorro', guard);
    ok(!errs.length, 'sem erro de página (rodada 3)', errs.slice(0, 3));
    await p.close();
  }

  console.log('— equivalência quadro a quadro: física e colisão com o Natal ligado x desligado');
  {
    // relógio virtual e sorteio com semente fixa nos dois; mesma partida com piloto automático do modo teste
    async function vsession(q) {
      const p = await (await b.createBrowserContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.evaluateOnNewDocument((real, nat) => {
        sessionStorage.setItem('grau80-natal-lab', '1');
        for (const k in real) localStorage.setItem(k, real[k]); for (const k in nat) localStorage.setItem(k, nat[k]);
        localStorage.setItem('grau80-musica', 'off'); localStorage.setItem('grau80-natal:grau80-musica', 'off');
        const look = '{"model":"caicara","frame":"agua"}'; localStorage.setItem('grau80-look', look); localStorage.setItem('grau80-natal:grau80-look', look); // mesma bike nos dois
        let seed = 4242; Math.random = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
        window.__vt = 1000; const qq = []; performance.now = () => window.__vt; Date.now = () => 1765500000000 + window.__vt;
        window.requestAnimationFrame = cb => { qq.push(cb); return qq.length; };
        window.__tick = ms => { window.__vt += ms; const cbs = qq.splice(0); for (const cb of cbs) cb(window.__vt); };
      }, REAL, NAT);
      await p.setViewport({ width: 1280, height: 720 });
      await p.goto(ORIGIN + '/' + q, { waitUntil: 'load' });
      await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__tick(1000 / 60); });
      return { p, errs };
    }
    async function run(q, modo = 'motoca', look = null) {
      const c = await vsession(q);
      const log = await c.p.evaluate((modo, look) => {
        let wmax = 0; const out = [], r = v => v == null ? null : Math.round(v * 1e6) / 1e6, o = x => x ? [r(x.x), r(x.v), x.state, r(x.flat)] : null;
        const snap = () => { const s = __t.s, L = s.law; return [r(s.x), r(s.v), r(s.th), r(s.om), r(s.wDist), s.mode, s.reason, o(L.car), L.bikes.map(o), o(L.fuga), o(L.thief), o(L.uno),
          s.pack.dogs.map(o), s.kite ? [r(s.kite.kx), r(s.kite.ky), s.kite.cut] : null, [L.carDone, L.esqDone, L.unoDone, L.thiefDone, L.carEscaped, L.esqEscaped, L.thiefEscaped, L.unoBeaten].join()].join('|'); };
        __t.toggleCheat(); if (look) { Object.assign(__t.pick, look); __t.applyLook(); } __t.begin(modo);
        for (let i = 0; i < 90; i++) window.__tick(1000 / 60);
        __t.s.wStart -= 80; // perto dos caramelos e da primeira entrega (no Natal)
        for (let i = 0; i < 3600; i++) { window.__tick(1000 / 60); if (i % 2 === 0) out.push(snap()); wmax = Math.max(wmax, __t.s.wDist); if (i === 1500) __t.s.wStart -= 150; if (i === 2700) __t.s.wStart -= 330; }
        __t.toggleCheat(); __t.s.th = 1.75; // sem piloto automático e passando do ponto: a volta acaba igual nos dois
        for (let i = 0; i < 300 && __t.s.mode !== 'over'; i++) { window.__tick(1000 / 60); out.push(snap()); }
        window.__wmax = wmax; return out;
      }, modo, look);
      const extra = await c.p.evaluate(() => ({ ent: __t.s.nt ? __t.s.nt.ent : -1, wmax: Math.round(window.__wmax) }));
      await c.p.close();
      return { log, errs: c.errs, extra };
    }
    const OFF = await run(''), ON = await run('?natal');
    ok(!OFF.errs.length && !ON.errs.length, 'nenhum erro de JavaScript nas duas partidas', [...OFF.errs, ...ON.errs].slice(0, 3));
    ok(OFF.log.length === ON.log.length, 'mesmo número de quadros até o fim da volta', [OFF.log.length, ON.log.length]);
    let d = -1; for (let i = 0; i < Math.min(OFF.log.length, ON.log.length); i++) if (OFF.log[i] !== ON.log[i]) { d = i; break; }
    ok(d === -1, 'estado idêntico em todos os quadros: posição, velocidade, ângulo, giro, grau, desafios, caramelos, pipa e fim', d === -1 ? OFF.log.length + ' quadros' : { i: d, off: OFF.log[d], on: ON.log[d] });
    const last = ON.log[ON.log.length - 1].split('|');
    ok(last[5] === 'over' && ON.extra.ent >= 2, 'a volta comparada passa por entregas do Natal e termina pelo jogo', { fim: last[5], motivo: last[6], entregas: ON.extra.ent });
    console.log('    comparado até ' + ON.extra.wmax + ' m de grau, ' + ON.log.length + ' quadros');
    const VON = await run('?natal', 'motoca', { cabeca: 'noia', frame: 'rudolph', jersey: 'noel', model: 'caicara' });
    let dv = -1; for (let i = 0; i < Math.min(OFF.log.length, VON.log.length); i++) if (OFF.log[i] !== VON.log[i]) { dv = i; break; }
    ok(OFF.log.length === VON.log.length && dv === -1 && !VON.errs.length, 'rodada 3: com o Nóia novo e a Motorizada Rudolph a partida é idêntica quadro a quadro ao jogo normal', dv === -1 ? VON.log.length + ' quadros' : { i: dv, off: OFF.log[dv], on: VON.log[dv] });
    const VK = await run('?natal', 'motoca', { cabeca: 'noel', frame: 'rudolph', jersey: 'noel', bag: 'saco', model: 'caicara' });
    let dk = -1; for (let i = 0; i < Math.min(OFF.log.length, VK.log.length); i++) if (OFF.log[i] !== VK.log[i]) { dk = i; break; }
    ok(OFF.log.length === VK.log.length && dk === -1 && !VK.errs.length, 'rodada 4: com o uniforme completo do Papai Noel, saco e Motorizada Rudolph a partida é idêntica quadro a quadro ao jogo normal', dk === -1 ? VK.log.length + ' quadros' : { i: dk, off: OFF.log[dk], on: VK.log[dk] });
    const LOFF = await run('', 'livre'), LON = await run('?natal', 'livre');
    let dl = -1; for (let i = 0; i < Math.min(LOFF.log.length, LON.log.length); i++) if (LOFF.log[i] !== LON.log[i]) { dl = i; break; }
    ok(LOFF.log.length === LON.log.length && dl === -1 && !LOFF.errs.length && !LON.errs.length, 'Modo Livre: estado idêntico quadro a quadro com o Natal ligado e desligado', dl === -1 ? LON.log.length + ' quadros' : { i: dl, off: LOFF.log[dl], on: LON.log[dl] });
    // A12 (desafios decorados): cada cena de desafio do começo ao fim, com o piloto automático, comparando o estado completo
    // do desafio (posição, faixa, estado, fase, pneu furado, caixas de colisão derivadas) e da moto a cada quadro
    async function cena(q, k, at) {
      const c = await vsession(q);
      const r = await c.p.evaluate((k, at) => {
        const R = v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v, J = o => JSON.stringify(o, (key, v) => R(v));
        __t.toggleCheat(); __t.begin('motoca'); for (let i = 0; i < 900 && !(__t.s.mode === 'ride' && __t.s.active); i++) window.__tick(1000 / 60);
        const s = __t.s, L = s.law; s.wStart = s.x - at; s.kiteDone = k !== 'pipa'; s.pack.spawned = k !== 'caramelos';
        L.carDone = k !== 'vt'; L.esqDone = k !== 'rocam'; L.unoDone = k !== 'uno'; L.thiefDone = k !== 'noias';
        const out = []; let visto = 0, gato = 0, t0 = Date.now(), n = 0;
        for (let i = 0; i < 1100 && s.mode === 'ride'; i++) {
          window.__tick(1000 / 60); n++;
          const o = { vt: L.car, rocam: L.bikes, uno: L.uno, noias: L.thief, pipa: s.kite, caramelos: s.pack.cat || s.pack.dogs.filter(d => d.state !== 'sleep'), lombada: s.bumps.filter(b => Math.abs(b - s.x) < 15) }[k];
          if (o && (!Array.isArray(o) || o.length)) visto++;
          if (s.pack.cat) gato++;
          out.push(J([s.x, s.v, s.th, s.om, s.wDist, s.mode, s.reason, L, s.pack, s.kite, s.bumps]));
        }
        return { out, visto, gato, ms: (Date.now() - t0) / n };
      }, k, at);
      await c.p.close(); return { ...r, errs: c.errs };
    }
    // E10: a lombada de bengala doce tem que continuar lendo como obstáculo, nem mais escondida nem chamativa demais:
    // contraste de luminância (Weber) da lombada contra o asfalto ao lado, no próprio canvas do jogo, ligado x desligado
    async function lomb(q) {
      const c = await vsession(q);
      const r = await c.p.evaluate(() => {
        __t.toggleCheat(); __t.begin('motoca'); for (let i = 0; i < 900 && !(__t.s.mode === 'ride' && __t.s.active); i++) window.__tick(1000 / 60);
        const s = __t.s, L = s.law; s.wStart = s.x - 30; s.kiteDone = true; s.pack.spawned = true; L.carDone = L.esqDone = L.unoDone = L.thiefDone = true;
        const cv = document.getElementById('cv'), g = cv.getContext('2d'), k = cv.width / cv.clientWidth, lum = (d) => { let t = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; t += 0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]); n++; } return t / n; };
        const W = []; let amostras = 0;
        for (let i = 0; i < 900 && amostras < 20; i++) {
          window.__tick(1000 / 60); if (i % 10) continue; const cam = window.__cam;
          for (const b of s.bumps) { const x = cam.BX + (b - cam.x) * cam.S; if (x < 80 || x > cv.clientWidth - 160) continue;
            const S = cam.S, y = cam.yC, px = v => Math.round(v * k);
            const lb = lum(g.getImageData(px(x - 0.12 * S), px(y - 0.035 * S), Math.max(1, px(0.24 * S)), Math.max(1, px(0.03 * S))).data);
            const lr = lum(g.getImageData(px(x + 0.45 * S), px(y - 0.035 * S), Math.max(1, px(0.24 * S)), Math.max(1, px(0.03 * S))).data);
            W.push((lr - lb) / Math.max(lb, lr)); amostras++; }
        }
        W.sort((a, b) => a - b); return { n: W.length, med: W[W.length >> 1] };
      });
      await c.p.close(); return { ...r, errs: c.errs };
    }
    const LO = await lomb(''), LN = await lomb('?natal'), razao = Math.abs(LN.med) / Math.abs(LO.med); // intensidade do contraste (a borda escura e a silhueta são as mesmas; por dentro as listras são mais claras que o asfalto)
    console.log('    lombada: contraste com o asfalto (Weber, mediana de ' + LO.n + '/' + LN.n + ' amostras) desligado ' + LO.med.toFixed(3) + ' · ligado ' + LN.med.toFixed(3) + ' · razão das intensidades ' + razao.toFixed(2) + ' (borda escura e silhueta idênticas)');
    ok(LO.n >= 5 && LN.n >= 5 && razao >= 0.75 && razao <= 1.33 && !LO.errs.length && !LN.errs.length, 'E10: lombada de bengala doce com intensidade de contraste contra o asfalto equivalente à da lombada normal (razão entre 0,75 e 1,33): nem mais escondida nem mais chamativa', { desligado: LO.med, ligado: LN.med });
    const A12 = { pipa: 8, caramelos: 86, vt: 288, rocam: 488, uno: 688, noias: 888, lombada: 30 };
    for (const [k, at] of Object.entries(A12)) {
      const off = await cena('', k, at), on = await cena('?natal', k, at);
      let d = -1; for (let i = 0; i < Math.min(off.out.length, on.out.length); i++) if (off.out[i] !== on.out[i]) { d = i; break; }
      ok(!off.errs.length && !on.errs.length && off.out.length === on.out.length && d === -1 && on.visto > (k === 'pipa' ? 60 : 300) && (k !== 'caramelos' || on.gato > 20),
        `A12 ${k}: desafio decorado com posição, estado, faixa e colisão idênticos quadro a quadro (${on.out.length} quadros, desafio em cena em ${on.visto}${k === 'caramelos' ? ', gato da caixa em ' + on.gato : ''})`,
        d === -1 ? undefined : { i: d, off: off.out[d].slice(0, 300), on: on.out[d].slice(0, 300), errs: [...off.errs, ...on.errs].slice(0, 2) });
    }
  }

  console.log('— desempenho do desenho com e sem Natal (relógio virtual, 1280×720, sem GPU)');
  {
    // as duas páginas ficam abertas e são medidas alternadas, 5 vezes; vale o menor tempo de cada cena (o ruído da máquina só soma)
    const pg = {};
    for (const q of ['', '?natal']) {
      const p = await (await b.createBrowserContext()).newPage();
      await p.evaluateOnNewDocument((real, nat) => {
        sessionStorage.setItem('grau80-natal-lab', '1'); for (const k in real) localStorage.setItem(k, real[k]); for (const k in nat) localStorage.setItem(k, nat[k]);
        window.__rp = performance.now.bind(performance); window.__vt = 1000; const qq = []; performance.now = () => window.__vt; window.requestAnimationFrame = cb => { qq.push(cb); return qq.length; };
        window.__tick = ms => { window.__vt += ms; const cbs = qq.splice(0); for (const cb of cbs) cb(window.__vt); };
      }, REAL, NAT);
      await p.setViewport({ width: 1280, height: 720 }); await p.goto(ORIGIN + '/' + q, { waitUntil: 'load' });
      pg[q ? 'ligado' : 'desligado'] = p;
    }
    const AT = [0, 92, 300, 500, 700, 900]; // saída da pastelaria, entrega com grupo e caramelos, viatura, ROCAM, Uno, ladrões (A12)
    const res = { desligado: AT.map(() => 1e9), ligado: AT.map(() => 1e9) };
    for (let rep = 0; rep < 5; rep++) for (let k = 0; k < AT.length; k++) for (const nm of ['desligado', 'ligado']) {
      const v = await pg[nm].evaluate(at => {
        if (!__t.cheat) __t.toggleCheat(); __t.begin('motoca'); for (let i = 0; i < 90; i++) window.__tick(1000 / 60); __t.s.wStart -= at; const L = __t.s.law; if (at >= 300) { __t.s.kiteDone = true; __t.s.pack.spawned = true; L.carDone = at !== 300; L.esqDone = at !== 500; L.unoDone = at !== 700; L.thiefDone = at !== 900; } for (let i = 0; i < 240; i++) window.__tick(1000 / 60);
        const d = []; for (let i = 0; i < 150; i++) { const a = window.__rp(); window.__tick(1000 / 60); d.push(window.__rp() - a); } d.sort((x, y) => x - y); return d[75];
      }, AT[k]);
      res[nm][k] = Math.min(res[nm][k], +v.toFixed(2));
    }
    for (const p of Object.values(pg)) await p.close();
    console.log('    ms por quadro (mediana de 150 quadros, menor de 5 rodadas) (saída, entrega, viatura, ROCAM, Uno, ladrões): desligado ' + res.desligado.join(' / ') + ' · ligado ' + res.ligado.join(' / '));
    ok(res.ligado.every(x => x < 16.7), 'com Natal cabe em 60 quadros por segundo nas seis cenas', res);
    // a diferença ligado x desligado varia muito com a carga da máquina (rodadas de 0 a 4 ms na mesma cena); o critério fixo é o orçamento
    console.log('    diferença (ligado − desligado): ' + res.ligado.map((x, i) => (x - res.desligado[i]).toFixed(2)).join(' / ') + ' ms');
    ok(res.ligado.every(x => x < 8.3), 'com Natal cada cena usa menos da metade do quadro de 60 qps (8,3 ms)', res);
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
