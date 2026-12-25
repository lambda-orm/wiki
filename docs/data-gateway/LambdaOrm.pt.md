# λORM {#orm}

O λORM é o motor dentro do Data Gateway: uma **linguagem de consultas** sobre o domínio de um esquema, e a sua
tradução para cada banco de dados. Ele lê o esquema de cada workspace (`lambdaORM.yaml`), transforma cada consulta na
linguagem de cada fonte (SQL, um pipeline do MongoDB, chamadas a uma API), a executa e junta os resultados. Como o
gateway, é escrito em **Rust**: a imagem [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway)
tem um binário, `data-gateway`, com o λORM e os seus drivers dentro. Não há mais nada para instalar.

```text
  uma consulta (texto)      o esquema (lambdaORM.yaml)               as fontes do stage
  Orders.filter(…)   ──►   parsear · validar contra o domínio  ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · aplicar o papel da view               uma sentença por fonte e nível
                           · plano por fonte · cache               │
                                                                   ▼
                     ◄──  uma árvore JSON (ou NDJSON, em streaming) ◄── juntar os resultados
```

Passo a passo, com um diagrama de sequência: [Uma consulta, do cliente às fontes](Architecture.md#query). Onde atua cada
parte do esquema: [O hexágono](Architecture.md#hexagon).

## A linguagem de consultas {#query-language}

Uma consulta é uma **expressão lambda** sobre as entidades do domínio, o código que você escreveria sobre um array de
objetos: `filter`, `map`, `sort`, `page`, `include`, `groupBy`, e as escritas `insert`, `update`, `delete`,
`bulkInsert`, `upsert`. Os pedidos dos clientes de um país, com o nome do cliente e as linhas de cada pedido com o seu
produto, os mais novos primeiro:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Simples.** Sem SQL em strings, sem uma sintaxe nova para aprender: as arrow functions do JavaScript ou as lambdas
  do C# e do Java, sobre o domínio. As relações são seguidas pelo nome (`p.customer.country`): o join é deduzido do
  esquema. Um include traz uma relação como um objeto aninhado, com as propriedades que você escolher.
- **Uma linguagem para cada linguagem de cliente e cada transporte.** A consulta é um texto, e o mesmo texto é o corpo
  de `POST /execute`, o argumento de `dgw execute`, a ferramenta `orm_execute` do MCP, uma mensagem por WebSocket, e
  `execute` nos [clientes](../clients/index.md) de Node.js, Java, C#, Python, Go e Rust. A IDE a completa enquanto você
  digita, um agente de IA a escreve como uma pessoa, e as [consultas tipadas](../usage/TypedQueries.md) a montam a
  partir do modelo de cada linguagem.
- **Segura.** Os valores viajam como variáveis, sempre como parâmetros da sentença, nunca dentro dela. O papel de quem
  chama decide a quais entidades, propriedades e linhas a consulta chega.
- **Rápida.** Uma consulta é compilada uma vez e guardada; filtros, joins, agrupamentos, ordenações e páginas rodam no
  banco de dados; uma relação é uma consulta por nível, nunca uma por linha; uma leitura grande vai em streaming. Veja
  [Desempenho](../Performance.md).
- **Entre bancos de dados.** Uma consulta pode ler entidades de várias fontes, SQL e NoSQL: o λORM a divide por fonte
  e junta os resultados.

A linguagem completa está em [Consultas](../queries/Query-Language.md):
[select](../queries/Select.md), [join](../queries/Join.md), [agrupamento](../queries/Grouping.md),
[include](../queries/Include.md), [insert](../queries/Insert.md), [update](../queries/Update.md),
[delete](../queries/Delete.md), [entre fontes](../queries/CrossSource.md) e os
[operadores e funções](../queries/operatorsAndFunctions/OperatorsAndFunctions.md). Como fica a mesma consulta em
Prisma, SQLAlchemy, Entity Framework Core e Hasura: [Comparação](Comparison.md).

Sem executar uma consulta, o λORM responde o que faria: `plan` (a sentença de cada fonte), `model` (a forma do seu
resultado), `parameters`, `constraints` e `metadata` ([Metadados](../queries/Metadata.md)). Pelo gateway são métodos
da [API REST](Rest.md), do [WebSocket](WebSocket.md) e ferramentas do [MCP](Mcp.md).

## O esquema {#schema}

Um esquema é um arquivo YAML (ou JSON), `lambdaORM.yaml`, na pasta do seu workspace. Ele separa **o que** são os dados
de **onde** eles são guardados:

| Seção | O que diz | Veja |
| --- | --- | --- |
| `domain` | as entidades, suas propriedades, chaves, índices, relações, restrições e valores padrão; os enums; as entidades abstratas e `extends` | [Definição](../schema/SchemaDefinition.md), [compostas](../schema/SchemaDefinition-Composite.md) |
| `infrastructure.mappings` | como cada entidade e propriedade se chama em um banco de dados (`Products` → `Products`, `price` → `UnitPrice`) | [Definição](../schema/SchemaDefinition.md) |
| `infrastructure.sources` | cada banco de dados ou API: seu dialeto, seu mapping e sua conexão (em geral uma variável, `${NORTHWIND_DB}`) | [Engines](../schema/Engines.md), [variáveis](../schema/SchemaDefinition-EnvironmentVariables.md) |
| `infrastructure.stages` | quais fontes guardam quais entidades: um stage para desenvolvimento, outro para produção, um lado de escrita e um de leitura | [vários stages](../schema/SchemaExample-MultiplesStages.md), [várias fontes](../schema/SchemaExample-StageMultiplesSources.md) |
| `infrastructure.views` | o que cada um vê: entidades, propriedades, máscaras, e os **papéis** de cada view (o que cada um lê e escreve, quais linhas) | [Views](../schema/Views.md), [Papéis](../schema/Roles.md), [Contexto](../schema/Context.md) |
| `application` | projetos com consultas nomeadas, scripts, listeners, tarefas e funções | [Aplicação](../schema/SchemaDefinition-Application.md), [listeners](../schema/SchemaExample-Listener.md) |

O gateway usa os papéis das views como são: um usuário do gateway tem, em cada esquema, um papel de uma view do λORM, e
o gateway só acrescenta as ações que o λORM não conhece (`script`, `transaction`, `stage.import`, `ddl`…). Veja
[Segurança](Security.md#roles).

O esquema é editado na IDE ([Administração](../ide/Administration.md)), com `dgw schema …`, ou como arquivo no seu
workspace. Tudo sobre ele está em [Esquema](../schema/Schema.md).

## Os dialetos {#dialects}

Cada fonte de um esquema tem um `dialect`, o valor de `dialect:` na sua definição. O λORM, com seus próprios drivers em Rust, fala estes, por tipo:

| Tipo | Dialetos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB`; na nuvem: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticos, data warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Embutidos | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Colunares distribuídos (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Séries temporais | com SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`\*; por HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Documentos | com o protocolo do MongoDB: `MongoDB`, `FerretDB`, `CosmosDB`\* (a sua API do MongoDB); por HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Chave-valor | `Redis`, `Valkey`, `Etcd` |
| Busca de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* Em desenvolvimento: veja [o estado de cada dialeto](../schema/Engines.md#dialects).

As capacidades dos mais usados:

| Dialeto | Fonte | Transações | Bloqueios | Joins no banco | Sequências |
| --- | --- | --- | --- | --- | --- |
| `PostgreSQL` | PostgreSQL | sim | sim | sim | sim |
| `MySQL` | MySQL | sim | sim | sim | não |
| `MariaDB` | MariaDB | sim | sim | sim | sim |
| `SqlServer` | SQL Server | sim | sim | sim | sim |
| `Oracle` | Oracle (a imagem traz o seu cliente) | sim | sim | sim | sim |
| `SQLjs` | SQLite, um arquivo no workspace | sim | não | sim | não |
| `MongoDB` | MongoDB | não | não | não | não |
| `Http` | uma API REST ([fonte API REST](../schema/HttpSource.md)) | não | não | não | não |
| `Grpc` | uma API gRPC ([fonte API gRPC](../schema/GrpcSource.md)) | não | não | não | não |

A tabela é o que `GET /sources` responde para cada fonte (`capabilities`), para que um cliente verifique uma operação
antes de enviá-la: um bloqueio pessimista no MongoDB falha com uma mensagem clara em vez do erro da fonte. Os detalhes
de cada engine (tipos, strings vazias, `upsert`, chaves) estão em [Engines](../schema/Engines.md).

Uma consulta pode envolver várias fontes, mesmo de dialetos diferentes: o λORM a divide por fonte e junta os
resultados ([entre fontes](../queries/CrossSource.md)).

## O que o λORM faz no gateway {#in-the-gateway}

| O quê | Como se chega |
| --- | --- |
| consultas e escritas | `POST /execute` (JSON, ou NDJSON em streaming), `query.execute` por WebSocket, `orm_execute` no MCP, `execute` nos clientes, `dgw execute` |
| as consultas nomeadas dos projetos | `POST /queries/{name}`, `dgw query`, os repositórios dos clientes |
| scripts: várias consultas em uma transação | `POST /script` com `scripts.enabled` ([Script](../usage/Script.md)) |
| transações interativas | `POST /transactions` com `transactions.enabled` ([Transação](../usage/Transaction.md)) |
| procedimentos e funções que o esquema declara | `POST /call/{name}` |
| o stage: exportar e importar os seus dados | `/stages/{stage}/export`, `/stages/{stage}/import`, `dgw stage …` |
| os comandos: `push`, `pull`, `fetch`, `drop`, `introspect`, `incorporate`, `migrate`, `seed`, `test` | a IDE ([Administração](../ide/Administration.md)) e o `dgw`, cada um com uma prévia ([Sincronização](../schema/SchemaSynchronization.md)) |
| o código de um domínio para um cliente: Node, Java, Kotlin, C#, Python, Go, Rust | `dgw build -l <linguagem>`, a IDE ([Consultas tipadas](../usage/TypedQueries.md)) |

## Consultas e Esquema, nesta wiki {#queries-and-schema}

As seções [Consultas](../queries/Query-Language.md) e [Esquema](../schema/Schema.md) descrevem a linguagem e o esquema
do λORM. Alguns dos seus exemplos chamam `orm.execute(query, data)`: pelo gateway, isso é `execute` de um
[cliente](../clients/index.md), `POST /execute` da [API REST](Rest.md) ou `dgw execute`, com a mesma consulta e os
mesmos dados.
