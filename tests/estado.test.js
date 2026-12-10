// Coerência do estado: grupos, exames e "Check-up completo". Rodar: node tests/estado.test.js
'use strict';
const assert = require('assert');
const { DATA, createState, acoes, derivar } = require('../public/app.js');

let falhas = 0;
function teste(nome, fn) {
  try { fn(); console.log('ok   ' + nome); } catch (e) { falhas++; console.error('FALHOU ' + nome + '\n  ' + e.message); }
}

// Invariantes que a tela depende: valem depois de QUALQUER sequência de ações.
function confere(s) {
  const v = derivar(s);
  assert.strictEqual(v.totalMarcados, s.exames.length);
  assert.strictEqual(new Set(s.exames).size, s.exames.length, 'sem repetição');
  assert.strictEqual(v.grupos.reduce((a, g) => a + g.marcados, 0), s.exames.length, 'soma dos grupos = total');
  assert.strictEqual(v.checkupCompleto, s.exames.length === 20);
  for (const g of v.grupos) assert.strictEqual(g.completo, g.marcados === g.total);
  if (!s.unidadeId) assert.strictEqual(v.hrefBarra, '#unidade', 'sem unidade não há link de WhatsApp');
  else assert.ok(/^https:\/\//.test(v.hrefBarra));
  return v;
}

teste('estado inicial: nada marcado, sem unidade, barra aponta para a seleção', () => {
  const v = confere(createState());
  assert.strictEqual(v.totalMarcados, 0);
  assert.strictEqual(v.hrefBarra, '#unidade');
});

teste('grupo marca tudo, depois desmarca tudo', () => {
  let s = acoes.alternarGrupo(createState(), 'hormonios');
  assert.strictEqual(confere(s).grupos.find((g) => g.id === 'hormonios').marcados, 7);
  s = acoes.alternarGrupo(s, 'hormonios');
  assert.strictEqual(confere(s).totalMarcados, 0);
});

teste('grupo parcialmente marcado: um toque completa o grupo', () => {
  let s = acoes.alternarExame(createState(), 'fsh');
  assert.strictEqual(confere(s).grupos.find((g) => g.id === 'hormonios').marcados, 1);
  s = acoes.alternarGrupo(s, 'hormonios');
  assert.strictEqual(confere(s).grupos.find((g) => g.id === 'hormonios').marcados, 7);
});

teste('check-up marca os 20 e todos os grupos ficam completos; segundo toque limpa', () => {
  let s = acoes.alternarCheckup(createState());
  const v = confere(s);
  assert.ok(v.checkupCompleto && v.grupos.every((g) => g.completo));
  s = acoes.alternarCheckup(s);
  assert.strictEqual(confere(s).totalMarcados, 0);
});

teste('check-up completo e desmarca 1 exame: check-up e grupo deixam de estar completos', () => {
  let s = acoes.alternarExame(acoes.alternarCheckup(createState()), 'ferritina');
  const v = confere(s);
  assert.strictEqual(v.totalMarcados, 19);
  assert.ok(!v.checkupCompleto);
  assert.ok(!v.grupos.find((g) => g.id === 'vitaminas').completo);
});

teste('marcar os 6 grupos um a um equivale ao check-up completo', () => {
  let s = createState();
  for (const g of DATA.grupos) s = acoes.alternarGrupo(s, g.id);
  assert.ok(confere(s).checkupCompleto);
});

teste('unidade: só ids válidos, uma por vez, e a barra passa a ter link', () => {
  let s = acoes.selecionarUnidade(createState(), 'igaci');
  assert.ok(confere(s).hrefBarra.includes('5582988057848'));
  s = acoes.selecionarUnidade(s, 'nao-existe');
  assert.strictEqual(s.unidadeId, 'igaci');
  s = acoes.selecionarUnidade(s, 'coite');
  assert.strictEqual(s.unidadeId, 'coite');
});

teste('1000 ações aleatórias mantêm tudo coerente', () => {
  let s = createState();
  const ids = DATA.exames.map((e) => e.id);
  let seed = 42;
  const rnd = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
  for (let i = 0; i < 1000; i++) {
    const r = rnd(5);
    if (r === 0) s = acoes.alternarExame(s, ids[rnd(ids.length)]);
    else if (r === 1) s = acoes.alternarGrupo(s, DATA.grupos[rnd(6)].id);
    else if (r === 2) s = acoes.alternarCheckup(s);
    else if (r === 3) s = acoes.selecionarUnidade(s, DATA.unidades[rnd(6)].id);
    else s = acoes.alternarLista(s);
    confere(s);
  }
});

teste('estado anterior nunca é alterado (ações puras)', () => {
  const s0 = createState();
  acoes.alternarCheckup(s0);
  acoes.selecionarUnidade(s0, 'igaci');
  assert.deepStrictEqual(s0, createState());
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : '\nTodos os testes de estado passaram.');
process.exitCode = falhas ? 1 : 0;
