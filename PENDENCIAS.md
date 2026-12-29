# Pendências

O que falta fazer no Estampaí. Item pronto sai da lista; o histórico fica no git.

## Propósito (a régua para decidir o que entra)

Um sistema para criar camisetas únicas e personalizadas a partir de estilos com curadoria: o Lucas observa o mercado, escolhe os estilos mais usados e o sistema já entrega tudo formatado.

- Toda geração tem que ser **usável numa camiseta real** e **diferente** da anterior. Se uma combinação não passa nisso, ela sai.
- Nada de moldura ou ornamento desenhado em código no lugar de ilustração: fica simples demais (arcos, raios e rosácea saíram em 28/12). Vão no meio da arte também é defeito.
- A estética vem de regras de design: hierarquia, formas, contraste, espaço negativo.
- Mostra ideias para quem não sabe o que existe.
- Vantagens sobre gerar com IA: não gasta tokens, as referências já estão escolhidas, tudo sai em camadas e dá para mudar uma parte sem mexer no resto.

## Esperando imagens do Lucas

- [ ] **Look feminino**: frente e costas, nas mesmas camisetas (preta, branca, lavada, oversized lavada). A mesma modelo, pose e fundo em todas; só a camiseta muda.
- [ ] **Look oversized preta e oversized branca**, frente e costas, com a mesma pose e o mesmo fundo das atuais. Hoje aparece a normal com um aviso.
- [ ] **Outros arcanjos**: duas versões alinhadas de cada, a completa sem título e a só com o personagem, no maior tamanho possível.
- [ ] **Fotos de fundo para o Cartão-postal dos Anos 80** (letras grandes como janelas): 4 a 6 paisagens coloridas em pé, sem texto. Praia com prédios, lancha, flamingo, pôr do sol com coqueiro.

## Para fazer

- [ ] **Glitch**, estilo novo (referências do Lucas em 28/12/2026): figura ou foto rasgada em faixas horizontais, sobra de ciano e magenta, título largo e quebrado, selos pequenos (globo, código de barras, 18+), texto miúdo. Figuras do pacote: rosto de perfil, estátua, caveiras, coração, prédio, carro, computador, boca. Quase tudo dá para fazer por regra em cima das figuras que já existem e da foto da pessoa.
- [ ] **Pôster ilustrado** (referência "Stars Traveler"): título em blocos, linha fina, número e selos fixos, e uma ilustração central em 3 cores. O modelo é nosso; a ilustração muda. Começar com 3 ou 4 imagens geradas pelo Lucas.
- [ ] Gótico: silhueta manchada em uma cor só com título em contorno e frase escrita à mão (pacote "Gothic": Vengeance, Blessed, Bleedskin).
- [ ] Garotas góticas: três entraram em 28/12/2026. Para somar, imagem no mesmo padrão (preto, branco e uma cor, fundo preto liso, sem texto) e rodar `scripts/cut-character.py`. Podem ir também para o streetwear.
- [ ] Look: escolher entre modelo masculino e feminino, quando as fotos chegarem.
- [ ] Letras que faltam na coleção, vistas nas referências do gótico: gótica afiada e tribal simétrica. Melhorar a de espinhos em contorno.
- [ ] Clima da arte: frase, figura e letra têm que combinar. A tabela de letras (`FITS` em `letters/titleFonts.ts`) já vale para streetwear, gótico e Só texto, e frase engraçada nunca sai em letra gótica. Falta estender para os outros estilos e para cores.
- [ ] Streetwear: separar melhor do gótico. Já entraram rosas, peônia, mariposa e mãos em oração; anjo com livro, busto e caveira ainda se repetem.
- [ ] Das referências de streetwear (27/12): título deformado em onda e emblemas pequenos com globo e coordenadas. Já entraram: título dividido, selo redondo, letra misturada (no computador) e botões por cima das letras do arco.
- [ ] Mais figuras coloridas de gravura antiga (pássaros, cobra, outras flores): as flores foram o que o Lucas mais gostou. Evitar figura branca, que some na camiseta branca.
- [ ] Levar a densidade nova (eco, anel, malha, selos) para os outros estilos.
- [ ] Interface: ferramentas mais simples. No celular a camiseta já fica fixa; falta testar em aparelho de verdade.
- [ ] Layouts novos dentro de cada estilo, sem perder a cara dele, começando pelo Neo-brutalismo. Primeiro com regras e embaralhando; com IA só mais para frente.
- [ ] Refinar estilo por estilo com folhas numeradas de sorteios reais, que o Lucas marca pelo número. Neo-brutalismo e Anos 70 passaram por isso em 28/12/2026; faltam streetwear, gótico, Só texto e bootleg.
- [ ] Anos 70: Pista, Raios e as paisagens novas entraram em 28/12/2026; falta a opinião dele.
- [ ] Anos 80: Triângulo e Noite neon entraram em 28/12/2026; falta a opinião dele. Depois: Objetos (fita, rádio) e Cartão-postal.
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
