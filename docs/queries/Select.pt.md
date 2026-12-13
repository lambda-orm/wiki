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

A página e o seu tamanho podem ser variáveis: `.page(page, size)` com `{ page: 2, size: 20 }` nos dados. A sentença é compilada uma vez e cada execução escreve os números dos seus dados, por isso `orm.plan` mostra uma marca no lugar deles (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Um valor que não é um inteiro é um erro, nunca parte da sentença (desde `@lambdaorm/lib` 6.1.0).

## Valores nulos e vazios {#null-and-empty-values}

Desde `@lambdaorm/lib` 5.0.0, uma leitura não devolve as propriedades cujo valor é `null`, uma string vazia `""` ou um
array vazio `[]`, também nas linhas de seus includes, para devolver menos dados. Duas opções as mantêm:

| Opção | Mantém as propriedades cujo valor é |
|-------|-------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` ou `[]` |

```ts
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

São opções de `orm.execute`, de `tr.execute` em uma [transação](../usage/Transaction.md) e de `executeList`. Apenas
propriedades são omitidas: os itens de um array ficam como estão. Uma escrita devolve o que devolvia antes.

## Leituras grandes {#large-reads}

Duas opções de `orm.execute` impedem que uma leitura traga mais do que o processo pode suportar. Veja
[Desempenho](../Performance.md#memory-bounded-by-design).

### No máximo maxRows linhas {#at-most-maxrows-rows}

```ts
await orm.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

Desde `@lambdaorm/lib` 7.1.0, `maxRows` se aplica a toda leitura (antes, apenas às [consultas entre
fontes](CrossSource.md)). Uma leitura sem página é executada com `.page(1, maxRows + 1)`, de modo que o banco de dados
traz no máximo uma linha a mais e o λORM não constrói nada além dela: mais de `maxRows` linhas é um `TooManyRowsError`,
nunca um corte silencioso. `first`, `last` e uma página de no máximo `maxRows` linhas são executados como estão; uma
página maior, ou uma de variáveis, é verificada depois de ser lida. As linhas dos includes não são contadas, as
escritas não são limitadas e, sem `maxRows`, nada muda. O [Data Gateway](../data-gateway/Security.md#roles) passa o
`maxRows` do papel de cada requisição.

### Em lotes: executeStream {#in-batches-executestream}

```ts
for await (const orders of orm.executeStream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(orders)
}
```

`orm.executeStream(query, data, { batchSize })` (desde `@lambdaorm/lib` 7.1.0) dá as linhas de uma leitura em lotes de
no máximo `batchSize` (1.000 por padrão), cada um como `orm.execute` o responderia (com os seus includes, sem as
propriedades vazias). Lê com um cursor do banco de dados, de modo que a memória é a de um lote e o primeiro lote chega
antes do resultado inteiro: de 10.000 linhas, as primeiras 1.000 em 7–14 ms.

| Mecanismo | Cursor |
| --- | --- |
| PostgreSQL | `DECLARE … NO SCROLL CURSOR` e `FETCH` |
| MySQL, MariaDB | o stream de linhas do mysql2 |
| SQL Server | as linhas do tedious, pausadas entre os lotes |
| Oracle | um result set do oracledb |
| MongoDB | o cursor da agregação |
| SQLite, Http, Grpc | nenhum: a leitura é inteira, entregue em lotes |

- Interromper a iteração (`break`, `return`, um erro) fecha o cursor.
- O cursor usa uma conexão própria e os includes de cada lote outra. Dentro de uma
  [transação](../usage/Transaction.md) lê tudo na conexão da transação e o entrega em lotes.
- Uma escrita é um erro, assim como uma consulta entre fontes ou com uma transformação (são resolvidas em memória: use
  `orm.execute`). Com `maxRows`, uma linha a mais é um `TooManyRowsError`.
- Os [listeners](../schema/SchemaExample-Listener.md) de leituras executam `before` no seu início e `after` no seu fim,
  também quando é interrompido (`result` sem as linhas). Com [traces](../schema/Observability.md), um span
  `lambdaorm.executeStream` contém as sentenças dos seus lotes.

## Uso {#usage}

A mesma consulta, com o preço mínimo como parâmetro (`minPrice`), executada de três formas.

### Node {#node}

Com a biblioteca [`@lambdaorm/lib`](../usage/Usage.md):

```typescript
import { orm } from '@lambdaorm/lib'
import { Products } from './domain/model' // model generated by `lambdaorm build`

(async () => {
	try {
		await orm.init('./lambdaORM.yaml')
		// products with a price greater than minPrice, with their category, first page of 10
		const query = (minPrice: number) => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await orm.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// releases the connections
		await orm.end()
	}
})()
```

### CLI {#cli}

Com a [CLI](../clients/Cli.md) `@lambdaorm/cli`:

```sh
lambdaorm execute -q "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)" -d "{\"minPrice\":10}"
```

### Data Gateway {#data-gateway}

Através da [API REST](../data-gateway/Rest.md) do [Data Gateway](../data-gateway/index.md):

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
