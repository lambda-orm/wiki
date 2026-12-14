# Labs {#labs}

The labs are complete, runnable examples of the Data Gateway: each one has its schema (`lambdaORM.yaml`), the
configuration of the gateway, a `docker-compose.yaml` with the gateway and its databases, and the code of its
application, step by step in its README. They use the image `flaviorita/data-gateway` and `dgw`; how they are set up is in
[Usage](../usage/Usage.md#run-the-gateway).

The labs of each client are in the [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) repository;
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

## Labs of the data-gateway repository {#labs-of-the-data-gateway-repository}

The [data-gateway repository](https://github.com/lambda-orm/data-gateway) has larger labs under `lab/`, made to
test and measure the gateway while it is developed. They run from a checkout of that repository, not from the published
packages alone; some READMEs are in Spanish.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H at scale factor 10 in PostgreSQL 17 (60 million lines): λORM in streaming up to 60 million
  rows, with the memory and the pool watched; and the gateway on Node and on Rust side by side, with the IDE and Grafana
  (`npm run stress`, `npm run ide`). Its stress tests run on `@lambdaorm/lib`, and its Rust gateway is built from the
  source, which needs the sources of the λORM engine (not public).
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): The gateway and the IDE on the databases of Ilusor Cloud, with its schema, views, roles and users,
  plus observability (Prometheus, OpenTelemetry, Tempo, Loki, Grafana) and performance tests. It needs Ilusor Cloud's
  databases: it can't run without them.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): The gateway and the IDE in Kubernetes with Helm, on PostgreSQL with the `employees`
  database of Neon, the infrastructure made with Terraform and Ansible. **Under construction**: today the lab in Docker and
  its `k3s` target work; the Azure targets are planned.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): A Spring Boot 3.5 shop with Spring Data JPA run unchanged on the JPA provider of the gateway
  and on Hibernate, against the same PostgreSQL, with a report side by side (`lab/spring-jpa/run.sh`). It needs the
  provider installed from the repository (`client-java`).
- **[Two gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): The gateway on Node and the one on Rust on the same Northwind, from one configuration,
  each on its own ports, and one IDE connected to both. It pins older images (gateway 9.0.1, Node gateway 8.3.0, IDE
  1.13.2): the Node gateway is archived.

!!! note
    The labs of `@lambdaorm/lib` and of the `lambdaorm` command
    ([lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs)) are of the deprecated Node library: the labs above
    are their versions on the Data Gateway.
