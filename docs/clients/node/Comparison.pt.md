# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **Node.js**: λORM com o seu [cliente](index.md), por HTTP pelo
Data Gateway, e Prisma e TypeORM, direto no banco de dados. Como o λORM se sai nas outras linguagens está em
[Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com o cliente publicado e uma versão do gateway que **ainda não foi publicada**: com a publicada
os tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| Prisma | um ORM com seu próprio esquema e um cliente gerado | programa → PostgreSQL |
| TypeORM | um ORM de classes com decoradores, sobre o driver `pg` | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / Prisma | λORM / TypeORM |
| --- | --- | --- | ---: | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **1,2×** (0,7× – 2,3×) | **1,1×** (0,6× – 2,6×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **0,8×** (0,6× – 0,9×) | **0,8×** (0,7× – 0,9×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (0,9× – 1,1×) | **1,0×** (0,9× – 1,1×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **0,9×** (0,8× – 1,0×) | **1,1×** (1,0× – 1,4×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **0,6×** (0,2× – 1,0×) | **0,6×** (0,2× – 1,0×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **0,8×** (0,8× – 0,9×) | **0,7×** (0,6× – 0,8×) |

- **O λORM é mais rápido que Prisma**: consultas pesadas (0,8×) e includes (0,6×).
- **Mais ou menos igual a Prisma**, com menos de 20 % de diferença: leituras, agrupamentos, joins e includes de muitos
  níveis.
- **O λORM é mais rápido que TypeORM**: consultas pesadas (0,8×), includes (0,6×) e includes de muitos níveis (0,7×).
- **Mais ou menos igual a TypeORM**, com menos de 20 % de diferença: leituras, agrupamentos e joins.

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | Prisma | TypeORM | λORM / Prisma | λORM / TypeORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 99,9 | 43,2 | 38,7 | 2,3× | 2,6× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 4,7 | 4,6 | 4,7 | 1,0× | 1,0× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 35,8 | 49,5 | 62,8 | 0,7× | 0,6× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 419 | 449 | 468 | 0,9× | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 82,4 | 128 | 120 | 0,6× | 0,7× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 2 674 | — | 3 247 | — | 0,8× |
| **Agrupamentos** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 492 | 1 405 | 1 408 | 1,1× | 1,1× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 385 | 2 469 | 2 551 | 1,0× | 0,9× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 482 | 526 | 536 | 0,9× | 0,9× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 119 | 152 | 86,4 | 0,8× | 1,4× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 77,7 | 76,1 | 73,0 | 1,0× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 208 | 213 | 215 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 51,5 | 57,9 | 50,9 | 0,9× | 1,0× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 168 | 384 | 300 | 0,4× | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 11,5 | 51,1 | 64,8 | 0,2× | 0,2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, com as linhas de todos os pedidos pedidas juntas | 11,6 | 11,1 | 11,1 | 1,0× | 1,0× |
| **Includes de muitos níveis** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 165 | 178 | 265 | 0,9× | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 48,6 | 60,5 | 60,1 | 0,8× | 0,8× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 480 | 634 | 666 | 0,8× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 182 | 206 | 240 | 0,9× | 0,8× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | Prisma | TypeORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 106 | 1 689 | 1 081 |
| 8 | 4 443 | 2 514 | 2 290 |
| 32 | 5 550 | 2 545 | 1 993 |
| 128 | 4 870 | 2 241 | 2 151 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | Prisma: viagens | TypeORM: viagens | λORM: CPU | Prisma: CPU | TypeORM: CPU | λORM: MB | Prisma: MB | TypeORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 146 | 51,0 | 43,7 | 182 | 166 | 130 |
| `read.rows.1k` | 1 | 1 | 1 | 7,0 | 6,7 | 8,4 | 147 | 192 | 154 |
| `read.rows.10k` | 1 | 1 | 1 | 56,6 | 86,6 | 96,8 | 200 | 273 | 190 |
| `read.rows.100k` | 1 | 1 | 1 | 679 | 785 | 728 | 402 | 690 | 484 |
| `read.columns.100k` | 1 | 1 | 1 | 127 | 241 | 193 | 189 | 326 | 252 |
| `read.stream.1m` | 1 | — | 1 | 6 140 | — | 4 174 | 122 | — | 104 |
| `group.pricing` | 1 | 1 | 1 | 4 433 | 4 286 | 4 260 | 90 | 94 | 81 |
| `group.join` | 1 | 1 | 1 | 2 478 | 2 585 | 2 710 | 85 | 94 | 82 |
| `group.many` | 1 | 1 | 1 | 1 151 | 1 286 | 1 318 | 168 | 349 | 141 |
| `join.detail` | 1 | 6 | 1 | 326 | 320 | 272 | 207 | 596 | 148 |
| `join.filter` | 1 | 6 | 1 | 242 | 208 | 207 | 97 | 172 | 105 |
| `join.top` | 1 | 1 | 1 | 609 | 621 | 589 | 90 | 95 | 81 |
| `include.one` | 1 | 2 | 1 | 81,8 | 101 | 93,5 | 218 | 400 | 181 |
| `include.many` | 1 | 2 | 1 | 311 | 907 | 536 | 374 | 346 | 370 |
| `include.lazy` | 1 | 504 | 504 | 16,5 | 64,1 | 75,4 | 148 | 192 | 152 |
| `include.lazy.batch` | 1 | 2 | 2 | 18,7 | 16,3 | 15,6 | 146 | 219 | 160 |
| `deep.chain` | 1 | 9 | 1 | 276 | 328 | 456 | 383 | 483 | 150 |
| `deep.tree.100` | 1 | 7 | 1 | 74,3 | 107 | 102 | 155 | 274 | 150 |
| `deep.tree.1k` | 1 | 13 | 1 | 901 | 1 364 | 1 156 | 394 | 665 | 578 |
| `deep.five` | 1 | 7 | 1 | 310 | 339 | 420 | 356 | 542 | 230 |

## Como cada um lê {#how}

- **Prisma** lê as relações com `include`. `groupBy` só agrupa por colunas de uma tabela, então `group.pricing`,
  `group.join` e `join.top` são SQL (`$queryRaw`). Não tem um cursor do banco: `read.stream.1m` lê páginas de 10 000,
  cada uma a partir da última linha da anterior.
- **TypeORM** lê as relações com `relations`, que faz `JOIN`, e os totais com seu `QueryBuilder`. Seu stream dá
  linhas, não entidades.
- **Em `include.lazy`** o programa pede as linhas de cada pedido, com os dois ORMs.
- **Não dão os mesmos objetos**: o cliente do λORM e o TypeORM dão as datas como texto; o Prisma, como `Date`.
- **O Node.js executa o programa em uma thread**: das suas 2 CPUs, o JavaScript usa uma.

## As condições {#conditions}

- **Versões**: data-gateway-client-node 0.13.0, Prisma 7.10.1, TypeORM 1.1.4 (Node 22); gateway 9.49.0 com mudanças
  ainda não publicadas; PostgreSQL 17.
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

```js
const orders = await client.execute('Orders.filter(p => p.orderKey <= last)', { last: 40000 })
```

As dos ORMs são as do [programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node/app),
sem o que ele faz com as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key } })
```

TypeORM:

```js
await orders.findOneBy({ orderKey: key })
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

Prisma:

```js
await prisma.lineItem.findMany({ orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }], take: 1000 })
```

TypeORM:

```js
await lines.find({ order: { orderKey: 'ASC', lineNumber: 'ASC' }, take: 1000 })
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

Prisma:

```js
await prisma.lineItem.findMany({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
  take: 100000
})
```

TypeORM:

```js
await lines.find({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  order: { orderKey: 'ASC', lineNumber: 'ASC' },
  take: 100000
})
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Prisma:

```js
// it has no cursor of the database: each page begins after the last row of the one before
let last
for (let rest = 1000000; rest > 0; rest -= 10000) {
  const rows = await prisma.lineItem.findMany({
    orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
    take: Math.min(10000, rest),
    ...(last && { where: { orderKey: { gte: last.orderKey }, OR: [{ orderKey: { gt: last.orderKey } }, { orderKey: last.orderKey, lineNumber: { gt: last.lineNumber } }] } })
  })
  last = rows.at(-1)
}
```

TypeORM:

```js
// it gives rows, not entities. The program adds the 16 columns with their names
const stream = await lines.createQueryBuilder('l').select([])
  .addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber') // … and the others
  .orderBy('l.orderKey').addOrderBy('l.lineNumber').limit(1000000).stream()
for await (const row of stream) { /* … */ }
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

Prisma:

```js
// groupBy has no totals of an expression: SQL
await prisma.$queryRaw`
  SELECT l_returnflag AS "returnFlag", l_linestatus AS "lineStatus", SUM(l_quantity)::float8 AS "sumQty",
    SUM(l_extendedprice)::float8 AS "sumBase", SUM(l_extendedprice * (1 - l_discount))::float8 AS "sumDisc",
    SUM(l_extendedprice * (1 - l_discount) * (1 + l_tax))::float8 AS "sumCharge", AVG(l_quantity)::float8 AS "avgQty",
    AVG(l_extendedprice)::float8 AS "avgPrice", AVG(l_discount)::float8 AS "avgDisc", COUNT(*)::int AS orders
  FROM lineitem WHERE l_shipdate <= ${until}::date GROUP BY 1, 2 ORDER BY 1, 2`
```

TypeORM:

```js
await lines.createQueryBuilder('l').select([])
  .addSelect('l.returnFlag', 'returnFlag').addSelect('l.lineStatus', 'lineStatus')
  .addSelect('SUM(l.quantity)', 'sumQty').addSelect('SUM(l.extendedPrice)', 'sumBase')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'sumDisc')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax))', 'sumCharge')
  .addSelect('AVG(l.quantity)', 'avgQty').addSelect('AVG(l.extendedPrice)', 'avgPrice').addSelect('AVG(l.discount)', 'avgDisc')
  .addSelect('COUNT(1)', 'orders')
  .where('l.shipDate <= :until', { until })
  .groupBy('l.returnFlag').addGroupBy('l.lineStatus').orderBy('l.returnFlag').addOrderBy('l.lineStatus').getRawMany()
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

