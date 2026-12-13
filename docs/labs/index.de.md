# λORM Labs {#orm-labs}

Die Labs sind vollständige, lauffähige Beispiele für λORM. Die meisten befinden sich im Repository
[lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs).

## CLI-Labs {#cli-labs}

[λORM über die Kommandozeile verwenden](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli) mit der
[CLI](../clients/Cli.md).

## Node.js-Labs {#nodejs-labs}

[Das Paket `@lambdaorm/lib` in einer Node.js-Anwendung verwenden](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node).

## Engines-Lab {#engines-lab}

Das [Engines-Lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines) führt dasselbe Modell,
dieselben Abfragen und Skripte auf PostgreSQL, MySQL, MariaDB, SQL Server, Oracle und MongoDB aus. Siehe
[Datenbank-Engines](../schema/Engines.md).

## Observability-Lab {#observability-lab}

Das [Observability-Lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/observability) sendet
die Logs, Metriken und Traces einer Abfrage über PostgreSQL und MySQL an einen OpenTelemetry-Collector. Siehe
[Observability](../schema/Observability.md).

## Performance-Labs {#performance-labs}

Zwei Labs des Core-Repositorys messen die Geschwindigkeit von λORM, und jede Version von `@lambdaorm/lib` wird dort gemessen, bevor sie
veröffentlicht wird (siehe [Performance](../Performance.md#measure-it-yourself)):

- Das [neondatabase-Lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/neondatabase):
  PostgreSQL 17 mit der Datenbank `employees` von Neon (300.000 Mitarbeiter, 2,8 Millionen Gehälter): Lesevorgänge über
  den Schlüssel einzeln und parallel, Seiten mit 10.000 und 50.000 Mitarbeitern und vier Includes sowie ein Bulk Insert
  von 100.000 Zeilen (`npm run lab:neondatabase:up` und `npm run lab:neondatabase:test` in `packages/lib`).
- Der Benchmark des Engines-Labs: dieselben Lese- und Schreibvorgänge und Bulk Inserts auf den sechs Engines
  (`npm run lab:engines:bench`).

Zwei weitere sind im [Repository des Data Gateway](https://github.com/lambda-orm/data-gateway), unter `lab/`:

- Das [TPC-H-Lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch): TPC-H mit Skalierungsfaktor 10 in
  PostgreSQL 17 (60 Millionen Positionen): λORM im Streaming bis 60 Millionen Zeilen, ein Graph von 5 Millionen
  Bestellungen, gleichzeitige Streams und ein langsamer Verbraucher, mit Blick auf Speicher und Pool; und das [Data
  Gateway auf Node und auf Rust](../data-gateway/Rust.md) nebeneinander, mit der IDE und Grafana (`npm run stress`,
  `npm run ide` in `lab/tpch`).
- Das [Lab two-gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways): Northwind in
  PostgreSQL, das Gateway auf Node und das auf Rust aus einer Konfiguration, und eine IDE, die mit beiden verbunden ist.

## Data Gateway {#data-gateway}

Der Abschnitt [Data Gateway](../data-gateway/index.md) enthält vollständige Beispiele für seine Konfiguration, seine
REST-, MCP- und WebSocket-APIs und seine UI; beginnen Sie mit [Erste Schritte](../data-gateway/GettingStarted.md).
