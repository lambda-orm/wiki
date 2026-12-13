# Labs do λORM {#orm-labs}

Os labs são exemplos completos e executáveis do λORM. A maioria deles está no repositório
[lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs).

## Labs da CLI {#cli-labs}

[Uso do λORM pela linha de comando](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli) com a
[CLI](../clients/Cli.md).

## Labs de Node.js {#nodejs-labs}

[Uso do pacote `@lambdaorm/lib` em uma aplicação Node.js](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node).

## Lab de mecanismos de banco de dados {#engines-lab}

O [lab de mecanismos de banco de dados](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines) executa o mesmo modelo,
as mesmas consultas e os mesmos scripts em PostgreSQL, MySQL, MariaDB, SQL Server, Oracle e MongoDB. Veja [Mecanismos de banco de dados](../schema/Engines.md).

## Lab de observabilidade {#observability-lab}

O [lab de observabilidade](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/observability)
envia os logs, as métricas e os traces de uma consulta sobre PostgreSQL e MySQL para um coletor OpenTelemetry. Veja
[Observabilidade](../schema/Observability.md).

## Labs de desempenho {#performance-labs}

Dois labs do repositório core medem a velocidade do λORM, e cada versão do `@lambdaorm/lib` é medida ali antes de ser publicada
(veja [Desempenho](../Performance.md#measure-it-yourself)):

- O [lab neondatabase](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/neondatabase):
  PostgreSQL 17 com o banco de dados `employees` da Neon (300.000 funcionários, 2,8 milhões de salários): leituras pela
  chave uma de cada vez e em paralelo, páginas de 10.000 e 50.000 funcionários com quatro includes, e uma inserção em
  massa de 100.000 linhas (`npm run lab:neondatabase:up` e `npm run lab:neondatabase:test` em `packages/lib`).
- O benchmark do lab de mecanismos: as mesmas leituras, escritas e inserções em massa nos seis mecanismos
  (`npm run lab:engines:bench`).

Outros dois estão no [repositório do Data Gateway](https://github.com/lambda-orm/data-gateway), em `lab/`:

- O [lab TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch): TPC-H com fator de escala 10 no
  PostgreSQL 17 (60 milhões de linhas): o λORM em streaming até 60 milhões de linhas, um grafo de 5 milhões de pedidos,
  streams ao mesmo tempo e um consumidor lento, de olho na memória e no pool; e o [Data Gateway em Node e em
  Rust](../data-gateway/Rust.md) lado a lado, com a IDE e o Grafana (`npm run stress`, `npm run ide` em `lab/tpch`).
- O [lab two-gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways): Northwind no
  PostgreSQL, o gateway em Node e o de Rust a partir de uma configuração, e uma IDE conectada aos dois.

## Data Gateway {#data-gateway}

A seção [Data Gateway](../data-gateway/index.md) traz exemplos completos de sua configuração, de suas APIs REST, MCP e
WebSocket e de sua UI; comece por [Primeiros passos](../data-gateway/GettingStarted.md).
