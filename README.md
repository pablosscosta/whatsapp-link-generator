# WhatsApp Link Generator

Gerador de link e QR code que abrem o WhatsApp com o número certo e uma mensagem pronta, para quem
divulga um contato e quer que a conversa já chegue começada e identificada.

[![CI](https://github.com/pablosscosta/whatsapp-link-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/pablosscosta/whatsapp-link-generator/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6)

## Demonstração

**https://pablosscosta.github.io/whatsapp-link-generator/**

![Demonstração com dados fictícios: o mesmo link gerado no desktop e no celular, com resumo, QR code e a confirmação "Copiado!"](docs/assets/demo.gif)

_Demonstração com dados fictícios, gravada com o Playwright ([como regravar](docs/demo/README.md))._

## O problema

Numa loja em que toda a equipe usa o mesmo WhatsApp, o cliente que viu a promoção no status de um
atendente manda mensagem para o número geral, e nada garante que vai ser atendido por quem o trouxe. O
atendente pode perder a comissão.

Esse caso é a origem, não o limite: a ferramenta serve a qualquer pessoa que queira divulgar um
WhatsApp com a conversa já começada, e só se especializa quando houver demanda real
([roadmap](docs/ROADMAP.md)).

## Funcionalidades

- Número de destino em qualquer formato comum (`(11) 90000-0000`, `+55 11 90000-0000`), formatado
  enquanto a pessoa digita ou cola, com validação de DDD e do tamanho de celular e fixo.
- Mensagem pronta opcional, de até 500 caracteres, com acentos, emojis e quebras de linha.
- Resumo legível do resultado: o número formatado (`+55 (11) 90000-0000`) e a mensagem num balão,
  para conferir antes de divulgar.
- QR code exibido na tela e para baixar em PNG (1024 px) ou SVG.
- **Texto do convite** opcional, de até 300 caracteres, que vai antes do link ao copiar ou
  compartilhar, para quem recebe saber o que o link faz antes de tocar nele.
- Um botão para copiar o que vai ser divulgado ("Copiar convite" ou "Copiar link", com a confirmação
  "Copiado!") e outro para abrir no WhatsApp. Se a cópia automática falhar, o texto aparece num campo
  para copiar à mão.
- **Compartilhar** no celular: abre o menu de compartilhamento do aparelho com a imagem do QR code e o
  convite com o link, pronto para o status do WhatsApp. O botão só aparece onde o navegador oferece
  esse recurso.
- Prévia própria do endereço do gerador: ao colar o link do site no WhatsApp ou numa rede social,
  aparece um cartão com título, descrição e imagem.
- No celular, a página rola até o resultado e o foco vai para ele (leitores de tela o anunciam). No
  desktop, formulário e resultado ficam lado a lado.
- Ao editar o formulário, o resultado anterior some, para não divulgar um link desatualizado.

O link e o QR code **não expiram** e não dependem deste site: o QR code guarda o próprio link
`wa.me`, então continua funcionando mesmo se o site sair do ar. Em compensação, não dá para editá-los
depois de divulgados; para mudar o número ou a mensagem, é preciso gerar um novo.

Nada é salvo: tudo acontece no navegador.

## Tecnologias

- **React + TypeScript (strict) + Vite**: SPA estática, sem servidor, com tipagem rígida.
- **[`qrcode`](https://www.npmjs.com/package/qrcode)**: a única dependência de produção além do React.
  Gera SVG e PNG a partir do mesmo texto, que são exatamente os dois downloads; codificar QR na mão
  seria reinventar algo complexo.
- **Vitest + Testing Library**: testes do comportamento do usuário.
- **ESLint + Prettier**: lint e formatação.
- **GitHub Actions + GitHub Pages**: CI e hospedagem gratuitos, sem cold start.

## Arquitetura

```mermaid
flowchart LR
  A[Quem divulga] -->|número + mensagem| B[SPA React<br/>GitHub Pages]
  B -->|gera| C[Link wa.me + QR code]
  C -->|convite + link ou QR code| D[Quem recebe]
  D -->|abre| E[WhatsApp com mensagem pronta]
```

O MVP não tem backend: o link `wa.me` é montado no navegador a partir do número e da mensagem. Um
backend (Django + Koyeb + Neon) só entra quando houver necessidade de contar cliques e editar links já
divulgados ([ADR 0001](docs/adr/0001-mvp-estatico-e-hospedagem.md)).

## Como rodar localmente

Pré-requisito: Node 24 (`.nvmrc`). Não há variáveis de ambiente.

```bash
npm install
npm run dev     # http://localhost:5173/whatsapp-link-generator/
```

Outros comandos: `npm run lint`, `npm run format`, `npm run build` e `npm run preview`.

### Testar o Compartilhar no celular

O botão **Compartilhar** só aparece em contexto seguro (HTTPS ou `localhost`) e não existe no Chrome e
no Firefox de desktop no Linux. Para testar num celular na mesma rede:

```bash
npm run dev:https   # https://<IP do computador>:5173/whatsapp-link-generator/
```

O servidor usa um certificado autoassinado (o navegador pede para aceitar) e fica **visível para toda
a rede local**. Use só numa rede confiável e desligue ao terminar.

## Testes

```bash
npm test                # modo watch
npm run test:coverage   # uma vez, com cobertura, como no CI
```

- **Regras (`src/lib/`)**: normalização, validação e formatação do número (formatos, DDI, DDD,
  celular e fixo), máscara enquanto digita e posição do cursor, montagem do link (acentos, emojis,
  quebras de linha e caracteres reservados), texto do convite, geração do QR code em SVG e PNG e
  conversão do PNG em arquivo.
- **Interface (`src/App.test.tsx`)**: o fluxo do usuário com Testing Library — resumo e QR code,
  máscara (digitar, colar, editar no meio, apagar com Delete), erros de validação, convite, copiar
  (convite ou link, confirmação, volta do botão e falha), downloads, compartilhar (com imagem, só
  texto, cancelado, falha e navegador sem suporte), foco e rolagem até o resultado.
- **Prévia (`src/shareCard.test.ts`)**: as tags Open Graph do `index.html` e a imagem que elas citam.

O CI roda lint, verificação de formatação, testes com cobertura mínima de 70% e build em todo PR.

## Decisões e aprendizados

- **Começar sem backend:** o problema principal se resolve no navegador; infraestrutura só entra com
  necessidade comprovada ([ADR 0001](docs/adr/0001-mvp-estatico-e-hospedagem.md)).
- **Hospedagem escolhida pelo caminho crítico:** quem escaneia o QR não pode esperar um servidor
  acordar, o que descartou planos gratuitos com cold start longo. O Netlify ficou de fora de propósito:
  o plano gratuito divide créditos com o site do portfólio.
- **Confiança no link sem servidor:** o cartão do `wa.me` é do WhatsApp e não dá para mudá-lo, e uma
  prévia própria por link exige servidor, porque o robô que monta a prévia não executa JavaScript. Por
  isso o convite resolve agora, no próprio texto, e a prévia por link fica para a etapa de contas
  ([ADR 0002](docs/adr/0002-convite-agora-previa-por-link-com-backend.md)).
- **Máscara sem o cursor pular:** formatar um campo controlado do React joga o cursor para o fim. A
  solução conta os dígitos antes do cursor, escreve o valor formatado e reposiciona o cursor depois
  do mesmo dígito; o Delete sobre um separador apaga o dígito seguinte. A máscara nunca descarta
  dígitos: quem aponta o número errado é a validação.
- **Regras em funções puras:** validação, máscara, montagem do link e do convite ficam fora dos
  componentes, com testes unitários rápidos; os componentes só cuidam da interface.
- **Erros visíveis, nunca engolidos:** falhas ao copiar, compartilhar ou gerar o QR code aparecem para
  o usuário com uma alternativa (copiar o texto à mão, copiar em vez de compartilhar). Fechar o menu
  de compartilhamento sem escolher não é erro, e o botão some onde o recurso não existe.

## Próximos passos

- **Contas:** links curtos editáveis (`/r/<slug>`) com prévia própria por link e contagem de cliques,
  com Django + DRF.
- **Equipe:** só com demanda de uma equipe real.

Detalhes e critérios no [roadmap](docs/ROADMAP.md).

## Licença

[MIT](LICENSE).

## Autor

**Pablo Costa**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-pablosilva013-0A66C2)](https://www.linkedin.com/in/pablosilva013)
[![GitHub](https://img.shields.io/badge/GitHub-pablosscosta-181717?logo=github&logoColor=white)](https://github.com/pablosscosta)
[![Portfólio](https://img.shields.io/badge/Portf%C3%B3lio-acessar-0F766E?logo=netlify&logoColor=white)](https://portfolio-pablosscosta.netlify.app/)
