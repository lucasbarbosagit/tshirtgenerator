# Pendências

> **Agora (29/12/2026): só ajustar o que já existe.** Nada de estilo, figura ou composição nova até o Lucas aprovar os estilos atuais, um por vez. Ordem: Gravura, Só texto, bootleg, depois os que faltam opinião (Glitch, Anos 70, Anos 80).

O que falta fazer no Estampaí. Item pronto sai da lista; o histórico fica no git.

## Propósito (a régua para decidir o que entra)

Um sistema para criar camisetas únicas e personalizadas a partir de estilos com curadoria: o Lucas observa o mercado, escolhe os estilos mais usados e o sistema já entrega tudo formatado.

- Toda geração tem que ser **usável numa camiseta real** e **diferente** da anterior. Se uma combinação não passa nisso, ela sai.
- Nada de moldura ou ornamento desenhado em código no lugar de ilustração: fica simples demais (arcos, raios e rosácea saíram em 28/12). Vão no meio da arte também é defeito.
- Organização: **grupo** (Streetwear, Retrô) e, dentro, **estilo**. Muda a cara da arte inteira (letra, cor, textura, figura)? É estilo. Muda só a arrumação? É composição. A lista fica em `STYLE_GROUPS` (`styles.ts`).
- A estética vem de regras de design: hierarquia, formas, contraste, espaço negativo.
- Mostra ideias para quem não sabe o que existe. É o diferencial sobre o Vexels, que tem bons modelos mas sem direção: aqui a pessoa tem que descobrir um estilo que não conhecia.
- O site entrega o arquivo; não vende nem imprime camiseta (02/01/2027).
- Vantagens sobre gerar com IA: não gasta tokens, as referências já estão escolhidas, tudo sai em camadas e dá para mudar uma parte sem mexer no resto.

## Interface e portfólio (01/01/2027)

Home e editor com o mesmo visual (Archivo, grafite, amarelo só na ação principal), ainda só no computador. Só texto e Bootleg ficam fora do sorteio geral até a revisão (`MIXED_STYLES` em `home/homeStyles.ts`).

- [ ] Antes de publicar: refazer `docs/home.jpg` e conferir o README.
- [x] Revisão de UX (02/01/2027), primeira leva: lugar guardado para a camiseta enquanto a home carrega, "Sua arte" no menu, ajustes da peça no lugar da lista no celular, desfazer sobre a camiseta, baixar por uso (imprimir ou postar) com explicação de como virar camiseta.
- [x] Página de descoberta, primeiro esboço (02/01/2027): a galeria abre com seis gostos e depois os estilos um por um, com de onde vêm (`home/moods.ts`). No menu, "Galeria" virou "Descobrir". Depois: a página aprender com as artes que a pessoa marcou.
- [ ] Bootleg na descoberta: as quatro camisetas usam a mesma foto e o nome "Pérola". Precisa de 3 ou 4 fotos de exemplo diferentes (pessoas que não existem).
- [x] Mais camisetas brancas e coloridas no sorteio: cada estilo tem a lista dele (`shirts` em `style.ts`), e tinta que some no tecido fica de fora (`CAMOUFLAGE` em `home/createOptions.ts`).
- [ ] Revisão de UX, o que falta: avisar onde a arte fica salva; busca que diz o que não entendeu; juntar os três botões de voltar atrás; explicar os cadeados no toque; "Salvar foto" perto da foto; 3D melhor; prévia das figuras enquanto carregam; nome das cores da camiseta; assinatura do autor e link do GitHub; home mais leve (um arquivo de 745 KB).
- [x] Link para cada arte (02/01/2027, `share/`): a arte vai comprimida no endereço e abre em uma página com a camiseta no cabide. Não vale para arte com foto enviada. Falta a opinião do Lucas.
- [ ] Trazer os testes para dentro do repositório, com checagem automática no GitHub, e dividir os arquivos maiores.
- [x] Editor na camiseta (`editor.css`): foto na tela toda, painéis soltos, zoom na estampa. Lucas aprovou o visual.
- [ ] Efeitos por peça no editor (uma tinta, alto contraste, negativo), com prévia.
- [x] Home em tela cheia: a do centro é a camiseta no cabide, as dos lados ficam dobradas, cada uma sobre uma cor, e abrem ao chegar no centro (fotos em `public/shirts/hung` e `folded`) (`home/ShirtReel.tsx`). Categorias e botões com ícone; a galeria virou página própria em `#galeria` (`home/GalleryPage.tsx`). Falta a opinião do Lucas.
- [x] Editor como mesa de trabalho: camiseta lisa e inteira sobre cinza neutro, sem cabide e sem luz por cima da arte (`public/shirts/flat`); Look e 3D são a arte aplicada. Controles em vidro escuro, e o menu de estilos é o mesmo da home (`StyleMenu.tsx`). Falta a opinião do Lucas.
- [x] Galeria com todas as camisetas no cabide, sobre cartões coloridos.
- [x] Editor reorganizado (02/01/2027): à esquerda, o que se coloca (Modelos, Texto, Figuras, Enviar, Camiseta); à direita, camadas e ajustes do que está escolhido. "Trocar figura" abre o acervo, e "Ver no mockup" mostra Camiseta (fotos com modelo), Look e 3D. Cada estilo preenche a mesma interface (`stylePanel.ts`). Falta a opinião do Lucas.
- [x] Letreiros prontos no menu Texto (etapa 2 da reorganização): 13 modelos, no lugar do título da arte ou soltos. Falta a opinião do Lucas.
- [ ] Máscara (foto dentro da letra ou da forma), depois dos letreiros.
- [ ] Estudo de caso para portfólio e LinkedIn: "gerar é fácil, difícil é só gerar coisa boa".
- [ ] UI generativa: só depois do resto. Trocar de tema com a arte não é UI generativa. A versão que faz sentido: a pessoa escreve "mais sombrio" e a IA escolhe entre as opções do sistema e mostra só os controles úteis. Precisa de servidor.

