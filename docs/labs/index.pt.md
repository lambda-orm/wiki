# Labs {#labs}

Os labs são exemplos completos e executáveis do Data Gateway: cada um tem seu schema (`lambdaORM.yaml`), a
configuração do gateway, um `docker-compose.yaml` com o gateway e seus bancos de dados, e o código da sua aplicação,
passo a passo no seu README. Usam a imagem `flaviorita/data-gateway` e o `dgw`; como são preparados está em
[Uso](../usage/Usage.md#run-the-gateway).

Os labs de cada cliente estão no repositório [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs), com os [testes](#tests);
alguns maiores, feitos para testar o gateway, estão no [repositório data-gateway](#labs-of-the-data-gateway-repository).

## dgw {#dgw}

[labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli): o gateway pela linha de comando, com o [dgw](../clients/cli/index.md).

| Lab | O que mostra |
| --- | --- |
| [01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | Os comandos do `dgw`; um schema servido pelo gateway; um bulk insert a partir de um arquivo; exportar e importar. |
| [02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | Entidades que estendem outras abstratas; consultas pelo `dgw`: filtros, includes, projeções e agrupamentos. |
| [03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | Duas fontes com mappings diferentes e dois stages (`--stage`); exportar um stage e importá-lo em outro. |
| [04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | Um stage cujas entidades estão em bancos diferentes; `dgw plan` mostra qual banco executa cada parte de uma consulta. |
| [05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | O banco Northwind: tabelas e colunas com espaços, chaves compostas; consultas com `--var` e `-o table`. |
| [06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | Northwind em MariaDB, PostgreSQL e MongoDB: consultas que leem de vários ao mesmo tempo. |
| [07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | Várias fontes e vários stages: a mesma consulta dá o mesmo resultado em uma fonte ou em várias. |
| [08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | [CQRS](../usage/Cqrs.md): os stages `default`, `insights` e `cqrs`, e um listener que mantém `insights` em dia. |
| [09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | O gateway como serviço (REST, WebSocket, MCP): consultas, planos, modelos e restrições pelo `dgw` e pelo `curl`. |
| [10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` e `dgw fetch`: o que um banco tem, e em que difere do schema. |
| [11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull`: o que um banco tem, levado ao schema. |
| [12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect`: as entidades de um JSON no schema, e suas tabelas. |
| [13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate`: entidades, tabelas e dados de um JSON em um só comando. |

## Os clientes {#clients}

Os labs dos clientes são os mesmos em cada linguagem: [Node.js](../clients/node/index.md), [Java](../clients/java/index.md)
(e Kotlin, com o cliente de Java), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md)
e [Rust](../clients/rust/index.md). Cada um se conecta ao gateway com seu cliente e usa o código que o `dgw build` escreve
para sua linguagem.

| Lab | O que mostra | Node.js | Java | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-basic | Servir um schema, o modelo com `dgw build` e uma primeira consulta com o cliente. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) |
| 02-queries | Várias consultas: includes, campos, ordenação, páginas e agrupamentos. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) |
| 03-repository | Os repositórios do `dgw build`: inserir uma entidade com suas relações, obtê-la, atualizá-la, apagá-la. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) |
| 04-repository-query | Consultas construídas a partir de um repositório por suas cláusulas: um bulk insert, um filtro, uma projeção, uma ordem. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) |
| 05-transaction | Várias escritas em uma [transação](../usage/Transaction.md), com um [script](../usage/Script.md); um script que falha não deixa nada escrito. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) |
| 06-typed-query | [Consultas tipadas](../usage/TypedQueries.md): construídas com o modelo, verificadas pelo compilador; os valores vão como variáveis. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) |
| 10-fetch | A administração pela aplicação: a estrutura de um banco, e em que difere do schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) |
| 11-pull | O comando `pull` pela aplicação: sua prévia e seu job. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) |
| 12-introspect | O comando `introspect` pela aplicação: as entidades de alguns dados no schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) |
| 13-incorporate | O comando `incorporate` pela aplicação: entidades, tabelas e dados, depois consultados. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) |

Java tem também dois labs de JPA:

- [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): Jakarta Persistence 3.2 com o provedor do Data Gateway no lugar do Hibernate e do JDBC; `dgw build -l java --jpa` escreve as entidades.
- [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): uma aplicação Spring Boot com `JpaRepository`, consultas derivadas e `@Transactional` sobre o gateway, pelo starter do seu provedor.

## Testes {#tests}

A pasta [test](https://github.com/lambda-orm/data-gateway-labs/tree/main/test) de data-gateway-labs tem os testes automáticos do gateway. Cada um roda em Docker com um comando,
sozinho, e deixa um relatório: também servem de labs para ver o gateway com o seu motor ou a sua linguagem.

```sh
./test/dialects/postgres/start --wait     # um teste, uns 30 segundos
./test/all                                # os dialetos e os clientes, com um resumo: cerca de uma hora
```

Precisam só de Docker com Compose, `bash` e `flock` (Linux). [Os casos](https://github.com/lambda-orm/data-gateway-labs/blob/main/test/CASES.md) diz o que cada um executa e o que tem de responder.

### Os motores {#tests-engines}

[test/dialects](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects): os mesmos 78 casos em 22 motores de banco de dados.

| Motor | O que verifica |
| --- | --- |
| [PostgreSQL 17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/postgres) | a referência dos motores relacionais |
| [MySQL 8.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mysql) | seus tipos, e no máximo 65 535 parâmetros por sentença |
| [MariaDB 11.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mariadb) | que responde o mesmo que o MySQL, com seu próprio dialeto |
| [SQL Server 2022](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/sqlserver) | sua paginação, seus tipos e seus erros |
| [Oracle 23ai Free](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/oracle) | seus nomes reservados, suas datas, e um texto vazio que é um null |
| [MongoDB 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mongodb) | as consultas como pipelines de agregação, as relações como `$lookup`, e as transações |
| [TimescaleDB](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/timescaledb) | que a extensão não muda nada do que funciona no PostgreSQL |
| [Greenplum 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/greenplum) | o protocolo do PostgreSQL em um motor distribuído, que não verifica as chaves estrangeiras |
| [CrateDB 5.10](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cratedb) | o protocolo do PostgreSQL sem transações, e gravações que se leem um segundo depois |
| [H2 2.3](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/h2) | o protocolo do PostgreSQL em um motor de Java |
| [libSQL](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/libsql) | o dialeto do SQLite por HTTP, com seu limite no tamanho de uma resposta |
| [FerretDB 2.1](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/ferretdb) | o protocolo do MongoDB sobre o PostgreSQL |
| [Redis 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/redis) | que o λORM filtra, ordena e agrega por conta própria em um motor chave-valor |
| [Valkey 8](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/valkey) | que responde o mesmo que o Redis |
| [etcd 3.5](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/etcd) | o mesmo no motor chave-valor do Kubernetes |
| [CouchDB 3.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchdb) | documentos por HTTP, com suas revisões |
| [Couchbase 7.6](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchbase) | documentos em um keyspace, pelo seu serviço de consultas |
| [Elasticsearch 8.17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/elasticsearch) | um índice de busca como banco de dados: seu mapping e seu refresh |
| [OpenSearch 2.18](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/opensearch) | que responde o mesmo que o Elasticsearch |
| [Solr 9.7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/solr) | um core de busca: seu esquema e seus commits |
| [DynamoDB (dynamodb-local)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/dynamodb) | tabelas por chave, com a versão que a AWS oferece para desenvolver |
| [Azure Cosmos DB (emulador)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cosmosdb) | documentos em um contêiner, com seu emulador |

### As linguagens {#tests-languages}

| Teste | O que mostra | dgw | Node.js | Java | JPA | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [clients](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients) | os 78 casos com cada cliente: todos dão o mesmo resultado | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/dgw) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/rust) |
| [performance](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance) | consultas grandes, até um milhão de linhas: o tempo, a memória e a CPU de cada linguagem | — | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-client) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/rust) |

### A comparação com outros ORMs {#tests-comparison}

[test/comparison](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): as mesmas consultas com λORM e com os ORMs de cada linguagem. Os resultados estão em
[Desempenho](../Performance.md) e na comparação de cada cliente.

| Lab | Contra | Resultados |
| --- | --- | --- |
| [Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java) | Hibernate, e o provedor de JPA do gateway | [comparação](../clients/java/Comparison.md) |
| [Java, gravações](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java-writes) | as gravações com o cliente, com JPA e com Hibernate | [comparação](../clients/java/Comparison.md) |
| [Node.js](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node) | Prisma, TypeORM | [comparação](../clients/node/Comparison.md) |
| [Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python) | SQLAlchemy | [comparação](../clients/python/Comparison.md) |
| [C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp) | EF Core | [comparação](../clients/csharp/Comparison.md) |
| [Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go) | GORM | [comparação](../clients/go/Comparison.md) |
| [Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust) | Diesel, SeaORM | [comparação](../clients/rust/Comparison.md) |
| [Rust, λORM dentro do programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust-direct) | λORM como ORM de Rust, sem o gateway | [comparação](../clients/rust/Comparison.md) |

### Concorrência {#tests-concurrency}

[test/concurrency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency): muitas chamadas ao mesmo tempo contra uma ou várias réplicas, atrás de um balanceador.

| Lab | O que mostra |
| --- | --- |
| [load](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/load) | uma réplica com cada vez mais chamadas ao mesmo tempo: quanto responde bem |
| [scale](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/scale) | a mesma carga com 1, 2 e 4 réplicas: quanto mais respondem |
| [elastic](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/elastic) | com uma carga constante, réplicas são adicionadas, retiradas e mortas: o gateway muda de tamanho sem parar |
| [consistency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/consistency) | gravações ao mesmo tempo sobre os mesmos dados, a partir de 3 réplicas: nada se perde nem se duplica |

## Labs do repositório data-gateway {#labs-of-the-data-gateway-repository}

O [repositório data-gateway](https://github.com/lambda-orm/data-gateway) tem labs maiores em `lab/`, feitos para
testar e medir o gateway enquanto ele é desenvolvido. Rodam a partir de uma cópia desse repositório, não só com os
pacotes publicados; alguns README estão em espanhol.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H com fator de escala 10 em PostgreSQL 17 (60 milhões de linhas): λORM em streaming até 60
  milhões de linhas, observando a memória e o pool, e o gateway com a IDE e o Grafana (`npm run stress`,
  `npm run ide`). Seu gateway é compilado a partir do código do repositório, com as crates do λORM do crates.io (o
  primeiro início leva alguns minutos); sua comparação com JPA (`jpa/run.sh`) usa a imagem
  `flaviorita/data-gateway:latest`. [Sua configuração](https://github.com/lambda-orm/data-gateway-lab-tpch-config) é um exemplo de uma guardada em um
  [repositório](../data-gateway/Configuration.md#repository): os ajustes do gateway, o esquema e o workbench.
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): O gateway (`flaviorita/data-gateway:9.38.2`) e a IDE (construída a partir do código ao iniciar) sobre
  os bancos do Ilusor Cloud, com seu schema, views, papéis e usuários, mais observabilidade (Prometheus, OpenTelemetry,
  Tempo, Loki, Grafana) e testes de desempenho. Precisa dos bancos do Ilusor Cloud: sem eles não roda.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): O gateway (`flaviorita/data-gateway` 9.38.2) e a IDE (`flaviorita/data-gateway-ide` 1.38.1) em
  Kubernetes com Helm, sobre PostgreSQL com o banco `employees` da Neon, com a infraestrutura criada com Terraform e
  Ansible. **Em construção**: hoje funcionam o lab em Docker e seu destino `k3s`; os destinos do Azure estão
  planejados.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Uma loja em Spring Boot 3.5 com Spring Data JPA rodando sem mudanças sobre o provedor JPA
  do gateway e sobre o Hibernate, contra o mesmo PostgreSQL, com um relatório lado a lado (`lab/spring-jpa/run.sh`).
  Precisa do provedor instalado a partir do repositório (`client-java`); o gateway é `flaviorita/data-gateway:latest`
  (`DATA_GATEWAY_IMAGE` para outra tag).
- **[Concorrência](https://github.com/lambda-orm/data-gateway/tree/main/lab/concurrency)** (`lab/concurrency`): Muitas consultas diferentes ao mesmo tempo contra o gateway de uma imagem, cada vez mais, até onde ele
  deixa de responder bem, sobre uma loja com seu próprio PostgreSQL. Aceita também consultas próprias (`./lab.sh up`,
  `./lab.sh run`). Precisa de Docker, Node.js e Rust.
- **[RNAcentral](https://github.com/lambda-orm/data-gateway/tree/main/lab/rnacentral)** (`lab/rnacentral`): O gateway e a IDE sobre um banco público real, o PostgreSQL do RNAcentral (EMBL-EBI), só de leitura:
  para testar o [assistente da IDE](../ide/SourceWizard.md) que toma as entidades de um banco, com um usuário para cada
  papel (`lab/rnacentral/lab.sh start`). Precisa de acesso à internet.
- **[Dois gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): O gateway em Rust (`flaviorita/data-gateway:9.38.2`) e o anterior em Node.js lado a lado, sobre o mesmo
  Northwind, e uma IDE com uma conexão a cada um.
