// Sala mista: cliente da 1.9.2 (index.html de BASE_ANTIGA, padrão 5c6a900 = origem da 1.9.2) com o cliente novo (index.html daqui).
// Roda contra um Realtime de LABORATÓRIO ou de STAGING, nunca o de produção:
//   ALVO_URL=http://localhost:8000 ALVO_KEY=sb_publishable_... node testes/sala-mista.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path'), { execFileSync } = require('child_process');
const isolar = require('./isolar-saguao.cjs'), RUN = Math.random().toString(36).slice(2, 8);
const URL_ALVO = process.env.ALVO_URL, KEY = process.env.ALVO_KEY;
if (!URL_ALVO || !KEY || /heimruhhkkqtjbrwhcvr/.test(URL_ALVO)) { console.error('defina ALVO_URL/ALVO_KEY de laboratório ou staging (produção é proibida)'); process.exit(2); }
const BASE_ANTIGA = process.env.BASE_ANTIGA || '5c6a900';
function preparar(h) {
  h = h.replace(/https:\/\/heimruhhkkqtjbrwhcvr\.supabase\.co/g, URL_ALVO).replace(/sb_publishable_[A-Za-z0-9_-]+/g, KEY)
    .replace("SB.url.replace('https://', 'wss://')", "SB.url.replace(/^http(s?):\\/\\//, 'ws$1://')");
  if (/heimruhhkkqtjbrwhcvr/.test(h)) throw new Error('sobrou referência à produção');
  const j = h.lastIndexOf('})();');
  return h.slice(0, j) + `window.__t = { room, rt, rtCast, enterRoom, leaveRoom, myId };\n` + h.slice(j);
}
const antigo = preparar(execFileSync('git', ['show', BASE_ANTIGA + ':index.html'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64e6 }));
const novo = preparar(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'));
const conf = [['presence: { key: myId }, private', antigo, 'antigo'], ['presence: { key: myId, enabled: true }, private', novo, 'novo']];
for (const [marca, h, nome] of conf) if (!h.includes(marca)) throw new Error('cliente ' + nome + ' não tem o join esperado');
const servir = (h, porta) => http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(h); }).listen(porta);
const srvA = servir(antigo, 8851), srvN = servir(novo, 8852);
let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(p, fn, arg, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await wait(250); } return false; }

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  const errs = [];
  async function cliente(nome, versao) {
    const p = await (await b.createBrowserContext()).newPage(); p.on('pageerror', e => errs.push(nome + ': ' + e.message));
    await isolar(p, RUN);
    await p.evaluateOnNewDocument(n => { try { localStorage.setItem('grau80-nasc', '1990'); localStorage.setItem('grau80-nome', n); localStorage.setItem('grau80-instrucoes', 'fechado'); localStorage.setItem('grau80-tutorial', '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}'); } catch (e) {} }, nome);
    await p.goto('http://127.0.0.1:' + (versao === '1.9.2' ? 8851 : 8852) + '/', { waitUntil: 'load' });
    await until(p, () => __t.rt.open);
    return { p, nome, versao };
  }
  const n = X => X.p.evaluate(() => Object.keys(__t.room.members).length);
  const chat = async (de, para, txt) => { await de.p.evaluate(t => __t.rtCast(__t.room.ch, 'chat', { id: __t.myId, nome: 'x', txt: t }), txt); return until(para.p, t => document.getElementById('roomLog').textContent.includes(t), txt, 8000); };
  async function cenario(titulo, versoes) {
    console.log('\n— ' + titulo);
    const C = []; for (const [i, v] of versoes.entries()) C.push(await cliente('Teste' + 'ABC'[i], v));
    const code = 'M' + Math.random().toString(36).slice(2, 5).toUpperCase().replace(/[01OI]/g, 'X');
    await C[0].p.evaluate(c => __t.enterRoom(c, true), code);
    ok(await until(C[0].p, () => __t.room.code && !__t.room.phase), `${C[0].nome} (${C[0].versao}) cria a sala`);
    await wait(1500);
    for (const X of C.slice(1)) { await X.p.evaluate(c => __t.enterRoom(c, false), code); ok(await until(X.p, () => __t.room.code && !__t.room.phase), `${X.nome} (${X.versao}) entra`, await X.p.evaluate(() => document.getElementById('mpMsg').textContent)); }
    const total = C.length;
    for (const X of C) ok(await until(X.p, k => Object.keys(__t.room.members).length === k, total), `${X.nome} (${X.versao}) vê os ${total}`, await n(X));
    ok(await chat(C[1], C[0], 'oi de ' + C[1].versao + ' ' + RUN), `chat ${C[1].versao} → ${C[0].versao}`);
    ok(await chat(C[0], C[1], 'oi de ' + C[0].versao + ' ' + RUN), `chat ${C[0].versao} → ${C[1].versao}`);
    const ult = C[total - 1]; await ult.p.evaluate(() => __t.leaveRoom());
    for (const X of C.slice(0, -1)) ok(await until(X.p, k => Object.keys(__t.room.members).length === k, total - 1), `${X.nome} vê ${ult.nome} (${ult.versao}) sair`);
    for (const X of C) { await X.p.evaluate(() => __t.leaveRoom()).catch(() => {}); const g = await isolar.conferir(X.p); ok(g.vazou === 0, 'não entrou no saguão público (' + X.nome + ')', g); await X.p.browserContext().close(); }
  }
  await cenario('1.9.2 cria; nova e 1.9.2 entram', ['1.9.2', 'nova', '1.9.2']);
  await cenario('nova cria; 1.9.2 e nova entram', ['nova', '1.9.2', 'nova']);
  ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
  console.log(`\n${pass} ok, ${fail} falha(s)`);
  await b.close(); srvA.close(); srvN.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO', e); srvA.close(); srvN.close(); process.exit(2); });
