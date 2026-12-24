# Vitalize Clínica e Laboratório — site one page

Este repositório deve ser privado. O contexto completo do projeto está em `CLAUDE.md`.

- `public/` — tudo que vai ao ar (Vercel: Framework Other, Output Directory `public`, sem build).
- `referencias/` — materiais do cliente. Nunca é publicado.
- `tests/` — testes dos links do WhatsApp (`node tests/links.test.js`).

## Versão no ar desde 24/12/2026: "estúdio 2"
Aprovada pelo dono ("publique esse"). Substitui o visual anterior; as seções mais abaixo contam a história e podem não valer mais. A versão de antes está na branch `backup/site-v1-antes-do-estudio-2`.
- **Arquivos:** `data.js` (dados e textos), `app.js` (lógica sem tela, usada nos testes), `site.js` (monta a tela), `styles.css`. Para trocar unidade, exame, texto ou modo do link do WhatsApp, edite só `data.js`.
- **Visual:** dourado metálico na abertura, nos check-ups e no fecho; dourado chapado e branco no resto; letra Archivo; botões de canto reto, por preferência do dono.
- **Topo:** vídeo do dono em looping, sem som e sem botão. As três pessoas autorizaram o uso da imagem (confirmado pelo dono em 24/12/2026). Com "reduzir movimento" ou economia de dados, fica a imagem parada.
- **Pedido somado:** exames, check-ups, um serviço da clínica, coleta e pedido médico vão na mesma mensagem.
- **Cores** (24/12/2026, pedido do dono): fundo marfim e branco. Dourado metálico só na abertura, no check-up completo e no fecho; fora deles, dourado marca botão de ação e item escolhido, e sobre o metal o botão inverte para tinta. Textura nova, mais clara (menos marrom).
- **Vídeo no celular** (24/12/2026, pedido do dono): `img/topo-celular.mp4`, com corte próprio por cena (rostos inteiros) e bordas esfumadas em CSS. Sem o fecho da câmera na bancada e com a cena da coleta em câmera lenta. Do tablet em diante vale `img/topo.mp4`.
- **Card da cidade** (24/12/2026, pedido do dono): ao escolher a cidade, sobe um card com a unidade, os check-ups, pedido médico, coleta, atalhos para consulta e lista de exames, e o botão do WhatsApp. Textos em `data.js > estudio.card`. Quem chega pelo link da bio só vê o card se tocar em "Marcar exames ou consulta".
- **Mensagens prontas** (24/12/2026, pedido do dono): abertura com a cidade, um bloco com título em negrito por assunto, a pergunta e "Vim pelo site.". Textos em `data.js > mensagens`. Troca o modelo do CLAUDE.md.
- **Card da unidade:** leva o que já foi marcado; a mensagem genérica só vale sem nada marcado (muda a regra do CLAUDE.md, aprovado pelo dono em 24/12/2026).
- **Testes:** `node tests/links.test.js`, `node tests/estado.test.js` e `node tests/vercel.test.js`.

### Pendências
- Horários por unidade.
- Confirmar se as 6 unidades fazem os 20 exames e quais exames entram nos check-ups homem, mulher, kids e idoso.
- Testar, num celular dentro do Instagram, se a mensagem chega escrita nos 3 links curtos (Arapiraca, Junqueiro e Teotônio Vilela).
- WhatsApp de Arapiraca: confirmar se o número central pode ser usado.
- ID do GA4 (enquanto faltar, a medição e o aviso de cookies ficam desligados).
- Fotos de Coité do Nóia e Teotônio Vilela; foto própria de Campo Alegre; fachada de Junqueiro.
- Instruções de preparo e jejum por exame; resposta sobre pedido médico.
- Razão social e contato do encarregado de dados na política de privacidade.
- Lista de profissionais; validar as cidades vizinhas.
- Domínio próprio (com ele, endereço completo na imagem de compartilhamento). Logo em vetor.

## Reforma em 10 etapas (21/12/2026)
Documentos de cada etapa em `/mnt/project-files/etapas/` (fora do repositório). Resumo do que mudou no código:
- Textos: "Dúvidas comuns", novos textos em `data.js` (querConsulta, naoAchouCidade, privacidadeLink, cookiesSaibaMais, bloco `seo`); removido "Por que a Vitalize" (não aparecia).
- Front-end: "Não achou sua cidade?" (`<details>`) recolhe cidades vizinhas e localização; botão "Quero uma consulta"; botões "Quero…" sobem ao cartão com foco no botão principal; páginas `privacidade.html` e `404.html`.
- Movimento: cidades brilham quando falta escolher a cidade; brilho no hover do botão principal; tudo desligado com "reduzir movimento".
- Back-end: nenhum (decisão registrada na Etapa 7).
- SEO: title/description novos, Open Graph completo, JSON-LD gerado do `data.js` (`montarJsonLd`), `robots.txt`.
- QA: barra fixa como região acessível, links do Instagram com 44 px, logo de reserva decorativo. Lighthouse celular 99/100/100/100, axe sem violações.
- Deploy: `vercel.json` com CSP (hashes dos scripts inline), HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy e atalhos `/<unidade>` → `/?unidade=<id>`. `tests/vercel.test.js` avisa se um script inline mudar sem atualizar o hash.
- Novas pendências: razão social/encarregado de dados e canal de privacidade em `privacidade.html` (hoje o texto não cita e manda falar pelo WhatsApp da unidade; nenhum colchete aparece ao público); Google Business Profile por unidade (recomendação).

