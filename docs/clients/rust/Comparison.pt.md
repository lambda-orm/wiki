# Comparação {#comparison}

As mesmas consultas no mesmo PostgreSQL a partir de **Rust**: λORM com o seu [cliente](index.md), por HTTP pelo Data
Gateway, e Diesel e SeaORM, direto no banco de dados. Como o λORM se sai nas outras linguagens está em
[Desempenho](../../Performance.md#clients-and-orms).

Medido em 2026-12-29 com versões do gateway e dos clientes que **ainda não foram publicadas**: com as publicadas os
tempos são outros.

## O que se compara {#compared}

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| Diesel | um ORM cujas consultas o compilador verifica, síncrono, sobre `libpq` | programa → PostgreSQL |
| SeaORM | um ORM assíncrono, sobre SQLx | programa → PostgreSQL |
| [λORM como biblioteca](#library) | o motor do λORM dentro de um programa Rust, como mais um ORM: as mesmas consultas, sem o gateway | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. É a média geométrica das
consultas de cada tipo, e entre parênteses a menor e a maior.

| Tipo de consulta | O que é | O que mostra | λORM / Diesel | λORM / SeaORM |
| --- | --- | --- | ---: | ---: |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway | **2,2×** (1,2× – 4,1×) | **1,7×** (0,9× – 3,0×) |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos | **1,0×** (0,8× – 1,3×) | **0,8×** (0,7× – 1,0×) |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (0,9× – 1,0×) |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos | **1,1×** (1,0× – 1,2×) | **1,1×** (1,0× – 1,1×) |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai | **1,4×** (0,5× – 2,9×) | **0,8×** (0,4× – 1,8×) |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa | **1,4×** (0,8× – 3,1×) | **1,4×** (0,7× – 2,4×) |

- **Mais ou menos igual a Diesel**, com menos de 20 % de diferença: consultas pesadas, agrupamentos e joins.
- **O λORM é mais lento que Diesel**: leituras (2,2×), includes (1,4×) e includes de muitos níveis (1,4×).
- **O λORM é mais rápido que SeaORM**: includes (0,8×).
- **Mais ou menos igual a SeaORM**, com menos de 20 % de diferença: consultas pesadas, agrupamentos e joins.
- **O λORM é mais lento que SeaORM**: leituras (1,7×) e includes de muitos níveis (1,4×).

### Consulta por consulta {#by-query}

Em milissegundos, a mediana depois de aquecer: **menos é melhor**.

| Consulta | O que lê | λORM | Diesel | SeaORM | λORM / Diesel | λORM / SeaORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos pela sua chave, uma chamada cada um | 39,0 | 9,5 | 13,1 | 4,1× | 3,0× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 linhas com suas 16 colunas | 3,4 | 1,6 | 2,1 | 2,1× | 1,6× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 linhas com suas 16 colunas | 17,8 | 14,3 | 18,8 | 1,2× | 0,9× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 linhas com suas 16 colunas | 171 | 159 | 194 | 1,1× | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 linhas com 3 colunas | 31,0 | 39,9 | 47,3 | 0,8× | 0,7× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de linhas com suas 16 colunas, por lotes | 1 263 | 969 | 1 251 | 1,3× | 1,0× |
| **Agrupamentos** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 271 | 1 268 | 1 392 | 1,0× | 0,9× |
| [`group.join`](#queries-group-join) | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 258 | 2 216 | 2 277 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 433 | 432 | 436 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 88,1 | 73,3 | 80,2 | 1,2× | 1,1× |
| [`join.filter`](#queries-join-filter) | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 70,3 | 67,1 | 66,5 | 1,0× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 203 | 204 | 198 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos com seu cliente | 77,7 | 26,6 | 43,9 | 2,9× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 pedidos com suas 40 000 linhas | 108 | 79,3 | 219 | 1,4× | 0,5× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 7,3 | 15,4 | 20,5 | 0,5× | 0,4× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | o mesmo, com as linhas de todos os pedidos pedidas juntas | 7,1 | 3,6 | 5,3 | 2,0× | 1,3× |
| **Includes de muitos níveis** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 131 | 122 | 84,1 | 1,1× | 1,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 77,7 | 24,8 | 33,0 | 3,1× | 2,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, a mesma árvore: 130 000 objetos | 287 | 221 | 389 | 1,3× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 161 | 190 | 118 | 0,8× | 1,4× |

### Muitas chamadas ao mesmo tempo {#concurrency}

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | Diesel | SeaORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 834 | 2 347 | 2 670 |
| 8 | 9 990 | 5 382 | 8 460 |
| 32 | 11 646 | 5 256 | 8 333 |
| 128 | 11 330 | 5 270 | 8 122 |

### Viagens, CPU e memória {#memory}

De uma execução. As viagens são as requisições ao gateway, ou as sentenças que o ORM envia ao banco. A CPU, em ms,
soma a do programa, a do gateway e a do banco. MB é a memória máxima do programa. **Em tudo, menos é melhor.**

| Consulta | λORM: viagens | Diesel: viagens | SeaORM: viagens | λORM: CPU | Diesel: CPU | SeaORM: CPU | λORM: MB | Diesel: MB | SeaORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 47,9 | 10,6 | 20,7 | 19 | 19 | 18 |
| `read.rows.1k` | 1 | 1 | 1 | 3,6 | 1,9 | 2,5 | 19 | 19 | 20 |
| `read.rows.10k` | 1 | 1 | 1 | 33,0 | 17,5 | 22,6 | 31 | 29 | 36 |
| `read.rows.100k` | 1 | 1 | 1 | 379 | 188 | 229 | 144 | 122 | 104 |
| `read.columns.100k` | 1 | 1 | 1 | 79,0 | 49,4 | 69,4 | 28 | 29 | 57 |
| `read.stream.1m` | 1 | 1 | 1 | 3 725 | 1 876 | 2 042 | 22 | 18 | 18 |
| `group.pricing` | 1 | 1 | 1 | 3 849 | 3 876 | 4 048 | 18 | 19 | 18 |
| `group.join` | 1 | 1 | 1 | 2 359 | 2 298 | 2 317 | 19 | 19 | 19 |
| `group.many` | 1 | 1 | 1 | 1 060 | 1 015 | 1 057 | 27 | 27 | 34 |
| `join.detail` | 1 | 1 | 1 | 267 | 213 | 220 | 35 | 33 | 30 |
| `join.filter` | 1 | 1 | 1 | 217 | 186 | 188 | 19 | 19 | 19 |
| `join.top` | 1 | 1 | 1 | 556 | 564 | 556 | 19 | 19 | 19 |
| `include.one` | 1 | 1 | 1 | 58,6 | 59,3 | 51,5 | 44 | 34 | 31 |
| `include.many` | 1 | 2 | 2 | 195 | 127 | 511 | 62 | 62 | 65 |
| `include.lazy` | 1 | 504 | 504 | 9,3 | 17,3 | 27,7 | 21 | 20 | 21 |
| `include.lazy.batch` | 1 | 2 | 2 | 9,2 | 4,2 | 6,5 | 21 | 21 | 23 |
| `deep.chain` | 1 | 1 | 9 | 151 | 222 | 96,7 | 77 | 77 | 99 |
| `deep.tree.100` | 1 | 3 | 7 | 54,1 | 29,2 | 39,5 | 32 | 28 | 38 |
| `deep.tree.1k` | 1 | 3 | 7 | 519 | 326 | 699 | 146 | 105 | 224 |
| `deep.five` | 1 | 2 | 7 | 194 | 312 | 137 | 70 | 65 | 82 |

## Sem o gateway: λORM como biblioteca {#library}

Um programa Rust também pode usar o λORM dentro do seu próprio processo, com o crate
[lambdaorm](https://crates.io/crates/lambdaorm): direto no banco de dados, como o Diesel, sem o gateway nem seus
usuários, papéis e transportes. Ali `execute_as` lê as linhas e seus includes direto nos structs do programa:

```rust
let data = Value::from_json(r#"{ "last": 40000 }"#)?;    // h3lp::Value
let orders: Vec<Order> = orm
    .execute_as("Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)", data, &options)
    .await?;
```

`execute_as` ainda não foi publicado: vem depois da versão 0.3.8 do crate. Em milissegundos, a mediana de 5 processos
com 2 CPUs, no PostgreSQL: **menos é melhor**. `execute` é o da 0.3.8, que dá um `Value` por linha.

| Consulta | O que lê | `execute` | `execute_as` | Diesel | `execute_as` / Diesel |
| --- | --- | ---: | ---: | ---: | ---: |
| `read.find` | 500 pedidos pela sua chave, uma chamada cada um | 13,4 | 14,1 | 11,0 | 1,3× |
| `read.rows.1k` | 1 000 linhas com suas 16 colunas | 2,8 | 1,9 | 2,0 | 0,9× |
| `read.rows.10k` | 10 000 linhas com suas 16 colunas | 16,8 | 11,0 | 18,0 | 0,6× |
| `read.rows.100k` | 100 000 linhas com suas 16 colunas | 148 | 92,7 | 158 | 0,6× |
| `read.columns.100k` | 100 000 linhas com 3 colunas | 42,8 | 30,4 | 46,6 | 0,7× |
| `read.stream.1m` | 1 000 000 de linhas com suas 16 colunas, por lotes | 1 445 | 984 | 1 002 | 1,0× |
| `include.one` | 10 000 pedidos com seu cliente | 36,4 | 21,3 | 30,3 | 0,7× |
| `include.many` | 10 000 pedidos com suas 40 000 linhas | 95,1 | 52,2 | 81,9 | 0,6× |
| `include.lazy` | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 6,8 | 4,3 | 16,7 | 0,3× |
| `include.lazy.batch` | o mesmo, com as linhas de todos os pedidos pedidas juntas | 6,5 | 4,2 | 4,5 | 0,9× |
| `deep.chain` | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 88,5 | 55,9 | 122 | 0,5× |
| `deep.tree.100` | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 37,3 | 22,9 | 27,5 | 0,8× |
| `deep.tree.1k` | 1 000 clientes, a mesma árvore: 130 000 objetos | 311 | 122 | 213 | 0,6× |
| `deep.five` | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 128 | 65,1 | 177 | 0,4× |

- **Ler uma linha pela sua chave** é o único caso em que o Diesel é claramente mais rápido.
- **O ganho é do PostgreSQL**: nos outros motores `execute_as` funciona, mas passa por um `Value` por linha, como
  `execute`.
- **O Diesel gasta menos CPU e memória em quase tudo**: o λORM responde antes porque reparte o trabalho entre as
  threads.

### `execute` {#library-execute}

Com `execute`, no mesmo teste que as outras tabelas, mas em outra execução: λORM e Diesel dentro do mesmo programa,
com o mesmo pool de 10 conexões. Em milissegundos, **menos é melhor**.

| Consulta | O que lê | λORM | Diesel | λORM / Diesel |
| --- | --- | ---: | ---: | ---: |
| `read.find` | 500 pedidos pela sua chave, uma chamada cada um | 11,0 | 9,6 | 1,1× |
| `read.rows.1k` | 1 000 linhas com suas 16 colunas | 2,2 | 1,5 | 1,5× |
| `read.rows.10k` | 10 000 linhas com suas 16 colunas | 14,1 | 13,7 | 1,0× |
| `read.rows.100k` | 100 000 linhas com suas 16 colunas | 148 | 152 | 1,0× |
| `read.columns.100k` | 100 000 linhas com 3 colunas | 36,2 | 42,5 | 0,9× |
| `read.stream.1m` | 1 000 000 de linhas com suas 16 colunas, por lotes | 1 510 | 946 | 1,6× |
| `group.pricing` | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 265 | 1 288 | 1,0× |
| `group.join` | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 306 | 2 275 | 1,0× |
| `group.many` | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 437 | 445 | 1,0× |
| `join.detail` | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 79,0 | 80,8 | 1,0× |
| `join.filter` | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 66,2 | 65,1 | 1,0× |
| `join.top` | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 205 | 204 | 1,0× |
| `include.one` | 10 000 pedidos com seu cliente | 31,5 | 24,8 | 1,3× |
| `include.many` | 10 000 pedidos com suas 40 000 linhas | 89,9 | 78,2 | 1,1× |
| `include.lazy` | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 5,7 | 13,3 | 0,4× |
| `include.lazy.batch` | o mesmo, com as linhas de todos os pedidos pedidas juntas | 7,0 | 5,3 | 1,3× |
| `deep.chain` | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 86,8 | 126 | 0,7× |
| `deep.tree.100` | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 31,7 | 22,8 | 1,4× |
| `deep.tree.1k` | 1 000 clientes, a mesma árvore: 130 000 objetos | 304 | 225 | 1,4× |
| `deep.five` | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 127 | 184 | 0,7× |

Chamadas por segundo de uma [mistura de 5 consultas pequenas](#queries-mix): **mais é melhor**.

| Chamadas ao mesmo tempo | λORM | Diesel |
| ---: | ---: | ---: |
| 1 | 3 219 | 2 340 |
| 8 | 7 726 | 5 440 |
| 32 | 7 662 | 5 289 |
| 128 | 7 535 | 5 215 |

- **Com `execute`, o λORM demora mais ou menos o mesmo que o Diesel**, exceto nas leituras de poucas linhas (até 1,5
  vezes), no milhão por lotes (1,6 vezes) e nas árvores de listas (1,4 vezes).
- **As cadeias de relações para um são mais rápidas com λORM** (0,7 vezes em `deep.chain` e `deep.five`): lê cada
  cliente, nação ou peça uma vez, e um `JOIN` os traz de novo em cada linha.
- **A partir de 8 chamadas ao mesmo tempo, o λORM responde uns 40 % mais** que o Diesel.
- **O que o gateway custa** está nas chamadas pequenas: `read.find` demora 39,0 ms por ele, e 11,0 sem ele.

## Como cada um lê {#how}

- **Diesel** lê as relações para um com um `JOIN`, e as para muitos com `belonging_to` e `grouped_by`, como em seu
  guia. É síncrono: cada consulta roda em `block_in_place`. Não tem relações lazy.
- **SeaORM** lê `include.one` com um `JOIN` (`find_also_related`), e as relações mais profundas com seus loaders
  (`load_one` e `load_many`). O programa junta os níveis.
- **Os pools não verificam a conexão** antes de cada consulta (`test_on_check_out` e `test_before_acquire`, ativados
  por padrão): seria uma viagem a mais.
- **Os decimais** são `rust_decimal` em Diesel e SeaORM, e `f64` no cliente do λORM.

## As condições {#conditions}

- **Versões**: lambdaorm 0.3.8, Diesel 2.4.1, SeaORM 2.0.4 (Rust 1.99); gateway 9.49.0 com mudanças ainda não
  publicadas; PostgreSQL 17.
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

```rust
let orders: Vec<Order> = client.execute_as("Orders.filter(p => p.orderKey <= last)", &json!({ "last": 40000 }), None).await?;
```

As dos ORMs são as do [programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust/app),
sem o que ele faz com as linhas. Os nomes (`last`, `from`…) são os dados da consulta.

### read.find {#queries-read-find}

500 pedidos pela sua chave, uma chamada cada um.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Diesel:

```rust
orders::table.find(key).select(Order::as_select()).first(db)?;
```

SeaORM:

```rust
order::Entity::find_by_id(key).one(db).await?;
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

Diesel:

```rust
lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000).load(db)?;
```

SeaORM:

```rust
line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000).all(db).await?;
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

Diesel:

```rust
let rows: Vec<(i32, i32, Decimal)> = lineitem::table
    .select((lineitem::order_key, lineitem::line_number, lineitem::extended_price))
    .order((lineitem::order_key, lineitem::line_number)).limit(100000).load(db)?;
```

SeaORM:

```rust
let rows: Vec<(i32, i32, Decimal)> = line_item::Entity::find()
    .order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(100000)
    .select_only().columns([L::OrderKey, L::LineNumber, L::ExtendedPrice])
    .into_tuple().all(db).await?;
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de linhas com suas 16 colunas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Diesel:

```rust
let query = lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000000);
for line in query.load_iter::<LineItem, PgRowByRowLoadingMode>(db)? { /* … */ }
```

SeaORM:

```rust
let mut rows = line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000000).stream(db).await?;
while let Some(line) = rows.try_next().await? { /* … */ }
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

Diesel:

```rust
lineitem::table
    .filter(lineitem::ship_date.le(until))
    .group_by((lineitem::return_flag, lineitem::line_status))
    .select((
        (lineitem::return_flag, lineitem::line_status),
        (
            sum(lineitem::quantity),
            sum(lineitem::extended_price),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)")),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount) * (1 + l_tax)")),
            avg(lineitem::quantity),
            avg(lineitem::extended_price),
            avg(lineitem::discount),
            count_star(),
        ),
    ))
    .order((lineitem::return_flag, lineitem::line_status))
    .load(db)?;
```

SeaORM:

```rust
let net = || Expr::col(L::ExtendedPrice).mul(Expr::val(1).sub(Expr::col(L::Discount)));
line_item::Entity::find()
    .select_only()
    .columns([L::ReturnFlag, L::LineStatus])
    .column_as(L::Quantity.sum(), "sum_qty")
    .column_as(L::ExtendedPrice.sum(), "sum_base")
    .column_as(Func::sum(net()), "sum_disc")
    .column_as(Func::sum(net().mul(Expr::val(1).add(Expr::col(L::Tax)))), "sum_charge")
    .column_as(L::Quantity.avg(), "avg_qty")
    .column_as(L::ExtendedPrice.avg(), "avg_price")
    .column_as(L::Discount.avg(), "avg_disc")
    .column_as(Func::count(Expr::val(1)), "orders")
    .filter(L::ShipDate.lte(until))
    .group_by(L::ReturnFlag).group_by(L::LineStatus)
    .order_by_asc(L::ReturnFlag).order_by_asc(L::LineStatus)
    .into_tuple().all(db).await?;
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

Diesel:

```rust
lineitem::table
    .inner_join(orders::table)
    .inner_join(supplier::table.inner_join(nation::table.inner_join(region::table)))
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(region::name.eq(region))
    .group_by(nation::name)
    .select((nation::name, count_star(), sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"))))
    .order(nation::name)
    .load(db)?;
```

SeaORM:

```rust
// to::<A, B>() is the relation between two entities: <A as Related<B>>::to()
line_item::Entity::find()
    .select_only()
    .column(nation::Column::Name)
    .column_as(Func::count(Expr::val(1)), "lines")
    .column_as(Func::sum(net()), "total")
    .inner_join(order::Entity)
    .inner_join(supplier::Entity)
    .join(JoinType::InnerJoin, to::<supplier::Entity, nation::Entity>())
    .join(JoinType::InnerJoin, to::<nation::Entity, region::Entity>())
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(region::Column::Name.eq(region))
    .group_by(nation::Column::Name).order_by_asc(nation::Column::Name)
    .into_tuple().all(db).await?;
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

Diesel:

```rust
orders::table
    .group_by(orders::cust_key)
    .having(count_star().ge(least))
    .select((orders::cust_key, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::CustKey).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .group_by(O::CustKey).having(Func::count(Expr::val(1)).gte(least))
    .into_tuple().all(db).await?;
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

Diesel:

```rust
lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table)))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .filter(lineitem::order_key.le(last))
    .select((lineitem::order_key, lineitem::line_number, orders::order_date, customer::name, nation::name, part::name, supplier::name,
        lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .columns([L::OrderKey, L::LineNumber]).column(O::OrderDate)
    .column_as(C::Name, "customer").column_as(nation::Column::Name, "nation")
    .column_as(part::Column::Name, "part").column_as(supplier::Column::Name, "supplier")
    .column(L::ExtendedPrice)
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .join(JoinType::InnerJoin, to::<customer::Entity, nation::Entity>())
    .inner_join(part::Entity)
    .inner_join(supplier::Entity)
    .filter(L::OrderKey.lte(last))
    .into_tuple().all(db).await?;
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

Diesel:

```rust
// the same as in join.detail, with
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(customer::mkt_segment.eq(segment).and(part::brand.eq(brand)))
```

SeaORM:

```rust
// the same as in join.detail, with
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(C::MktSegment.eq(segment).and(part::Column::Brand.eq(brand)))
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

Diesel:

```rust
let revenue = || sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"));
lineitem::table
    .inner_join(orders::table.inner_join(customer::table))
    .filter(customer::mkt_segment.eq(segment))
    .filter(orders::order_date.lt(day).and(lineitem::ship_date.gt(day)))
    .group_by((lineitem::order_key, orders::order_date, orders::ship_priority))
    .select((lineitem::order_key, orders::order_date, orders::ship_priority, revenue()))
    .order((revenue().desc(), orders::order_date))
    .limit(10)
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .column(L::OrderKey).columns([O::OrderDate, O::ShipPriority]).column_as(Func::sum(net()), "revenue")
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .filter(C::MktSegment.eq(segment).and(O::OrderDate.lt(day)).and(L::ShipDate.gt(day)))
    .group_by(L::OrderKey).group_by(O::OrderDate).group_by(O::ShipPriority)
    .order_by(Expr::col(Alias::new("revenue")), Sort::Desc).order_by_asc(O::OrderDate)
    .limit(10)
    .into_tuple().all(db).await?;
```

### include.one {#queries-include-one}

10 000 pedidos com seu cliente.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Diesel:

```rust
let rows: Vec<(Order, Customer)> = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.le(last))
    .select((Order::as_select(), Customer::as_select()))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::OrderKey.lte(last)).find_also_related(customer::Entity).all(db).await?;
```

### include.many {#queries-include-many}

10 000 pedidos com suas 40 000 linhas.

Dados: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
let rows: Vec<(Order, Vec<LineItem>)> = orders.into_iter().zip(lines).collect();
```

SeaORM:

```rust
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
let lines = orders.load_many(line_item::Entity, db).await?;
```

### include.lazy {#queries-include-lazy}

500 pedidos, e as linhas de cada um ao usá-las (LAZY).

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
for order in &orders {
    let lines = LineItem::belonging_to(order).select(LineItem::as_select()).load(db)?;
}
```

SeaORM:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
for order in &orders {
    let lines = line_item::Entity::find().filter(L::OrderKey.eq(order.order_key)).all(db).await?;
}
```

### include.lazy.batch {#queries-include-lazy-batch}

O mesmo, com as linhas de todos os pedidos pedidas juntas.

Dados: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// the same as in include.many
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
```

SeaORM:

```rust
// the same as in include.many
let lines = orders.load_many(line_item::Entity, db).await?;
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

Diesel:

```rust
// the nation and the region are there twice: the ones of the supplier are aliases
diesel::alias!(nation as from_nation: FromNation, region as from_region: FromRegion);

lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .inner_join(from_nation.on(from_nation.field(nation::nation_key).eq(supplier::nation_key)))
    .inner_join(from_region.on(from_region.field(region::region_key).eq(from_nation.field(nation::region_key))))
    .filter(lineitem::order_key.le(last))
    .select((
        (lineitem::all_columns, orders::all_columns, customer::all_columns, nation::all_columns, region::all_columns),
        (part::all_columns, supplier::all_columns, from_nation.fields(nation::all_columns), from_region.fields(region::all_columns)),
    ))
    .load(db)?;
```

SeaORM:

```rust
// a statement for each relation. all() takes the rows out of their Option, and the program puts the levels together
let lines = line_item::Entity::find().filter(L::OrderKey.lte(last)).all(db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = all(nations.load_one(region::Entity, db).await?)?;
let parts = all(lines.load_one(part::Entity, db).await?)?;
let suppliers = all(lines.load_one(supplier::Entity, db).await?)?;
let supplier_nations = all(suppliers.load_one(nation::Entity, db).await?)?;
let supplier_regions = all(supplier_nations.load_one(region::Entity, db).await?)?;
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

Diesel:

```rust
let found: Vec<(Customer, (Nation, Region))> = customer::table
    .inner_join(nation::table.inner_join(region::table))
    .filter(customer::cust_key.le(last))
    .select((Customer::as_select(), (Nation::as_select(), Region::as_select())))
    .load(db)?;
let (customers, nations): (Vec<_>, Vec<_>) = found.into_iter().unzip();
let orders = Order::belonging_to(&customers).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders)
    .inner_join(part::table)
    .inner_join(supplier::table)
    .select((LineItem::as_select(), (Part::as_select(), Supplier::as_select())))
    .load::<(LineItem, (Part, Supplier))>(db)?
    .grouped_by(&orders);
