# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **Java**: λORM com o seu [cliente](index.md) e com o seu
[provedor de JPA](Jpa.md), os dois por HTTP pelo Data Gateway, e o Hibernate, direto no banco de dados. Como o λORM se
sai nas outras linguagens está em [Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com o gateway publicado, 9.50.0. Os clientes têm melhorias que **ainda não foram publicadas**:
com os publicados os tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| JPA do λORM | o provedor de JPA do λORM: entidades e JPQL, como com o Hibernate, pelo gateway | programa → HTTP → Data Gateway → PostgreSQL |
| Hibernate | o ORM mais usado de Java, com as mesmas entidades que o provedor de JPA | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / Hibernate | JPA do λORM / Hibernate |
| --- | --- | --- | ---: | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **1,6×** (0,7× – 3,8×) | **1,3×** (0,6× – 3,8×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **0,7×** (0,4× – 1,2×) | **0,7×** (0,5× – 1,1×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (1,0× – 1,1×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **1,1×** (1,0× – 1,1×) | **1,1×** (1,1× – 1,1×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **0,8×** (0,5× – 1,3×) | **0,8×** (0,4× – 1,8×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **0,8×** (0,7× – 1,0×) | **0,8×** (0,7× – 0,9×) |

- **O λORM é mais rápido que Hibernate**: consultas pesadas (0,7×), includes (0,8×) e includes de muitos níveis
  (0,8×).
- **Mais ou menos igual a Hibernate**, com menos de 20 % de diferença: agrupamentos e joins.
- **O λORM é mais lento que Hibernate**: leituras (1,6×).
- **JPA custa mais ou menos o mesmo que o cliente**: é mais rápido em `read.stream.1m` e `include.many`, e mais lento
  em `read.rows.100k`.
- **Uma leitura pela chave demora 0,08 ms com λORM e 0,02 com o Hibernate**, que não tem um gateway no meio. Uma
  consulta que traz as 500 linhas paga a requisição uma só vez.
- **JPA por lotes ocupa 1,8 GB** em `read.stream.1m`, mais que o cliente (336 MB) e que o Hibernate (403 MB).
- **Muitas chamadas ao mesmo tempo**: com uma thread o Hibernate responde mais que o dobro, com 8 são quase iguais, e
  a partir de 32 o λORM responde de 1,2 a 1,3 vezes as do Hibernate.

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | JPA do λORM | Hibernate | λORM / Hibernate | JPA do λORM / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 39,7 | 39,5 | 10,4 | 3,8× | 3,8× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 4,7 | 3,7 | 3,4 | 1,4× | 1,1× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 25,0 | 19,9 | 34,2 | 0,7× | 0,6× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 230 | 335 | 540 | 0,4× | 0,6× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 38,4 | 35,3 | 32,9 | 1,2× | 1,1× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 2 350 | 1 777 | 3 570 | 0,7× | 0,5× |
| **Agrupamentos** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 420 | 1 502 | 1 416 | 1,0× | 1,1× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 344 | 2 349 | 2 329 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 453 | 466 | 476 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 88,0 | 84,4 | 79,5 | 1,1× | 1,1× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 78,4 | 77,9 | 69,1 | 1,1× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 213 | 235 | 214 | 1,0× | 1,1× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 48,7 | 66,2 | 37,1 | 1,3× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 139 | 114 | 261 | 0,5× | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 12,1 | 10,5 | 18,7 | 0,6× | 0,6× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, e o Hibernate com `default_batch_fetch_size` = 50 | 9,7 | 10,3 | 9,5 | 1,0× | 1,1× |
| **Includes de muitos níveis** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 102 | 99,3 | 122 | 0,8× | 0,8× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 42,2 | 37,7 | 42,2 | 1,0× | 0,9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 319 | 330 | 427 | 0,7× | 0,8× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 127 | 135 | 181 | 0,7× | 0,7× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | JPA do λORM | Hibernate |
| ---: | ---: | ---: | ---: |
| 1 | 1 824 | 1 818 | 4 072 |
| 8 | 9 484 | 9 266 | 10 314 |
| 32 | 11 052 | 10 736 | 8 474 |
| 128 | 10 576 | 9 931 | 8 351 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | JPA do λORM: viagens | Hibernate: viagens | λORM: CPU | JPA do λORM: CPU | Hibernate: CPU | λORM: MB | JPA do λORM: MB | Hibernate: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 77,8 | 86,7 | 13,6 | 124 | 162 | 250 |
| `read.rows.1k` | 1 | 1 | 1 | 5,7 | 5,5 | 5,5 | 245 | 261 | 395 |
| `read.rows.10k` | 1 | 1 | 1 | 54,3 | 49,8 | 44,0 | 376 | 542 | 550 |
| `read.rows.100k` | 1 | 1 | 1 | 509 | 715 | 779 | 1 198 | 2 109 | 2 437 |
| `read.columns.100k` | 1 | 1 | 1 | 87,2 | 112 | 46,2 | 193 | 444 | 576 |
| `read.stream.1m` | 1 | 1 | 1 | 5 454 | 5 173 | 4 000 | 336 | 1 810 | 403 |
| `group.pricing` | 1 | 1 | 1 | 4 317 | 4 440 | 4 349 | 73 | 103 | 222 |
| `group.join` | 1 | 1 | 1 | 2 446 | 2 402 | 2 409 | 72 | 103 | 226 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 175 | 1 129 | 109 | 146 | 315 |
| `join.detail` | 1 | 1 | 1 | 292 | 285 | 232 | 250 | 191 | 300 |
| `join.filter` | 1 | 1 | 1 | 224 | 227 | 199 | 107 | 118 | 239 |
| `join.top` | 1 | 1 | 1 | 604 | 626 | 598 | 74 | 103 | 228 |
| `include.one` | 1 | 1 | 1 | 71,0 | 71,5 | 85,5 | 290 | 1 044 | 1 066 |
| `include.many` | 1 | 1 | 1 | 270 | 274 | 443 | 795 | 1 671 | 2 129 |
| `include.lazy` | 1 | 3 | 504 | 17,1 | 17,9 | 25,3 | 205 | 227 | 297 |
| `include.lazy.batch` | 1 | 3 | 12 | 14,7 | 16,5 | 15,6 | 283 | 203 | 419 |
| `deep.chain` | 1 | 1 | 1 | 194 | 153 | 259 | 545 | 989 | 741 |
| `deep.tree.100` | 1 | 1 | 2 | 67,3 | 60,5 | 64,8 | 268 | 556 | 532 |
| `deep.tree.1k` | 1 | 1 | 2 | 727 | 811 | 804 | 688 | 1 641 | 1 424 |
| `deep.five` | 1 | 1 | 1 | 233 | 231 | 431 | 385 | 804 | 651 |

### Com uma rede {#network}

Nas outras tabelas a rede quase não tem latência. Aqui cada viagem demora 1 ou 5 ms a mais. *Até o programa*: o
programa está longe, e o gateway ao lado do banco. *Até o banco*: o gateway está ao lado do programa, e só o banco
está longe. Em milissegundos, medido em 2026-12-28.

| Consulta | Rede | λORM | JPA do λORM | Hibernate |
| --- | --- | ---: | ---: | ---: |
| `read.find` | nenhuma | 47,9 | 42,7 | 10,6 |
|  | 1 ms até o programa | 662 | 663 | 601 |
|  | 5 ms até o programa | 2 817 | 2 824 | 2 686 |
|  | 1 ms até o banco | 677 | 648 | 586 |
| `include.lazy` | nenhuma | 9,6 | 10,9 | 18,2 |
|  | 1 ms até o programa | 17,4 | 16,9 | 623 |
|  | 5 ms até o programa | 17,9 | 41,6 | 2 719 |
|  | 1 ms até o banco | 12,3 | 16,2 | 598 |
| `include.lazy.batch` | nenhuma | 9,0 | 12,1 | 11,5 |
|  | 1 ms até o programa | 14,2 | 21,5 | 29,6 |
|  | 5 ms até o programa | 15,8 | 42,7 | 75,4 |
|  | 1 ms até o banco | 11,6 | 17,3 | 24,5 |
| `include.many` | nenhuma | 142 | 124 | 248 |
|  | 1 ms até o programa | 180 | 192 | 333 |
|  | 5 ms até o programa | 161 | 143 | 311 |
|  | 1 ms até o banco | 169 | 177 | 329 |

- **O que conta é a quantidade de viagens.** Em `include.lazy` o Hibernate envia 504 sentenças: com 1 ms demora 623
  ms, e o λORM 17; com 5 ms, 2,7 segundos, e o λORM 18 com o cliente e 42 com JPA.
- **Com seu lote de 50 o Hibernate faz 12 viagens**, e ainda assim é 2 vezes mais lento que o cliente com 1 ms, e 5
  vezes com 5 ms.
- **As leituras pequenas se igualam**: `read.find` com λORM demora 4 vezes o do Hibernate sem rede, e 1,1 vezes com 1
  ms.

### Antes e agora {#before-and-now}

As versões publicadas (gateway 9.44.0, cliente 0.11.0, provedor de JPA 0.4.0) contra as que têm as melhorias: as do
gateway estão na 9.50.0, e as do cliente e do provedor ainda não foram publicadas. Medido em 2026-12-28, em outra
execução que os resultados de cima. Em milissegundos, **menos é melhor**; as últimas linhas são chamadas por segundo,
**mais é melhor**.

| Consulta | Cliente: antes | Cliente: agora | JPA: antes | JPA: agora |
| --- | ---: | ---: | ---: | ---: |
| `read.find` | 115 | 47,9 | 126 | 42,7 |
| `read.rows.1k` | 8,6 | 4,4 | 15,7 | 4,0 |
| `read.rows.10k` | 79,2 | 30,6 | 131 | 28,4 |
| `read.rows.100k` | 718 | 301 | 1 592 | 340 |
| `read.columns.100k` | 117 | 39,1 | 143 | 58,0 |
| `read.stream.1m` | 3 671 | 2 302 | 12 886 | 2 091 |
| `group.pricing` | 1 291 | 1 436 | 1 322 | 1 519 |
| `group.join` | 2 244 | 2 485 | 2 246 | 2 511 |
| `group.many` | 487 | 431 | 522 | 446 |
| `join.detail` | 138 | 89,4 | 140 | 87,9 |
| `join.filter` | 76,8 | 72,2 | 76,9 | 67,4 |
| `join.top` | 200 | 198 | 211 | 202 |
| `include.one` | 76,3 | 35,6 | 129 | 33,5 |
| `include.many` | 386 | 142 | 622 | 124 |
| `include.lazy` | 20,7 | 9,6 | 49,9 | 10,9 |
| `include.lazy.batch` | 19,6 | 9,0 | 51,1 | 12,1 |
| `deep.chain` | 253 | 105 | 353 | 82,0 |
| `deep.tree.100` | 72,7 | 36,7 | 118 | 36,4 |
| `deep.tree.1k` | 620 | 285 | 1 337 | 359 |
| `deep.five` | 264 | 120 | 420 | 112 |
| 1 ao mesmo tempo (chamadas por segundo) | 1 071 | 1 599 | 800 | 1 682 |
| 8 ao mesmo tempo (chamadas por segundo) | 4 212 | 9 442 | 2 066 | 9 269 |
| 32 ao mesmo tempo (chamadas por segundo) | 3 598 | 11 061 | 1 795 | 10 987 |
| 128 ao mesmo tempo (chamadas por segundo) | 3 547 | 10 894 | 1 854 | 9 904 |

## Como cada um lê {#how}

- **λORM com JPA e Hibernate usam as mesmas entidades**, com todas as suas relações `LAZY`, e cada execução tem seu
  próprio `EntityManager`. Não há cache de segundo nível.
- **O provedor do λORM** tem `lambdaorm.gateway.lazyToOne=true`: como o Hibernate, não lê as relações para um que
  ninguém pede.
- **O Hibernate lê as árvores em duas consultas**: não pode trazer duas listas em uma (`MultipleBagFetchException`).

## As condições {#conditions}

- **Versões**: data-gateway-client 0.11.0, data-gateway-jpa-3.2 0.4.0, Hibernate 7.4.18.Final (Java 21); gateway
  9.50.0; PostgreSQL 17.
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

```java
Order[] orders = client.execute("Orders.filter(p => p.orderKey <= last)", Map.of("last", 40000), null, Order[].class);
```

As de JPA são executadas com `em.createQuery(jpql, type)`, e `setMaxResults` quando têm uma página. O Hibernate tem a
sua só onde precisa de outra. As dos ORMs são as do
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java/app), sem o que ele faz com
as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey == key)
```

λORM com JPA, e Hibernate:

```java
em.find(Order.class, key)
```

### read.rows.1k, read.rows.10k e read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 linhas com suas 16 colunas.
- `read.rows.10k`: 10 000 linhas com suas 16 colunas.
- `read.rows.100k`: 100 000 linhas com suas 16 colunas.

Só muda o tamanho da página.

λORM com o seu cliente:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

λORM com JPA, e Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.columns.100k {#queries-read-columns-100k}

100 000 linhas com 3 colunas.

λORM com o seu cliente:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.LinePrice(l.orderKey, l.lineNumber, l.extendedPrice)
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM com o seu cliente:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

λORM com JPA, e Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### group.pricing {#queries-group-pricing}

Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos.

Dados: `until = "1998-09-02"`.

λORM com o seu cliente:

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

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.Pricing(l.returnFlag, l.lineStatus, SUM(l.quantity), SUM(l.extendedPrice), SUM(l.extendedPrice * (1 - l.discount)), SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax)), AVG(l.quantity), AVG(l.extendedPrice), AVG(l.discount), COUNT(l.orderKey))
FROM LineItems l
WHERE l.shipDate <= :until
GROUP BY l.returnFlag, l.lineStatus
ORDER BY l.returnFlag, l.lineStatus
```

### group.join {#queries-group-join}

As vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos.

Dados: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM com o seu cliente:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.NationTotal(n.name, COUNT(l.orderKey), SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN l.supplier s JOIN s.nation n JOIN n.region r
WHERE o.orderDate >= :from AND o.orderDate < :until AND r.name = :region
GROUP BY n.name
ORDER BY n.name
```

### group.many {#queries-group-many}

Os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos.

Dados: `least = 10`.

λORM com o seu cliente:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.CustomerTotal(o.customer.custKey, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
GROUP BY o.customer.custKey
HAVING COUNT(o.orderKey) >= :least
```

### join.detail {#queries-join-detail}

20 000 linhas com colunas de 6 tabelas, em linhas planas.

Dados: `last = 20000`.

λORM com o seu cliente:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE l.orderKey <= :last
```

### join.filter {#queries-join-filter}

As linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas.

Dados: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM com o seu cliente:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand
```

### join.top {#queries-join-top}

Q3 do TPC-H: os 10 pedidos não enviados de maior receita.

Dados: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM com o seu cliente:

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

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.TopOrder(l.orderKey, o.orderDate, o.shipPriority, SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN o.customer c
WHERE c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day
GROUP BY l.orderKey, o.orderDate, o.shipPriority
ORDER BY SUM(l.extendedPrice * (1 - l.discount)) DESC, o.orderDate
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

λORM com JPA, e Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer
WHERE o.orderKey <= :last
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM com JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM com JPA, e Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, e o Hibernate com `default_batch_fetch_size` = 50.

Dados: `last = 2000`.

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM com JPA, e Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### deep.chain {#queries-deep-chain}

10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um.

Dados: `last = 10000`.

λORM com o seu cliente:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

λORM com JPA, e Hibernate:

```sql
SELECT l
FROM LineItems l JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region JOIN FETCH l.part JOIN FETCH l.supplier s JOIN FETCH s.nation m JOIN FETCH m.region
WHERE l.orderKey <= :last
```

### deep.tree.100 e deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000
  objetos.
- `deep.tree.1k`: 1 000 clientes, a mesma árvore: 130 000 objetos.

Dados: `last = 100` (100 e 1000).

λORM com o seu cliente:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM com JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey <= :last
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey <= :last;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey <= :last;
```

### deep.five {#queries-deep-five}

20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis.

Dados: `last = 20`.

λORM com o seu cliente:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

λORM com JPA:

```sql
SELECT DISTINCT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

Hibernate:

```sql
SELECT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM com o seu cliente:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

λORM com JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

#### Últimos 20 pedidos de um cliente

λORM com o seu cliente:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

λORM com JPA, e Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.customer.custKey = :key
ORDER BY o.orderDate DESC, o.orderKey
```

#### Totais de um cliente por estado

λORM com o seu cliente:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.StatusTotal(o.orderStatus, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
WHERE o.customer.custKey = :key
GROUP BY o.orderStatus
```

#### Linhas de um pedido com o nome de sua peça

λORM com o seu cliente:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

λORM com JPA, e Hibernate:

```sql
SELECT NEW app.PartLine(l.lineNumber, p.name, l.quantity, l.extendedPrice)
FROM LineItems l JOIN l.part p
WHERE l.orderKey = :key
```

#### A árvore inteira de um cliente, 4 níveis

λORM com o seu cliente:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM com JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey = :key
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey = :key;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey = :key;
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java), e
precisa de Docker e Linux:

```sh
cd test/comparison/java
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
