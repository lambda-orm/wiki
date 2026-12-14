# Script {#script}

Um **script** é um pequeno programa, escrito em [3xpr](https://www.npmjs.com/package/3xpr) (uma linguagem de expressões
parecida com JavaScript), que o Data Gateway executa em uma transação. Dentro dele, `orm.execute(query, data, options)`
executa consultas do λORM, e variáveis, condições e laços decidem quais e com que dados. Um cliente o envia com seu
`executeScript(script, data, options)`, a [API REST](../data-gateway/Rest.md#script) com `POST /script` e o
[dgw](../clients/cli/index.md) com `dgw script`.

## Para que serve {#what-it-is-for}

Muitos casos de uso são mais de uma consulta: registrar um pedido (o pedido, suas linhas, o saldo do cliente), mover
estoque entre armazéns, registrar um pagamento e sua auditoria. Suas escritas precisam acontecer **por completo ou não
acontecer**: um pedido sem suas linhas, ou um saldo descontado por um pedido que não foi salvo, é um estado corrompido.

Um script leva **todo o caso de uso em uma única chamada**, e o gateway o executa em uma transação: um cliente em
qualquer linguagem pode executar várias leituras e escritas em tudo ou nada, o que não conseguiria enviando uma
consulta por requisição. Uma [transação interativa](Transaction.md) é a outra forma, quando a lógica precisa ficar na
aplicação.

## Características {#features}

- **Tudo ou nada**: tudo o que o script executa é uma transação — confirmada quando ele termina, desfeita se algo
  falhar (uma consulta, um `throw`, um limite). Veja [abaixo](#the-main-feature-all-or-nothing).
- **Entre fontes e stages**: consultas em vários bancos de dados, e em outro stage com
  `orm.execute(query, data, { stage: "insights" })`, fazem parte da mesma transação.
- **Listeners incluídos**: o que os [listeners](../schema/SchemaExample-Listener.md) do schema escrevem é confirmado ou
  desfeito junto com o script.
- **Uma linguagem, não só consultas**: variáveis, `if`, `for`, `while`, `switch`, `try/catch`, `throw`, `return`,
  funções de listas (`filter`, `map`, `sum`, …) e as funções do 3xpr e do λORM.
- **Ler o que escreveu**: uma sentença vê o que as anteriores escreveram, antes do commit.
- **Um resultado**: o valor da última sentença (ou do `return`) — um valor, uma linha, um objeto montado pelo script.
- **Seguro para scripts enviados por clientes**: sem acesso a variáveis de ambiente, trabalha sobre uma cópia de `data`,
  os limites do gateway o param (também um laço que nunca termina), e o gateway só executa scripts quando sua
  configuração os habilita (`scripts.enabled`) e a credencial tem a permissão `script`.

Uma primeira olhada — os [exemplos](#examples) vão passo a passo, de uma única consulta a um caso de uso completo:

```typescript
const total = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", {
      orderId:  orderId,
      line:     l.line,
      product:  l.product,
      quantity: l.qty
    });
  }
  lines.sum(p => p.qty * p.price)
`,
  { orderId, lines },
  { stage: 'default' }
)
```

## A característica principal: tudo ou nada {#the-main-feature-all-or-nothing}

**Tudo o que um script executa é uma transação.** Cada `orm.execute` do script — em uma fonte ou em várias, no stage do
script ou em outro, e o que os [listeners](../schema/SchemaExample-Listener.md) escrevem — roda sobre as mesmas
conexões:

- quando o script termina, **tudo é confirmado**;
- se **algo falhar** — uma consulta, uma função, uma regra que faz `throw`, um limite — **tudo o que o script fez é
  desfeito**, em cada fonte e stage, e a chamada falha com esse erro.

| Quando o script… | Resultado |
| --- | --- |
| termina normalmente | commit de tudo; responde o último valor (ou `return`) |
| lança um erro (`throw`) | rollback de tudo; falha com esse erro |
| executa uma consulta que falha (p. ex. uma chave duplicada) | rollback de tudo; falha com o erro do banco |
| captura um erro com `try/catch` | continua; o erro não desfaz nada sozinho |
| passa de `scripts.timeoutMs` ou `scripts.maxIterations` | para, rollback de tudo; falha |

## Argumentos e limites {#arguments}

| Argumento | Descrição |
| --------- | --------- |
| script    | O script de 3xpr |
| data      | As variáveis do script. O script trabalha sobre uma cópia: `data` nunca muda |
| options   | As opções da consulta: `stage`, o stage da transação e de cada `orm.execute` sem stage, e `view` |

Os limites são do gateway, na sua configuração; um `timeout` ou `maxIterations` enviado por um cliente é ignorado:

```yaml
# data-gateway.config.yaml
scripts:
  enabled: true          # off by default
  maxLength: 20000       # characters of a script
  timeoutMs: 30000       # then it stops and rolls back
  maxIterations: 100000  # the loop iterations of the whole script
```

## Exemplos {#examples}

Cada exemplo diz o que faz e o que acontece quando falha. Eles usam o [cliente de Node.js](../clients/node/index.md),
conectado como `const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })`; o
script e seus dados são os mesmos com qualquer cliente ([abaixo](#the-same-script-from-a-client)).

### O modelo dos exemplos {#the-model-of-the-examples}

```yaml
domain:
  entities:
    - name: Customers
      primaryKey: [id]
      uniqueKey: [code]
      properties:
        - { name: id, type: integer, required: true, autoIncrement: true }
        - { name: code, length: 20, required: true }
        - { name: name, required: true }
        - { name: notes }
        - { name: balance, type: decimal }
    - name: Orders
      primaryKey: [id]
      properties:
        - { name: id, length: 36, required: true }
        - { name: customerId, type: integer }
        - { name: status, length: 20, required: true }
        - { name: version, type: integer, required: true }
      relations:
        - { name: lines, type: manyToOne, composite: true, from: id, entity: OrderLines, to: orderId }
    - name: OrderLines
      primaryKey: [orderId, line]
      properties:
        - { name: orderId, length: 36, required: true }
        - { name: line, type: integer, required: true }
        - { name: product, length: 40, required: true }
        - { name: quantity, type: integer }
    - name: AuditLogs
      primaryKey: [id]
      properties:
        - { name: id, type: integer, required: true, autoIncrement: true }
        - { name: entityName, length: 40 }
        - { name: refId, length: 36 }
