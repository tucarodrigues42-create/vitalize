Você vai construir o site da Vitalize Clínica e Laboratório. Todo o contexto, as regras e os critérios de aceite estão no CLAUDE.md da raiz: leia por inteiro antes de qualquer coisa. Os materiais do cliente estão em /referencias (veja referencias/LEIAME.md).

## Etapa 0: leitura e plano (não escreva código ainda)
1. Leia o CLAUDE.md e o referencias/LEIAME.md.
2. Confira o que existe de fato em /referencias. Extraia só o texto do dossiê HTML com um script (não abra o arquivo inteiro) e olhe os logos. Diga claramente o que está faltando (arte dos 20 exames, protótipo, fotos das fachadas) e o que você fará sem isso.
3. Crie a branch feat/site-v1 (sem push).
4. Devolva um plano curto (máximo de uma tela) com:
   - stack confirmada (ou o que você mudaria, com justificativa);
   - esquema do data.js (campos de cada unidade, incluindo modo do link do WhatsApp e número alternativo desativado) e estrutura final de /public;
   - desenho do estado e do fluxo do JS: como unidade, exames, grupos e "Check-up completo" ficam sempre coerentes (uma única fonte de estado, render derivado);
   - divergências que você achou entre o CLAUDE.md, o dossiê e os materiais;
   - riscos (link curto sem ?text=, navegador do Instagram, barra fixa com teclado e aviso de cookies, logo, fotos faltando);
   - no máximo 5 perguntas, só as que mudam a arquitetura.
5. Pare e espere o meu "ok".

## Etapas depois do ok (uma de cada vez; ao fim de cada uma, mostre o resultado e espere eu liberar a próxima)
1. **Núcleo, sem visual:** data.js, estado, `buildWhatsAppUrl`, montagem da mensagem e tests/links.test.js passando, com a tabela das 18 URLs.
2. **Página:** HTML e CSS mobile-first nas 6 seções, com a marca, os logos e as fotos tratados, e a barra fixa funcionando. Use as skills de design indicadas no CLAUDE.md. Se faltar o protótipo, siga o fluxo descrito no CLAUDE.md.
3. **Analytics e cookies:** aviso de cookies, `track()` e GA4 só após aceite, ainda com ID placeholder.
4. **Revisão:** acessibilidade, 360, 390 e 1280 px sem rolagem horizontal, contraste, desempenho, e checagem de cada critério de aceite do CLAUDE.md.
5. **Entrega:** README completo (como rodar, editar unidades e exames, trocar o formato do link do WhatsApp, criar o GA4, publicar na Vercel), ajustes em vercel.json, .gitignore e .vercelignore, e a lista final de pendências e riscos.

## Regras
- Sem push, sem deploy, sem merge e sem instalar dependências globais sem me perguntar.
- Não invente dados: o que faltar vira placeholder visível entre colchetes e entra nas pendências.
- Se uma regra do CLAUDE.md parecer errada ou conflitar com o dossiê, avise antes de contornar.
- Responda em português, direto, sem repetir o que já está no CLAUDE.md.

Comece agora pela Etapa 0.
