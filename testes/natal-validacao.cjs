// Validação integral do laboratório de Natal (candidata natal-cv1), sem ferramentas de laboratório:
//  · jogador novo do zero (armazenamento vazio, portão, idade, tour, demonstração, primeira volta no Modo Papai Noel);
//  · progressão natural: voltas de verdade com um robô que só aperta acelerador e freio (input.gas/input.brake),
//    física real, relógio virtual, sem modo teste, sem painel ?lab e sem atalho de distância ou de progresso;
//  · todos os desafios aparecem numa partida natural; entregas nos marcos; conquistas e recompensas de 1.000/4.000/6.000 m;
//  · persistência (recarregar, fechar e abrir); ativação/desativação; o que acontece com os itens fora do Natal;
//  · compatibilidade entre os cosméticos natalinos nos 7 modelos.
// Uso: node testes/natal-validacao.cjs [pasta das capturas]
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const OUT = process.argv[2] || path.join(__dirname, '..', 'play-store', 'natal-validacao');
fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
// só expõe leitura de estado e o objeto de entrada (o robô aperta os mesmos botões do jogador)
const EXPOE = 'window.__v = { toggleCheat, input, balNow, LOOKS, NATAL_ACHS, isLocked, applyLook, drawBike, C, get s() { return s; }, get NPROG() { return NPROG; }, get unlocked() { return unlocked; }, get cheat() { return cheat; }, get gameMode() { return gameMode; }, get pick() { return pick; }, get TUT() { return TUT; } };\n';
const inj = h => { const j = h.lastIndexOf('})();'); return h.slice(0, j) + EXPOE + h.slice(j); };
const HTML = inj(SRC), HTML_OFF = inj(SRC.replace('var NATAL_OFF = false;', 'var NATAL_OFF = true;'));
let off = false; // NATAL_OFF simulado (desligamento de emergência)
const PORT = 8863;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html' || u === '/natal/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(off ? HTML_OFF : HTML); }
  const f = path.join(__dirname, '..', decodeURIComponent(u));
  if (f.startsWith(path.join(__dirname, '..')) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); return r.end(fs.readFileSync(f)); }
  r.writeHead(404); r.end();
}).listen(PORT);
const ORIGIN = 'http://127.0.0.1:' + PORT;
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const info = t => console.log('    ' + t);
const wait = ms => new Promise(r => setTimeout(r, ms));

// relógio virtual (o mesmo das capturas): o jogo só anda quando o teste manda; sorteio fixo pra repetir igual
const RELOGIO = () => {
  let seed = 777; Math.random = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  window.__vt = 1000; const qq = []; performance.now = () => window.__vt; const d0 = Date.now(); Date.now = () => d0 + window.__vt;
  window.requestAnimationFrame = cb => { qq.push(cb); return qq.length; };
  window.__tick = ms => { window.__vt += ms; const cbs = qq.splice(0); for (const cb of cbs) cb(window.__vt); };
};
// robô: só decide acelerador e freio olhando o ângulo, o giro e a velocidade (a mesma ideia do robô da demonstração)
// para = distância desta volta em que ele solta e deixa a frente descer (fim natural, "encostou a frente")
const ROBO = () => {
  window.__robo = (para, maxQ) => {
    const V = window.__v, s = () => V.s, vis = {}, marca = k => { vis[k] = (vis[k] || 0) + 1; };
    let q = 0, descendo = false, ent = [], fimQ = 0;
    for (; q < maxQ; q++) {
      const st = s();
      if (st.mode === 'ready') { V.input.gas = true; V.input.brake = false; }
      else if (st.mode === 'ride') {
        if (st.wDist >= para) descendo = true;
        const th = st.th, om = st.om, p = th + om * 0.32;
        const tg = Math.min(V.balNow() - 0.08, 1.0 - Math.max(-0.08, Math.min(0.22, (6.5 - st.v) * 0.06)));
        if (descendo) { V.input.gas = false; V.input.brake = th > 0.05; }
        else { V.input.gas = th < 0.05 ? true : p < tg; V.input.brake = !V.input.gas && (p > tg + 0.16 || (th > tg + 0.12 && om > 0.15)); }
        const L = st.law;
        if (st.kite) marca('pipa'); if (st.pack && st.pack.dogs.some(d => d.state !== 'sleep')) marca('caramelos'); if (st.pack && st.pack.cat) marca('gato');
        if (L.car) marca('viatura'); if (L.car && L.car.state === 'chase') marca('balao_viatura'); if (L.bikes.length) marca('rocam'); if (L.fuga) marca('fuga');
        if (L.uno) marca('uno'); if (L.thief) marca('ladroes'); if (st.chapa > 0) marca('balao_motoca'); if (st.nt && st.nt.ent > ent.length) ent.push(Math.round(st.wDist));
      } else { V.input.gas = false; V.input.brake = false; }
      window.__tick(1000 / 60);
      if (s().mode === 'over') { if (!fimQ) fimQ = q; if (q - fimQ > 240) break; } // 4 s de jogo depois de encostar a frente
    }
    const st = s(); V.input.gas = false; V.input.brake = false;
    return { q, mode: st.mode, reason: st.reason, dist: +(st.runBest || 0).toFixed(1), vis, ent };
  };
};

