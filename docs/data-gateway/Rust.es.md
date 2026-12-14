# Node y Rust {#node-and-rust}

El Data Gateway es el gateway sobre **λORM escrito en Rust**: la imagen
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) (desde 9.0.0; 9.7.0 es la última),
construida desde `packages/data-gateway` del [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway).
Es el gateway que describe esta wiki.

El gateway sobre **Node**, sobre [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), está **archivado**:
su imagen es [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (su última versión
es 8.3.0; hasta 8.2.1 se publicaba como `flaviorita/data-gateway`). No recibe versiones nuevas. `@lambdaorm/lib` y su
línea de comandos `@lambdaorm/cli` también están deprecadas ([λORM](LambdaOrm.md#deprecated)).

## Por qué Rust {#why-rust}

Las mismas consultas, en una fracción del tiempo: λORM en Rust compila una consulta de 7 a 11 veces más rápido, lee
includes anidados sin copiar filas compartidas, reparte las lecturas de un nivel en varias conexiones y las decodifica
en otros núcleos. Una página de 10 000 clientes con sus pedidos, líneas, partes y proveedores (2,7 millones de filas
leídas, 690 MB de NDJSON) tarda **12 s** a través del gateway sobre Node y **5,3 s** a través del de Rust. Ver
[Rendimiento](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Pasar desde el gateway sobre Node {#migration}

El gateway sobre Rust lee la misma [configuración](Configuration.md), escucha en los mismos puertos y sirve los mismos
transportes, así que el [IDE](../ide/index.md), [`dgw`](../clients/cli/index.md) y todos los [clientes](../clients/index.md)
se conectan a él sin cambios. Los esquemas (`lambdaORM.yaml`) y las consultas no cambian.

1. Cambia la imagen: `flaviorita/data-gateway-node:8.3.0` → `flaviorita/data-gateway:9.7.0`. La configuración se monta
   en el mismo lugar, `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), y los workspaces en
   `/workspace`; corre como el usuario `1000`.
2. Arráncalo y lee su log: una sección de la configuración que todavía no soporta se advierte
   (`"queue" is not supported by data-gateway yet: ignored`), nunca se ignora en silencio. Cada advertencia es una
   característica de la [lista de abajo](#not-yet).
3. La imagen no tiene el comando `lambdaorm`: los comandos de un stage (`push`, `pull`, `import`, `migrate`…) se
   ejecutan desde el IDE ([Administración](../ide/Administration.md)) o con `dgw` (`dgw push`), por `management`; un
   rol necesita la acción `ddl` para `push`, `drop` y `migrate`.
4. El estado del gateway (las sesiones de `management`) se guarda por defecto en SQLite, en
   `<orm.workspacePath>/.data-gateway/state.sqlite`; `state.source` lo pone en PostgreSQL, MySQL, MariaDB, SQL Server u
   Oracle, para que varias réplicas lo compartan.
5. El código generado para una aplicación: `dgw build -l node` lo escribe para `@lambdaorm/data-gateway-client-node`,
   no para `@lambdaorm/lib` (y `-l java|kotlin|csharp|python|go|rust` para los otros clientes).

## Diferencias {#differences}

- **Un proceso.** Todos los esquemas corren en el mismo proceso (un λORM cada uno), no en workers: las variables de sus
  `.env` y de `orm.schemas[].env` comparten un entorno (se advierte de una variable con valores distintos en dos
  esquemas). `runtime` (workers, hilos o procesos) se ignora.
- **El estado.** Solo las sesiones de `management` están en la base del estado; el estado de la UI, el workbench y el
  historial viven en memoria y se pierden al reiniciar.
- **Vigilar los workspaces.** Un cambio de `lambdaORM.yaml` en disco no se detecta: una escritura por la administración
  (el IDE, `dgw`) recarga el esquema.
- **Nuevo en Rust:** transacciones interactivas, procedimientos y funciones de las bases de datos (`/call`), las
  categorías de los errores de las bases de datos, el MCP de la administración, la prueba de las conexiones, y el código
  de un dominio para cada lenguaje de cliente.

## Todavía no {#not-yet}

Lo que hacía el gateway sobre Node y el de Rust (9.7.0) todavía no hace:

| Área | Todavía no |
| --- | --- |
| Transportes | `mcpWebSocket`, el SSE heredado de MCP y MCP con estado; `subscribe` (responde 501): las suscripciones a los cambios de los datos; `/metrics` (responde un texto vacío) y la exportación de las trazas (el contexto de una traza se continúa, no se exporta); `trustedProxies`, `rateLimit`, `server.maxStreams` y la compresión |
| Seguridad | las líneas de auditoría de las escrituras; el vencimiento de las claves (`expiresAt`); la administración de roles y usuarios (`/admin/roles`) |
| Administración | los formularios de los proyectos de la aplicación; el historial; guardar el workbench; escribir archivos de `data/` y `src/` |
| Ejecución | `queue` (ejecuciones encoladas, Kafka: 501), el despachador del `outbox` (λORM igual escribe sus eventos, y los listeners funcionan), las aprobaciones de escrituras, `files`, `cache`, `cluster`, `observability`, `metrics` |

CQRS con un [listener](../schema/SchemaExample-Listener.md) funciona en Rust; [CQRS con Kafka](../usage/CqrsKafka.md) y
las [suscripciones](Changes.md) son del gateway sobre Node, todavía no en Rust: los clientes tienen `subscribe`, y el
gateway sobre Rust lo rechaza.

## Laboratorios {#labs}

Dos laboratorios del [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway) levantan los dos
gateways lado a lado, cada uno en sus propios puertos, con un IDE conectado a ambos:

| Laboratorio | Qué |
| --- | --- |
| `lab/two-gateways` | Northwind en PostgreSQL, los dos gateways desde una configuración, y el IDE con una conexión a cada uno |
| `lab/tpch` | TPC-H (factor de escala 1 o 10) en PostgreSQL 17, los dos gateways, el IDE y Grafana (`npm run ide`) |
