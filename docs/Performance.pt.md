# Desempenho {#performance}

O λORM e o Data Gateway são escritos em **Rust**: um binário, em todos os núcleos, sem coletor de lixo. Foram feitos
para custar pouco acima do driver de cada banco de dados: uma consulta é compilada uma vez, o banco de dados faz todo o
trabalho que pode, as relações são lidas com uma consulta por nível, nunca uma por linha, e uma leitura grande vai em
streaming com a memória de um lote. Esta página explica o que o torna rápido, mostra o que foi medido e como medir
você mesmo, e como ajustá-lo.

## O que o torna rápido {#what-makes-it-fast}

### Uma consulta é compilada uma vez {#compiled-once}

Uma consulta é analisada, verificada contra o domínio e transformada nas sentenças de cada fonte uma vez. A consulta
compilada é guardada em um cache com a chave do seu texto, do seu stage, da sua view e da versão das funções, então a
próxima execução só vincula os seus valores. O cache guarda no máximo 1 000 consultas compiladas: um cliente que
escreve os seus valores como literais não consegue fazê-lo crescer sem fim.

- Os valores sempre viajam como **parâmetros**, nunca dentro da sentença: `Customers.filter(p => p.id == id)` é uma
  consulta compilada para cada `id` e cada chamador. O [contexto](schema/Context.md) de quem executa a consulta também
  é um parâmetro, então um filtro de linhas por tenant não multiplica as compilações.
- No PostgreSQL cada sentença é preparada uma vez por conexão e depois só os seus valores são enviados: o banco não a
  analisa nem a planeja de novo. `preparedStatements: false` na conexão desliga isso.

Escreva os valores como variáveis (`p.id == id` com `{ "id": 10 }`), não como literais (`p.id == 10`), para que cada
execução acerte o cache.

### O banco de dados faz o trabalho {#the-database-does-the-work}

Filtros, joins, agrupamentos, agregados, ordenações e páginas vão no SQL de cada motor, ou no pipeline de agregação do
MongoDB: o λORM não traz linhas para filtrá-las ou ordená-las em memória. Só uma consulta que ordena ou agrupa por
campos de [outra fonte](queries/CrossSource.md) é resolvida em parte em memória, e então traz no máximo
`infrastructure.crossSource.maxRows` linhas (10 000 por padrão). [`plan`](queries/Metadata.md) mostra a sentença de
cada fonte, sem executar a consulta.

### Uma consulta por relação, nunca uma por linha {#one-query-per-relation}

Um [include](queries/Include.md) lê as chaves do nível de cima em uma sentença (um `IN`, ou `= ANY($1)` no
PostgreSQL): uma página de 10 000 pedidos com o seu cliente e as suas linhas são três sentenças, não 20 001 (o
problema "N+1"). Muitas chaves são divididas em blocos (no máximo 999 no Oracle, 7 000 nos outros). As linhas de cada
nível são colocadas sob os seus pais com um índice pelas chaves do pai, em tempo linear.

Cada nível remove os campos que usou para juntar enquanto as suas linhas ainda têm um só dono: uma peça ou um
fornecedor compartilhado por milhares de linhas nunca é copiado para remover um campo.

Um include de um (a peça de uma linha, o cliente de um pedido) lê cada chave uma vez por consulta: os filhos que já leu
ficam em memória durante essa leitura, então uma peça compartilhada por milhares de linhas entre pedaços, lotes de um
stream ou níveis é lida e decodificada uma vez. O cache vive o mesmo que a leitura e guarda no máximo `includeCacheSize`
filhos (200 000 por padrão, `0` o desliga); quando está cheio deixa de guardar e a leitura segue como sem ele. No lab
TPC-H, uma página de 50 000 clientes com sua nação e seus pedidos, cada um com suas linhas e sua peça, caiu de 14,9 s
para 9,2 s com a mesma resposta byte a byte.

### As leituras de um nível em paralelo {#parallel-reads}