## Esperando imagens do Lucas

- [ ] **Look feminino**: frente e costas, nas mesmas camisetas (preta, branca, lavada, oversized lavada). A mesma modelo, pose e fundo em todas; só a camiseta muda.
- [ ] **Look oversized preta e oversized branca**, frente e costas, com a mesma pose e o mesmo fundo das atuais. Hoje aparece a normal com um aviso.
- [ ] **Outros arcanjos**: duas versões alinhadas de cada, a completa sem título e a só com o personagem, no maior tamanho possível.
- [ ] **Fotos de fundo para o Cartão-postal dos Anos 80** (letras grandes como janelas): 4 a 6 paisagens coloridas em pé, sem texto. Praia com prédios, lancha, flamingo, pôr do sol com coqueiro.

- [ ] **Neo-brutalismo**: um objeto no lugar do computador, que o Lucas acha parecido demais com arte que já existe (layout fica), e uma ou duas figuras no lugar do prédio. Objeto inteiro, em preto e branco, fundo branco liso, sem texto nem marca.

## Para fazer

- [ ] Glitch: entrou em 29/12/2026 com quatro composições; falta a opinião do Lucas. Depois: rosto de perfil (não achei escultura boa em domínio público), objetos (computador, videogame) e boca.
- [ ] **Pôster ilustrado** (referência "Stars Traveler"): título em blocos, linha fina, número e selos fixos, e uma ilustração central em 3 cores. O modelo é nosso; a ilustração muda. Começar com 3 ou 4 imagens geradas pelo Lucas; a primeira (ET em moto espacial, fundo preto) chegou em 29/12/2026.
- [ ] Garotas góticas: três entraram em 28/12/2026. Para somar, imagem no mesmo padrão (preto, branco e uma cor, fundo preto liso, sem texto) e rodar `scripts/cut-character.py` e `scripts/make-stain.py` (composição Mancha). 
- [ ] Look: escolher entre modelo masculino e feminino, quando as fotos chegarem.
- [ ] Letras que faltam na coleção, vistas nas referências do gótico: gótica afiada e tribal simétrica. Melhorar a de espinhos em contorno.
- [ ] Clima da arte: frase, figura e letra têm que combinar. A tabela de letras (`FITS` em `letters/titleFonts.ts`) já vale para Gravura, gótico e Só texto, e frase engraçada nunca sai em letra gótica. Falta estender para os outros estilos e para cores.
- [ ] Gravura, das referências de streetwear (27/12): título deformado em onda e emblemas pequenos com globo e coordenadas. Já entraram: título dividido, selo redondo, letra misturada (no computador) e botões por cima das letras do arco.
- [ ] Mais figuras coloridas de gravura antiga, só depois dos ajustes: a peônia é a que o Lucas mais gosta. Cobra, gaviões e a rosa não agradaram (29/12/2026). Evitar figura branca, que some na camiseta branca.
- [ ] Levar a densidade nova (eco, anel, malha, selos) para os outros estilos.
- [ ] Interface: ferramentas mais simples. No celular a camiseta já fica fixa; falta testar em aparelho de verdade.
- [ ] Layouts novos dentro de cada estilo, sem perder a cara dele, começando pelo Neo-brutalismo. Primeiro com regras e embaralhando; com IA só mais para frente.
- [ ] Refinar estilo por estilo com folhas numeradas de sorteios reais, que o Lucas marca pelo número. Neo-brutalismo e Anos 70 passaram por isso em 28/12/2026; gótico e Gravura em 29/12/2026; faltam Só texto e bootleg.
- [ ] Anos 70: fora da vitrine, da busca e do sorteio desde 01/01/2027 (`paused` em `styles.ts`). O carro solto no meio da paisagem ficou estranho. Só volta quando tudo estiver ótimo.
- [ ] Anos 80: o Triângulo é "a melhor disparado" (Lucas, 01/01/2027). No sorteio ficaram só ele e o carro (Noite neon), com lugares do Brasil ou de fora em inglês. Horizonte e Colagem saíram. Falta a opinião dele sobre o carro refeito.
- [ ] Neo-brutalismo: figuras novas (deusa, mãos, corrente e prédio refeitos), figura saindo do quadro e menos enfeite em 30/12/2026. Coração, estátua romana e prédio saíram do sorteio: só por pedido. A Grade perdeu o quadrinho que repetia a figura.
- [ ] Textos: todo estilo mistura sério, inglês e um pouco de humor (30/12/2026: neo-brutalismo, Só texto, Anos 70 e Anos 80 completados). Evitar ditado popular batido ("Olho gordo"). Gótico fica sem humor, de propósito.
- [x] Arcanjos novos: pose de frente e compacta, como a do Rafael (a preferida dele em 30/12/2026); voo na diagonal com a perna esticada perde peso.
  - 31/12/2026: Miguel, Rafael e Uriel novos, corpo e manto claros (referência: MCD) e asas em ouro que seguem a cor da arte. Arco, Dividido, Portal e Emblema saíram das opções dos arcanjos. As gravuras antigas de Miguel e Rafael saíram também do gótico. Miguel atacando foi testado e ficou de fora: corpo menor e destoa dos outros.
  - 01/01/2027, gótico: a estátua do túmulo virou a tábua espírita (sem a palavra "Ouija", marca registrada da Hasbro: o título é da própria arte) e o anjo acorrentado virou a anja caída. Mancha na cor Osso agora sai clara.
- [ ] Só texto: em "Fiado só amanhã", a cursiva cobre o acento e se lê "SO".
- [ ] Poucas fontes, bem escolhidas, para cada estilo.

## Antes de vender

- [ ] Imprimir uma peça de teste, principalmente dos arcanjos: a imagem de origem é pequena.
- [ ] Escolher a gráfica e usar o limite dela em "Área máxima de impressão".
- [ ] Carros: tirei placa e logotipos, mas o formato do Fusca é reconhecível e a Volkswagen protege a marca. Conferir antes de vender e não escrever "Fusca" na estampa.
- [ ] Conferir as citações usadas nas estampas.
- [ ] Conferir se os termos da IA permitem uso comercial das imagens geradas.

## Mais para frente

- Biblioteca de imagens
- Verificador de design mais completo
- Servidor
- IA dentro do site, como ilustradora do modelo: o layout, as cores e as letras são do sistema, e a IA só desenha a figura no padrão pedido (3 tintas, fundo liso, enquadramento certo). O recorte em camadas já existe em `scripts/cut-character.py`.
