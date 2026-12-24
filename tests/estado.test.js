// Coerência do estado: grupos, exames e "Check-up completo". Rodar: node tests/estado.test.js
'use strict';
const assert = require('assert');
const { DATA, createState, acoes, derivar, unidadeMaisPerto, buildMapsUrl, gaConfigurado, paramsWhatsApp, servicos, buildMensagem, buildCardMessage, buildWhatsAppUrl } = require('../public/app.js');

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
    else if (r === 4) s = acoes.escolherServico(s, servicos()[rnd(10)].chave);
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
  const p = paramsWhatsApp('igaci', acoes.escolherServico(s, 'esp:Psicologia'), 'barra');
  assert.deepStrictEqual(p, { unit_id: 'igaci', exam_count: 20, origem: 'barra' });
  assert.deepStrictEqual(paramsWhatsApp('coite', s, 'card'), { unit_id: 'coite', exam_count: 20, origem: 'card' });
  const texto = JSON.stringify(p);
  for (const e of DATA.exames) assert.ok(!texto.includes(e.nome) && !texto.includes(e.id), e.id);
});

// ---------- Ajuda antes do contato ----------

teste('"Não sabe qual exame?": mensagem com a cidade, link da unidade e sem unidade vai para a seleção', () => {
  const app = require('../public/app.js');
  for (const u of DATA.unidades) {
    const m = app.buildDuvidaMessage(u);
    assert.ok(m.includes(u.cidade) && /Não sei quais exames/.test(m), u.id);
  }
  assert.strictEqual(app.derivar(createState()).hrefDuvida, '#unidade');
  const s = acoes.selecionarUnidade(createState(), 'coite');
  const href = app.derivar(s).hrefDuvida;
  assert.ok(href.startsWith('https://api.whatsapp.com/send?phone=5582988057620&text='), href);
  assert.ok(decodeURIComponent(href.split('text=')[1]).includes('Coité do Nóia'));
});

teste('preparo: aparece só com exames marcados e, sem instrução no data.js, mostra a pendência uma vez', () => {
  const { preparoDe } = require('../public/app.js');
  assert.strictEqual(preparoDe([]).mostrar, false);
  const p = preparoDe(['hemograma', 'ferritina']);
  assert.strictEqual(p.mostrar, true);
  assert.strictEqual(p.itens.length, 0);
  // Com mostrarPendencias false (padrão), o visitante vê o texto sem colchetes; com true, vê a pendência.
  assert.ok(p.padrao && !/\[/.test(p.padrao), p.padrao);
  DATA.config.mostrarPendencias = true;
  assert.ok(/^\[.*A CONFIRMAR.*\]$/.test(preparoDe(['hemograma']).padrao));
  DATA.config.mostrarPendencias = false;
});

teste('o pedido soma tudo: exames, check-up, consulta, coleta e pedido médico vão na mesma mensagem', () => {
  let s = acoes.alternarCheckup(acoes.alternarCheckupDe(acoes.selecionarUnidade(createState(), 'igaci'), 'kids'));
  s = acoes.alternarPedido(acoes.alternarColeta(acoes.escolherServico(s, 'esp:Pediatria')));
  const v = confere(s);
  const m = decodeURIComponent(v.hrefBarra.split('text=')[1]);
  for (const t of ['- Kids (criança)', 'os 20 exames', '*Consulta*\n- Pediatria', '*Coleta em casa*', '*Pedido médico*']) assert.ok(m.includes(t), t);
  assert.strictEqual(v.itens.length, 5);
  for (const i of v.itens) s = acoes.tirarItem(s, i.tipo, i.id);
  assert.strictEqual(confere(s).temPedido, false);
});

teste('card da unidade leva o que está marcado, com a cidade do card; sem nada marcado, mensagem genérica', () => {
  let s = acoes.selecionarUnidade(createState(), 'igaci');
  DATA.unidades.forEach((u, i) => assert.strictEqual(derivar(s).hrefCards[i], buildWhatsAppUrl(u, buildCardMessage(u))));
  s = acoes.alternarExame(s, 'ferritina');
  DATA.unidades.forEach((u, i) => assert.strictEqual(derivar(s).hrefCards[i], buildWhatsAppUrl(u, buildMensagem(u, s))));
});

teste('quem chega com a unidade vê o topo direto; trocar cidade volta à lista sem perder a unidade', () => {
  const s = acoes.unidadeInicial(createState(), 'coite');
  assert.strictEqual(derivar(s).direto, true);
  const t = acoes.trocarCidade(s);
  assert.strictEqual(derivar(t).direto, false);
  assert.strictEqual(t.unidadeId, 'coite');
});

console.log(falhas ? `\n${falhas} teste(s) falharam.` : '\nTodos os testes de estado passaram.');
process.exitCode = falhas ? 1 : 0;
