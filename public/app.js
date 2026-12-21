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
    return { unidadeId: null, origem: null, localizacao: 'parado', exames: [], listaAberta: false, motivo: 'exames', servico: null };
  }

  function com(s, mudancas) { return Object.assign({}, s, mudancas); }

  // Ações: recebem um estado e devolvem um NOVO estado (nada é alterado no lugar).
  var acoes = {
    // Unidade que já vem escolhida: pelo link da bio (?unidade=) ou guardada da última visita.
    unidadeInicial: function (s, id, tipo) {
      if (!getUnidade(id)) return s;
      return com(s, { unidadeId: id, origem: { tipo: tipo || 'cidade' }, localizacao: 'parado' });
    },
    escolherMotivo: function (s, id) {
      if (!achar(DATA.motivos, 'id', id)) return s;
      return com(s, { motivo: id });
    },
    // Consulta: um serviço por vez (especialidade ou exame da clínica). Tocar de novo desmarca.
    escolherServico: function (s, chave) {
      if (!servicoDe(chave)) return s;
      return com(s, { motivo: 'consulta', servico: s.servico === chave ? null : chave });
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
      return com(s, { exames: normalizarExames(lista), motivo: 'exames' });
    },
    // Grupo todo marcado -> desmarca o grupo; senão -> marca o grupo inteiro.
    alternarGrupo: function (s, id) {
      var g = getGrupo(id);
      if (!g) return s;
      var completo = g.exames.every(function (x) { return s.exames.indexOf(x) !== -1; });
      var lista = completo ? s.exames.filter(function (x) { return g.exames.indexOf(x) === -1; }) : s.exames.concat(g.exames);
      return com(s, { exames: normalizarExames(lista), motivo: 'exames' });
    },
    // Os 20 marcados -> desmarca tudo; senão -> marca os 20.
    alternarCheckup: function (s) {
      return com(s, { exames: s.exames.length === DATA.exames.length ? [] : todosIds(), motivo: 'exames' });
    },
    alternarLista: function (s) {
      return com(s, { listaAberta: !s.listaAberta });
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
      hrefBarra: unidade ? buildWhatsAppUrl(unidade, buildMensagem(unidade, s)) : '#unidade',
      hrefDuvida: unidade ? buildWhatsAppUrl(unidade, buildDuvidaMessage(unidade)) : '#unidade',
      hrefPerguntas: T.faq.map(function (item) {
        return unidade ? buildWhatsAppUrl(unidade, buildPerguntaMessage(unidade, item.pergunta)) : '#unidade';
      }),
      preparo: preparoDe(s.exames),
      listaAberta: s.listaAberta,
      motivo: s.motivo,
      servico: s.servico,
      resumo: resumoBarra(s),
    };
  }

  // O que a barra mostra embaixo do nome da cidade, conforme o motivo.
  function resumoBarra(s) {
    var T = DATA.textos, n = s.exames.length;
    if (s.motivo === 'pedido') return T.barraPedido;
    if (s.motivo === 'coleta') return T.barraColeta;
    if (s.motivo === 'consulta') {
      var sv = servicoDe(s.servico);
      return sv ? fmt(T.barraConsultaCom, { servico: sv.nome }) : T.barraConsulta;
    }
    return n === 0 ? T.barraNenhumExame : n === 1 ? T.barraUmExame : fmt(T.barraVariosExames, { n: n });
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

  // Mensagem da barra: depende do motivo escolhido no passo 2.
  function buildMensagem(unidade, s) {
    var m = DATA.mensagens;
    if (s.motivo === 'pedido') return comOrigem(comCidade(m.pedido, unidade));
    if (s.motivo === 'coleta') return comOrigem(comCidade(m.coleta, unidade));
    if (s.motivo === 'consulta') {
      var sv = servicoDe(s.servico);
      if (!sv) return comOrigem(comCidade(m.consultaSemServico, unidade));
      var servico = fmt(sv.tipo === 'esp' ? m.consultaEspecialidade : m.consultaExame, { nome: sv.tipo === 'esp' ? sv.nome.toLowerCase() : sv.nome });
      return comOrigem(comCidade(m.consulta, unidade).replace('{servico}', servico));
    }
    return buildMessage(unidade, s.exames);
  }

  function buildPerguntaMessage(unidade, pergunta) {
    return comOrigem(comCidade(DATA.mensagens.pergunta, unidade).replace('{pergunta}', pergunta));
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
  function preparoDe(exameIds) {
    var ids = normalizarExames(exameIds || []);
    var por = (DATA.preparo && DATA.preparo.porExame) || {};
    var itens = ids.filter(function (id) { return por[id]; })
      .map(function (id) { return { nome: achar(DATA.exames, 'id', id).nome, texto: por[id] }; });
    var semInstrucao = ids.some(function (id) { return !por[id]; });
    var padrao = semInstrucao ? semPendencia(DATA.preparo.padrao, DATA.textos.semPendencia.preparo) : '';
    return { mostrar: ids.length > 0, itens: itens, padrao: padrao };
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
    // motivo vai ao GA (exames, pedido, consulta, coleta); a especialidade e os exames NÃO vão (dado de saúde).
    var exames = origem === 'barra' && s.motivo === 'exames' ? s.exames.length : 0;
    return { unit_id: s.unidadeId, exam_count: exames, origem: origem, motivo: origem === 'barra' ? s.motivo : origem };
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
  // Ícones das especialidades e exames da clínica (pelo nome no data.js). Nome sem ícone: usa o "geral".
  var ICONES_SERVICO = {
    'Clínico geral': 'M8 3.5v5a4 4 0 0 0 8 0v-5M12 12.5v3a4 4 0 0 0 8 0v-1.5M20 12.5a1.5 1.5 0 1 0 0-.01',
    'Pediatria': 'M12 4.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M9.5 6.5l-2-2M14.5 6.5l2-2',
    'Dermatologia': 'M12 3.5c-3 4-6 7.4-6 10.9a6 6 0 0 0 12 0c0-3.5-3-6.9-6-10.9ZM9.5 14.5h.01M13 12h.01M13.5 16.5h.01',
    'Nutrição': 'M12 7c-1.5-2-5-2.2-6.3.8C4.4 11 6.5 18.5 9.5 19.5c1 .4 1.7-.3 2.5-.3s1.5.7 2.5.3c3-1 5.1-8.5 3.8-11.7C17 4.8 13.5 5 12 7ZM12 7c0-1.8.8-3 2.5-3.5',
    'Psicologia': 'M12 20v-3.5M9 16.5c-3.5 0-5-2.5-5-5.5a7 7 0 0 1 14 0v1.5l1.5 2.5H18v1.5H9ZM11 8.5a2 2 0 1 1 2 2v1',
    'Eletrocardiograma': 'M3 12.5h4l2-5 3 10 2.5-7 1.5 2h5',
    'Holter e MAPA 24h': 'M12 4.5a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8.5v4l2.5 2',
    'Espirometria': 'M12 3.5v7M12 10.5c-1-1.5-6-2-7 3s0 6.5 2.5 6.5 4.5-3 4.5-6.5M12 10.5c1-1.5 6-2 7 3s0 6.5-2.5 6.5-4.5-3-4.5-6.5',
    'Ultrassonografias': 'M5 7.5a9 9 0 0 1 14 0M7.5 10.5a5.5 5.5 0 0 1 9 0M12 13.5v6M9.5 19.5h5',
    'Citologia': 'M10 3.5h4M11 3.5v5L6.5 17a2 2 0 0 0 1.8 3h7.4a2 2 0 0 0 1.8-3L13 8.5v-5M8.5 14.5h7',
  };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function iconeServico(nome) {
    var svg = icone('geral'); svg.setAttribute('class', 'servico__icone');
    if (ICONES_SERVICO[nome]) svg.firstChild.setAttribute('d', ICONES_SERVICO[nome]);
    return svg;
  }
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
      width: '240', height: '61', loading: 'lazy', decoding: 'async', alt: '', // decorativo: o nome da unidade já está no card
    })]);
  }

  // Uma saída principal só (a barra): o painel e os cards não abrem WhatsApp nem Instagram.
  // Card: "Escolher esta unidade" (leva ao passo 2) e "Como chegar". Painel: só "Como chegar".
  function acoesUnidade(u, classe, comEscolher) {
    return el('div', { classe: classe }, [
      comEscolher ? el('button', { type: 'button', classe: 'botao botao--escolher', 'data-action': 'unidade', 'data-id': u.id, 'data-origem': 'card', 'aria-pressed': 'false', texto: T.cardEscolher }) : null,
      linkExterno('botao botao--linha botao--mapa', buildMapsUrl(u), T.comoChegar),
    ]);
  }

  // Texto da página, sem colchetes de pendência para o visitante (ver config.mostrarPendencias).
  function tx(chave) { return semPendencia(T[chave], (T.semPendencia || {})[chave]); }

  // Monta a estrutura UMA vez a partir do data.js. Depois só render() mexe em atributos e textos.
  // ---------- Mapa das unidades (região do Agreste, com Alagoas inteira no canto) ----------
  // Pontos pelo centro de cada cidade (coordenadas do data.js). Cada ponto é um botão que escolhe a unidade.
  function montarMapa() {
    var alvo = $('[data-slot="mapa"]'), G = root.VITALIZE_MAPA;
    if (!alvo || !G) return;
    var j = G.janela, cosLat = Math.cos(((j.norte + j.sul) / 2) * Math.PI / 180);
    var W = 400, k = W / ((j.leste - j.oeste) * cosLat), H = Math.round((j.norte - j.sul) * k);
    function px(lon, lat) { return [(lon - j.oeste) * cosLat * k, (j.norte - lat) * k]; }
    function caminho(f) { return G.contorno.map(function (p, i) { var q = f(p[0], p[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z'; }
    function svgEl(tag, a) { var n = doc.createElementNS(SVGNS, tag); for (var c in a) n.setAttribute(c, a[c]); return n; }

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mapa__desenho', 'aria-hidden': 'true', focusable: 'false' });
    var defs = svgEl('defs', {});
    var pad = svgEl('pattern', { id: 'mapa-pontos', width: '10', height: '10', patternUnits: 'userSpaceOnUse' });
    pad.appendChild(svgEl('circle', { cx: '1.5', cy: '1.5', r: '1.1', class: 'mapa__ponto-grade' }));
    defs.appendChild(pad); svg.appendChild(defs);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: W, height: H, class: 'mapa__fundo' }));
    svg.appendChild(svgEl('path', { d: caminho(px), class: 'mapa__estado' }));
    svg.appendChild(svgEl('path', { d: caminho(px), class: 'mapa__grade', fill: 'url(#mapa-pontos)' }));
    var matriz = DATA.unidades[0], m = px(matriz.coordenadas.lon, matriz.coordenadas.lat);
    DATA.unidades.forEach(function (u, i) {
      var p = px(u.coordenadas.lon, u.coordenadas.lat);
      if (i) svg.appendChild(svgEl('line', { x1: m[0], y1: m[1], x2: p[0], y2: p[1], class: 'mapa__linha' }));
    });
    DATA.unidades.forEach(function (u) {
      var p = px(u.coordenadas.lon, u.coordenadas.lat);
      svg.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: 14, class: 'mapa__halo' }));
    });

    // Alagoas inteira, pequena, com o retângulo da região mostrada
    var b = G.contorno.reduce(function (a, p) { return [Math.min(a[0], p[0]), Math.max(a[1], p[0]), Math.max(a[2], p[1]), Math.min(a[3], p[1])]; }, [180, -180, -90, 90]);
    var kM = 96 / ((b[1] - b[0]) * cosLat), hM = Math.round((b[2] - b[3]) * kM);
    function pxM(lon, lat) { return [(lon - b[0]) * cosLat * kM, (b[2] - lat) * kM]; }
    var mini = svgEl('svg', { viewBox: '-2 -2 100 ' + (hM + 4), class: 'mapa__mini', 'aria-hidden': 'true', focusable: 'false' });
    mini.appendChild(svgEl('path', { d: caminho(pxM), class: 'mapa__mini-estado' }));
    var a1 = pxM(j.oeste, j.norte), a2 = pxM(j.leste, j.sul);
    mini.appendChild(svgEl('rect', { x: a1[0], y: a1[1], width: a2[0] - a1[0], height: a2[1] - a1[1], rx: 2, class: 'mapa__mini-janela' }));

    var pinos = el('ul', { classe: 'mapa__pinos', 'aria-label': T.mapaTitulo });
    DATA.unidades.forEach(function (u) {
      var p = px(u.coordenadas.lon, u.coordenadas.lat), lado = (G.rotulos && G.rotulos[u.id]) || 'd';
      pinos.appendChild(el('li', { classe: 'mapa__pino mapa__pino--' + lado, style: 'left:' + (p[0] / W * 100).toFixed(2) + '%;top:' + (p[1] / H * 100).toFixed(2) + '%' }, [
        el('button', { type: 'button', classe: 'mapa__botao', 'data-action': 'unidade', 'data-id': u.id, 'data-origem': 'mapa', 'aria-pressed': 'false' }, [
          el('span', { classe: 'mapa__marca', 'aria-hidden': 'true' }),
          el('span', { classe: 'mapa__nome', texto: u.cidade }),
        ]),
      ]));
    });

    alvo.appendChild(el('div', { classe: 'mapa__cabecalho' }, [
      el('h3', { classe: 'mapa__titulo', texto: T.mapaTitulo }),
      el('p', { classe: 'mapa__apoio', texto: T.mapaApoio }),
    ]));
    alvo.appendChild(el('div', { classe: 'mapa__area', style: 'aspect-ratio:' + W + '/' + H }, [svg, pinos, mini]));
    alvo.appendChild(el('p', { classe: 'mapa__nota', texto: T.mapaNota }));
  }

  // ---------- Dados estruturados (JSON-LD, Schema.org) a partir do data.js ----------
  // Gerados aqui para não repetir dados no HTML. URLs absolutas a partir do endereço atual
  // (funciona no domínio da Vercel e no domínio próprio, quando houver).
  function montarJsonLd() {
    if (!doc.head || !root.location) return;
    var base = root.location.origin + '/';
    var org = {
      '@type': 'MedicalOrganization',
      '@id': base + '#vitalize',
      name: T.logoAlt,
      url: base,
      logo: base + 'img/apple-touch-icon.png',
      image: base + 'img/og.png',
      description: DATA.seo && DATA.seo.descricao,
      areaServed: { '@type': 'State', name: 'Alagoas' },
      department: [],
    };
    var grafo = [org];
    DATA.unidades.forEach(function (u) {
      var partes = u.endereco.split(' · CEP ');
      var local = {
        '@type': ['MedicalClinic', 'DiagnosticLab'],
        '@id': base + '#unidade-' + u.id,
        name: T.logoAlt + ' · ' + u.cidade,
        url: base + '?' + DATA.config.parametroUnidade + '=' + u.id,
        image: u.foto && u.foto.arquivo ? base + u.foto.arquivo : undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress: partes[0],
          addressLocality: u.cidade,
          addressRegion: 'AL',
          postalCode: partes[1] || undefined,
          addressCountry: 'BR',
        },
        sameAs: ['https://www.instagram.com/' + u.instagram + '/'],
        telephone: u.whatsapp.modo === 'numero' && u.whatsapp.numero ? '+' + u.whatsapp.numero : undefined,
        parentOrganization: { '@id': org['@id'] },
      };
      org.department.push({ '@id': local['@id'] });
      grafo.push(local);
    });
    var tag = doc.createElement('script');
    tag.type = 'application/ld+json';
    tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo });
    doc.head.appendChild(tag);
  }

  function montar() {
    montarJsonLd();
    montarMapa();
    $$('[data-t]').forEach(function (n) {
      var t = tx(n.getAttribute('data-t'));
      n.textContent = fmt(t, { n: DATA.unidades.length });
      if (t === '') n.hidden = true;
    });
    $$('[data-alt]').forEach(function (n) { n.alt = T[n.getAttribute('data-alt')]; });
    $$('[data-t-aria]').forEach(function (n) { n.setAttribute('aria-label', T[n.getAttribute('data-t-aria')]); });

    var cidadesTexto = DATA.unidades.map(function (u) { return u.cidade; });
    var faixa = $('[data-slot="faixa"]');
    T.faixa.forEach(function (t) { faixa.appendChild(el('li', { texto: fmt(t, { n: DATA.unidades.length }) })); });

    var como = $('[data-slot="como"]');
    if (como) T.como.forEach(function (t) { como.appendChild(el('li', { texto: t })); });

    var motivos = $('[data-slot="motivos"]');
    DATA.motivos.forEach(function (m) {
      motivos.appendChild(el('button', { type: 'button', classe: 'motivo', 'data-action': 'motivo', 'data-id': m.id, 'aria-pressed': 'false' }, [
        el('span', { classe: 'motivo__nome', texto: m.nome }),
        el('span', { classe: 'motivo__apoio', texto: m.apoio }),
      ]));
    });
    var passos = $('[data-slot="pedido-passos"]');
    T.pedidoPassos.forEach(function (t) { passos.appendChild(el('li', { texto: t })); });
    servicos().forEach(function (sv) {
      $('[data-slot="servicos-' + sv.tipo + '"]').appendChild(el('button', {
        type: 'button', classe: 'servico', 'data-action': 'servico', 'data-id': sv.chave, 'aria-pressed': 'false',
      }, [iconeServico(sv.nome), el('span', { classe: 'servico__nome', texto: sv.nome })]));
    });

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
        acoesUnidade(u, 'card__acoes', true),
      ]));
    });

    var insta = $('[data-slot="instagrams"]');
    DATA.unidades.forEach(function (u, i) {
      if (i) insta.appendChild(doc.createTextNode(' · '));
      insta.appendChild(linkExterno('link-insta', instagramUrl(u), u.cidade, { 'aria-label': T.cardInstagram + ' @' + u.instagram }));
    });

    // Perguntas frequentes: cada resposta tem o seu "Perguntar no WhatsApp" (mensagem com a pergunta).
    var faq = $('[data-slot="faq"]');
    T.faq.forEach(function (item, i) {
      faq.appendChild(el('details', { classe: 'faq__item' }, [
        el('summary', { classe: 'faq__pergunta', texto: item.pergunta }),
        el('p', { classe: 'faq__resposta', texto: semPendencia(item.resposta, item.semPendencia) }),
        el('a', { classe: 'faq__whats', 'data-slot': 'faq-link', 'data-action': 'pergunta', 'data-i': String(i), href: '#unidade' }),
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
    corpo.appendChild(acoesUnidade(u, 'painel__acoes', false));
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
      var eCard = b.getAttribute('data-origem') === 'card', eMapa = b.getAttribute('data-origem') === 'mapa';
      var on = !!((porCidade || eCard || eMapa) && b.getAttribute('data-id') === state.unidadeId);
      b.setAttribute('aria-pressed', String(on));
      if (eCard) b.textContent = on ? T.cardEscolhida : T.cardEscolher;
    });
    $$('[data-action="motivo"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === v.motivo)); });
    $$('[data-motivo-painel]').forEach(function (p) { p.hidden = p.getAttribute('data-motivo-painel') !== v.motivo; });
    $$('[data-action="servico"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-id') === v.servico)); });
    $$('[data-slot="faq-link"]').forEach(function (a) {
      a.href = v.hrefPerguntas[+a.getAttribute('data-i')];
      a.textContent = v.unidade ? T.faqPerguntar : T.faqSemUnidade;
      if (v.unidade) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      else { a.removeAttribute('target'); a.removeAttribute('rel'); }
    });
    $('[data-slot="vizinhas"]').value = v.vizinhaEscolhida;
    // "Não achou sua cidade?" abre sozinho quando a unidade veio da lista de vizinhas ou da localização.
    var caixa = $('[data-slot="outra-caixa"]');
    if (caixa && (v.vizinhaEscolhida || state.localizacao !== 'parado' || (state.origem && state.origem.tipo === 'gps'))) caixa.open = true;
    var botaoLoc = $('[data-action="localizacao"]');
    botaoLoc.disabled = v.buscando;
    botaoLoc.setAttribute('aria-busy', String(v.buscando));
    $('[data-slot="aviso-localizacao"]').textContent = v.avisoLocalizacao;
    renderPainel(v);

    $$('[data-action="checkup"]').forEach(function (b) { b.setAttribute('aria-pressed', pressed(v.totalMarcados, DATA.exames.length)); });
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

    var passos = [!!v.unidade, v.motivo !== 'exames' || v.totalMarcados > 0, enviou];
    $$('.progresso__passo').forEach(function (p, i) { p.classList.toggle('progresso__passo--feito', passos[i]); });

    $('[data-slot="barra-unidade"]').textContent = v.unidade ? fmt(T.barraPara, { cidade: v.unidade.cidade }) : T.barraSemUnidadeApoio;
    $('[data-slot="barra-contagem"]').textContent = v.resumo;

    $('[data-slot="barra-texto"]').textContent = v.unidade ? T.barraEnviar : T.barraSemUnidade;
    var agendaTexto = $('[data-slot="agenda-texto"]');
    if (agendaTexto) agendaTexto.textContent = v.unidade ? T.barraEnviar : T.agendaSemUnidade;
    var agendaResumo = $('[data-slot="agenda-resumo"]');
    if (agendaResumo) agendaResumo.textContent = v.unidade ? fmt(T.barraPara, { cidade: v.unidade.cidade }) + ' · ' + v.resumo : '';
    $$('[data-slot="barra-botao"], [data-slot="agenda-botao"]').forEach(function (botao) {
      botao.href = v.hrefBarra;
      botao.setAttribute('data-estado', v.unidade ? 'pronto' : 'sem-unidade');
      if (v.unidade) { botao.setAttribute('target', '_blank'); botao.setAttribute('rel', 'noopener'); }
      else { botao.removeAttribute('target'); botao.removeAttribute('rel'); }
    });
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
        setState(acoes.localizacaoObtida(state, pos.coords.latitude, pos.coords.longitude)); guardarUnidade(state.unidadeId); irParaPasso2();
        track('unit_selected', { unit_id: state.unidadeId });
      },
      function () { setState(acoes.localizacaoFalhou(state)); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  }

  // Depois de escolher a unidade (cidade, lista, localização ou card), a página desce sozinha para o passo 2.
  // Uma pausa curta deixa a pessoa ver a escolha marcada antes de rolar.
  var timerPasso2 = null;
  function irParaPasso2() {
    clearTimeout(timerPasso2);
    timerPasso2 = setTimeout(function () {
      var alvo = $('#titulo-precisa');
      var caixa = alvo.getBoundingClientRect(), barra = $('[data-slot="barra"]');
      var livre = (root.innerHeight || 0) - (barra ? barra.offsetHeight + 20 : 0);
      if (caixa.top >= 0 && caixa.bottom + 200 <= livre) return;
      var topo = alvo.getBoundingClientRect().top + (root.scrollY || root.pageYOffset || 0) - 16;
      root.scrollTo({ top: topo, behavior: reduzirMovimento() ? 'auto' : 'smooth' });
    }, 420);
  }

  // ---------- Unidade inicial: link da bio (?unidade=igaci) ou a última escolhida neste aparelho ----------
  var CHAVE_UNIDADE = 'vitalize-unidade';
  function guardarUnidade(id) {
    try { if (id) root.localStorage.setItem(CHAVE_UNIDADE, id); } catch (e) { /* modo privado: sem memória */ }
  }
  function unidadeDaUrl() {
    try {
      var m = new RegExp('[?&]' + DATA.config.parametroUnidade + '=([^&#]+)').exec(root.location.search || '');
      return m ? decodeURIComponent(m[1]).toLowerCase() : null;
    } catch (e) { return null; }
  }
  function unidadeGuardada() {
    try { return root.localStorage.getItem(CHAVE_UNIDADE); } catch (e) { return null; }
  }
  function aplicarUnidadeInicial() {
    var daUrl = unidadeDaUrl();
    if (daUrl && getUnidade(daUrl)) { state = acoes.unidadeInicial(state, daUrl, 'cidade'); guardarUnidade(daUrl); return 'link'; }
    var salva = unidadeGuardada();
    if (salva && getUnidade(salva)) { state = acoes.unidadeInicial(state, salva, 'cidade'); return 'salva'; }
    return null;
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
        if (estavaFechado && alvo.getAttribute('data-origem') !== 'card') crescerDe(alvo, painel);
        guardarUnidade(id); irParaPasso2(); track('unit_selected', { unit_id: id });
        break;
      case 'motivo':
        setState(acoes.escolherMotivo(state, id));
        track('motivo_selected', { unit_id: state.unidadeId, motivo: id });
        if (alvo.hasAttribute('data-subir')) subirParaCartao();
        break;
      case 'servico': setState(acoes.escolherServico(state, id)); break;
      case 'pergunta':
        if (!state.unidadeId) { ev.preventDefault(); irParaCidades(); break; }
        track('whatsapp_click', paramsWhatsApp(state, 'faq')); marcarEnvio();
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
      setState(acoes.escolherVizinha(state, alvo.value)); guardarUnidade(state.unidadeId); irParaPasso2(); track('unit_selected', { unit_id: state.unidadeId });
    }
  }

  // Sem unidade: a âncora leva à seleção e põe o foco no primeiro botão de cidade.
  function onBarra(ev) {
    if (state.unidadeId) { track('whatsapp_click', paramsWhatsApp(state, 'barra')); marcarEnvio(); return; }
    ev.preventDefault();
    irParaCidades();
  }
  // Botões "Quero…" fora do cartão: marcam o motivo e voltam ao cartão, com o foco
  // no botão principal (ou na 1ª cidade, se ainda não há unidade).
  function subirParaCartao() {
    var cartao = $('#unidade');
    cartao.scrollIntoView({ block: 'start', behavior: reduzirMovimento() ? 'auto' : 'smooth' });
    var foco = state.unidadeId ? $('[data-slot="agenda-botao"]') : $('[data-action="unidade"]');
    if (foco) foco.focus({ preventScroll: true });
  }
  function irParaCidades() {
    $('#unidade').scrollIntoView({ block: 'start', behavior: reduzirMovimento() ? 'auto' : 'smooth' });
    var primeiro = $('[data-action="unidade"]');
    if (primeiro) primeiro.focus({ preventScroll: true });
    chamarAtencao($('[data-slot="cidades"]'));
  }
  // Feedback de "falta isto": os botões de cidade brilham uma vez (sem movimento se a pessoa pediu menos movimento).
  function chamarAtencao(alvo) {
    if (!alvo) return;
    alvo.classList.remove('chamar');
    void alvo.offsetWidth; // reinicia a animação
    alvo.classList.add('chamar');
    setTimeout(function () { alvo.classList.remove('chamar'); }, 1400);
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
    var inicial = aplicarUnidadeInicial();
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
    $$('[data-slot="barra-botao"], [data-slot="agenda-botao"]').forEach(function (b) { b.addEventListener('click', onBarra); });
    if (inicial) track('unit_selected', { unit_id: state.unidadeId, origem: inicial });
  }

  root.VitalizeIniciar = iniciar;
  // Rede de segurança: se a chamada no fim do <body> faltar, inicia quando o HTML terminar.
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})(this);
