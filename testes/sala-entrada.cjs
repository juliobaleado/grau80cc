// Entrada em sala com a primeira lista de presença vazia (correção da release seguinte à 1.9.2).
// Determinístico: um Realtime FALSO local (Phoenix vsn 1.0.0) controla cada cenário; não usa Supabase nenhum.
// Uso: node testes/sala-entrada.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const { WebSocketServer } = require(process.env.WS_LIB || 'C:/web/figma-site/node_modules/ws');
const fs = require('fs'), http = require('http'), path = require('path');
const PORTA = 8841, BASE = 'http://127.0.0.1:' + PORTA;
let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  .replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, BASE)
  .replace("SB.url.replace('https://', 'wss://')", "SB.url.replace(/^http(s?):\\/\\//, 'ws$1://')");
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + `window.__t = { room, rt, enterRoom, leaveRoom, closeMp, openMp, myId };\n` + html.slice(j);

let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- Realtime falso ----
const OUTRO = { metas: [{ nome: 'Outro', at: 1, look: {}, rtc: false, phx_ref: 'r-outro' }] };
const joins = []; // config de cada phx_join de sala (confere enabled: true)
let recusarAte = 0; const roteiro = {}; const vezes = {};
const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/rest/')) { r.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); return r.end('[]'); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html);
}).listen(PORTA);
const wss = new WebSocketServer({ server: srv, path: '/realtime/v1/websocket' });
wss.on('connection', ws => {
  if (Date.now() < recusarAte) return ws.close();
  const env = (topic, event, payload, ref = null) => { try { ws.send(JSON.stringify({ topic, event, payload, ref })); } catch (e) {} };
  ws.on('message', d => {
    const m = JSON.parse(d);
    if (m.topic === 'phoenix') return env('phoenix', 'phx_reply', { status: 'ok', response: {} }, m.ref);
    if (m.event !== 'phx_join') return;
    env(m.topic, 'phx_reply', { status: 'ok', response: {} }, m.ref);
    const code = (m.topic.match(/grau80-sala-(\w+)$/) || [])[1];
    if (!code) return env(m.topic, 'presence_state', {}); // saguão
    joins.push({ code, presence: m.payload.config.presence });
    vezes[code] = (vezes[code] || 0) + 1;
    (roteiro[code] || (() => env(m.topic, 'presence_state', {})))({ env: (e, p) => env(m.topic, e, p), ws, vez: vezes[code] });
  });
});
roteiro.CHEI = ({ env }) => env('presence_state', { outro: OUTRO });
roteiro.VAZI = ({ env }) => { env('presence_state', {}); setTimeout(() => env('presence_diff', { joins: { outro: OUTRO }, leaves: {} }), 1200); };
roteiro.NADA = ({ env }) => env('presence_state', {});
roteiro.CANC = roteiro.NADA; roteiro.TRC1 = roteiro.NADA; roteiro.TRC2 = roteiro.CHEI; roteiro.FECH = roteiro.NADA;
roteiro.QUED = ({ env, ws }) => { env('presence_state', {}); setTimeout(() => { recusarAte = Date.now() + 20000; ws.close(); }, 1000); };
roteiro.RECO = ({ env, ws, vez }) => { if (vez === 1) { env('presence_state', {}); setTimeout(() => ws.close(), 1000); } else env('presence_state', { outro: OUTRO }); };

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('grau80-nasc', '1990'); localStorage.setItem('grau80-nome', 'Teste'); localStorage.setItem('grau80-instrucoes', 'fechado'); localStorage.setItem('grau80-tutorial', '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}'); } catch (e) {} });
  await p.goto(BASE + '/', { waitUntil: 'load' });
  const st = () => p.evaluate(() => ({ code: __t.room.code, phase: __t.room.phase, n: Object.keys(__t.room.members).length, msg: document.getElementById('mpMsg').textContent, wait: !!__t.room.wait }));
  async function ate(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await st(); if (fn(s)) return { s, t: Date.now() - t0 }; await wait(50); } return { s: await st(), t: -1 }; }
  async function entrar(code) { await p.evaluate(() => { __t.leaveRoom(true); __t.openMp(); }); await ate(s => !s.code, 2000); await p.evaluate(c => __t.enterRoom(c, false), code); return Date.now(); }
  for (let i = 0; i < 60 && !(await p.evaluate(() => __t.rt.open)); i++) await wait(100);

  console.log('— 1. lista inicial com jogadores');
  await entrar('CHEI'); let r = await ate(s => s.code === 'CHEI' && !s.phase, 3000);
  ok(r.t >= 0 && r.t < 1000, 'entra na hora, sem esperar os 3 s', { ms: r.t, n: r.s.n });
  ok(joins.at(-1).presence.enabled === true && joins.at(-1).presence.key, 'o join pede presence.enabled = true', joins.at(-1).presence);

  console.log('— 2. lista inicial vazia e depois presence_diff');
  await entrar('VAZI'); let t1 = await ate(s => s.code === 'VAZI' && s.phase === 'join' && s.wait, 1000);
  ok(t1.t >= 0 && /Conectando/.test(t1.s.msg), 'durante a espera mostra o estado de conexão da tela', t1.s.msg);
  r = await ate(s => s.code === 'VAZI' && !s.phase, 4000);
  ok(r.t >= 0 && r.t < 2200 && r.s.n === 2, 'entra quando o outro aparece (~1,2 s), sem esperar o prazo', { ms: r.t, n: r.s.n });
  await wait(3500); r = { s: await st() };
  ok(r.s.code === 'VAZI' && !r.s.phase && !r.s.wait && !/não encontrada/.test(r.s.msg), 'nenhuma resposta atrasada depois de entrar', r.s);

  console.log('— 3. sala inexistente');
  const t3 = await entrar('NADA'); await wait(2000);
  ok((await st()).phase === 'join', 'ainda tentando aos 2 s (não desiste antes do prazo)');
  r = await ate(s => /não encontrada/.test(s.msg), 4000);
  const ms3 = Date.now() - t3;
  ok(r.t >= 0 && ms3 >= 2900 && ms3 < 4200 && !r.s.code, '"Sala não encontrada" só depois de ~3 s, com a conexão saudável', { ms: ms3, msg: r.s.msg });

  console.log('— 4. cancelamento durante a espera');
  await entrar('CANC'); await wait(1000);
  await p.evaluate(() => __t.leaveRoom()); await wait(3500); r = { s: await st() };
  ok(!r.s.code && !r.s.wait && !r.s.msg, 'sair durante a espera cancela, limpa o "Conectando…" e não deixa mensagem atrasada', r.s);
  await entrar('FECH'); await wait(1000);
  await p.evaluate(() => __t.closeMp()); r = { s: await st() };
  ok(!r.s.code && !r.s.wait, 'fechar a tela durante a espera desiste da tentativa', r.s);
  await wait(3500); r = { s: await st() };
  ok(!r.s.msg && !r.s.code, 'e nada aparece depois', r.s);

  console.log('— 5. troca de código durante a espera');
  await entrar('TRC1'); await wait(1000);
  await p.evaluate(() => __t.enterRoom('TRC2', false));
  r = await ate(s => s.code === 'TRC2' && !s.phase, 2000);
  ok(r.t >= 0, 'entra no código novo', r.s);
  await wait(3500); r = { s: await st() };
  ok(r.s.code === 'TRC2' && !r.s.phase && !/não encontrada/.test(r.s.msg), 'o prazo da tentativa anterior não derruba a sala nova', r.s);

  console.log('— 6. queda de conexão durante a espera');
  const t6 = await entrar('QUED');
  r = await ate(s => /não encontrada|Sem conexão/.test(s.msg), 15000);
  ok(/Sem conexão/.test(r.s.msg) && !/não encontrada/.test(r.s.msg), 'sem conexão mostra "Sem conexão com o chat.", não "Sala não encontrada"', { msg: r.s.msg, ms: Date.now() - t6 });
  recusarAte = 0;
  for (let i = 0; i < 150 && !(await p.evaluate(() => __t.rt.open)); i++) await wait(100);

  console.log('— 7. reconexão durante a espera');
  await entrar('RECO');
  r = await ate(s => s.code === 'RECO' && !s.phase, 9000);
  ok(r.t >= 0 && r.s.n === 2 && !/não encontrada/.test(r.s.msg), 'a conexão cai e volta: entra pela lista que chega na volta', { ms: r.t, n: r.s.n, msg: r.s.msg });
  ok(vezes.RECO >= 2, 'o cliente refez o join da sala depois de reconectar', vezes.RECO);

  await p.evaluate(() => __t.leaveRoom(true));
  ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
  console.log(`\n${pass} ok, ${fail} falha(s)`);
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO', e); srv.close(); process.exit(2); });