## Design system (dez/2026)
Tokens únicos no `:root` do início de `public/styles.css`: dourado #D4AF37 (ação), dourado de texto #7A5F14, preto #1B1608, oliva #5A5238, creme #FAF7F0, sucesso #1F6B3A, erro #A3261B; escala tipográfica `--fs-*`, espaços `--e1` a `--e8` (base 4 px), cantos 12/20/28 px, sombras suaves e durações `--rapido/--medio/--lento`. Dourado nunca é cor de texto sobre fundo claro. `--amarelo` continua existindo só como apelido de `--ouro`.

## Estrutura "cartão de agendamento no topo" (dez/2026)
- Escolhida pelo dono. Mesmo funil (cidade → o que precisa → WhatsApp), em no máximo 3 toques: cidade, "Check-up completo" e "Enviar no WhatsApp", tudo no cartão do topo.
- Topo: título, apoio, faixa e (no computador) os 3 passos; ao lado (abaixo no celular) o cartão com cidade, motivo, check-up rápido e botão de envio, que espelha a barra fixa (mesmo href).
- Abaixo: "Sua unidade", "Monte sua lista de exames" (grupos, preparo, exame por exame), "Clínica", "Outros jeitos de ser atendido" (pedido médico e coleta, com botão que escolhe o motivo), "Nossas unidades" e "Perguntas frequentes".
- Marcar exame, grupo ou check-up passa o motivo para "Exames de sangue", para a mensagem nunca sair trocada.
- A barra fixa continua sempre visível.