async function contexto(b) { const c = await b.createBrowserContext(); return c; }
async function pagina(c, { relogio = true } = {}) {
  const p = await c.newPage(); await p.setViewport({ width: 915, height: 412 });
  const errs = [], ext = []; p.on('pageerror', e => errs.push(e.message));
  p.on('request', q => { const u = q.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u); });
  if (relogio) await p.evaluateOnNewDocument(RELOGIO);
  await p.evaluateOnNewDocument(ROBO);
  await p.evaluateOnNewDocument(() => { window.__realLS = window.localStorage; });
  return { p, errs, ext };
}
const fimTela = async p => { for (let i = 0; i < 60; i++) { if (await p.evaluate(() => !document.getElementById('endScreen').hidden)) return true; await ticks(p, 6); await wait(50); } return false; };
const ticks = (p, n) => p.evaluate(n => { for (let i = 0; i < n; i++) window.__tick(1000 / 60); }, n);
const realKeys = p => p.evaluate(() => { const o = {}; const ls = window.__realLS; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); } return o; });
const prog = p => p.evaluate(() => ({ acum: Math.round(__v.NPROG.acum), voltas: __v.NPROG.voltas, entregas: __v.NPROG.entregas, melhor: Math.round(__v.NPROG.melhor), sim: !!__v.NPROG.sim,
  got: __v.NATAL_ACHS.filter(a => __v.unlocked[a[0]]).map(a => a[0]) }));