```

Os exemplos rodam no stage `default`; os exemplos 11 e 13 também escrevem em um stage `insights`.

### 1. Uma única consulta {#1-a-single-query}

O script mais simples é um único `orm.execute`. O script retorna o valor da sua última instrução — aqui, as linhas
da consulta. Até isso é executado em uma transação (ela é aberta, a consulta é executada, é feito o commit).

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.filter(p => p.code == code)", { code: code })
`,
  { code },
  { stage: 'default' }
)
```

### 2. Várias instruções, em ordem {#2-several-statements-in-order}

As instruções são executadas uma após a outra, e cada `orm.execute` é aguardado antes do próximo. Uma instrução vê o
que as anteriores escreveram, antes do commit (elas compartilham a conexão).

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.insert()", { code: code, name: name });
  orm.execute("Customers.filter(p => p.code == code).map(p => p.name)", { code: code })
`,
  { code, name: 'Ana' },
  { stage: 'default' }
)
```

**Resultado:** [{ name: "Ana" }].

### 3. Usar o resultado de uma instrução {#3-using-the-result-of-a-statement}

Atribua um resultado a uma variável e use-o em seguida. Um insert responde `{ data }` com os valores escritos,
incluindo os gerados: `customer.data.id` é o id que o banco de dados gerou.

```typescript
const result = await gateway.executeScript(`
  customer = orm.execute("Customers.insert()", { code: code, name: name });
  orm.execute("Orders.insert()", { id: orderId, customerId: customer.data.id, status: "new", version: 1 });
  customer.data.id
`,
  { code, name: 'Ana', orderId },
  { stage: 'default' }
)
```

**Resultado:** o id gerado para o cliente.

### 4. Linhas afetadas: "não encontrado" como erro {#4-affected-rows-not-found-as-an-error}

`update` e `delete` respondem o número de linhas afetadas. Um script pode transformar 0 em um erro; um `throw` com
um `status` é respondido pelo Data Gateway com esse status HTTP.

```typescript
const result = await gateway.executeScript(`
  updated = orm.execute("Customers.update(p => ({ name: name })).filter(p => p.code == code)", { code: code, name: name });
  if (updated == 0) {
    throw { status: 404, message: "customer " + code + " not found" };
  }
  updated
`,
  { code: 'missing', name: 'Bob' },
  { stage: 'default' }
)
```

**Resultado:** rejeita: customer missing not found (404).

### 5. Condições: criar apenas o que falta {#5-conditions-create-only-what-is-missing}

`if` com uma consulta na condição. Execute-o duas vezes com os mesmos dados: na segunda vez, não cria nada.

```typescript
const result = await gateway.executeScript(`
  created = 0;
  for (c in customers) {
    if (orm.execute("Customers.filter(p => p.code == code)", { code: c.code }).length() == 0) {
      orm.execute("Customers.insert()", c);
      created += 1;
    }
  }
  created
`,
  { customers: [{ code: 'c1', name: 'Ana' }, { code: 'c2', name: 'Bob' }] },
  { stage: 'default' }
)
```

**Resultado:** 2 na primeira vez, 0 na segunda.

### 6. Laços: uma linha por item {#6-loops-one-row-per-item}

`for (item in list)` sobre os dados. Todos os inserts do laço estão na mesma transação: todas as linhas são escritas,
ou nenhuma. As listas também têm `filter`, `map`, `sum`, `count`…

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", { orderId: orderId, line: l.line, product: l.product, quantity: l.qty });
  }
  lines.sum(p => p.qty * p.price)
`,
  { orderId, lines: [{ line: 1, product: 'camera', qty: 2, price: 10 }, { line: 2, product: 'hub', qty: 1, price: 5 }] },
  { stage: 'default' }
)
```

**Resultado:** 25.

### 7. Agregados com include {#7-aggregates-with-include}

Uma relação composta pode ser escrita com `include`, como em `orm.execute` fora de um script. Aqui, o pedido e suas
linhas em uma única sentença, e depois lidos de volta com suas linhas.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert().include(p => p.lines)", {
    id: orderId, status: "new", version: 1,
    lines: lines.map(l => ({ orderId: orderId, line: l.line, product: l.product, quantity: l.qty }))
  });
  orders = orm.execute("Orders.filter(p => p.id == orderId).include(p => p.lines)", { orderId: orderId });
  orders[0].lines.length()
`,
  { orderId, lines: [{ line: 1, product: 'camera', qty: 2 }, { line: 2, product: 'hub', qty: 1 }] },
  { stage: 'default' }
)
```

**Resultado:** 2.

### 8. Uma regra de negócio: throw, e tudo é desfeito {#8-a-business-rule-throw-and-everything-is-undone}

A regra é verificada depois de escrever: o pedido e suas linhas já estão no banco de dados (dentro da transação).
`throw` interrompe o script e **reverte tudo o que ele escreveu**: não sobra nenhum pedido nem nenhuma linha.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  for (l in lines) {
    orm.execute("OrderLines.insert()", { orderId: orderId, line: l.line, product: l.product, quantity: l.qty });
  }
  total = lines.sum(p => p.qty * p.price);
  if (total > maxTotal) {
    throw { status: 400, message: "the order exceeds " + maxTotal };
  }
  total
`,
  { orderId, maxTotal: 20, lines: [ …total 25… ] },
  { stage: 'default' }
)
```

**Resultado:** rejeita: the order exceeds 20 (400); o pedido e suas linhas não estão no banco de dados.

### 9. Tratar um erro: try / catch {#9-handling-an-error-try-catch}

Um erro capturado com `try/catch` não aborta o script: ele continua e faz o commit. Use-o para passos opcionais;
qualquer erro não capturado reverte tudo.

```typescript
const result = await gateway.executeScript(`
  try {
    if (vip) { throw "vip customers are reviewed by hand"; }
    note = "ok";
  } catch (e) {
    note = e.message;
  }
  orm.execute("Customers.insert()", { code: code, name: name, notes: note });
  note
`,
  { code, name: 'Ana', vip: true },
  { stage: 'default' }
)
```

**Resultado:** "vip customers are reviewed by hand" (e o cliente é escrito).

### 10. Os listeners são executados dentro da transação do script {#10-listeners-run-inside-the-scripts-transaction}

Um listener do esquema (aqui, um que escreve uma linha em `AuditLogs` após cada insert de pedido) é executado na
transação do script: é confirmado com ela e desfeito com ela se o script falhar.

```yaml
application:
  projects:
    - name: Shop
      content:
        - name: auditOrders
          type: listener
          on: [insert]
          condition: entity == "Orders"
          after: orm.execute("AuditLogs.insert()", { entityName: "Orders", refId: data.id })