## Visual moderno (dez/2026)
- Direção escolhida pelo dono: "clean saúde moderna", com dourado (#D4AF37, claro #F0D27A) no lugar do amarelo #FEE505. Diverge da regra "topo amarelo / bordas pretas de 2 a 3 px" do CLAUDE.md, por decisão do dono.
- Fundo claro (#FAF7F0), cartões brancos com borda fina e sombra suave, cantos de 18 a 24 px, topo com brilho dourado suave.
- Dourado só como preenchimento (texto escuro por cima); para texto dourado sobre claro usa-se #7A5F14 (contraste ≥ 4.5:1).
- Barra do WhatsApp vira pílula escura flutuando no rodapé; a página reserva a altura dela + 20 px.
- Tudo em um bloco no fim de styles.css ("VISUAL MODERNO"), fácil de reverter.
- Favicon e imagem Open Graph refeitos em dourado na Etapa 8 (21/12/2026).

## Decisões visuais (Etapa 2)
- Fontes hospedadas no próprio site (`public/fonts`, subconjunto latino em WOFF2): nenhuma requisição ao Google antes do aceite de cookies.
- Botões de cidade em 2 colunas no celular (3 a partir de 560 px), com bolinha de seleção; o escolhido fica preto com texto amarelo.
- "Check-up completo" e grupos usam `aria-pressed` com três estados: vazio, `mixed` (parte marcada, traço) e `true` (tudo marcado, check).
- Cards das unidades: foto 1:1 pequena ao lado do texto no celular, para a lista não ficar longa; 2 colunas a partir de 760 px e 3 a partir de 1080 px.
- Barra fixa preta com botão amarelo; a página reserva no fim exatamente a altura da barra (medida pelo JS).
- Links do WhatsApp abrem com `target="_blank" rel="noopener"` (testar no navegador do Instagram).
- Fotos provisórias: Coité (banner com "melhores preços") e Teotônio (reflexo de pessoa) usam o fallback amarelo com logo até chegarem as fotos tratadas.

## Unidade mais perto (melhoria de 11/12/2026)
- "De onde você é?": 6 botões de cidade, lista "Sou de outra cidade" (20 cidades vizinhas) e botão "Usar minha localização".
- A localização só é pedida quando a pessoa toca no botão, é comparada no próprio celular com o centro das 6 cidades e não é enviada a lugar nenhum (nem ao GA).
- `cidadesVizinhas` em `data.js` é uma SUGESTÃO calculada em linha reta com coordenadas do IBGE (cidades a até ~31 km). Pendência: validar com o cliente, principalmente os casos apertados (Limoeiro de Anadia, Craíbas, Tanque d'Arca, Mar Vermelho, São Miguel dos Campos, Belém), em que outra unidade fica a menos de 4 km a mais.
- Painel "Sua unidade" no topo, depois da escolha: foto, endereço, "Chamar no WhatsApp", "Como chegar" (busca do endereço no Google Maps) e Instagram. O card da unidade escolhida ganha destaque e o selo "Sua unidade".
- Referências usadas: guia de localizadores de lojas da Nielsen Norman Group e guias de páginas de redes com várias unidades (Whitespark, SEOplus).

## Polimento de deslize, visual e botões (11/12/2026)
- Passos numerados (1 cidade, 2 exames) porque o fluxo é de fato uma sequência; o 3 é a barra.
- Ícones de traço próprios para os 6 grupos (decorativos, `aria-hidden`), WhatsApp, mapa e Instagram.
- Hierarquia: o envio com exames (barra) é a única ação amarela cheia no topo; no painel "Sua unidade" o WhatsApp vira botão de contorno.
- Deslize: no celular as unidades viram carrossel com encaixe (setas e contador "N de 6"); escolher uma unidade leva o carrossel até ela e rola a página até o painel.
- Movimento só em resposta a toque: botão afunda ao tocar, painel e lista entram com fade curto, botão da barra "acende" uma vez quando a unidade é escolhida. Tudo desligado em `prefers-reduced-motion`.

## Etapa 3, cache e fotos leves (11/12/2026)
- Aviso de cookies dentro da barra fixa (acima do botão), com Aceitar e Recusar; a escolha fica em localStorage (`vitalize-cookies`). Botão "Preferências de cookies" no rodapé reabre o aviso.
- O gtag.js só carrega depois do aceite e só se `gaMeasurementId` em data.js tiver o formato `G-XXXX`. Com o placeholder atual, nenhum aviso aparece e nenhum script externo carrega.
- Eventos via `track()`: `unit_selected` (unit_id), `checkup_complete_click` (unit_id), `whatsapp_click` (unit_id, exam_count, origem barra/card). Nunca nomes de exames (há teste para isso).
- Cache (vercel.json): fontes 1 ano imutáveis; imagens 1 dia com stale-while-revalidate de 7 dias (os nomes não mudam quando a foto for trocada); HTML, JS e CSS sempre revalidados.
- Fotos: versão de 240 px (6 a 9 KB) para os cards, com `srcset` para a de 800 px em telas densas.
- Removido o `noindex`: a página pode aparecer no Google quando estiver no ar.

## Velocidade (11/12/2026)
- `data.js` e `app.js` vão no `<head>` e a página chama `VitalizeIniciar()` no fim do `<body>`: tudo é montado antes da primeira pintura, então nada "pula" na tela (CLS caiu de 0,81 para 0). Se a chamada faltar, o app inicia sozinho no DOMContentLoaded.
- Card sem foto usa um logo de 120 px (`logo-vitalize-120.webp`, 2,7 KB).
- Lighthouse celular, local: desempenho 76 → 100, acessibilidade 95 → 100 (corrigido `aria-pressed="null"` nos botões de cidade).

## Animações, bento e ajuda antes do contato (11/12/2026)
Pedidos do dono (tópicos 1, 2, 3 e 5 da lista de ideias; prova social ficou de fora).
- **Rolagem:** blocos abaixo da dobra aparecem com fade e sobem um pouco; a foto de cada card faz um zoom suave ao entrar. Nada que já está na tela na abertura fica escondido (CLS segue 0). Barrinha de 3 passos no topo (unidade, exames, WhatsApp), decorativa.
- **Transições:** a cidade tocada "cresce" até virar o painel Sua unidade; ao marcar exames, um "+N" voa até o contador da barra; trocar de unidade com o painel aberto desliza foto e endereço para o lado.
- **Bento:** grupos ordenados e dimensionados pela quantidade de exames (não há dado de "mais procurados"): Hormônios grande, com a lista dos exames; Check-up geral e Glicose médios. O último bloco é "Não sabe qual exame?". Novo bloco "Por que a Vitalize" só com fatos já confirmados. Na grade das unidades, a unidade escolhida (ou a matriz) vira o card em destaque, primeiro da lista e com foto grande.
- **Ajuda:** perguntas frequentes (details/summary), preparo dos exames marcados (texto por exame em `data.js > preparo.porExame`) e "Não sabe qual exame?", que abre o WhatsApp da unidade com a pergunta pronta (evento `whatsapp_click` com origem `duvida`, sem nomes de exames).
- Tudo desligado com `prefers-reduced-motion`. Lighthouse celular local: 100 / 100 / 100 / 100.
- Novas pendências: instruções de preparo por exame; respostas de jejum e pedido médico; horários (já pendente).
