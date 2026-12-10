# Vitalize Clínica e Laboratório — site one page

## O que é
Site de página única para a Vitalize Clínica e Laboratório, rede no Agreste de Alagoas: matriz em Arapiraca-AL e mais 5 unidades. Não existe site nem perfil institucional. Toda a conversão acontece pelo WhatsApp de cada unidade. O tráfego vem do link da bio do Instagram (navegador interno do app), quase todo por celular.

## Objetivo e meta
O visitante escolhe a unidade da cidade dele, marca os exames e abre o WhatsApp daquela unidade com a mensagem já escrita.
Meta: no máximo 3 toques da abertura ao WhatsApp.

## Escopo da v1
Dentro: seleção de unidade, seletor de exames, barra fixa com envio ao WhatsApp, cards das unidades, bloco de clínica, rodapé, Google Analytics com aviso de cookies.
Fora: agendamento com horário, pagamento, login, tabela de preços (NENHUM preço no site), blog, painel administrativo, backend.

## Stack e estrutura
HTML, CSS e JS puros, sem framework e sem build, a menos que o plano justifique outra escolha e eu aprove. Hospedagem estática na Vercel; código no GitHub (repositório privado).

```
/public            tudo que vai ao ar (index.html, styles.css, app.js, data.js, img/)
/referencias       materiais do cliente (NUNCA dentro de /public)
/tests             links.test.js (node, sem dependências)
CLAUDE.md  PROMPT-INICIAL.md  README.md  vercel.json  .gitignore  .vercelignore
```
O repositório já nasce com esta estrutura. `public/index.html` é só um placeholder "em construção" e `vercel.json`, `.gitignore` e `.vercelignore` já existem: revisar e ajustar, não recriar do zero.

## Repositório
- GitHub: `tucarodrigues42-create/vitalize`, branch principal `main`. ATENÇÃO: hoje o repositório está PÚBLICO. Deve virar privado (GitHub → Settings → Danger Zone → Change visibility). Enquanto for público, NÃO commitar dados sensíveis do cliente.
- Trabalhar na branch `feat/site-v1`, com commits pequenos em português. Push e deploy só com o meu ok; merge na `main` também só com o meu ok.
- O dossiê (`referencias/dossie-vitalize.html`) NUNCA é versionado: está no .gitignore e fica só no computador de quem trabalha. Antes de commitar, confira que nenhum dado do dossiê (CNPJ, sócios, análises) foi copiado para outros arquivos.

## Fontes de referência (/referencias)
Veja `referencias/LEIAME.md` para a lista do que está presente e do que falta. Estado atual:
- `dossie-vitalize.html` (2,3 MB, com imagens embutidas; fica só local, fora do Git): NÃO abrir inteiro. Extrair só o texto com script (remover data: URIs, style e script). Se não estiver na pasta, avise e siga só com este arquivo.
- `logos/`: logo-vitalize-horizontal.png e icone-vitalize.png (já com fundo transparente de verdade).
- `exames/quais-exames-anualmente.jpg`: arte dos 20 exames (confere com a lista deste arquivo; não traz colesterol, glicemia nem triglicerídeos).
- `fotos/<id>.jpg`: fachadas das 6 unidades (arapiraca, coite, igaci, junqueiro, teotonio, campoalegre), já tratadas e quadradas; originais em `fotos/originais/`. Veja a seção "Fotos das fachadas" para as ressalvas.
- `prototipo/` (HTML de referência: layout e fluxo corretos, não copiar o código) pode estar vazia. Se estiver, NÃO invente: siga o texto deste arquivo, use placeholders e registre nas pendências.
- Em conflito entre este arquivo e o dossiê, vale este arquivo. Registrar o conflito nas pendências.

## Fluxo da página
1. Topo amarelo: logo, título "Escolha sua cidade e fale com a Vitalize no WhatsApp" e 6 botões grandes de unidade (um selecionado por vez).
2. "O que você precisa?": botão "Check-up completo" (marca os 20 exames) e 6 botões de grupo (marcam ou desmarcam o grupo inteiro e mostram "N de M marcados"). Link "Ver e ajustar exame por exame" abre a lista detalhada com checkboxes reais.
3. Barra fixa no rodapé, sempre visível: nome da unidade, contagem de exames e botão "Enviar no WhatsApp".
   - Sem unidade: botão "Escolha sua unidade", leva por âncora à seleção e NÃO abre o WhatsApp.
   - Unidade escolhida e nenhum exame: permitido, envia mensagem genérica.
