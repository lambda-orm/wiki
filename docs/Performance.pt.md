# Desempenho {#performance}

O λORM foi feito para custar pouco além do driver de cada banco de dados: uma consulta é compilada uma vez, o banco de
dados faz todo o trabalho que pode, as relações são lidas com uma consulta por nível, nunca uma por linha, e o resultado
é construído em uma única passada. Esta página explica o que o torna rápido, mostra o que foi medido e lista as opções
que o alteram.

Os números vêm de dois labs que qualquer pessoa pode executar (veja [Meça você mesmo](#measure-it-yourself)) e são os
do `@lambdaorm/lib` 7.1. São medianas de três execuções em uma máquina (Node 24, os bancos de dados em Docker no mesmo
host): comparam o λORM consigo mesmo, antes e depois de uma mudança, e os mecanismos sob o mesmo λORM. Não são uma
promessa do que cada mecanismo dá em produção.

## Em resumo {#at-a-glance}

| O quê | Medido |
| --- | --- |
| Uma leitura pela sua chave (PostgreSQL, uma de cada vez) | **0,2 ms** p50, ~2.600 consultas por segundo |
| A mesma, 50 de cada vez | ~8.100 consultas por segundo, p99 9 ms, **nenhuma conexão nova** |
| Uma página de 10.000 funcionários com quatro includes (~120.000 linhas, 15 MB de JSON) | **0,55 s** |
| Uma página de 50.000 funcionários com quatro includes (~600.000 linhas, 77 MB) | 2,7 s, 704 MB de heap |
| Inserção em massa de 100.000 linhas (PostgreSQL) | **0,78 s** |
| Inserção em massa de 10.000 linhas (SQL Server) | **0,17 s** |
| As primeiras 1.000 linhas de uma leitura de 10.000 com `executeStream` | **7–14 ms**, a memória de um lote |
| Uma leitura de mais de `maxRows` linhas | um erro em 2–12 ms, antes de as linhas serem construídas |

## O que o torna rápido {#what-makes-it-fast}

### Uma consulta é compilada uma vez {#a-query-is-compiled-once}

Uma consulta (uma lambda ou o seu texto) é analisada, verificada contra o domínio e transformada nas sentenças de cada
fonte uma única vez. A consulta compilada é mantida em um cache cuja chave é o seu texto, o seu stage, a sua view e a
versão das funções, de modo que a próxima execução apenas associa os seus valores: um acerto custa cerca de **1 µs**.

- Os valores sempre viajam como **parâmetros**, nunca dentro da sentença: `Customers.filter(p => p.id == id)` é uma
  única sentença compilada para cada `id` e cada chamador. O [contexto](schema/Context.md) de quem executa a consulta
  também é um parâmetro, de modo que um filtro de linhas por tenant não multiplica as compilações.
- Os caches guardam no máximo 10.000 entradas cada um e descartam a usada menos recentemente: um cliente que escreve
  os seus valores como literais não pode fazê-los crescer sem fim.
- A consulta compilada é congelada e compartilhada, não copiada em cada execução.

Escreva os valores como variáveis (`p.id == id` com `{ id: 10 }`), não como literais (`p.id == 10`), para que cada
execução encontre a consulta no cache.

### O banco de dados faz o trabalho {#the-database-does-the-work}

Filtros, joins, agrupamentos, agregações, ordenação e páginas vão para o SQL de cada mecanismo, ou para o pipeline de
agregação do MongoDB: o λORM não traz linhas para filtrá-las ou ordená-las em memória. Apenas uma consulta que ordena
ou agrupa por campos de [outra fonte](queries/CrossSource.md) é resolvida em parte em memória, e então traz no máximo
`maxRows` linhas e leva a ordenação e a página para o banco de dados sempre que pode.
[`orm.plan`](queries/Metadata.md) mostra a sentença de cada fonte e o que roda em memória, sem executar a consulta.

### Uma consulta por relação, nunca uma por linha {#one-query-per-relation-never-one-per-row}

Um [include](queries/Include.md) lê as chaves do nível acima com um `IN`: uma página de 10.000 pedidos com o seu
cliente e as suas linhas são três consultas, não 20.001 (o problema "N+1" de muitos ORMs). Muitas chaves são divididas
em blocos (no máximo 999 no Oracle, 7.000 nos demais).

As linhas de cada include são colocadas sob os seus pais em **tempo linear**, com um índice dos filhos pelas chaves do
seu pai (também chaves de vários campos): juntar 10.000 pais com 100.000 filhos leva 18 ms.

### Includes em paralelo, uma sentença de cada vez por conexão {#includes-in-parallel-one-sentence-at-a-time-per-connection}

Fora de uma transação, os includes de uma consulta são executados ao mesmo tempo, cada um em uma conexão própria quando
o pool tem uma livre naquele momento, de modo que a latência de vários includes é aproximadamente a do mais lento. O
λORM nunca espera por uma conexão para isso (não há deadlock com um pool cheio): quando nenhuma está livre, o include é
executado depois do primeiro, na conexão da execução. Uma conexão nunca recebe uma segunda sentença enquanto uma está
em execução. Isso se aplica ao PostgreSQL, o único driver que informa se o seu pool tem uma conexão livre; nos demais
mecanismos os includes são executados um após o outro.

### Pools de conexões {#pools-of-connections}

Uma execução pega uma conexão do pool da sua fonte e a devolve quando termina: sem handshake TCP, login nem início de
sessão por consulta. Uma transação mantém a sua conexão até o commit ou o rollback; uma conexão que quebrou, ou que
ficou em uma transação, é fechada em vez de voltar ao pool.

| Mecanismo | Pool | Tamanho padrão |
| --- | --- | --- |
| PostgreSQL | um `pg.Pool` por fonte | `max: 10`; um cliente se conecta dentro de `connectionTimeoutMillis` (10 s) |
| MySQL, MariaDB | o pool do mysql2 | o do mysql2 (`connectionLimit: 10`) |
| SQL Server | um pool do λORM sobre o tedious (que não tem) | `max: 10`, uma ociosa fecha após 30 s |
| Oracle | o pool do oracledb, com uma fila por ordem de chegada | `poolMax: 10`, `queueTimeout: 60 s` |
| MongoDB | um `MongoClient` por fonte, compartilhado | o seu `maxPoolSize` |
| SQLite (SQLjs) | no processo: sem conexão | — |

Com o PostgreSQL, o pool levou uma leitura pela sua chave de 8 ms para 0,3 ms: a maior parte desses 8 ms era abrir uma
conexão. Com o SQL Server passou de 421 para 1.780 consultas por segundo. A fila do Oracle dá uma conexão a quem esperou
primeiro (o oracledb deixava que uma requisição que chegava naquele momento a pegasse): com 50 consultas de cada vez, o
p99 passou de 45 para 9 ms. Veja [Conexões e pools](schema/Engines.md#connections-and-pools) para as opções.

### Prepared statements no PostgreSQL {#prepared-statements-on-postgresql}

Cada sentença vai com um nome, de modo que cada cliente do pool a prepara uma vez e depois só envia os seus valores: o
Postgres não a analisa nem a planeja de novo (cerca de 20 µs a menos por sentença). No máximo 200 por cliente. Se uma
tabela muda depois que um cliente preparou uma sentença sobre ela (uma migração), o λORM a executa de novo sem nome.
`preparedStatements: false` na conexão os desativa, para uma coluna cujos valores são tão desiguais que um plano
genérico seria pior.

### Ler os valores rápido {#reading-values-fast}

- No PostgreSQL, um `DATE` e um `TIMESTAMP` são lidos pelos seus dígitos em vez de analisar um texto ISO (cerca de três
  vezes mais rápido), e os parsers dos tipos pertencem aos pools do λORM, não ao `pg.types` global: outro uso do `pg`
  no mesmo processo mantém os seus.
- `exactNumbers: true` dá um `BIGINT`, um `NUMERIC` e um `MONEY` como o seu texto exato, para quem precisa de mais do
  que os 53 bits de um número JavaScript (veja [Mecanismos](schema/Engines.md#types)).
- `textDates: true` (desde `@lambdaorm/lib` 7.2.0) dá um `DATE` como o seu texto, `"1996-03-13"`, sem analisá-lo: uma
  data não tem hora nem fuso, e como JSON é cerca de sete vezes mais barata que um `Date` (um milhão de linhas com três
  datas: 2,7 → 0,4 s).

### Resultados construídos para o motor JavaScript {#results-built-for-the-javascript-engine}

O resultado é construído em uma única passada, copiando cada linha sem os campos que o λORM usa para juntar os includes
e sem as propriedades `null`, `""` e `[]` ([Valores nulos e vazios](queries/Select.md#null-and-empty-values)). Nunca
usa `delete`, que transforma um objeto em um dicionário lento no V8: a página de 50.000 funcionários com quatro
includes ficou 17 % mais rápida e ocupa 30 % menos memória, e o seu `JSON.stringify` 13 % menos tempo. Omitir as
propriedades vazias também deixa o JSON menor.

### Escritas em massa {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) compila os valores padrão, as restrições e as verificações da view uma vez e os
avalia em cada linha, e envia as linhas em poucas sentenças, sempre como parâmetros:

| Mecanismo | Como as linhas viajam |
| --- | --- |
| PostgreSQL | `INSERT … SELECT * FROM unnest($1::type[], …)`: um parâmetro por coluna, o array dos seus valores, sem o limite de 65.535 parâmetros |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: as linhas como um único parâmetro JSON; com uma identity, cada linha recebe o seu id |
| MySQL, MariaDB, Oracle, SQLite | um `VALUES` de muitas linhas por lote |
| MongoDB | `insertMany` |

100.000 linhas no PostgreSQL passaram de 2,1 para 0,78 s; 10.000 no SQL Server de 4,3 para 0,17 s. Um `Date` é
gravado com os formatos de cada dialeto, sem uma biblioteca de datas. Com uma coluna de ponto, de vetor ou de array, o
PostgreSQL e o SQL Server usam `VALUES` como os demais mecanismos.

### Memória limitada por design {#memory-bounded-by-design}

- **`maxRows`** (uma opção de `orm.execute`): uma leitura sem página pede ao banco de dados no máximo `maxRows + 1`
  linhas, e mais de `maxRows` é um `TooManyRowsError`, gerado antes de as linhas serem construídas e nunca um corte
  silencioso. O [Data Gateway](data-gateway/Security.md#roles) passa o `maxRows` de cada papel, de modo que nenhum
  cliente pode pedir uma tabela inteira por engano.
- **`orm.executeStream`** dá as linhas de uma leitura em lotes, com um cursor do banco de dados: a memória é a de um
  lote, e o primeiro lote chega antes de o resultado inteiro ser lido. Uma leitura de 2,8 milhões de salários através do
  Data Gateway deu o seu primeiro byte em 55 ms e manteve o processo em ~850 MB, onde uma leitura inteira chegou a
  2,4 GB.
  Desde `@lambdaorm/lib` 7.1.3 vários streams com includes ao mesmo tempo não bloqueiam mais o pool: no PostgreSQL e no
  MongoDB os includes de cada lote rodam na conexão do cursor, e no MySQL, MariaDB, SQL Server e Oracle um stream toma
  uma segunda conexão apenas quando o pool tem uma livre.

Veja [Leituras grandes](queries/Select.md#large-reads).

### Observabilidade que custa o que você pede {#observability-that-costs-what-you-ask-for}

Os [traces](schema/Observability.md) são um span por expressão e por sentença, e as regras de trace decidem quais são
registrados (`write || durationMs > 500`). Sem a seção `observability` do esquema não há traces nem métricas.

## Medições {#measurements}

### PostgreSQL: o λORM sozinho {#postgresql-orm-alone}

O lab neondatabase: Postgres 17 com o banco de dados `employees` da Neon (300.024 funcionários, 2,8 milhões de
salários, 443.308 cargos). O λORM a partir do seu código-fonte, sem o Data Gateway. Antes: `@lambdaorm/lib` 7.0.1;
depois: as mudanças da 7.1.

| Consulta | 7.0.1 | 7.1 |
| --- | --- | --- |
| `Employees.filter(p => p.id == id).include(p => p.titles)`, uma de cada vez | 117 por segundo, p50 8 ms | **2.593 por segundo, p50 0,2 ms** |
| A mesma, 10 de cada vez | 839 por segundo, p50 12 ms | **6.314 por segundo, p50 1,2 ms** |
| A mesma, 50 de cada vez | 1.251 por segundo, p99 58 ms | **8.136 por segundo, p99 9,1 ms** |
| Conexões novas ao Postgres para 50 consultas | 50 | **0** |
| Uma página de 10.000 funcionários com salários, departamentos, departamentos geridos e cargos | 719 ms | **546 ms** |
| A mesma, 50.000 funcionários | 3,1 s, heap 1.041 MB | **2,7 s, heap 704 MB** |
| Uma página de 100 funcionários com quatro includes, p50 | 9,7 ms | **7,3 ms** |
| Inserção em massa de 100.000 linhas | 2,1 s | **0,78 s** |

A página de 10.000 funcionários com quatro includes levava **12 s** na 7.0.0: a junção dos includes era quadrática.
Com a junção linear da 7.0.1 levava 0,64 s.

### Seis mecanismos {#six-engines}

O lab de mecanismos: o mesmo modelo (clientes, pedidos e as suas linhas) e as mesmas consultas nos seis mecanismos, em
Docker em uma máquina, com o `@lambdaorm/lib` 7.1.

| Consulta | PostgreSQL | MySQL | MariaDB | SQL Server | Oracle | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| Uma leitura pela sua chave, uma de cada vez (por segundo) | 3.449 | 3.782 | 4.414 | 1.800 | 3.177 | 1.050 |
| A mesma, 50 de cada vez (por segundo) | 11.581 | 7.934 | 8.554 | 4.286 | 7.305 | 2.964 |
| A mesma, 50 de cada vez, p99 | 5,9 ms | 7,7 ms | 7 ms | 15,6 ms | 9 ms | 41,8 ms |
| Inserção em massa de 10.000 clientes | 194 ms | 265 ms | 104 ms | 226 ms | 386 ms | 350 ms |
| Inserção em massa de 2.000 pedidos com 10.000 linhas | 218 ms | 152 ms | 88 ms | 267 ms | 143 ms | 204 ms |
| Uma página de 10.000 clientes | 31 ms | 29 ms | 26 ms | 55 ms | 117 ms | 104 ms |
| 2.000 pedidos com as suas linhas e o seu cliente | 43 ms | 38 ms | 39 ms | 102 ms | 114 ms | 83 ms |
| `updateAll` de 2.000 linhas | 14 ms | 14 ms | 8 ms | 11 ms | 8 ms | 17 ms |

O que as mudanças da 7.1 deram em cada mecanismo:

| Mecanismo | Mudança | Antes | Depois |
| --- | --- | --- | --- |
| SQL Server | um pool de conexões | 421 leituras pela chave por segundo | 1.780 |
| SQL Server | inserção em massa com `OPENJSON` | 10.000 linhas em 4,3 s | 0,17 s |
| MongoDB | o `push` cria o índice da chave primária | 248 leituras pela chave por segundo | 969 |
| Oracle | uma fila por ordem de chegada, `poolMax` 10 | p99 de 50 de cada vez: 45 ms | 9 ms |
| PostgreSQL | um pool, prepared statements, datas mais rápidas, resultados sem `delete`, `unnest` | veja a tabela acima | |

### Através do Data Gateway {#through-the-data-gateway}

As mesmas consultas do PostgreSQL através do [Data Gateway](data-gateway/index.md) (HTTP, a sua autenticação e o seu
worker), com o mesmo gateway dos dois lados e apenas o λORM mudando:

| Consulta | λORM 7.0.1 | λORM 7.1 |
| --- | --- | --- |
| Uma leitura pela sua chave, uma de cada vez | 106 por segundo, p50 9,3 ms | **795 por segundo, p50 1,1 ms** |
| A mesma, 50 de cada vez | 1.086 por segundo, p99 77 ms | **4.376 por segundo, p99 23 ms** |
| Uma página de 10.000 funcionários com quatro includes (15 MB) | 616 ms | **485 ms** |
| A mesma, 50.000 funcionários (77 MB) | 3,0 s | **2,3 s** |

## Ajustes {#tuning}

| Opção | Onde | Padrão | O que altera |
| --- | --- | --- | --- |
| `max`, `idleTimeoutMillis`, `connectionTimeoutMillis` | a `connection` de uma fonte PostgreSQL | 10, 10 s (pg), 10 s | o tamanho do pool, quando um cliente ocioso fecha, quanto tempo uma conexão pode levar |
| `preparedStatements` | a `connection` de uma fonte PostgreSQL | `true` | os prepared statements |
| `exactNumbers` | a `connection` de uma fonte PostgreSQL | `false` | `BIGINT`, `NUMERIC` e `MONEY` como texto exato |
| `textDates` | a `connection` de uma fonte PostgreSQL | `false` | `DATE` como o seu texto `YYYY-MM-DD` |
| `max`, `idleTimeoutMillis` | a `connection` de uma fonte SQL Server | 10, 30 s | o tamanho do pool, quando uma conexão ociosa fecha |
| `poolMax`, `queueTimeout` | a `connection` de uma fonte Oracle | 10, 60 s | o tamanho do pool, quanto tempo uma requisição espera por uma conexão |
| `connectionLimit` | a `connection` de uma fonte MySQL ou MariaDB | 10 (mysql2) | o tamanho do pool |
| `maxPoolSize` | a `connection` de uma fonte MongoDB (na URL) | o do driver | o tamanho do pool |
| `maxRows` | `orm.execute(query, data, { maxRows })` | sem limite | o máximo de linhas de uma leitura |
| `batchSize` | `orm.executeStream(query, data, { batchSize })` | 1.000 | as linhas de cada lote |
| `chunkSize` | `orm.execute(query, data, { chunkSize })` | depende do mecanismo | as linhas de cada sentença de uma inserção em massa |
| `infrastructure.crossSource.maxRows` | o esquema | 10.000 | o máximo de linhas que uma consulta entre fontes traz para a memória |
| regras de trace | `infrastructure.observability` | cada sentença, quando os traces estão ativos | quais spans são registrados |

Alguns conselhos:

- **Dê ao pool o tamanho que o banco de dados suporta.** Vários processos (ou workers do Data Gateway) têm cada um o
  seu próprio pool: a soma deles deve ficar abaixo das conexões do banco de dados.
- **Pagine, limite ou faça stream das leituras grandes.** Uma página (`.page(1, 100)`) é lida e enviada pelo banco de
  dados; `maxRows` protege contra uma leitura que traria demais; `executeStream` mantém a memória de um lote em uma
  exportação.
- **Use variáveis, não literais.** Cada texto distinto é uma compilação e uma entrada do cache.
- **Use `bulkInsert` para cargas**, não um `insert` por linha.
- **Indexe aquilo pelo qual você filtra.** O λORM escreve o filtro como ele é; os índices do esquema (`indexes` de
  cada entidade) são criados pelo `push`.
- **Olhe o plano.** `orm.plan(query)` mostra as sentenças antes de serem executadas.

## Limites {#limits}

- **Um processo Node executa JavaScript em uma única thread.** Enquanto constrói e serializa um resultado muito
  grande, não responde a outras consultas: uma página de 50.000 funcionários com quatro includes ocupa o processo por
  cerca de um segundo. Leia resultados grandes com `executeStream` ou por páginas, e dê às cargas pesadas processos
  próprios; o Data Gateway pode executar vários workers por esquema (`runtime.workers`), de modo que uma consulta
  pesada não segura as demais.
- **Serializar um resultado enorme custa mais do que lê-lo.** O `JSON.stringify` dos 77 MB da página de 50.000 leva
  cerca de 1,5 s dos seus 2,7 s.
- **O SQLite roda dentro do processo** (sql.js): sem rede, mas o seu arquivo é lido e gravado inteiro.
- **Uma fonte REST ou gRPC** tem a velocidade da sua API, e `executeStream` a lê inteira e a entrega em lotes.

## Meça você mesmo {#measure-it-yourself}

Os dois labs estão no [repositório core](https://github.com/lambda-orm/core), em `packages/lib/src/dev/labs`, e
precisam do Docker:

```bash
cd packages/lib
# PostgreSQL with the employees database of Neon (the first time it downloads and restores it)
npm run lab:neondatabase:up
npm run lab:neondatabase:test
npm run lab:neondatabase:down

# the six engines
npm run lab:engines:up
npm run lab:engines:bench
npm run lab:engines:down
```

Cada execução grava os seus números em um `results/<date>.json` do seu lab. Cada versão do `@lambdaorm/lib` é medida
ali antes de ser publicada. Veja [Labs](labs/index.md).
