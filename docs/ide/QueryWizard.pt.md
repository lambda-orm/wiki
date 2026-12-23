# Assistente de consultas {#query-wizard}

O assistente de consultas escreve uma [consulta](Queries.md) para você a partir de um diagrama: você adiciona as
tabelas, escolhe para cada uma o que ela lê (os seus campos e rótulos, colunas próprias, o seu filtro e a sua ordem) e a
página. Ele mostra a consulta tal como é escrita, e a coloca numa aba de consulta, pronta para executar, editar e salvar.
Escreve só a linguagem de consultas do λORM: o que ele escreve é o que você escreveria à mão, e a
[Linguagem de consultas](../queries/Query-Language.md) explica cada parte.

Serve para:

- **ler dados relacionados**: um pedido com o seu cliente, as suas linhas e a peça de cada linha, numa consulta;
- **aprender a linguagem**: a consulta muda à medida que você marca um campo ou adiciona uma tabela;
- **começar uma consulta** que você termina depois à mão (um `groupBy`, um `first`…).

![O assistente de consultas](images/ide-wizard.png)

## Abri-lo {#opening-it}

O botão **assistente** da [barra](index.md#the-bar), numa consulta, o abre numa aba própria, ao lado da sua consulta
(`Assistente de consultas · Consulta 3`; um por consulta: aberto de novo, a sua aba é mostrada), sobre o esquema dessa
aba. Ele sempre abre com o que a aba tem:

| A aba tem | O assistente abre |
| --- | --- |
| nada, ou uma consulta que não parte de uma entidade | na primeira entidade do esquema |
| uma consulta escrita à mão | **com o que essa consulta lê**: as suas tabelas e o que cada uma lê ([abaixo](#a-query-written-by-hand)) |
| uma consulta que o assistente escreveu | como ficou: as mesmas tabelas, o que cada uma lê, a página, e as caixas onde estavam |
| uma consulta que o assistente escreveu, editada à mão depois | com o que a consulta tem agora (como uma escrita à mão), as caixas onde estavam |

A aba precisa de um esquema; o assistente lê o seu domínio do gateway.

## As partes do assistente {#the-parts-of-the-wizard}

O assistente trabalha **tabela por tabela**: um clique numa caixa do seu diagrama abre, à direita, o
formulário dessa tabela.

| Parte | Onde | O que faz |
| --- | --- | --- |
| **partir de** | em cima à esquerda | a entidade da qual a consulta parte (a raiz): cada linha do resultado é uma das suas linhas |
| **o diagrama** | à esquerda | as tabelas da consulta; cada caixa mostra só o que a sua tabela lê, o seu filtro, a sua ordem e (a raiz) a página; **+** adiciona tabelas relacionadas, **×** remove uma |
| **consulta** | a barra do diagrama | mostra, abaixo do diagrama, a consulta tal como é escrita, somente leitura, atualizada a cada mudança |
| **o formulário de uma tabela** | à direita | a tabela escolhida (no início a raiz) e o caminho que a alcança (`p.lineItems`): os seus **campos**, **colunas**, **filtro**, **ordem** e, só para a raiz, **página** |
| **cancelar** / **criar a consulta** | embaixo à direita | fechar a sua aba sem mudanças, de volta à consulta / escrever a consulta (**atualizar a consulta** numa consulta que ele escreveu) |

O que fica vazio não restringe o que uma tabela lê: sem nada escolhido, a consulta é só o nome da entidade, e lê todas
as suas linhas com todos os seus campos.

## Passo a passo {#step-by-step}

Um exemplo sobre o esquema TPC-H: os pedidos de clientes do segmento `BUILDING`, os últimos primeiro, 20 por página,
com o nome e o segmento do seu cliente, e as linhas de 40 unidades ou mais de cada pedido, com um preço líquido e o nome
da sua peça.

### 1. A entidade de onde partir {#1-the-entity-to-start-from}

Escolha `Orders` em **partir de**. O diagrama mostra a sua caixa, e o formulário os seus campos.

![Partir de Orders](images/ide-wizard-start.png)

Mudar **partir de** recomeça o assistente a partir dessa entidade: o que foi escolhido é apagado.

### 2. As tabelas relacionadas: o + {#2-the-related-tables-the}

O **+** de uma caixa (aparece quando o ponteiro está sobre a caixa) lista as tabelas relacionadas a ela que não estão no
diagrama, com as relações que as unem. Marque `Customers` e `LineItems`, e depois **adicionar (2)**.

![As tabelas relacionadas de Orders](images/ide-wizard-related.png)

Depois o **+** de `LineItems` adiciona `Parts`, a peça de cada linha.

**Como uma tabela se une.** Cada tabela adicionada é alcançada por uma relação de uma tabela que já está no assistente:
primeiro da tabela cujo **+** foi usado, senão de qualquer outra. Cada relação é um **include** próprio, leia ela uma
linha (o `customer` de um pedido) ou muitas (os `lineItems` de um pedido):

```ts
Orders.include(p => [p.customer, p.lineItems.include(q => q.part)])
```

O resultado mantém a forma do domínio: cada pedido tem o seu `customer` dentro dele, e os seus `lineItems`, cada um com
a sua `part`. Nada é achatado em colunas do pedido.

**Uma tabela que não pode se unir.** O **+** também lista as tabelas que apontam para esta. Quando nenhuma tabela do
assistente tem uma relação com a tabela escolhida, ela não é adicionada, e o assistente o diz (`<Entidade> não pode ser
unida: nenhuma tabela do assistente tem uma relação com ela`): adicione primeiro a tabela que tem essa relação.

**Uma entidade mais de uma vez.** Uma entidade que já está na consulta pode se unir de novo por outra relação, também uma
relação consigo mesma: o **+** a oferece como `relação/Entidade` (`customer/Customers`), e ela é uma caixa própria, com os
seus próprios campos, rótulos, filtro e ordem.

**Remover uma tabela.** O **×** de uma caixa remove essa tabela, junto com cada tabela alcançada por ela e o que foi
escolhido delas. A entidade da qual a consulta parte não tem ×: para partir de outra, mude **partir de**. Várias caixas
podem ser selecionadas (Shift ou Ctrl e clique, ou Shift e arrastar o fundo) e removidas juntas com Delete.

### 3. Uma tabela: os seus campos e rótulos {#3-a-table-its-fields-and-their-labels}

Um clique numa caixa escolhe a sua tabela. O seu formulário começa com **campos**: uma marca para cada campo da tabela,
com o ícone do seu tipo, e o **rótulo** que ele tem no resultado (vazio: o seu nome).

- Uma tabela chega com **todos os campos** marcados: lê todos, e não tem `map`.
- **Desmarcar um campo** deixa os outros: a tabela recebe um `map` com os campos ainda marcados, na ordem do domínio.
- **todos os campos** desmarcado deixa só a chave primária, para marcar depois só os campos que você quer; marcado de
  novo, lê todos.
- Os campos vêm em ordem alfabética, ou na ordem em que a entidade os declara: **Visualização** → **Ordem dos campos**.
- Um **rótulo** renomeia o campo no resultado (`segment: q.mktSegment`): um nome (letras, dígitos e `_`, sem começar
  com um dígito) que nenhum outro campo ou coluna da tabela tenha.

Escolha `Orders` e deixe `orderKey`, `totalPrice` e `orderDate`; escolha `Customers` e deixe `custKey`, `name` e
`mktSegment`, com o rótulo `segment`; escolha `Parts` e deixe `partKey` e `name`; escolha `LineItems` e deixe a sua
chave, `quantity` e `extendedPrice`.

O λORM lê sozinho as chaves que unem cada include, mesmo que não estejam marcadas: `custKey` não precisa estar no map de
`Orders` para que o seu cliente seja lido.

### 4. Colunas próprias {#4-columns-of-its-own}

**+ adicionar uma coluna** adiciona uma coluna à tabela: um **rótulo** e uma **expressão** sobre a variável da tabela
(`p` a raiz, `q` o que ela inclui, `r` o que esses incluem…), com as sugestões do editor de consultas. Ela vai no map da
tabela, depois dos seus campos. Em `LineItems`: rótulo `net`, expressão `q.extendedPrice * (1 - q.discount)`.

### 5. O filtro de cada tabela {#5-the-filter-of-each-table}

O filtro é o corpo de uma lambda sobre a variável da tabela: acima do editor, `Orders.filter(p =>` para a raiz,
`p.lineItems.filter(q =>` para um include. Ele tem as sugestões do editor de consultas: `p.` lista os campos e relações
de `Orders`, `p.customer.` os de `Customers`, e depois de um campo, as suas funções (Ctrl+Espaço as abre em qualquer
lugar).

![As sugestões do filtro](images/ide-wizard-filter.png)

- Na raiz ele escolhe as linhas do resultado: em `Orders`, `p.customer.mktSegment == 'BUILDING'`.
- Num include ele escolhe as linhas que inclui de cada uma: em `LineItems`, `q.quantity >= 40` (um pedido sem essas
  linhas chega sem `lineItems`).

| Filtro de Orders | As linhas |
| --- | --- |
| `p.customer.mktSegment == 'BUILDING'` | os pedidos de clientes desse segmento |
| `p.orderDate.year() == 1997` | os pedidos de 1997 |
| `p.orderPriority.in(['1-URGENT', '2-HIGH'])` | os pedidos de duas prioridades |
| `p.custKey == customer` | os pedidos do cliente dado nos dados da aba (`{ "customer": 31448 }`) |

Um nome que não é um campo (`customer` acima) é um parâmetro: o seu valor vai nos **dados** da aba de consulta. O filtro
não é verificado dentro do assistente: a aba de consulta marca os seus erros depois de escrita.

### 6. A ordem de cada tabela {#6-the-order-of-each-table}

**+ adicionar uma ordem** adiciona uma linha: uma coluna e **crescente** ou **decrescente**. As colunas são o que a
tabela dá ao resultado: os seus campos marcados (pelo seu rótulo) e as suas colunas. Cada uma pode ser usada uma vez; a
primeira linha ordena primeiro; × remove uma linha. Um campo desmarcado leva a sua ordem junto.

Em `Orders`, `orderDate` **decrescente**: `.sort(p => desc(p.orderDate))`. Em `LineItems`, `lineNumber`:
`.sort(q => q.lineNumber)`. Duas linhas dão uma lista: `.sort(p => [desc(p.orderDate), p.orderKey])`.

### 7. A página {#7-the-page}

Só no formulário da raiz: **página** e **linhas por página**, números inteiros maiores que 0. Sem linhas por página,
todas as linhas são lidas e a página não é aplicada; sem página, é a primeira. `1` e `20` dão `.page(1, 20)`.

As caixas mostram agora o que cada tabela lê: os seus campos (`segment ← mktSegment` para um rótulo), as suas colunas
(`net = q.extendedPrice * …`), o seu filtro, a sua ordem e, na raiz, a página. **consulta** mostra a consulta abaixo do
diagrama.

### 8. Criar a consulta {#8-create-the-query}

**criar a consulta** fecha a aba do assistente e escreve a consulta na aba de consulta de onde ele foi aberto, com o
seu nome, os seus dados e as suas opções (uma nova aba de consulta só quando aquela foi fechada):

```ts
Orders
	.filter(p => p.customer.mktSegment == 'BUILDING')
	.include(p => [p.customer.map(q => ({ custKey: q.custKey, name: q.name, segment: q.mktSegment })), p.lineItems.filter(q => q.quantity >= 40).include(q => q.part.map(r => ({ partKey: r.partKey, name: r.name }))).map(q => ({ orderKey: q.orderKey, lineNumber: q.lineNumber, quantity: q.quantity, extendedPrice: q.extendedPrice, net: q.extendedPrice * (1 - q.discount) })).sort(q => q.lineNumber)])
	.map(p => ({ orderKey: p.orderKey, totalPrice: p.totalPrice, orderDate: p.orderDate }))
	.sort(p => desc(p.orderDate))
	.page(1, 20)
```

**run** (Ctrl+Enter) a executa. Cada pedido chega com o seu `customer` e, quando tem linhas de 40 unidades ou mais, os
seus `lineItems`:

![A consulta do assistente, executada](images/ide-wizard-result.png)

```json
[
  {
    "orderKey": 5668226,
    "totalPrice": 244456.43,
    "orderDate": "1998-08-02T00:00:00.000Z",
    "customer": { "custKey": 136564, "name": "Customer#000136564", "segment": "BUILDING" },
    "lineItems": [
      {
        "orderKey": 5668226, "lineNumber": 1, "quantity": 45, "extendedPrice": 78603.3, "net": 73101.069,
        "part": { "partKey": 102744, "name": "cornflower saddle sienna hot chartreuse" }
      }
    ]
  }
]
```

## Voltar a ele {#going-back-to-it}

A aba guarda o assistente com a consulta. O botão **assistente** o abre de novo como ficou, as caixas onde estavam, e
**atualizar a consulta** reescreve a consulta dessa aba (não se abre uma aba nova; os dados, as opções e o script da aba
ficam).

**Salvo com a consulta.** **Salvar** guarda o assistente com a [consulta salva](Projects.md): ao abri-la depois, mesmo
em outro navegador quando está salva no workspace, o seu **assistente** abre como ficou.

**Editada à mão.** Uma consulta que o assistente escreveu pode ser mudada à mão: da próxima vez que o assistente abre,
ele lê a consulta como está agora, mantendo as caixas onde estavam, e avisa que atualizá-la a substitui. O que ele não
pode mostrar é listado (abaixo), e atualizar a consulta o deixa de fora: copie-o antes, ou termine a consulta à mão.

## Uma consulta escrita à mão {#a-query-written-by-hand}

O assistente lê qualquer consulta da aba, até onde pode mostrá-la, tabela por tabela:

| A consulta tem | O assistente |
| --- | --- |
| `Entidade` no início | parte dessa entidade |
| `.filter(x => …)` | o toma como o filtro dessa tabela (a raiz ou um include), sobre a sua variável, qualquer que seja o nome usado |
| `.include(x => …)` | adiciona a tabela de cada relação, com o seu próprio filtro, includes, map e ordem |
| `.map(x => ({ a: x.a, b: x.c, d: … }))` | marca os campos (`a`), dá rótulo aos renomeados (`b` para `c`) e faz do resto colunas da tabela (`d`) |
| `.sort(x => …)` com `x.a`, `desc(x.a)`, `asc(x.a)`, `x.a.desc()` | adiciona essas ordens (pelo que a tabela dá ao resultado) |
| `.page(n, size)` na raiz | toma a página e as linhas por página |

O que ele não pode mostrar é listado acima do formulário, em laranja, e fica de fora da consulta que ele escreve:

- uma página de um include: `p.orders.page(1, 3)`;
- uma cláusula que ele não escreve: `groupBy`, `having`, `distinct`, `first`, `last`, um `insert` ou `update`…;
- um map que não é um objeto, ou uma ordem por algo que a tabela não dá ao resultado;
- uma relação cuja entidade já está no assistente, por outra relação.

![Uma consulta escrita à mão, lida pelo assistente](images/ide-wizard-read.png)

Uma consulta que não parte de uma entidade do esquema (vazia, um script, uma entidade de outro esquema) abre o assistente
na primeira entidade, sem lê-la.

**criar a consulta** escreve a consulta na mesma aba, também para uma consulta escrita à mão ou uma nova: o que o
assistente não pôde mostrar fica de fora, então copie-o antes se precisar.

## O que o assistente escreve, e o que não escreve {#what-the-wizard-writes-and-what-it-doesnt}

O assistente escreve consultas que **leem**: uma raiz, os seus includes, e para cada tabela o seu filtro, campos,
rótulos, colunas e ordem; a página da raiz. Para o resto, escreva a consulta à mão ou termine a que ele escreveu:

| Você precisa | Escreva |
| --- | --- |
| totais por um campo | `.map(p => ({ segment: p.mktSegment, count: count(1) }))`, um [agrupamento](../queries/Grouping.md) |
| a primeira linha | `.first(p => p)` |
| escrever | `insert`, `update`, `delete`…: veja [Consultas](../queries/Query-Language.md) |

## Seu diagrama {#its-diagram}

O diagrama do assistente é o de [Diagramas](Diagrams.md), com o que cada tabela lê na sua caixa:

- a roda dá zoom, arrastar o fundo o move, **ajustar** o mostra inteiro, a visão geral mostra onde você está,
  **Organizar** redistribui as caixas, **Buscar uma entidade** vai até uma caixa;
- uma caixa ou uma linha é arrastada para posicioná-la, e o lugar é guardado com o assistente;
- **Opções** mostra os nomes das relações nas suas linhas;
- **exportar** salva o diagrama como PDF, PNG ou SVG.

## Teclado {#keyboard}

| Tecla | Onde | Faz |
| --- | --- | --- |
| Ctrl+Espaço | filtro, coluna | abre as sugestões |
| Escape | filtro, coluna, com as sugestões abertas | fecha as sugestões |
| Delete | diagrama, caixas selecionadas | as remove |
| Ctrl+A / Esc | diagrama | seleciona todas as caixas / nenhuma |
