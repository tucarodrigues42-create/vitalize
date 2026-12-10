/*
 * Vitalize — lógica do site.
 * Parte 1 (pura, sem DOM): estado, mensagem e URL do WhatsApp. Roda também no Node (testes).
 * Parte 2 (navegador): render e eventos — entra na Etapa 2.
 */
(function (root) {
  'use strict';

  var DATA = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.VITALIZE;

  // ---------- Estado: única fonte da verdade ----------

  function createState() {
    return { unidadeId: null, exames: [], listaAberta: false };
  }

  // Mantém os exames sempre na ordem do data.js e sem repetição/ids desconhecidos.
  function normalizarExames(ids) {
    return DATA.exames.map(function (e) { return e.id; }).filter(function (id) { return ids.indexOf(id) !== -1; });
  }

  function todosIds() {
    return DATA.exames.map(function (e) { return e.id; });
  }

  function getUnidade(id) {
    for (var i = 0; i < DATA.unidades.length; i++) if (DATA.unidades[i].id === id) return DATA.unidades[i];
    return null;
  }

  function getGrupo(id) {
    for (var i = 0; i < DATA.grupos.length; i++) if (DATA.grupos[i].id === id) return DATA.grupos[i];
    return null;
  }

  // Ações: recebem um estado e devolvem um NOVO estado (nada é alterado no lugar).
  var acoes = {
    selecionarUnidade: function (s, id) {
      return Object.assign({}, s, { unidadeId: getUnidade(id) ? id : s.unidadeId });
    },
    alternarExame: function (s, id) {
      var on = s.exames.indexOf(id) !== -1;
      var lista = on ? s.exames.filter(function (x) { return x !== id; }) : s.exames.concat(id);
      return Object.assign({}, s, { exames: normalizarExames(lista) });
    },
    // Grupo todo marcado -> desmarca o grupo; senão -> marca o grupo inteiro.
    alternarGrupo: function (s, id) {
      var g = getGrupo(id);
      if (!g) return s;
      var completo = g.exames.every(function (x) { return s.exames.indexOf(x) !== -1; });
      var lista = completo
        ? s.exames.filter(function (x) { return g.exames.indexOf(x) === -1; })
        : s.exames.concat(g.exames);
      return Object.assign({}, s, { exames: normalizarExames(lista) });
    },
    // Os 20 marcados -> desmarca tudo; senão -> marca os 20.
    alternarCheckup: function (s) {
      var completo = s.exames.length === DATA.exames.length;
      return Object.assign({}, s, { exames: completo ? [] : todosIds() });
    },
    alternarLista: function (s) {
      return Object.assign({}, s, { listaAberta: !s.listaAberta });
    },
  };

  // Tudo o que a tela mostra é derivado daqui. Nada é lido de volta do DOM.
  function derivar(s) {
    var unidade = getUnidade(s.unidadeId);
    var total = DATA.exames.length;
    return {
      unidade: unidade,
      totalMarcados: s.exames.length,
      checkupCompleto: s.exames.length === total,
      grupos: DATA.grupos.map(function (g) {
        var n = g.exames.filter(function (x) { return s.exames.indexOf(x) !== -1; }).length;
        return { id: g.id, marcados: n, total: g.exames.length, completo: n === g.exames.length };
      }),
      // Sem unidade não existe link de WhatsApp: a barra aponta para a seleção.
      hrefBarra: unidade ? buildWhatsAppUrl(unidade, buildMessage(unidade, s.exames)) : '#unidade',
      listaAberta: s.listaAberta,
    };
  }

  // ---------- Mensagem ----------

  function cidade(texto, unidade) {
    return texto.replace(/\{cidade\}/g, unidade.cidade);
  }

  function buildMessage(unidade, exameIds) {
    var m = DATA.mensagens;
    var ids = normalizarExames(exameIds || []);
    var partes = [cidade(m.abertura, unidade)];
    if (ids.length === DATA.exames.length) {
      partes.push(m.checkupCompleto);
    } else if (ids.length > 0) {
      var nomes = ids.map(function (id) {
        return '- ' + DATA.exames.filter(function (e) { return e.id === id; })[0].nome;
      });
      partes.push(m.tituloExames + '\n' + nomes.join('\n'));
    }
    partes.push(m.fechamento);
    return partes.join('\n\n');
  }

  function buildCardMessage(unidade) {
    return cidade(DATA.mensagens.card, unidade);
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

  var api = {
    DATA: DATA,
    createState: createState,
    acoes: acoes,
    derivar: derivar,
    buildMessage: buildMessage,
    buildCardMessage: buildCardMessage,
    buildWhatsAppUrl: buildWhatsAppUrl,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  // ---------- Parte 2: navegador (Etapa 2) ----------
  root.VitalizeApp = api;
})(this);