Prisma:

```js
// groupBy has no columns of other tables: SQL
await prisma.$queryRaw`
  SELECT n_name AS name, COUNT(*)::int AS lines, SUM(l_extendedprice * (1 - l_discount))::float8 AS total
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN supplier ON s_suppkey = l_suppkey
    JOIN nation ON n_nationkey = s_nationkey JOIN region ON r_regionkey = n_regionkey
  WHERE o_orderdate >= ${from}::date AND o_orderdate < ${until}::date AND r_name = ${region}
  GROUP BY n_name ORDER BY n_name`
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('l.supplier', 's').innerJoin('s.nation', 'n').innerJoin('n.region', 'r')
  .select([]).addSelect('n.name', 'name').addSelect('COUNT(1)', 'lines').addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'total')
  .where('o.orderDate >= :from AND o.orderDate < :until AND r.name = :region', { from, until, region })
  .groupBy('n.name').orderBy('n.name').getRawMany()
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

Prisma:

```js
await prisma.order.groupBy({
  by: ['custKey'],
  _count: { orderKey: true },
  _sum: { totalPrice: true },
  having: { orderKey: { _count: { gte: least } } }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.custKey', 'custKey').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .groupBy('o.custKey').having('COUNT(1) >= :least', { least }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  select: {
    orderKey: true, lineNumber: true, extendedPrice: true,
    part: { select: { name: true } },
    supplier: { select: { name: true } },
    order: { select: { orderDate: true, customer: { select: { name: true, nation: { select: { name: true } } } } } }
  }
}) // and the program makes the flat rows
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('o.customer', 'c').innerJoin('c.nation', 'n').innerJoin('l.part', 'p').innerJoin('l.supplier', 's')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber').addSelect('o.orderDate', 'orderDate')
  .addSelect('c.name', 'customer').addSelect('n.name', 'nation').addSelect('p.name', 'part').addSelect('s.name', 'supplier')
  .addSelect('l.extendedPrice', 'extendedPrice')
  .where('l.orderKey <= :last', { last }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: {
    order: { orderDate: { gte: from, lt: until }, customer: { mktSegment: segment } },
    part: { brand }
  },
  select: { /* the same as in join.detail */ }
})
```

TypeORM:

```js
// the same as in join.detail, with
  .where('o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand', { from, until, segment, brand })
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