const livres = p => p.evaluate(() => { const L = __v.LOOKS, il = __v.isLocked; return { saco: !il('bag', L.bag.opts.saco), barriga: !il('jersey', L.jersey.opts.noel), noel: !il('cabeca', L.cabeca.opts.noel),
  rudolph: !il('frame', L.frame.opts.rudolph), caramelo: !il('dog', L.dog.opts.rudolph), noia: !il('cabeca', L.cabeca.opts.noia) }; });

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  const ctx = await contexto(b); // o mesmo "aparelho" do começo ao fim (mesmo localStorage)
  const T0 = Date.now();

  console.log('— 1. jogador novo do zero, sem ferramentas de laboratório (/?natal, armazenamento vazio)');
  let A = await pagina(ctx);
  {
    const { p, errs, ext } = A;
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await ticks(p, 20);
    { const k0 = await realKeys(p); ok(Object.keys(k0).every(k => k.startsWith('grau80-natal:')), 'armazenamento do aparelho sem nada do jogo normal no começo (só o que o Natal grava ao abrir, no prefixo isolado)', Object.keys(k0)); }
    ok(await p.evaluate(() => !!document.getElementById('natalGate')), 'portão do laboratório aparece (artefato de laboratório: sairia de um pacote público)');
    await p.type('#natalCode', 'noel80'); await p.click('#natalGate button'); await wait(200);
    ok(await p.evaluate(() => !document.getElementById('natalGate')), 'código do laboratório libera');
    await ticks(p, 30);
    const age = await p.evaluate(() => ({ age: !document.getElementById('ageModal').hidden, lab: !!document.getElementById('natalLab'), badge: (document.getElementById('natalBadge') || {}).textContent || null }));
    ok(age.age, 'jogador novo: pergunta o ano de nascimento (onboarding normal)', age);
    ok(!age.lab, 'sem ?lab: nenhum painel de ferramentas');
    info('faixa visível sem ?lab: ' + JSON.stringify(age.badge) + ' (artefato de laboratório)');
    await p.select('#ageYear', '1995'); await wait(80); await p.click('#ageOk'); await wait(400); await ticks(p, 30);
    const tour = await p.evaluate(() => ({ on: __v.TUT.on, kind: __v.TUT.kind }));
    ok(tour.on && tour.kind === 'menu', 'depois da idade vem o tour dos menus', tour);
    await p.click('#tutSkip'); await wait(200); await ticks(p, 10);
    const lob = await p.evaluate(() => ({ btn: document.querySelector('#goStart b').textContent, start: !document.getElementById('startScreen').hidden }));
    ok(lob.start && lob.btn === 'Modo Papai Noel', 'lobby com o Modo Papai Noel', lob);
    await p.screenshot({ path: path.join(OUT, '01-lobby-jogador-novo.png') });
    await p.click('#goStart'); await wait(200); await ticks(p, 10);
    const demo = await p.evaluate(() => ({ on: __v.TUT.on, kind: __v.TUT.kind }));
    ok(demo.on && demo.kind === 'jogo', 'primeira vez: abre a demonstração de como jogar', demo);
    await p.click('#tutSkip'); await wait(200); await ticks(p, 5);
    const r0 = await p.evaluate(() => ({ mode: __v.s.mode, gm: __v.gameMode, hud: document.getElementById('hudMode').textContent, cheat: __v.cheat }));
    ok(r0.gm === 'motoca' && /Modo Papai Noel/.test(r0.hud) && !r0.cheat, 'pulou a demonstração: primeira volta de verdade no Modo Papai Noel, sem modo teste', r0);

    console.log('— 2. primeira volta natural (robô: só acelerador e freio) até 1.100 m: desafios, entregas e conquistas');
    const v1 = await p.evaluate(() => window.__robo(1100, 60 * 60 * 6)); v1.fim = await fimTela(p);
    info('volta 1: ' + JSON.stringify(v1));
    ok(v1.fim && v1.reason === 'landed' && v1.dist >= 1100, 'volta 1 terminou de forma natural (frente encostou) depois de 1.100 m', { dist: v1.dist, reason: v1.reason, quadros: v1.q });
    const DES = ['pipa', 'caramelos', 'gato', 'viatura', 'balao_viatura', 'rocam', 'fuga', 'uno', 'ladroes'];
    ok(DES.every(k => v1.vis[k] > 0), 'todos os desafios apareceram na partida natural: ' + DES.join(', '), v1.vis);
    info('balão do motoca (corte de giro) nesta volta: ' + (v1.vis.balao_motoca || 0) + ' quadros (depende de cortar o giro; o robô não força)');
    ok(v1.ent.length === 3 && v1.ent[0] >= 100 && v1.ent[0] < 104 && v1.ent[1] >= 500 && v1.ent[1] < 504 && v1.ent[2] >= 1000 && v1.ent[2] < 1004, 'entregas automáticas nos marcos 100, 500 e 1.000 m (uma por marco)', v1.ent);
    const p1 = await prog(p);
    ok(p1.voltas === 1 && Math.abs(p1.acum - v1.dist) <= 1 && p1.entregas === 3 && !p1.sim, 'fim da volta soma a distância na progressão do Natal (sem "simulado")', p1);
    ok(['n26_entrega', 'n26_grau', 'n26_ceia', 'n26_treno'].every(id => p1.got.includes(id)) && !p1.got.includes('n26_quebrada'), 'conquistas até Trenó de Uma Roda (1.000 m) liberadas pela volta natural', p1.got);
    const l1 = await livres(p);
    ok(l1.saco && l1.barriga && l1.rudolph && !l1.noel && !l1.caramelo && !l1.noia, 'recompensas: Saco, Barriga e Motorizada Rudolph (1.000 m) liberadas; o resto ainda travado', l1);
    const end = await p.evaluate(() => (document.getElementById('natalEnd') || {}).textContent || '');
    info('tela de fim: ' + JSON.stringify(end));
    await p.screenshot({ path: path.join(OUT, '02-fim-volta-1.png') });
    const rk = await realKeys(p);
    ok(Object.keys(rk).every(k => k.startsWith('grau80-natal:') || k === 'grau80-natal-lab'), 'nenhuma chave fora do prefixo grau80-natal: foi criada (jogo normal intocado)', Object.keys(rk).filter(k => !k.startsWith('grau80-natal:')));
    ok(!ext.length, 'nenhuma requisição externa', ext.slice(0, 3));
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
  }

  console.log('— 3. persistência: recarregar a página e fechar/abrir a aba');
  {
    const antes = await prog(A.p);
    await A.p.reload({ waitUntil: 'load' }); await wait(200);
    const gate = await A.p.evaluate(() => !!document.getElementById('natalGate'));
    info('depois de recarregar, portão: ' + (gate ? 'pede de novo' : 'não pede (mesma aba)'));
    await ticks(A.p, 30);
    ok(JSON.stringify(await prog(A.p)) === JSON.stringify(antes), 'recarregou: progressão e conquistas iguais', antes);
    await A.p.close();
    A = await pagina(ctx); await A.p.goto(ORIGIN + '/natal/', { waitUntil: 'load' }); await wait(200);
    const g2 = await A.p.evaluate(() => !!document.getElementById('natalGate'));
    ok(g2, 'aba nova: o portão pede o código de novo (guardado só na aba)');
    await A.p.type('#natalCode', 'noel80'); await A.p.click('#natalGate button'); await wait(200); await ticks(A.p, 30);
    ok(JSON.stringify(await prog(A.p)) === JSON.stringify(antes), 'fechou e abriu (/natal/): progressão e conquistas continuam', antes);
    const idade = await A.p.evaluate(() => !document.getElementById('ageModal').hidden);
    ok(!idade, 'não pergunta a idade de novo');
  }

  console.log('— 4. progressão natural até 6.000 m somados (voltas de verdade, sem atalhos)');
  {
    const { p } = A; const voltas = []; let tentativas = 0;
    const marcos = {};
    while (tentativas < 12) {
      const pr = await prog(p); if (pr.acum >= 6000) break;
      tentativas++;
      // começa a volta pelo botão do jogo (lobby ou "de novo")
      const btn = await p.evaluate(() => !document.getElementById('endScreen').hidden ? 'goAgain' : 'goStart');
      await p.click('#' + btn); await wait(150); await ticks(p, 5);
      const alvo = Math.min(1400, 6000 - pr.acum + 20);
      const v = await p.evaluate(a => window.__robo(a, 60 * 60 * 8), alvo); v.fim = await fimTela(p);
      voltas.push(v.dist);
      const pn = await prog(p), lv = await livres(p);
      for (const [k, on] of Object.entries(lv)) if (on && !marcos[k]) marcos[k] = pn.acum;
      if (!v.fim) { info('volta não terminou: ' + JSON.stringify(v)); break; }
    }
    const pf = await prog(p);
    info('voltas: 1.ª ' + '(seção 2) + ' + voltas.map(d => d.toFixed(0)).join(' · ') + ' m · total ' + pf.acum + ' m em ' + pf.voltas + ' voltas, ' + pf.entregas + ' entregas, melhor ' + pf.melhor + ' m');
    info('cada recompensa liberada com (m somados ao fim da volta): ' + JSON.stringify(marcos));
    ok(pf.acum >= 6000 && !pf.sim, 'chegou a 6.000 m somados só com voltas de verdade', pf);
    ok(pf.got.length === 8, 'as 8 conquistas natalinas liberadas', pf.got);
    const lf = await livres(p);
    ok(Object.values(lf).every(Boolean), 'as 6 recompensas liberadas: Saco, Barriga, Rudolph (1.000), kit Noel (2.500), Caramelo Rudolph (4.000), Nóia (6.000)', lf);
    ok(await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('grau80-best') || '0') > 0; } catch (e) { return false; } }), 'recorde do Natal guardado no armazenamento isolado');
    await p.screenshot({ path: path.join(OUT, '03-fim-6000.png') });
  }

  console.log('— 5. compatibilidade entre os cosméticos natalinos (7 modelos × combinações, desenho real)');
  {
    const { p, errs } = A;
    const r = await p.evaluate(() => {
      const V = __v, L = V.LOOKS, mods = Object.keys(L.model.opts), res = { comb: 0, vazio: [], erro: [], trava: null };
      V.toggleCheat(); // só para esta checagem de desenho: alguns modelos (Pó-pop, Robozão…) dependem de conquistas do jogo normal; o modo teste não grava nada
      const combos = [
        { bag: 'saco' }, { jersey: 'noel' }, { cabeca: 'noel' }, { jersey: 'noel', cabeca: 'noel', bag: 'saco' }, { cabeca: 'noia' }, { cabeca: 'noia', jersey: 'noel', bag: 'saco' },
        { frame: 'rudolph' }, { frame: 'rudolph', jersey: 'noel', cabeca: 'noel', bag: 'saco' }, { frame: 'rudolph', cabeca: 'noia' }, { frame: 'rudolph', dog: 'rudolph', cabeca: 'noel' }];
      for (const m of mods) for (const c of combos) for (const th of [0, 1.2]) {
        try {
          Object.assign(V.pick, { helmet: 'preto', jersey: 'azul', shorts: 'azul', bag: 'keetute', cabeca: 'capacete', dog: 'caramelo', frame: L.frame.opts.rudolph ? Object.keys(L.frame.opts)[0] : undefined }, { model: m }, c);
          V.applyLook(); const st = V.s; st.th = th; st.stand = 0;
          const cv = V.C.canvas; V.C.setTransform(1, 0, 0, 1, 0, 0); V.C.clearRect(0, 0, cv.width, cv.height); V.drawBike(300, 330, 160);
          const d = V.C.getImageData(150, 80, 330, 300).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++;
          if (n < 200) res.vazio.push(m + ' ' + JSON.stringify(c)); res.comb++;
          const want = Object.entries(c).filter(([k]) => k !== 'dog').every(([k, v]) => V.pick[k] === v || (c.cabeca === 'noia' && ['jersey', 'bag'].includes(k)));
          if (!want) res.erro.push('escolha trocada: ' + m + ' ' + JSON.stringify(c) + ' → ' + JSON.stringify(V.pick));
        } catch (e) { res.erro.push(m + ' ' + JSON.stringify(c) + ': ' + e.message); }
      }
      V.toggleCheat(); return res;
    });
    info('combinações desenhadas: ' + r.comb + ' (modelos do jogo normal liberados pelo modo teste só nesta checagem; nada é gravado)');
    ok(r.comb === 140 && !r.vazio.length && !r.erro.length, 'todas as combinações natalinas desenham nos 7 modelos, em repouso e no grau, sem erro e sem desenho vazio', { vazio: r.vazio.slice(0, 3), erro: r.erro.slice(0, 3) });
    ok(!errs.length, 'sem erro de página (compatibilidade)', errs.slice(0, 3));
  }

  console.log('— 6. ativação e desativação');
  {
    const p = (await pagina(ctx)).p;
    // jogo normal no mesmo aparelho, depois de todo o progresso natalino
    await p.goto(ORIGIN + '/', { waitUntil: 'load' }); await ticks(p, 30);
    const n = await p.evaluate(() => ({ on: window.GRAU_NATAL, saco: !!__v.LOOKS.bag.opts.saco, rud: !!__v.LOOKS.frame.opts.rudolph, noia: !!__v.LOOKS.cabeca.opts.noia,
      btn: document.querySelector('#goStart b').textContent, idade: !document.getElementById('ageModal').hidden, ach: Object.keys(__v.unlocked).filter(k => k.startsWith('n26_')).length,
      gate: !!document.getElementById('natalGate'), badge: !!document.getElementById('natalBadge') }));
    ok(!n.on && n.btn === 'Modo Motoca' && !n.gate && !n.badge, 'sem ?natal: jogo normal (Modo Motoca, sem portão nem faixa)', n);
    ok(n.idade, 'jogo normal não herda o onboarding do Natal (armazenamento isolado: pergunta a idade como jogador novo)', n.idade);
    info('ACHADO DO CONTRATO · itens natalinos fora do Natal: Saco ' + n.saco + ', Rudolph ' + n.rud + ', Nóia ' + n.noia + ', conquistas n26 visíveis ' + n.ach + ' (as opções só existem com o Natal ligado e o progresso fica no prefixo isolado)');
    ok(!n.saco && !n.rud && !n.noia && n.ach === 0, 'comportamento atual confirmado: fora do Natal os itens e as conquistas natalinas não aparecem (não preservados no jogo normal)', n);
    await p.goto(ORIGIN + '/?natal=0', { waitUntil: 'load' }); await ticks(p, 5);
    ok(await p.evaluate(() => !window.GRAU_NATAL), '?natal=0 desliga');
    // desligamento de emergência (NATAL_OFF = true no código)
    off = true;
    await p.goto(ORIGIN + '/natal/', { waitUntil: 'load' }); await ticks(p, 5);
    const ko = await p.evaluate(() => ({ on: window.GRAU_NATAL, gate: !!document.getElementById('natalGate'), btn: document.querySelector('#goStart b').textContent }));
    ok(!ko.on && !ko.gate && ko.btn === 'Modo Motoca', 'NATAL_OFF = true: /natal/ abre o jogo normal', ko);
    off = false;
    const rk = await realKeys(p);
    const nat = Object.keys(rk).filter(k => k.startsWith('grau80-natal:')).length;
    ok(nat > 0 && !!rk['grau80-natal:grau80-natal-26'], 'com o Natal desligado o progresso natalino continua guardado (prefixo isolado), só não aparece', { chaves: nat });
    // volta a ligar: tudo de volta
    await p.goto(ORIGIN + '/?natal', { waitUntil: 'load' }); await wait(150);
    if (await p.evaluate(() => !!document.getElementById('natalGate'))) { await p.type('#natalCode', 'noel80'); await p.click('#natalGate button'); await wait(150); }
    await ticks(p, 20);
    ok((await prog(p)).got.length === 8, 'religou ?natal: as 8 conquistas e o progresso voltam');
    await p.close();
  }

  info('tempo total: ' + ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  console.log(`\n${pass} ok, ${fail} falha(s)   capturas em ${OUT}`);
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(2); });
