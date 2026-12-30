# Labs {#labs}

The labs are complete, runnable examples of the Data Gateway: each one has its schema (`lambdaORM.yaml`), the
configuration of the gateway, a `docker-compose.yaml` with the gateway and its databases, and the code of its
application, step by step in its README. They use the image `flaviorita/data-gateway` and `dgw`; how they are set up is in
[Usage](../usage/Usage.md#run-the-gateway).

The labs of each client are in the [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) repository, with the [tests](#tests);
some larger ones, made to test the gateway, are in the [data-gateway repository](#labs-of-the-data-gateway-repository).

## dgw {#dgw}

[labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli): the gateway from the command line, with [dgw](../clients/cli/index.md).

| Lab | What it shows |
| --- | --- |
| [01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | The commands of `dgw`; a schema served by the gateway; a bulk insert from a file; export and import. |
| [02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | Entities that extend abstract ones; queries from `dgw`: filters, includes, projections and groups. |
| [03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | Two sources with different mappings and two stages (`--stage`); export one stage and import it into another. |
| [04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | A stage whose entities are in different databases; `dgw plan` shows which database runs each part of a query. |
| [05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | The Northwind database: tables and columns with spaces, composite keys; queries with `--var` and `-o table`. |
| [06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | Northwind in MariaDB, PostgreSQL and MongoDB: queries that read from several at once. |
| [07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | Several sources and several stages: the same query gives the same result in one source or in several. |
| [08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | [CQRS](../usage/Cqrs.md): stages `default`, `insights` and `cqrs`, and a listener that keeps `insights` in step. |
| [09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | The gateway as a service (REST, WebSocket, MCP): queries, plans, models and constraints from `dgw` and `curl`. |
| [10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` and `dgw fetch`: what a database has, and how it differs from the schema. |
| [11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull`: what a database has, brought to the schema. |
| [12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect`: the entities of a JSON in the schema, and their tables. |
| [13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate`: entities, tables and data of a JSON in one command. |

## The clients {#clients}

The labs of the clients are the same in every language: [Node.js](../clients/node/index.md), [Java](../clients/java/index.md)
(and Kotlin, with the Java client), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md)
and [Rust](../clients/rust/index.md). Each one connects to the gateway with its client and uses the code `dgw build` writes for
its language.

| Lab | What it shows | Node.js | Java | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-basic | Serve a schema, `dgw build` the model, and a first query with the client. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) |
| 02-queries | Several queries: includes, fields, sorts, pages and groups. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) |
| 03-repository | The repositories of `dgw build`: insert an entity with its relations, get it, update it, delete it. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) |
| 04-repository-query | Queries built from a repository by their clauses: a bulk insert, a filter, a projection, an order. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) |
| 05-transaction | Several writes in one [transaction](../usage/Transaction.md), with a [script](../usage/Script.md); a script that fails leaves nothing written. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) |
| 06-typed-query | [Typed queries](../usage/TypedQueries.md): built with the model, checked by the compiler; the values go as variables. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) |
| 10-fetch | The administration from the application: the structure of a database, and how it differs from the schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) |
| 11-pull | The command `pull` from the application: its preview and its job. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) |
| 12-introspect | The command `introspect` from the application: the entities of some data in the schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) |
| 13-incorporate | The command `incorporate` from the application: entities, tables and data, then queried. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) |

Java also has two labs of JPA:

- [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): Jakarta Persistence 3.2 with the provider of the Data Gateway instead of Hibernate and JDBC; `dgw build -l java --jpa` writes the entities.
- [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): a Spring Boot application with `JpaRepository`, derived queries and `@Transactional` on the gateway, through the starter of its provider.

## Tests {#tests}

The folder [test](https://github.com/lambda-orm/data-gateway-labs/tree/main/test) of data-gateway-labs has the automatic tests of the gateway. Each one runs in Docker with one
command, by itself, and leaves a report: they are also labs to see the gateway with your engine or your language.

```sh
./test/dialects/postgres/start --wait     # one test, about 30 seconds
./test/all                                # the dialects and the clients, with a summary: about an hour
```

They need only Docker with Compose, `bash` and `flock` (Linux). [The cases](https://github.com/lambda-orm/data-gateway-labs/blob/main/test/CASES.md) says what each one runs and what it has to answer.

### The engines {#tests-engines}

[test/dialects](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects): the same 78 cases on 22 database engines.

| Engine | What it checks |
| --- | --- |
| [PostgreSQL 17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/postgres) | the reference of the relational engines |
| [MySQL 8.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mysql) | its types, and at most 65 535 parameters in a statement |
| [MariaDB 11.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mariadb) | that it answers the same as MySQL, with its own dialect |
| [SQL Server 2022](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/sqlserver) | its paging, its types and its errors |
| [Oracle 23ai Free](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/oracle) | its reserved names, its dates, and an empty text that is a null |
| [MongoDB 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mongodb) | the queries as aggregation pipelines, the relations as `$lookup`, and transactions |
| [TimescaleDB](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/timescaledb) | that the extension changes nothing of what works on PostgreSQL |
| [Greenplum 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/greenplum) | the protocol of PostgreSQL on a distributed engine, that doesn't check the foreign keys |
| [CrateDB 5.10](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cratedb) | the protocol of PostgreSQL without transactions, and writes that are read a second later |
| [H2 2.3](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/h2) | the protocol of PostgreSQL on an engine of Java |
| [libSQL](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/libsql) | the dialect of SQLite over HTTP, with its limit in the size of an answer |
| [FerretDB 2.1](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/ferretdb) | the protocol of MongoDB on top of PostgreSQL |
| [Redis 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/redis) | that λORM filters, sorts and aggregates by itself on a key-value engine |
| [Valkey 8](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/valkey) | that it answers the same as Redis |
| [etcd 3.5](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/etcd) | the same on the key-value engine of Kubernetes |
| [CouchDB 3.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchdb) | documents over HTTP, with their revisions |
| [Couchbase 7.6](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchbase) | documents in a keyspace, through its query service |
| [Elasticsearch 8.17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/elasticsearch) | an index of search as a database: its mapping and its refresh |
| [OpenSearch 2.18](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/opensearch) | that it answers the same as Elasticsearch |
| [Solr 9.7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/solr) | a core of search: its schema and its commits |
| [DynamoDB (dynamodb-local)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/dynamodb) | tables by key, with the version AWS gives to develop |
| [Azure Cosmos DB (emulator)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cosmosdb) | documents in a container, with its emulator |

### The languages {#tests-languages}

| Test | What it shows | dgw | Node.js | Java | JPA | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [clients](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients) | the 78 cases with each client: every one gives the same result | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/dgw) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/rust) |
| [performance](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance) | large queries, up to a million rows: the time, the memory and the CPU of each language | — | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-client) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/rust) |

### The comparison with other ORMs {#tests-comparison}

[test/comparison](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): the same queries with λORM and with the ORMs of each language. The results are in
[Performance](../Performance.md) and in the comparison of each client.

| Lab | Against | Results |
| --- | --- | --- |
| [Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java) | Hibernate, and the JPA provider of the gateway | [comparison](../clients/java/Comparison.md) |
| [Java, writes](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java-writes) | the writes with the client, with JPA and with Hibernate | [comparison](../clients/java/Comparison.md) |
| [Node.js](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node) | Prisma, TypeORM | [comparison](../clients/node/Comparison.md) |
| [Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python) | SQLAlchemy | [comparison](../clients/python/Comparison.md) |
| [C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp) | EF Core | [comparison](../clients/csharp/Comparison.md) |
| [Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go) | GORM | [comparison](../clients/go/Comparison.md) |
| [Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust) | Diesel, SeaORM | [comparison](../clients/rust/Comparison.md) |
| [Rust, λORM inside the program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust-direct) | λORM as an ORM of Rust, without the gateway | [comparison](../clients/rust/Comparison.md) |

### Concurrency {#tests-concurrency}

[test/concurrency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency): many calls at the same time against one or several replicas, behind a balancer.

| Lab | What it shows |
| --- | --- |
| [load](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/load) | one replica with more and more calls at the same time: how much it answers well |
| [scale](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/scale) | the same load with 1, 2 and 4 replicas: how much more they answer |
| [elastic](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/elastic) | with a constant load, replicas are added, taken out and killed: the gateway changes its size without a stop |
| [consistency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/consistency) | writes at the same time on the same data, from 3 replicas: nothing is lost nor duplicated |

## Labs of the data-gateway repository {#labs-of-the-data-gateway-repository}

The [data-gateway repository](https://github.com/lambda-orm/data-gateway) has larger labs under `lab/`, made to
test and measure the gateway while it is developed. They run from a checkout of that repository, not from the published
packages alone; some READMEs are in Spanish.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H at scale factor 10 in PostgreSQL 17 (60 million lines): λORM in streaming up to 60 million
  rows, with the memory and the pool watched, and the gateway with the IDE and Grafana (`npm run stress`,
  `npm run ide`). Its gateway is compiled from the source of the repository, with the crates of λORM from crates.io
  (the first start takes some minutes); its comparison with JPA (`jpa/run.sh`) uses the image
  `flaviorita/data-gateway:latest`. [Its configuration](https://github.com/lambda-orm/data-gateway-lab-tpch-config) is an example of one kept in a
  [repository](../data-gateway/Configuration.md#repository): the settings of the gateway, the schema and the workbench.
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): The gateway (`flaviorita/data-gateway:9.38.2`) and the IDE (built from the source when it starts) on the
  databases of Ilusor Cloud, with its schema, views, roles and users, plus observability (Prometheus, OpenTelemetry,
  Tempo, Loki, Grafana) and performance tests. It needs Ilusor Cloud's databases: it can't run without them.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): The gateway (`flaviorita/data-gateway` 9.38.2) and the IDE (`flaviorita/data-gateway-ide` 1.38.1) in
  Kubernetes with Helm, on PostgreSQL with the `employees` database of Neon, the infrastructure made with Terraform and
  Ansible. **Under construction**: today the lab in Docker and its `k3s` target work; the Azure targets are planned.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): A Spring Boot 3.5 shop with Spring Data JPA run unchanged on the JPA provider of the gateway
  and on Hibernate, against the same PostgreSQL, with a report side by side (`lab/spring-jpa/run.sh`). It needs the
  provider installed from the repository (`client-java`); the gateway is `flaviorita/data-gateway:latest`
  (`DATA_GATEWAY_IMAGE` for another tag).
- **[Concurrency](https://github.com/lambda-orm/data-gateway/tree/main/lab/concurrency)** (`lab/concurrency`): Many different queries at the same time against the gateway of an image, more and more, up to
  where it stops answering well, on a shop with its own PostgreSQL. It takes your own queries too (`./lab.sh up`,
  `./lab.sh run`). It needs Docker, Node.js and Rust.
- **[RNAcentral](https://github.com/lambda-orm/data-gateway/tree/main/lab/rnacentral)** (`lab/rnacentral`): The gateway and the IDE on a real public database, the PostgreSQL of RNAcentral (EMBL-EBI), read
  only: to try the [wizard of the IDE](../ide/SourceWizard.md) that takes the entities from a database, with a user for
  each role (`lab/rnacentral/lab.sh start`). It needs access to the internet.
- **[Two gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): The gateway in Rust (`flaviorita/data-gateway:9.38.2`) and the former one in Node.js side by side
  on the same Northwind, and one IDE with a connection to each.
