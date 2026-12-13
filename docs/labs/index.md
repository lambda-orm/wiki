# λORM Labs

The labs are complete, runnable examples of λORM. Most of them are in the
[lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs) repository.

## CLI labs

[Using λORM from the command line](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli) with the
[CLI](../clients/Cli.md).

## Node.js labs

[Using the `@lambdaorm/lib` package in a Node.js application](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node).

## Engines lab

The [engines lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines) runs the same model,
queries and scripts on PostgreSQL, MySQL, MariaDB, SQL Server, Oracle and MongoDB. See [Engines](../schema/Engines.md).

## Observability lab

The [observability lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/observability) sends
the logs, metrics and traces of a query over PostgreSQL and MySQL to an OpenTelemetry collector. See
[Observability](../schema/Observability.md).

## Performance labs

Two labs of the core repository measure the speed of λORM, and every version of `@lambdaorm/lib` is measured there before it is published
(see [Performance](../Performance.md#measure-it-yourself)):

- The [neondatabase lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/neondatabase):
  PostgreSQL 17 with the `employees` database of Neon (300 000 employees, 2.8 million salaries): reads by key one at a
  time and in parallel, pages of 10 000 and 50 000 employees with four includes, and a bulk insert of 100 000 rows
  (`npm run lab:neondatabase:up` and `npm run lab:neondatabase:test` in `packages/lib`).
- The benchmark of the engines lab: the same reads, writes and bulk inserts on the six engines
  (`npm run lab:engines:bench`).

Two more are in the [Data Gateway repository](https://github.com/lambda-orm/data-gateway), under `lab/`:

- The [TPC-H lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch): TPC-H at scale factor 10 in
  PostgreSQL 17 (60 million lines): λORM in streaming up to 60 million rows, a graph of 5 million orders, streams at
  once and a slow consumer, with the memory and the pool watched; and the [Data Gateway on Node and on
  Rust](../data-gateway/Rust.md) side by side, with the IDE and Grafana (`npm run stress`, `npm run ide` in `lab/tpch`).
- The [two-gateways lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways): Northwind in
  PostgreSQL, the gateway on Node and the one on Rust from one configuration, and one IDE connected to both.

## Data Gateway

The [Data Gateway](../data-gateway/index.md) section has complete examples of its configuration, its REST, MCP and
WebSocket APIs and its UI; start with [Getting started](../data-gateway/GettingStarted.md).