Prisma:

```js
// SQL, as in group.join
await prisma.$queryRaw`
  SELECT l_orderkey AS "orderKey", o_orderdate AS "orderDate", o_shippriority AS "shipPriority",
    SUM(l_extendedprice * (1 - l_discount))::float8 AS revenue
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN customer ON c_custkey = o_custkey
  WHERE c_mktsegment = ${segment} AND o_orderdate < ${day}::date AND l_shipdate > ${day}::date
  GROUP BY l_orderkey, o_orderdate, o_shippriority ORDER BY revenue DESC, o_orderdate LIMIT 10`
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.order', 'o').innerJoin('o.customer', 'c')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('o.orderDate', 'orderDate').addSelect('o.shipPriority', 'shipPriority')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'revenue')
  .where('c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day', { segment, day })
  .groupBy('l.orderKey').addGroupBy('o.orderDate').addGroupBy('o.shipPriority')
  .orderBy('revenue', 'DESC').addOrderBy('o.orderDate').limit(10).getRawMany()
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { customer: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { customer: true } })
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { lineItems: true } })
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
// it has no lazy relations: the program asks for the lines of each order
const orders = await prisma.order.findMany({ where: { orderKey: { lte: last } } })
for (const order of orders) {
  order.lineItems = await prisma.lineItem.findMany({ where: { orderKey: order.orderKey } })
}
```

