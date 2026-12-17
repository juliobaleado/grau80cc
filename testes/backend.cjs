// Backend configurável (contrato G1, seção 6). Usa um par de chaves ECDSA P-256 gerado SÓ para este teste (a chave
// pública de teste é injetada no HTML servido; o index.html do disco segue com BACKEND_PUB = null, adormecido).
//   · adormecido: sem chave pública, nada é baixado nem aplicado;
//   · assinatura inválida, host fora da lista, curinga, URL com caminho/porta/usuário, http, chave estranha: recusado;
//   · seq menor ou igual: recusado; falhas não reduzem a seq guardada; reinstalação volta ao piso;
//   · vencido (na rede ou no cache), horizonte acima de 90 dias, cache acima de 72 h, relógio que volta: não aplica;
//   · aceito: aplica só na PRÓXIMA abertura, e o jogo passa a usar o host novo; sem arquivo, o padrão embutido.
// Sem rede: tudo respondido pelo teste. Uso: node testes/backend.cjs
const puppeteer = require(process.env.PUPPETEER || 'C:/web/figma-site/node_modules/puppeteer');
const fs = require('fs'), http = require('http'), path = require('path'), { webcrypto } = require('crypto');
const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let pass = 0, fail = 0; const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const PROD = 'https://heimruhhkkqtjbrwhcvr.supabase.co', RESERVADO = 'https://api-grau80cc.curtts.com.br', CHAVE = 'sb_publishable_TesteDeBackend_123';
const NOW = Date.parse('2026-12-22T12:00:00Z'), D = 24 * 3600e3;
(async () => {
  const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const outro = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
  const PUBJ = JSON.stringify({ kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y });
  const assinar = async (f, chave = kp.privateKey) => {
    const msg = new TextEncoder().encode(JSON.stringify([f.seq, f.backend, f.url, f.chave, f.valido_ate]));
    const sig = Buffer.from(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, msg)).toString('base64url');
    return { ...f, assinatura: sig };
  };
  const arq = (o = {}) => ({ seq: 2, backend: 'vps', url: RESERVADO, chave: CHAVE, valido_ate: new Date(NOW + 30 * D).toISOString(), ...o });
  const j = SRC.lastIndexOf('})();');
  const expoe = 'window.__b = { backendConferir, backendInicial, backendUrlOk, get SB() { return SB; }, BACKEND_HOSTS };\n';
  const HTML_ON = (SRC.slice(0, j) + expoe + SRC.slice(j)).replace('const BACKEND_PUB = null;', 'const BACKEND_PUB = ' + PUBJ + ';');
  const HTML_OFF = SRC.slice(0, j) + expoe + SRC.slice(j);
  if (!HTML_ON.includes(PUBJ)) throw new Error('não achei BACKEND_PUB = null no index.html');
  let html = HTML_ON;
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(8876);
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
  // servidor simulado: backendJson (objeto ou null), serverNow; o aparelho tem o relógio deviceNow
  async function abrir({ ctx, backendJson = null, serverNow = NOW, deviceNow = NOW, seed = null } = {}) {
    const c = ctx || await b.createBrowserContext();
    const p = await c.newPage(); const errs = [], hosts = []; p.on('pageerror', e => errs.push(e.message));
    await p.setRequestInterception(true);
    p.on('request', q => {
      const u = q.url(); if (u.startsWith('http://127.0.0.1') || u.startsWith('data:') || u.startsWith('blob:')) return q.continue();
      hosts.push(new URL(u).host + new URL(u).pathname);
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Date' };
      if (q.method() === 'OPTIONS') return q.respond({ status: 204, headers: cors, body: '' });
      const date = new Date(serverNow).toUTCString();
      if (u.includes('/backend.json')) return backendJson ? q.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(backendJson) }) : q.respond({ status: 404, headers: cors, body: '' });
      if (u.includes('/versao.json')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: '{"minimo":5,"atual":13,"teste":false}' });
      if (u.includes('/rest/v1/placar')) return q.respond({ status: 200, headers: { ...cors, date }, contentType: 'application/json', body: '[]' });
      q.respond({ status: 404, body: '' });
    });
    await p.evaluateOnNewDocument((deviceNow, seed) => {
      window.WebSocket = class { constructor(u) { (window.__ws = window.__ws || []).push(u); } send() {} close() {} };
      const real = Date.now, d = deviceNow - real.call(Date); Date.now = () => real.call(Date) + d;
      if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', 1); for (const [k, v] of Object.entries({ 'grau80-nasc': '1990', 'grau80-novidades': 'welcome-1', 'grau80-instrucoes': 'fechado', 'grau80-nome-pedido': '1', 'grau80-tutorial': '{"menuTutorialVersion":2,"gameplayTutorialVersion":1}' })) localStorage.setItem(k, v); if (seed) localStorage.setItem('grau80-backend', seed); }
    }, deviceNow, seed);
    await p.goto('http://127.0.0.1:8876/'); await wait(1500);
    return { p, errs, hosts, ctx: c };
  }
  const conferir = (p, j, sn = NOW) => p.evaluate((j, sn) => __b.backendConferir(j, sn).then(f => f ? f.seq : null), j, sn);

  console.log('— adormecido (index.html como está: BACKEND_PUB = null)');
  html = HTML_OFF;
  {
    const { p, hosts, errs } = await abrir({ backendJson: await assinar(arq()) });
    const r = await p.evaluate(() => ({ sb: __b.SB.url }));
    ok(r.sb === PROD + '/rest/v1/placar' && !hosts.some(h => h.includes('backend.json')), 'sem chave pública: padrão embutido e backend.json nem é baixado', { ...r, hosts });
    ok(await conferir(p, await assinar(arq())) === null, 'sem chave pública: nenhum arquivo é aceito, nem assinado');
    ok(!errs.length, 'sem erro de página', errs);
    await p.close();
  }
  html = HTML_ON;

  console.log('— lista fechada de hosts');
  {
    const { p } = await abrir({});
    const urls = await p.evaluate(() => [
      'https://heimruhhkkqtjbrwhcvr.supabase.co', 'https://api-grau80cc.curtts.com.br', 'https://api-grau80cc.curtts.com.br/',
      'http://api-grau80cc.curtts.com.br', 'https://outro-projeto.supabase.co', 'https://x.api-grau80cc.curtts.com.br', 'https://api-grau80cc.curtts.com.br.mal.com',
      'https://api-grau80cc.curtts.com.br:8443', 'https://u:s@api-grau80cc.curtts.com.br', 'https://api-grau80cc.curtts.com.br/rest', 'https://api-grau80cc.curtts.com.br?x=1',
      'https://*.supabase.co', 'https://projeto-ficticio-staging.supabase.co', 'javascript:alert(1)', ''].map(u => [u, __b.backendUrlOk(u)]));
    const aceitos = urls.filter(x => x[1]).map(x => x[0]);
    ok(aceitos.join() === [PROD, RESERVADO, RESERVADO + '/'].join(), 'só os dois hosts exatos, em https, sem caminho, porta, usuário, curinga, staging ou outro projeto', aceitos);
    await p.close();
  }

  console.log('— conferência do arquivo');
  {
    const { p } = await abrir({});
    const casos = [
      ['válido (seq 2, 30 dias)', await assinar(arq()), 2],
      ['assinado com outra chave', await assinar(arq(), outro.privateKey), null],
      ['assinatura de outro conteúdo (url trocada depois)', { ...(await assinar(arq())), url: PROD }, null],
      ['sem assinatura', arq(), null],
      ['host fora da lista', await assinar(arq({ url: 'https://outro-projeto.supabase.co' })), null],
      ['http em vez de https', await assinar(arq({ url: 'http://api-grau80cc.curtts.com.br' })), null],
      ['chave que não é publicável', await assinar(arq({ chave: 'sb_secret_abc' })), null],
      ['vencido', await assinar(arq({ valido_ate: new Date(NOW - 60e3).toISOString() })), null],
      ['horizonte acima de 90 dias', await assinar(arq({ valido_ate: new Date(NOW + 91 * D).toISOString() })), null],
      ['data inválida', await assinar(arq({ valido_ate: 'amanhã' })), null],
      ['seq abaixo do piso', await assinar(arq({ seq: 0 })), null]];
    for (const [nome, a, espera] of casos) ok(await conferir(p, a) === espera, nome + ': ' + (espera ? 'aceito' : 'recusado'));
    await p.close();
  }

  console.log('— aplicação na próxima abertura, seq, vencimento e cache');
  {
    const ctx = await b.createBrowserContext();
    let s = await abrir({ ctx, backendJson: await assinar(arq()) });
    let r = await s.p.evaluate(() => ({ sb: __b.SB.url, ls: JSON.parse(localStorage.getItem('grau80-backend') || 'null') }));
    ok(r.sb === PROD + '/rest/v1/placar' && r.ls && r.ls.seq === 2, 'arquivo válido guardado, mas a sessão atual continua no padrão', { sb: r.sb, seq: r.ls && r.ls.seq });
    await s.p.close();
    s = await abrir({ ctx, deviceNow: NOW + 3600e3 });
    r = await s.p.evaluate(() => ({ sb: __b.SB.url, ws: (window.__ws || [])[0] || '' }));
    ok(r.sb === RESERVADO + '/rest/v1/placar', 'próxima abertura: o jogo usa o host novo', r.sb);
    ok(s.hosts.some(h => h.startsWith('api-grau80cc.curtts.com.br/rest/v1/placar')) && !s.hosts.some(h => h.startsWith('heimruhhkkqtjbrwhcvr')), 'leituras do placar vão para o host novo, nenhuma para o padrão', s.hosts.filter(h => h.includes('rest')));
    await s.p.close();
    // seq igual ou menor não substitui; falha não reduz
    s = await abrir({ ctx, backendJson: await assinar(arq({ seq: 2, url: PROD })), deviceNow: NOW + 2 * 3600e3 });
    ok(await s.p.evaluate(() => JSON.parse(localStorage.getItem('grau80-backend')).cfg.url) === RESERVADO, 'seq igual: ignorado');
    ok(await conferir(s.p, await assinar(arq({ seq: 1, url: PROD }))) === null, 'seq menor (arquivo antigo reapresentado): recusado');
    await s.p.close();
    s = await abrir({ ctx, backendJson: await assinar(arq({ seq: 9, url: 'https://outro-projeto.supabase.co' })), deviceNow: NOW + 3 * 3600e3 });
    ok(await s.p.evaluate(() => JSON.parse(localStorage.getItem('grau80-backend')).seq) === 2, 'arquivo inválido com seq maior não muda a seq guardada');
    await s.p.close();
    // seq maior volta ao padrão (rollback planejado é um arquivo novo, não um arquivo velho)
    s = await abrir({ ctx, backendJson: await assinar(arq({ seq: 3, backend: 'cloud', url: PROD, chave: 'sb_publishable_WJcCRrGAeHAdwf34hX48Tg_NtuxUkX5' })), deviceNow: NOW + 4 * 3600e3 });
    await s.p.close();
    s = await abrir({ ctx, deviceNow: NOW + 5 * 3600e3 });
    ok(await s.p.evaluate(() => __b.SB.url) === PROD + '/rest/v1/placar', 'volta ao Cloud por um arquivo novo (seq 3), assinado', null);
    await s.p.close(); await ctx.close();
    // cache vencido, cache com mais de 72 h, relógio que volta
    const seed = (o = {}) => JSON.stringify({ seq: 2, cfg: arq(o), lido: NOW, dif: 0 });
    for (const [nome, dev, sd, espera] of [
      ['cache lido há 10 h', NOW + 10 * 3600e3, seed(), RESERVADO], ['cache lido há 73 h (sem hora confiável)', NOW + 73 * 3600e3, seed(), PROD],
      ['cache vencido (valido_ate passou)', NOW + 2 * 3600e3, seed({ valido_ate: new Date(NOW + 3600e3).toISOString() }), PROD],
      ['relógio do aparelho voltou para antes da leitura', NOW - 3600e3, seed(), PROD]]) {
      const o = await abrir({ seed: sd, deviceNow: dev });
      ok(await o.p.evaluate(() => __b.SB.url) === espera + '/rest/v1/placar', nome + ': ' + (espera === PROD ? 'padrão embutido' : 'aplica'));
      await o.p.close();
    }
    // reinstalação (armazenamento apagado): volta ao piso; um arquivo antigo ainda válido pode voltar, mas só dentro do prazo
    const re = await abrir({});
    ok(await conferir(re.p, await assinar(arq({ seq: 2 }))) === 2 && await conferir(re.p, await assinar(arq({ seq: 2, valido_ate: new Date(NOW - 1).toISOString() }))) === null,
      'reinstalação: piso de seq volta a BACKEND_SEQ_MIN; o vencimento limita a reapresentação de arquivo antigo');
    await re.p.close();
    // cache adulterado à mão para um host fora da lista
    const ad = await abrir({ seed: JSON.stringify({ seq: 5, cfg: arq({ seq: 5, url: 'https://evil.example.com' }), lido: NOW, dif: 0 }) });
    ok(await ad.p.evaluate(() => __b.SB.url) === PROD + '/rest/v1/placar', 'cache adulterado para host fora da lista: ignorado na abertura');
    await ad.p.close();
  }
  await b.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
