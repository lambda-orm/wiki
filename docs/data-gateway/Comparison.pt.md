# Comparação {#comparison}

<span id="comparacao"></span>

O λORM e o Data Gateway são escritos em **Rust**. O λORM é o motor: uma linguagem de consultas sobre um domínio, e a
sua tradução para cada banco de dados. O Data Gateway publica os esquemas do λORM por REST, WebSocket e MCP, com
usuários e papéis. Juntos, ficam entre duas famílias de produtos:

- **ORMs**, uma biblioteca dentro da sua aplicação, na sua linguagem: Prisma, TypeORM, Hibernate/JPA, Entity Framework
  Core, SQLAlchemy, GORM, Diesel, SeaORM.
- **Data gateways e APIs de dados**, um serviço na frente dos bancos de dados: Hasura, PostgREST, Supabase, Microsoft
  Data API builder, e a federação de GraphQL.

Como um ORM, o λORM tem um domínio com relações e uma linguagem de consultas sobre ele. Como uma API de dados, o Data
Gateway é um serviço que qualquer linguagem alcança pela rede, com a sua segurança em um só lugar. Esta página os
compara na consulta, no esquema, nos motores, na segurança, nos transportes e nas linguagens, e diz onde os outros são
mais fortes.

## A mesma consulta {#the-same-query}

Os pedidos dos clientes de um país desde uma data, com o nome do cliente, e as linhas de cada pedido com o nome do seu
produto; os mais novos primeiro, a primeira página de 10.

**λORM**

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

com `{ "country": "Germany", "since": "1997-01-01" }` como os seus dados.

