# Roadmap

Estratégia: uma base versátil, que qualquer pessoa usa sozinha e sem compromisso. A ferramenta só se
especializa (equipes, lojas) quando surgir uma demanda real, e não por suposição.

## Lote 1: convite, prévia do gerador e máscara do número

Sem backend. Branch `feat/share-invite-og-phone-mask`.

- [x] **Texto de convite ao compartilhar:** o link vai acompanhado de um texto que explica o que ele
      faz, para quem recebe confiar antes de tocar.
- [x] **Prévia do gerador:** tags Open Graph no `index.html`, para o endereço do gerador aparecer com
      título, descrição e imagem ao ser compartilhado.
- [x] **Máscara no número:** o número é formatado enquanto a pessoa digita ou cola.

### Critérios de aceite

1. Ao compartilhar, quem recebe vê o convite e, abaixo dele, o link. Com a imagem do QR code, o texto
   acompanha a imagem.
2. O convite é opcional: o campo começa vazio, com um exemplo neutro de placeholder (sem citar loja
   ou atendente). Sem convite, copia-se e compartilha-se só o link.
3. Um único botão de copiar envia o mesmo texto do Compartilhar; o rótulo diz o que vai ser copiado
   ("Copiar convite" ou "Copiar link").
4. Colar o endereço do gerador no WhatsApp mostra um cartão com título, descrição e imagem próprios
   (conferido depois do deploy). **Pendente:** as tags e a imagem estão testadas; falta conferir no
   WhatsApp depois do merge.
5. O número ganha formatação enquanto a pessoa digita ou cola, sem o cursor pular para o fim ao
   editar no meio, e as mensagens de validação continuam as mesmas.
6. Nada é enviado a terceiros e nenhuma dependência de produção é adicionada.

## Pendente: Contas (com backend)

- **Link curto no nosso domínio** (`/r/<slug>`) com prévia própria no WhatsApp: título, descrição e
  imagem de cada link. Precisa de servidor porque o robô que monta a prévia não executa JavaScript:
  as tags Open Graph têm que vir no HTML.
- O convite do lote 1 passa a usar o link curto; só muda a URL que a função recebe.
- Recuperação de senha por e-mail, personalização do QR code e cliques por origem.

## Pendente: Equipe (só com demanda real)

Gatilho: um pedido de uma equipe que já usa a ferramenta, não uma suposição nossa.

- **Nome de quem atende**, sugerindo a mensagem ("Olá! Quero ser atendido pela Ana.").
- **Cartaz para imprimir**, com o QR code, um título e uma instrução curta.
- Um link por atendente e painel do gerente.