```

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  throw "cancel";
`,
  { orderId },
  { stage: 'default' }
)
```

**Resultado:** rejeita: cancel; nem o pedido nem sua linha de auditoria estão no banco de dados.

### 11. Outro stage na mesma transação {#11-another-stage-in-the-same-transaction}

`orm.execute(query, data, { stage: "insights" })` é executado em outro stage — outras fontes, até outro mecanismo de
banco de dados — **na mesma transação**: se algo falhar depois, a escrita no outro stage também é desfeita.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Orders.insert()", { id: orderId, status: "new", version: 1 });
  orm.execute("AuditLogs.insert()", { entityName: "new order", refId: orderId }, { stage: insights });
  if (fail) { throw "something failed after both writes"; }
  "done"
`,
  { orderId, insights: 'insights', fail: true },
  { stage: 'default' }
)
```

**Resultado:** rejeita; o pedido (stage default) e a linha de auditoria (stage insights) são ambos desfeitos.

### 12. Limites: timeout e maxIterations {#12-limits-timeout-and-maxiterations}

Os limites do gateway, `scripts.timeoutMs` e `scripts.maxIterations`, param um script — também um laço que nunca
termina — e o desfazem. São da configuração do gateway, não da chamada.

```typescript
const result = await gateway.executeScript(`
  orm.execute("Customers.insert()", { code: code, name: "never kept" });
  while (true) { x = 1; }
`,
  { code },
  { stage: 'default' }
)
```

**Resultado:** falha (`maxIterations`, ou antes o timeout); o cliente não é escrito.

### 13. Um caso de uso completo: registrar um pedido {#13-a-complete-use-case-place-an-order}

Tudo junto: validar, escrever um agregado, aplicar uma regra, escrever em outro stage e responder um resumo.
Uma chamada, uma transação — **se qualquer passo falhar, nada do pedido existe em lugar nenhum**.

```typescript
const result = await gateway.executeScript(`
  customers = orm.execute("Customers.filter(p => p.code == customerCode)", { customerCode: customerCode });
  if (customers.length() == 0) {
    throw { status: 404, message: "customer " + customerCode + " not found" };
  }
  customer = customers[0];
  
  orm.execute("Orders.insert()", { id: orderId, customerId: customer.id, status: "new", version: 1 });
  
  for (l in lines) {
    orm.execute("OrderLines.insert()", {
      orderId:  orderId,
      line:     l.line,
      product:  l.product,
      quantity: l.qty
    });
  }
  
  total = lines.sum(p => p.qty * p.price);
  if (total > customer.balance) {
    throw { status: 409, message: "insufficient balance" };
  }
  
  orm.execute("Customers.update(p => ({ balance: balance })).filter(p => p.id == id)", {
    id:      customer.id,
    balance: customer.balance - total
  });
  orm.execute("AuditLogs.insert()", { entityName: "order total " + total, refId: orderId }, { stage: insights });
  
  { orderId: orderId, total: total, balance: customer.balance - total }
`,
  { customerCode: 'c1', orderId, insights: 'insights', lines: [{ line: 1, product: 'camera', qty: 2, price: 10 }, { line: 2, product: 'hub', qty: 1, price: 5 }] },
  { stage: 'default' }
)
```

**Resultado:** { orderId, total: 25, balance: 75 } com um saldo de 100; com um saldo de 20, rejeita (409) e o pedido, suas linhas, o saldo e a linha de auditoria ficam como estavam.

### 14. Outro caso de uso: um orçamento com seu total em insights {#14-another-use-case-a-quote-with-its-total-on-insights}

Um orçamento com suas linhas no stage principal e seu total no stage `insights` (outras fontes, possivelmente outro
banco de dados), em uma transação. A conta deve existir; se qualquer passo falhar, não sobra em lugar nenhum nem o
orçamento, nem suas linhas, nem o total. (Um modelo com `Accounts`, `Quotes`, `QuoteLines` e `QuoteTotals`.)

```typescript
const quoteId = await gateway.executeScript(`
  account = orm.execute("Accounts.filter(p => p.id == accountId)", { accountId: accountId });
  if (account.length() == 0) {
    throw { status: 404, message: "account not found" };
  }

  orm.execute("Quotes.insert()", { id: quoteId, accountId: accountId, status: "draft" });

  for (line in lines) {
    orm.execute("QuoteLines.insert()", {
      id:        line.id,
      quoteId:   quoteId,
      productId: line.productId,
      quantity:  line.qty
    });
  }

  total = lines.sum(p => p.qty * p.price);
  orm.execute("QuoteTotals.insert()", { quoteId: quoteId, total: total }, { stage: "insights" });

  quoteId
`,
  { quoteId, accountId, lines },
  { stage: 'default' }
)
```

## Um script com nome, em um projeto {#a-script-with-a-name-in-a-project}

Um script pode ser um elemento de um [projeto](../schema/SchemaDefinition-Application.md#scripts) (`type: script`): sua
signature dá seu nome e seus parâmetros.

```yaml
# projects/shop.yaml
name: Shop
content:
  - name: renameCustomer
    type: script
    description: renames a customer and gives the rows updated
    signature: Shop.renameCustomer(code:string,name:string):integer
    body: |
      updated = orm.execute("Customers.update(p => ({ name: name })).filter(p => p.code == code)", { code: code, name: name });
      if (updated == 0) {
        throw { status: 404, message: "customer " + code + " not found" };
      }
      updated
    tests:
      - name: renamesOne
        data: { code: c1, name: Ana }
        expected: 1
