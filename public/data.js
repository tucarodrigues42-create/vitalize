/*
 * Vitalize — ÚNICA fonte de dados do site.
 * Para trocar unidade, exame, texto ou formato do link do WhatsApp, edite só este arquivo.
 * Tudo entre [COLCHETES] é pendência: precisa ser confirmado com o cliente.
 */
var VITALIZE = {
  config: {
    // Formato G-XXXXXXX. Enquanto for placeholder, nenhum script do Google carrega e o aviso de cookies não aparece.
    gaMeasurementId: '[ID DO GA4 — A CONFIRMAR]',
    // false: textos com [A CONFIRMAR] NÃO aparecem para o visitante; no lugar entra a versão "semPendencia".
    // true: mostra os colchetes (útil para revisar com o cliente). A lista de pendências continua no README.
    mostrarPendencias: false,
    // Link da bio de cada Instagram: use ?unidade=<id> (ex.: ?unidade=igaci) para abrir com a unidade já escolhida.
    // A última unidade escolhida também fica guardada no aparelho para a próxima visita.
    parametroUnidade: 'unidade',
  },

  // Os 20 exames da arte "Quais exames fazer anualmente?", na ordem em que aparecem na mensagem.
  exames: [
    { id: 'hemograma', nome: 'Hemograma' },
    { id: 'potassio-ureia-creatinina', nome: 'Potássio, ureia e creatinina' },
    { id: 'acido-urico', nome: 'Ácido úrico' },
    { id: 'tgo-tgp-ggt', nome: 'TGO, TGP e Gama GT' },
    { id: 'tsh-t4', nome: 'TSH, T4 (total e livre)' },
    { id: 't3', nome: 'T3 (total e livre)' },
    { id: 'fsh', nome: 'FSH' },
    { id: 'lh', nome: 'LH' },
    { id: 'estradiol', nome: 'Estradiol' },
    { id: 'testosterona', nome: 'Testosterona' },
    { id: 'dhea-s', nome: 'DHEA sulfatado' },
    { id: 'progesterona', nome: 'Progesterona' },
    { id: 'estrona', nome: 'Estrona' },
    { id: 'insulina-jejum', nome: 'Insulina de jejum' },
    { id: 'hemoglobina-glicada', nome: 'Hemoglobina glicada' },
    { id: 'homocisteina', nome: 'Homocisteína' },
    { id: 'ferritina', nome: 'Ferritina' },
    { id: 'vitamina-d', nome: 'Vitamina D' },
    { id: 'fibrinogenio', nome: 'Fibrinogênio' },
    { id: 'pcr-us', nome: 'Proteína C reativa ultra-sensível' },
  ],

  /*
   * Check-ups em destaque (pedido do dono, 23/12/2026). A pessoa pode marcar mais de um (ex.: mulher e kids).
   * QUAIS EXAMES ENTRAM EM CADA UM: [A CONFIRMAR COM A CLÍNICA]. Por isso o site não lista exames aqui
   * e a mensagem pergunta à unidade o que entra.
   * quadros: folha do movimento. folha 'curta' = 4 x 3, só a ida do gesto (a volta repete os quadros ao contrário); sem ela, 6 x 3 completa.
   * naMensagem: como o check-up é escrito no WhatsApp, no bloco *Check-up*.
   */
  checkups: [
    { id: 'homem', nome: 'Homem', apoio: 'Check-up do homem adulto', naMensagem: 'Homem adulto', imagem: 'img/checkup-homem.webp', quadros: 'img/checkup-homem-quadros.webp', folha: 'curta' },
    { id: 'mulher', nome: 'Mulher', apoio: 'Check-up da mulher adulta', naMensagem: 'Mulher adulta', imagem: 'img/checkup-mulher.webp', quadros: 'img/checkup-mulher-quadros.webp', folha: 'curta' },
    { id: 'kids', nome: 'Kids', apoio: 'Check-up da criança', naMensagem: 'Kids (criança)', imagem: 'img/checkup-kids.webp', quadros: 'img/checkup-kids-quadros.webp' },
    { id: 'idoso', nome: 'Idoso', apoio: 'Check-up da pessoa idosa', naMensagem: 'Idoso', imagem: 'img/checkup-idoso.webp', quadros: 'img/checkup-idoso-quadros.webp', folha: 'curta' },
  ],

  // Cada exame pertence a exatamente um grupo.
  grupos: [
    { id: 'geral', nome: 'Check-up geral', exames: ['hemograma', 'potassio-ureia-creatinina', 'acido-urico', 'tgo-tgp-ggt'] },
    { id: 'tireoide', nome: 'Tireoide', exames: ['tsh-t4', 't3'] },
    { id: 'hormonios', nome: 'Hormônios', exames: ['fsh', 'lh', 'estradiol', 'testosterona', 'dhea-s', 'progesterona', 'estrona'] },
    { id: 'glicose', nome: 'Glicose', exames: ['insulina-jejum', 'hemoglobina-glicada', 'homocisteina'] },
    { id: 'vitaminas', nome: 'Vitaminas e ferro', exames: ['ferritina', 'vitamina-d'] },
    { id: 'inflamacao', nome: 'Inflamação', exames: ['fibrinogenio', 'pcr-us'] },
  ],

  /*
   * WhatsApp de cada unidade:
   *   modo: 'numero' -> https://api.whatsapp.com/send?phone=<numero>&text=...
   *   modo: 'link'   -> https://wa.me/message/<codigo>?text=...  (pré-preenchimento NÃO confirmado)
   *   alternativo: número reserva. Só é usado se ativo: true (e então vale no lugar do modo).
   * coordenadas: centro da cidade (IBGE), usado só para achar a unidade mais perto. Não é o endereço exato.
   * foto.arquivo: caminho do WebP 1:1 (800x800) ou null para o fallback com o logo.
   * foto.posicao: object-position da foto no card (ajuste fino do enquadramento).
   */
  unidades: [
    {
      id: 'arapiraca',
      cidade: 'Arapiraca',
      rotulo: 'Arapiraca (matriz)',
      endereco: 'Rua Nossa Senhora de Fátima, 360 · CEP 57300-340',
      instagram: 'vitalizearapiraca',
      coordenadas: { lat: -9.75487, lon: -36.6615 },
      // O link curto (https://wa.me/message/77SLG6HENYHAH1) abria a conversa sem a mensagem escrita (teste do dono, 24/12/2026).
      // Número que esse mesmo link abre no WhatsApp, do jeito que o WhatsApp o mostra (sem o nono dígito).
      whatsapp: { modo: 'numero', link: null, numero: '558299265275', alternativo: null },
      foto: { arquivo: 'img/unidades/arapiraca.webp', posicao: '50% 50%' },
    },
    {
      id: 'coite',
      cidade: 'Coité do Nóia',
      rotulo: 'Coité do Nóia',
      endereco: 'Rua Governador Luís Cavalcante, 106',
      instagram: 'vitalizecoitedonoia',
      coordenadas: { lat: -9.63348, lon: -36.5845 },
      whatsapp: { modo: 'numero', link: null, numero: '5582988057620', alternativo: null },
      // Original tem banner com "melhores preços" (regra: nenhum preço/comparação). Fallback até chegar a foto tratada/IA.
      foto: { arquivo: null, posicao: '50% 50%' },
    },
    {
      id: 'igaci',
      cidade: 'Igaci',
      rotulo: 'Igaci',
      endereco: 'Rua Joaquim Mauricio, 76',
      instagram: 'vitalizeigaci',
      coordenadas: { lat: -9.53768, lon: -36.6372 },
      whatsapp: { modo: 'numero', link: null, numero: '5582988057848', alternativo: null },
      foto: { arquivo: 'img/unidades/igaci.webp', posicao: '50% 50%' },
    },
    {
      id: 'junqueiro',
      cidade: 'Junqueiro',
      rotulo: 'Junqueiro',
      endereco: 'Praça Padre Aurélio Góis, 129, Centro · CEP 57270-000',
      instagram: 'vitalizejunqueiro',
      coordenadas: { lat: -9.90696, lon: -36.4803 },
      whatsapp: {
        modo: 'link',
        link: 'https://wa.me/message/SLVIKQ4VFRG5J1',
        numero: null,
        // Número central: usar se o link curto não pré-preencher a mensagem.
        alternativo: { numero: '5582999265275', ativo: false },
      },
      foto: { arquivo: 'img/unidades/junqueiro.webp', posicao: '50% 50%' },
    },
    {
      id: 'teotonio',
      cidade: 'Teotônio Vilela',
      rotulo: 'Teotônio Vilela',
      endereco: 'Rua Manoelito Bernardino de Oliveira, 281 · CEP 57265-000',
      instagram: 'vitalizeteotoniovilela',
      coordenadas: { lat: -9.91656, lon: -36.3492 },
      whatsapp: {
        modo: 'link',
        link: 'https://wa.me/message/ME6POBQXD3CXG1',
        numero: null,
        // Número próprio da unidade: usar se o link curto não pré-preencher a mensagem.
        alternativo: { numero: '5582982327118', ativo: false },
      },
      // Original tem reflexo de pessoa no vidro. Fallback até chegar a foto tratada.
      foto: { arquivo: null, posicao: '50% 50%' },
    },
    {
      id: 'campoalegre',
      cidade: 'Campo Alegre',
      rotulo: 'Campo Alegre',
      endereco: 'Rua Monsenhor Hildebrando V. Guimarães, 112',
      instagram: 'vitalizecampoalegre',
      coordenadas: { lat: -9.78451, lon: -36.3525 },
      whatsapp: { modo: 'numero', link: null, numero: '5582987395438', alternativo: null },
      foto: { arquivo: 'img/unidades/campoalegre.webp', posicao: '50% 50%' },
    },
  ],

  /*
   * Cidades vizinhas -> unidade mais perto. SUGESTÃO calculada em linha reta a partir das
   * coordenadas do IBGE (cidades a até ~31 km de uma unidade). Validar com o cliente:
   * a estrada pode mudar a escolha. Para mudar, troque só o campo "unidade".
   */
  cidadesVizinhas: [
    { nome: 'Anadia', unidade: 'campoalegre' },
    { nome: 'Belém', unidade: 'coite' },
    { nome: 'Boca da Mata', unidade: 'campoalegre' },
    { nome: 'Campo Grande', unidade: 'arapiraca' },
    { nome: 'Coruripe', unidade: 'teotonio' },
    { nome: 'Craíbas', unidade: 'igaci' },
    { nome: 'Estrela de Alagoas', unidade: 'igaci' },
    { nome: 'Feira Grande', unidade: 'arapiraca' },
    { nome: 'Girau do Ponciano', unidade: 'arapiraca' },
    { nome: 'Igreja Nova', unidade: 'junqueiro' },
    { nome: 'Lagoa da Canoa', unidade: 'arapiraca' },
    { nome: 'Limoeiro de Anadia', unidade: 'coite' },
    { nome: 'Mar Vermelho', unidade: 'igaci' },
    { nome: 'Maribondo', unidade: 'campoalegre' },
    { nome: 'Palmeira dos Índios', unidade: 'igaci' },
    { nome: 'Quebrangulo', unidade: 'igaci' },
    { nome: 'São Miguel dos Campos', unidade: 'campoalegre' },
    { nome: 'São Sebastião', unidade: 'junqueiro' },
    { nome: 'Tanque d\'Arca', unidade: 'coite' },
    { nome: 'Taquarana', unidade: 'coite' },
  ],

  /*
   * Mensagens prontas do WhatsApp. Todo pedido sai na mesma ordem, para a unidade achar tudo rápido:
   *   abertura com a cidade, um bloco por assunto (só os marcados), a pergunta e "Vim pelo site."
   * *texto* aparece em negrito no WhatsApp. {cidade} = cidade da unidade; {n} = quantidade.
   */
  mensagens: {
    abertura: 'Olá! Quero agendar na Vitalize de {cidade}.',
    // Títulos dos blocos, na ordem em que aparecem.
    blocos: {
      checkup: '*Check-up*',
      exames: '*Exames ({n})*',
      consulta: '*Consulta*',
      exameClinica: '*Exame na clínica*',
      coleta: '*Coleta em casa*',
      pedido: '*Pedido médico*',
    },
    checkupCompleto: 'Completo (os 20 exames)',
    coleta: 'Prefiro que a equipe venha até mim',
    pedido: 'Vou mandar a foto aqui na conversa',
    // Só com check-up homem, mulher, kids ou idoso: a clínica ainda não confirmou quais exames entram.
    perguntaCheckup: 'Quais exames entram no check-up {lista}?',
    fechamento: 'Pode me passar valores e horários disponíveis?',
    // Última linha de toda mensagem: mostra ao atendente que o contato veio do site (para contar os leads).
    // Deixe '' para não usar.
    origem: 'Vim pelo site.',

    // Botão do card da unidade, sem nada marcado.
    card: 'Olá! Quero atendimento na Vitalize de {cidade}.',
    // Botão "Não sabe qual exame?".
    duvida: 'Olá! Quero agendar na Vitalize de {cidade}.\n\n*Dúvida*\n- Não sei quais exames fazer. Pode me ajudar?',
    // Perguntas frequentes.
    pergunta: 'Olá! Falo com a Vitalize de {cidade}?\n\n*Dúvida*\n- {pergunta}',
  },

  // Caminhos para quem não quer montar lista de exames. "pedido" marca aqui mesmo; os outros levam à parte da Clínica.
  caminhos: [
    { id: 'pedido', nome: 'Tenho pedido médico', apoio: 'Mande só a foto' },
    { id: 'consulta', nome: 'Consulta ou exame na clínica', apoio: 'Pediatria, ultrassom, ECG', para: 'clinica' },
    { id: 'coleta', nome: 'Coleta em casa', apoio: 'A gente vai até você', para: 'coleta' },
  ],

  // Preparo que aparece quando a pessoa marca exames.
  // Para cada exame com instrução confirmada pelo laboratório, preencha porExame, por exemplo:
  //   porExame: { 'insulina-jejum': 'Jejum de X horas.' }
  // Exame sem instrução mostra o texto "padrao" (hoje uma pendência).
  preparo: {
    padrao: '[INSTRUÇÕES DE PREPARO — A CONFIRMAR COM O LABORATÓRIO]',
    porExame: {},
  },

  // Busca e compartilhamento (title e description também estão no <head> do index.html, iguais a estes).
  seo: {
    titulo: 'Vitalize Clínica e Laboratório | Arapiraca e Agreste de AL',
    descricao: 'Laboratório e clínica em 6 cidades do Agreste de Alagoas. Escolha sua unidade, marque os exames e agende pelo WhatsApp com a mensagem pronta.',
  },

  // Todos os textos da página, para o cliente revisar num lugar só.
  textos: {
    // Menu do topo. id = parte da página.
    menuBotao: 'Menu',
    menuRotulo: 'Partes da página',
    menu: [
      { id: 'unidades', nome: 'Unidades' },
      { id: 'checkup', nome: 'Exames' },
      { id: 'clinica', nome: 'Clínica' },
      { id: 'duvidas', nome: 'Dúvidas' },
    ],
    pularParaCidades: 'Ir direto para as cidades',

    titulo: 'Qual é a sua cidade?',
    // Quem chega com a unidade já escolhida (link da bio ou última visita) vê estes no lugar da pergunta.
    tituloDireto: 'Fale com a Vitalize de {cidade}',
    heroApoioDireto: 'Não é a sua cidade? Toque em outra.',
    atalhoPasso2: 'Marcar exames ou consulta',
    outraCidade: 'Sou de outra cidade',
    outraCidadeOpcao: 'Escolha sua cidade',
    usarLocalizacao: 'Usar minha localização',
    localizacaoBuscando: 'Procurando a unidade mais perto…',
    localizacaoErro: 'Não deu para usar sua localização. Escolha uma cidade da lista.',
    localizacaoLonge: 'Você parece estar longe das nossas unidades. Mostramos a mais perto.',
    localizacaoAviso: 'Sua localização fica só no seu celular. Nada é enviado.',
    maisPertoDe: 'Unidade mais perto de {origem}',
    maisPertoDeVoce: 'Unidade mais perto de você',
    suaUnidade: 'Sua unidade',
    comoChegar: 'Como chegar',
    precisaTitulo: 'O que você precisa?',
    precisaApoio: 'Marque o que precisa e escolha a cidade.',
    precisaApoioComUnidade: 'Marque o que precisa e toque em Enviar.',
    checkupsTitulo: 'Check-up para quem?',
    checkupsApoio: 'Pode marcar mais de um. A equipe confirma os exames no WhatsApp.',
    listaTitulo: 'Ou monte sua lista',
    checkupBotao: 'Todos os 20 exames',
    checkupApoio: 'O check-up completo do ano',
    grupoContagem: '{n} de {m} marcados',
    barraSemUnidade: 'Escolha sua cidade',
    barraEnviar: 'Enviar no WhatsApp',
    barraNenhumExame: 'Nada marcado',
    umExame: '1 exame',
    variosExames: '{n} exames',
    barraUmExame: '1 exame marcado',
    barraCheckup: 'Check-up {nome}',
    barraVariosCheckups: '{n} check-ups',
    barraMaisExames: '{checkup} + {n}',
    barraVariosExames: '{n} exames marcados',
    barraSemUnidadeApoio: 'Falta a cidade',
    unidadesTitulo: 'Nossas unidades',
    cardWhatsApp: 'Chamar no WhatsApp',
    instagramCurto: 'Instagram',
    fotoAlt: 'Fachada da Vitalize em {cidade}',
    logoAlt: 'Vitalize Clínica e Laboratório',
    clinicaTitulo: 'Clínica com profissionais',
    clinicaApoio: 'Atendimento com especialistas, com agenda que alterna entre as unidades. Pergunte no WhatsApp quando tem na sua cidade.',
    especialidadesTitulo: 'Especialidades',
    especialidades: ['Clínico geral', 'Pediatria', 'Dermatologia', 'Nutrição', 'Psicologia'],
    profissionais: '[LISTA DE PROFISSIONAIS — A CONFIRMAR]',
    examesClinicaTitulo: 'Exames na clínica',
    examesClinica: ['Eletrocardiograma', 'Holter e MAPA 24h', 'Espirometria', 'Ultrassonografias', 'Citologia'],
    coletaTitulo: 'Coleta em casa',
    coletaCartao: 'A equipe vai até você. O dia e o horário a gente combina pelo WhatsApp.',
    cookiesTitulo: 'Cookies:',
    cookiesTexto: 'medem o uso do site, sem enviar seus exames.',
    cookiesAceitar: 'Aceitar',
    cookiesRecusar: 'Recusar',
    cookiesPreferencias: 'Preferências de cookies',
    rodape: 'Atendimento de segunda a sábado · [HORÁRIOS POR UNIDADE — A CONFIRMAR]',

    // Resumo na barra
    barraPedido: 'Pedido médico',
    barraColeta: 'Coleta em casa',

    heroApoio: 'Exames e consultas em {n} cidades do Agreste. Toque na sua.',
    examesApoio: 'Deslize os cards e marque só o que precisa.',
    querColeta: 'Quero coleta em casa',
    escolherUnidade: 'Escolher esta unidade',
    unidadeEscolhida: 'Unidade escolhida',
    videoPausar: 'Pausar o vídeo',
    personagensPausar: 'Parar os personagens',
    personagensTocar: 'Mexer os personagens',
    videoTocar: 'Tocar o vídeo',
    tuboConta: '{n} de {m}',

    // Janela "Confira seu pedido" (abre pelo texto da barra; não é passo obrigatório)
    conferirTitulo: 'Confira seu pedido',
    conferirAbrir: 'Conferir o pedido',
    conferirUnidade: 'Unidade',
    conferirItens: 'O que você quer',
    conferirSemUnidade: 'Falta escolher a cidade',
    conferirEscolher: 'Escolher',
    conferirTrocar: 'Trocar',
    conferirVazio: 'Você ainda não marcou nada. Pode enviar assim mesmo e perguntar na conversa.',
    conferirTirar: 'Tirar',
    conferirMudar: 'Mudar',
    conferirTirado: '{nome} saiu do pedido.',
    conferirFechar: 'Fechar',
    conferirContinuar: 'Continuar marcando',
    conferirPedidoApoio: 'Mande a foto na conversa',
    conferirConsultaApoio: 'Nenhuma opção escolhida',
    conferirEspApoio: 'Consulta',
    conferirExameApoio: 'Exame na clínica',

    // Rodapé
    rodapeUnidades: 'Nossas {n} unidades',

    // Cards que deslizam
    trilhoAnterior: 'Ver o anterior',
    trilhoProximo: 'Ver o próximo',
    trilhoPosicao: '{n} de {m}',

    naoAchouCidade: 'Outra cidade',
    privacidadeLink: 'Política de privacidade',
    cookiesSaibaMais: 'Saiba mais',

    // FAQ
    faqPerguntar: 'Perguntar no WhatsApp',
    faqSemUnidade: 'Escolha sua cidade para perguntar',

    // Versões mostradas quando config.mostrarPendencias = false (nenhum colchete na tela).
    semPendencia: {
      rodape: 'Atendimento de segunda a sábado. Os horários de cada unidade, a gente passa pelo WhatsApp.',
      profissionais: '',
      preparo: 'O preparo (como o jejum) muda de exame para exame. A gente confirma tudo pelo WhatsApp antes de você ir.',
    },

    // "Não sabe qual exame?"
    duvidaTitulo: 'Não sabe qual exame?',
    duvidaTexto: 'Pergunte no WhatsApp',

    // Preparo dos exames marcados
    preparoTitulo: 'Preparo dos exames marcados',

    // Perguntas frequentes. Respostas entre colchetes precisam ser confirmadas com o cliente.
    faqTitulo: 'Dúvidas comuns',
    faq: [
      // semPendencia: o que aparece enquanto a resposta não for confirmada (config.mostrarPendencias = false).
      { pergunta: 'Quanto custa?', resposta: 'Os valores a gente passa pelo WhatsApp, de acordo com os exames ou a consulta.' },
      { pergunta: 'Precisa de jejum?', resposta: 'Depende do exame. [JEJUM POR EXAME — A CONFIRMAR COM O LABORATÓRIO]', semPendencia: 'Depende do exame. A gente explica o preparo pelo WhatsApp.' },
      { pergunta: 'Qual o horário de atendimento?', resposta: 'De segunda a sábado. [HORÁRIOS POR UNIDADE — A CONFIRMAR]', semPendencia: 'De segunda a sábado. Os horários de cada unidade, a gente passa pelo WhatsApp.' },
      { pergunta: 'Preciso de pedido médico?', resposta: '[PEDIDO MÉDICO — A CONFIRMAR COM O CLIENTE]', semPendencia: 'Pergunte no WhatsApp: a gente explica para o seu caso. Se já tem pedido, mande a foto.' },
      { pergunta: 'Vocês fazem coleta em casa?', resposta: 'Sim. Chame no WhatsApp para combinar.' },
    ],
  },
  // Textos das partes da página. *texto* = trecho em itálico fino.
  estudio: {
    regiao: 'Agreste de Alagoas',
    titulo: ['Exames', '*na sua cidade,*', 'pelo WhatsApp.'],
    toque: 'Toque na sua cidade para começar',
    outra: 'Sou de outra cidade',
    outraPerto: 'Unidade mais perto de {origem}: {cidade}.',
    fatos: [['6 cidades', 'no Agreste'], ['Seg a Sáb', 'atendimento'], ['20 exames', 'no check-up']],
    faixa: ['Exames de sangue', 'Check-up', 'Pediatria', 'Ultrassom', 'Dermatologia', 'Holter e MAPA 24h', 'Nutrição', 'Coleta em casa'],
    precisaMarca: 'Exames e consultas',
    precisaTitulo: ['Ou marque o que', 'você precisa.'],
    precisaApoio: 'Tudo o que você marcar vai junto na mesma mensagem.',
    completoSelo: 'O check-up do ano',
    completoTitulo: ['Check-up', '*completo*'],
    completoTexto: 'Os 20 exames da nossa lista anual, marcados num toque só.',
    completoPontos: ['Hemograma, rins, fígado e tireoide', 'Hormônios, glicose e vitaminas', 'Dá para tirar o que você não quiser'],
    completoMarcar: 'Marcar os 20 exames',
    completoMarcado: 'Os 20 estão marcados',
    // Card que sobe quando a pessoa escolhe a cidade. marca = liga e desliga ali mesmo; para = leva à parte da página.
    card: {
      unidade: 'Vitalize de {cidade}',
      pergunta: 'O que você precisa?',
      checkup: 'Check-up para quem?',
      opcoes: [
        { marca: 'pedido', nome: 'Já tenho pedido médico', apoio: 'Mande só a foto' },
        { marca: 'coleta', nome: 'Coleta em casa', apoio: 'A gente vai até você' },
        { para: 'clinica', nome: 'Consulta ou exame na clínica', apoio: 'Pediatria, ultrassom, ECG' },
        { para: 'precisa', nome: 'Escolher exame por exame', apoio: 'Ou marcar os 20 de uma vez' },
      ],
      vazio: 'Falar no WhatsApp',
      fechar: 'Fechar',
    },
    pessoasMarca: 'Comece por aqui',
    pessoasTitulo: ['Check-up', '*para quem?*'],
    pessoasApoio: 'Toque em um ou mais. A equipe confirma os exames no WhatsApp.',
    marcar: 'Marcar', marcado: 'Marcado',
    listaMarca: 'Ou monte sua lista',
    marcarGrupo: 'Marcar todos', desmarcarGrupo: 'Desmarcar',
    verExames: 'Ver os {n} exames', esconderExames: 'Esconder exames',
    passos: 'Escolha a cidade, marque o que precisa e envie no WhatsApp.',
    tituloDireto: ['Fale com', '*a Vitalize de*', '{cidade}.'],
    direto: 'Sua cidade já está escolhida.',
    diretoSeguir: 'Marcar exames ou consulta',
    trocarCidade: 'Trocar cidade',
    pedidoNota: 'Marcado. Envie a mensagem e mande a foto do pedido na conversa.',
    coletaMarcada: 'Coleta marcada',
    cardEnviar: 'Enviar meu pedido',
    posicao: '{n} de {m}', anterior: 'Unidade anterior', proxima: 'Próxima unidade',
    unidadesMarca: 'Unidades',
    unidadesTitulo: ['Tem Vitalize', 'perto de você.'],
    unidadesApoio: 'Fale direto com a unidade da sua cidade.',
    semFoto: 'Foto em breve',
    clinicaMarca: 'Clínica',
    clinicaTitulo: ['Consulta', 'também tem.'],
    clinicaApoio: 'A agenda dos especialistas alterna entre as unidades. Toque no que precisa e pergunte quando tem na sua cidade.',
    duvidasMarca: 'Dúvidas',
    duvidasTitulo: ['Perguntas', 'frequentes.'],
    fimMarca: 'Conforto e praticidade',
    fimTitulo: ['Vamos marcar', '*seus exames?*'],
    fimApoio: 'Escolha a cidade e chame no WhatsApp.',
    fimTrocar: 'Escolher a cidade',
    agendar: 'Agendar',
    falarCom: 'Falar com {cidade}',
  },
};

if (typeof module !== 'undefined' && module.exports) module.exports = VITALIZE;
