// Confere que a versão está igual em todo lugar antes de gerar ou enviar uma build (sem rede, sem navegador):
//   * APP_BUILD do index.html = versionCode do app/android/app/build.gradle;
//   * versionName do build.gradle no formato N.N ou N.N.N;
//   * versao.json: "atual" = APP_BUILD, "minimo" <= APP_BUILD (senão a própria versão pediria atualização) e o
//     estado do brinde de testador ("teste") é mostrado, pra não ir pra produção ligado sem querer;
//   * app/www/index.html idêntico ao index.html e app/www/img/ com os mesmos arquivos de img/;
//   * se receber AABs/APKs: versionName no manifesto, index.html empacotado idêntico e APP_BUILD certo.
// A pasta app/ fica fora do git: sem ela, as conferências do Android viram aviso (não passam em silêncio).
// Três alvos, sem misturar resultados:
//   (padrão) CANDIDATA: confere a build candidata contra a configuração local de homologação (homologacao/versao.json),
//            que é o versao.json que a candidata vai precisar quando for publicada. O público não é lido.
//   PUBLICO=1: confere só o estado PÚBLICO atual (versao.json do repositório, servido no GitHub Pages): coerente e nunca
//            anunciando versão acima da candidata. Não exige que já anuncie a candidata.
//   PUBLICACAO=1: portão de publicação (G8): o versao.json do repositório tem que ser exatamente o da homologação.
// APP_DIR aponta o projeto nativo (padrão: app/ desta cópia).
// Uso: node testes/versao.cjs [build.aab|build.apk ...]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0, warn = 0;
const ok = (c, n, x) => { c ? pass++ : fail++; console.log((c ? '  ok    ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const aviso = (n, x) => { warn++; console.log('  AVISO ' + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const html = fs.readFileSync(path.join(ROOT, 'index.html'));
const mB = /const APP_BUILD = (\d+);/.exec(html.toString('utf8'));
ok(!!mB, 'index.html declara APP_BUILD');
const BUILD = mB ? +mB[1] : NaN;

const lerJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const pub = lerJson('versao.json'), homo = lerJson('homologacao/versao.json');
function conferirTemporada(t, onde) {
  if (t === undefined) return console.log('  info  ' + onde + ': sem bloco "temporada"');
  const ini = Date.parse(t.inicio), fim = Date.parse(t.fim);
  ok(t && t.id === 'natal26' && isFinite(ini) && isFinite(fim) && ini < fim && typeof t.ativo === 'boolean', onde + ': bloco "temporada" válido (id, início antes do fim, ativo booleano)', t);
}
if (process.env.PUBLICO === '1') {
  console.log('— estado público (versao.json do repositório = GitHub Pages)');
  ok(Number.isInteger(pub.atual) && Number.isInteger(pub.minimo) && pub.minimo <= pub.atual, 'público coerente: "minimo" <= "atual"', pub);
  ok(pub.atual <= BUILD, 'público nunca anuncia versão acima da candidata', { atual: pub.atual, candidata: BUILD });
  ok(pub.recomendado === undefined || pub.recomendado <= pub.atual, 'público: "recomendado" ausente ou <= "atual"', pub.recomendado);
  ok(pub.teste !== true, 'público: brinde de testador desligado', pub.teste);
  conferirTemporada(pub.temporada, 'público');
  console.log('  info  público anuncia a ' + pub.atual + '; candidata é a ' + BUILD + (pub.atual < BUILD ? ' (ainda não anunciada: atualização do versao.json depende do G8/G9)' : ''));
} else {
  console.log('— versao.json da homologação (configuração que a candidata vai precisar)');
  const v = homo;
  ok(v.atual === BUILD, '"atual" = APP_BUILD', { atual: v.atual, APP_BUILD: BUILD });
  ok(Number.isInteger(v.minimo) && v.minimo <= BUILD, '"minimo" <= APP_BUILD (a versão nova não pede atualização de si mesma)', v.minimo);
  ok(v.minimo === pub.minimo, '"minimo" igual ao público (não eleva o mínimo)', { homologacao: v.minimo, publico: pub.minimo });
  ok(Number.isInteger(v.recomendado) && v.recomendado <= BUILD, '"recomendado" <= APP_BUILD (a candidata não avisa sobre si mesma)', v.recomendado);
  ok(v.teste !== true, 'brinde de testador desligado', v.teste);
  conferirTemporada(v.temporada, 'homologação');
  if (process.env.PUBLICACAO === '1') ok(JSON.stringify(pub) === JSON.stringify(v), 'PUBLICAÇÃO: versao.json do repositório idêntico ao da homologação', { pub, homologacao: v });
}

console.log('— Android (app/)');
const APP = process.env.APP_DIR || path.join(ROOT, 'app');
const gradle = path.join(APP, 'android', 'app', 'build.gradle');
if (process.env.PUBLICO === '1') console.log('  info  alvo público: projeto nativo não conferido');
else if (!fs.existsSync(gradle)) aviso('app/android não existe nesta cópia: versionCode e app/www não conferidos');
else {
  const g = fs.readFileSync(gradle, 'utf8');
  const code = +(/versionCode\s+(\d+)/.exec(g) || [])[1], name = (/versionName\s+"([^"]+)"/.exec(g) || [])[1];
  ok(code === BUILD, 'versionCode do build.gradle = APP_BUILD', { versionCode: code, APP_BUILD: BUILD });
  ok(/^\d+\.\d+(\.\d+)?$/.test(name || ''), 'versionName no formato N.N[.N]', name);
  const www = path.join(APP, 'www');
  ok(fs.existsSync(path.join(www, 'index.html')) && sha(fs.readFileSync(path.join(www, 'index.html'))) === sha(html), 'app/www/index.html idêntico ao index.html');
  const imgs = fs.readdirSync(path.join(ROOT, 'img'));
  const falta = imgs.filter(f => !fs.existsSync(path.join(www, 'img', f)) || sha(fs.readFileSync(path.join(www, 'img', f))) !== sha(fs.readFileSync(path.join(ROOT, 'img', f))));
  ok(falta.length === 0, 'app/www/img/ com os mesmos arquivos de img/', falta);
}

// leitor de zip mínimo (diretório central), só pra ler arquivos de dentro do AAB/APK
function unzip(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip inválido');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const out = new Map();
  for (let i = 0; i < n; i++) {
    const meth = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + fl);
    out.set(name, () => { const lf = buf.readUInt16LE(off + 26), lx = buf.readUInt16LE(off + 28); const d = buf.subarray(off + 30 + lf + lx, off + 30 + lf + lx + csize); return meth === 0 ? d : zlib.inflateRawSync(d); });
    p += 46 + fl + xl + cl;
  }
  return out;
}
for (const f of process.argv.slice(2)) {
  console.log('— ' + path.basename(f));
  const z = unzip(fs.readFileSync(f));
  const idx = [...z.keys()].find(k => k.endsWith('assets/public/index.html'));
  ok(!!idx, 'tem assets/public/index.html');
  if (idx) {
    const b = z.get(idx)();
    ok(sha(b) === sha(html), 'index.html empacotado idêntico ao index.html', sha(b).slice(0, 16));
    ok(new RegExp('const APP_BUILD = ' + BUILD + ';').test(b.toString('utf8')), 'APP_BUILD empacotado = ' + BUILD);
  }
  const imgs = fs.readdirSync(path.join(ROOT, 'img'));
  ok(imgs.every(i => [...z.keys()].some(k => k.endsWith('assets/public/img/' + i))), 'img/ inteira empacotada');
  // AAB: manifesto em protobuf; APK: XML binário (UTF-16). Procura o versionName nos dois formatos.
  const man = [...z.keys()].find(k => /(^|\/)AndroidManifest\.xml$/.test(k) && !k.includes('assets'));
  if (man && fs.existsSync(gradle)) {
    const name = (/versionName\s+"([^"]+)"/.exec(fs.readFileSync(gradle, 'utf8')) || [])[1];
    const mb = z.get(man)();
    ok(mb.includes(Buffer.from(name, 'utf8')) || mb.includes(Buffer.from(name, 'utf16le')), 'versionName "' + name + '" no manifesto');
  }
}
console.log(`\n${pass} ok, ${fail} falha(s)${warn ? ', ' + warn + ' aviso(s)' : ''}`); process.exit(fail ? 1 : 0);
