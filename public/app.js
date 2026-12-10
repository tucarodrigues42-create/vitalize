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

  // ---------- Parte 2: navegador ----------
  root.VitalizeApp = api;
  var doc = root.document;
  if (!doc) return;

  var T = DATA.textos;
  var state = createState();
  var $ = function (sel) { return doc.querySelector(sel); };

  function el(tag, attrs, filhos) {
    var n = doc.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'texto') n.textContent = attrs[k];
      else if (k === 'classe') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (filhos || []).forEach(function (f) { if (f) n.appendChild(f); });
    return n;
  }

  function fmt(t, vars) {
    return t.replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; });
  }

  // Monta a estrutura UMA vez a partir do data.js. Depois só render() mexe em atributos e textos.
  function montar() {
    doc.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = T[n.getAttribute('data-t')]; });
    doc.querySelectorAll('[data-alt]').forEach(function (n) { n.alt = T[n.getAttribute('data-alt')]; });

    var cidades = $('[data-slot="cidades"]');
    DATA.unidades.forEach(function (u) {
      var extra = u.rotulo !== u.cidade ? u.rotulo.replace(u.cidade, '').replace(/[()]/g, '').trim() : '';
      cidades.appendChild(el('button', { type: 'button', classe: 'cidade', 'data-action': 'unidade', 'data-id': u.id, 'aria-pressed': 'false' }, [
        el('span', { texto: u.cidade }),
        extra ? el('span', { classe: 'cidade__matriz', texto: ' ' + extra }) : null,
      ]));
    });

    var grupos = $('[data-slot="grupos"]');
    var lista = $('[data-slot="lista"]');
    DATA.grupos.forEach(function (g) {
      grupos.appendChild(el('button', { type: 'button', classe: 'grupo', 'data-action': 'grupo', 'data-id': g.id, 'aria-pressed': 'false' }, [
        el('span', { classe: 'grupo__marca', 'aria-hidden': 'true' }),
        el('span', {}, [
          el('span', { classe: 'grupo__nome', texto: g.nome }),
          el('span', { classe: 'grupo__contagem', 'data-contagem': g.id }),
        ]),
      ]));
      lista.appendChild(el('fieldset', {}, [el('legend', { texto: g.nome })].concat(g.exames.map(function (id) {
        var e = DATA.exames.filter(function (x) { return x.id === id; })[0];
        return el('label', { classe: 'exame' }, [
          el('input', { type: 'checkbox', 'data-action': 'exame', 'data-id': id }),
          el('span', { texto: e.nome }),
        ]);
      }))));
    });

    var cards = $('[data-slot="cards"]');
    DATA.unidades.forEach(function (u) {
      var foto = u.foto && u.foto.arquivo
        ? el('div', { classe: 'card__foto' }, [el('img', {
            src: u.foto.arquivo, width: '800', height: '800', loading: 'lazy', decoding: 'async',
            alt: fmt(T.fotoAlt, { cidade: u.cidade }), style: 'object-position:' + u.foto.posicao,
          })])
        : el('div', { classe: 'card__foto card__foto--vazia', title: T.fotoEmBreve }, [el('img', {
            src: 'img/logo-vitalize.webp', width: '240', height: '61', loading: 'lazy', alt: T.logoAlt,
          })]);
      cards.appendChild(el('li', { classe: 'card' }, [
        foto,
        el('div', {}, [
          el('h3', { classe: 'card__nome', texto: u.rotulo }),
          el('p', { classe: 'card__endereco', texto: u.endereco }),
        ]),
        el('div', { classe: 'card__acoes' }, [
          el('a', {
            classe: 'card__whats', rel: 'noopener', target: '_blank', 'data-origem': 'card', 'data-id': u.id,
            href: buildWhatsAppUrl(u, buildCardMessage(u)), texto: T.cardWhatsApp,
          }),
          el('a', {
            classe: 'card__insta', rel: 'noopener', target: '_blank',
            href: 'https://www.instagram.com/' + u.instagram + '/', texto: T.cardInstagram + ' @' + u.instagram,
          }),
        ]),
      ]));
    });

    [['especialidades', T.especialidades], ['examesClinica', T.examesClinica]].forEach(function (par) {
      var ul = $('[data-slot="' + par[0] + '"]');
      par[1].forEach(function (t) { ul.appendChild(el('li', { texto: t })); });
    });
  }

  function pressed(marcados, total) {
    return marcados === 0 ? 'false' : marcados === total ? 'true' : 'mixed';
  }

  // Toda a interface é recalculada a partir do estado.
  function render() {
    var v = derivar(state);

    doc.querySelectorAll('[data-action="unidade"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === state.unidadeId));
    });

    $('[data-action="checkup"]').setAttribute('aria-pressed', pressed(v.totalMarcados, DATA.exames.length));
    v.grupos.forEach(function (g) {
      $('[data-action="grupo"][data-id="' + g.id + '"]').setAttribute('aria-pressed', pressed(g.marcados, g.total));
      $('[data-contagem="' + g.id + '"]').textContent = fmt(T.grupoContagem, { n: g.marcados, m: g.total });
    });
    doc.querySelectorAll('[data-action="exame"]').forEach(function (c) {
      c.checked = state.exames.indexOf(c.getAttribute('data-id')) !== -1;
    });

    var toggle = $('[data-action="lista"]');
    toggle.setAttribute('aria-expanded', String(v.listaAberta));
    toggle.textContent = v.listaAberta ? T.ocultarDetalhes : T.verDetalhes;
    $('[data-slot="lista"]').hidden = !v.listaAberta;

    var n = v.totalMarcados;
    $('[data-slot="barra-unidade"]').textContent = v.unidade ? v.unidade.rotulo : T.barraSemUnidadeApoio;
    $('[data-slot="barra-contagem"]').textContent =
      n === 0 ? T.barraNenhumExame : n === 1 ? T.barraUmExame : fmt(T.barraVariosExames, { n: n });

    var botao = $('[data-slot="barra-botao"]');
    botao.href = v.hrefBarra;
    if (v.unidade) {
      botao.textContent = T.barraEnviar;
      botao.setAttribute('data-estado', 'pronto');
      botao.setAttribute('target', '_blank');
      botao.setAttribute('rel', 'noopener');
    } else {
      botao.textContent = T.barraSemUnidade;
      botao.setAttribute('data-estado', 'sem-unidade');
      botao.removeAttribute('target');
      botao.removeAttribute('rel');
    }
  }

  function setState(novo) {
    state = novo;
    render();
  }

  function onClick(ev) {
    var alvo = ev.target.closest('[data-action]');
    if (!alvo || alvo.getAttribute('data-action') === 'exame') return;
    var id = alvo.getAttribute('data-id');
    switch (alvo.getAttribute('data-action')) {
      case 'unidade': setState(acoes.selecionarUnidade(state, id)); break;
      case 'grupo': setState(acoes.alternarGrupo(state, id)); break;
      case 'checkup': setState(acoes.alternarCheckup(state)); break;
      case 'lista': setState(acoes.alternarLista(state)); break;
    }
  }

  function onChange(ev) {
    var alvo = ev.target;
    if (alvo.getAttribute('data-action') === 'exame') setState(acoes.alternarExame(state, alvo.getAttribute('data-id')));
  }

  // Sem unidade: a âncora leva à seleção e põe o foco no primeiro botão de cidade.
  function onBarra(ev) {
    if (state.unidadeId) return;
    ev.preventDefault();
    $('#unidade').scrollIntoView({ block: 'start' });
    var primeiro = $('[data-action="unidade"]');
    if (primeiro) primeiro.focus({ preventScroll: true });
  }

  // Reserva no fim da página exatamente a altura da barra.
  function reservarEspaco() {
    var barra = $('[data-slot="barra"]');
    var atualizar = function () { doc.documentElement.style.setProperty('--barra-altura', barra.offsetHeight + 'px'); };
    atualizar();
    if (root.ResizeObserver) new root.ResizeObserver(atualizar).observe(barra);
    else root.addEventListener('resize', atualizar);
  }

  montar();
  render();
  reservarEspaco();
  doc.addEventListener('click', onClick);
  doc.addEventListener('change', onChange);
  $('[data-slot="barra-botao"]').addEventListener('click', onBarra);
})(this);