4. "Nossas unidades": um card por unidade com foto da fachada, endereço, botão "Chamar no WhatsApp" (mensagem genérica) e link do Instagram.
5. "Clínica com profissionais": clínico geral, pediatria, dermatologia, nutrição e psicologia, com agenda que alterna entre as unidades. Também: eletrocardiograma, Holter e MAPA 24h, espirometria, ultrassonografias e citologia. Menção à coleta domiciliar. Sem nomes de profissionais nem agendas (pendência).
6. Rodapé: "Atendimento de segunda a sábado · [HORÁRIOS POR UNIDADE — A CONFIRMAR]".

## Dados (única fonte da verdade: data.js)
Nada de dado espalhado pelo HTML. Unidades, exames, grupos, textos, modo de link do WhatsApp e ID do GA4 ficam em data.js.

| id | Cidade | Endereço | Instagram | WhatsApp |
|---|---|---|---|---|
| arapiraca | Arapiraca (matriz) | Rua Nossa Senhora de Fátima, 360 · CEP 57300-340 | @vitalizearapiraca | link curto https://wa.me/message/77SLG6HENYHAH1 |
| coite | Coité do Nóia | Rua Governador Luís Cavalcante, 106 | @vitalizecoitedonoia | número 5582988057620 |
| igaci | Igaci | Rua Joaquim Mauricio, 76 | @vitalizeigaci | número 5582988057848 |
| junqueiro | Junqueiro | Praça Padre Aurélio Góis, 1296, Centro (veio do CNPJ, validar com o cliente) | @vitalizejunqueiro | link curto https://wa.me/message/SLVIKQ4VFRG5J1; alternativa: número central 5582999265275 |
| teotonio | Teotônio Vilela | Rua Manoelito Bernardino de Oliveira, 281 · CEP 57265-000 | @vitalizeteotoniovilela | link curto https://wa.me/message/ME6POBQXD3CXG1; alternativa: número próprio 5582982327118 |
| campoalegre | Campo Alegre | Rua Monsenhor Hildebrando V. Guimarães, 112 | @vitalizecampoalegre | número 5582987395438 |

- Instagram: `https://www.instagram.com/<handle sem @>/`.
- Arapiraca não tem número confirmado. O central 5582999265275 aparece no dossiê como telefone oficial de Arapiraca, mas NÃO está confirmado como WhatsApp da unidade: registrar no data.js como candidato DESATIVADO e só usar com minha aprovação.
- Nunca usar URLs de redirecionamento (l.meta.ai etc.): só os links limpos acima.

### Exames (20), em 6 grupos
- Check-up geral: Hemograma; Potássio, ureia e creatinina; Ácido úrico; TGO, TGP e Gama GT
- Tireoide: TSH, T4 (total e livre); T3 (total e livre)
- Hormônios: FSH; LH; Estradiol; Testosterona; DHEA sulfatado; Progesterona; Estrona
- Glicose: Insulina de jejum; Hemoglobina glicada; Homocisteína
- Vitaminas e ferro: Ferritina; Vitamina D
- Inflamação: Fibrinogênio; Proteína C reativa ultra-sensível

Fora do seletor por enquanto: sorológicos, microbiológicos, toxicológico, teste de DNA, sexagem fetal, teste do pezinho. O dossiê cita colesterol, glicemia e triglicerídeos em check-ups, mas eles NÃO estão nos 20 da arte: não incluir, registrar a divergência nas pendências.

## WhatsApp: regras
- Com número: `https://api.whatsapp.com/send?phone=<numero>&text=<mensagem com encodeURIComponent>`.
- Link curto: `https://wa.me/message/<CODIGO>?text=<mensagem>`. NÃO está confirmado que esse formato aceita `?text=`.
- Toda a montagem de URL vive em UMA função (`buildWhatsAppUrl`). Cada unidade tem um campo de modo (link curto ou número), para trocar só no data.js.
- Botões do WhatsApp são `<a href>` reais, com href recalculado a cada mudança de estado e `rel="noopener"`. Proibido `window.open` (bloqueio de popup no navegador do Instagram).
- Se o texto não chegar preenchido num link curto, usar o número alternativo quando existir e me avisar. Você não consegue verificar o pré-preenchimento: deixe como teste manual meu, no celular, dentro do navegador do Instagram, com passo a passo.

