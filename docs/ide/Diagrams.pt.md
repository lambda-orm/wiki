# Diagramas {#diagrams}

Um diagrama do domínio desenha as entidades escolhidas como caixas, com as suas propriedades, tipos, **PK** e **FK**
(as obrigatórias em negrito, uma entidade abstrata em itálico), e as suas relações como linhas com a sua cardinalidade
(**1 — N**, **1 — 1**); uma herança é uma linha tracejada com um triângulo vazado. Use um para explicar uma parte do
domínio, para ver o que uma entidade alcança antes de escrever uma consulta, ou para exportá-lo para um documento. Os
diagramas são salvos no [workbench](Projects.md), como as consultas.

![Um diagrama](images/ide-diagram.png)

## Um novo diagrama {#a-new-diagram}

1. O **+** de uma pasta (ou do **workbench**) → **Novo diagrama**.
2. Um **Nome**, uma **Descrição** e a sua **Pasta**.
3. **As entidades**: buscadas, marcadas uma a uma, ou completadas com **Adicionar as vizinhas** (as entidades
   relacionadas às marcadas); **Limpar** desmarca todas.
4. **Criar** o salva e o abre.

![Novo diagrama](images/ide-new-diagram.png)

## Em um diagrama {#in-a-diagram}

| Para | Faça |
| --- | --- |
| organizá-lo | ele é organizado quando abre ([ELK](https://eclipse.dev/elk/)); **Organizar** o organiza de novo de seis formas: **Camadas, da esquerda para a direita**, **Camadas, de cima para baixo**, **Forças**, **Distribuído**, **Árvore** ou **Grade** (a mesma de novo o organiza outra vez; a que está em uso aparece marcada) |
| mover uma caixa ou uma linha | arraste-a, para qualquer lugar (também à esquerda do desenho ou acima dele); uma linha mantém as suas pontas nas linhas dos campos que une; um duplo clique em uma linha a recoloca |
| selecionar várias | Shift ou Ctrl e clique, ou Shift e arrastar o fundo (com a ferramenta **selecionar**, arrastar o fundo seleciona); Ctrl+A todas, Esc nenhuma; arrastar uma move todas |
| adicionar entidades | o **+** de uma caixa: as suas tabelas relacionadas que não estão no diagrama, para marcar, depois **adicionar**; ou **Entidades…** |
| remover uma entidade | o seu **×**, ou selecioná-la e Delete; **remover as selecionadas (n)** |
| dar zoom e mover | a roda; arrastar o fundo (a ferramenta **mover**); **afastar** e **aproximar**, com o zoom entre eles (5 % a 300 %); **ajustar** mostra tudo. Escolher uma caixa ou um campo mantém o zoom: o diagrama só é ajustado de novo quando mudam as caixas desenhadas |
| procurar uma entidade | **Procurar uma entidade**: ao digitar, lista os nomes que começam com o texto, depois os que o contêm; ↑ ↓ e Enter, ou um clique, escolhem uma, e a vista vai até a sua caixa |
| filtrar as entidades | a mesma caixa com `*`: `case*` desenha só as entidades que começam com case, `*case*` as que o contêm; `+` adiciona casos (`case*+order*`). Enter o mantém como filtro, Esc o limpa |
| filtrar as propriedades | **Filtrar propriedades** (também com `*` e `+`) deixa em cada caixa só as propriedades cujo nome encontra |
| ver onde você está | **outline**: o desenho inteiro em pequeno à direita, com um quadro sobre o que a vista mostra; um clique ou um arraste nele move a vista para lá |
| abrir uma entidade | duplo clique na sua caixa: a sua [vista](Entities.md) |
| consultar os seus dados | **consulta do diagrama**: uma aba de consulta que lê o que ele mostra, a partir da caixa selecionada ou da mais relacionada |
| ver menos | **mostrar**: todas as propriedades, chaves (PK e FK), chave primária, ou só o nome da tabela; **nomes das relações** nas linhas |
| exportá-lo | **exportar**: **PDF**, **PNG** ou **SVG**, o diagrama inteiro, com as cores do tema |

A barra termina com quantas entidades e relações ele mostra (`entidades: 6 · relações: 5`).

**Salvar** (Ctrl+S) guarda as entidades, a posição de cada caixa e linha, o que ele mostra e os nomes das relações
(depois de **Organizar**, as posições que deixou); **salvo** diz que ele não tem alterações. Um diagrama ainda não salvo fica na sua aba depois de um recarregamento.

## O diagrama de uma entidade {#the-diagram-of-an-entity}

A aba **Diagrama** de uma [entidade](Entities.md#diagram) a desenha com as suas vizinhas, somente leitura: **entidade**
o centraliza em outra, e a profundidade vai até **2 níveis** ou o **modelo inteiro**.

Suas **opções** (IDE 1.5.0) escolhem o que é desenhado: os nomes das relações, suas entidades relacionadas e as
entidades que estende (marcadas no início).

**Uma entidade abstrata** (IDE 1.5.0) é desenhada à parte em todo diagrama: uma borda tracejada, um cabeçalho da sua
própria cor, seu nome em itálico com «abstract»; as entidades que a estendem chegam a ela com uma linha tracejada. Assim
fica também no SVG e no PNG exportados, no tema claro e no escuro.

## O diagrama do domínio {#the-diagram-of-the-domain}

Desde a IDE 1.9.0 **domain** abre em duas abas: **Config** (o seu YAML, somente leitura) e **Diagrama**, todas as
entidades do domínio, desenhadas em todo o espaço da aba e ajustadas a ele (de novo quando o espaço muda, enquanto não
houve zoom nem movimento). As suas caixas podem ser movidas, mas não são salvas: um [diagrama salvo](#a-new-diagram) as
mantém. Um duplo clique em uma caixa abre a sua entidade. O resto (procurar, zoom, mostrar, outline, exportar) é como em
[um diagrama](#in-a-diagram).

## O diagrama de uma view ou de um role {#the-diagram-of-a-view-or-of-a-role}

**Diagrama** é uma aba do formulário de uma [view ou de um role](Administration.md#views-and-roles) (desde a IDE 1.9.0
a terceira, depois de **Config** e **Lista**; desde a IDE 1.6.0 era a primeira), tão largo quanto o formulário e até o
fim da janela. Ele desenha as entidades da view ou do role, com uma marca em cada
propriedade, e também as que um padrão (`Case*`) ou os `childs` de outra entidade trazem: uma borda tracejada e, no
seu cabeçalho, o que as traz. Suas linhas não mostram tipos: só `readExp` em uma propriedade que tem um; o cabeçalho de
cada entidade diz o que a view ou o role diz dela (um role: `write`, `readExp`, `writeExp`; uma view: `filter`).
**Procurar uma entidade** vai até a sua caixa, mantendo o zoom, e a mostra na grade de propriedades do formulário.

## O diagrama de um stage {#the-diagram-of-a-stage}

Cada stage de um esquema tem um diagrama de para onde os seus sources levam cada entidade: o gateway, os seus sources
em ordem e as tabelas de cada um ([Administração](Administration.md#the-diagram-of-a-stage)). Suas entidades são
encontradas com **Procurar uma entidade**, também com `*` e `+`. Ele é salvo no workbench como os outros.

## O diagrama do assistente {#the-diagram-of-the-wizard}

O [assistente de consultas](QueryWizard.md) usa o mesmo diagrama, com uma marca em cada campo das suas tabelas.
