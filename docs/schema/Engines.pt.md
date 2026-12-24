# Mecanismos de banco de dados {#engines}

Esta página lista as diferenças entre os mecanismos de banco de dados suportados pelo λORM. Leia-a quando escolher um mecanismo, mover um modelo de um mecanismo para outro ou executar o mesmo modelo em vários mecanismos.

Uma fonte de um esquema pode ser de qualquer dialeto do λORM: a [lista](#dialects), agrupada por tipo, está abaixo.
Os detalhes desta página são dos mecanismos que os testes de integração do λORM verificam: PostgreSQL 16, MySQL 8.4,
MariaDB 11.4, SQL Server 2022, Oracle 23 Free e MongoDB 7, e o SQLite (dialeto `SQLjs`, no processo do gateway). O
mesmo modelo produz os mesmos resultados em todos os mecanismos, exceto pelas diferenças abaixo.

Os drivers estão dentro do gateway (a imagem `flaviorita/data-gateway`): uma aplicação não instala nada além de um [cliente](../clients/index.md). As fontes Oracle precisam do Instant Client da Oracle, que a imagem tem. O MongoDB Atlas também oferece o `$vectorSearch`.

Uma API REST também pode ser uma fonte, com o dialeto `Http`: veja [Uma API REST como fonte](HttpSource.md). E uma API
gRPC, com o dialeto `Grpc`: veja [Uma API gRPC como fonte](GrpcSource.md). E um servidor MCP, com o dialeto `Mcp`:
veja [Um servidor MCP como fonte](McpSource.md).

## Dialetos {#dialects}

O valor de `dialect` de uma [fonte](SchemaDefinition.md), por tipo:

| Tipo | Dialetos |
| --- | --- |
| SQL relacional (servidor) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2, DB2zOS, DB2iSeries, Informix, Firebird, MaxDB, Virtuoso, CrateDB |
| SQL relacional na nuvem | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analíticos / data warehouse | Greenplum, Exasol, Vertica, Teradata, SapHana, Netezza, Databricks, Ocient, Kylin |
| Embarcados | SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB, Derby, Access, Dbf |
| Colunares distribuídos (CQL) | Cassandra, ScyllaDB |
| Séries temporais, com SQL | TimescaleDB, GreptimeDB, DolphinDB |
| Séries temporais, por HTTP | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream |
| Documentos, com o protocolo do MongoDB | MongoDB, FerretDB, CosmosDB (sua API do MongoDB) |
| Documentos, por HTTP | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Chave-valor | Redis, Valkey, Etcd |
| Busca de texto | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc, Mcp (as ferramentas de um servidor MCP) |

## O que está testado {#tested}

Todos os dialetos constroem as suas consultas, mas nem todos foram testados no mesmo grau contra o mecanismo real:

1. **Nos testes de integração do λORM**, os desta página: PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB e
   SQLite.
2. **Executados contra o mecanismo real** em 13 de dezembro de 2026, com as versões da tabela. O cenário *loja* cria as
   tabelas, escreve em lote, lê com um filtro e um include, agrupa, atualiza e apaga; o de *leituras* é de sensores, para
   as séries temporais.
3. **Os demais**: DB2, Informix, Firebird, MaxDB, Exasol, Vertica, Teradata, SapHana, Netezza, Databricks, Ocient, Kylin,
   HSQLDB, Derby, Access, Dbf, DolphinDB, TimechoDB, Timestream e `CosmosDB` com a sua API do MongoDB ainda não têm um
   resultado publicado com a versão atual. Aurora, Cloud SQL e Oracle ADW usam o dialeto do PostgreSQL, do MySQL e do Oracle, mas não
   foram executados no serviço da nuvem. Teste o seu com as suas consultas antes da produção, e conte como foi em uma
   [issue](https://github.com/lambda-orm/data-gateway/issues).

Laboratórios que testam os mecanismos, com o seu desempenho, estão sendo preparados e serão publicados em
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs).

| Dialeto | Versão | Cenário |
| --- | --- | --- |
| H2 | 2.3.232 | loja |
| CrateDB | 5.10 | loja |
| Greenplum | 7.1 | loja |
| Virtuoso | 7.2 | loja |
| LibSQL | libsql-server | loja |
| Cassandra, ScyllaDB | 5.0, 6.2 | loja, sem grupos |
| TimescaleDB | PostgreSQL 16 | loja |
| GreptimeDB | 0.12 | leituras, sem update |
| InfluxDB | 3 Core | leituras, sem delete |
| TDengine | 3.3 | leituras |
| Machbase | Neo 8.0 | leituras, sem update nem delete |
| IoTDB | 2.0.5 | leituras |
| FerretDB | 2.1 | loja |
| CouchDB | 3.4 | loja |
| Couchbase | Community 7.6 | loja |
| CosmosDBNoSQL | o emulador para Linux | loja |
| DynamoDB | DynamoDB Local 2.5 | loja |
| Redis, Valkey | 7, 8 (também Redis Cluster e Sentinel) | loja |
| Etcd | 3.5 | loja |
| Elasticsearch | 8.17 | loja |
| OpenSearch | 2.18 | loja |
| Solr | 9.7 | loja |

## Resumo {#summary}

| | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | SQLite (SQLjs) | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| string sem `length` | `TEXT` | `VARCHAR(80)` | `VARCHAR(80)` | `VARCHAR2(80)` | `VARCHAR(80)` | — |
| `json` | `JSONB` | `JSON` | `NVARCHAR(MAX)` | `CLOB` | `JSON` (texto) | nativo |
| `text` | `TEXT` | `TEXT` | `TEXT` | `CLOB` | `TEXT` | string |
| `point` | `geography` (PostGIS) | `POINT` | `geography` | `SDO_GEOMETRY` (Spatial) | `TEXT`, sem funções geo | GeoJSON |
| `vector` | `vector` (pgvector) | apenas MariaDB 11.7 | SQL Server 2025 | Oracle 23ai | não | Atlas (`$vectorSearch`) |
| `''` (string vazia) | `''` | `''` | `''` | **NULL** | `''` | `''` |
| `upsert()` | sim | sim | sim (`MERGE`) | sim (`MERGE`) | sim | ainda não (erro claro) |
| `update().include()` de uma relação composta | sim | sim | sim | sim | sim | sim (os filhos são incorporados) |
| filhos compostos | tabela própria | tabela própria | tabela própria | tabela própria | tabela própria | incorporados no documento do pai |
| push / fetch de colunas | sim | sim | sim | sim | sim; o tipo ou a nulabilidade de uma coluna não podem ser alterados | sem esquema: as coleções, e os campos que o modelo não tem |
| chave única | constraint | constraint | constraint | constraint | índice único | — |
| chaves estrangeiras | sim | sim | sim | sim | não são criadas | — |
| renomear coluna (`previousMapping`) | `RENAME COLUMN` | `RENAME COLUMN` | `sp_rename` | `RENAME COLUMN` | `RENAME COLUMN` | — |
| `hash(x)` / `hash(x, key)` | sim / sim (`pgcrypto`) | sim / não | sim / não | sim / não | não / não | não / não |
| transações | sim | sim | sim | sim | sim | exigem um replica set |
| pool de conexões | um pool por fonte (10) | um pool por fonte (10) | um pool por fonte (10) | um pool de sessões por fonte (10) | no processo | o do driver, por fonte |
| inserção em massa | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| leitura em streaming | `DECLARE CURSOR` | leitura inteira | leitura inteira | leitura inteira | leitura inteira | leitura inteira |

## Tipos {#types}

- **String sem comprimento**: ilimitada (`TEXT`) apenas no PostgreSQL; nos demais mecanismos é `VARCHAR(80)`. Defina `length` para valores mais longos, ou `dbType` no mapeamento da propriedade.
- **json**: objetos e listas são gravados e lidos como tais em todos os mecanismos; o que muda é o tipo da coluna (veja a tabela). Um caminho dentro dele (`p.meta.address.city`) pode ser lido, filtrado e gravado em todos os mecanismos.
- **text**: `TEXT`, e `CLOB` no Oracle. É uma string nas expressões: um texto que parece uma data volta como foi gravado.
- **point**: um ponto GeoJSON em todos os mecanismos que o têm. O PostgreSQL exige o PostGIS (`CREATE EXTENSION postgis`); o Oracle exige o Spatial (as imagens `slim` do Oracle Free não o têm), e o push não cria seu índice espacial. O SQL Server e o Oracle medem a `distance` sobre o elipsoide, então seus metros diferem um pouco dos demais mecanismos. O SQLite armazena o ponto como texto, mas não tem nenhuma das funções (`distance`, `within`, `inside`).
- **vector**: PostgreSQL com pgvector, MariaDB 11.7, SQL Server 2025 e Oracle 23ai. MySQL, SQLite e MongoDB sem Atlas não o têm; no MongoDB Atlas uma consulta dos mais próximos é `$vectorSearch` (veja [Vetores](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` não está disponível no MariaDB.
- **dateTime**: o PostgreSQL o grava com milissegundos e deslocamento, de modo que uma coluna `timestamptz(3)` (`dbType`) preserva o instante exato. Nos demais mecanismos, a precisão depende do tipo da coluna (`DATETIME` preserva pelo menos os segundos).
- **boolean** e **json** no SQLite são armazenados como `0`/`1` e texto, e voltam como o modelo os tem.
- **BIGINT, NUMERIC e MONEY no PostgreSQL**: um `BIGINT` é um inteiro de 64 bits; `NUMERIC` e `MONEY` chegam como
  números, que perdem precisão com muitas casas decimais.
- **DATE no PostgreSQL**: chega como o instante do seu dia em UTC; um `TIMESTAMP` sem fuso também é UTC.
- **String vazia**: `''`, `0` e `false` são valores, nunca NULL. O Oracle é a exceção: ele não tem string vazia e armazena `''` como NULL, então um valor gravado como `''` volta como `null` e um filtro `p.email == ""` não encontra nada.

Veja [Tipos de propriedade](SchemaDefinition-Domain.md#property-types) e [JSON, vetores e pontos](../queries/JsonVectorsPoints.md).

## Gravações {#writes}

- `update` e `delete` retornam o número de linhas afetadas em todos os mecanismos.
- [`upsert()`](../queries/Insert.md#upsert) usa `ON CONFLICT … DO UPDATE` no PostgreSQL e no SQLite, `ON DUPLICATE KEY UPDATE` no MySQL e no MariaDB, e `MERGE` no SQL Server e no Oracle. No MongoDB, falha com um erro "not supported yet".
- [`update().include()` de uma relação composta](../queries/Update.md#update-an-aggregate-composite-relation) insere, atualiza e exclui os filhos com upsert, portanto tem o mesmo suporte. No MongoDB, os filhos compostos são incorporados no documento do pai, então a atualização os substitui ali.
- Uma chave `autoIncrement` é `AUTO_INCREMENT` no MySQL e no MariaDB, `IDENTITY` no SQL Server e o rowid no SQLite (uma chave primária `INTEGER`).
- [`bulkInsert`](../queries/BulkInsert.md) envia cada valor como um parâmetro em todos os mecanismos. O PostgreSQL envia um parâmetro por coluna, o array dos seus valores (`INSERT … SELECT * FROM unnest($1::type[], …)`), e o SQL Server as linhas como um único parâmetro JSON (`OPENJSON`), tipadas como as colunas no banco de dados; com uma coluna de ponto, de vetor ou de array, ambos usam `VALUES`, dentro dos parâmetros que o mecanismo aceita (65535 e 2000). Veja [Desempenho](../Performance.md#bulk-writes).

## Mascaramento {#masking}

As funções de máscara das [views](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) são traduzidas para todos os mecanismos. `hash(x)` (SHA-256) existe no PostgreSQL, MySQL, MariaDB, SQL Server e Oracle; `hash(x, key)` (HMAC) apenas no PostgreSQL, com `pgcrypto`. Onde uma função não existe, a consulta falha quando é compilada, em vez de ser calculada em memória.

## Comandos de stage {#stage-commands}

- `push` e `fetch` comparam tabelas, colunas, chaves e índices em todos os mecanismos SQL; `fetch` compara as chaves estrangeiras, a chave única e os índices pelas suas colunas.
- `dgw read` dá o tipo nativo de cada coluna em `dbType`, como o mecanismo o chama (no PostgreSQL o nome curto: `varchar`, `int4`, `timestamptz`, `bpchar`), o seu comprimento e, quando o tipo os tem, `precision` e `scale` (`NUMBER(19,4)` do Oracle → 19 e 4; `timestamp` do PostgreSQL → 6, `datetime` do MySQL → 0, `datetime2(3)` do SQL Server → 3; um inteiro, um texto, o `DATE` do Oracle e o `datetime` do SQL Server não têm).
- `dgw read` dá a cada mapping, em `dbSchema`, o esquema do banco de dados que leu: `current_schema()` no PostgreSQL, o banco de dados no MySQL, no MariaDB e no MongoDB, `SCHEMA_NAME()` no SQL Server e o esquema atual no Oracle; o SQLite não tem.
- MySQL e MariaDB leem as chaves primária e única de cada tabela na sua ordem, e criam, leem e removem índices; um índice único solitário de uma entidade sem `uniqueKey` é lido como o seu `uniqueKey`, porque ali um índice único é uma restrição única. O Oracle lê e remove os seus índices normais.
- No SQLite, um `INTEGER PRIMARY KEY` é o rowid, que se numera sozinho: o `pull` funciona quer o modelo o declare `autoIncrement` ou não.
- O `push` altera o tipo, o comprimento ou a nulabilidade de uma coluna com a sintaxe de cada mecanismo: `MODIFY` com a definição completa no MySQL e no MariaDB (preserva o `AUTO_INCREMENT`), `ALTER COLUMN` com o tipo e a nulabilidade no SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` no PostgreSQL e `MODIFY` no Oracle.
- O SQLite não adiciona constraints a uma tabela existente nem altera uma coluna: a chave única é um índice único, as chaves estrangeiras não são criadas (o SQLite não as verifica por padrão) e alterar o tipo ou a nulabilidade de uma coluna é um erro claro. O push lê sua estrutura de `sqlite_master`.
- O PostgreSQL lê o tipo das colunas `geography` e `vector`, de modo que um segundo push ou um fetch não encontra nenhuma diferença nelas.
- No MongoDB, o `push` de uma coleção nova cria o índice único da sua chave primária, `<collection>_PK` (não quando a chave está mapeada para `_id`, que tem o seu próprio), de modo que uma leitura
  pela chave não percorre a coleção inteira. Uma coleção criada antes com push precisa dele uma vez:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- O MongoDB não tem esquema: seus campos são os que seus documentos tiverem. `dgw read` dá os campos de cada coleção, e `fetch` informa os que o modelo não tem.

Veja [Push](SchemaSynchronization-Push.md) e [Fetch](SchemaSynchronization-Fetch.md).

## Conexões e pools {#connections-and-pools}

Todo mecanismo com servidor mantém as suas conexões em um pool por fonte: uma execução pega uma e a devolve quando
termina, e uma transação mantém a sua até o commit ou o rollback. Uma conexão que quebrou, ou que ficou em uma
transação, é fechada em vez de voltar ao pool. As opções vão na `connection` da fonte:

| Mecanismo | Pool | Opções (padrão) |
| --- | --- | --- |
| PostgreSQL | um pool por fonte | `max` (10), `connectionTimeoutMillis` (10 s), `preparedStatements` (`true`), `options` (da sessão) |
| MySQL, MariaDB | um pool por fonte | `connectionLimit` (10) |
| SQL Server | um pool por fonte | `max` (10), `options.connectTimeout` (15 s), `options.encrypt`, `options.trustServerCertificate` |
| Oracle | um pool de sessões por fonte | `poolMax` (10) |
| MongoDB | o cliente do driver, um por fonte | `maxPoolSize` e as demais opções na `url`; `transactions` (`true`) |
| SQLite (SQLjs) | no processo: sem pool | `file` |

```yaml
sources:
  - name: Crm
    dialect: PostgreSQL
    connection:
      host: ${PG_HOST}
      user: ${PG_USER}
      password: ${PG_PASSWORD}
      database: crm
      max: 20
      connectionTimeoutMillis: 5000
```

- **PostgreSQL**: um cliente se conecta dentro de `connectionTimeoutMillis`, 10 s quando a conexão não o indica. Cada
  sentença é uma sentença preparada, guardada pela sua conexão (`preparedStatements: false` a desliga). A sessão está
  em UTC (`-c TimeZone=UTC` vai com as `options` da conexão).
- **MySQL, MariaDB, Oracle**: a sessão está em UTC. Uma fonte Oracle espera até 60 s por uma sessão livre do seu pool.
- **SQL Server**: um login que o servidor não responde falha depois de `options.connectTimeout`.
- **MongoDB**: sem um replica set, `transactions: false` grava cada sentença separadamente.

Vários gateways (réplicas) têm cada um os seus próprios pools: mantenha a soma dos seus tamanhos abaixo das conexões
que o banco de dados aceita. Veja [Desempenho](../Performance.md).

## Transações {#transactions}

- Em todos os mecanismos SQL, uma transação usa uma conexão por fonte e faz commit ou rollback fonte por fonte (não há commit em duas fases).
- O SQLite tem transações reais (`BEGIN`, `COMMIT`, `ROLLBACK`). Todas as suas conexões compartilham o mesmo banco de dados: o arquivo de `file` na `connection` (cada escrita fora de uma transação e cada commit são gravados nele), ou um em memória sem ele.
- As transações do MongoDB exigem um replica set.
- Uma fonte Http, Grpc ou Mcp não tem rollback: dentro de uma transação, suas gravações esperam o commit, que ela faz
  antes dos bancos de dados (veja [Uma API REST como fonte](HttpSource.md)).