### Mensagem
```
Olá! Quero agendar na Vitalize de {cidade}.

Exames:
- {exame 1}
- {exame 2}

Pode me passar valores e horários disponíveis?
```
- Sem exames: omitir o bloco "Exames".
- Com os 20 marcados: trocar a lista por "Quero o check-up completo (os 20 exames)."
- Botão direto do card: "Olá! Quero atendimento na Vitalize de {cidade}."

## Marca
- Cores: amarelo #FEE505 (topo e ação), preto #1B1608, creme #FFFBE6, cinza-oliva #4A4328 (texto secundário).
- Fontes (Google Fonts, só os pesos usados, `display=swap`, preconnect): títulos Bricolage Grotesque 800; texto Figtree 400 a 700.
- Topo amarelo, resto claro. Botões com borda preta de 2 a 3 px e cantos bem arredondados.

### Logo
- Arquivos em /referencias/logos: logo-vitalize-horizontal.png (fundo transparente, texto preto e folha verde) e icone-vitalize.png (V + folha + frasco coloridos). Os originais recebidos do cliente foram tratados (o logo horizontal tinha o xadrez de transparência desenhado nos pixels); use somente estes.
- Topo amarelo: logo horizontal. Ícone colorido só sobre creme ou branco (o frasco perde contraste sobre o amarelo).
- Gerar versões WebP 1x e 2x em /public/img, com width e height. Se vetorizar sem perda, preferir SVG; senão, manter WebP e avisar. O logo do topo é a única imagem sem `loading="lazy"`.
- Favicon (32 e 180 px): só o "V" com a folha, sobre quadrado #FEE505. Imagem Open Graph 1200x630: logo horizontal sobre #FEE505.
- Alt: "Vitalize Clínica e Laboratório". Não redesenhar, recolorir nem distorcer. Pendência: pedir ao cliente o logo em vetor.

### Fotos das fachadas
Fotos já tratadas, quadradas (1:1, 1000x1000, JPG) em `/referencias/fotos/<id>.jpg` (nome do arquivo = id da unidade). Os originais, sem edição, ficam em `/referencias/fotos/originais/`. O tratamento: recorte quadrado, remoção de fios, reflexos de pessoas e parte dos reflexos de carros, e cor e brilho uniformes. Não reeditar nem aplicar filtros por cima. Exceção: `coite.jpg` e `igaci.jpg` são recriações feitas com IA (céu azul, vista frontal) enviadas pelo dono e substituem as versões tratadas.
Gerar WebP de até 800 px (qualidade ~75) em /public/img/unidades/<id>.webp, com width, height, alt ("Fachada da Vitalize em <cidade>") e lazy. Como já são 1:1, o card usa proporção 1:1 com `object-fit: cover`. Foto ausente: fundo amarelo com logo, sem imagem quebrada, e registrar na pendência. Nenhuma foto acima da dobra.
Ressalvas (registrar nas pendências):
- `campoalegre.jpg` vem de uma captura do Google Street View. Decisão do dono: usar provisoriamente, assumindo o risco de direitos; substituir por foto própria assim que o cliente enviar.
- `junqueiro.jpg` mostra a porta e o adesivo interno, não a fachada: confirmar com o cliente se serve.
- Em `campoalegre.jpg` os reflexos de carros no vidro foram apenas suavizados, não removidos; em `igaci.jpg` os fios sobre o banner foram mantidos para não danificar o texto.
- `arapiraca.jpg` inclui o mascote da marca.
- `coite.jpg` e `igaci.jpg` são recriações por IA: textos e telefones dentro da imagem (banner de Igaci, cartaz e adesivo da porta de Coité) saíram deformados ou inventados. NUNCA tratar esses números como dados do cliente (a fonte de contato é só o data.js). Pendência: borrar essas áreas ou regenerar com o texto fiel antes de publicar.

## Textos e tom
Popular e acolhedor: frases curtas, linguagem do dia a dia, no estilo da bio do Instagram da rede ("Conforto e praticidade", "Agende pelo WhatsApp"). Nenhum preço, desconto ou promessa de resultado de saúde; nada de "melhor da região" nem comparação com concorrentes. Todo texto criado fica em data.js (ou um bloco único) para o cliente revisar. Idioma pt-BR.

