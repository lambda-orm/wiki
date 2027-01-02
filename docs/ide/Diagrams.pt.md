# Diagramas {#diagrams}

Um diagrama do domínio desenha as entidades escolhidas como caixas, com as suas propriedades
(as obrigatórias em negrito, uma entidade abstrata em itálico), e as suas relações como linhas com a sua cardinalidade
(**1 — N**, **1 — 1**); uma herança é uma linha tracejada com um triângulo vazado. Use um para explicar uma parte do
domínio, para ver o que uma entidade alcança antes de escrever uma consulta, ou para exportá-lo para um documento. Os
diagramas são salvos no [workbench](Projects.md), como as consultas.

![Um diagrama](images/ide-diagram.png)

Cada propriedade de uma caixa mostra, nesta ordem, **PK** ou **FK** quando é uma chave, o ícone do seu tipo e o seu nome.
O ícone diz o tipo de valor (texto, número, booleano, data, json, enum, chave); o tipo inteiro (`string(80)`, `decimal`)
é a sua dica. O [explorador](Explorer.md) mostra as propriedades de uma entidade do mesmo jeito.

## Um novo diagrama {#a-new-diagram}

1. O **+** da [barra](index.md#the-bar) → **Novo diagrama**, ou o **+** de uma pasta do **workbench**.
2. Um **Nome**, uma **Descrição** e a sua **Pasta**.
3. **As entidades**: buscadas, marcadas uma a uma, ou completadas com **Adicionar as vizinhas** (as entidades
   relacionadas às marcadas); **Limpar** desmarca todas.
4. **Criar** o salva e o abre.

![Novo diagrama](images/ide-new-diagram.png)

## Em um diagrama {#in-a-diagram}

Um diagrama salvo tem duas abas: **Informação** (o seu nome, descrição, tipo, esquema, entidades e datas) e
**Diagrama**. As suas ferramentas são ícones na [barra](index.md#the-bar) da janela, cada um com a sua dica:

| Ícone | O que faz |
| --- | --- |
| **Salvar** (Ctrl+S), **Salvar como…**, **Desfazer** (Ctrl+Z), **Refazer** (Ctrl+Y) | guardam o diagrama, ou uma cópia como outro diagrama (seu nome e pasta); desfazem e refazem as suas alterações: caixas movidas, adicionadas ou removidas, as suas opções |
| **selecionar** / **mover** | o que arrastar o fundo faz |
| **afastar** / **aproximar** | o zoom, com o zoom entre eles (5 % a 300 %); **ajustar** mostra tudo |
| **outline** | o desenho inteiro em pequeno à direita |
| **Filtrar** | um formulário com **Filtrar entidades** e **Filtrar propriedades**, aplicado pelo seu **Aplicar**; o ícone fica marcado enquanto um filtro está aplicado |
| **Entidades…** | as entidades do diagrama, para marcar ou desmarcar, como ao criá-lo |
| **remover as selecionadas** | tira as caixas selecionadas |
| **consulta do diagrama** | uma aba de consulta que lê o que ele mostra |
| **Visualização** | **mostrar** (todas as propriedades, chaves, chave primária, ou só o nome da tabela), a **Ordem dos campos** (alfabética, ou como na entidade), as opções **nomes das relações** e **mostrar descrições**, e **Organizar** |
| **Exportar** | salvá-lo como PDF, PNG ou SVG |
| **Procurar uma entidade** | a caixa de busca: vai até uma entidade |

![O filtro de um diagrama](images/ide-diagram-filter.png)

![As opções de um diagrama](images/ide-diagram-options.png)

| Para | Faça |
| --- | --- |
| organizá-lo | ele é organizado quando abre ([ELK](https://eclipse.dev/elk/)); **Visualização** → **Organizar** o organiza de novo de uma de seis formas: **Camadas, da esquerda para a direita**, **Camadas, de cima para baixo**, **Forças**, **Distribuído**, **Árvore** ou **Grade** (a mesma de novo o organiza outra vez; a que está em uso aparece marcada). Um modelo de centenas de entidades que em camadas seria uma coluna muito alta abre como **Grade**, legível, na entidade com mais relações; o botão que o ajusta à janela o mostra inteiro |
| mover uma caixa ou uma linha | arraste-a, para qualquer lugar (também à esquerda do desenho ou acima dele); uma linha mantém as suas pontas nas linhas dos campos que une; um duplo clique em uma linha a recoloca |
| selecionar várias | Shift ou Ctrl e clique, ou Shift e arrastar o fundo (com a ferramenta **selecionar**, arrastar o fundo seleciona); Ctrl+A todas, Esc nenhuma; arrastar uma move todas |
| adicionar entidades | o **+** de uma caixa: as suas tabelas relacionadas que não estão no diagrama, para marcar, depois **adicionar**; ou **Entidades…** |
| remover uma entidade | o seu **×**, ou selecioná-la e Delete (ou **remover as selecionadas** na barra) |
| dar zoom e mover | a roda; arrastar o fundo (a ferramenta **mover**); **afastar** e **aproximar**; **ajustar** mostra tudo. Escolher uma caixa ou um campo mantém o zoom: o diagrama só é ajustado de novo quando mudam as caixas desenhadas |
| procurar uma entidade | **Procurar uma entidade**: ao digitar, lista os nomes que começam com o texto, depois os que o contêm; ↑ ↓ e Enter, ou um clique, escolhem uma, e a vista vai até a sua caixa |
| filtrar as entidades | **Filtrar** → **Filtrar entidades**, com `*`: `case*` desenha só as entidades que começam com case, `*case*` as que o contêm; `+` adiciona casos (`case*+order*`); **Aplicar** o aplica, vazio o limpa |
| filtrar as propriedades | **Filtrar** → **Filtrar propriedades** (também com `*` e `+`, `*key+name`) deixa em cada caixa só as propriedades cujo nome encontra |
| escolher os campos de uma caixa | selecione a caixa (uma): um painel à sua direita, **Campos de Orders**, marca os campos que a caixa mostra ([abaixo](#the-fields-of-a-box)) |
| ver onde você está | **outline**: o desenho inteiro em pequeno à direita, com um quadro sobre o que a vista mostra; um clique ou um arraste nele move a vista para lá |
| abrir uma entidade | duplo clique na sua caixa: a sua [vista](Entities.md) |
| consultar os seus dados | **consulta do diagrama**: uma aba de consulta que lê o que ele mostra, a partir da caixa selecionada ou da mais relacionada |
| ver menos | **Visualização** → **mostrar**: todas as propriedades, chaves (PK e FK), chave primária, ou só o nome da tabela; **nomes das relações** nas linhas |
| exportá-lo | **Exportar**: **PDF**, **PNG** ou **SVG**, o diagrama inteiro, com as cores do tema |

Quantas entidades e relações ele mostra é dito embaixo do desenho (`entidades: 6 · relações: 5`).

Um filtro que não encontra nenhuma entidade o diz (`nenhuma entidade com esse nome`), com `entidades: 0`: mude o filtro
ou esvazie-o.

**Salvar** (Ctrl+S) guarda as entidades, a posição de cada caixa e linha, o que ele mostra, a ordem dos campos, os nomes
das relações, os campos escolhidos de cada caixa e **mostrar descrições** (depois de **Organizar**, as posições que
deixou); um **•** na sua aba diz que ele tem alterações. **Salvar como…** o guarda como outro diagrama, com o seu nome e a
sua pasta. Um diagrama ainda não salvo fica na sua aba depois de um recarregamento.

### Os campos de uma caixa {#the-fields-of-a-box}

Uma caixa selecionada (uma) num diagrama salvo abre um painel à sua direita, **Campos de Orders** (os
que a sua caixa mostra): uma marca por campo, com o ícone do seu tipo, e **todos / nenhum**. Um campo desmarcado sai da
caixa; **Salvar** guarda essa escolha com o diagrama, por entidade. Um diagrama salvo antes mostra todos os campos. ×
fecha o painel (como não selecionar nada).

Abaixo dos seus campos, **Relações** lista as relações da entidade (`customer → Customers`, `details →
OrderDetails[]`), cada uma marcada quando a entidade a que ela vai está no diagrama: marcá-la adiciona essa entidade,
desmarcá-la a tira.

**Mostrar descrições** (em **Visualização**, desmarcada no início, salva com o diagrama) mostra as descrições do
domínio: da entidade, das suas propriedades e das suas relações nesse painel, e ao passar o ponteiro sobre as caixas,
as suas linhas e as linhas que as unem.

![Os campos de uma caixa](images/ide-diagram-fields.png)

## O diagrama de uma entidade {#the-diagram-of-an-entity}

A aba **Diagrama** de uma [entidade](Entities.md#diagram) a desenha no centro, com cada entidade com que se relaciona e os
nomes das relações, somente leitura. **Visualização** vai a **2 níveis** ou ao **modelo inteiro**, e escolhe o que é
desenhado: os nomes das relações, as suas entidades relacionadas e as entidades que estende.

**Uma entidade abstrata** é desenhada à parte em todo diagrama: uma borda tracejada, um cabeçalho da sua própria cor, seu
nome em itálico com «abstract»; as entidades que a estendem chegam a ela com uma linha tracejada. Assim fica também no SVG
e no PNG exportados, no tema claro e no escuro.

## O diagrama do domínio {#the-diagram-of-the-domain}

**domain** abre em três abas: **Informação**, **Config** (o seu YAML, somente leitura) e **Diagrama**, todas as
entidades do domínio, desenhadas em todo o espaço da aba e ajustadas a ele (de novo quando o espaço muda, enquanto não
houve zoom nem movimento). As suas caixas podem ser movidas, mas não são salvas: um [diagrama salvo](#a-new-diagram) as
mantém. Um duplo clique em uma caixa abre a sua entidade. O resto (procurar, zoom, mostrar, outline, exportar) é como em
[um diagrama](#in-a-diagram).

## O diagrama de uma view ou de um role {#the-diagram-of-a-view-or-of-a-role}

**Diagrama** é uma aba do formulário de uma [view ou de um role](Administration.md#views-and-roles) (a
última, depois de **Informação**, **Config** e **Lista**), tão largo quanto o formulário e até o fim da janela. Ele
desenha as entidades da view ou do role, com uma marca em cada propriedade, e também as que um padrão (`Case*`) ou os
`childs` de outra entidade trazem: uma borda tracejada e, no seu cabeçalho, o que as traz. Suas linhas não mostram
tipos: só `readExp` em uma propriedade que tem um; o cabeçalho de cada entidade diz o que a view ou o role diz dela
(um role: `write`, `readExp`, `writeExp`; uma view: `filter`). **Procurar uma entidade** vai até a sua caixa, mantendo
o zoom, e mostra o que a view ou o role tem dela.

O diagrama ocupa a aba inteira. Um clique em uma entidade ou em uma propriedade abre, sobre o seu lado direito, a grade
de propriedades do que foi escolhido; o seu × a fecha, e a sua borda é arrastada para mudar o seu tamanho. **consulta do
diagrama**, na barra acima das abas, abre uma consulta nova com as entidades que ele mostra.

## O diagrama de um stage {#the-diagram-of-a-stage}

Cada stage de um esquema tem um diagrama de para onde os seus sources levam cada entidade: o gateway, os seus sources
em ordem e as tabelas de cada um ([Administração](Administration.md#the-diagram-of-a-stage)). Suas entidades são
encontradas com **Procurar uma entidade**, também com `*` e `+`. Ele é salvo no workbench como os outros, e
exportado como uma imagem.

## O diagrama do assistente {#the-diagram-of-the-wizard}

O [assistente de consultas](QueryWizard.md) usa o mesmo diagrama: cada caixa mostra o que a sua tabela lê, o seu
filtro e a sua ordem; um clique numa caixa abre o formulário dessa tabela.
