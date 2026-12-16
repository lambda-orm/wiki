# Select {#select}

Esta página mostra como ler registros: todas as propriedades de uma entidade ou apenas algumas, o primeiro ou o último registro, valores distintos e paginação. O SQL mostrado é o gerado para MySQL.

Toda consulta se baseia no esquema, a partir do qual o λORM conhece as propriedades de cada entidade, sua chave primária, índices, relações e restrições. Por isso, para ler todas as propriedades de uma entidade, não é necessário listá-las.

## Todas as propriedades de uma entidade {#all-the-properties-of-an-entity}

Lê todas as propriedades de todos os produtos.

**Lambda:**

```typescript
Products
```

**Resultado SQL:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
```

## Uma propriedade {#one-property}

Lê apenas o nome de cada produto.

**Lambda:**

```typescript
Products.map(p => p.name)
```

**Resultado SQL:**

```sql
SELECT p.ProductName AS name FROM Products p
```

## Primeiro {#first}

Lê o primeiro produto, ordenado pela sua chave primária.

**Lambda:**

```typescript
Products.first()
```

**Resultado SQL:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID asc
LIMIT 0,1
```

`first` também pode receber as propriedades a retornar, como faz `map`: `Products.first(p => ({ name: p.name, price: p.price }))`. Nesse caso, os registros são ordenados pela primeira propriedade retornada.

## Último {#last}

Lê o último produto, ordenado pela sua chave primária.

**Lambda:**

```typescript
Products.last()
```

**Resultado SQL:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID desc
LIMIT 0,1
```

## Distinct {#distinct}

Lê as combinações distintas de quantidade por unidade e nome da categoria, ordenadas por categoria. O nome da categoria vem da relação `category`, por isso o λORM adiciona o join (veja [Join](Join.md)).

**Lambda:**

```typescript
Products
	.distinct(p => ({ quantity: p.quantity, category: p.category.name }))
	.sort(p => p.category)
```

**Resultado SQL:**

```sql
SELECT DISTINCT p.QuantityPerUnit AS quantity, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
ORDER BY category asc
```

## Paginação {#pagination}

Lê o nome e a categoria dos produtos com preço maior que 10, ordenados por categoria, e retorna a primeira página de 10 registros.

**Lambda:**

```typescript
Products
	.filter(p => p.price > 10)
	.map(p => ({ name: p.name, category: p.category.name }))
	.sort(p => p.category)
	.page(1, 10)
```

**Resultado SQL:**

```sql
SELECT p.ProductName AS name, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
WHERE p.UnitPrice > 10
ORDER BY category asc
LIMIT 0,10
```

`page(page, records)` recebe o número da página (começando em 1) e o número de registros por página. A forma de expressar a página depende do dialeto: `LIMIT` no MySQL, `OFFSET … FETCH NEXT … ROWS ONLY` no Oracle, e assim por diante.

A página e o seu tamanho podem ser variáveis: `.page(page, size)` com `{ page: 2, size: 20 }` nos dados. A sentença é compilada uma vez e cada execução escreve os números dos seus dados, por isso o [plano](Metadata.md) mostra uma marca no lugar deles (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Um valor que não é um inteiro é um erro, nunca parte da sentença.

## Valores nulos e vazios {#null-and-empty-values}

Uma leitura não devolve as propriedades cujo valor é `null`, uma string vazia `""` ou um array vazio `[]`, também nas
linhas dos seus includes, para devolver menos dados. Duas opções as mantêm:

| Opção | Mantém as propriedades cujo valor é |
|--------|-------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` ou `[]` |

```ts
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

```sh
dgw x 'Customers.map(p => [p.id, p.name, p.phone])' --include-null
```

São opções de toda consulta: do `execute`, do `execute` em uma [transação](../usage/Transaction.md) e dos
repositórios. Só propriedades são omitidas: os itens de um array ficam como estão. Uma escrita devolve o que devolvia
antes.

## Leituras grandes {#large-reads}

Dois caminhos evitam que uma leitura traga mais do que o gateway, ou a aplicação, consegue conter. Veja
[Desempenho](../Performance.md#memory-bounded-by-design).

### No máximo maxRows linhas {#at-most-maxrows-rows}

```ts
await gateway.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

