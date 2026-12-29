# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **Python**: λORM com o seu [cliente](index.md), por HTTP pelo Data
Gateway, e SQLAlchemy, direto no banco de dados. Como o λORM se sai nas outras linguagens está em
[Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com versões do gateway e dos clientes que **ainda não foram publicadas**: com as publicadas os
tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| SQLAlchemy | o ORM do SQLAlchemy, sobre o driver `psycopg` | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / SQLAlchemy |
| --- | --- | --- | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **0,9×** (0,5× – 1,4×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **0,8×** (0,8× – 1,0×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (0,9× – 1,0×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **1,2×** (1,0× – 1,4×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **0,5×** (0,2× – 0,9×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **0,7×** (0,5× – 1,0×) |

- **O λORM é mais rápido que SQLAlchemy**: includes (0,5×) e includes de muitos níveis (0,7×).
- **Mais ou menos igual a SQLAlchemy**, com menos de 20 % de diferença: leituras, consultas pesadas, agrupamentos e
  joins.

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | SQLAlchemy | λORM / SQLAlchemy |
| --- | --- | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 75,7 | 145 | 0,5× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 6,8 | 5,0 | 1,4× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 58,6 | 59,2 | 1,0× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 592 | 773 | 0,8× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 118 | 117 | 1,0× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 5 644 | 7 102 | 0,8× |
| **Agrupamentos** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 268 | 1 250 | 1,0× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 276 | 2 269 | 1,0× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 504 | 542 | 0,9× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 132 | 98,0 | 1,4× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 75,1 | 67,9 | 1,1× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 200 | 195 | 1,0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 81,1 | 116 | 0,7× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 326 | 506 | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 17,5 | 116 | 0,2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, com as linhas de todos os pedidos pedidas juntas | 16,1 | 18,4 | 0,9× |
| **Includes de muitos níveis** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 339 | 339 | 1,0× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 75,3 | 130 | 0,6× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 774 | 1 677 | 0,5× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 320 | 356 | 0,9× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | SQLAlchemy |
| ---: | ---: | ---: |
| 1 | 1 174 | 624 |
| 8 | 2 667 | 851 |
| 32 | 2 683 | 842 |
| 128 | 2 626 | 832 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | SQLAlchemy: viagens | λORM: CPU | SQLAlchemy: CPU | λORM: MB | SQLAlchemy: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 88,5 | 155 | 27 | 61 |
| `read.rows.1k` | 1 | 1 | 7,3 | 6,6 | 29 | 63 |
| `read.rows.10k` | 1 | 1 | 84,4 | 65,5 | 46 | 82 |
| `read.rows.100k` | 1 | 1 | 962 | 818 | 204 | 266 |
| `read.columns.100k` | 1 | 1 | 181 | 129 | 65 | 98 |
| `read.stream.1m` | 1 | 1 | 9 419 | 7 408 | 29 | 105 |
| `group.pricing` | 1 | 1 | 3 853 | 3 794 | 27 | 61 |
| `group.join` | 1 | 1 | 2 356 | 2 326 | 27 | 61 |
| `group.many` | 1 | 1 | 1 128 | 1 149 | 55 | 90 |
| `join.detail` | 1 | 1 | 322 | 235 | 50 | 79 |
| `join.filter` | 1 | 1 | 216 | 186 | 28 | 62 |
| `join.top` | 1 | 1 | 568 | 557 | 27 | 61 |
| `include.one` | 1 | 1 | 112 | 120 | 52 | 95 |
| `include.many` | 1 | 21 | 434 | 527 | 119 | 153 |
| `include.lazy` | 1 | 504 | 20,4 | 125 | 32 | 66 |
| `include.lazy.batch` | 1 | 3 | 19,3 | 22,2 | 32 | 67 |
| `deep.chain` | 1 | 1 | 419 | 425 | 123 | 149 |
| `deep.tree.100` | 1 | 4 | 96,1 | 137 | 47 | 84 |
| `deep.tree.1k` | 1 | 23 | 1 056 | 1 746 | 199 | 222 |
| `deep.five` | 1 | 2 | 413 | 484 | 113 | 155 |

## Como cada um lê {#how}

- **SQLAlchemy** lê as relações para um com `joinedload`, e as para muitos com `selectinload`: uma sentença a cada 500
  pais. `include.lazy` usa suas relações lazy, que leem as linhas ao usá-las.
- **O programa monta as dataclasses** do cliente do λORM a partir de cada linha, e suas datas a partir do texto.
- **As threads compartilham o GIL**: só uma executa Python por vez, então as chamadas por segundo não crescem com mais
  chamadas ao mesmo tempo.

## As condições {#conditions}

- **Versões**: lambdaorm-data-gateway-client 0.5.0, SQLAlchemy 2.1.10 with psycopg 3.3.11 (Python 3.12); gateway
  9.49.0 com mudanças ainda não publicadas; PostgreSQL 17.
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

```python
orders = client.execute("Orders.filter(p => p.orderKey <= last)", {"last": 40000}, factory=lambda row: Order(**row))
```

As dos ORMs são as do
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python/app), sem o que ele faz
com as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

SQLAlchemy:

```python
session.get(Order, key)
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

SQLAlchemy:

```python
session.scalars(select(LineItem).order_by(LineItem.orderKey, LineItem.lineNumber).limit(1000)).all()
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

SQLAlchemy:

```python
session.execute(select(LineItem.orderKey, LineItem.lineNumber, LineItem.extendedPrice)
                .order_by(LineItem.orderKey, LineItem.lineNumber).limit(100000)).all()
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

SQLAlchemy:

```python
query = select(LineItem).order_by(LineItem.orderKey, LineItem.lineNumber).limit(1000000)
for batch in session.scalars(query, execution_options={'yield_per': 10000}).partitions():
    ...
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

SQLAlchemy:

```python
net = LineItem.extendedPrice * (1 - LineItem.discount)
session.execute(
    select(LineItem.returnFlag, LineItem.lineStatus, func.sum(LineItem.quantity).label('sumQty'),
           func.sum(LineItem.extendedPrice).label('sumBase'), func.sum(net).label('sumDisc'),
           func.sum(net * (1 + LineItem.tax)).label('sumCharge'), func.avg(LineItem.quantity).label('avgQty'),
           func.avg(LineItem.extendedPrice).label('avgPrice'), func.avg(LineItem.discount).label('avgDisc'),
           func.count().label('orders'))
    .where(LineItem.shipDate <= until)
    .group_by(LineItem.returnFlag, LineItem.lineStatus).order_by(LineItem.returnFlag, LineItem.lineStatus)).all()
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

SQLAlchemy:

```python
session.execute(
    select(Nation.name, func.count().label('lines'), func.sum(net).label('total'))
    .join(LineItem.order).join(LineItem.supplier).join(Supplier.nation).join(Nation.region)
    .where(Order.orderDate >= from_, Order.orderDate < until, Region.name == region)
    .group_by(Nation.name).order_by(Nation.name)).all()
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

SQLAlchemy:

```python
session.execute(
    select(Order.custKey, func.count().label('orders'), func.sum(Order.totalPrice).label('total'))
    .group_by(Order.custKey).having(func.count() >= least)).all()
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

SQLAlchemy:

```python
session.execute(
    select(LineItem.orderKey, LineItem.lineNumber, Order.orderDate, Customer.name.label('customer'), Nation.name.label('nation'),
           Part.name.label('part'), Supplier.name.label('supplier'), LineItem.extendedPrice)
    .join(LineItem.order).join(Order.customer).join(Customer.nation).join(LineItem.part).join(LineItem.supplier)
    .where(LineItem.orderKey <= last)).all()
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

SQLAlchemy:

```python
# the same as in join.detail, with
    .where(Order.orderDate >= from_, Order.orderDate < until, Customer.mktSegment == segment, Part.brand == brand)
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

SQLAlchemy:

```python
revenue = func.sum(net).label('revenue')
session.execute(
    select(LineItem.orderKey, Order.orderDate, Order.shipPriority, revenue).join(LineItem.order).join(Order.customer)
    .where(Customer.mktSegment == segment, Order.orderDate < day, LineItem.shipDate > day)
    .group_by(LineItem.orderKey, Order.orderDate, Order.shipPriority)
    .order_by(desc(revenue), Order.orderDate).limit(10)).all()
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(joinedload(Order.customer))).all()
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(selectinload(Order.lineItems))).all()
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
for order in session.scalars(select(Order).where(Order.orderKey <= last)).all():
    order.lineItems     # it is read here
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, com as linhas de todos os pedidos pedidas juntas.

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(selectinload(Order.lineItems))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(LineItem).where(LineItem.orderKey <= last).options(
        joinedload(LineItem.order).joinedload(Order.customer).joinedload(Customer.nation).joinedload(Nation.region),
        joinedload(LineItem.part),
        joinedload(LineItem.supplier).joinedload(Supplier.nation).joinedload(Nation.region))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(Customer).where(Customer.custKey <= last).options(
        joinedload(Customer.nation).joinedload(Nation.region),
        selectinload(Customer.orders).selectinload(Order.lineItems)
        .options(joinedload(LineItem.part), joinedload(LineItem.supplier)))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(Supplier).where(Supplier.suppKey <= last).options(
        selectinload(Supplier.lineItems).options(
            joinedload(LineItem.part),
            joinedload(LineItem.order).joinedload(Order.customer).joinedload(Customer.nation).joinedload(Nation.region)))).all()
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey == key)
                .options(joinedload(Order.customer), selectinload(Order.lineItems))).all()
```

#### Últimos 20 pedidos de um cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.custKey == key).order_by(Order.orderDate.desc(), Order.orderKey).limit(20)).all()
```

#### Totais de um cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

SQLAlchemy:

```python
session.execute(
    select(Order.orderStatus, func.count().label('orders'), func.sum(Order.totalPrice).label('total'))
    .where(Order.custKey == key).group_by(Order.orderStatus)).all()
```

#### Linhas de um pedido com o nome de sua peça

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

SQLAlchemy:

```python
session.execute(
    select(LineItem.lineNumber, Part.name.label('part'), LineItem.quantity, LineItem.extendedPrice)
    .join(LineItem.part).where(LineItem.orderKey == key)).all()
```

#### A árvore inteira de um cliente, 4 níveis

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

SQLAlchemy:

```python
session.scalars(select(Customer).where(Customer.custKey == key).options(...)).all()     # the options of deep.tree
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python),
e precisa de Docker e Linux:

```sh
cd test/comparison/python
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
