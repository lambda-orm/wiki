# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **Go**: λORM com o seu [cliente](index.md), por HTTP pelo Data
Gateway, e GORM, direto no banco de dados. Como o λORM se sai nas outras linguagens está em
[Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com versões do gateway e dos clientes que **ainda não foram publicadas**: com as publicadas os
tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| GORM | um ORM de structs com tags, sobre o driver `pgx` | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / GORM |
| --- | --- | --- | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **1,2×** (0,5× – 2,9×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **0,4×** (0,4× – 0,5×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (1,0× – 1,0×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **1,0×** (0,9× – 1,2×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **0,7×** (0,3× – 2,0×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **0,7×** (0,5× – 0,9×) |

- **O λORM é mais rápido que GORM**: consultas pesadas (0,4×), includes (0,7×) e includes de muitos níveis (0,7×).
- **Mais ou menos igual a GORM**, com menos de 20 % de diferença: agrupamentos e joins.
- **O λORM é mais lento que GORM**: leituras (1,2×).

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | GORM | λORM / GORM |
| --- | --- | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 49,2 | 16,8 | 2,9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 3,3 | 2,8 | 1,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 14,3 | 28,5 | 0,5× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 109 | 292 | 0,4× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 29,7 | 65,2 | 0,5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 1 290 | 3 580 | 0,4× |
| **Agrupamentos** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 255 | 1 269 | 1,0× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 276 | 2 273 | 1,0× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 442 | 433 | 1,0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 80,0 | 84,5 | 0,9× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 71,6 | 61,9 | 1,2× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 202 | 191 | 1,1× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 70,9 | 34,9 | 2,0× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 74,1 | 193 | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 6,5 | 24,1 | 0,3× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, com as linhas de todos os pedidos pedidas juntas | 6,3 | 7,3 | 0,9× |
| **Includes de muitos níveis** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 76,3 | 158 | 0,5× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 32,9 | 36,3 | 0,9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 237 | 399 | 0,6× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 126 | 163 | 0,8× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | GORM |
| ---: | ---: | ---: |
| 1 | 1 849 | 2 112 |
| 8 | 9 276 | 5 554 |
| 32 | 11 218 | 5 687 |
| 128 | 11 013 | 5 677 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | GORM: viagens | λORM: CPU | GORM: CPU | λORM: MB | GORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 71,2 | 19,8 | 17 | 18 |
| `read.rows.1k` | 1 | 1 | 3,5 | 3,7 | 17 | 19 |
| `read.rows.10k` | 1 | 1 | 40,5 | 41,0 | 25 | 27 |
| `read.rows.100k` | 1 | 1 | 393 | 410 | 130 | 143 |
| `read.columns.100k` | 1 | 1 | 110 | 94,8 | 25 | 27 |
| `read.stream.1m` | 1 | 1 | 3 349 | 4 821 | 17 | 19 |
| `group.pricing` | 1 | 1 | 3 786 | 3 827 | 13 | 13 |
| `group.join` | 1 | 1 | 2 392 | 2 317 | 13 | 13 |
| `group.many` | 1 | 1 | 1 082 | 1 078 | 21 | 23 |
| `join.detail` | 1 | 1 | 276 | 244 | 26 | 27 |
| `join.filter` | 1 | 1 | 215 | 187 | 17 | 18 |
| `join.top` | 1 | 1 | 557 | 553 | 14 | 13 |
| `include.one` | 1 | 1 | 65,2 | 65,0 | 37 | 29 |
| `include.many` | 1 | 2 | 181 | 630 | 65 | 91 |
| `include.lazy` | 1 | 504 | 9,7 | 30,8 | 18 | 20 |
| `include.lazy.batch` | 1 | 2 | 9,5 | 10,5 | 18 | 20 |
| `deep.chain` | 1 | 1 | 162 | 295 | 68 | 54 |
| `deep.tree.100` | 1 | 3 | 56,6 | 67,3 | 27 | 28 |
| `deep.tree.1k` | 1 | 3 | 529 | 873 | 117 | 132 |
| `deep.five` | 1 | 2 | 205 | 340 | 72 | 54 |

## Como cada um lê {#how}

- **GORM** lê as relações para um com `Joins`, na mesma sentença, e as para muitos com `Preload`, que é uma sentença a
  mais por lista. Não tem relações lazy: em `include.lazy` o programa pede as linhas de cada pedido.
- **Os totais do GORM são SQL em texto**: `Select`, `Group` e `Having` levam os nomes das colunas do banco.
- **O programa aumenta as conexões livres** do cliente do λORM para 128, com `http.DefaultTransport`.

## As condições {#conditions}

- **Versões**: client-go v0.13.0, GORM v1.31.2 with pgx (Go 1.25); gateway 9.49.0 com mudanças ainda não publicadas;
  PostgreSQL 17.
- **Dados**: TPC-H com scale factor 1: 6 000 000 de linhas, 1 500 000 pedidos e 150 000 clientes.
- **Recursos**: o programa tem 2 CPUs e 4 GB; o gateway e o banco, 4 CPUs e 4 GB cada um, em seus próprios núcleos.
  Todos usam no máximo 10 conexões ao banco.
- **Tudo em uma máquina** (um Intel i7-14700HX), quase sem latência de rede. Com uma rede, o que faz muitas viagens
  fica mais lento.
- **Cada resultado é verificado** contra o DuckDB. As primeiras chamadas, que montam o plano da consulta, não contam.
- **O gateway também faz o que os ORMs não fazem**: autentica cada requisição e verifica suas permissões.
- **Uma só execução**: diferenças de menos de 20 % não dizem nada.

## As consultas {#queries}

A consulta do λORM é um texto, o mesmo em todas as linguagens, que o cliente executa:

```go
orders, err := gateway.ExecuteInto[[]Order](ctx, client, "Orders.filter(p => p.orderKey <= last)", map[string]any{"last": 40000}, nil)
```

As dos ORMs são as do [programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go/app),
sem o que ele faz com as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

GORM:

```go
var order Order
db.First(&order, key)
```

### read.rows.1k, read.rows.10k e read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 linhas com suas 16 colunas.
- `read.rows.10k`: 10 000 linhas com suas 16 colunas.
- `read.rows.100k`: 100 000 linhas com suas 16 colunas.

Só muda o tamanho da página.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

GORM:

```go
var lines []LineItem
db.Order("l_orderkey, l_linenumber").Limit(1000).Find(&lines)
```

### read.columns.100k {#queries-read-columns-100k}

100 000 linhas com 3 colunas.

λORM:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

GORM:

```go
var rows []LinePrice
db.Model(&LineItem{}).
	Select("l_orderkey AS order_key, l_linenumber AS line_number, l_extendedprice AS extended_price").
	Order("l_orderkey, l_linenumber").Limit(100000).Scan(&rows)
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

GORM:

```go
rows, err := db.Model(&LineItem{}).Order("l_orderkey, l_linenumber").Limit(1000000).Rows()
for rows.Next() {
	var line LineItem
	db.ScanRows(rows, &line)
}
```

### group.pricing {#queries-group-pricing}

Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos.

Dados: `until = "1998-09-02"`.

λORM:

```js
LineItems
  .filter(p => p.shipDate <= until)
  .map(p => ({
    returnFlag: p.returnFlag, lineStatus: p.lineStatus, sumQty: sum(p.quantity), sumBase: sum(p.extendedPrice),
    sumDisc: sum(p.extendedPrice * (1 - p.discount)), sumCharge: sum(p.extendedPrice * (1 - p.discount) * (1 + p.tax)),
    avgQty: avg(p.quantity), avgPrice: avg(p.extendedPrice), avgDisc: avg(p.discount), orders: count(1)
  }))
  .sort(p => [p.returnFlag, p.lineStatus])
```

GORM:

```go
var rows []Pricing
db.Model(&LineItem{}).
	Select("l_returnflag AS return_flag, l_linestatus AS line_status, SUM(l_quantity) AS sum_qty, SUM(l_extendedprice) AS sum_base, "+
		"SUM(l_extendedprice * (1 - l_discount)) AS sum_disc, SUM(l_extendedprice * (1 - l_discount) * (1 + l_tax)) AS sum_charge, "+
		"AVG(l_quantity) AS avg_qty, AVG(l_extendedprice) AS avg_price, AVG(l_discount) AS avg_disc, COUNT(*) AS orders").
	Where("l_shipdate <= ?", until).
	Group("l_returnflag, l_linestatus").Order("l_returnflag, l_linestatus").Scan(&rows)
```

### group.join {#queries-group-join}

As vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos.

Dados: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

GORM:

```go
var rows []NationTotal
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN supplier ON s_suppkey = l_suppkey").
	Joins("JOIN nation ON n_nationkey = s_nationkey").Joins("JOIN region ON r_regionkey = n_regionkey").
	Select("n_name AS name, COUNT(*) AS lines, SUM(l_extendedprice * (1 - l_discount)) AS total").
	Where("o_orderdate >= ? AND o_orderdate < ? AND r_name = ?", from, until, region).
	Group("n_name").Order("n_name").Scan(&rows)
```

### group.many {#queries-group-many}

Os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos.

Dados: `least = 10`.

λORM:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

GORM:

```go
var rows []CustomerTotal
db.Model(&Order{}).Select("o_custkey AS cust_key, COUNT(*) AS orders, SUM(o_totalprice) AS total").
	Group("o_custkey").Having("COUNT(*) >= ?", least).Scan(&rows)
```

### join.detail {#queries-join-detail}

20 000 linhas com colunas de 6 tabelas, em linhas planas.

Dados: `last = 20000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

GORM:

```go
var rows []LineDetail
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN customer ON c_custkey = o_custkey").
	Joins("JOIN nation ON n_nationkey = c_nationkey").Joins("JOIN part ON p_partkey = l_partkey").
	Joins("JOIN supplier ON s_suppkey = l_suppkey").
	Select("l_orderkey AS order_key, l_linenumber AS line_number, o_orderdate AS order_date, c_name AS customer, n_name AS nation, "+
		"p_name AS part, s_name AS supplier, l_extendedprice AS extended_price").
	Where("l_orderkey <= ?", last).Scan(&rows)
```

### join.filter {#queries-join-filter}

As linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas.

Dados: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

GORM:

```go
// the same as in join.detail, with
	Where("o_orderdate >= ? AND o_orderdate < ? AND c_mktsegment = ? AND p_brand = ?", from, until, segment, brand)
```

### join.top {#queries-join-top}

Q3 do TPC-H: os 10 pedidos não enviados de maior receita.

Dados: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM:

```js
LineItems
  .filter(p => p.order.customer.mktSegment == segment && p.order.orderDate < day && p.shipDate > day)
  .map(p => ({
    orderKey: p.orderKey, orderDate: p.order.orderDate, shipPriority: p.order.shipPriority,
    revenue: sum(p.extendedPrice * (1 - p.discount))
  }))
  .sort(p => [desc(p.revenue), p.orderDate])
  .page(1, 10)
```

GORM:

```go
var rows []TopOrder
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN customer ON c_custkey = o_custkey").
	Select("l_orderkey AS order_key, o_orderdate AS order_date, o_shippriority AS ship_priority, "+
		"SUM(l_extendedprice * (1 - l_discount)) AS revenue").
	Where("c_mktsegment = ? AND o_orderdate < ? AND l_shipdate > ?", segment, day, day).
	Group("l_orderkey, o_orderdate, o_shippriority").Order("revenue DESC, o_orderdate").Limit(10).Scan(&rows)
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

GORM:

```go
var orders []Order
db.Joins("Customer").Where("o_orderkey <= ?", last).Find(&orders)
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
var orders []Order
db.Preload("LineItems").Where("o_orderkey <= ?", last).Find(&orders)
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
// it has no lazy relations: the program asks for the lines of each order
var orders []Order
db.Where("o_orderkey <= ?", last).Find(&orders)
for i := range orders {
	db.Where("l_orderkey = ?", orders[i].OrderKey).Find(&orders[i].LineItems)
}
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, com as linhas de todos os pedidos pedidas juntas.

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
var orders []Order
db.Preload("LineItems").Where("o_orderkey <= ?", last).Find(&orders)
```

### deep.chain {#queries-deep-chain}

10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um.

Dados: `last = 10000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

GORM:

```go
var lines []LineItem
db.Joins("Order").Joins("Order.Customer").Joins("Order.Customer.Nation").Joins("Order.Customer.Nation.Region").
	Joins("Part").
	Joins("Supplier").Joins("Supplier.Nation").Joins("Supplier.Nation.Region").
	Where("l_orderkey <= ?", last).Find(&lines)
```

### deep.tree.100 e deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000
  objetos.
- `deep.tree.1k`: 1 000 clientes, a mesma árvore: 130 000 objetos.

Dados: `last = 100` (100 e 1000).

λORM:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

GORM:

```go
var customers []Customer
db.Joins("Nation").Joins("Nation.Region").
	Preload("Orders.LineItems", func(db *gorm.DB) *gorm.DB { return db.Joins("Part").Joins("Supplier") }).
	Where("c_custkey <= ?", last).Find(&customers)
```

### deep.five {#queries-deep-five}

20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis.

Dados: `last = 20`.

λORM:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

GORM:

```go
var suppliers []Supplier
db.Preload("LineItems", func(db *gorm.DB) *gorm.DB {
	return db.Joins("Order").Joins("Order.Customer").Joins("Order.Customer.Nation").Joins("Order.Customer.Nation.Region").Joins("Part")
}).Where("s_suppkey <= ?", last).Find(&suppliers)
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

GORM:

```go
var orders []Order
db.Joins("Customer").Preload("LineItems").Where("o_orderkey = ?", key).Find(&orders)
```

#### Últimos 20 pedidos de um cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

GORM:

```go
var orders []Order
db.Where("o_custkey = ?", key).Order("o_orderdate DESC, o_orderkey").Limit(20).Find(&orders)
```

#### Totais de um cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

GORM:

```go
var rows []StatusTotal
db.Model(&Order{}).Select("o_orderstatus AS status, COUNT(*) AS orders, SUM(o_totalprice) AS total").
	Where("o_custkey = ?", key).Group("o_orderstatus").Scan(&rows)
```

#### Linhas de um pedido com o nome de sua peça

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

GORM:

```go
var rows []PartLine
db.Model(&LineItem{}).Joins("JOIN part ON p_partkey = l_partkey").
	Select("l_linenumber AS line_number, p_name AS part, l_quantity AS quantity, l_extendedprice AS extended_price").
	Where("l_orderkey = ?", key).Scan(&rows)
```

#### A árvore inteira de um cliente, 4 níveis

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

GORM:

```go
// the same as in deep.tree, with
	Where("c_custkey = ?", key)
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go), e
precisa de Docker e Linux:

```sh
cd test/comparison/go
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
