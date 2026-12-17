// Textos do Natal em pt, en e es (contrato G1, E10 e F5): todo texto natalino visível tem tradução, e as capturas dos três
// idiomas ficam para a revisão do Chefe (lobby com a temporada, conquistas natalinas, garagem, fim de volta, tela de
// encerramento, aviso de atualização e a linha de progresso local nas configurações). Sem rede: servidor simulado.
// Uso: node testes/natal-i18n.cjs [pasta das capturas]
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'play-store', 'natal-i18n');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const j = html.lastIndexOf('})();');
html = html.slice(0, j) + 'window.__t = { begin, finish, natalAdd, natalEnd, openAch, toggleCheat, T, I18N, NATAL_ACHS, LOOKS, get s() { return s; }, get NATAL() { return NATAL; } };\n' + html.slice(j);
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u.startsWith('/img/') && fs.existsSync(path.join(ROOT, u))) { r.writeHead(200, { 'content-type': 'image/webp' }); return r.end(fs.readFileSync(path.join(ROOT, u))); }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html);
}).listen(8874);
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const INI = Date.parse('2026-12-22T12:00:00-03:00');
const BASE = { 'grau80-nasc': '1990', 'grau80-nome': 'Testador', 'grau80-novidades': 'welcome-1', 'grau80-instrucoes': 'fechado', 'grau80-nome-pedido': '1',
  'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}', 'grau80-musica': 'off',
  'grau80-ach': '{"n26_entrega":true,"n26_grau":true,"n26_ceia":true,"n26_treno":true}', 'grau80-natal-26': '{"acum":1200,"melhor":140,"voltas":9,"entregas":4}' };
const UI = ['Natal', 'Modo Papai Noel', 'm somados', 'entrega nesta volta', 'entregas nesta volta', 'próxima:', '100 m numa volta só', 'coleção completa!', 'O Agenor te entregou o saco de presentes!',
  'MODO TESTE: TUDO LIBERADO SÓ PRA VER (NÃO SOMA)', 'O Natal acabou, os presentes ficam', 'Os itens que tu ganhou continuam na garagem:', 'Valeu por jogar o Natal no Pastel do Agenor!',
  'Tira a fantasia do Nóia do Natal (em Cabeça) pra trocar', 'Tem versão nova do Grau 80cc', 'Atualiza na Google Play pra jogar com as novidades. Teu progresso continua no aparelho.', 'Atualizar', 'Agora não',
  'Progresso', 'Teu progresso, conquistas e itens ficam salvos neste aparelho.'];
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  for (const lang of ['pt', 'en', 'es']) {
    console.log('— ' + lang);
    const p = await (await b.createBrowserContext()).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setRequestInterception(true);
    p.on('request', q => {
      const u = q.url(); if (u.startsWith('http://127.0.0.1')) return q.continue();
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Date' };
      if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
      const date = new Date(INI).toUTCString();
      if (u.includes('/versao.json')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: JSON.stringify({ minimo: 5, atual: 13, teste: false, temporada: { id: 'natal26', inicio: '2026-12-20T00:00:00-03:00', fim: '2027-01-06T23:59:59-03:00', ativo: true } }) });
      if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: '[]' });
      q.respond({ status: 404, body: '' });
    });
    await p.setViewport({ width: 1280, height: 720 });
    await p.evaluateOnNewDocument((base, lang, ini) => {
      window.WebSocket = class { send() {} close() {} };
      const real = Date.now, d = ini - real.call(Date); Date.now = () => real.call(Date) + d;
      if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries(base)) localStorage.setItem(k, v); localStorage.setItem('grau80-lang', lang); }
    }, BASE, lang, INI);
    await p.goto('http://127.0.0.1:8874/'); await wait(1800);
    if (lang !== 'pt') {
      const falta = await p.evaluate(ui => {
        const keys = [...ui];
        for (const [, , name, why, reward] of __t.NATAL_ACHS) { keys.push(name, why); if (reward) keys.push(reward); }
        for (const k in __t.LOOKS) for (const id in __t.LOOKS[k].opts) { const o = __t.LOOKS[k].opts[id]; if (typeof o.lock === 'string' && o.lock.startsWith('n26_')) keys.push(o.name); }
        return keys.filter(k => !__t.I18N[k]);
      }, UI);
      ok(!falta.length, 'todos os textos natalinos têm tradução', falta);
    }
    const r = await p.evaluate(() => ({ natal: __t.NATAL, btn: document.querySelector('#goStart').innerText.replace(/\s+/g, ' ') }));
    ok(r.natal, 'temporada ligada', r);
    await p.screenshot({ path: path.join(OUT, lang + '-1-lobby.png') });
    await p.evaluate(() => { __t.openAch(); const t = [...document.querySelectorAll('#achTabs button')].find(b => /Natal|Christmas|Navidad/.test(b.textContent)); if (t) t.click(); });
    await wait(300); await p.screenshot({ path: path.join(OUT, lang + '-2-conquistas.png') });
    await p.evaluate(() => { document.getElementById('achModal').hidden = true; document.getElementById('grow-frame') && document.getElementById('grow-frame').scrollIntoView(); });
    await p.evaluate(() => { __t.begin('motoca'); }); await wait(500);
    await p.screenshot({ path: path.join(OUT, lang + '-3-volta.png') });
    await p.evaluate(() => { __t.s.wDist = 0; __t.s.th = 1.9; }); await wait(2500);
    await p.screenshot({ path: path.join(OUT, lang + '-4-fim-da-volta.png') });
    const fimTxt = await p.evaluate(() => (document.getElementById('natalEnd') || {}).textContent || '');
    ok(fimTxt.length > 0, 'linha natalina no fim da volta', fimTxt);
    await p.evaluate(() => { document.getElementById('updModal').hidden = false; }); await wait(200);
    await p.screenshot({ path: path.join(OUT, lang + '-5-aviso-atualizacao.png') });
    await p.evaluate(() => { document.getElementById('updModal').hidden = true; document.getElementById('natalFimTxt').textContent = __t.T('Os itens que tu ganhou continuam na garagem:');
      const ul = document.getElementById('natalFimLista'); ul.textContent = ''; for (const a of __t.NATAL_ACHS) if (a[4]) ul.append(Object.assign(document.createElement('li'), { textContent: __t.T(a[4]) }));
      document.getElementById('natalFimModal').hidden = false; }); await wait(200);
    await p.screenshot({ path: path.join(OUT, lang + '-6-encerramento.png') });
    await p.evaluate(() => { document.getElementById('natalFimModal').hidden = true; document.getElementById('setModal').hidden = false; }); await wait(200);
    await p.screenshot({ path: path.join(OUT, lang + '-7-configuracoes.png') });
    ok(!errs.length, 'sem erro de página', errs.slice(0, 3));
    await p.close();
  }
  await b.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)  ·  capturas em ' + OUT);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