Fora de uma transação, os blocos de ids de um nível rodam na conexão da consulta e em até mais duas que o pool tenha
livres naquele momento, a partir de 1 000 linhas pai (PostgreSQL). O λORM nunca espera uma conexão para isso, e sempre
deixa uma livre, então um pool cheio não trava. No PostgreSQL, uma leitura de 2 000 linhas ou mais é decodificada em
outra thread, então as leituras de um nível usam outros núcleos. Em uma transação, tudo roda na sua conexão.

### Pools de conexões {#pools}

Uma fonte tem um pool de conexões: sem handshake TCP, login nem início de sessão por consulta. Uma transação mantém a
sua conexão até o commit ou o rollback.

| Motor | Pool | Tamanho padrão |
| --- | --- | --- |
| PostgreSQL | um pool por fonte; `connectionTimeoutMillis` (10 s) para conectar | `max: 10` |
| MySQL, MariaDB | um pool por fonte | `connectionLimit: 10` |
| SQL Server | um pool por fonte | `max: 10` |
| Oracle | um pool de sessões por fonte | 10 |
| MongoDB | um cliente por fonte, com o pool do driver | o do driver |
| SQLite | um arquivo do workspace | — |

Veja [Conexões e pools](schema/Engines.md#connections-and-pools) para as opções de cada motor.

### Escritas em massa {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) compila os valores padrão, as restrições e as verificações da view uma vez e os
avalia em cada linha, e envia as linhas em poucas sentenças, sempre como parâmetros:

| Motor | Como as linhas viajam |
| --- | --- |
| PostgreSQL | `COPY … FROM STDIN BINARY` quando nenhum id gerado precisa voltar; senão, `INSERT … SELECT * FROM unnest($1::type[], …)`: um parâmetro por coluna, o array dos seus valores |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: as linhas como um único parâmetro JSON; com uma identidade, cada linha recebe o seu id |
| MySQL, MariaDB, Oracle, SQLite | um `VALUES` de muitas linhas por bloco |
| MongoDB | `insertMany` |

Com uma coluna de ponto, de vetor ou de array, PostgreSQL e SQL Server usam `VALUES` como os outros motores.

### Memória limitada por design {#memory-bounded-by-design}

- **`maxRows`.** Uma leitura sem página pede ao banco no máximo `maxRows + 1` linhas, e mais de `maxRows` é um erro,
  lançado antes de montar as linhas e nunca um corte silencioso. O gateway usa o `maxRows` do papel de quem chama
  ([Segurança](data-gateway/Security.md#roles)), então nenhum cliente pode pedir uma tabela inteira por engano.
- **Streaming.** Uma leitura em streaming (NDJSON por REST, `query.stream` por WebSocket, os streams dos clientes) dá
  as suas linhas em lotes (1 000 por padrão, `batchSize` até 10 000). No PostgreSQL ela lê com um cursor do banco: a
  memória é a de um lote, e o primeiro lote chega antes de o resto ser lido; os includes de cada lote rodam na conexão
  do cursor. Nos outros motores a leitura é trazida inteira antes do primeiro lote.
- **Das linhas à resposta.** O gateway escreve as linhas de uma leitura direto dos valores do λORM para os bytes do
  JSON, sem uma árvore intermediária; em streaming ele serializa cada lote em uma tarefa própria enquanto o λORM lê o
  próximo.
- **O alocador.** O gateway usa mimalloc, que libera um resultado grande mais rápido que o alocador do sistema.

Veja [Leituras grandes](queries/Select.md#large-reads).

### Muitas requisições ao mesmo tempo {#concurrency}

Cada esquema roda em um processo, sobre um runtime assíncrono em todos os núcleos: uma leitura grande ocupa uma thread
enquanto as consultas pequenas de outros chamadores seguem em outras. Uma leitura pela sua chave é uma viagem ao banco
mais o trabalho do gateway.

## Medições {#measurements}

Os números vêm de labs que qualquer um pode rodar. Foram medidos em uma máquina (um Intel i7-14700HX, 28 threads, os
bancos em Docker no mesmo host): mostram ordens de grandeza, não o que cada banco dá em produção.

### TPC-H: includes aninhados {#tpc-h}

O λORM sobre o banco TPC-H do [lab TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch) com scale
factor 1 (PostgreSQL, um pool de 10). A melhor de 7 rodadas depois de aquecer:

| Consulta | Linhas | Tempo |
| --- | --- | --- |
| `Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 1000)` | 1 000 clientes, 274 242 lidas | 408–414 ms |
| `LineItems.include(r => r.part.include(s => s.partSupps)).page(1, 40000)` | 40 000 | 307–320 ms |
| `Orders.include(q => q.lineItems).page(1, 10000)` | 10 000 | 85–91 ms |
| `PartSupps.page(1, 150000)` | 150 000 | 116 ms |
| `LineItems.page(1, 40000)` | 40 000 | 74–75 ms |

A primeira consulta com `.page(1, 10000)`, 10 000 clientes com os seus pedidos, linhas, peças e fornecedores (2,7
milhões de linhas lidas, 690 MB de NDJSON), leva **5,3 s** pelo Data Gateway, de ponta a ponta, em streaming.

### Os clientes e os ORMs de cada linguagem {#clients-and-orms}

As mesmas consultas no mesmo PostgreSQL, com o cliente do λORM de cada linguagem, pelo Data Gateway, e com os ORMs que
um programa usaria em seu lugar, direto no banco de dados. A página de cada linguagem tem seus resultados consulta por
consulta e como cada uma é escrita.

| Variante | O que é | O caminho de uma consulta |
| --- | --- | --- |
| λORM | o cliente do λORM para a linguagem: envia a consulta, um texto, e lê a resposta nos objetos do programa | programa → HTTP → Data Gateway → PostgreSQL |
| JPA do λORM (Java) | o provedor de JPA do λORM: entidades e JPQL, como com o Hibernate, pelo gateway | programa → HTTP → Data Gateway → PostgreSQL |
| λORM como biblioteca (Rust) | o motor do λORM dentro de um programa Rust, como mais um ORM: as mesmas consultas, sem o gateway | programa → PostgreSQL |
| ORM | o ORM que um programa dessa linguagem usaria em seu lugar | programa → PostgreSQL |

Os dados são os do [TPC-H](https://www.tpc.org/tpch/), o modelo de um atacadista: os clientes fazem pedidos, cada
pedido tem umas 4 linhas, e cada linha é de uma peça e de um fornecedor. Os clientes e os fornecedores são de uma
nação, e a nação de uma região.

| Tipo de consulta | O que é | O que mostra |
| --- | --- | --- |
| Leituras | uma chamada por linha, ou poucas linhas | o que custa cada chamada: aqui é onde mais pesa a passagem pelo gateway |
| Consultas pesadas | 100 000 linhas, e 1 000 000 por lotes | quão rápido as linhas são decodificadas e viram objetos |
| Agrupamentos | totais: o banco faz o trabalho | que a sentença é tão boa quanto a do ORM |
| Joins | linhas planas com colunas de várias tabelas | relatórios e listagens: colunas das entidades relacionadas, sem seus objetos |
| Includes | entidades com uma relação | como os filhos são lidos: em uma consulta, em poucas, ou em uma por pai |
| Includes de muitos níveis | entidades com relações de 4 e 5 níveis | um documento inteiro, como uma tela ou uma API precisa |

Medido em 2026-12-29 com versões do gateway e dos clientes que **ainda não foram publicadas**: com as publicadas os
tempos são outros.

Quantas vezes o tempo do ORM o λORM leva: **menos de 1 é que o λORM é mais rápido**. Na última coluna, quantas vezes
suas chamadas por segundo: ali **mais é melhor**.

| Linguagem | Qual | Leituras | Consultas pesadas | Agrupamentos | Joins | Includes | Includes de muitos níveis | Chamadas por segundo, 32 ao mesmo tempo |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM / Hibernate | 1,6× | 0,6× | 1,0× | 1,1× | 0,8× | 0,8× | 1,3× |
| [Java](clients/java/Comparison.md) | JPA do λORM / Hibernate | 1,5× | 0,6× | 1,0× | 1,1× | 0,8× | 0,8× | 1,3× |
| [Node.js](clients/node/Comparison.md) | λORM / Prisma | 1,2× | 0,8× | 1,0× | 0,9× | 0,6× | 0,8× | 2,2× |
| [Node.js](clients/node/Comparison.md) | λORM / TypeORM | 1,1× | 0,8× | 1,0× | 1,1× | 0,6× | 0,7× | 2,8× |
| [Python](clients/python/Comparison.md) | λORM / SQLAlchemy | 0,9× | 0,8× | 1,0× | 1,2× | 0,5× | 0,7× | 3,2× |
| [C#](clients/csharp/Comparison.md) | λORM / EF Core | 1,4× | 1,1× | 1,0× | 1,1× | 0,5× | 0,5× | 3,4× |
| [Go](clients/go/Comparison.md) | λORM / GORM | 1,2× | 0,4× | 1,0× | 1,0× | 0,7× | 0,7× | 2,0× |
| [Rust](clients/rust/Comparison.md) | λORM / Diesel | 2,2× | 1,0× | 1,0× | 1,1× | 1,4× | 1,4× | 2,2× |
| [Rust](clients/rust/Comparison.md) | λORM / SeaORM | 1,7× | 0,8× | 1,0× | 1,1× | 0,8× | 1,4× | 1,4× |
| [Rust, sem o gateway](clients/rust/Comparison.md#library) | λORM `execute` / Diesel | 1,2× | 1,1× | 1,0× | 1,0× | 1,0× | 1,0× | 1,4× |
| [Rust, sem o gateway](clients/rust/Comparison.md#library) | λORM `execute_as` / Diesel | 0,9× | 0,7× | — | — | 0,6× | 0,5× | — |

As duas últimas linhas são o λORM **direto como ORM de Rust**, sem o gateway: `execute`, que dá um valor por linha, e
`execute_as`, novo, que lê direto nos structs. `execute_as` foi medido em 14 das 20 consultas, sem os agrupamentos, os
joins nem a concorrência.

- **Os includes são o melhor do λORM**: uma só requisição traz a árvore inteira. É mais rápido que o ORM em todas as
  linguagens, exceto contra o Diesel, e contra o SeaORM nos de muitos níveis.
- **Ler uma linha em cada chamada é seu ponto fraco** (`read.find`), contra os ORMs mais rápidos: Hibernate, GORM,
  Diesel e SeaORM. É o preço do HTTP e do gateway. Uma consulta que traz todas as linhas o paga uma só vez.
- **Quando o banco faz o trabalho, todos demoram mais ou menos o mesmo**: os agrupamentos, e a maioria dos joins.
- **Com 32 chamadas ao mesmo tempo o λORM responde mais** que todos os ORMs.
- **Pelo gateway, em Rust o Diesel é mais rápido**. [Sem o gateway](clients/rust/Comparison.md#library), o λORM como
  biblioteca, com `execute_as`, o iguala ou o supera em quase tudo.

Os tempos do Node.js são de uma execução anterior do mesmo dia, com o cliente publicado: são menos comparáveis com as
outras linguagens.

### O que as melhorias deram {#improvements}

Quantas vezes o tempo de uma execução anterior do mesmo dia, sem as últimas melhorias do gateway e dos clientes, cada
um leva: **menos de 1 é que agora é mais rápido**. Na última coluna, quantas vezes as chamadas por segundo: ali **mais
é melhor**. Os ORMs não mudaram: o que ganham é da máquina, que antes estava mais ocupada. **Só o que o λORM ganha
acima do seu ORM é das melhorias.**

| Linguagem | Qual | Leituras | Consultas pesadas | Includes | Includes de muitos níveis | Chamadas por segundo, 32 ao mesmo tempo |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM | 0,7× | 0,7× | 1,0× | 1,0× | 1,0× |
| [Java](clients/java/Comparison.md) | Hibernate | 0,9× | 0,9× | 0,9× | 1,0× | 1,0× |
| [Python](clients/python/Comparison.md) | λORM | 0,5× | 0,7× | 0,7× | 0,7× | 1,6× |
| [Python](clients/python/Comparison.md) | SQLAlchemy | 0,6× | 0,8× | 0,7× | 0,6× | 1,1× |
| [C#](clients/csharp/Comparison.md) | λORM | 0,5× | 0,3× | 0,4× | 0,4× | 1,6× |
| [C#](clients/csharp/Comparison.md) | EF Core | 0,9× | 0,8× | 0,7× | 0,8× | 1,2× |
| [Go](clients/go/Comparison.md) | λORM | 0,5× | 0,2× | 0,4× | 0,4× | 2,2× |
| [Go](clients/go/Comparison.md) | GORM | 1,0× | 1,0× | 1,0× | 1,0× | 1,0× |
| [Rust](clients/rust/Comparison.md) | λORM | 0,6× | 0,4× | 0,6× | 0,7× | 1,2× |
| [Rust](clients/rust/Comparison.md) | Diesel | 0,9× | 1,0× | 1,0× | 1,0× | 1,0× |

- **Go e C# são os que mais ganham**, e depois Rust: as leituras grandes demoram de 0,2 a 0,4 vezes o de antes, e os
  ORMs quase o mesmo.
- **Em Python as leituras de muitas linhas não ganham nada claro**: o SQLAlchemy melhorou igual. O que melhora é
  `read.find`, de 263 ms para 75,7 (SQLAlchemy, de 183 para 145), e as chamadas por segundo.
- **Java já tinha suas melhorias na execução anterior**. Das versões publicadas até agora, ver
  [sua página](clients/java/Comparison.md#before-and-now).
- **A memória** para ler 100 000 linhas passa de 1 060 MB para 144 em C#, de 626 para 144 em Rust, e de 182 para 130
  em Go.
- **Node.js** não está na tabela: seu cliente ainda não foi medido de novo.

### Os clientes lado a lado {#clients-side-by-side}

λORM com o cliente de cada linguagem, em milissegundos: **menos é melhor**. O banco de dados e o gateway fazem o mesmo
trabalho para todos: a diferença está no cliente e em sua linguagem.

| Consulta | O que lê | [Java](clients/java/Comparison.md) | [Node.js](clients/node/Comparison.md) | [Python](clients/python/Comparison.md) | [C#](clients/csharp/Comparison.md) | [Go](clients/go/Comparison.md) | [Rust](clients/rust/Comparison.md) | [Rust, sem o gateway](clients/rust/Comparison.md#library) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 pedidos pela sua chave, uma chamada cada um | 38,3 | 99,9 | 75,7 | 41,8 | 49,2 | 39,0 | 11,0 |
| `read.rows.1k` | 1 000 linhas com suas 16 colunas | 4,7 | 4,7 | 6,8 | 2,9 | 3,3 | 3,4 | 2,2 |
| `read.rows.10k` | 10 000 linhas com suas 16 colunas | 25,3 | 35,8 | 58,6 | 14,7 | 14,3 | 17,8 | 14,1 |
| `read.rows.100k` | 100 000 linhas com suas 16 colunas | 218 | 419 | 592 | 103 | 109 | 171 | 148 |
| `read.columns.100k` | 100 000 linhas com 3 colunas | 28,4 | 82,4 | 118 | 39,0 | 29,7 | 31,0 | 36,2 |
| `read.stream.1m` | 1 000 000 de linhas com suas 16 colunas, por lotes | 2 228 | 2 674 | 5 644 | 1 267 | 1 290 | 1 263 | 1 510 |
| `group.pricing` | Q1 do TPC-H: 10 totais de 5 900 000 linhas, em 4 grupos | 1 252 | 1 492 | 1 268 | 1 287 | 1 255 | 1 271 | 1 265 |
| `group.join` | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 289 | 2 385 | 2 276 | 2 310 | 2 276 | 2 258 | 2 306 |
| `group.many` | os totais dos clientes com 10 pedidos ou mais: uns 77 000 grupos | 434 | 482 | 504 | 435 | 442 | 433 | 437 |
| `join.detail` | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 85,5 | 119 | 132 | 81,6 | 80,0 | 88,1 | 79,0 |
| `join.filter` | as linhas de um mês, um segmento e uma marca: os filtros são de outras tabelas | 76,5 | 77,7 | 75,1 | 72,1 | 71,6 | 70,3 | 66,2 |
| `join.top` | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 197 | 208 | 200 | 192 | 202 | 203 | 205 |
| `include.one` | 10 000 pedidos com seu cliente | 39,3 | 51,5 | 81,1 | 35,4 | 70,9 | 77,7 | 31,5 |
| `include.many` | 10 000 pedidos com suas 40 000 linhas | 144 | 168 | 326 | 92,5 | 74,1 | 108 | 89,9 |
| `include.lazy` | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 9,1 | 11,5 | 17,5 | 7,7 | 6,5 | 7,3 | 5,7 |
| `include.lazy.batch` | o mesmo, com as linhas de todos os pedidos pedidas juntas | 12,3 | 11,6 | 16,1 | 5,9 | 6,3 | 7,1 | 7,0 |
| `deep.chain` | 10 000 linhas com seu pedido, cliente, peça e fornecedor, até as regiões: 4 níveis para um | 98,9 | 165 | 339 | 97,3 | 76,3 | 131 | 86,8 |
| `deep.tree.100` | 100 clientes com sua nação, região, pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 38,9 | 48,6 | 75,3 | 32,7 | 32,9 | 77,7 | 31,7 |
| `deep.tree.1k` | 1 000 clientes, a mesma árvore: 130 000 objetos | 284 | 480 | 774 | 280 | 237 | 287 | 304 |
| `deep.five` | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 127 | 182 | 320 | 113 | 126 | 161 | 127 |

Chamadas por segundo de uma mistura de 5 consultas pequenas, com 32 ao mesmo tempo a partir de um programa: **mais é
melhor**.

| Linguagem | λORM | ORM |
| --- | ---: | --- |
| [Java](clients/java/Comparison.md) | 11 025 | Hibernate 8 421 |
| [Node.js](clients/node/Comparison.md) | 5 550 | Prisma 2 545 · TypeORM 1 993 |
| [Python](clients/python/Comparison.md) | 2 683 | SQLAlchemy 842 |
| [C#](clients/csharp/Comparison.md) | 11 292 | EF Core 3 301 |
| [Go](clients/go/Comparison.md) | 11 218 | GORM 5 687 |
| [Rust](clients/rust/Comparison.md) | 11 646 | Diesel 5 256 · SeaORM 8 333 |
| [Rust, sem o gateway](clients/rust/Comparison.md#library) | 7 662 | Diesel 5 289 |

As condições, as mesmas em todos, estão na página de cada linguagem, como
[Java](clients/java/Comparison.md#conditions). Cada resultado é verificado contra o DuckDB. É uma execução em uma
máquina: diferenças de menos de 20 % não dizem nada.

## Meça você mesmo {#measure-it-yourself}

O lab TPC-H está no [repositório do Data Gateway](https://github.com/lambda-orm/data-gateway), em `lab/tpch`, e
precisa de Docker e Node.js (`pnpm install` na raiz do repositório):

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 1    # PostgreSQL 17 on 127.0.0.1:55440 and TPC-H at scale factor 1
# the gateway, on the configuration of the lab (http on 19894)
docker run --rm --network host -v "$PWD/../..:/repo" \
  -e DATA_GATEWAY_CONFIG_PATH=/repo/lab/tpch/data-gateway.config.yaml -e TPCH_SF=1 \
  -e DATA_GATEWAY_HTTP_PORT=19894 -e DATA_GATEWAY_MCP_HTTP_PORT=19895 \
  -e DATA_GATEWAY_MANAGEMENT_PORT=19896 -e DATA_GATEWAY_WEBSOCKET_PORT=19897 \
  flaviorita/data-gateway:9.7.0
```

e, de outro terminal, a consulta em streaming:

```bash
time curl -s -X POST http://127.0.0.1:19894/tpch/execute -o /dev/null \
  -H 'Content-Type: application/json' -H 'Accept: application/x-ndjson' \
  -d '{"query": "Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 10000)"}'
```

`setup:tpch -- --sf 10` carrega o scale factor 10 (15 milhões de pedidos, 60 milhões de linhas; ~10 minutos,
~25 GB).

A comparação de cada linguagem está em
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): `./start --wait` na
pasta da linguagem, como `test/comparison/java`.
Veja [Labs](labs/index.md).

## Ajustes {#tuning}

| Opção | Onde | Padrão | O que muda |
| --- | --- | --- | --- |
| `max`, `connectionTimeoutMillis` | a `connection` de uma fonte PostgreSQL | 10, 10 s | o tamanho do pool, quanto um connect pode demorar |
| `preparedStatements` | a `connection` de uma fonte PostgreSQL | `true` | as sentenças preparadas |
| `connectionLimit` | a `connection` de uma fonte MySQL ou MariaDB | 10 | o tamanho do pool |
| `max` | a `connection` de uma fonte SQL Server | 10 | o tamanho do pool |
| `maxRows` | o papel de quem chama, ou as opções de uma consulta | sem limite | o máximo de linhas de uma leitura |
| `batchSize` | as opções de uma leitura em streaming | 1 000 | as linhas de cada lote (até 10 000) |
| `chunkSize` | as opções de uma consulta | depende do motor | as linhas de cada sentença de um bulk insert, os ids de cada sentença de um include |
| `includeCacheSize` | as opções de uma leitura | 200 000 | os filhos dos includes de um guardados em memória durante uma leitura (`0`: desligado) |
| `infrastructure.crossSource.maxRows` | o esquema | 10 000 | o máximo de linhas que uma consulta entre fontes traz para a memória |

Alguns conselhos:

- **Dê ao pool o tamanho que o banco aguenta.** Várias réplicas do gateway têm cada uma os seus pools: a soma deve
  ficar abaixo das conexões do banco.
- **Pagine, limite ou faça streaming das leituras grandes.** Uma página (`.page(1, 100)`) é lida e enviada pelo
  banco; `maxRows` protege contra uma leitura que traria demais; um stream mantém a memória de um lote para uma
  exportação.
- **Use variáveis, não literais.** Cada texto diferente é uma compilação e uma entrada do cache.
- **Use `bulkInsert` para cargas**, não um `insert` por linha.
- **Indexe o que você filtra.** O λORM escreve o filtro como ele é; os índices do esquema (`indexes` de cada entidade)
  são criados por `push`.
- **Olhe o plano.** `plan` mostra as sentenças antes de rodarem. O [trace](queries/Select.md#the-trace-of-an-execution) de uma execução (`options.trace`) mostra quanto tempo cada uma levou, suas linhas e a espera por uma conexão.
- **Prefira WebSocket para muitas chamadas pequenas.** A conexão fica aberta: no lab de JPA, um `find` de cada vez
  custa a metade do que custa por HTTP.

## Limites {#limits}

- **Uma requisição custa mais que uma sentença**: HTTP ou WebSocket, JSON, a autorização. Leia muitas linhas por
  requisição (uma página, um include) em vez de uma de cada vez.
- **Um resultado enorme custa memória**: leia-o em streaming ou por páginas.
- **O streaming com um cursor é do PostgreSQL**: nos outros motores uma leitura em streaming é trazida inteira antes
  do seu primeiro lote, então pagine-a.
- **Uma fonte REST ou gRPC** tem a velocidade da sua API.
