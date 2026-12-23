# Entidades {#entities}

Cada entidade do domínio tem uma vista, como uma tabela em uma IDE de bancos de dados: suas propriedades, suas
relações, suas chaves, suas restrições, suas linhas, seu diagrama e o histórico das suas alterações. Um clique na sua
linha no [explorador](Explorer.md) a abre em uma aba própria; um link para outra entidade (uma relação, uma
referência) abre aquela.

Seu cabeçalho tem o nome da entidade, o seu esquema e **Consultar**, que abre uma aba de consulta com
`Entity.page(1, 10)` (não em uma entidade abstrata). O resto está na [barra](index.md#the-bar), com `domain.write`:
**Editar** abre o seu [formulário](Administration.md#forms), já em edição (**Cancelar** ou **Salvar** voltam a esta
vista); **Renomear**; **Excluir** diz o que usa a entidade e, confirmado, a remove do esquema. **Exportar** salva a sua
definição (YAML) ou as suas linhas.

Suas abas: **Informação**, **Propriedades (n)**, **Relações (n)**, **Chaves e índices**, **Restrições (n)**, **Dados**,
**Diagrama** e **Histórico** (uma entidade abstrata: **Estendida por (n)** no lugar de **Dados**).

## Informação {#information}

Sua descrição, seu **Tipo** (uma entidade, abstrata, uma view, as que ela estende), seu esquema, suas chaves primária e
única, quantas propriedades, relações, índices e restrições tem, e **Referenciada por**: as entidades com uma relação para
esta, cada uma um link.

## Entidades abstratas e o que uma entidade herda {#abstract}

Uma entidade abstrata é a base que outras entidades estendem (`extends: Audited`, ou várias bases: `extends: [Audited,
Located]`): suas propriedades e relações chegam a elas. É vista só com `read`.

- **No explorador** fica em **Abstratas**, e sua vista é a de uma entidade, com a aba **Estendida por (n)**: cada
  entidade que a estende, também por meio de outra abstrata (`Areas → LocatedCatalog → Located`), com a base que cada uma
  estende; um clique abre sua vista.
- **Uma entidade que estende** diz a base na sua **Informação** (um clique a abre), e suas **Propriedades** e
  **Relações** têm a coluna **Herdado** com de onde vem cada uma.
- **No seu formulário**, as propriedades e relações herdadas ficam à parte, pela base que as declara, somente leitura,
  com um link para essa base (aberta numa aba própria, mantendo o que está sendo editado); uma própria que redefine uma
  herdada o diz.
- **Nos diagramas** uma entidade abstrata é desenhada à parte: uma borda tracejada, um cabeçalho da sua própria cor e
  seu nome em itálico com «abstract»; uma herança é uma linha tracejada ([Diagramas](Diagrams.md)).

## Propriedades {#properties}

**Ordem dos campos** as mostra em ordem alfabética (no início) ou **como na entidade**, a ordem em que ela as declara (em
alguns bancos a ordem das colunas importa para o desempenho); **#** é sempre a declarada.

| Coluna | O que é |
| --- | --- |
| **#** | a sua posição, como declarada |
| **Nome** | em negrito, a chave primária |
| **Tipo** | `string`, `integer`, `decimal`, `dateTime`…, ou o enum de onde ela tira os seus valores (`Status (enum)`) |
| **Tamanho** | de uma string |
| **Obrigatória** | ✓ quando não pode ser nula |
| **PK** | ✓ na chave primária (`U` quando também está na chave única) |
| **Auto** | ✓ quando o banco de dados dá o seu valor |
| **Padrão** | o seu valor padrão |
| **Referencia** | para uma chave estrangeira, a entidade e a propriedade que ela referencia: um link para essa entidade |
| **Expressões** | **ƒ Expressão** quando ela tem expressões ou restrições a usam |

![Propriedades](images/ide-entity-properties.png)

Um clique em **ƒ Expressão** mostra, sob a tabela, as expressões dessa propriedade com as cores do editor, cada uma
com o que faz, e as restrições cuja condição a usa:

| Expressão | O que faz |
| --- | --- |
| `readExp` | substitui a coluna ao ler: o λORM a traduz para a consulta (`mask(email)`) |
| `writeExp` | pensada para o que se escreve na coluna (o λORM ainda não a aplica: use `writeValue`) |
| `readValue` | transforma cada valor depois de lê-lo, no gateway (`decrypt(email, $DATA_SECRET_KEY)`) |
| `writeValue` | transforma cada valor antes de escrevê-lo, no gateway (`encrypt(email, $DATA_SECRET_KEY)`) |

## Relações {#relations}

**Relações** lista as suas relações: nome, tipo (`oneToMany`: para uma, como um pedido para o seu cliente;
`manyToOne`: para muitas, como um pedido para as suas linhas; `oneToOne`; o λORM as nomeia a partir do lado da outra
entidade), a entidade que alcançam, os campos que unem (**De**, **Para**), a cardinalidade (`N — 1`, `1 — N`) e se é
fraca. **Referenciada por** lista as relações de outras entidades que alcançam esta. Cada entidade é um link para a sua
vista. O contador da aba soma as duas.

![Relações](images/ide-entity-relations.png)

## Chaves e índices {#keys-and-indexes}

A chave primária, a chave única, e os índices com os seus campos.

## Restrições {#constraints}

As condições que o λORM verifica antes de cada insert e update (depois do `writeValue`): uma condição falsa rejeita a
sentença com a sua mensagem. Cada uma com a sua **Mensagem**, a sua **Condição** com as cores do editor e as
**Propriedades que usa**.

## Dados {#data}

Suas linhas, 50 por página, **◀ Anterior** e **Próxima ▶**. Uma entidade abstrata não tem dados.

- **Ordenar** por uma coluna: um clique no seu cabeçalho (crescente ▲, decrescente ▼, nenhum). **Filtrar** com uma
  condição sobre `p` (`p.price > 18`) e **Aplicar** (ou Enter).
- **Exportar**, na barra, salva **a página** ou **todas as linhas** como **CSV**, **JSON** ou **XLSX** (`Orders.xlsx`,
  `Orders-page-1.csv`). Todas: cada página, com a sua ordem e o seu filtro, até 100 000 linhas, em uma leitura em
  streaming, com as linhas lidas até o momento e **Cancelar**.

Com uma credencial que tem `write` e uma entidade com chave primária, a tabela é também um **backoffice**:

- **Alterar uma célula:** duplo clique, o novo valor, Enter (Escape a deixa). Ela muda só enquanto a célula ainda tem
  o que foi lido: se alguém a alterou nesse meio-tempo, nada é alterado e a tabela avisa e a mostra agora. A chave, o
  calculado (`view`, `readExp`) e o `autoIncrement` não são editados; um valor que não é do seu tipo (`x` num número)
  não é enviado.
- **+ Adicionar uma linha:** um formulário com as propriedades da entidade (as obrigatórias marcadas com `*`).
- **✕** no fim de uma linha a exclui, depois de mostrar a sua chave e perguntar.

Tudo passa pelo gateway com a credencial da connection: as suas permissões, a sua
[view](../data-gateway/Security.md#views) e a auditoria. Sem `write`, a tabela é somente leitura.

- Os **pontos** (`point`) aparecem como longitude, latitude com **↗** para um mapa, e são editados em dois campos; os
  **vetores** (`vector`) mostram os primeiros números e quantos (`[0.12, -0.03, 0.5, …] (1536)`), e são escritos como
  JSON no formulário da linha, conferidos contra as suas dimensões.
- Uma propriedade que guarda [arquivos](../data-gateway/Configuration.md#files) mostra seu arquivo: um clique o abre
  (uma URL de vida curta); com `write`, **⤒** envia outro, direto ao armazenamento, e **✕** o tira da linha.

![Dados](images/ide-entity-data.png)

## Diagrama {#diagram}

A entidade no centro, com cada entidade com que se relaciona diretamente e os nomes das relações, somente leitura. Um
clique em uma caixa a centraliza; um duplo clique abre uma consulta sobre ela. **Visualização**, na barra, tem:

- **ao redor:** as **vizinhas** (no início), **2 níveis** ou o **modelo inteiro**;
- **mostrar** e a **ordem dos campos**;
- **opções**, várias ao mesmo tempo: os **nomes das relações**, as descrições, as **entidades relacionadas** e as
  **entidades que estende** (as bases abstratas da sua cadeia, nunca as outras entidades da mesma base);
- **Organizar:** a entidade no centro, ou uma das organizações de um [diagrama](Diagrams.md#in-a-diagram).

O resto (zoom, outline, filtro, exportar) é como em [Diagramas](Diagrams.md).

![Diagrama](images/ide-entity-diagram.png)

## Histórico {#history}

Com `config.read`: as alterações desta entidade, as mais novas primeiro, com **Quando**, **Quem** (a credencial e o
seu cliente: a IDE, a CLI) e **O quê**. Um clique em uma alteração mostra as suas **Alterações** (`+` adicionado, `-`
removido, `~` substituído) e a entidade **Antes** e **Depois**; **Alterações anteriores** lê mais. O esquema inteiro
também tem o seu histórico ([Administração](Administration.md#history)).
