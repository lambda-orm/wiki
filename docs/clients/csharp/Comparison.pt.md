# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **C#**: λORM com o seu [cliente](index.md), por HTTP pelo Data
Gateway, e EF Core, direto no banco de dados. Como o λORM se sai nas outras linguagens está em
[Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com o gateway publicado, 9.50.0. Os clientes têm melhorias que **ainda não foram publicadas**:
com os publicados os tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| EF Core | o ORM da Microsoft para .NET, com LINQ, sobre Npgsql | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / EF Core |
| --- | --- | --- | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **1,4×** (0,9× – 2,2×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **1,2×** (0,9× – 1,4×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (1,0× – 1,0×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **1,1×** (1,0× – 1,2×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **0,4×** (0,1× – 1,0×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **0,5×** (0,4× – 0,6×) |

- **O λORM é mais rápido que EF Core**: includes (0,4×) e includes de muitos níveis (0,5×).
- **Mais ou menos igual a EF Core**, com menos de 20 % de diferença: consultas pesadas, agrupamentos e joins.
- **O λORM é mais lento que EF Core**: leituras (1,4×).

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | EF Core | λORM / EF Core |
| --- | --- | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 43,2 | 48,4 | 0,9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 2,9 | 1,3 | 2,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 13,6 | 10,7 | 1,3× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 118 | 129 | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 40,0 | 33,0 | 1,2× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 1 359 | 956 | 1,4× |
| **Agrupamentos** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 458 | 1 491 | 1,0× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 383 | 2 323 | 1,0× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 457 | 466 | 1,0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 87,8 | 76,2 | 1,2× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 78,4 | 69,4 | 1,1× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 220 | 218 | 1,0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 32,6 | 35,2 | 0,9× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 76,6 | 172 | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 6,0 | 106 | 0,1× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, com as linhas de todos os pedidos pedidas juntas | 7,2 | 7,0 | 1,0× |
| **Includes de muitos níveis** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 99,8 | 159 | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 33,7 | 79,1 | 0,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 272 | 747 | 0,4× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 106 | 246 | 0,4× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | EF Core |
| ---: | ---: | ---: |
| 1 | 1 866 | 1 300 |
| 8 | 10 038 | 3 294 |
| 32 | 11 243 | 3 218 |
| 128 | 11 072 | 3 267 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | EF Core: viagens | λORM: CPU | EF Core: CPU | λORM: MB | EF Core: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 96,6 | 129 | 84 | 125 |
| `read.rows.1k` | 1 | 1 | 3,6 | 3,8 | 78 | 125 |
| `read.rows.10k` | 1 | 1 | 34,1 | 29,7 | 137 | 163 |
| `read.rows.100k` | 1 | 1 | 365 | 305 | 146 | 201 |
| `read.columns.100k` | 1 | 1 | 121 | 90,5 | 90 | 140 |
| `read.stream.1m` | 1 | 1 | 3 447 | 2 829 | 76 | 121 |
| `group.pricing` | 1 | 1 | 4 435 | 4 500 | 57 | 107 |
| `group.join` | 1 | 1 | 2 495 | 2 429 | 57 | 109 |
| `group.many` | 1 | 1 | 1 177 | 1 188 | 88 | 137 |
| `join.detail` | 1 | 1 | 294 | 255 | 113 | 160 |
| `join.filter` | 1 | 1 | 244 | 232 | 80 | 127 |
| `join.top` | 1 | 1 | 633 | 631 | 64 | 109 |
| `include.one` | 1 | 1 | 72,8 | 103 | 128 | 164 |
| `include.many` | 1 | 1 | 207 | 370 | 162 | 173 |
| `include.lazy` | 1 | 504 | 9,8 | 232 | 72 | 146 |
| `include.lazy.batch` | 1 | 2 | 10,6 | 13,7 | 71 | 133 |
| `deep.chain` | 1 | 1 | 188 | 454 | 160 | 188 |
| `deep.tree.100` | 1 | 1 | 59,7 | 176 | 89 | 132 |
| `deep.tree.1k` | 1 | 1 | 679 | 1 768 | 225 | 226 |
| `deep.five` | 1 | 1 | 218 | 499 | 160 | 184 |

## Como cada um lê {#how}

- **EF Core** lê sem rastreamento (`NoTracking`), com um pool de contextos. `Include` traz tudo em **uma sentença com
  `JOIN`**, seu padrão: as colunas do pai vêm de novo em cada linha da lista. `include.lazy.batch` usa `AsSplitQuery`,
  que é uma sentença por lista.
- **`include.lazy`** pede as linhas de cada pedido com `LoadAsync`, que precisa que o contexto rastreie os pedidos.
- **Todas as consultas são LINQ**, também os totais: nenhuma precisa de SQL.

## As condições {#conditions}

- **Versões**: LambdaOrm.DataGateway.Client 0.10.0, EF Core 10.0.16 with Npgsql 10.0.4 (.NET 10); gateway 9.50.0;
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

```csharp
var orders = await client.ExecuteAsync<List<Order>>("Orders.filter(p => p.orderKey <= last)", new Dictionary<string, object?> { ["last"] = 40000 });
```

As dos ORMs são as do
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp/app), sem o que ele faz
com as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

EF Core:

```csharp
await db.Orders.SingleAsync(o => o.OrderKey == key);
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(100000)
    .Select(l => new LinePrice(l.OrderKey, l.LineNumber, l.ExtendedPrice)).ToListAsync();
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

EF Core:

```csharp
await foreach (var line in db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000000).AsAsyncEnumerable()) { }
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

EF Core:

```csharp
await db.LineItems.Where(l => l.ShipDate <= until)
    .GroupBy(l => new { l.ReturnFlag, l.LineStatus }).OrderBy(g => g.Key.ReturnFlag).ThenBy(g => g.Key.LineStatus)
    .Select(g => new Pricing(g.Key.ReturnFlag, g.Key.LineStatus, g.Sum(l => l.Quantity), g.Sum(l => l.ExtendedPrice),
        g.Sum(l => l.ExtendedPrice * (1 - l.Discount)), g.Sum(l => l.ExtendedPrice * (1 - l.Discount) * (1 + l.Tax)),
        g.Average(l => l.Quantity), g.Average(l => l.ExtendedPrice), g.Average(l => l.Discount), g.Count())).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Supplier.Nation.Region.Name == region)
    .GroupBy(l => l.Supplier.Nation.Name).OrderBy(g => g.Key)
    .Select(g => new NationTotal(g.Key, g.Count(), g.Sum(l => l.ExtendedPrice * (1 - l.Discount)))).ToListAsync();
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

EF Core:

```csharp
await db.Orders.GroupBy(o => o.CustKey).Where(g => g.Count() >= least)
    .Select(g => new CustomerTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Select(l => new LineDetail(l.OrderKey, l.LineNumber, l.Order.OrderDate, l.Order.Customer.Name, l.Order.Customer.Nation.Name,
        l.Part.Name, l.Supplier.Name, l.ExtendedPrice)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Order.Customer.MktSegment == segment && l.Part.Brand == brand)
    .Select(l => new LineDetail(/* the same as in join.detail */)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.Order.Customer.MktSegment == segment && l.Order.OrderDate < day && l.ShipDate > day)
    .GroupBy(l => new { l.OrderKey, l.Order.OrderDate, l.Order.ShipPriority })
    .Select(g => new { g.Key.OrderKey, g.Key.OrderDate, g.Key.ShipPriority, Revenue = g.Sum(l => l.ExtendedPrice * (1 - l.Discount)) })
    .OrderByDescending(t => t.Revenue).ThenBy(t => t.OrderDate).Take(10)
    .Select(t => new TopOrder(t.OrderKey, t.OrderDate, t.ShipPriority, t.Revenue)).ToListAsync();
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.Customer).ToListAsync();
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).ToListAsync();
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
// the lines of each order are asked for when they are used
var orders = await db.Orders.Where(o => o.OrderKey <= last).AsTracking().ToListAsync();
foreach (var order in orders) await db.Entry(order).Collection(o => o.LineItems).LoadAsync();
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, com as linhas de todos os pedidos pedidas juntas.

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).AsSplitQuery().ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Include(l => l.Order.Customer.Nation.Region).Include(l => l.Part).Include(l => l.Supplier.Nation.Region).ToListAsync();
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

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey <= last).Include(c => c.Nation.Region)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Part)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Supplier).ToListAsync();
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

EF Core:

```csharp
await db.Suppliers.Where(s => s.SuppKey <= last)
    .Include(s => s.LineItems).ThenInclude(l => l.Part)
    .Include(s => s.LineItems).ThenInclude(l => l.Order.Customer.Nation.Region).ToListAsync();
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey == key).Include(o => o.Customer).Include(o => o.LineItems).ToListAsync();
```

#### Últimos 20 pedidos de um cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).OrderByDescending(o => o.OrderDate).ThenBy(o => o.OrderKey).Take(20).ToListAsync();
```

#### Totais de um cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).GroupBy(o => o.OrderStatus)
    .Select(g => new StatusTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
```

#### Linhas de um pedido com o nome de sua peça

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey == key)
    .Select(l => new PartLine(l.LineNumber, l.Part.Name, l.Quantity, l.ExtendedPrice)).ToListAsync();
```

#### A árvore inteira de um cliente, 4 níveis

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey == key)/* the includes of deep.tree */.ToListAsync();
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp),
e precisa de Docker e Linux:

```sh
cd test/comparison/csharp
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