## Requisitos técnicos
- Mobile-first; sem rolagem horizontal a partir de 360 px (testar 360, 390 e 1280). Alvos de toque de no mínimo 44 px.
- Estado no cliente: unidade escolhida, exames marcados, lista detalhada aberta ou fechada.
- Acessibilidade: botões e checkboxes reais, `aria-pressed` nos botões de seleção, foco visível, contraste mínimo de 4.5:1, `lang="pt-BR"`.
- Desempenho: sem bibliotecas pesadas (única exceção: GA4, assíncrono e só após aceite). Imagens otimizadas.
- A barra fixa não pode cobrir conteúdo: reservar espaço no fim da página. O aviso de cookies também não pode cobri-la.
- `<head>`: title, meta description, Open Graph, `theme-color` #FEE505, favicon. Sem canonical nem og:url até existir domínio; URLs relativas.

## Google Analytics 4 e LGPD
- ID em data.js (`gaMeasurementId`), hoje placeholder "[ID DO GA4 — A CONFIRMAR]". Placeholder = nenhum script carrega.
- Aviso de cookies simples (aceitar/recusar), lembrado em localStorage. O gtag.js só carrega depois do aceite; sem aceite, nenhum evento.
- Eventos em snake_case, via função única `track(evento, parametros)`: `unit_selected` (unit_id), `whatsapp_click` (unit_id, exam_count, origem "barra" ou "card"), `checkup_complete_click` (unit_id).
- PRIVACIDADE: nunca enviar ao GA os nomes dos exames, só a quantidade (exames podem revelar condição de saúde).

## Publicação
GitHub + Vercel (Framework: Other, Output Directory: `public`, sem build). `vercel.json` mínimo: outputDirectory "public", cleanUrls true, cache longo para imagens e fontes locais, HTML sem cache longo. `.vercelignore`: referencias, tests. Cada push gera um preview, que uso para o teste real no celular. Domínio: o cliente vai comprar depois (pendência). NUNCA fazer push nem deploy sem o meu ok. Nunca commitar tokens, chaves ou o dossiê.

## Testes e critérios de aceite
- `tests/links.test.js` (node, sem dependências): para as 6 unidades, gera o link com 0, 1 e 20 exames e verifica cidade na mensagem, codificação e formato/domínio esperado. Imprime tabela com as 18 URLs.
- Cada unidade gera o WhatsApp certo, com a cidade correta.
- Marcar e desmarcar por grupo, por exame e pelo "Check-up completo" mantém contagem e botões coerentes.
- Sem unidade, o botão da barra fixa não abre o WhatsApp.
- Sem scroll horizontal em 360, 390 e 1280 px (Playwright ou equivalente, se disponível); barra fixa sem cobrir conteúdo.
- Nenhum placeholder escondido: todo "[A CONFIRMAR]" aparece na lista de pendências.

## Como trabalhar
- Responder em português, direto. Plano primeiro; só implementar depois do meu "ok".
- Ambiguidade que muda a arquitetura: perguntar. Detalhe visual: decidir e registrar no README.
- Não inventar dados. O que falta vira placeholder visível entre colchetes e entra nas pendências.
- Commits pequenos, mensagens claras em português.
- Skills (se instaladas): website-design:landing-page e frontend-design (visual); vectorlab-ux-skills (tipografia, espaçamento, paleta, viewports, anti-slop); design-skills:accessibility-audit e website-design:review-page (revisão final). As regras deste arquivo prevalecem.
- Ao terminar: rodar o script de testes, mostrar a tabela das 18 URLs e relatar o resultado.

## Pendências conhecidas (não resolver sozinho)
- Horários por unidade.
- Confirmar se as 6 unidades fazem os 20 exames.
- Testar o pré-preenchimento nos 3 links curtos (celular real, navegador do Instagram).
- WhatsApp de Arapiraca: confirmar se o número central 5582999265275 pode ser usado.
- Validar o endereço de Junqueiro.
- Arapiraca teve um segundo ponto no Centro (Rua 15 de Novembro): confirmar se ainda funciona.
- Divergência entre os 20 exames da arte e os exames citados nos check-ups do dossiê.
- Decidir se os outros exames da rede entram no seletor.
- Lista de profissionais (hoje só as especialidades).
- ID do GA4 (criar a propriedade, de preferência na conta do cliente).
- Foto própria de Campo Alegre (a atual é do Street View), foto de fachada de Junqueiro (a atual mostra só a porta) e logo em vetor.
- Domínio do cliente.
