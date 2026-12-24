/*
 * Vitalize — lógica do site.
 * Só a parte pura, sem DOM: estado, unidade mais perto, mensagem e URLs. Roda também no Node (testes).
 * A tela é montada em site.js.
 */
(function (root) {
  'use strict';

  var DATA = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.VITALIZE;

  // Acima desta distância (km, em linha reta) avisamos que a pessoa está longe das unidades.
  var LIMITE_LONGE_KM = 60;

  // ---------- Consultas ao data.js ----------

  function todosIds() {
    return DATA.exames.map(function (e) { return e.id; });
  }

  // Mantém os exames sempre na ordem do data.js, sem repetição nem ids desconhecidos.
  function normalizarExames(ids) {
    return todosIds().filter(function (id) { return ids.indexOf(id) !== -1; });
  }

  function achar(lista, campo, valor) {
    for (var i = 0; i < lista.length; i++) if (lista[i][campo] === valor) return lista[i];
    return null;
  }

  function getUnidade(id) { return achar(DATA.unidades, 'id', id); }
  function getGrupo(id) { return achar(DATA.grupos, 'id', id); }
  function getVizinha(nome) { return achar(DATA.cidadesVizinhas, 'nome', nome); }

  // ---------- Unidade mais perto ----------

  function distanciaKm(lat1, lon1, lat2, lon2) {
    var r = Math.PI / 180;
    var a = Math.sin(((lat2 - lat1) * r) / 2);
    var b = Math.sin(((lon2 - lon1) * r) / 2);
    var h = a * a + Math.cos(lat1 * r) * Math.cos(lat2 * r) * b * b;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }

  function unidadeMaisPerto(lat, lon) {
    var melhor = null;
    DATA.unidades.forEach(function (u) {
      var km = distanciaKm(lat, lon, u.coordenadas.lat, u.coordenadas.lon);
      if (!melhor || km < melhor.km) melhor = { unidade: u, km: km };
    });
    return melhor;
  }

  // ---------- Estado: única fonte da verdade ----------
  // origem: como a unidade foi escolhida -> null | {tipo:'cidade'} | {tipo:'vizinha', nome} | {tipo:'gps', longe}
  // direto: a pessoa já chegou com a unidade (link da bio ou última visita); o topo não pergunta a cidade.
  // localizacao: 'parado' | 'buscando' | 'erro'

  // O pedido é uma soma: exames, check-ups, um serviço da clínica, coleta em casa e pedido médico. Marcar um nunca apaga o outro.

  function createState() {
    return { unidadeId: null, origem: null, localizacao: 'parado', exames: [], checkups: [], servico: null, coleta: false, pedido: false, direto: false };
  }

  function com(s, mudancas) { return Object.assign({}, s, mudancas); }

  // Ações: recebem um estado e devolvem um NOVO estado (nada é alterado no lugar).
  var acoes = {
    // Unidade que já vem escolhida: pelo link da bio (?unidade=) ou guardada da última visita.
    unidadeInicial: function (s, id, tipo) {
      if (!getUnidade(id)) return s;
      return com(s, { unidadeId: id, origem: { tipo: tipo || 'cidade' }, localizacao: 'parado', direto: true });
    },
    // Quem chegou com a unidade escolhida pediu para ver as cidades de novo.
    trocarCidade: function (s) { return com(s, { direto: false }); },
    alternarPedido: function (s) { return com(s, { pedido: !s.pedido }); },
    alternarColeta: function (s) { return com(s, { coleta: !s.coleta }); },
    // Um serviço da clínica por vez (especialidade ou exame). Tocar de novo desmarca.
    escolherServico: function (s, chave) {
      if (!servicoDe(chave)) return s;
      return com(s, { servico: s.servico === chave ? null : chave });
    },
    selecionarUnidade: function (s, id) {
      if (!getUnidade(id)) return s;
      return com(s, { unidadeId: id, origem: { tipo: 'cidade' }, localizacao: 'parado' });
    },
    escolherVizinha: function (s, nome) {
      var v = getVizinha(nome);
      if (!v || !getUnidade(v.unidade)) return s;
      return com(s, { unidadeId: v.unidade, origem: { tipo: 'vizinha', nome: v.nome }, localizacao: 'parado' });
    },
    buscarLocalizacao: function (s) {
      return com(s, { localizacao: 'buscando' });
    },
    localizacaoObtida: function (s, lat, lon) {
      var p = unidadeMaisPerto(lat, lon);
      return com(s, { unidadeId: p.unidade.id, origem: { tipo: 'gps', longe: p.km > LIMITE_LONGE_KM }, localizacao: 'parado' });
    },
    localizacaoFalhou: function (s) {
      return com(s, { localizacao: 'erro' });
    },
    alternarExame: function (s, id) {
      var lista = s.exames.indexOf(id) !== -1 ? s.exames.filter(function (x) { return x !== id; }) : s.exames.concat(id);
      return com(s, { exames: normalizarExames(lista) });
    },
    // Grupo todo marcado -> desmarca o grupo; senão -> marca o grupo inteiro.
    alternarGrupo: function (s, id) {
      var g = getGrupo(id);
      if (!g) return s;
      var completo = g.exames.every(function (x) { return s.exames.indexOf(x) !== -1; });
      var lista = completo ? s.exames.filter(function (x) { return g.exames.indexOf(x) === -1; }) : s.exames.concat(g.exames);
      return com(s, { exames: normalizarExames(lista) });
    },
    // Check-ups em destaque (homem, mulher, kids, idoso): liga e desliga, pode mais de um.
    // Somam com exames avulsos e com os 20: marcar um nunca apaga o outro.
    alternarCheckupDe: function (s, id) {
      if (!achar(DATA.checkups, 'id', id)) return s;
      var ligar = s.checkups.indexOf(id) === -1;
      var lista = DATA.checkups.map(function (c) { return c.id; }).filter(function (x) {
        return x === id ? ligar : s.checkups.indexOf(x) !== -1;
      });
      return com(s, { checkups: lista });
    },
    // Tirar uma linha do resumo "Confira seu pedido" (as linhas vêm de itensPedido).
    tirarItem: function (s, tipo, id) {
      if (tipo === 'checkup') return com(s, { checkups: s.checkups.filter(function (x) { return x !== id; }) });
      if (tipo === 'exame') return com(s, { exames: s.exames.filter(function (x) { return x !== id; }) });
      if (tipo === 'todos') return com(s, { exames: [] });
      if (tipo === 'servico') return com(s, { servico: null });
      if (tipo === 'coleta') return com(s, { coleta: false });
      if (tipo === 'pedido') return com(s, { pedido: false });
      return s;
    },
    // Os 20 marcados -> desmarca os 20; senão -> marca os 20. Os check-ups por pessoa ficam como estão.
    alternarCheckup: function (s) {
      return com(s, { exames: s.exames.length === DATA.exames.length ? [] : todosIds() });
    },
  };

  // Serviços da clínica: "esp:Pediatria" (especialidade) ou "exame:Eletrocardiograma" (exame na clínica).
  function servicos() {
    var T = DATA.textos;
    return T.especialidades.map(function (n) { return { chave: 'esp:' + n, tipo: 'esp', nome: n }; })
      .concat(T.examesClinica.map(function (n) { return { chave: 'exame:' + n, tipo: 'exame', nome: n }; }));
  }
  function servicoDe(chave) { return achar(servicos(), 'chave', chave); }

  // Texto pendente ([A CONFIRMAR]) não aparece para o visitante, a menos que config.mostrarPendencias seja true.
  function temPendencia(t) { return typeof t === 'string' && /\[[^\]]*\]/.test(t); }
  function semPendencia(texto, alternativo) {
    if (DATA.config.mostrarPendencias || !temPendencia(texto)) return texto;
    return typeof alternativo === 'string' ? alternativo : '';
  }

  function fmt(t, vars) {
    return t.replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; });
  }

  // Tudo o que a tela mostra é derivado daqui. Nada é lido de volta do DOM.
  function derivar(s) {
    var T = DATA.textos;
    var unidade = getUnidade(s.unidadeId);
    var o = s.origem;
    var titulo = !unidade ? '' : o && o.tipo === 'vizinha' ? fmt(T.maisPertoDe, { origem: o.nome })
      : o && o.tipo === 'gps' ? T.maisPertoDeVoce : T.suaUnidade;
    var aviso = s.localizacao === 'buscando' ? T.localizacaoBuscando
      : s.localizacao === 'erro' ? T.localizacaoErro
      : o && o.tipo === 'gps' && o.longe ? T.localizacaoLonge : '';
    return {
      unidade: unidade,
      painelTitulo: titulo,
      direto: s.direto && !!unidade,
      vizinhaEscolhida: o && o.tipo === 'vizinha' ? o.nome : '',
      avisoLocalizacao: aviso,
      buscando: s.localizacao === 'buscando',
      totalMarcados: s.exames.length,
      checkups: s.checkups,
      checkupCompleto: s.exames.length === DATA.exames.length,
      grupos: DATA.grupos.map(function (g) {
        var n = g.exames.filter(function (x) { return s.exames.indexOf(x) !== -1; }).length;
        return { id: g.id, marcados: n, total: g.exames.length, completo: n === g.exames.length };
      }),
      // Sem unidade não existe link de WhatsApp: a barra aponta para a seleção.
      hrefBarra: unidade ? buildWhatsAppUrl(unidade, buildMensagem(unidade, s)) : '#unidade',
      // Botão do card de cada unidade: leva o que já está marcado; sem nada marcado, a mensagem genérica.
      hrefCards: DATA.unidades.map(function (u) { return buildWhatsAppUrl(u, temPedido(s) ? buildMensagem(u, s) : buildCardMessage(u)); }),
      hrefDuvida: unidade ? buildWhatsAppUrl(unidade, buildDuvidaMessage(unidade)) : '#unidade',
      hrefPerguntas: T.faq.map(function (item) {
        return unidade ? buildWhatsAppUrl(unidade, buildPerguntaMessage(unidade, item.pergunta)) : '#unidade';
      }),
      preparo: preparoDe(s.exames, s.checkups.length > 0),
      servico: s.servico,
      coleta: s.coleta,
      pedido: s.pedido,
      temPedido: temPedido(s),
      resumo: resumoBarra(s),
      itens: itensPedido(s),
    };
  }

  function temExames(s) { return s.exames.length > 0 || s.checkups.length > 0; }
  function temPedido(s) { return temExames(s) || !!s.servico || s.coleta || s.pedido; }

  // As linhas de "Confira seu pedido": exatamente o que vai na mensagem.
  function itensPedido(s) {
    var T = DATA.textos;
    var itens = s.checkups.map(function (id) {
      return { tipo: 'checkup', id: id, nome: fmt(T.barraCheckup, { nome: achar(DATA.checkups, 'id', id).nome.toLowerCase() }) };
    });
    if (s.exames.length === DATA.exames.length) itens.push({ tipo: 'todos', id: 'todos', nome: T.checkupBotao });
    else s.exames.forEach(function (id) { itens.push({ tipo: 'exame', id: id, nome: achar(DATA.exames, 'id', id).nome }); });
    if (s.servico) itens.push({ tipo: 'servico', id: s.servico, nome: servicoDe(s.servico).nome });
    if (s.coleta) itens.push({ tipo: 'coleta', id: 'coleta', nome: T.barraColeta });
    if (s.pedido) itens.push({ tipo: 'pedido', id: 'pedido', nome: T.barraPedido });
    return itens;
  }

  // O que a barra mostra embaixo do nome da cidade.
  function resumoBarra(s) {
    var T = DATA.textos, n = s.exames.length, partes = [];
    if (s.checkups.length === 1) partes.push(fmt(T.barraCheckup, { nome: achar(DATA.checkups, 'id', s.checkups[0]).nome.toLowerCase() }));
    if (s.checkups.length > 1) partes.push(fmt(T.barraVariosCheckups, { n: s.checkups.length }));
    if (n) partes.push(n === 1 ? T.umExame : fmt(T.variosExames, { n: n }));
    if (s.servico) partes.push(servicoDe(s.servico).nome);
    if (s.coleta) partes.push(T.barraColeta);
    if (s.pedido) partes.push(T.barraPedido);
    if (!partes.length) return T.barraNenhumExame;
    if (partes.length === 1 && n) return n === 1 ? T.barraUmExame : fmt(T.barraVariosExames, { n: n });
    return partes.join(' + ');
  }

  // ---------- Mensagem ----------

  function comCidade(texto, unidade) {
    return texto.replace(/\{cidade\}/g, unidade.cidade);
  }

  // Toda mensagem termina com a linha de origem ("Vim pelo site."), para o atendente contar os leads do site.
  function comOrigem(texto) {
    var o = DATA.mensagens.origem;
    return o ? texto + '\n\n' + o : texto;
  }

  // Mensagem do pedido. Uma coisa só: o modelo próprio dela. Mais de uma: tudo na mesma mensagem.
  function buildMensagem(unidade, s) {
    var m = DATA.mensagens, sv = servicoDe(s.servico), exames = temExames(s);
    var servico = sv && fmt(sv.tipo === 'esp' ? m.consultaEspecialidade : m.consultaExame, { nome: sv.tipo === 'esp' ? sv.nome.toLowerCase() : sv.nome });
    var tipos = (exames ? 1 : 0) + (sv ? 1 : 0) + (s.coleta ? 1 : 0) + (s.pedido ? 1 : 0);
    if (tipos === 0 || (tipos === 1 && exames)) return buildMessage(unidade, s.exames, s.checkups);
    if (tipos === 1) {
      if (sv) return comOrigem(comCidade(m.consulta, unidade).replace('{servico}', servico));
      return comOrigem(comCidade(s.coleta ? m.coleta : m.pedido, unidade));
    }
    var partes = [comCidade(m.abertura, unidade)].concat(partesExames(s.exames, s.checkups));
    if (sv) partes.push(fmt(exames ? m.somaServicoExtra : m.somaServico, { servico: servico }));
    if (s.coleta) partes.push(m.somaColeta);
    if (s.pedido) partes.push(m.somaPedido);
    partes.push(s.checkups.length ? m.fechamentoCheckups : m.fechamento);
    return comOrigem(partes.join('\n\n'));
  }

  function buildPerguntaMessage(unidade, pergunta) {
    return comOrigem(comCidade(DATA.mensagens.pergunta, unidade).replace('{pergunta}', pergunta));
  }

  // "a, b e c"
  function enumerar(itens) {
    return itens.length < 2 ? itens.join('') : itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
  }

  function partesExames(exameIds, checkupIds) {
    var m = DATA.mensagens;
    var ids = normalizarExames(exameIds || []);
    var cks = DATA.checkups.filter(function (c) { return (checkupIds || []).indexOf(c.id) !== -1; });
    var partes = [];
    if (cks.length) partes.push(fmt(m.checkups, { lista: enumerar(cks.map(function (c) { return c.naMensagem; })) }));
    if (ids.length === DATA.exames.length) {
      partes.push(cks.length ? m.checkupCompletoExtra : m.checkupCompleto);
    } else if (ids.length > 0) {
      var nomes = ids.map(function (id) { return '- ' + achar(DATA.exames, 'id', id).nome; });
      partes.push((cks.length ? m.tituloExamesExtras : m.tituloExames) + '\n' + nomes.join('\n'));
    }
    return partes;
  }

  function buildMessage(unidade, exameIds, checkupIds) {
    var m = DATA.mensagens;
    var partes = [comCidade(m.abertura, unidade)].concat(partesExames(exameIds, checkupIds));
    partes.push((checkupIds || []).length ? m.fechamentoCheckups : m.fechamento);
    return comOrigem(partes.join('\n\n'));
  }

  function buildCardMessage(unidade) {
    return comOrigem(comCidade(DATA.mensagens.card, unidade));
  }

  function buildDuvidaMessage(unidade) {
    return comOrigem(comCidade(DATA.mensagens.duvida, unidade));
  }

  // Preparo dos exames marcados: os que têm instrução no data.js aparecem um a um;
  // os que não têm são cobertos por UMA linha com o texto padrão (pendência).
  function preparoDe(exameIds, temCheckup) {
    var ids = normalizarExames(exameIds || []);
    var por = (DATA.preparo && DATA.preparo.porExame) || {};
    var itens = ids.filter(function (id) { return por[id]; })
      .map(function (id) { return { nome: achar(DATA.exames, 'id', id).nome, texto: por[id] }; });
    var semInstrucao = ids.some(function (id) { return !por[id]; });
    var padrao = semInstrucao ? semPendencia(DATA.preparo.padrao, DATA.textos.semPendencia.preparo) : '';
    if (temCheckup && !padrao) padrao = semPendencia(DATA.preparo.padrao, DATA.textos.semPendencia.preparo);
    return { mostrar: ids.length > 0 || !!temCheckup, itens: itens, padrao: padrao };
  }

  // ---------- URL do WhatsApp: ÚNICO lugar onde ela é montada ----------

  function buildWhatsAppUrl(unidade, mensagem) {
    var w = unidade.whatsapp;
    var text = encodeURIComponent(mensagem);
    var numero = w.alternativo && w.alternativo.ativo ? w.alternativo.numero : w.modo === 'numero' ? w.numero : null;

    if (numero) {
      if (!/^55\d{10,11}$/.test(numero)) throw new Error('Número inválido na unidade ' + unidade.id);
      return 'https://api.whatsapp.com/send?phone=' + numero + '&text=' + text;
    }
    if (w.modo === 'link') {
      if (!/^https:\/\/wa\.me\/message\/[A-Z0-9]+$/.test(w.link)) throw new Error('Link curto inválido na unidade ' + unidade.id);
      return w.link + '?text=' + text;
    }
    throw new Error('Unidade sem WhatsApp configurado: ' + unidade.id);
  }

  // "Como chegar": busca pelo endereço do data.js no Google Maps (abre o app no celular).
  function buildMapsUrl(unidade) {
    var endereco = unidade.endereco.replace(/\s*·\s*/g, ', ').replace(/\[[^\]]*\]/g, '').trim();
    var q = endereco + ', ' + unidade.cidade + ' - AL';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  function instagramUrl(unidade) {
    return 'https://www.instagram.com/' + unidade.instagram + '/';
  }

  // ---------- Analytics: o que pode ir ao GA (NUNCA nomes de exames, só a quantidade) ----------

  function gaConfigurado() {
    var id = DATA.config.gaMeasurementId;
    return typeof id === 'string' && /^G-[A-Z0-9]+$/.test(id);
  }

  // Vai só a quantidade de exames e de onde veio o toque. Exames, check-ups e especialidade NÃO vão (dado de saúde).
  function paramsWhatsApp(unidadeId, s, origem) {
    return { unit_id: unidadeId, exam_count: s.exames.length, origem: origem };
  }

  var api = {
    DATA: DATA,
    gaConfigurado: gaConfigurado,
    paramsWhatsApp: paramsWhatsApp,
    createState: createState,
    acoes: acoes,
    derivar: derivar,
    distanciaKm: distanciaKm,
    unidadeMaisPerto: unidadeMaisPerto,
    buildMessage: buildMessage,
    buildMensagem: buildMensagem,
    buildPerguntaMessage: buildPerguntaMessage,
    servicos: servicos,
    semPendencia: semPendencia,
    temPendencia: temPendencia,
    buildCardMessage: buildCardMessage,
    buildDuvidaMessage: buildDuvidaMessage,
    preparoDe: preparoDe,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildMapsUrl: buildMapsUrl,
    instagramUrl: instagramUrl,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }


  root.VitalizeApp = api;
})(this);