let orders = orders.into_iter().zip(lines).collect::<Vec<_>>().grouped_by(&customers);
let rows: Vec<_> = customers.into_iter().zip(nations).zip(orders).collect();
```

SeaORM:

```rust
// the loaders work on a flat list, and the program gives the rows back to their parents
let customers = customer::Entity::find().filter(C::CustKey.lte(last)).all(db).await?;
let orders: Vec<_> = customers.load_many(order::Entity, db).await?.into_iter().flatten().collect();
let lines: Vec<_> = orders.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let suppliers = lines.load_one(supplier::Entity, db).await?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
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

Diesel:

```rust
let suppliers = supplier::table.filter(supplier::supp_key.le(last)).select(Supplier::as_select()).load(db)?;
let lines = LineItem::belonging_to(&suppliers)
    .inner_join(part::table)
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .select((
        LineItem::as_select(),
        (Part::as_select(), Order::as_select(), Customer::as_select(), Nation::as_select(), Region::as_select()),
    ))
    .load::<(LineItem, (Part, Order, Customer, Nation, Region))>(db)?
    .grouped_by(&suppliers);
```

SeaORM:

```rust
let suppliers = supplier::Entity::find().filter(supplier::Column::SuppKey.lte(last)).all(db).await?;
let lines: Vec<_> = suppliers.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### As consultas da concorrência {#queries-mix}

Cada thread ou tarefa do programa executa estas cinco, uma depois da outra, com outra chave a cada vez.

#### Pedido com seu cliente e suas linhas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Diesel:

```rust
let (order, customer) = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.eq(key))
    .select((Order::as_select(), Customer::as_select()))
    .first(db)?;
