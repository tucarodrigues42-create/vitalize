/* Vitalize — tela do site. Monta a página a partir do data.js e redesenha tudo a partir do estado (app.js). */
(function () {
  'use strict';
  var A = window.VitalizeApp, D = A.DATA, T = D.textos, E = D.estudio, acoes = A.acoes;
  var estado = A.createState();
  var calmo = matchMedia('(prefers-reduced-motion: reduce)');
  function $(id) { return document.getElementById(id); }
  function todos(sel, f) { document.querySelectorAll(sel).forEach(f); }
  function el(tag, props, filhos) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'texto') n.textContent = props[k]; else n.setAttribute(k, props[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.append(f); });
    return n;
  }
  // "Check-up" e "CEP 00000-000" não quebram no meio.
  function inteiro(tag, classe, t) {
    return el(tag, { class: classe }, t.split(/(CEP [\d-]+|\S+-\S+)/).map(function (p, i) { return i % 2 ? el('span', { class: 'junto', texto: p }) : p; }));
  }
  function troca(t, v) { return t.replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  // Vetor de linhas; *linha* vira itálico fino.
  function linhas(n, v) {
    [].concat(v).forEach(function (l) {
      var it = /^\*(.+)\*$/.exec(l);
      n.append(el(it ? 'em' : 'span', { texto: (it ? it[1] : l) + ' ' }));
    });
  }
  var DESENHOS = {
    seta: 'M7 17 17 7M8 7h9v9', mais: 'M12 5v14M5 12h14', desce: 'M12 5v14M6 13l6 6 6-6', antes: 'm15 6-6 6 6 6', depois: 'm9 6 6 6-6 6', baixo: 'm6 9 6 6 6-6', fecha: 'M6 6l12 12M18 6 6 18', certo: 'm5 12.500 4.500 4.500L19 7.500',
    zap: 'M4 20l1.300-4.200A8.300 8.300 0 1 1 8.400 18.800Z',
  };
  function icone(nome) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icone icone--' + nome); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', DESENHOS[nome]); s.append(p); return s;
  }
  function externo(classe, texto, href, extra) {
    return el('a', Object.assign({ class: classe, href: href, target: '_blank', rel: 'noopener' }, extra || {}), [texto, icone('seta')]);
  }

  // ---------- Montagem (uma vez) ----------
  function montar() {
    todos('[data-t]', function (n) { n.textContent = A.semPendencia(T[n.dataset.t], (T.semPendencia || {})[n.dataset.t]); });
    todos('[data-e]', function (n) { linhas(n, E[n.dataset.e]); });
    T.menu.forEach(function (m) { $('menu').append(el('a', { href: '#' + m.id, texto: m.nome })); });
    $('menu').append(el('a', { class: 'botao botao--ouro', href: '#unidade', 'data-zap': 'barra', texto: E.agendar }));

    D.unidades.forEach(function (u) {
      $('cidades').append(el('button', { type: 'button', class: 'cidade', 'data-acao': 'cidade', 'data-id': u.id, texto: u.cidade }));
    });
    $('vizinhas').append(el('option', { value: '', texto: T.outraCidadeOpcao }));
    D.cidadesVizinhas.forEach(function (c) { $('vizinhas').append(el('option', { value: c.nome, texto: c.nome })); });
    E.fatos.forEach(function (f) { $('fatos').append(el('div', {}, [el('dt', { texto: f[1] }), el('dd', { texto: f[0] })])); });
    for (var i = 0; i < 3; i++) E.faixa.forEach(function (t) { $('faixa').append(el('span', { texto: t })); });

    $('localizar').hidden = !('geolocation' in navigator);
    D.caminhos.forEach(function (c) {
      var dentro = [el('span', {}, [el('strong', { texto: c.nome }), el('span', { texto: c.apoio })])];
      $('caminhos').append(c.para
        ? el('a', { class: 'caminho', href: '#' + c.para }, dentro.concat(icone('desce')))
        : el('button', { type: 'button', class: 'caminho', id: 'tem-pedido', 'data-acao': 'pedido' }, dentro.concat(el('i', { class: 'caixa' }))));
    });
    E.completoPontos.forEach(function (p) { $('pontos').append(el('li', {}, [icone('certo'), p])); });
    D.checkups.forEach(function (c) {
      $('pessoas').append(el('button', { type: 'button', class: 'pessoa', 'data-acao': 'pessoa', 'data-id': c.id }, [
        el('span', { class: 'pessoa__palco', 'data-quadros': c.quadros, 'data-folha': c.folha || '' }, [el('img', { class: 'pessoa__parado', src: c.imagem, width: 480, height: 565, alt: '' })]),
        el('strong', { texto: c.nome }), el('span', { class: 'pessoa__apoio', texto: c.apoio }), el('span', { class: 'pessoa__acao' }),
      ]));
    });
    $('card-pergunta').textContent = E.card.pergunta; $('card-checkup').textContent = E.card.checkup;
    $('card-fechar').append(icone('fecha')); $('card-fechar').setAttribute('aria-label', E.card.fechar);
    D.checkups.forEach(function (c) {
      $('card-pessoas').append(el('button', { type: 'button', class: 'mini', 'data-acao': 'pessoa', 'data-id': c.id }, [
        el('img', { src: c.imagem, width: 480, height: 565, alt: '', loading: 'lazy' }), el('strong', { texto: c.nome })]));
    });
    E.card.opcoes.forEach(function (o) {
      var dentro = [el('span', {}, [el('strong', { texto: o.nome }), el('span', { texto: o.apoio })])];
      $('card-opcoes').append(o.para
        ? el('a', { class: 'caminho', href: '#' + o.para }, dentro.concat(icone('depois')))
        : el('button', { type: 'button', class: 'caminho', 'data-acao': o.marca }, dentro.concat(el('i', { class: 'caixa' }))));
    });
    // Na tela, os dois grupos maiores vêm primeiro: enchem a coluna da esquerda no computador.
    D.grupos.slice().sort(function (a, b) { return (b.exames.length > 3) - (a.exames.length > 3); }).forEach(function (g) {
      var lista = el('ul', { id: 'lista-' + g.id });
      g.exames.forEach(function (id) {
        var ex = D.exames.find(function (e) { return e.id === id; });
        lista.append(el('li', {}, [el('label', {}, [el('input', { type: 'checkbox', id: 'ex-' + id, 'data-exame': id }), el('span', { texto: ex.nome })])]));
      });
      $('grupos').append(el('section', { class: 'grupo', 'data-grupo': g.id }, [
        el('div', { class: 'grupo__topo' }, [
          el('h4', {}, [el('button', { type: 'button', class: 'grupo__ver', 'aria-expanded': 'false', 'aria-controls': 'lista-' + g.id, 'data-acao': 'ver' }, [
            el('span', {}, [inteiro('strong', 'grupo__nome', g.nome), el('span', { class: 'grupo__conta' })]), icone('baixo'),
          ])]),
          el('button', { type: 'button', class: 'botao botao--linha botao--menor', 'data-acao': 'grupo', 'data-id': g.id }),
        ]),
        lista,
      ]));
    });
    A.servicos().forEach(function (s) {
      $('linhas-' + s.tipo).append(el('button', { type: 'button', class: 'linha', 'data-acao': 'servico', 'data-id': s.chave }, [el('span', { texto: s.nome }), icone('certo'), icone('mais')]));
    });
    D.unidades.forEach(function (u) {
      var foto = u.foto.arquivo
        ? el('img', { class: 'loja__foto', src: u.foto.arquivo, width: 800, height: 800, loading: 'lazy', alt: troca(T.fotoAlt, { cidade: u.cidade }), style: 'object-position:' + u.foto.posicao })
        : el('div', { class: 'loja__foto loja__foto--sem', 'aria-hidden': 'true' }, [el('strong', { texto: u.cidade }), el('img', { src: 'img/logo-vitalize@2x.webp', width: 480, height: 122, alt: '', loading: 'lazy' })]);
      $('lojas').append(el('li', { class: 'loja', 'data-loja': u.id }, [
        foto, el('h3', { class: 'medio', texto: u.cidade }), inteiro('p', 'suave', u.endereco),
        externo('botao botao--linha loja__zap', T.cardWhatsApp, '#'),
        el('p', { class: 'loja__links' }, [
          externo('risco', T.comoChegar, A.buildMapsUrl(u), { 'aria-label': T.comoChegar + ', ' + u.cidade }),
          externo('risco', T.instagramCurto, A.instagramUrl(u), { 'aria-label': 'Instagram, ' + u.cidade }),
        ]),
      ]));
      $('rodape-unidades').append(el('li', {}, [el('strong', { texto: u.cidade }), inteiro('span', 'suave', u.endereco)]));
    });
    T.faq.forEach(function (f, i) {
      $('faq').append(el('details', { class: 'pergunta' }, [
        el('summary', {}, [el('span', { texto: f.pergunta }), icone('baixo')]),
        el('p', { class: 'suave', texto: A.semPendencia(f.resposta, f.semPendencia) }),
        el('a', { class: 'risco', href: '#unidade', 'data-zap': 'faq', 'data-i': i }),
      ]));
    });
    $('lojas-antes').append(icone('antes')); $('lojas-antes').setAttribute('aria-label', E.anterior);
    $('lojas-depois').append(icone('depois')); $('lojas-depois').setAttribute('aria-label', E.proxima);
    $('rodape-texto').textContent = A.semPendencia(T.rodape, T.semPendencia.rodape);
  }

  // ---------- Desenho (a cada mudança) ----------
  // Sem unidade, todo botão de WhatsApp vira âncora para as cidades e NÃO abre o WhatsApp.
  function apontar(a, href, temUnidade) {
    a.setAttribute('href', href);
    if (temUnidade) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
    else { a.removeAttribute('target'); a.removeAttribute('rel'); }
  }
  function marcar(n, sim) { n.setAttribute('aria-pressed', sim ? 'true' : 'false'); }
  // O título muda para quem já chega com a cidade escolhida. Só é refeito quando muda, para não repetir a entrada.
  var tituloAtual = '';
  function titulo(direto, u) {
    var chave = direto ? u.id : 'geral';
    if (chave === tituloAtual) return;
    tituloAtual = chave; $('t-inicio').replaceChildren();
    linhas($('t-inicio'), direto ? E.tituloDireto.map(function (l) { return troca(l, { cidade: u.cidade }); }) : E.titulo);
  }
  // A unidade escolhida passa a ser a primeira da lista; as outras seguem a ordem do data.js.
  var primeiraLoja = null;
  function ordenarLojas(id) {
    if (id === primeiraLoja) return;
    primeiraLoja = id;
    D.unidades.slice().sort(function (a, b) { return (b.id === id) - (a.id === id); }).forEach(function (u) {
      $('lojas').append(document.querySelector('[data-loja="' + u.id + '"]'));
    });
    $('lojas').scrollLeft = 0; contarLojas();
  }
  function lojaAtual() {
    var l = $('lojas'), passo = l.children[1].offsetLeft - l.children[0].offsetLeft;
    return l.scrollLeft >= l.scrollWidth - l.clientWidth - 4 && l.scrollLeft > 0 ? l.children.length - 1 : Math.round(l.scrollLeft / passo);
  }
  function contarLojas() {
    var i = lojaAtual(), total = D.unidades.length;
    $('lojas-conta').textContent = troca(E.posicao, { n: i + 1, m: total });
    $('lojas-antes').disabled = i === 0; $('lojas-depois').disabled = i === total - 1;
  }
  // Card da cidade: a foto só é trocada quando a unidade muda.
  function desenharCard(v, u) {
    $('card-marca').textContent = v.painelTitulo; $('card-cidade').textContent = troca(E.card.unidade, { cidade: u.cidade });
    if ($('card-endereco').textContent !== u.endereco) {
      $('card-endereco').replaceChildren(inteiro('span', '', u.endereco));
      $('card-foto').replaceChildren(u.foto.arquivo
        ? el('img', { src: u.foto.arquivo, width: 800, height: 800, alt: troca(T.fotoAlt, { cidade: u.cidade }), style: 'object-position:' + u.foto.posicao })
        : el('strong', { texto: u.cidade.charAt(0), 'aria-hidden': 'true' }));
    }
    todos('.mini', function (b) { marcar(b, v.checkups.indexOf(b.dataset.id) !== -1); });
    marcar(document.querySelector('#card-opcoes [data-acao=pedido]'), v.pedido);
    marcar(document.querySelector('#card-opcoes [data-acao=coleta]'), v.coleta);
    $('card-resumo').textContent = v.temPedido ? v.resumo : '';
    $('card-zap').replaceChildren(icone('zap'), v.temPedido ? T.barraEnviar : E.card.vazio);
  }
  function desenhar() {
    var v = A.derivar(estado), u = v.unidade, tem = !!u;
    titulo(v.direto, u); $('escolha-cidades').hidden = v.direto; $('direto').hidden = !v.direto;
    if (tem) { ordenarLojas(u.id); desenharCard(v, u); }
    todos('.cidade', function (b) { marcar(b, tem && b.dataset.id === u.id); });
    todos('.loja', function (l) { l.classList.toggle('loja--sua', tem && l.dataset.loja === u.id); });
    $('vizinhas').value = v.vizinhaEscolhida;
    $('aviso').textContent = v.vizinhaEscolhida ? troca(E.outraPerto, { origem: v.vizinhaEscolhida, cidade: u.cidade })
      : v.avisoLocalizacao || (estado.origem && estado.origem.tipo === 'gps' ? T.maisPertoDeVoce + ': ' + u.cidade + '.' : '');
    $('localizar').disabled = v.buscando;
    marcar($('tem-pedido'), v.pedido); $('pedido-nota').textContent = v.pedido ? E.pedidoNota : '';
    marcar($('quer-coleta'), v.coleta); $('quer-coleta').textContent = v.coleta ? E.coletaMarcada : T.querColeta;
    D.unidades.forEach(function (x, i) {
      var a = document.querySelector('[data-loja="' + x.id + '"] .loja__zap'), t = v.temPedido ? E.cardEnviar : T.cardWhatsApp;
      a.setAttribute('href', v.hrefCards[i]); a.firstChild.textContent = t; a.setAttribute('aria-label', t + ', ' + x.cidade);
    });
    marcar($('todos'), v.checkupCompleto);
    $('todos').textContent = v.checkupCompleto ? E.completoMarcado : E.completoMarcar;
    todos('.pessoa', function (b) {
      var sim = v.checkups.indexOf(b.dataset.id) !== -1;
      marcar(b, sim); b.querySelector('.pessoa__acao').textContent = sim ? E.marcado : E.marcar;
    });
    todos('[data-exame]', function (c) { c.checked = estado.exames.indexOf(c.dataset.exame) !== -1; });
    v.grupos.forEach(function (g) {
      var n = document.querySelector('[data-grupo="' + g.id + '"]'), b = n.querySelector('[data-acao=grupo]'), nome = n.querySelector('.grupo__nome').textContent;
      n.querySelector('.grupo__conta').textContent = troca(T.grupoContagem, { n: g.marcados, m: g.total });
      b.textContent = g.completo ? E.desmarcarGrupo : E.marcarGrupo; b.setAttribute('aria-label', b.textContent + ', ' + nome); marcar(b, g.completo);
    });
    $('preparo').hidden = !v.preparo.mostrar; $('preparo').textContent = v.preparo.padrao;
    todos('[data-acao=servico]', function (b) { marcar(b, v.servico === b.dataset.id); });
    todos('[data-zap]', function (a) {
      var t = a.dataset.zap;
      apontar(a, t === 'duvida' ? v.hrefDuvida : t === 'faq' ? v.hrefPerguntas[a.dataset.i] : v.hrefBarra, tem);
      if (t === 'faq') a.textContent = tem ? T.faqPerguntar : T.faqSemUnidade;
    });
    ['barra-zap', 'conferir-zap'].forEach(function (id) { $(id).replaceChildren(tem ? icone('zap') : '', tem ? T.barraEnviar : T.barraSemUnidade); });
    $('fim-zap').textContent = tem ? troca(E.falarCom, { cidade: u.cidade }) : T.barraSemUnidade;
    $('fim-zap').nextElementSibling.hidden = !tem;
    $('barra-cidade').textContent = tem ? u.cidade : T.barraSemUnidadeApoio;
    $('barra-resumo').textContent = v.resumo;
    $('barra-status').textContent = (tem ? u.cidade : T.barraSemUnidadeApoio) + '. ' + v.resumo;
    $('conferir-cidade').textContent = tem ? u.cidade + ' · ' + u.endereco : T.conferirSemUnidade;
    $('conferir-itens').replaceChildren.apply($('conferir-itens'), v.itens.length ? v.itens.map(function (i) {
      return el('li', {}, [el('span', { texto: i.nome }), el('button', { type: 'button', class: 'risco', 'data-acao': 'tirar', 'data-tipo': i.tipo, 'data-id': i.id, texto: T.conferirTirar, 'aria-label': T.conferirTirar + ' ' + i.nome })]);
    }) : [el('li', { texto: T.conferirVazio })]);
  }
  // Modo privado pode bloquear o armazenamento: aí a escolha vale só nesta visita.
  function ler(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function gravar(chave, valor) { try { localStorage.setItem(chave, valor); } catch (e) { /* ver acima */ } }
  function mudar(novo) {
    var trocou = novo.unidadeId !== estado.unidadeId;
    estado = novo; desenhar();
    if (trocou) { gravar('vitalize-unidade', estado.unidadeId); track('unit_selected', { unit_id: estado.unidadeId }); }
  }

  // ---------- Cookies e GA4: sem ID real no data.js, nada disto aparece nem carrega ----------
  var gaCarregado = false;
  function carregarGA() {
    if (gaCarregado || !A.gaConfigurado()) return;
    gaCarregado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', D.config.gaMeasurementId);
    document.head.append(el('script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(D.config.gaMeasurementId) }));
  }
  // ÚNICA porta de saída para o GA. Sem aceite não faz nada.
  function track(evento, parametros) { if (gaCarregado) window.gtag('event', evento, parametros); }
  function iniciarCookies() {
    if (!A.gaConfigurado()) return;
    $('cookies-preferencias').hidden = false;
    var c = ler('vitalize-cookies');
    if (c === 'aceito') carregarGA(); else if (c !== 'recusado') $('cookies').hidden = false;
  }

  // ---------- Dados para o Google (as 6 unidades) ----------
  function dadosParaBusca() {
    var base = new URL('./', location.href).href, org = {
      '@type': 'MedicalOrganization', '@id': base + '#vitalize', name: T.logoAlt, url: base,
      logo: base + 'img/apple-touch-icon.png', image: base + 'img/og.png', description: D.seo.descricao,
      areaServed: { '@type': 'State', name: 'Alagoas' },
    };
    var lugares = D.unidades.map(function (u) {
      var partes = u.endereco.split(' · CEP ');
      return {
        '@type': ['MedicalClinic', 'DiagnosticLab'], '@id': base + '#unidade-' + u.id, name: T.logoAlt + ' · ' + u.cidade,
        url: base + '?' + D.config.parametroUnidade + '=' + u.id, image: u.foto.arquivo ? base + u.foto.arquivo : undefined,
        address: { '@type': 'PostalAddress', streetAddress: partes[0], addressLocality: u.cidade, addressRegion: 'AL', postalCode: partes[1], addressCountry: 'BR' },
        sameAs: [A.instagramUrl(u)], telephone: /^\d{13}$/.test(u.whatsapp.numero || '') ? '+' + u.whatsapp.numero : undefined,
        parentOrganization: { '@id': org['@id'] },
      };
    });
    document.head.append(el('script', { type: 'application/ld+json', texto: JSON.stringify({ '@context': 'https://schema.org', '@graph': [org].concat(lugares) }) }));
  }

  // A espera curta deixa ver a cidade ficando marcada antes de o card subir.
  function abrirCard(ms) {
    setTimeout(function () {
      if (!estado.unidadeId || $('card').open) return;
      $('card').showModal(); $('card').scrollTop = 0; $('card-cidade').focus({ preventScroll: true });
    }, ms || 0);
  }
  function trocarCidade() { mudar(acoes.trocarCidade(estado)); }
  function fecharMenu() { $('topo').classList.remove('topo--aberto'); $('menu-botao').setAttribute('aria-expanded', 'false'); }

  // ---------- Toques ----------
  var CLIQUES = {
    cidade: function (b) { mudar(acoes.selecionarUnidade(estado, b.dataset.id)); abrirCard(220); },
    abrirCard: function () { abrirCard(); },
    trocar: function () { $('card').close(); trocarCidade(); document.querySelector('.cidade[aria-pressed=true]').focus(); },
    localizar: function () {
      mudar(acoes.buscarLocalizacao(estado));
      navigator.geolocation.getCurrentPosition(function (p) {
        mudar(acoes.localizacaoObtida(estado, p.coords.latitude, p.coords.longitude));
        abrirCard();
      }, function () { mudar(acoes.localizacaoFalhou(estado)); }, { timeout: 10000, maximumAge: 600000 });
    },
    pedido: function () { mudar(acoes.alternarPedido(estado)); },
    coleta: function () { mudar(acoes.alternarColeta(estado)); },
    deslizar: function (b) {
      var l = $('lojas'), alvo = l.children[Math.max(0, Math.min(l.children.length - 1, lojaAtual() + Number(b.dataset.n)))];
      l.scrollTo({ left: alvo.offsetLeft - l.children[0].offsetLeft, behavior: calmo.matches ? 'auto' : 'smooth' });
    },
    cookies: function () { $('cookies').hidden = false; $('cookies').querySelector('button').focus(); },
    consentir: function (b) {
      gravar('vitalize-cookies', b.dataset.sim ? 'aceito' : 'recusado'); $('cookies').hidden = true;
      if (b.dataset.sim) carregarGA();
    },
    todos: function () { mudar(acoes.alternarCheckup(estado)); if (estado.exames.length === D.exames.length) track('checkup_complete_click', { unit_id: estado.unidadeId }); },
    pessoa: function (b) { mudar(acoes.alternarCheckupDe(estado, b.dataset.id)); },
    grupo: function (b) { mudar(acoes.alternarGrupo(estado, b.dataset.id)); },
    servico: function (b) { mudar(acoes.escolherServico(estado, b.dataset.id)); },
    tirar: function (b) { mudar(acoes.tirarItem(estado, b.dataset.tipo, b.dataset.id)); $('conferir-fechar').focus(); },
    ver: function (b) { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); },
  };
  function ligar() {
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-acao]');
      if (b) CLIQUES[b.dataset.acao](b);
      var a = ev.target.closest('a[href^="#"]');
      if (a) { fecharMenu(); $('conferir').close(); $('card').close(); }
      var zap = ev.target.closest('[data-zap], .loja__zap');
      if (zap && zap.getAttribute('href').charAt(0) !== '#') {
        var loja = zap.closest('[data-loja]');
        track('whatsapp_click', A.paramsWhatsApp(loja ? loja.dataset.loja : estado.unidadeId, estado, loja ? 'card' : 'barra'));
      }
      if (a && a.getAttribute('href') === '#unidade') {
        if (estado.direto) trocarCidade();
        $('cidades').classList.remove('cidades--chama'); void $('cidades').offsetWidth; $('cidades').classList.add('cidades--chama'); }
    });
    document.addEventListener('change', function (ev) {
      if (ev.target.dataset.exame) mudar(acoes.alternarExame(estado, ev.target.dataset.exame));
      if (ev.target.id === 'vizinhas') {
        mudar(acoes.escolherVizinha(estado, ev.target.value));
        if (ev.target.value) abrirCard(); // o card diz qual é a unidade mais perto
      }
    });
    $('menu-botao').addEventListener('click', function () {
      var aberto = $('topo').classList.toggle('topo--aberto'); this.setAttribute('aria-expanded', aberto);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fecharMenu(); });
    $('conferir-abrir').addEventListener('click', function () { $('conferir').showModal(); });
    $('conferir-fechar').addEventListener('click', function () { $('conferir').close(); });
    $('card-fechar').addEventListener('click', function () { $('card').close(); });
    ['conferir', 'card'].forEach(function (id) { $(id).addEventListener('click', function (ev) { if (ev.target === this) this.close(); }); });

    $('lojas').addEventListener('scroll', contarLojas, { passive: true });
    contarLojas();
    // A barra cresce com letra grande ou com o aviso de cookies: a página reserva a altura real dela.
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      document.documentElement.style.setProperty('--barra', document.querySelector('.barra').offsetHeight + 'px');
    }).observe(document.querySelector('.barra'));

    // A faixa anda com a rolagem da página, nunca sozinha.
    var pedido = false;
    function rolar() {
      pedido = false;
      $('topo').classList.toggle('topo--cheio', scrollY > 24);
      if (!calmo.matches) $('faixa').style.transform = 'translateX(' + -(scrollY * 0.35 % ($('faixa').scrollWidth / 3)) + 'px)';
    }
    addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(rolar); } }, { passive: true });
    rolar();

    if (!calmo.matches && 'IntersectionObserver' in window) {
      var olho = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('espera'); olho.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      todos('.cabeca, .destaque, .loja, .clinica, .coleta, .pergunta', function (n) {
        if (n.getBoundingClientRect().top > innerHeight) { n.classList.add('espera'); olho.observe(n); }
      });
    }
  }

  // ---------- Vídeo do topo ----------
  // Sem botão, como os personagens (preferência do dono). Com "reduzir movimento" ou economia de dados, ou se o
  // aparelho não deixar tocar sozinho, fica a imagem parada. Para quando sai da tela.
  function tocarVideo() {
    var v = $('video'), rede = navigator.connection;
    // O HTML traz o corte de celular (rostos mais perto do centro); do tablet em diante vale o corte alto.
    if (matchMedia('(min-width: 768px)').matches) { v.poster = v.dataset.posterLargo; v.dataset.src = v.dataset.srcLargo; }
    if (calmo.matches || (rede && rede.saveData) || !('IntersectionObserver' in window)) return;
    v.muted = true;
    new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) { v.pause(); return; }
      if (!v.src) v.src = v.dataset.src;
      var p = v.play();
      if (p) p.catch(function () { /* fica a imagem parada */ });
    }).observe(v);
    calmo.addEventListener('change', function () { if (calmo.matches) v.pause(); });
  }

  // ---------- Personagens em movimento ----------
  // São 18 quadros: 0 a 15 o gesto, 16 e 17 a piscada. A folha completa tem 6 x 3. Na "curta" (4 x 3) a volta do
  // gesto usa a ida ao contrário, porque nesses três personagens os quadros são iguais. Sem botão, a pedido do dono:
  // andam sozinhos enquanto estão na tela e ficam parados com "reduzir movimento" ou economia de dados.
  function animarPersonagens() {
    var rede = navigator.connection;
    if (calmo.matches || (rede && rede.saveData) || !('IntersectionObserver' in window)) return;
    var roteiro = [], duracao = 0, relogio = 0, atores = [];
    function passo(q, ms) { duracao += ms; roteiro.push([q, duracao]); }
    for (var volta = 0; volta < 2; volta++) for (var q = 0; q < 16; q++) passo(q, 64);
    passo(0, 600); passo(16, 60); passo(17, 110); passo(16, 60); passo(0, 700);
    function mostrarQuadro(a, n) {
      var curta = a.palco.dataset.folha === 'curta', colunas = curta ? 4 : 6;
      if (curta) n = n > 15 ? n - 7 : n > 8 ? 16 - n : n;
      a.folha.style.transform = 'translate(' + -(n % colunas) * 100 / colunas + '%,' + -Math.floor(n / colunas) * 100 / 3 + '%)';
    }
    function mexe(a) { return a.visivel && a.pronto; }
    function bater(agora) {
      relogio = 0;
      if (calmo.matches) { atores.forEach(function (a) { a.palco.classList.remove('pessoa__palco--vivo'); }); return; }
      atores.filter(mexe).forEach(function (a) {
        if (a.inicio === null) a.inicio = agora + a.atraso;
        var t = Math.max(0, agora - a.inicio) % duracao, n = roteiro.find(function (r) { return t < r[1]; })[0];
        if (n !== a.quadro) { a.quadro = n; mostrarQuadro(a, n); }
      });
      ligarRelogio();
    }
    function ligarRelogio() { if (!relogio && atores.some(mexe)) relogio = requestAnimationFrame(bater); }
    var olho = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = atores.find(function (x) { return x.palco === e.target; });
        a.visivel = e.isIntersecting;
        if (!a.visivel) a.inicio = null;
        else if (!a.folha) {
          a.folha = el('img', { class: 'pessoa__quadros' + (a.palco.dataset.folha ? ' pessoa__quadros--curta' : ''), alt: '', decoding: 'async' });
          a.folha.addEventListener('load', function () { a.palco.append(a.folha); a.palco.classList.add('pessoa__palco--vivo'); a.pronto = true; ligarRelogio(); });
          a.folha.src = a.palco.dataset.quadros; // se falhar, fica a imagem parada
        }
      });
      ligarRelogio();
    }, { rootMargin: '120px 0px' });
    todos('.pessoa__palco', function (p) {
      atores.push({ palco: p, folha: null, pronto: false, visivel: false, inicio: null, atraso: atores.length * 420, quadro: -1 });
      olho.observe(p);
    });
  }

  montar();
  var inicial = new URLSearchParams(location.search).get(D.config.parametroUnidade) || ler('vitalize-unidade');
  if (inicial) estado = acoes.unidadeInicial(estado, inicial.toLowerCase());
  desenhar();
  ligar();
  iniciarCookies();
  dadosParaBusca();
  tocarVideo();
  animarPersonagens();
})();
