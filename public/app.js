/*
 * Vitalize — lógica do site.
 * Parte 1 (pura, sem DOM): estado, unidade mais perto, mensagem e URLs. Roda também no Node (testes).
 * Parte 2 (navegador): monta a página a partir do data.js e redesenha tudo a partir do estado.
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
  // localizacao: 'parado' | 'buscando' | 'erro'

  function createState() {
    return { unidadeId: null, origem: null, localizacao: 'parado', exames: [], listaAberta: false };
  }

  function com(s, mudancas) { return Object.assign({}, s, mudancas); }

  // Ações: recebem um estado e devolvem um NOVO estado (nada é alterado no lugar).
  var acoes = {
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
    // Os 20 marcados -> desmarca tudo; senão -> marca os 20.
    alternarCheckup: function (s) {
      return com(s, { exames: s.exames.length === DATA.exames.length ? [] : todosIds() });
    },
    alternarLista: function (s) {
      return com(s, { listaAberta: !s.listaAberta });
    },
  };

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
      vizinhaEscolhida: o && o.tipo === 'vizinha' ? o.nome : '',
      avisoLocalizacao: aviso,
      buscando: s.localizacao === 'buscando',
      totalMarcados: s.exames.length,
      checkupCompleto: s.exames.length === DATA.exames.length,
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

  function comCidade(texto, unidade) {
    return texto.replace(/\{cidade\}/g, unidade.cidade);
  }

  function buildMessage(unidade, exameIds) {
    var m = DATA.mensagens;
    var ids = normalizarExames(exameIds || []);
    var partes = [comCidade(m.abertura, unidade)];
    if (ids.length === DATA.exames.length) {
      partes.push(m.checkupCompleto);
    } else if (ids.length > 0) {
      var nomes = ids.map(function (id) { return '- ' + achar(DATA.exames, 'id', id).nome; });
      partes.push(m.tituloExames + '\n' + nomes.join('\n'));
    }
    partes.push(m.fechamento);
    return partes.join('\n\n');
  }

  function buildCardMessage(unidade) {
    return comCidade(DATA.mensagens.card, unidade);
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

  var api = {
    DATA: DATA,
    createState: createState,
    acoes: acoes,
    derivar: derivar,
    distanciaKm: distanciaKm,
    unidadeMaisPerto: unidadeMaisPerto,
    buildMessage: buildMessage,
    buildCardMessage: buildCardMessage,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildMapsUrl: buildMapsUrl,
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
  var $$ = function (sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); };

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

  function linkExterno(classe, href, texto, extra) {
    return el('a', Object.assign({ classe: classe, href: href, rel: 'noopener', target: '_blank', texto: texto }, extra || {}));
  }

  function foto(u, classe) {
    if (u.foto && u.foto.arquivo) {
      return el('div', { classe: classe }, [el('img', {
        src: u.foto.arquivo, width: '800', height: '800', loading: 'lazy', decoding: 'async',
        alt: fmt(T.fotoAlt, { cidade: u.cidade }), style: 'object-position:' + u.foto.posicao,
      })]);
    }
    return el('div', { classe: classe + ' foto--vazia', title: T.fotoEmBreve }, [el('img', {
      src: 'img/logo-vitalize.webp', width: '240', height: '61', loading: 'lazy', alt: T.logoAlt,
    })]);
  }

  // Monta a estrutura UMA vez a partir do data.js. Depois só render() mexe em atributos e textos.
  function montar() {
    $$('[data-t]').forEach(function (n) { n.textContent = T[n.getAttribute('data-t')]; });
    $$('[data-alt]').forEach(function (n) { n.alt = T[n.getAttribute('data-alt')]; });

    var cidades = $('[data-slot="cidades"]');
    DATA.unidades.forEach(function (u) {
      var extra = u.rotulo !== u.cidade ? u.rotulo.replace(u.cidade, '').replace(/[()]/g, '').trim() : '';
      cidades.appendChild(el('button', { type: 'button', classe: 'cidade', 'data-action': 'unidade', 'data-id': u.id, 'aria-pressed': 'false' }, [
        el('span', { texto: u.cidade }),
        extra ? el('span', { classe: 'cidade__matriz', texto: ' ' + extra }) : null,
      ]));
    });

    var select = $('[data-slot="vizinhas"]');
    select.appendChild(el('option', { value: '', texto: T.outraCidadeOpcao }));
    DATA.cidadesVizinhas.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); })
      .forEach(function (v) { select.appendChild(el('option', { value: v.nome, texto: v.nome })); });

    // Sem suporte a localização: o botão nem aparece.
    if (!root.navigator || !root.navigator.geolocation) $('[data-action="localizacao"]').hidden = true;

    var grupos = $('[data-slot="grupos"]');
    var lista = $('[data-slot="lista"]');
    DATA.grupos.forEach(function (g) {
      grupos.appendChild(el('button', { type: 'button', classe: 'grupo', 'data-action': 'grupo', 'data-id': g.id, 'aria-pressed': 'false' }, [
        el('span', { classe: 'marca', 'aria-hidden': 'true' }),
        el('span', {}, [
          el('span', { classe: 'grupo__nome', texto: g.nome }),
          el('span', { classe: 'grupo__contagem', 'data-contagem': g.id }),
        ]),
      ]));
      lista.appendChild(el('fieldset', {}, [el('legend', { texto: g.nome })].concat(g.exames.map(function (id) {
        return el('label', { classe: 'exame' }, [
          el('input', { type: 'checkbox', 'data-action': 'exame', 'data-id': id }),
          el('span', { texto: achar(DATA.exames, 'id', id).nome }),
        ]);
      }))));
    });

    var cards = $('[data-slot="cards"]');
    DATA.unidades.forEach(function (u) {
      cards.appendChild(el('li', { classe: 'card', 'data-card': u.id }, [
        foto(u, 'card__foto'),
        el('div', { classe: 'card__texto' }, [
          el('p', { classe: 'card__selo', texto: T.cardSelecionada }),
          el('h3', { classe: 'card__nome', texto: u.rotulo }),
          el('p', { classe: 'card__endereco', texto: u.endereco }),
        ]),
        el('div', { classe: 'card__acoes' }, [
          linkExterno('botao botao--whats', buildWhatsAppUrl(u, buildCardMessage(u)), T.cardWhatsApp),
          linkExterno('botao botao--linha', buildMapsUrl(u), T.comoChegar),
          linkExterno('link-insta', instagramUrl(u), '@' + u.instagram, { 'aria-label': T.cardInstagram + ' @' + u.instagram }),
        ]),
      ]));
    });

    [['especialidades', T.especialidades], ['examesClinica', T.examesClinica]].forEach(function (par) {
      var ul = $('[data-slot="' + par[0] + '"]');
      par[1].forEach(function (t) { ul.appendChild(el('li', { texto: t })); });
    });
  }

  // Painel "Sua unidade": redesenhado só quando a unidade muda (tem imagem).
  var painelDe = null;
  function renderPainel(v) {
    var painel = $('[data-slot="painel"]');
    painel.hidden = !v.unidade;
    if (!v.unidade) { painelDe = null; return; }
    $('[data-slot="painel-titulo"]').textContent = v.painelTitulo;
    if (painelDe === v.unidade.id) return;
    painelDe = v.unidade.id;
    var u = v.unidade;
    var corpo = $('[data-slot="painel-corpo"]');
    corpo.textContent = '';
    corpo.appendChild(foto(u, 'painel__foto'));
    corpo.appendChild(el('div', { classe: 'painel__texto' }, [
      el('p', { classe: 'painel__nome', texto: u.rotulo }),
      el('p', { classe: 'painel__endereco', texto: u.endereco }),
    ]));
    corpo.appendChild(el('div', { classe: 'painel__acoes' }, [
      linkExterno('botao botao--whats', buildWhatsAppUrl(u, buildCardMessage(u)), T.cardWhatsApp),
      linkExterno('botao botao--linha', buildMapsUrl(u), T.comoChegar),
      linkExterno('link-insta', instagramUrl(u), '@' + u.instagram, { 'aria-label': T.cardInstagram + ' @' + u.instagram }),
    ]));
  }

  function pressed(marcados, total) {
    return marcados === 0 ? 'false' : marcados === total ? 'true' : 'mixed';
  }

  // Toda a interface é recalculada a partir do estado.
  function render() {
    var v = derivar(state);
    var porCidade = state.origem && state.origem.tipo === 'cidade';

    $$('[data-action="unidade"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(porCidade && b.getAttribute('data-id') === state.unidadeId));
    });
    $('[data-slot="vizinhas"]').value = v.vizinhaEscolhida;
    var botaoLoc = $('[data-action="localizacao"]');
    botaoLoc.disabled = v.buscando;
    botaoLoc.setAttribute('aria-busy', String(v.buscando));
    $('[data-slot="aviso-localizacao"]').textContent = v.avisoLocalizacao;
    renderPainel(v);

    $('[data-action="checkup"]').setAttribute('aria-pressed', pressed(v.totalMarcados, DATA.exames.length));
    v.grupos.forEach(function (g) {
      $('[data-action="grupo"][data-id="' + g.id + '"]').setAttribute('aria-pressed', pressed(g.marcados, g.total));
      $('[data-contagem="' + g.id + '"]').textContent = fmt(T.grupoContagem, { n: g.marcados, m: g.total });
    });
    $$('[data-action="exame"]').forEach(function (c) {
      c.checked = state.exames.indexOf(c.getAttribute('data-id')) !== -1;
    });

    var toggle = $('[data-action="lista"]');
    toggle.setAttribute('aria-expanded', String(v.listaAberta));
    toggle.textContent = v.listaAberta ? T.ocultarDetalhes : T.verDetalhes;
    $('[data-slot="lista"]').hidden = !v.listaAberta;

    $$('[data-card]').forEach(function (c) {
      c.classList.toggle('card--ativo', c.getAttribute('data-card') === state.unidadeId);
    });

    var n = v.totalMarcados;
    $('[data-slot="barra-unidade"]').textContent = v.unidade ? fmt(T.barraPara, { cidade: v.unidade.cidade }) : T.barraSemUnidadeApoio;
    $('[data-slot="barra-contagem"]').textContent =
      n === 0 ? T.barraNenhumExame : n === 1 ? T.barraUmExame : fmt(T.barraVariosExames, { n: n });

    var botao = $('[data-slot="barra-botao"]');
    botao.href = v.hrefBarra;
    botao.textContent = v.unidade ? T.barraEnviar : T.barraSemUnidade;
    botao.setAttribute('data-estado', v.unidade ? 'pronto' : 'sem-unidade');
    if (v.unidade) { botao.setAttribute('target', '_blank'); botao.setAttribute('rel', 'noopener'); }
    else { botao.removeAttribute('target'); botao.removeAttribute('rel'); }
  }

  function setState(novo) {
    state = novo;
    render();
  }

  // A localização é pedida só quando a pessoa toca no botão e fica no aparelho.
  function pedirLocalizacao() {
    setState(acoes.buscarLocalizacao(state));
    root.navigator.geolocation.getCurrentPosition(
      function (pos) { setState(acoes.localizacaoObtida(state, pos.coords.latitude, pos.coords.longitude)); mostrarPainel(); },
      function () { setState(acoes.localizacaoFalhou(state)); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  }

  // Depois de escolher por lista ou localização, traz o painel para a vista (as cidades ficam acima).
  function mostrarPainel() {
    var p = $('[data-slot="painel"]');
    if (!p.hidden) p.scrollIntoView({ block: 'start' });
  }

  function onClick(ev) {
    var alvo = ev.target.closest('[data-action]');
    if (!alvo) return;
    var id = alvo.getAttribute('data-id');
    switch (alvo.getAttribute('data-action')) {
      case 'unidade': setState(acoes.selecionarUnidade(state, id)); break;
      case 'localizacao': pedirLocalizacao(); break;
      case 'grupo': setState(acoes.alternarGrupo(state, id)); break;
      case 'checkup': setState(acoes.alternarCheckup(state)); break;
      case 'lista': setState(acoes.alternarLista(state)); break;
    }
  }

  function onChange(ev) {
    var alvo = ev.target;
    if (alvo.getAttribute('data-action') === 'exame') setState(acoes.alternarExame(state, alvo.getAttribute('data-id')));
    if (alvo.getAttribute('data-slot') === 'vizinhas' && alvo.value) { setState(acoes.escolherVizinha(state, alvo.value)); mostrarPainel(); }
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