TypeORM:

```js
// the program asks for the lines of each order
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
for (const order of found) order.lineItems = await lines.findBy({ orderKey: order.orderKey })
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, com as linhas de todos os pedidos pedidas juntas.

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
// the program asks for the lines of all the orders, and gives them to each one
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
const byOrder = Map.groupBy(await lines.findBy({ orderKey: In(found.map(o => o.orderKey)) }), l => l.orderKey)
for (const order of found) order.lineItems = byOrder.get(order.orderKey) ?? []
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  include: {
    order: { include: { customer: { include: { nation: { include: { region: true } } } } } },
    part: true,
    supplier: { include: { nation: { include: { region: true } } } }
  }
})
```

TypeORM:

```js
await lines.find({
  where: { orderKey: LessThanOrEqual(last) },
  relations: { order: { customer: { nation: { region: true } } }, part: true, supplier: { nation: { region: true } } }
})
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

Prisma:

```js
await prisma.customer.findMany({
  where: { custKey: { lte: last } },
  include: {
    nation: { include: { region: true } },
    orders: { include: { lineItems: { include: { part: true, supplier: true } } } }
  }
})
```

TypeORM:

```js
await customers.find({
  where: { custKey: LessThanOrEqual(last) },
  relations: { nation: { region: true }, orders: { lineItems: { part: true, supplier: true } } }
})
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

Prisma:

```js
await prisma.supplier.findMany({
  where: { suppKey: { lte: last } },
  include: {
    lineItems: {
      include: { part: true, order: { include: { customer: { include: { nation: { include: { region: true } } } } } } }
    }
  }
})
```

TypeORM:

```js
await suppliers.find({
  where: { suppKey: LessThanOrEqual(last) },
  relations: { lineItems: { part: true, order: { customer: { nation: { region: true } } } } }
})
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key }, include: { customer: true, lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: key }, relations: { customer: true, lineItems: true } })
```

#### Últimos 20 pedidos de um cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Prisma:

```js
await prisma.order.findMany({ where: { custKey: key }, orderBy: [{ orderDate: 'desc' }, { orderKey: 'asc' }], take: 20 })
```

TypeORM:

```js
await orders.find({ where: { custKey: key }, order: { orderDate: 'DESC', orderKey: 'ASC' }, take: 20 })
```

#### Totais de um cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Prisma:

```js
await prisma.order.groupBy({
  by: ['orderStatus'], where: { custKey: key }, _count: { orderKey: true }, _sum: { totalPrice: true }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.orderStatus', 'status').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .where('o.custKey = :key', { key }).groupBy('o.orderStatus').getRawMany()
```

#### Linhas de um pedido com o nome de sua peça

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: key },
  select: { lineNumber: true, quantity: true, extendedPrice: true, part: { select: { name: true } } }
})
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.part', 'p')
  .select([]).addSelect('l.lineNumber', 'lineNumber').addSelect('p.name', 'part').addSelect('l.quantity', 'quantity')
  .addSelect('l.extendedPrice', 'extendedPrice').where('l.orderKey = :key', { key }).getRawMany()
```

#### A árvore inteira de um cliente, 4 níveis

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Prisma:

```js
await prisma.customer.findMany({ where: { custKey: key }, include: { /* the same as in deep.tree */ } })
```

TypeORM:

```js
await customers.find({ where: { custKey: key }, relations: { /* the same as in deep.tree */ } })
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node), e
precisa de Docker e Linux:

```sh
cd test/comparison/node
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