```

- **Ele fica bloqueado até seus testes passarem.** O `dgw test` os executa, cada um com seu `data` no stage, em uma
  transação que sempre é desfeita, então não muda os dados (aqui, em um stage onde o cliente `c1` existe). Quando o
  script muda, ele é bloqueado de novo.
- Um script o chama pelo nome com `orm.executeQuery(name, data, options)`, na sua própria transação.
- `POST /queries/{name}` e o `query(name)` dos clientes executam os elementos `type: query` dos projetos
  ([consultas com nome](../data-gateway/Rest.md#named-queries)), não os scripts.

```sh
dgw test -f Shop.renameCustomer --stage default
```

```typescript
const updated = await gateway.executeScript(
  'orm.executeQuery("Shop.renameCustomer", { code: code, name: name })',
  { code: 'c1', name: 'Ana' },
  { stage: 'default' }
)
```

## O mesmo script a partir de um cliente {#the-same-script-from-a-client}

O script e seus dados são os mesmos em todo lugar; só muda a chamada.

```typescript
// Node.js
import { connect } from '@lambdaorm/data-gateway-client-node'
const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const result = await gateway.executeScript(script, data, { stage: 'default' })
await gateway.close()
```

```java
// Java
try (GatewayClient client = GatewayClient.connect("http://localhost:9291/lab", options)) {
	JsonNode result = client.executeScript(script, data, null);
}
```

```sh
# REST: a Data Gateway with scripts.enabled and a credential with the script permission
curl -s -X POST http://localhost:9291/lab/script -H 'Content-Type: application/json' -H "X-Api-Key: $LAB_API_KEY" \
  -d '{ "script": "orm.execute(\"Customers.filter(p => p.code == code)\", { code: code })", "data": { "code": "c1" }, "options": { "stage": "default" } }'

