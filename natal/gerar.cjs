// Gera natal/index.html (o laboratório servido em …/grau80cc/natal/) a partir do index.html da branch natal.
// Só três mudanças: <base href="../"> pra achar img/ e o resto na pasta de cima, noindex escrito no HTML e sem manifest.
// O próprio index.html liga o Natal por estar em /natal/. Uso: node natal/gerar.cjs   (confere: node natal/gerar.cjs --conferir)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const head = '<head>\n<!-- GERADO por natal/gerar.cjs a partir do index.html da branch natal. Não editar à mão. -->\n<base href="../">\n<meta name="robots" content="noindex,nofollow">';
if (!/^<!DOCTYPE html>\s*<html[^>]*>\s*<head>/i.test(src)) throw new Error('index.html não começa com doctype, html e head');
let out = src.replace('<head>', head).replace(/<link rel="manifest"[^>]*>\n?/, ''); // replace com texto troca só o primeiro
const dst = path.join(__dirname, 'index.html');
if (process.argv.includes('--conferir')) {
  const cur = fs.existsSync(dst) ? fs.readFileSync(dst, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== out) { console.error('natal/index.html desatualizado: rode node natal/gerar.cjs'); process.exit(1); }
  console.log('natal/index.html em dia'); process.exit(0);
}
fs.writeFileSync(dst, out);
console.log('natal/index.html gerado (' + out.length + ' bytes)');
