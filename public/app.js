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
      hrefDuvida: unidade ? buildWhatsAppUrl(unidade, buildDuvidaMessage(unidade)) : '#unidade',
      preparo: preparoDe(s.exames),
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

  function buildDuvidaMessage(unidade) {
    return comCidade(DATA.mensagens.duvida, unidade);
  }

  // Preparo dos exames marcados: os que têm instrução no data.js aparecem um a um;
  // os que não têm são cobertos por UMA linha com o texto padrão (pendência).
  function preparoDe(exameIds) {
    var ids = normalizarExames(exameIds || []);
    var por = (DATA.preparo && DATA.preparo.porExame) || {};
    var itens = ids.filter(function (id) { return por[id]; })
      .map(function (id) { return { nome: achar(DATA.exames, 'id', id).nome, texto: por[id] }; });
    var semInstrucao = ids.some(function (id) { return !por[id]; });
    return { mostrar: ids.length > 0, itens: itens, padrao: semInstrucao ? DATA.preparo.padrao : '' };
  }

  // Tamanho do bloco do grupo no bento: sem dado de procura, o critério é a quantidade de exames.
  function tamanhoGrupo(g) {
    return g.exames.length >= 5 ? 'grande' : g.exames.length >= 3 ? 'medio' : 'pequeno';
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

  function paramsWhatsApp(s, origem) {
    return { unit_id: s.unidadeId, exam_count: origem === 'barra' ? s.exames.length : 0, origem: origem };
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
    buildCardMessage: buildCardMessage,
    buildDuvidaMessage: buildDuvidaMessage,
    preparoDe: preparoDe,
    tamanhoGrupo: tamanhoGrupo,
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

  // Ícones simples (traço) dos grupos de exames. Decorativos: o nome do grupo vem do data.js.
  var ICONES = {
    geral: 'M12 3.5c-3 4-6 7.4-6 10.9a6 6 0 0 0 12 0c0-3.5-3-6.9-6-10.9Z',
    tireoide: 'M12 6.5v11M12 9.5C10.4 6 5 6 5 10.5S8.6 18 12 15M12 9.5C13.6 6 19 6 19 10.5S15.4 18 12 15',
    hormonios: 'M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z',
    glicose: 'M4.5 8 12 4l7.5 4v8L12 20l-7.5-4ZM4.5 8 12 12l7.5-4M12 12v8',
    vitaminas: 'M9.2 19.6a4.1 4.1 0 0 1-5.8-5.8l6.4-6.4a4.1 4.1 0 0 1 5.8 5.8ZM6.6 10.6l5.8 5.8M17.5 3.5v4M15.5 5.5h4',
    inflamacao: 'M12 3.5c.6 3.3 5.5 5.2 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4 2.4-5 .1 2.2 1 3.4 2.3 3.6-.5-3.2.1-6 .8-8.8Z',
  };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function icone(id) {
    var svg = doc.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '26'); svg.setAttribute('height', '26');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'grupo__icone');
    var path = doc.createElementNS(SVGNS, 'path');
    path.setAttribute('d', ICONES[id] || ''); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.9'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  function linkExterno(classe, href, texto, extra) {
    return el('a', Object.assign({ classe: classe, href: href, rel: 'noopener', target: '_blank', texto: texto }, extra || {}));
  }

  function foto(u, classe) {
    if (u.foto && u.foto.arquivo) {
      return el('div', { classe: classe }, [el('img', {
        // Convenção: ao lado de <id>.webp (800 px) existe <id>-240.webp para as miniaturas.
        src: u.foto.arquivo.replace(/\.webp$/, '-240.webp'),
        srcset: u.foto.arquivo.replace(/\.webp$/, '-240.webp') + ' 240w, ' + u.foto.arquivo + ' 800w',
        sizes: '(min-width: 560px) 120px, 96px',
        width: '800', height: '800', loading: 'lazy', decoding: 'async',
        alt: fmt(T.fotoAlt, { cidade: u.cidade }), style: 'object-position:' + u.foto.posicao,
      })]);
    }
    return el('div', { classe: classe + ' foto--vazia', title: T.fotoEmBreve }, [el('img', {
      src: 'img/logo-vitalize-120.webp', srcset: 'img/logo-vitalize-120.webp 1x, img/logo-vitalize.webp 2x',
      width: '240', height: '61', loading: 'lazy', decoding: 'async', alt: T.logoAlt,
    })]);
  }

  // Ações de uma unidade (card e painel): WhatsApp com mensagem genérica, mapa e Instagram.
  function acoesUnidade(u, classe) {
    return el('div', { classe: classe }, [
      linkExterno('botao botao--whats', buildWhatsAppUrl(u, buildCardMessage(u)), T.cardWhatsApp, { 'data-whats': u.id }),
      linkExterno('botao botao--linha botao--mapa', buildMapsUrl(u), T.comoChegar),
      linkExterno('link-insta', instagramUrl(u), T.instagramCurto, { 'aria-label': T.cardInstagram + ' @' + u.instagram }),
    ]);
  }

  // Monta a estrutura UMA vez a partir do data.js. Depois só render() mexe em atributos e textos.
  function montar() {
    $$('[data-t]').forEach(function (n) { n.textContent = T[n.getAttribute('data-t')]; });
    $$('[data-alt]').forEach(function (n) { n.alt = T[n.getAttribute('data-alt')]; });
    $$('[data-t-aria]').forEach(function (n) { n.setAttribute('aria-label', T[n.getAttribute('data-t-aria')]); });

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
    // Bento: os grupos com mais exames ficam maiores e vêm primeiro (a lista detalhada segue a ordem do data.js).
    var porTamanho = DATA.grupos.slice().sort(function (a, b) { return b.exames.length - a.exames.length; });
    porTamanho.forEach(function (g) {
      var tam = tamanhoGrupo(g);
      grupos.appendChild(el('button', { type: 'button', classe: 'grupo grupo--' + tam, 'data-action': 'grupo', 'data-id': g.id, 'aria-pressed': 'false' }, [
        el('span', { classe: 'marca', 'aria-hidden': 'true' }),
        el('span', {}, [
          el('span', { classe: 'grupo__nome', texto: g.nome }),
          el('span', { classe: 'grupo__contagem', 'data-contagem': g.id }),
          tam === 'grande' ? el('span', { classe: 'grupo__exames', texto: g.exames.map(function (id) { return achar(DATA.exames, 'id', id).nome; }).join(' · ') }) : null,
        ]),
        icone(g.id),
      ]));
    });
    grupos.appendChild(el('a', { classe: 'duvida', 'data-slot': 'duvida', 'data-action': 'duvida', href: '#unidade' }, [
      el('span', { classe: 'duvida__titulo', texto: T.duvidaTitulo }),
      el('span', { classe: 'duvida__texto', 'data-slot': 'duvida-texto' }),
    ]));
    DATA.grupos.forEach(function (g) {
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
        acoesUnidade(u, 'card__acoes'),
      ]));
    });

    [['especialidades', T.especialidades], ['examesClinica', T.examesClinica]].forEach(function (par) {
      var ul = $('[data-slot="' + par[0] + '"]');
      par[1].forEach(function (t) { ul.appendChild(el('li', { texto: t })); });
    });

    var cidadesTexto = DATA.unidades.map(function (u) { return u.cidade; });
    cidadesTexto = cidadesTexto.slice(0, -1).join(', ') + ' e ' + cidadesTexto[cidadesTexto.length - 1];
    var porque = $('[data-slot="porque"]');
    T.porque.forEach(function (item, i) {
      var vars = { n: DATA.unidades.length, cidades: cidadesTexto };
      porque.appendChild(el('li', { classe: 'porque__item' + (i === 0 ? ' porque__item--grande' : '') }, [
        el('h3', { classe: 'porque__titulo', texto: fmt(item.titulo, vars) }),
        el('p', { classe: 'porque__texto', texto: fmt(item.texto, vars) }),
      ]));
    });

    var faq = $('[data-slot="faq"]');
    T.faq.forEach(function (item) {
      faq.appendChild(el('details', { classe: 'faq__item' }, [
        el('summary', { classe: 'faq__pergunta', texto: item.pergunta }),
        el('p', { classe: 'faq__resposta', texto: item.resposta }),
      ]));
    });

    var progresso = $('[data-slot="progresso"]');
    T.progresso.forEach(function (rotulo, i) {
      progresso.appendChild(el('span', { classe: 'progresso__passo', 'data-passo': String(i), title: rotulo }));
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
    var anterior = painelDe;
    painelDe = v.unidade.id;
    var u = v.unidade;
    var corpo = $('[data-slot="painel-corpo"]');
    corpo.textContent = '';
    corpo.appendChild(foto(u, 'painel__foto'));
    corpo.appendChild(el('div', { classe: 'painel__texto' }, [
      el('p', { classe: 'painel__nome', texto: u.rotulo }),
      el('p', { classe: 'painel__endereco', texto: u.endereco }),
    ]));
    corpo.appendChild(acoesUnidade(u, 'painel__acoes'));
    // Troca de unidade com o painel já aberto: foto e endereço deslizam do lado da unidade nova.
    if (anterior) {
      var lado = DATA.unidades.indexOf(u) > DATA.unidades.indexOf(getUnidade(anterior)) ? 1 : -1;
      animar(corpo, [{ transform: 'translateX(' + (28 * lado) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
    }
  }

  function pressed(marcados, total) {
    return marcados === 0 ? 'false' : marcados === total ? 'true' : 'mixed';
  }

  // Toda a interface é recalculada a partir do estado.
  function render() {
    var v = derivar(state);
    var porCidade = state.origem && state.origem.tipo === 'cidade';

    $$('[data-action="unidade"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(!!(porCidade && b.getAttribute('data-id') === state.unidadeId)));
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
    if (state.unidadeId !== unidadeAnterior) {
      unidadeAnterior = state.unidadeId;
      destacarCard(state.unidadeId || DATA.unidades[0].id);
      if (state.unidadeId) irParaCard(0, false);
    }

    var duvida = $('[data-slot="duvida"]');
    duvida.href = v.hrefDuvida;
    $('[data-slot="duvida-texto"]').textContent = v.unidade ? T.duvidaTexto : T.duvidaSemUnidade;
    if (v.unidade) { duvida.setAttribute('target', '_blank'); duvida.setAttribute('rel', 'noopener'); }
    else { duvida.removeAttribute('target'); duvida.removeAttribute('rel'); }

    var prep = $('[data-slot="preparo"]');
    prep.hidden = !v.preparo.mostrar;
    var ulPrep = $('[data-slot="preparo-lista"]');
    ulPrep.textContent = '';
    v.preparo.itens.forEach(function (it) {
      ulPrep.appendChild(el('li', {}, [el('strong', { texto: it.nome + ': ' }), doc.createTextNode(it.texto)]));
    });
    if (v.preparo.padrao) ulPrep.appendChild(el('li', { classe: 'pendencia', texto: v.preparo.padrao }));

    var passos = [!!v.unidade, v.totalMarcados > 0, enviou];
    $$('.progresso__passo').forEach(function (p, i) { p.classList.toggle('progresso__passo--feito', passos[i]); });

    var n = v.totalMarcados;
    $('[data-slot="barra-unidade"]').textContent = v.unidade ? fmt(T.barraPara, { cidade: v.unidade.cidade }) : T.barraSemUnidadeApoio;
    $('[data-slot="barra-contagem"]').textContent =
      n === 0 ? T.barraNenhumExame : n === 1 ? T.barraUmExame : fmt(T.barraVariosExames, { n: n });

    var botao = $('[data-slot="barra-botao"]');
    botao.href = v.hrefBarra;
    $('[data-slot="barra-texto"]').textContent = v.unidade ? T.barraEnviar : T.barraSemUnidade;
    botao.setAttribute('data-estado', v.unidade ? 'pronto' : 'sem-unidade');
    if (v.unidade) { botao.setAttribute('target', '_blank'); botao.setAttribute('rel', 'noopener'); }
    else { botao.removeAttribute('target'); botao.removeAttribute('rel'); }
  }

  // ---------- Movimento: só com Web Animations e nunca em prefers-reduced-motion ----------
  var enviou = false; // a pessoa já tocou em algum botão de WhatsApp (terceiro passo da barrinha)
  function reduzirMovimento() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function animar(alvo, quadros, duracao) {
    if (!alvo || !alvo.animate || reduzirMovimento()) return null;
    return alvo.animate(quadros, { duration: duracao, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  // O card da unidade escolhida (ou da matriz) vira o destaque: primeiro da lista e com foto grande na grade.
  function destacarCard(id) {
    var lista = cardsEl();
    var alvo = lista.querySelector('[data-card="' + id + '"]');
    if (!alvo) return;
    var ordem = [alvo].concat(DATA.unidades.filter(function (u) { return u.id !== id; })
      .map(function (u) { return lista.querySelector('[data-card="' + u.id + '"]'); }));
    ordem.forEach(function (c) {
      c.classList.toggle('card--destaque', c === alvo);
      var img = c.querySelector('.card__foto img[srcset]');
      if (img) img.setAttribute('sizes', c === alvo ? '(min-width: 760px) 420px, 96px' : '(min-width: 560px) 120px, 96px');
      lista.appendChild(c);
    });
  }

  // A cidade tocada "cresce" até virar o painel Sua unidade (FLIP).
  function crescerDe(origem, painel) {
    if (!origem || painel.hidden) return;
    var a = origem.getBoundingClientRect(), b = painel.getBoundingClientRect();
    if (!b.width || !b.height) return;
    animar(painel, [
      { transformOrigin: 'top left', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')', opacity: .3 },
      { transformOrigin: 'top left', transform: 'none', opacity: 1 },
    ], 340);
  }

  // Ao marcar exames, um "+N" voa do botão tocado até o contador da barra.
  function voarParaBarra(origem, n) {
    if (!origem || n <= 0 || reduzirMovimento() || !doc.body.animate) return;
    var destino = $('[data-slot="barra-contagem"]');
    var a = origem.getBoundingClientRect(), b = destino.getBoundingClientRect();
    var bola = el('span', { classe: 'voo', 'aria-hidden': 'true', texto: '+' + n });
    bola.style.left = (a.left + a.width / 2) + 'px';
    bola.style.top = (a.top + a.height / 2) + 'px';
    doc.body.appendChild(bola);
    var dx = b.left + 20 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    var voo = bola.animate([
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: .2 },
      { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.7)', opacity: .9 },
    ], { duration: 560, easing: 'cubic-bezier(.5,0,.3,1)' });
    voo.onfinish = function () {
      bola.remove();
      animar(destino, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260);
    };
  }

  // Seções e cards aparecem quando chegam na tela (só o que está abaixo da dobra na abertura).
  function iniciarRevelar() {
    if (reduzirMovimento() || !root.IntersectionObserver) return;
    var alvos = $$('.secao__inner > *:not(.cards), .card');
    var altura = root.innerHeight || 0;
    var io = new root.IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('visivel');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    alvos.forEach(function (n) {
      if (n.getBoundingClientRect().top < altura) return; // já visível: não esconde nada
      n.classList.add('revelar');
      io.observe(n);
    });
  }

  // ---------- Cookies e GA4: nada carrega nem é enviado sem o aceite ----------
  var CHAVE_CONSENTIMENTO = 'vitalize-cookies';
  var gaCarregado = false;

  function lerConsentimento() {
    try { return root.localStorage.getItem(CHAVE_CONSENTIMENTO); } catch (e) { return null; }
  }
  function gravarConsentimento(valor) {
    try { root.localStorage.setItem(CHAVE_CONSENTIMENTO, valor); } catch (e) { /* modo privado: vale só nesta visita */ }
  }

  function carregarGA() {
    if (gaCarregado || !gaConfigurado()) return;
    gaCarregado = true;
    var id = DATA.config.gaMeasurementId;
    root.dataLayer = root.dataLayer || [];
    root.gtag = function () { root.dataLayer.push(arguments); };
    root.gtag('js', new Date());
    root.gtag('config', id);
    var sc = doc.createElement('script');
    sc.async = true;
    sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    doc.head.appendChild(sc);
  }

  // ÚNICA porta de saída para o GA. Sem aceite (ou sem ID), não faz nada.
  function track(evento, parametros) {
    if (!gaCarregado || typeof root.gtag !== 'function') return;
    root.gtag('event', evento, parametros || {});
  }

  function mostrarAviso(mostrar) {
    $('[data-slot="cookies"]').hidden = !mostrar;
  }

  function iniciarCookies() {
    if (!gaConfigurado()) return; // sem ID real: nenhum cookie, nenhum aviso
    $('[data-slot="cookies-preferencias"]').hidden = false;
    var c = lerConsentimento();
    if (c === 'aceito') carregarGA();
    else if (c !== 'recusado') mostrarAviso(true);
  }

  function decidirCookies(aceitou) {
    gravarConsentimento(aceitou ? 'aceito' : 'recusado');
    mostrarAviso(false);
    if (aceitou) carregarGA();
    // Recusar depois de aceitar: o GA para na próxima visita (o script já carregado não é removido).
  }

  // ---------- Carrossel das unidades (só no celular; no desktop vira grade) ----------
  var unidadeAnterior; // undefined: força o primeiro destaque (matriz)
  function cardsEl() { return $('[data-slot="cards"]'); }
  function emCarrossel() { var c = cardsEl(); return c.scrollWidth > c.clientWidth + 4; }
  function indiceAtual() {
    var c = cardsEl(), itens = c.children, melhor = 0, menor = Infinity;
    for (var i = 0; i < itens.length; i++) {
      var d = Math.abs(itens[i].offsetLeft - c.offsetLeft - c.scrollLeft - parseFloat(getComputedStyle(c).scrollPaddingLeft || 0));
      if (d < menor) { menor = d; melhor = i; }
    }
    return melhor;
  }
  function irParaCard(i, suave) {
    var c = cardsEl(), item = c.children[Math.max(0, Math.min(i, c.children.length - 1))];
    if (!item || !emCarrossel()) return;
    var reduzir = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    c.scrollTo({ left: item.offsetLeft - c.offsetLeft - parseFloat(getComputedStyle(c).scrollPaddingLeft || 0), behavior: suave && !reduzir ? 'smooth' : 'auto' });
  }
  function atualizarCarrossel() {
    var mostrar = emCarrossel();
    $('[data-slot="carrossel"]').hidden = !mostrar;
    if (!mostrar) return;
    var i = indiceAtual(), n = DATA.unidades.length;
    $('[data-slot="contador"]').textContent = fmt(T.contadorCards, { n: i + 1, m: n });
    $('[data-action="anterior"]').disabled = i === 0;
    $('[data-action="proxima"]').disabled = i === n - 1;
  }

  function setState(novo) {
    state = novo;
    render();
  }

  // A localização é pedida só quando a pessoa toca no botão e fica no aparelho.
  function pedirLocalizacao() {
    setState(acoes.buscarLocalizacao(state));
    root.navigator.geolocation.getCurrentPosition(
      function (pos) {
        // Só a unidade escolhida vai ao GA; a posição nunca sai do aparelho.
        setState(acoes.localizacaoObtida(state, pos.coords.latitude, pos.coords.longitude)); mostrarPainel();
        track('unit_selected', { unit_id: state.unidadeId });
      },
      function () { setState(acoes.localizacaoFalhou(state)); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  }

  // Depois de escolher por lista ou localização, traz o painel para a vista (as cidades ficam acima).
  function mostrarPainel() {
    var p = $('[data-slot="painel"]');
    if (!p.hidden) p.scrollIntoView({ block: 'nearest' });
  }

  function marcarEnvio() { enviou = true; render(); }

  function onClick(ev) {
    var whats = ev.target.closest('[data-whats]');
    if (whats) { track('whatsapp_click', { unit_id: whats.getAttribute('data-whats'), exam_count: 0, origem: 'card' }); marcarEnvio(); }
    var alvo = ev.target.closest('[data-action]');
    if (!alvo) return;
    var id = alvo.getAttribute('data-id');
    var antes = state.exames.length;
    switch (alvo.getAttribute('data-action')) {
      case 'unidade':
        var painel = $('[data-slot="painel"]'), estavaFechado = painel.hidden;
        setState(acoes.selecionarUnidade(state, id));
        if (estavaFechado) crescerDe(alvo, painel);
        mostrarPainel(); track('unit_selected', { unit_id: id });
        break;
      case 'localizacao': pedirLocalizacao(); break;
      case 'grupo': setState(acoes.alternarGrupo(state, id)); voarParaBarra(alvo, state.exames.length - antes); break;
      case 'checkup':
        setState(acoes.alternarCheckup(state));
        voarParaBarra(alvo, state.exames.length - antes);
        if (state.exames.length === DATA.exames.length) track('checkup_complete_click', { unit_id: state.unidadeId });
        break;
      case 'duvida':
        if (!state.unidadeId) { ev.preventDefault(); irParaCidades(); break; }
        track('whatsapp_click', paramsWhatsApp(state, 'duvida')); marcarEnvio();
        break;
      case 'cookies-aceitar': decidirCookies(true); break;
      case 'cookies-recusar': decidirCookies(false); break;
      case 'cookies-preferencias': mostrarAviso(true); break;
      case 'lista': setState(acoes.alternarLista(state)); break;
      case 'anterior': irParaCard(indiceAtual() - 1, true); break;
      case 'proxima': irParaCard(indiceAtual() + 1, true); break;
    }
  }

  function onChange(ev) {
    var alvo = ev.target;
    if (alvo.getAttribute('data-action') === 'exame') {
      setState(acoes.alternarExame(state, alvo.getAttribute('data-id')));
      if (alvo.checked) voarParaBarra(alvo, 1);
    }
    if (alvo.getAttribute('data-slot') === 'vizinhas' && alvo.value) {
      setState(acoes.escolherVizinha(state, alvo.value)); mostrarPainel(); track('unit_selected', { unit_id: state.unidadeId });
    }
  }

  // Sem unidade: a âncora leva à seleção e põe o foco no primeiro botão de cidade.
  function onBarra(ev) {
    if (state.unidadeId) { track('whatsapp_click', paramsWhatsApp(state, 'barra')); marcarEnvio(); return; }
    ev.preventDefault();
    irParaCidades();
  }
  function irParaCidades() {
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

  // Os scripts ficam no <head> e a página chama VitalizeIniciar() no fim do <body>:
  // assim tudo é montado antes da primeira pintura e nada "pula" na tela (CLS).
  function iniciar() {
    if (iniciar.feito) return;
    iniciar.feito = true;
    montar();
    render();
    reservarEspaco();
    iniciarCookies();
    atualizarCarrossel();
    iniciarRevelar();
    var agendado = false;
    cardsEl().addEventListener('scroll', function () {
      if (agendado) return;
      agendado = true;
      (root.requestAnimationFrame || setTimeout)(function () { agendado = false; atualizarCarrossel(); });
    }, { passive: true });
    root.addEventListener('resize', atualizarCarrossel);
    doc.addEventListener('click', onClick);
    doc.addEventListener('change', onChange);
    $('[data-slot="barra-botao"]').addEventListener('click', onBarra);
  }

  root.VitalizeIniciar = iniciar;
  // Rede de segurança: se a chamada no fim do <body> faltar, inicia quando o HTML terminar.
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})(this);
