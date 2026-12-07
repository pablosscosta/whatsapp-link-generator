# 0002. Convite no texto agora, prévia própria por link só com backend

- **Status:** aceita
- **Data:** 2026-12-07

## Contexto

Quando alguém recebe o link `wa.me` no WhatsApp, a prévia mostra só o número e um cartão genérico do
próprio WhatsApp. Para quem não conhece o recurso ou desconfia de links, isso não explica o que vai
acontecer ao tocar.

Esse cartão é montado pelo WhatsApp a partir da página `wa.me`, que não é nossa. Uma prévia com título,
descrição e imagem próprios exige que o link aponte para uma página nossa com as tags Open Graph no
HTML. O robô que monta a prévia não executa JavaScript, então um site estático só consegue ter uma
prévia fixa, e não uma por link. O MVP não tem servidor ([ADR 0001](0001-mvp-estatico-e-hospedagem.md)).

## Decisão

- **Agora, sem backend:** um campo opcional **Texto do convite** (até 300 caracteres). O texto vai
  antes do link ao copiar e ao compartilhar, montado pela função pura `buildShareText(invite, url)`.
  O campo começa vazio, com um exemplo neutro de placeholder; sem convite, vai só o link.
- **Um único botão de copiar**, que envia o mesmo texto do Compartilhar ("Copiar convite" ou "Copiar
  link").
- **Prévia fixa do gerador:** tags Open Graph estáticas no `index.html` e uma imagem gerada por script
  (`docs/demo/og-image.mjs`), para o endereço do próprio site.
- **Com backend (etapa de contas):** link curto `/r/<slug>` com tags Open Graph renderizadas pelo
  servidor para cada link. O convite continua igual; só muda a URL que `buildShareText` recebe.

## Alternativas

- **Construir já o link curto com prévia por link:** resolve melhor, mas antecipa o backend e o
  cold start que a ADR 0001 adiou sem necessidade comprovada.
- **Deixar só o link `wa.me`:** não resolve a desconfiança de quem recebe.
- **Convite com texto padrão preenchido:** rejeitado; um texto pronto empurraria o produto para um caso
  específico (loja, atendente) e iria junto sem a pessoa perceber. O placeholder mostra o exemplo sem
  enviá-lo.
- **Dois botões (copiar link e copiar convite):** testado e descartado; a diferença entre eles não era
  clara para quem usa.

## Consequências

- Quem recebe vê, acima do link, um texto escrito por quem divulgou, sem custo nem servidor.
- Ao compartilhar com a imagem do QR code, o WhatsApp mostra a imagem e o texto, e não o cartão do
  `wa.me`; sem imagem, o cartão genérico continua aparecendo abaixo do convite.
- As tags Open Graph usam o endereço absoluto do site: renomear o repositório ou mudar o domínio exige
  atualizar o `index.html` (um teste confere as tags e a imagem).
- O WhatsApp guarda a prévia em cache; uma imagem nova pode demorar a aparecer.
- Os links e QR codes já divulgados continuam apontando para o `wa.me` e não ganham prévia própria
  depois; isso só vale para links curtos criados na etapa de contas.