`maxRows` se aplica a toda leitura. Uma leitura sem página roda com `.page(1, maxRows + 1)`, assim o banco de dados
traz no máximo uma linha a mais e o λORM não constrói nada além dela: mais de `maxRows` linhas é um
`TooManyRowsError`, nunca um corte silencioso. `first`, `last` e uma página de no máximo `maxRows` linhas rodam como
estão; uma página maior, ou uma de variáveis, é verificada depois de lida. As linhas dos includes não são contadas, as
escritas não são limitadas, e sem `maxRows` nada muda. O gateway aplica também o `maxRows` do
[papel](../data-gateway/Security.md#roles) de cada requisição: vale o menor dos dois.

### Em lotes: streaming {#in-batches-executestream}

```ts
for await (const order of gateway.stream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(order)
}
```

```sh
dgw stream 'Orders.filter(p => p.status == status).include(p => p.lines)' -v status=new --batch-size 500 > orders.ndjson
```

Uma leitura em streaming entrega as suas linhas à medida que o gateway as lê, em lotes de no máximo `batchSize`
(1 000 por padrão), cada um como o `execute` o responderia (com os seus includes, sem as propriedades vazias), assim
nem o gateway nem a aplicação guardam o resultado inteiro. Por REST é [`POST /execute`](../data-gateway/Rest.md) com
`Accept: application/x-ndjson`, uma linha por registro; os clientes têm `stream`, e o dgw `dgw stream`.

| Mecanismo | Como o gateway a lê |
| --- | --- |
| PostgreSQL | um cursor do banco de dados: `DECLARE … NO SCROLL CURSOR` e `FETCH`, um lote por vez |
| MySQL, MariaDB, SQL Server, Oracle, MongoDB, SQLite, Http, Grpc | a leitura é inteira, entregue em lotes |

- Parar a leitura (`break` no laço, fechar a conexão) a para no gateway e fecha o cursor.
- Uma escrita é um erro, e também uma consulta entre fontes ou com uma transformação (elas são resolvidas em memória:
  use `execute`). Com `maxRows`, uma linha a mais é um `TooManyRowsError`.
- Os [listeners](../schema/SchemaExample-Listener.md) de leituras rodam `before` no início e `after` no fim, também
  quando ela é parada (`result` sem as linhas). Com [traces](../schema/Observability.md), um span
  `lambdaorm.executeStream` contém as sentenças dos seus lotes.

## O trace de uma execução {#the-trace-of-an-execution}

Com `options.trace: true`, o `execute` também dá o que o λORM fez para ela, como uma árvore de spans com seus tempos: a
expressão, sua compilação, as conexões que tomou, cada sentença que enviou a uma fonte com seus includes, as transações
e, em streaming, o cursor e cada lote. É para quem executa a consulta (o IDE, quem a depura), não para um coletor: não
precisa da [observabilidade](../schema/Observability.md). Sem `options.trace` nada muda, e não custa nada.

```sh
curl -s -X POST http://localhost:8080/northwind/execute -H 'Content-Type: application/json' -H "X-Api-Key: $GATEWAY_KEY" \
  -d '{"query": "Orders.filter(p => p.id == id).include(p => p.details)", "data": {"id": 10248}, "options": {"trace": true}}'
```

A resposta é `{ result, trace }` em vez do resultado; se a consulta falha, o trace está em `details.trace` do erro.
Cada span tem `id`, `parent` (o span dentro do qual rodou; nenhum na raiz), `name`, `startMs` (desde que o trace
começou), `durationMs`, `attributes` e, se falhou, `error`. Para a consulta acima (os tempos e os ids variam):

```json
[
  { "id": 1, "name": "execute", "startMs": 0, "durationMs": 3.9,
    "attributes": { "expression": "Orders.filter(p => p.id == id).include(p => p.details)", "stage": "default", "view": "default.owner", "rows": 1 } },
  { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.4,
    "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
  { "id": 3, "parent": 1, "name": "connection", "startMs": 0.5, "durationMs": 0.2, "attributes": { "source": "Northwind" } },
  { "id": 4, "parent": 1, "name": "sentence", "startMs": 0.8, "durationMs": 2.9,
    "attributes": { "entity": "Orders", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM Orders o WHERE o.OrderID = $1 ", "parameters": { "id": 10248 }, "rows": 1 } },
  { "id": 5, "parent": 4, "name": "includes", "startMs": 1.6, "durationMs": 2.0,
    "attributes": { "includes": ["details"], "parents": 1, "mode": "sequential" } },
  { "id": 6, "parent": 5, "name": "sentence", "startMs": 1.7, "durationMs": 1.8,
    "attributes": { "entity": "Orders.details", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM \"Order Details\" o1 WHERE o1.OrderID IN ($1) ", "rows": 3 } }
]
```

| Span | O quê | Atributos |
| --- | --- | --- |
| `execute` | a expressão (uma dentro de outra quando o λORM resolve antes outra fonte) | `expression`, `stage`, `view`, `rows` |
| `compile` | a compilação, ou a consulta compilada do cache | `cacheHit`, `entity`, `action` |
| `connection` | uma conexão do pool (seu tempo é a espera) | `source`, `parallel` |
| `sentence` | uma sentença em uma fonte (com seus includes dentro) | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | os includes das linhas de um nível | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | uma transação | `result` |
| `cursor`, `fetch` | o cursor de uma leitura em streaming e cada lote | `cursor`, `size`, `rows` |

De uma lista longa de `parameters` o trace guarda os primeiros 20 valores e quantos mais; de um texto, seus primeiros
200 caracteres. Uma leitura em [streaming](#in-batches-executestream) dá o trace ao vivo, à medida que acontece: por
REST como linhas `{"@trace": event}` entre as linhas, por WebSocket como notificações `query.trace` (`{ id, event }`).
Um evento é o início de um span (`"event": "start"` e o span) ou o seu fim (`"event": "end"`, seu `id`, `durationMs`,
os atributos conhecidos ao terminar e seu `error`):

```text
{"@trace":{"event":"start","id":1,"name":"execute","startMs":0,"attributes":{…}}}
{"@trace":{"event":"start","id":4,"parent":1,"name":"sentence","startMs":0.8,"attributes":{…}}}
{"id":10248,…}
{"@trace":{"event":"end","id":4,"durationMs":2.9,"attributes":{"rows":1}}}
```

## Uso {#usage}

A mesma consulta, com o preço mínimo como variável (`minPrice`), executada de três maneiras.

### Node {#node}

Com o [cliente de Node](../clients/node/index.md):

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
import { Products } from './domain/model' // model generated by `dgw build`

declare const minPrice: number

(async () => {
	const gateway = await connect('http://localhost:8080/northwind', { apiKey: process.env.GATEWAY_KEY })
	try {
		// products with a price greater than minPrice, with their category, first page of 10
		const query = () => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await gateway.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// closes the connection
		await gateway.close()
	}
})()
```

### CLI {#cli}

Com o [dgw](../clients/cli/index.md):

```sh
dgw x 'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name })).sort(p => p.category).page(1, 10)' -v minPrice=10 -o table
```

### REST {#rest}

Pela [API REST](../data-gateway/Rest.md) do gateway:

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
