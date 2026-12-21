// Confere o vercel.json contra o código (node tests/vercel.test.js, sem dependências).
// 1) Cada <script> inline do index.html e do 404.html tem o hash na CSP (senão o navegador bloqueia).
// 2) Os atalhos /<unidade> dos redirecionamentos batem com as unidades do data.js.
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var raiz = path.join(__dirname, '..');
var cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'vercel.json'), 'utf8'));
var DATA = require(path.join(raiz, 'public', 'data.js'));
var falhas = 0;
function ok(cond, msg) { if (!cond) { falhas++; console.error('FALHOU: ' + msg); } }

var csp = '';
cfg.headers.forEach(function (h) { h.headers.forEach(function (x) { if (x.key === 'Content-Security-Policy') csp = x.value; }); });
ok(csp, 'vercel.json sem Content-Security-Policy');
['index.html', '404.html'].forEach(function (arq) {
  var html = fs.readFileSync(path.join(raiz, 'public', arq), 'utf8');
  var re = /<script>([\s\S]*?)<\/script>/g, m;
  while ((m = re.exec(html))) {
    var hash = "'sha256-" + crypto.createHash('sha256').update(m[1]).digest('base64') + "'";
    ok(csp.indexOf(hash) !== -1, arq + ': script inline mudou; atualize o hash na CSP do vercel.json para ' + hash);
  }
});

var atalho = cfg.redirects.filter(function (r) { return r.destination.indexOf('?unidade=') !== -1; })[0];
ok(atalho, 'vercel.json sem o redirecionamento /<unidade>');
if (atalho) {
  var ids = (atalho.source.match(/\(([^)]*)\)/) || [])[1].split('|').sort().join(',');
  var esperado = DATA.unidades.map(function (u) { return u.id; }).sort().join(',');
  ok(ids === esperado, 'atalhos ' + ids + ' diferentes das unidades ' + esperado);
}

if (falhas) process.exit(1);
console.log('Todos os testes do vercel.json passaram.');
