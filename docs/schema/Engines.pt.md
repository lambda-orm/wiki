# Mecanismos de banco de dados {#engines}

Esta página lista as diferenças entre os mecanismos de banco de dados suportados pelo λORM. Leia-a quando escolher um mecanismo, mover um modelo de um mecanismo para outro ou executar o mesmo modelo em vários mecanismos.

O λORM executa as mesmas consultas e os mesmos comandos de stage no PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB e SQLite (dialeto `SQLjs`, com [sql.js](https://www.npmjs.com/package/sql.js)).
O mesmo modelo produz os mesmos resultados em todos os mecanismos, exceto pelas diferenças abaixo.
Essas diferenças são verificadas pelo [laboratório de mecanismos](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines), que executa os mesmos testes no PostgreSQL 17, MySQL 8.4, MariaDB 11.4, SQL Server 2022, Oracle 23 Free e MongoDB 7; o SQLite é verificado pelos testes unitários do `@lambdaorm/lib` sobre um sql.js real.

Os drivers são dependências da sua aplicação: `pg`, `mysql2`, `tedious`, `oracledb`, `mongodb` e `sql.js`. O MongoDB usa o driver `mongodb` 7 (desde `@lambdaorm/lib` 6.1.1, também o `$vectorSearch` do MongoDB Atlas), e o 4.x continua funcionando; a CLI instala `mongodb` 7.9.1 e `mysql2` 3.26.1. Com Jest, o driver 7 precisa de `node --experimental-vm-modules` (ele carrega `os` com um `import()` dinâmico): sem isso o servidor recusa a conexão com "Missing required sub-document 'driver' in the client metadata document".

Uma API REST também pode ser uma fonte, com o dialeto `Http`: veja [Uma API REST como fonte](HttpSource.md). E uma API gRPC, com o dialeto `Grpc`: veja [Uma API gRPC como fonte](GrpcSource.md).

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
| pool de conexões | `pg.Pool` | mysql2 | do λORM | oracledb | no processo | `MongoClient` |
| inserção em massa | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| cursor de `executeStream` | `DECLARE CURSOR` | stream de linhas | stream de linhas | result set | leitura inteira | cursor da agregação |

## Tipos {#types}

- **String sem comprimento**: ilimitada (`TEXT`) apenas no PostgreSQL; nos demais mecanismos é `VARCHAR(80)`. Defina `length` para valores mais longos, ou `dbType` no mapeamento da propriedade.
- **json**: objetos e listas são gravados e lidos como tais em todos os mecanismos; o que muda é o tipo da coluna (veja a tabela). Um caminho dentro dele (`p.meta.address.city`) pode ser lido, filtrado e gravado em todos os mecanismos.
- **text**: `TEXT`, e `CLOB` no Oracle. É uma string nas expressões: um texto que parece uma data volta como foi gravado (desde `@lambdaorm/lib` 6.1.0).
- **point**: um ponto GeoJSON em todos os mecanismos que o têm. O PostgreSQL exige o PostGIS (`CREATE EXTENSION postgis`); o Oracle exige o Spatial (as imagens `slim` do Oracle Free não o têm), e o push não cria seu índice espacial. O SQL Server e o Oracle medem a `distance` sobre o elipsoide, então seus metros diferem um pouco dos demais mecanismos. O SQLite armazena o ponto como texto, mas não tem nenhuma das funções (`distance`, `within`, `inside`).
- **vector**: PostgreSQL com pgvector, MariaDB 11.7, SQL Server 2025 e Oracle 23ai. MySQL, SQLite e MongoDB sem Atlas não o têm; no MongoDB Atlas uma consulta dos mais próximos é `$vectorSearch` (veja [Vetores](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` não está disponível no MariaDB.
- **dateTime**: o PostgreSQL o grava com milissegundos e deslocamento, de modo que uma coluna `timestamptz(3)` (`dbType`) preserva o instante exato. Nos demais mecanismos, a precisão depende do tipo da coluna (`DATETIME` preserva pelo menos os segundos).
- **boolean** e **json** no SQLite são armazenados como `0`/`1` e texto, e voltam como o modelo os tem.
- **BIGINT, NUMERIC e MONEY no PostgreSQL**: chegam como números, que perdem precisão além de 2^53 ou com muitos
  decimais. `exactNumbers: true` na `connection` da fonte os dá como o texto exato que o Postgres escreve
  (`"12345678901234567890"`, `"1234.56"`), para dinheiro ou ids de 64 bits. Um `MONEY` é lido com a sua moeda e os
  seus separadores (`$1,234.56`, `1.234,56 €`); antes de `@lambdaorm/lib` 7.1.0 era `NaN`.
- **DATE no PostgreSQL**: chega como um `Date` do seu dia em UTC. `textDates: true` na `connection` da fonte o dá
  como o texto que o Postgres escreve (`"1996-03-13"`), mais barato de dar como JSON; um `TIMESTAMP` continua sendo um
  `Date`, e escrever ou filtrar com o texto funciona com e sem a opção (desde `@lambdaorm/lib` 7.2.0).
- **String vazia**: `''`, `0` e `false` são valores, nunca NULL. O Oracle é a exceção: ele não tem string vazia e armazena `''` como NULL, então um valor gravado como `''` volta como `null` e um filtro `p.email == ""` não encontra nada.

Veja [Tipos de propriedade](SchemaDefinition.md#property-types) e [JSON, vetores e pontos](../queries/JsonVectorsPoints.md).

## Gravações {#writes}

- `update` e `delete` retornam o número de linhas afetadas em todos os mecanismos.
- [`upsert()`](../queries/Insert.md#upsert) usa `ON CONFLICT … DO UPDATE` no PostgreSQL e no SQLite, `ON DUPLICATE KEY UPDATE` no MySQL e no MariaDB, e `MERGE` no SQL Server e no Oracle (a partir do @lambdaorm/lib 3.5.0). No MongoDB, falha com um erro "not supported yet".
- [`update().include()` de uma relação composta](../queries/Update.md#update-an-aggregate-composite-relation) insere, atualiza e exclui os filhos com upsert, portanto tem o mesmo suporte. No MongoDB, os filhos compostos são incorporados no documento do pai, então a atualização os substitui ali.
- Uma chave `autoIncrement` é `AUTO_INCREMENT` no MySQL e no MariaDB, `IDENTITY` no SQL Server e o rowid no SQLite (uma chave primária `INTEGER`).
- [`bulkInsert`](../queries/BulkInsert.md) envia cada valor como um parâmetro em todos os mecanismos. Desde `@lambdaorm/lib` 7.1.0 o PostgreSQL envia um parâmetro por coluna, o array dos seus valores (`INSERT … SELECT * FROM unnest($1::type[], …)`), e o SQL Server as linhas como um único parâmetro JSON (`OPENJSON`), tipadas como as colunas no banco de dados; com uma coluna de ponto, de vetor ou de array, ambos usam `VALUES`, dentro dos parâmetros que o mecanismo aceita (65535 e 2000). Veja [Desempenho](../Performance.md#bulk-writes).

## Mascaramento {#masking}

As funções de máscara das [visões](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) são traduzidas para todos os mecanismos. `hash(x)` (SHA-256) existe no PostgreSQL, MySQL, MariaDB, SQL Server e Oracle; `hash(x, key)` (HMAC) apenas no PostgreSQL, com `pgcrypto`. Onde uma função não existe, a consulta falha quando é compilada, em vez de ser calculada em memória.

## Comandos de stage {#stage-commands}

- `push` e `fetch` comparam tabelas, colunas, chaves e índices em todos os mecanismos SQL; `fetch` compara as chaves estrangeiras, a chave única e os índices pelas suas colunas.
- `read()` dá o tipo nativo de cada coluna em `dbType`, como o mecanismo o chama (no PostgreSQL o nome curto: `varchar`, `int4`, `timestamptz`, `bpchar`), o seu comprimento e, quando o tipo os tem, `precision` e `scale` (`NUMBER(19,4)` do Oracle → 19 e 4; `timestamp` do PostgreSQL → 6, `datetime` do MySQL → 0, `datetime2(3)` do SQL Server → 3; um inteiro, um texto, o `DATE` do Oracle e o `datetime` do SQL Server não têm).
- `read()` dá a cada mapping, em `dbSchema`, o esquema do banco de dados que leu: `current_schema()` no PostgreSQL, o banco de dados no MySQL, no MariaDB e no MongoDB, `SCHEMA_NAME()` no SQL Server e o esquema atual no Oracle; o SQLite não tem (desde `@lambdaorm/lib` 6.1.0).
- MySQL e MariaDB leem as chaves primária e única de cada tabela na sua ordem, e criam, leem e removem índices; um índice único solitário de uma entidade sem `uniqueKey` é lido como o seu `uniqueKey`, porque ali um índice único é uma restrição única. O Oracle lê e remove os seus índices normais.
- No SQLite, um `INTEGER PRIMARY KEY` é o rowid, que se numera sozinho: o `pull` funciona quer o modelo o declare `autoIncrement` ou não.
- O `push` altera o tipo, o comprimento ou a nulabilidade de uma coluna com a sintaxe de cada mecanismo: `MODIFY` com a definição completa no MySQL e no MariaDB (preserva o `AUTO_INCREMENT`), `ALTER COLUMN` com o tipo e a nulabilidade no SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` no PostgreSQL e `MODIFY` no Oracle.
- O SQLite não adiciona constraints a uma tabela existente nem altera uma coluna: a chave única é um índice único, as chaves estrangeiras não são criadas (o SQLite não as verifica por padrão) e alterar o tipo ou a nulabilidade de uma coluna é um erro claro. O push lê sua estrutura de `sqlite_master`.
- O PostgreSQL lê o tipo das colunas `geography` e `vector`, de modo que um segundo push ou um fetch não encontra nenhuma diferença nelas.
- No MongoDB, o `push` de uma coleção nova cria o índice único da sua chave primária, `<collection>_PK` (desde
  `@lambdaorm/lib` 7.1.0; não quando a chave está mapeada para `_id`, que tem o seu próprio), de modo que uma leitura
  pela chave não percorre a coleção inteira. Uma coleção criada antes com push precisa dele uma vez:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- O MongoDB não tem esquema: seus campos são os que seus documentos tiverem. `read()` dá os campos de cada coleção, e `fetch` informa os que o modelo não tem.

Veja [Push](SchemaSynchronization-Push.md) e [Fetch](SchemaSynchronization-Fetch.md).

## Conexões e pools {#connections-and-pools}

Desde `@lambdaorm/lib` 7.1.0 todo mecanismo com servidor mantém as suas conexões em um pool: uma execução pega uma e a
devolve quando termina, e uma transação mantém a sua até o commit ou o rollback. Uma conexão que quebrou, ou que ficou
em uma transação, é fechada em vez de voltar ao pool. As opções vão na `connection` da fonte, junto às do driver:

| Mecanismo | Pool | Opções (padrão) |
| --- | --- | --- |
| PostgreSQL | um `pg.Pool` por fonte | `max` (10), `idleTimeoutMillis` (10 s), `connectionTimeoutMillis` (10 s; `0` sem limite), `preparedStatements` (`true`), `exactNumbers` (`false`), `textDates` (`false`) e as demais opções de `pg.Pool` |
| MySQL, MariaDB | o pool do mysql2 | `connectionLimit` (10) e as demais opções de `createPool` |
| SQL Server | um pool do λORM (o tedious não tem) | `max` (10), `idleTimeoutMillis` (30 s) |
| Oracle | o pool do oracledb, com uma fila por ordem de chegada | `poolMax` (10), `queueTimeout` (60 s; `0` sem limite) e as demais opções de `createPool` |
| MongoDB | um `MongoClient` por fonte, compartilhado pelas suas execuções | `maxPoolSize` e as demais opções na `url` |
| SQLite (SQLjs) | no processo: sem pool | — |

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

- **PostgreSQL**: um cliente se conecta dentro de `connectionTimeoutMillis`, 10 s quando a conexão não o diz (o padrão
  do pg é sem limite: um connect travado pela rede deixava cada execução atrás dele esperando para sempre; desde
  `@lambdaorm/lib` 7.1.1). Cada sentença é um prepared statement (no máximo 200 por cliente); se uma tabela mudou depois
  que um cliente preparou uma sentença sobre ela, o λORM a executa de novo sem nome. A sessão está em UTC
  (`-c TimeZone=UTC` vai com as `options` da conexão). Os includes de uma consulta são executados em paralelo em
  conexões livres do pool.
- **Oracle**: uma conexão devolvida vai para a requisição que esperou primeiro, e `queueTimeout` se aplica a essa fila.
  `orm.end()` fecha o pool, para que o processo possa terminar.
- **SQL Server**: no máximo `max` conexões vivem entre execuções; uma ociosa fecha após `idleTimeoutMillis`.

Vários processos têm cada um os seus próprios pools: mantenha a soma dos seus tamanhos abaixo das conexões que o banco
de dados aceita. Veja [Desempenho](../Performance.md).

## Transações {#transactions}

- Em todos os mecanismos SQL, uma transação usa uma conexão por fonte e faz commit ou rollback fonte por fonte (não há commit em duas fases).
- O SQLite tem transações reais (`BEGIN`, `COMMIT`, `ROLLBACK`). Todas as suas conexões compartilham o mesmo banco de dados em memória, que é lido do arquivo quando a primeira conexão é aberta e gravado nele em cada gravação fora de uma transação, em cada commit e quando o ORM termina (`orm.end()`).
- As transações do MongoDB exigem um replica set.
- Uma fonte Http ou Grpc não tem rollback: dentro de uma transação, suas gravações esperam o commit, que ela faz antes dos bancos de dados (veja [Uma API REST como fonte](HttpSource.md)).
