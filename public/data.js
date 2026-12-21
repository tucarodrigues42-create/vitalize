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
   * foto.arquivo: caminho do WebP 1:1 (800x800) ou null para o fallback amarelo com logo.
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
      whatsapp: {
        modo: 'link',
        link: 'https://wa.me/message/77SLG6HENYHAH1',
        numero: null,
        // Central citado no dossiê como telefone de Arapiraca. NÃO confirmado como WhatsApp: só ativar com aprovação do dono.
        alternativo: { numero: '5582999265275', ativo: false },
      },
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

  // Modelos de mensagem. {cidade} é trocado pelo nome da cidade da unidade.
  mensagens: {
    // Última linha de toda mensagem: mostra ao atendente que o contato veio do site (para contar os leads).
    // Deixe '' para não usar.
    origem: 'Vim pelo site.',
    abertura: 'Olá! Quero agendar na Vitalize de {cidade}.',
    tituloExames: 'Exames:',
    checkupCompleto: 'Quero o check-up completo (os 20 exames).',
    fechamento: 'Pode me passar valores e horários disponíveis?',
    card: 'Olá! Quero atendimento na Vitalize de {cidade}.',
    // Botão "Não sabe qual exame?": abre o WhatsApp da unidade com esta pergunta.
    duvida: 'Olá! Quero agendar na Vitalize de {cidade}, mas não sei quais exames fazer. Pode me ajudar?',
    // Um modelo por motivo (passo 2).
    pedido: 'Olá! Tenho um pedido médico e quero fazer os exames na Vitalize de {cidade}.\n\nPosso mandar a foto do pedido por aqui?',
    consulta: 'Olá! Quero agendar {servico} na Vitalize de {cidade}.\n\nQuais dias e horários vocês têm?',
    consultaSemServico: 'Olá! Quero agendar uma consulta na Vitalize de {cidade}.\n\nQuais especialidades e horários vocês têm?',
    consultaEspecialidade: 'uma consulta de {nome}', // {nome} = especialidade escolhida
    consultaExame: '{nome}',                          // {nome} = exame da clínica escolhido
    coleta: 'Olá! Quero fazer coleta em casa pela Vitalize de {cidade}.\n\nComo funciona e quais horários vocês têm?',
    pergunta: 'Olá! Tenho uma dúvida para a Vitalize de {cidade}: {pergunta}',
  },

  // Passo 2: o motivo do contato. "exames" vem marcado (quem quer exames não ganha toque a mais).
  motivos: [
    { id: 'exames', nome: 'Exames de sangue', apoio: 'Check-up ou exames avulsos' },
    { id: 'pedido', nome: 'Tenho pedido médico', apoio: 'Mande a foto do pedido' },
    { id: 'consulta', nome: 'Consulta ou exame na clínica', apoio: 'Especialistas, ultrassom, ECG' },
    { id: 'coleta', nome: 'Coleta em casa', apoio: 'A gente vai até você' },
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
    titulo: 'Escolha sua cidade e fale com a Vitalize no WhatsApp',
    unidadeApoio: 'De onde você é? Toque na sua cidade.',
    outraCidade: 'Sou de outra cidade',
    outraCidadeOpcao: 'Escolha sua cidade',
    usarLocalizacao: 'Usar minha localização',
    localizacaoBuscando: 'Procurando a unidade mais perto…',
    localizacaoErro: 'Não deu para usar sua localização. Escolha sua cidade acima.',
    localizacaoLonge: 'Você parece estar longe das nossas unidades. Mostramos a mais perto.',
    localizacaoAviso: 'Sua localização fica só no seu celular. Nada é enviado.',
    maisPertoDe: 'Unidade mais perto de {origem}',
    maisPertoDeVoce: 'Unidade mais perto de você',
    suaUnidade: 'Sua unidade',
    comoChegar: 'Como chegar',
    precisaTitulo: 'O que você precisa?',
    precisaApoio: 'Toque no que quer fazer. A gente confirma tudo pelo WhatsApp.',
    checkupBotao: 'Check-up completo',
    checkupApoio: 'Os 20 exames de sangue do ano',
    grupoContagem: '{n} de {m} marcados',
    verDetalhes: 'Ver e ajustar exame por exame',
    ocultarDetalhes: 'Fechar lista de exames',
    barraSemUnidade: 'Escolha sua unidade',
    barraEnviar: 'Enviar no WhatsApp',
    barraNenhumExame: 'Nenhum exame marcado',
    barraUmExame: '1 exame marcado',
    barraVariosExames: '{n} exames marcados',
    barraSemUnidadeApoio: 'Sem unidade',
    barraPara: 'Para: {cidade}',
    unidadesTitulo: 'Nossas unidades',
    cardWhatsApp: 'Chamar no WhatsApp',
    cardSelecionada: 'Sua unidade',
    cardInstagram: 'Ver no Instagram',
    instagramCurto: 'Instagram',
    unidadesApoio: 'Veja o endereço e como chegar. Toque em "Escolher esta unidade" e a mensagem vai para ela.',
    contadorCards: '{n} de {m}',
    unidadeAnterior: 'Unidade anterior',
    proximaUnidade: 'Próxima unidade',
    fotoEmBreve: 'Foto da fachada em breve',
    fotoAlt: 'Fachada da Vitalize em {cidade}',
    logoAlt: 'Vitalize Clínica e Laboratório',
    heroFotoAlt: 'Fachada da Vitalize em Arapiraca, com o mascote da marca na porta',
    mapaTitulo: 'Onde estamos no Agreste',
    mapaApoio: 'Toque numa cidade do mapa para escolher a unidade.',
    mapaNota: 'Posição aproximada, pelo centro de cada cidade.',
    clinicaTitulo: 'Clínica com profissionais',
    clinicaApoio: 'Atendimento com especialistas, com agenda que alterna entre as unidades. Pergunte no WhatsApp quando tem na sua cidade.',
    especialidadesTitulo: 'Especialidades',
    especialidades: ['Clínico geral', 'Pediatria', 'Dermatologia', 'Nutrição', 'Psicologia'],
    profissionais: '[LISTA DE PROFISSIONAIS — A CONFIRMAR]',
    examesClinicaTitulo: 'Exames na clínica',
    examesClinica: ['Eletrocardiograma', 'Holter e MAPA 24h', 'Espirometria', 'Ultrassonografias', 'Citologia'],
    coletaTitulo: 'Coleta em casa',
    coletaDomiciliar: 'Também fazemos coleta em casa. Chame no WhatsApp para combinar.',
    cookiesTitulo: 'Cookies:',
    cookiesTexto: 'usamos o Google Analytics para saber como o site é usado. Os exames que você marca nunca são enviados.',
    cookiesAceitar: 'Aceitar',
    cookiesRecusar: 'Recusar',
    cookiesPreferencias: 'Preferências de cookies',
    rodape: 'Atendimento de segunda a sábado · [HORÁRIOS POR UNIDADE — A CONFIRMAR]',
    instagramRodape: 'Instagram das unidades',

    // Faixa curta no topo (substitui a seção "Por que a Vitalize"). Só fatos confirmados.
    faixa: ['{n} unidades no Agreste', 'Exames e consultas', 'Coleta em casa'],

    // Passo 2 por motivo
    motivoTitulo: 'Qual o motivo do contato?',
    pedidoTitulo: 'Mande a foto do pedido no WhatsApp',
    pedidoTexto: 'Não precisa digitar o nome dos exames. A gente confere o pedido e passa valores e horários.',
    pedidoPassos: ['Toque em "Enviar no WhatsApp" aqui embaixo.', 'A conversa abre com a mensagem pronta.', 'Mande a foto do pedido na conversa.'],
    consultaTitulo: 'O que você quer agendar?',
    consultaApoio: 'Toque em uma opção. Se não souber, pode enviar assim mesmo.',
    coletaTitulo: 'Coleta em casa',
    coletaTexto: 'A gente combina o dia e o horário pelo WhatsApp. É só enviar a mensagem.',
    barraPedido: 'Pedido médico',
    barraConsulta: 'Consulta',
    barraConsultaCom: '{servico}',
    barraColeta: 'Coleta em casa',
    proximoPasso: 'Agora, o que você precisa?',

    // Estrutura "cartão de agendamento no topo" (dez/2026)
    heroApoio: 'Laboratório e clínica em {n} cidades do Agreste. Escolha a sua, diga o que precisa e receba valores e horários no WhatsApp.',
    como: ['Escolha sua cidade', 'Diga o que precisa', 'Receba valores e horários no WhatsApp'],
    agendaTitulo: 'Agende pelo WhatsApp',
    agendaApoio: 'A mensagem chega pronta. Você só envia.',
    agendaExamesLink: 'Escolher exame por exame',
    agendaConsultaLink: 'Ver especialidades e exames da clínica',
    agendaSemUnidade: 'Escolha sua cidade para enviar',
    examesSobre: 'Exames de sangue',
    examesTitulo: 'Monte sua lista de exames',
    examesApoio: 'Toque num grupo para marcar todos de uma vez, ou abra a lista e escolha um por um.',
    clinicaSobre: 'Clínica',
    outrosTitulo: 'Outros jeitos de ser atendido',
    querPedido: 'Quero mandar meu pedido',
    querColeta: 'Quero coleta em casa',
    querConsulta: 'Quero uma consulta',
    naoAchouCidade: 'Não achou sua cidade?',
    privacidadeLink: 'Política de privacidade',
    cookiesSaibaMais: 'Saiba mais',

    // Cards das unidades
    cardEscolher: 'Escolher esta unidade',
    cardEscolhida: 'Unidade escolhida',

    // FAQ
    faqApoio: 'Não achou sua resposta? Pergunte no WhatsApp.',
    faqPerguntar: 'Perguntar no WhatsApp',
    faqSemUnidade: 'Escolha sua unidade para perguntar',

    // Versões mostradas quando config.mostrarPendencias = false (nenhum colchete na tela).
    semPendencia: {
      rodape: 'Atendimento de segunda a sábado. Os horários de cada unidade, a gente passa pelo WhatsApp.',
      profissionais: '',
      preparo: 'O preparo (como o jejum) muda de exame para exame. A gente confirma tudo pelo WhatsApp antes de você ir.',
    },

    // Barrinha de progresso no topo (decorativa; a barra de baixo já diz o estado).
    progresso: ['Unidade', 'Exames', 'WhatsApp'],

    // "Não sabe qual exame?"
    duvidaTitulo: 'Não sabe qual exame?',
    duvidaTexto: 'Pergunte no WhatsApp',
    duvidaSemUnidade: 'Escolha sua unidade primeiro',

    // Preparo dos exames marcados
    preparoTitulo: 'Preparo dos exames marcados',
    preparoApoio: 'Na dúvida, pergunte no WhatsApp antes de ir.',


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
};

if (typeof module !== 'undefined' && module.exports) module.exports = VITALIZE;
