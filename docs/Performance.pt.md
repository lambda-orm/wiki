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

### Java: o cliente, JPA e Hibernate {#jpa-and-hibernate}

Três formas de ler o mesmo PostgreSQL a partir de Java, com as mesmas consultas: λORM com o seu
[cliente](clients/java/index.md) comum, λORM com o seu [provedor de JPA](clients/java/Jpa.md), os dois por HTTP pelo Data
Gateway, e o Hibernate direto no banco. TPC-H com scale factor 1, em milissegundos, a mediana depois de aquecer: menos é
melhor.

| Consulta | O que lê | Cliente | Provedor JPA | Hibernate | Cliente / Hibernate | JPA / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Leituras** |  |  |  |  |  |  |
| `read.find` | 500 pedidos pela sua chave, uma chamada cada um | 115 | 126 | 10,9 | 10,6× | 11,6× |
| `read.rows.1k` | 1 000 linhas com suas 16 colunas | 8,6 | 15,7 | 3,3 | 2,6× | 4,8× |
| `read.rows.10k` | 10 000 linhas com suas 16 colunas | 79,2 | 131 | 31,7 | 2,5× | 4,1× |
| **Consultas pesadas** |  |  |  |  |  |  |
| `read.rows.100k` | 100 000 linhas com suas 16 colunas | 718 | 1 592 | 498 | 1,4× | 3,2× |
| `read.columns.100k` | 100 000 linhas com 3 colunas | 117 | 143 | 30,3 | 3,9× | 4,7× |
| `read.stream.1m` | 1 000 000 de linhas com suas 16 colunas, por lotes | 3 671 | 12 886 | 3 271 | 1,1× | 3,9× |
| **Agrupamentos** |  |  |  |  |  |  |
| `group.pricing` | Q1 do TPC-H: os totais de quase todas as linhas, em 4 grupos | 1 291 | 1 322 | 1 288 | 1,0× | 1,0× |
| `group.join` | as vendas de um ano por nação do fornecedor: 5 tabelas, 5 grupos | 2 244 | 2 246 | 2 230 | 1,0× | 1,0× |
| `group.many` | os totais dos clientes com 10 pedidos ou mais: 77 000 grupos | 487 | 522 | 433 | 1,1× | 1,2× |
| **Joins** |  |  |  |  |  |  |
| `join.detail` | 20 000 linhas com colunas de 6 tabelas, em linhas planas | 138 | 140 | 77,5 | 1,8× | 1,8× |
| `join.filter` | as linhas de um mês, um segmento e uma marca: filtros em outras tabelas | 76,8 | 76,9 | 63,3 | 1,2× | 1,2× |
| `join.top` | Q3 do TPC-H: os 10 pedidos não enviados de maior receita | 200 | 211 | 201 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| `include.one` | 10 000 pedidos com seu cliente | 76,3 | 129 | 37,2 | 2,1× | 3,5× |
| `include.many` | 10 000 pedidos com suas 40 000 linhas | 386 | 622 | 218 | 1,8× | 2,8× |
| `include.lazy` | 500 pedidos, e as linhas de cada um ao usá-las (LAZY) | 20,7 | 49,9 | 18,9 | 1,1× | 2,6× |
| `include.lazy.batch` | o mesmo, e o Hibernate com `default_batch_fetch_size` = 50 | 19,6 | 51,1 | 8,7 | 2,3× | 5,9× |
| **Includes de muitos níveis** |  |  |  |  |  |  |
| `deep.chain` | 10 000 linhas com pedido, cliente, peça e fornecedor, até as regiões: 4 níveis | 253 | 353 | 94,6 | 2,7× | 3,7× |
| `deep.tree.100` | 100 clientes com seus pedidos, linhas, peças e fornecedores: 4 níveis, 13 000 objetos | 72,7 | 118 | 40,4 | 1,8× | 2,9× |
| `deep.tree.1k` | 1 000 clientes, a mesma árvore: 130 000 objetos | 620 | 1 337 | 379 | 1,6× | 3,5× |
| `deep.five` | 20 fornecedores com suas 12 000 linhas, a peça, o pedido, seu cliente, nação e região: 5 níveis | 264 | 420 | 156 | 1,7× | 2,7× |

Muitas chamadas ao mesmo tempo: uma mistura de 5 consultas pequenas a partir de várias threads de um programa. **Chamadas
por segundo: mais é melhor.**

| Threads | Cliente | Provedor JPA | Hibernate | Cliente: p50 / p95 | JPA: p50 / p95 | Hibernate: p50 / p95 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 071 | 800 | 4 322 | 0,6 / 2,9 ms | 0,7 / 4,1 ms | 0,1 / 1,0 ms |
| 8 | 4 212 | 2 066 | 10 487 | 0,9 / 5,4 ms | 1,3 / 11,1 ms | 0,2 / 2,3 ms |
| 32 | 3 598 | 1 796 | 8 668 | 5,4 / 41,3 ms | 11,1 / 58,5 ms | 1,3 / 9,6 ms |
| 128 | 3 547 | 1 854 | 8 528 | 25,8 / 83,9 ms | 79,6 / 164,8 ms | 1,8 / 76,2 ms |

O que mostra:

- **O Hibernate é o mais rápido em quase tudo**: não tem um gateway no meio e mapeia as linhas no processo. Com λORM, além
  disso, elas viajam como JSON até o programa.
- **Quando o banco faz o trabalho, os três demoram o mesmo**: os agrupamentos e `join.top`, de 1,0 a 1,2 vezes.
- **O cliente comum** demora de 1,4 a 2,7 vezes o que o Hibernate nos includes e nas leituras de 10 000 e 100 000 linhas
  completas (1,1 em `include.lazy`), e 1,1 vezes em streaming.
- **Uma requisição custa mais que uma sentença**: 0,23 ms por leitura pela chave contra 0,02 ms, 11 vezes. Uma consulta que
  traz as 500 linhas paga isso uma só vez. O WebSocket o reduz: em uma medição anterior com JPA (2026-12-12) baixou à metade o tempo de 500 `find`.
- **JPA leva até 2,6 vezes o tempo do cliente** quando lê entidades, e 1,2 no máximo com `SELECT NEW`, joins e agrupamentos.
  Não lê em streaming: a resposta está completa antes da primeira linha (3,2 GB de memória para um milhão, contra 344 MB do
  cliente).
- **As viagens**: com as linhas `LAZY` de 500 pedidos, o Hibernate envia 504 sentenças por padrão, JPA 12 requisições e o
  cliente uma. Aqui, em uma máquina, uma sentença quase não espera; com uma rede até o banco cada uma é uma viagem.
- **Concorrência**: o Hibernate responde de 2,4 a 2,5 vezes as chamadas do cliente a partir de 8 threads. O limite ali é o
  programa, que usa suas 2 CPUs nos três; o gateway não chega a 2 das suas 4.

As condições: gateway 9.44.0, cliente Java 0.11.0, provedor de JPA 0.4.0 (`lambdaorm.gateway.lazyToOne=true`), Hibernate
7.4.18, Java 21, PostgreSQL 17. O programa tem 2 CPUs e 4 GB, o gateway e o banco 4 CPUs e 4 GB cada um, em seus próprios
núcleos, e 10 conexões ao banco nos dois casos. Cada resultado é verificado contra o DuckDB. Os tempos variam entre
execuções: diferenças de menos de 20 % não dizem nada. As consultas, a memória, a CPU e como executá-lo estão no
[lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java).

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

A comparação de Java está em [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java): `./start --wait` em `test/comparison/java`.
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
