// Pacote público sem restos do laboratório de Natal (contrato G1, E11 e N11).
//  · o index.html não tem portão, painel ?lab, selo "laboratório", armazenamento isolado, corte de rede nem noindex;
//  · o repositório não leva o gerador nem o servidor do laboratório (natal/), que ficam fora da linha pública;
//  · abrir o público com ?natal&lab não liga nada: a temporada é decidida só pelo servidor (N1).
// Uso: node testes/natal-publico.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
console.log('— index.html público');
const PROIBIDOS = ['natalGate', 'natalLab', 'natalSim', 'natalZera', 'NJUMP', 'natalJump', 'NJ_NOME', 'GRAU_NATAL', 'grau80-natal:', 'grau80-natal-lab', 'natalBadge',
  'LABORATÓRIO', 'Laboratório de Natal', 'Código do laboratório', 'noindex', 'rede externa desligada', 'sem tempo real', 'NPROG.sim', '?natal&lab'];
const achados = PROIBIDOS.filter(p => SRC.includes(p));
ok(!achados.length, 'nenhum resto do laboratório no index.html', achados);
ok(/<link rel="manifest"/.test(SRC), 'manifest normal do site');
ok(/const NATAL_OFF = false;/.test(SRC), 'desligamento por deploy (NATAL_OFF) presente e desligado');
console.log('— arquivos do repositório');
const arqs = execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter(Boolean);
const lab = arqs.filter(f => /^natal\//.test(f) || /lab\.js$/.test(f) || /servir\.cjs$/.test(f) || /^docs\/natal\//.test(f));
ok(!lab.length, 'nenhum arquivo do laboratório versionado na linha pública', lab);
console.log('— ?natal&lab no público');
const PORT = 8872, ORIGIN = 'http://127.0.0.1:' + PORT;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/' || u === '/index.html' || u === '/natal/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(SRC); }
  const f = path.join(RAIZ, decodeURIComponent(u));
  if (f.startsWith(RAIZ) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200); return r.end(fs.readFileSync(f)); }
  r.writeHead(404); r.end();
}).listen(PORT);
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  for (const q of ['/?natal&lab', '/natal/?natal=1&lab']) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.evaluateOnNewDocument(() => { localStorage.setItem('grau80-nasc', '1990'); localStorage.setItem('grau80-instrucoes', 'fechado'); localStorage.setItem('grau80-tutorial', '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}'); localStorage.setItem('grau80-novidades', 'welcome-1'); localStorage.setItem('grau80-nome-pedido', '1'); });
    await p.goto(ORIGIN + q, { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 1200));
    const r = await p.evaluate(() => ({ btn: document.querySelector('#goStart b').textContent, gate: !!document.getElementById('natalGate'), painel: !!document.getElementById('natalLab'),
      robots: !!document.querySelector('meta[name=robots]'), cls: document.documentElement.classList.contains('natal'), lsIsolado: Object.getOwnPropertyDescriptor(window, 'localStorage') && Object.getOwnPropertyDescriptor(window, 'localStorage').value !== undefined }));
    ok(r.btn === 'Modo Motoca' && !r.gate && !r.painel && !r.robots && !r.cls && !r.lsIsolado, q + ': nada do laboratório e nenhuma temporada', r);
    ok(!errs.length, q + ': sem erro de página', errs.slice(0, 3));
    await p.close();
  }
  await b.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
