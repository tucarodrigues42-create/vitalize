// Coerência do estado: grupos, exames e "Check-up completo". Rodar: node tests/estado.test.js
'use strict';
const assert = require('assert');
const { DATA, createState, acoes, derivar, unidadeMaisPerto, buildMapsUrl, gaConfigurado, paramsWhatsApp } = require('../public/app.js');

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
    const r = rnd(8);
    if (r === 0) s = acoes.alternarExame(s, ids[rnd(ids.length)]);
    else if (r === 1) s = acoes.alternarGrupo(s, DATA.grupos[rnd(6)].id);
    else if (r === 2) s = acoes.alternarCheckup(s);
    else if (r === 3) s = acoes.selecionarUnidade(s, DATA.unidades[rnd(6)].id);
    else if (r === 4) s = acoes.alternarLista(s);
    else if (r === 5) s = acoes.escolherVizinha(s, DATA.cidadesVizinhas[rnd(DATA.cidadesVizinhas.length)].nome);
    else if (r === 6) s = acoes.localizacaoObtida(s, -9.4 - rnd(100) / 100, -36 - rnd(100) / 100);
    else s = acoes.buscarLocalizacao(s);
    confere(s);
  }
});

teste('estado anterior nunca é alterado (ações puras)', () => {
  const s0 = createState();
  acoes.alternarCheckup(s0);
  acoes.selecionarUnidade(s0, 'igaci');
  assert.deepStrictEqual(s0, createState());
});

// ---------- Unidade mais perto ----------

teste('cidades vizinhas: nomes únicos, apontam para unidades que existem e não repetem as 6 cidades', () => {
  const nomes = DATA.cidadesVizinhas.map((v) => v.nome);
  assert.strictEqual(new Set(nomes).size, nomes.length);
  for (const v of DATA.cidadesVizinhas) {
    assert.ok(DATA.unidades.some((u) => u.id === v.unidade), v.nome);
    assert.ok(!DATA.unidades.some((u) => u.cidade === v.nome), v.nome);
  }
});

teste('cidade vizinha escolhe a unidade do data.js e o painel diz de onde', () => {
  const s = acoes.escolherVizinha(createState(), 'Taquarana');
  const v = confere(s);
  assert.strictEqual(s.unidadeId, 'coite');
  assert.strictEqual(v.painelTitulo, 'Unidade mais perto de Taquarana');
  assert.strictEqual(v.vizinhaEscolhida, 'Taquarana');
  assert.strictEqual(acoes.escolherVizinha(s, 'Maceió'), s, 'cidade fora da lista não muda nada');
});

teste('localização no centro de cada cidade da rede escolhe a própria unidade', () => {
  for (const u of DATA.unidades) assert.strictEqual(unidadeMaisPerto(u.coordenadas.lat, u.coordenadas.lon).unidade.id, u.id);
});

teste('localização: buscando, obtida (perto e longe) e erro', () => {
  let s = acoes.buscarLocalizacao(createState());
  assert.ok(confere(s).buscando);
  // Palmeira dos Índios (IBGE): mais perto de Igaci
  s = acoes.localizacaoObtida(s, -9.40568, -36.6328);
  let v = confere(s);
  assert.strictEqual(s.unidadeId, 'igaci');
  assert.strictEqual(v.painelTitulo, 'Unidade mais perto de você');
  assert.strictEqual(v.avisoLocalizacao, '');
  // Maceió: longe (~80 km), mostra a mais perto com aviso
  s = acoes.localizacaoObtida(s, -9.66599, -35.735);
  v = confere(s);
  assert.ok(v.avisoLocalizacao.includes('longe'));
  s = acoes.localizacaoFalhou(acoes.buscarLocalizacao(s));
  assert.ok(confere(s).avisoLocalizacao.startsWith('Não deu'));
  assert.ok(s.unidadeId, 'falha não apaga a unidade já escolhida');
});

teste('tocar numa cidade depois da vizinha volta ao título "Sua unidade"', () => {
  const s = acoes.selecionarUnidade(acoes.escolherVizinha(createState(), 'Anadia'), 'igaci');
  const v = confere(s);
  assert.strictEqual(v.painelTitulo, 'Sua unidade');
  assert.strictEqual(v.vizinhaEscolhida, '');
});

teste('Como chegar: Google Maps com o endereço do data.js, sem placeholder', () => {
  for (const u of DATA.unidades) {
    const url = new URL(buildMapsUrl(u));
    assert.strictEqual(url.origin + url.pathname, 'https://www.google.com/maps/search/');
    const q = url.searchParams.get('query');
    assert.ok(q.includes(u.cidade + ' - AL'), u.id);
    assert.ok(!/[\[\]·]/.test(q), u.id);
  }
});

// ---------- GA4 e privacidade ----------

teste('com o ID placeholder o GA não é considerado configurado (nenhum script carrega)', () => {
  assert.strictEqual(gaConfigurado(), false);
});

teste('whatsapp_click leva só unidade, quantidade e origem, nunca nomes de exames', () => {
  const s = acoes.alternarCheckup(acoes.selecionarUnidade(createState(), 'igaci'));
  const p = paramsWhatsApp(s, 'barra');
  assert.deepStrictEqual(Object.keys(p).sort(), ['exam_count', 'origem', 'unit_id']);
  assert.deepStrictEqual(p, { unit_id: 'igaci', exam_count: 20, origem: 'barra' });
  const texto = JSON.stringify(p);
  for (const e of DATA.exames) assert.ok(!texto.includes(e.nome) && !texto.includes(e.id), e.id);
  assert.strictEqual(paramsWhatsApp(s, 'card').exam_count, 0, 'card manda mensagem genérica');
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : '\nTodos os testes de estado passaram.');
process.exitCode = falhas ? 1 : 0;