**Prisma** (TypeScript, [Prisma Client](https://www.prisma.io/docs/orm/prisma-client/queries/crud))

```typescript
const orders = await prisma.order.findMany({
  where: { customer: { country: country }, orderDate: { gte: since } },
  include: {
    customer: { select: { name: true } },
    details: { include: { product: { select: { name: true } } } },
  },
  orderBy: { orderDate: 'desc' },
  skip: 0,
  take: 10,
})
```

**SQLAlchemy** (Python, [consultas do ORM](https://docs.sqlalchemy.org/en/20/orm/queryguide/index.html))

```python
stmt = (
    select(Order)
    .join(Order.customer)
    .where(Customer.country == country, Order.order_date >= since)
    .options(
        selectinload(Order.customer).load_only(Customer.name),
        selectinload(Order.details).selectinload(OrderDetail.product).load_only(Product.name),
    )
    .order_by(Order.order_date.desc())
    .offset(0)
    .limit(10)
)
orders = session.scalars(stmt).all()
```

!!! note "Nota"
    `load_only` também carrega a chave primária do cliente e do produto, e o join com `Customer` é escrito à mão.

**Entity Framework Core** (C#, [LINQ](https://learn.microsoft.com/ef/core/querying/related-data/eager))

```csharp
var orders = await db.Orders
    .Where(o => o.Customer.Country == country && o.OrderDate >= since)
    .Include(o => o.Customer)
    .Include(o => o.Details).ThenInclude(d => d.Product)
    .OrderByDescending(o => o.OrderDate)
    .Skip(0).Take(10)
    .ToListAsync();
```

!!! note "Nota"
    `Include` não pode escolher campos: carrega o cliente inteiro e o produto inteiro. Para trazer só o nome a
    consulta tem que virar uma projeção com `Select`, que lista todos os campos do pedido e das suas linhas, e
    devolve objetos sem rastreamento de mudanças.

**Hasura** (GraphQL, [consultas](https://hasura.io/docs/2.0/queries/postgres/index/))

```graphql
query ($country: String!, $since: timestamptz!) {
  orders(
    where: { customer: { country: { _eq: $country } }, order_date: { _gte: $since } }
    order_by: { order_date: desc }
    limit: 10
    offset: 0
  ) {
    id
    order_date
    customer { name }
    details { quantity unit_price product { name } }
  }
}
```

!!! note "Nota"
    GraphQL não tem "todos os campos": cada campo do pedido e das suas linhas é listado, enquanto o `include` do
    λORM traz todos.

O que a comparação mostra:

- **As relações são seguidas pelo nome** em todos menos no SQLAlchemy, que pede o join e como cada relação é
  carregada. No λORM o join de `p.customer.country` é deduzido do esquema.
- **O LINQ do EF Core é o mais parecido** com o λORM: lambdas, `Where`, `Include`, `OrderBy`. Mas LINQ é C#: a
  consulta é compilada com a aplicação e roda só lá. A consulta do Prisma é um objeto de TypeScript, a do SQLAlchemy
  um de Python.
- **Uma consulta do λORM é um texto**, curto e legível, que significa o mesmo em todo lugar: o corpo de
  `POST /execute`, o argumento de `dgw execute`, a ferramenta `orm_execute` do MCP, uma mensagem por WebSocket, e
  `execute` nos [clientes](../clients/index.md) de Node.js, Java, C#, Python, Go e Rust. Um agente de IA a escreve como
  uma pessoa. GraphQL também é um texto, e qualquer linguagem o envia: essa é a força do Hasura e do GraphQL em geral.
  O λORM acrescenta expressões sobre o domínio (aritmética, funções, `groupBy`, `having`, campos calculados em `map`)
  e as escritas (`insert`, `update`, `delete`, `bulkInsert`, `upsert`) na mesma linguagem.
- **Com a ajuda do editor.** No Node.js uma consulta pode ser escrita como uma lambda de JavaScript
  (`gateway.execute(() => Orders.filter(…))`), tipada pelo modelo que o `dgw build` gera: o IntelliSense completa as
  entidades, suas propriedades e relações e as funções do λORM, e um nome errado é um erro de compilação
  ([em TypeScript e JavaScript](../queries/Query-Language.md#transparent-in-typescript-and-javascript)). O [editor de consultas do IDE](../ide/Queries.md) faz o mesmo enquanto você digita, a partir
  do esquema, e marca os erros.
- **Os valores viajam à parte**, como variáveis: o λORM sempre os envia como parâmetros da sentença, nunca dentro dela.

A linguagem completa está em [Consultas](../queries/Query-Language.md).

## ORMs {#orms}

| Produto | Linguagem | Como se escreve uma consulta | Bancos de dados (segundo a sua documentação) |
| --- | --- | --- | --- |
| [Prisma](https://www.prisma.io/docs) | TypeScript, JavaScript | objetos do Prisma Client; SQL com `$queryRaw` | PostgreSQL, MySQL, MariaDB, SQL Server, SQLite, CockroachDB, MongoDB |
| [TypeORM](https://typeorm.io) | TypeScript, JavaScript | opções de find, um query builder; SQL | MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, SQLite, CockroachDB, MongoDB e outros |
| [Hibernate / JPA](https://hibernate.org/orm/) | Java, Kotlin | JPQL / HQL, a Criteria API; SQL | a maioria dos bancos SQL |
| [Entity Framework Core](https://learn.microsoft.com/ef/core/) | C#, .NET | LINQ; SQL | SQL Server, SQLite, PostgreSQL, MySQL, Oracle, Cosmos DB e outros, por provedores |
| [SQLAlchemy](https://www.sqlalchemy.org) | Python | a sua linguagem de expressões SQL e o seu ORM; SQL | a maioria dos bancos SQL |
| [GORM](https://gorm.io) | Go | métodos encadeados com condições como texto SQL (`Where("country = ?", c)`) | MySQL, PostgreSQL, SQLite, SQL Server e outros |
| [Diesel](https://diesel.rs), [SeaORM](https://www.sea-ql.org/SeaORM/) | Rust | um query builder (o do Diesel é verificado pelo compilador) | PostgreSQL, MySQL, SQLite |
| **λORM** | qualquer uma, pelo Data Gateway | uma linguagem de expressões lambda, um texto | servidores SQL, data warehouses, embutidos, séries temporais, documentos, chave-valor, busca de texto, APIs REST e gRPC ([a lista](#engines)) |

O que o λORM faz de diferente:

- **Uma linguagem para cada linguagem de aplicação.** Um ORM tem uma linguagem por plataforma: uma equipe com serviços
  em Java, Python e Go escreve a mesma consulta três vezes, com três ORMs. Com o Data Gateway é um texto, e o código do
  domínio para cada linguagem é gerado por [`dgw build`](../clients/cli/Build.md), com
  [consultas tipadas](../usage/TypedQueries.md) verificadas pelo compilador em Java, Kotlin, C#, Go e Rust.
- **O domínio à parte do armazenamento.** O esquema diz o que são os dados (`domain`), como se chamam em cada banco
  (`mappings`), onde estão (`sources`), quais fontes têm quais entidades (`stages`) e o que cada chamador vê (`views` e
  os seus papéis). Um ORM costuma mapear uma classe para uma tabela de um banco de dados.
- **Vários bancos de dados em uma consulta, SQL e NoSQL.** Pedidos no MongoDB, clientes no PostgreSQL, produtos no
  MySQL: uma consulta, e o λORM a divide por fonte e junta os resultados ([entre fontes](../queries/CrossSource.md)).
  Um ORM trabalha sobre uma conexão de cada vez.
- **Uma consulta por relação, nunca uma por linha.** Um include lê as chaves do nível de cima em uma consulta; o N+1
  de uma relação lazy não acontece.
- **A segurança não está em cada aplicação.** Os papéis das views (o que cada um lê e escreve, quais linhas, quais
  propriedades mascaradas) são verificados pelo gateway em cada transporte.

Onde os ORMs são mais fortes:

- **Maturidade e ecossistema.** Hibernate, EF Core, SQLAlchemy e Prisma têm anos de uso em produção, comunidades
  grandes, livros, integrações e suporte. O λORM e o Data Gateway são jovens.
- **Sem um salto de rede.** Um ORM fala direto com o banco de dados; pelo gateway cada chamada é uma requisição a mais
  (HTTP ou WebSocket, JSON). O [lab de JPA](../clients/java/Comparison.md#by-query) mede isso: ler uma linha de cada vez
  custa mais pelo gateway, enquanto uma relação lazy custa menos viagens.
- **Migrações.** Prisma Migrate, EF Core Migrations, Alembic, Flyway e Liquibase com Hibernate são ferramentas
  maduras. O λORM tem `push`, `pull`, `migrate` e `seed` com uma prévia
  ([Sincronização](../schema/SchemaSynchronization.md)), mais simples e mais novos.
- **SQL quando você precisa.** Todos os ORMs acima deixam você escrever SQL. O Data Gateway aceita só consultas do
  λORM (e os procedimentos e funções que o esquema declara, com `POST /call/{name}`).
- **Rastreamento de mudanças.** Hibernate e EF Core rastreiam as mudanças dos objetos carregados e as escrevem no
  final (unit of work). Os clientes do gateway escrevem explicitamente, exceto os
  [provedores de JPA](../clients/java/Jpa.md) de Java.

## Data gateways e APIs de dados {#data-gateways}

| Produto | O que publica | Consulta | Bancos de dados (segundo a sua documentação) | Segurança |
| --- | --- | --- | --- | --- |
| [Hasura](https://hasura.io/docs/2.0/) | uma API GraphQL das tabelas, com relações entre fontes (remote relationships) | GraphQL | PostgreSQL e outros (SQL Server, BigQuery, …) | papéis com filtros de linhas e permissões por coluna |
| [PostgREST](https://postgrest.org) | uma API REST de um esquema do PostgreSQL | a URL (`select`, filtros, embedding por chaves estrangeiras) | PostgreSQL | os papéis do PostgreSQL e a sua row level security |
| [Supabase](https://supabase.com/docs) | uma plataforma sobre PostgreSQL: a sua API de dados (PostgREST, e GraphQL), auth, storage, realtime | a URL, ou GraphQL | PostgreSQL | row level security |
| [Data API builder](https://learn.microsoft.com/azure/data-api-builder/) | REST e GraphQL a partir de um arquivo de configuração; um servidor MCP (SQL MCP Server, desde 1.7) | filtros REST (tipo OData), GraphQL | SQL Server, Azure SQL, PostgreSQL, MySQL, Cosmos DB | papéis com permissões e políticas por entidade |
| Federação de GraphQL ([Apollo Federation](https://www.apollographql.com/docs/federation/), …) | um grafo composto de serviços que você escreve (subgrafos) | GraphQL | o que cada serviço usar | em cada serviço, ou no router |
| **Data Gateway** | os esquemas do λORM por REST, WebSocket e MCP | λORM, o mesmo texto em cada transporte | de todo tipo, SQL e NoSQL, vários em uma consulta ([a lista](#engines)) | usuários com papéis das views do λORM: entidades, ações, linhas, propriedades mascaradas |

O que o Data Gateway faz de diferente:

- **Uma linguagem de consultas, não uma seleção.** Uma URL do PostgREST ou uma seleção de GraphQL escolhem campos,
  filtros e relações. Uma consulta do λORM também calcula: expressões, funções, agrupamento e agregados, e as escritas,
  na mesma linguagem. Os scripts rodam várias consultas em uma transação, e as transações interativas abrangem várias
  chamadas.
- **Um domínio, não as tabelas.** PostgREST e Data API builder publicam as tabelas (ou as entidades nomeadas na
  configuração) de um banco de dados; o esquema do λORM é um domínio mapeado para um ou vários bancos, com stages para
  desenvolvimento e produção.
- **SQL e NoSQL em uma consulta.** MongoDB, os motores SQL e as APIs, unidos pelo λORM. O Hasura junta entre fontes
  com remote relationships; a federação junta entre serviços que você escreve.
- **Três transportes, um conjunto de papéis.** REST (com OpenAPI), WebSocket (JSON-RPC) e [MCP](Mcp.md) para agentes
  de IA servem os mesmos esquemas, e o papel de um usuário é o mesmo em todos.
- **As ferramentas de uma equipe.** Uma [IDE](../ide/index.md) (web ou desktop) para explorar, consultar, desenhar e
  administrar os esquemas, [`dgw`](../clients/cli/index.md) para terminais e pipelines, e clientes em seis linguagens
  com uma API.

Onde os outros são mais fortes:

- **Maturidade, hospedagem e comunidade.** Hasura e Supabase são usados em produção por muitas equipes, com ofertas
  gerenciadas na nuvem, comunidades grandes e integrações. O Data API builder tem o respaldo da Microsoft e é integrado
  ao Azure.
- **Tempo real.** O Hasura tem subscriptions de GraphQL e event triggers, e o realtime do Supabase também vê o que
  outras aplicações escrevem no banco de dados. As [assinaturas](Changes.md#subscriptions) do Data Gateway só veem as
  escritas feitas por meio dele, e ele ainda não entrega as mudanças a outros sistemas (webhook, Kafka)
  ([abaixo](#not-yet)).
- **O ecossistema de GraphQL.** Bibliotecas cliente com caches, geradores de código e ferramentas funcionam com
  qualquer API GraphQL.
- **A segurança no banco de dados.** PostgREST e Supabase se apoiam nos papéis e na row level security do PostgreSQL:
  um conjunto de regras, também para quem se conecta direto ao banco. Os papéis do λORM são verificados pelo gateway,
  não pelo banco de dados.
- **A federação compõe serviços**, com a sua própria lógica, não só bancos de dados.

## Os motores {#engines}

Os dialetos do λORM, por tipo: o valor de `dialect:` em uma fonte do esquema. Uma consulta pode ler entidades de
vários deles.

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
| APIs | `Http` (REST), `Grpc`, `Mcp` (as ferramentas de um servidor MCP) |

\* Em desenvolvimento: veja [o estado de cada dialeto](../schema/Engines.md#dialects).

E 411 [produtos conhecidos](../schema/KnownSchemas.md) (Keycloak, Grafana, Odoo…) vêm com o seu esquema: as suas
entidades, o seu mapping e consultas de exemplo, para lê-los sem modelar as suas tabelas.

Veja [λORM](LambdaOrm.md#dialects) e [Motores](../schema/Engines.md).

## Os clientes {#clients}

A mesma consulta e os mesmos papéis a partir de:

| Forma | O quê |
| --- | --- |
| Bibliotecas cliente | [Node.js](../clients/node/index.md), [Java](../clients/java/index.md) (e Kotlin, JPA), [Python](../clients/python/index.md), [Go](../clients/go/index.md), [C#](../clients/csharp/index.md), [Rust](../clients/rust/index.md): uma API sobre REST, WebSocket e MCP |
| Linha de comando | [`dgw`](../clients/cli/index.md), para terminais, scripts e pipelines |
| HTTP | a [API REST](Rest.md), com OpenAPI, de qualquer linguagem; e o [WebSocket](WebSocket.md) (JSON-RPC) |
| MCP | [MCP](Mcp.md), para agentes de IA |

## Escrito em Rust {#rust}

O λORM e o Data Gateway são escritos em Rust: um binário, `data-gateway`, na imagem
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), com o λORM e os seus drivers dentro.
Não há um runtime para instalar nem workers para iniciar: cada esquema roda no mesmo processo, em todos os núcleos.
Uma consulta é compilada uma vez e guardada, o banco de dados faz o trabalho, e uma leitura grande vai em streaming
com a memória de um lote. Veja [Desempenho](../Performance.md).

## Ainda não disponível {#not-yet}

O que o Data Gateway (9.53.0) ainda não faz. Uma seção da configuração que ele não suporta é avisada no seu log ao
iniciar, nunca ignorada em silêncio.

| Área | Ainda não disponível |
| --- | --- |
| Transportes | o MCP com estado (`Mcp-Session-Id`); `trustedProxies`, `rateLimit` (as consultas por minuto de um usuário são [do seu papel](Security.md#roles)), `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes`, `mcp.pageSize` e a compressão; desligar o Swagger ou o AsyncAPI |
| Segurança | a expiração das chaves (`expiresAt`); auditar os logins e logouts de `management` |
| Administração | escrever arquivos de `data/` e `src/`; `files.zip`; quanto um comando pode demorar (`admin.commandTimeoutMs`), e limites próprios de uma consulta nomeada (`orm.schemas[].queries`); levar o estado a outro banco de dados ou mapping (`persist`); a observabilidade e o outbox pela administração; recarregar um schema quando os seus arquivos mudam no disco (só uma escrita pela administração o recarrega) |
| Runtime | `queue` (execuções enfileiradas, Kafka: 501), o despachante do `outbox` (o λORM ainda escreve os seus eventos, e os listeners funcionam), aprovações de escritas, `cache`, `cluster` (Valkey), `runtime` |

CQRS com um [listener](../schema/SchemaExample-Listener.md) funciona. [CQRS com Kafka](../usage/CqrsKafka.md) ainda
não está disponível. As [assinaturas](Changes.md#subscriptions) funcionam: cada réplica avisa das escritas feitas por
ela.

## Quando escolher outra coisa {#choose}

- A sua aplicação está em uma linguagem, fala com um banco de dados, e você quer o ORM do seu ecossistema, as suas
  migrações e a sua comunidade: um ORM.
- Você quer uma API GraphQL com subscriptions, ou uma plataforma gerenciada com auth e storage: Hasura ou Supabase.
- Os seus dados são um PostgreSQL e a sua segurança já são os seus papéis e a sua row level security: PostgREST.
- Você está no Azure com SQL Server ou Cosmos DB: Data API builder.

O Data Gateway se encaixa quando várias aplicações, em várias linguagens, e agentes de IA compartilham um domínio
sobre um ou vários bancos de dados, com uma linguagem de consultas e um conjunto de papéis.

Como o trabalho se divide entre o gateway e os serviços que o consomem, e os seus limites:
[Gateway ou ORM](GatewayOrOrm.md).
