// Laboratório de Natal: servidor local SÓ para a rede de casa (computador e celular no mesmo Wi-Fi).
// Não publica nada na internet: sem túnel, sem redirecionamento de porta. Recusa quem não for da rede local.
// Serve só o necessário (index.html, img/, natal/); o resto da pasta (git, testes, play-store…) fica de fora.
// Iniciar:  node natal/servir.cjs        (dentro de C:\web\curtts\grau80cc-natal)
// Encerrar: Ctrl+C na janela do terminal
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..'), PORTA = +process.env.PORTA || 8780;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PERMITIDO = p => p === '/index.html' || p.startsWith('/img/') || p.startsWith('/natal/');
const LOCAL = ip => /^(::1|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|fe80:)/.test(ip.replace(/^::ffff:/, ''));
http.createServer((q, r) => {
  const ip = q.socket.remoteAddress || '';
  if (!LOCAL(ip)) { r.writeHead(403); return r.end('so rede local'); }
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/') { r.writeHead(302, { location: '/natal/' }); return r.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT) || !PERMITIDO(p) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end('nao encontrado'); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' });
  fs.createReadStream(f).pipe(r);
}).listen(PORTA, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal && LOCAL(i.address)).map(i => i.address);
  console.log('Laboratório de Natal no ar (só rede local).');
  console.log('  Computador: http://localhost:' + PORTA + '/natal/');
  for (const ip of ips) console.log('  Celular no mesmo Wi-Fi: http://' + ip + ':' + PORTA + '/natal/');
  console.log('Para encerrar: Ctrl+C');
});