let lines = LineItem::belonging_to(&order).select(LineItem::as_select()).load(db)?;
```

SeaORM:

```rust
let order = order::Entity::find_by_id(key).find_also_related(customer::Entity).one(db).await?;
let lines = line_item::Entity::find().filter(L::OrderKey.eq(key)).all(db).await?;
```

#### Últimos 20 pedidos de um cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .order((orders::order_date.desc(), orders::order_key))
    .limit(20)
    .select(Order::as_select())
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::CustKey.eq(key)).order_by_desc(O::OrderDate).order_by_asc(O::OrderKey).limit(20).all(db).await?;
```

#### Totais de um cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .group_by(orders::order_status)
    .select((orders::order_status, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::OrderStatus).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .filter(O::CustKey.eq(key)).group_by(O::OrderStatus)
    .into_tuple().all(db).await?;
```

#### Linhas de um pedido com o nome de sua peça

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Diesel:

```rust
lineitem::table
    .inner_join(part::table)
    .filter(lineitem::order_key.eq(key))
    .select((lineitem::line_number, part::name, lineitem::quantity, lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only().column(L::LineNumber).column(part::Column::Name).columns([L::Quantity, L::ExtendedPrice])
    .inner_join(part::Entity)
    .filter(L::OrderKey.eq(key))
    .into_tuple().all(db).await?;
```

#### A árvore inteira de um cliente, 4 níveis

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
// the same as in deep.tree, with
    .filter(customer::cust_key.eq(key))
```

SeaORM:

```rust
// the same as in deep.tree, with
    .filter(C::CustKey.eq(key))
```

## Executá-la {#run}

O teste está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust), e
precisa de Docker e Linux:

```sh
cd test/comparison/rust
./start --wait                 # tudo, de 12 a 19 minutos
./start --only deep --wait     # só algumas consultas
```
