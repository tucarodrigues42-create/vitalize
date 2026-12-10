# Vitalize Clínica e Laboratório — site one page

Este repositório deve ser privado. O contexto completo do projeto está em `CLAUDE.md`.

- `public/` — tudo que vai ao ar (Vercel: Framework Other, Output Directory `public`, sem build).
- `referencias/` — materiais do cliente. Nunca é publicado.
- `tests/` — testes dos links do WhatsApp (`node tests/links.test.js`).

O README completo (como rodar, editar unidades e exames, trocar o formato do link do WhatsApp, GA4 e publicação) é gerado na Etapa 5 do trabalho.

## Decisões visuais (Etapa 2)
- Fontes hospedadas no próprio site (`public/fonts`, subconjunto latino em WOFF2): nenhuma requisição ao Google antes do aceite de cookies.
- Botões de cidade em 2 colunas no celular (3 a partir de 560 px), com bolinha de seleção; o escolhido fica preto com texto amarelo.
- "Check-up completo" e grupos usam `aria-pressed` com três estados: vazio, `mixed` (parte marcada, traço) e `true` (tudo marcado, check).
- Cards das unidades: foto 1:1 pequena ao lado do texto no celular, para a lista não ficar longa; 2 colunas a partir de 760 px e 3 a partir de 1080 px.
- Barra fixa preta com botão amarelo; a página reserva no fim exatamente a altura da barra (medida pelo JS).
- Links do WhatsApp abrem com `target="_blank" rel="noopener"` (testar no navegador do Instagram).
- Fotos provisórias: Coité (banner com "melhores preços") e Teotônio (reflexo de pessoa) usam o fallback amarelo com logo até chegarem as fotos tratadas.
