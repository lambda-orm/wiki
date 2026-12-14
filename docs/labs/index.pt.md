# Labs {#labs}

Os labs são exemplos completos e executáveis do Data Gateway: cada um tem seu schema (`lambdaORM.yaml`), a
configuração do gateway, um `docker-compose.yaml` com o gateway e seus bancos de dados, e o código da sua aplicação,
passo a passo no seu README. Usam a imagem `flaviorita/data-gateway` e o `dgw`; como são preparados está em
[Uso](../usage/Usage.md#run-the-gateway).

Os labs de cada cliente estão no repositório [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs);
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

## Labs do repositório data-gateway {#labs-of-the-data-gateway-repository}

O [repositório data-gateway](https://github.com/lambda-orm/data-gateway) tem labs maiores em `lab/`, feitos para
testar e medir o gateway enquanto ele é desenvolvido. Rodam a partir de uma cópia desse repositório, não só com os
pacotes publicados; alguns README estão em espanhol.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H com fator de escala 10 em PostgreSQL 17 (60 milhões de linhas): λORM em streaming até 60
  milhões de linhas, observando a memória e o pool; e o gateway de Node e o de Rust lado a lado, com a IDE e o Grafana
  (`npm run stress`, `npm run ide`). Seus testes de estresse usam `@lambdaorm/lib`, e seu gateway de Rust é compilado a
  partir do código, o que precisa do código do motor do λORM (não público).
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): O gateway e a IDE sobre os bancos do Ilusor Cloud, com seu schema, views, papéis e usuários, mais
  observabilidade (Prometheus, OpenTelemetry, Tempo, Loki, Grafana) e testes de desempenho. Precisa dos bancos do
  Ilusor Cloud: sem eles não roda.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): O gateway e a IDE em Kubernetes com Helm, sobre PostgreSQL com o banco `employees` da
  Neon, com a infraestrutura criada com Terraform e Ansible. **Em construção**: hoje funcionam o lab em Docker e seu
  destino `k3s`; os destinos do Azure estão planejados.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Uma loja em Spring Boot 3.5 com Spring Data JPA rodando sem mudanças sobre o provedor JPA
  do gateway e sobre o Hibernate, contra o mesmo PostgreSQL, com um relatório lado a lado (`lab/spring-jpa/run.sh`).
  Precisa do provedor instalado a partir do repositório (`client-java`).
- **[Dois gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): O gateway de Node e o de Rust sobre o mesmo Northwind, com uma só configuração, cada um
  em suas portas, e uma IDE conectada aos dois. Fixa imagens anteriores (gateway 9.0.1, gateway de Node 8.3.0, IDE
  1.13.2): o gateway de Node está arquivado.

!!! note
    Os labs do `@lambdaorm/lib` e do comando `lambdaorm`
    ([lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs)) são da biblioteca de Node, descontinuada: os labs
    acima são suas versões sobre o Data Gateway.
