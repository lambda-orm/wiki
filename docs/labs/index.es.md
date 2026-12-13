# λORM Labs {#orm-labs}

Los labs son ejemplos completos y ejecutables de λORM. La mayoría están en el repositorio
[lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs).

## Labs de CLI {#cli-labs}

[Uso de λORM desde la línea de comandos](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli) con la
[CLI](../clients/Cli.md).

## Labs de Node.js {#nodejs-labs}

[Uso del paquete `@lambdaorm/lib` en una aplicación Node.js](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node).

## Lab de motores de base de datos {#engines-lab}

El [lab de motores de base de datos](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines) ejecuta el mismo modelo,
las mismas consultas y los mismos scripts en PostgreSQL, MySQL, MariaDB, SQL Server, Oracle y MongoDB. Véase [Motores de base de datos](../schema/Engines.md).

## Lab de observabilidad {#observability-lab}

El [lab de observabilidad](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/observability)
envía los logs, las métricas y las trazas de una consulta sobre PostgreSQL y MySQL a un colector de OpenTelemetry.
Véase [Observabilidad](../schema/Observability.md).

## Labs de rendimiento {#performance-labs}

Dos labs del repositorio core miden la velocidad de λORM, y cada versión de `@lambdaorm/lib` se mide allí antes de publicarse
(véase [Rendimiento](../Performance.md#measure-it-yourself)):

- El [lab neondatabase](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/neondatabase):
  PostgreSQL 17 con la base de datos `employees` de Neon (300 000 empleados, 2.8 millones de salarios): lecturas por
  clave de a una y en paralelo, páginas de 10 000 y 50 000 empleados con cuatro includes, y una inserción masiva de
  100 000 filas (`npm run lab:neondatabase:up` y `npm run lab:neondatabase:test` en `packages/lib`).
- El benchmark del lab de motores: las mismas lecturas, escrituras e inserciones masivas en los seis motores
  (`npm run lab:engines:bench`).

Otros dos están en el [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway), en `lab/`:

- El [lab TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch): TPC-H con factor de escala 10 en
  PostgreSQL 17 (60 millones de líneas): λORM en streaming hasta 60 millones de filas, un grafo de 5 millones de pedidos,
  streams a la vez y un consumidor lento, mirando la memoria y el pool; y el [Data Gateway en Node y en
  Rust](../data-gateway/Rust.md) lado a lado, con el IDE y Grafana (`npm run stress`, `npm run ide` en `lab/tpch`).
- El [lab two-gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways): Northwind en
  PostgreSQL, el gateway en Node y el de Rust desde una configuración, y un IDE conectado a los dos.

## Data Gateway {#data-gateway}

La sección [Data Gateway](../data-gateway/index.md) contiene ejemplos completos de su configuración, de sus API REST, MCP y
WebSocket y de su UI; se recomienda empezar por [Primeros pasos](../data-gateway/GettingStarted.md).