# dgw: the script from a file, its data as JSON
dgw script @place-order.3xpr -d '{ "customerCode": "c1", "orderId": "o-1", "lines": [] }' --stage default
```

Os outros clientes: `ExecuteScriptAsync` em [C#](../clients/csharp/index.md), `execute_script` em
[Python](../clients/python/index.md) e [Rust](../clients/rust/index.md), `ExecuteScript` em [Go](../clients/go/index.md). Um
`throw { status, message }` do script é respondido com esse status, e cada cliente lança seu erro com ele.

## A linguagem {#the-language}

Tudo o que o 3xpr tem:

- Variáveis: `total = 0;`, objetos `{ id: id, name: "x" }`, listas `[1, 2]`, `items[0].name`.
- `if` / `else if` / `else`, `while`, `for (i = 0; i < n; i += 1)`, `for (item in items)`, `switch`/`case`, `break`,
  `continue`, `return`.
- `throw "message"`; `try { … } catch (e) { e.message }`. `throw { status: 404, message: "…" }` faz o Data Gateway
  responder com esse status e essa mensagem.
- Arrow functions como argumentos: `items.filter(p => p.qty > 1).map(p => p.name)`, `items.sum(p => p.qty)`,
  `items.each(p => …)`.
- As funções do 3xpr: strings (`upper`, `concat`, …), números, datas (`now()`, …), listas, `nvl`, `iif`, … (veja
  [Operadores e funções](../queries/operatorsAndFunctions/OperatorsAndFunctions.md)).
- Não disponível: o operador `? :` (`iif(c, a, b)` avalia os dois lados), `++`/`--` (use `i += 1`) e declarar
  funções.

As instruções são executadas em ordem, e cada `orm.execute` é aguardado antes da instrução seguinte.

Além das funções que o λORM acrescenta:

| Função                                  | Descrição                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| `orm.execute(query, data, options)`     | Executa uma consulta na transação do script; `options.stage` pode indicar outro stage (mesma transação) |
| `orm.executeQuery(name, data, options)` | Executa uma consulta ou um [script de um projeto](#a-script-with-a-name-in-a-project) pelo nome |

### Escrever scripts: algumas regras {#writing-scripts-a-few-rules}

- As sentenças terminam com `;`; a última (sem `;`) é o resultado. `return value;` termina o script antes.
- As variáveis não precisam de declaração: `total = 0;`. `data` é copiado: o script nunca muda o objeto de quem o chama.
- Conte com `i += 1` (não existe `++`); use `iif(condition, a, b)` (não existe `? :`).
- O resultado de uma consulta pode ser indexado diretamente: `orm.execute("Customers.filter(p => p.code == code)", { code: code })[0].name`;
  uma lista vazia é `[]`.
- Um script não pode ler variáveis de ambiente (`$VAR`).

## Transação e stages {#transaction-and-stages}

- Uma só transação para o script inteiro, também entre fontes e stages: commit no final; rollback e erro em qualquer
  falha.
- `orm.execute(query, data)` sem stage roda no stage de `options`; com `{ stage: "insights" }` roda nesse stage, na
  mesma transação.
- Uma sentença vê o que as anteriores escreveram (mesma conexão), antes do commit.
- Não há commit em duas fases: com vários bancos de dados, o commit é feito fonte por fonte.

## Segurança e limites {#security-and-limits}

- O script **não pode ler variáveis de ambiente** (`$VAR` falha), então não pode ler as strings de conexão.
- `scripts.timeoutMs` (padrão 30000): quando passa, os laços do script param, a transação é desfeita e a chamada falha;
  o que o script ainda executar depois falha sem chegar ao banco de dados.
- `scripts.maxIterations` (padrão 100000): as iterações de laço do script, somando todos os laços; ao passar disso o
  script falha e é desfeito.
- `scripts.maxLength` (padrão 20000): um script mais longo é recusado.
- Os scripts vêm desligados (`scripts.enabled`) e precisam da permissão `script`.

## Labs {#labs}

- `05-transaction` de cada cliente: um script que escreve em uma transação, e um que falha e não deixa nada escrito;
  por exemplo [node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction)
  e [java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction).
- [java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): o provedor de JPA escreve
  cada transação de um `EntityManager` como um script no gateway.

