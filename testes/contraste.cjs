// Auditoria de contraste dos controles e textos dos menus (WCAG 2.x: 4,5:1 texto normal; 3:1 texto grande).
// Simula o tema escuro do Android (prefers-color-scheme: dark), em que a lista aberta de um <select> usa fundo escuro.
// Uso: node testes/contraste.cjs [url]   (padrão: o index.html desta cópia servido localmente; ?natal liga o laboratório)
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(8831);
const URLS = process.argv[2] ? [process.argv[2]] : ['http://127.0.0.1:8831/', 'http://127.0.0.1:8831/?natal'];
const wait = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok    ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };

// roda dentro da página: devolve os textos visíveis com contraste abaixo do mínimo
const AUDIT = () => {
  const rgb = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const a = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const SCENE = [14, 24, 30, 1]; // fundo médio da cena da rua atrás dos menus (noite)
  // fundo efetivo: empilha as cores de fundo até achar uma opaca; se houver gradiente no caminho, devolve cada cor dele (pior caso)
  const bgsOf = el => { const st = []; let grad = null; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); const c = rgb(cs.backgroundColor); if (c && c[3] > 0) st.push(c); if (c && c[3] >= 1) break; if (/gradient/.test(cs.backgroundImage)) { grad = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(rgb); if (grad.length && grad.every(g => g[3] >= 1)) break; } } const base = grad && grad.length ? grad.map(g => over(g, SCENE)) : [SCENE]; return base.map(b0 => { let b = b0; for (let i = st.length - 1; i >= 0; i--) b = over(st[i], b); return b; }); };
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const out = [];
  const opac = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  for (const el of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'CANVAS', 'svg', 'OPTION'].includes(el.tagName)) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(el.tagName);
    if (!own || !vis(el)) continue;
    if (el.disabled || el.closest('[aria-disabled="true"]')) continue; // controle desabilitado: isento pela WCAG
    const s = getComputedStyle(el); let fg = rgb(s.color); if (!fg) continue;
    const px = parseFloat(s.fontSize), bold = +s.fontWeight >= 700, big = px >= 24 || (bold && px >= 18.66);
    const o = opac(el), r = Math.min(...bgsOf(el).map(bg => ratio(over([fg[0], fg[1], fg[2], fg[3] * o], bg), bg))), min = big ? 3 : 4.5;
    if (r < min) out.push({ el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''), txt: (el.value || el.textContent || el.placeholder || '').trim().slice(0, 30), r: +r.toFixed(2), min });
  }
  // listas de <select>: no tema escuro do Android a lista abre com fundo escuro (#202124) se a opção não tiver fundo próprio
  for (const sel of document.querySelectorAll('select')) for (const o of sel.options) {
    const s = getComputedStyle(o), fg = rgb(s.color), b = rgb(s.backgroundColor);
    const bg = b && b[3] > 0 ? over(b, [32, 33, 36, 1]) : [32, 33, 36, 1];
    const r = ratio(over(fg, bg), bg); if (r < 4.5) { out.push({ el: 'option de select#' + sel.id, txt: o.textContent.trim().slice(0, 20), r: +r.toFixed(2), min: 4.5 }); break; }
  }
  return out;
};

(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  for (const url of URLS) {
    console.log('— ' + url);
    const p = await (await b.createBrowserContext()).newPage();
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await p.setViewport({ width: 915, height: 412, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await p.goto(url, { waitUntil: 'load' }); await wait(800);
    await p.evaluate(() => { const g = document.getElementById('natalGate'); if (g) g.remove(); });
    const telas = [];
    telas.push(['idade (primeira vez)', await p.evaluate(AUDIT)]);
    await p.evaluate(() => { try { localStorage.setItem('grau80-nasc', '1990'); localStorage.setItem('grau80-nome', 'Teste'); localStorage.setItem('grau80-instrucoes', 'fechado'); localStorage.setItem('grau80-tutorial', '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}'); localStorage.setItem('grau80-nome-pedido', '1'); localStorage.setItem('grau80-novidades', 'welcome-9'); } catch (e) {} });
    await p.reload({ waitUntil: 'load' }); await wait(900);
    await p.evaluate(() => { const g = document.getElementById('natalGate'); if (g) g.remove(); document.querySelectorAll('.pixm').forEach(m => { if (!m.hidden && /novidad|news/i.test(m.id)) m.hidden = true; }); });
    telas.push(['lobby · jogar', await p.evaluate(AUDIT)]);
    const clica = async sel => p.evaluate(s => { const e = document.querySelector(s); if (e) { e.click(); return true; } return false; }, sel);
    const aberto = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); }, sel);
    for (const [nome, sel, fecha, painel] of [['garagem', '#navGarage', '#navPlay', '#pGarage'], ['conquistas', '#goAch', '#achClose', '#achModal'], ['configurações', '#setBtn', '#setClose', '#setModal'], ['ajuda', '#helpBtn', '#helpClose', '#helpModal'], ['feedback', '#fbBtn', null, '.fbcard']]) {
      if (!(await clica(sel)) || !(await aberto(painel))) { console.log('  info  tela não aberta (escondida nesta versão?): ' + nome); if (fecha) await clica(fecha); continue; }
      await wait(500); telas.push([nome, await p.evaluate(AUDIT)]);
      if (process.env.FOTOS) await p.screenshot({ path: path.join(process.env.FOTOS, (url.includes('natal') ? 'natal-' : 'base-') + nome.replace(/\W+/g, '') + '.png') });
      if (fecha) await clica(fecha); else await p.keyboard.press('Escape'); await wait(300);
    }
    for (const [nome, ruins] of telas) ok(!ruins.length, `${nome}: contraste mínimo em todos os textos e controles`, ruins.slice(0, 6));
    await p.close();
  }
  console.log(`\n${pass} ok, ${fail} falha(s)`);
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO', e); srv.close(); process.exit(2); });
